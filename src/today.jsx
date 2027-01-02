// Today: one blue sheet with what needs the person, and beside it every application as a list grouped by day.
// Views only: what is saved, and how, stays in app.jsx and ledger.jsx.
const bookViews = {};   // scope, sort, search, filters and folds of each region, kept while a job page is open
const readMap = key => { try { const v = JSON.parse(localStorage.getItem(key) || '{}'); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
const writeMap = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
const isPhone = () => matchMedia('(max-width:760px)').matches;
// a list shows its first rows and ends there; the rest comes on request, so the end of the page is always near
const FIRST_ROWS = 25, FIRST_IN_TIER = 12, MORE_ROWS = 40, NEW_LIST = ['scope','sort','search','tier','state','teer'];
const shortDay = value => { const d = Book.dayOf(value); if (!d) return value ? String(value) : ''; const [, m, n] = d.split('-').map(Number); return lang === 'zh' ? `${m}月${n}日` : `${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m-1]} ${n}`; };
const weekdayName = day => { const n = new Date(day + 'T12:00:00Z').getUTCDay(); return lang === 'zh' ? ['周日','周一','周二','周三','周四','周五','周六'][n] : ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][n]; };
const countOf = (n, zh, one, many) => T(`${n} ${zh}`, `${n} ${n === 1 ? one : many || one + 's'}`);
const whereName = w => ({sent:T('等回复','Waiting'), quiet:T('未回复','No reply'), talking:T('沟通中','Talking'), offer:T('已获 Offer','Offer'), working:T('在职','Working'), closed:T('已结束','Closed'), withdrawn:T('已撤回','Withdrawn')})[w] || '';
const needName = n => ({account:T('要注册账号','Needs an account'), signin:T('要登录','Needs a sign-in'), consent:T('等你点头','Your yes or no'), code:T('要验证码','Needs a code'), check:T('要你核对','Needs your check'), ready:T('可以发出','Ready to send')})[n] || '';
const askText = a => ({
  account:T('在它的招聘页面注册账号。','Make an account on its careers page.'),
  signin:T('登录一次。','Sign in once.'),
  code:T('表单在等发给你的验证码。','The form waits for a code sent to you.'),
  consent:T('看一下它的要求，决定要不要投。','Read what it asks for and say yes or no.'),
  check:T('有一处要你核对。','One thing needs your check.'),
})[a.kind] || '';
const askButton = kind => ({account:T('去注册','Sign up'), signin:T('去登录','Sign in'), consent:T('查看并决定','Read and decide'), code:T('打开表单','Open the form')})[kind] || T('查看','Read');
const jobLink = job => job.postingUrl || job.url || (ApplyKits.url(job.applyMethod) ? job.applyMethod : '');
const teerNumber = job => cecShown() ? teerOf(job.noc) : '';
const plainTier = id => id ? T(`第 ${id.slice(1)} 梯队`, `Tier ${id.slice(1)}`) : T('未分级','No tier');

// Every record of the region with its group, state and dates, then every sent kit that has no record of its own
function bookRows(jobs, region, desk) {
  const kits = new Map(desk.kits.filter(k => k.jobRef?.region === region).map(k => [String(k.jobRef.id), k]));
  const records = new Map(desk.progress.map(r => [r.id, r]));
  const own = jobs.map(job => {
    const kit = kits.get(String(job.id)), record = kit && records.get(kit.id) || {};
    const state = Ledger.state(kit, record, job);
    const group = Book.group(Ledger.counted(job, record), state);
    const stamp = record.appliedAt || job.appliedAt || '';
    return {job, kit, record, state, group, where: group === 'sent' ? Book.where(state, record.outcome) : '', stamp, day: group === 'sent' ? Book.dayOf(stamp) : ''};
  });
  return [...own, ...Ledger.sentKits(jobs, desk.kits, desk.progress, region).map(r => ({job: r.job, kit: r.kit, record: r.record, kitOnly: true,
    state: r.state, group: 'sent', where: Book.where(r.state, r.record.outcome), stamp: r.sentAt, day: Book.dayOf(r.sentAt)}))];
}

// The one number of a country: what Today calls Sent, also beside its name in the header's menu
const sentCount = (jobs, region, desk) => bookRows(jobs, region, desk).filter(r => r.group === 'sent').length;

// What waits for the person, for the sheet and for the page that lists all of it
function waitingItems(rows, jobs, region, desk, today) {
  const entries = Ledger.entries(jobs, desk.kits, desk.progress, region);
  const answers = entries.filter(r => ['talking','offer'].includes(r.state)).map(r => ({key:`answer:${r.id}:${r.state}`, type:'answer', row:r}));
  const yours = entries.filter(r => r.state === 'yours').map(r => ({key:r.kit.id, type:'kit', row:r, step:Ledger.openSteps(r.kit, r.record)[0], by:Book.dayOf(r.kit.deadline)}))
    .sort((a, b) => (a.by || '9').localeCompare(b.by || '9'));
  const asks = Book.asks(rows.filter(r => r.group === 'wait').map(r => r.job)).map(a => ({key:`ask:${a.id}`, type:'ask', ask:a, by:a.by}));
  const left = day => day ? Book.daysBetween(today, day) : null;
  const soon = asks.filter(a => a.ask.kind === 'code' || a.by && left(a.by) >= 0 && left(a.by) <= Ledger.READY_WINDOW_DAYS);
  const later = asks.filter(a => !soon.includes(a));
  return {entries, answers, yours, asks, soon, later, left};
}

function TodayTab({region, jobs, setJobs, desk, iv, onOpen, go, resumeDb, formatting, initialStatus, focusJobId, onFocused, forYou, openSettings}) {
  const view = bookViews[region] || (bookViews[region] = {scope:'', sort:'day', search:'', tier:'all', state:'', teer:'', open:{}, shown:FIRST_ROWS, tierShown:{}});
  const [, redraw] = useState(0);
  const set = patch => { if (NEW_LIST.some(k => k in patch && patch[k] !== view[k])) Object.assign(view, {shown: FIRST_ROWS, tierShown: {}, jump: '', reveal: ''}); Object.assign(view, patch); redraw(n => n + 1); };
  const [showBatch, setShowBatch] = useState(false), [folds, setFolds] = useState(() => tierFolds(region)), [focusId, setFocusId] = useState(focusJobId || null), [announcement, setAnnouncement] = useState('');
  const [snoozed, setSnoozed] = useState(() => readMap('jobapp:snoozed')), [doneMap, setDone] = useState(() => readMap('jobapp:done-for-you'));
  const [undo, setUndo] = useState(null), [leaving, setLeaving] = useState('');
  const today = localISO(new Date());
  const rows = bookRows(jobs, region, desk);
  const byGroup = {sent: rows.filter(r => r.group === 'sent'), wait: rows.filter(r => r.group === 'wait'), hold: rows.filter(r => r.group === 'hold'), saved: rows.filter(r => r.group === 'saved')};
  const scope = view.scope || ['sent','wait','saved','hold'].find(k => byGroup[k].length) || 'sent';
  const items = waitingItems(rows, jobs, region, desk, today);
  useMeeting(iv, items.answers.length > 0);
  const meets = item => item.type === 'answer' ? meetingOf(iv, item.row.job?.id ?? item.row.id) : '';
  const hidden = item => snoozed[item.key] > Date.now() || doneMap[item.key];

  const foldTier = (tier, open) => setFolds(old => { const next = {...old, [tier]: open}; writeMap(`jobapp:tier-folds:${region}`, next); return next; });
  const reveal = row => { view.scope = row.group; view.state = ''; if (row.group === 'saved') foldTier(tierKey(row.job), true); view.reveal = row.job.id; };
  useEffect(() => { if (!initialStatus) return; if (initialStatus === 'working') set({scope:'sent', state:'working'}); else set({scope: initialStatus === 'interested' ? 'saved' : 'sent', state:''}); }, [initialStatus]);
  useEffect(() => { if (!focusJobId) return; const row = rows.find(r => r.job.id === focusJobId); if (!row) return; reveal(row); setFocusId(focusJobId); redraw(n => n + 1); }, [focusJobId, jobs]);
  useEffect(() => { if (!focusId) return; const b = document.querySelector(`[data-job="${CSS.escape(String(focusId))}"] .job-open`); if (b?.checkVisibility()) { b.focus(); setFocusId(null); onFocused?.(); } });
  useEffect(() => { if (!undo) return; const t = setTimeout(() => setUndo(null), 6000); return () => clearTimeout(t); }, [undo]);
  useListMovement('[data-handoff]', items.yours.filter(i => !hidden(i)).map(i => i.key).join(','));

  const updateStatus = async (id, status) => HubSettingsRuntime.track(async () => {
    const job = jobs.find(j => j.id === id); if (!job) return;
    const updated = jobs.map(j => j.id === id ? {...j, ...Ledger.jobStatusPatch(j, status)} : j);
    const next = updated.find(j => j.id === id), kit = desk.kits.find(k => k.jobRef?.region === region && String(k.jobRef.id) === String(id));
    reveal({job: next, group: Book.group(next, Ledger.state(null, {}, next))});
    if (kit) { const ok = await desk.update(kit.id, r => Ledger.progressForStatus(r, status), {jobStatus: status}); if (!ok) return; }
    else { setJobs(updated); await saveJson(`${region}:jobs`, updated); }
    setFocusId(id); setAnnouncement(T(`${job.role}：${statusLabel(status)}`, `${job.role}: ${statusLabel(status)}`));
  });

  // Done: a kit ticks its next step (saved); anything else is only hidden on this device
  const finish = async item => {
    if (leaving || desk.busy) return;
    if (item.type !== 'kit') { const next = {...doneMap, [item.key]: new Date().toISOString()}; setDone(next); writeMap('jobapp:done-for-you', next); setUndo({key: item.key}); return; }
    if (!item.step) return;
    setLeaving(item.key);
    await new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion:reduce)').matches ? 60 : 180));
    const ok = await desk.update(item.row.kit.id, r => ({...r, handoffDone: {...r.handoffDone, [item.step.id]: new Date().toISOString()}}));
    setLeaving(''); if (ok) setUndo({kit: item.row.kit.id, step: item.step.id});
  };
  const later = item => { const t = new Date(); t.setHours(24, 0, 0, 0); const next = {...snoozed, [item.key]: t.getTime()}; setSnoozed(next); writeMap('jobapp:snoozed', next); };
  const takeBack = () => {
    if (undo.kit) desk.update(undo.kit, r => ({...r, handoffDone: {...r.handoffDone, [undo.step]: null}}));
    else { const next = {...doneMap}; delete next[undo.key]; setDone(next); writeMap('jobapp:done-for-you', next); }
    setUndo(null);
  };

  const openEntry = row => { if (row.kit) location.hash = kitHref(row.kit, Ledger.openSteps(row.kit, row.record)[0]?.id); else onOpen(row.job.id); };
  const answers = items.answers.filter(i => !hidden(i)), yours = items.yours.filter(i => !hidden(i)), soon = items.soon.filter(i => !hidden(i));
  // two answers at most lead, so a conversation that has run for weeks never pushes a hand-off step off the sheet
  const cards = [...answers.slice(0, 2), ...soon.filter(i => i.ask.kind === 'code'), ...yours, ...answers.slice(2), ...soon.filter(i => i.ask.kind !== 'code')];
  const total = items.answers.filter(i => !doneMap[i.key]).length + items.yours.length + items.asks.filter(i => !doneMap[i.key]).length;

  const keys = e => {
    if (!Appearance.shortcutsOn() || e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input,textarea,select,[contenteditable="true"]') || document.querySelector('dialog[open]')) return;
    if (e.key === '/') { const q = document.getElementById('trk-search'); if (q) { e.preventDefault(); q.focus(); } return; }
    const buttons = [...document.querySelectorAll('[data-card-open]')], index = buttons.indexOf(document.activeElement), item = index >= 0 && cards.find(c => c.key === buttons[index].dataset.cardOpen);
    if (['j','k'].includes(e.key.toLowerCase()) && buttons.length) { e.preventDefault(); buttons[(index + (e.key.toLowerCase() === 'j' ? 1 : -1) + buttons.length) % buttons.length].focus(); }
    if (e.key === 'd' && item) { e.preventDefault(); finish(item); }
    if (e.key === 'h' && item) { e.preventDefault(); later(item); }
    if (e.key === '?') { e.preventDefault(); const d = document.querySelector('.keyboard-help'); if (d) d.open = !d.open; }
  };
  useEffect(() => { document.addEventListener('keydown', keys); return () => document.removeEventListener('keydown', keys); });

  const closes = day => { const n = items.left(day); return n < 0 ? T(`${shortDay(day)} 已截止`, `Closed ${shortDay(day)}`) : n === 0 ? T(`今天截止`, 'Closes today') : T(`${shortDay(day)} 截止，还有 ${n} 天`, `Closes ${shortDay(day)}, ${n} ${n === 1 ? 'day' : 'days'} left`); };
  const card = item => {
    const acts = button => <div className="acts">{button}<button type="button" className="btn ghost" disabled={item.type === 'kit' && desk.busy} onClick={() => finish(item)}>{T('完成','Done')}</button><button type="button" className="btn ghost" onClick={() => later(item)}>{T('明天再办','Not today')}</button></div>;
    if (item.type === 'answer') {
      const row = item.row, meeting = meets(item), note = String(row.record?.outcomeNote || row.job?.notes || '').split(/\n/)[0];
      return <article className="now-card" key={item.key}><p className="kind">{meeting || stateName(row.state)}</p><h2>{row.company}</h2><p className="role">{row.role}</p>{note && <p className="more">{note}</p>}
        {acts(meeting ? <InterviewLink className="btn first" data-card-open={item.key} go={go} page="practise" id={row.job?.id ?? row.id}>{T('练习','Practise')}</InterviewLink>
          : <button type="button" className="btn first" data-card-open={item.key} onClick={() => openEntry(row)}>{T('打开并回复','Open and answer')}</button>)}</article>;
    }
    if (item.type === 'kit') {
      const {row, step} = item, text = kitLabel(step.text);
      return <article className={`now-card${leaving === item.key ? ' leaving' : ''}`} key={item.key} data-handoff={row.kit.id}><p className="kind">{item.by ? closes(item.by) : T('轮到你','Your turn')}</p><h2>{row.company}</h2><p className="role">{row.role}</p><p className="more">{text}</p>
        {acts(<a className="btn first" data-handoff-open={row.kit.id} data-card-open={item.key} href={kitHref(row.kit, step.id)} aria-label={T(`打开这一步：${text}`, `Open at this step: ${text}`)}>{T('打开','Open')}</a>)}</article>;
    }
    const a = item.ask, job = a.jobs[0], link = ['account','signin','code'].includes(a.kind) && ApplyKits.url(jobLink(job));
    return <article className="now-card" key={item.key}><p className="kind">{a.by ? closes(a.by) : needName(a.kind)}</p><h2>{a.company}</h2>
      <p className="role">{a.jobs.length > 1 ? T(`${a.jobs.length} 个职位，一个账号`, `${a.jobs.length} jobs, one account`) : job.role}</p><p className="more">{askText(a)}</p>
      {acts(link ? <a className="btn first" data-card-open={item.key} href={link} target="_blank" rel="noreferrer">{askButton(a.kind)}<Icon name="open" size={14}/></a>
        : <button type="button" className="btn first" data-card-open={item.key} onClick={() => onOpen(job.id)}>{askButton(a.kind)}</button>)}</article>;
  };

  // the next closing dates: what did not fit on a card, then what waits, then saved rows and kits that close soon
  const next = [
    ...cards.slice(3).map(i => ({key:i.key, day:i.by, company:i.ask?.company || i.row.company, open:() => i.ask ? onOpen(i.ask.jobs[0].id) : openEntry(i.row)})),
    ...items.later.filter(i => !hidden(i) && i.by && items.left(i.by) >= 0).map(i => ({key:i.key, day:i.by, company:i.ask.company, n:i.ask.jobs.length, open:() => onOpen(i.ask.jobs[0].id)})),
    ...items.entries.filter(r => r.state === 'ready' && !(r.job && Book.need(r.job) && r.job.prepared && !r.job.hold) && !r.job?.hold).map(r => ({key:r.id, day:Book.dayOf(r.kit?.deadline || r.job?.applicationDeadline || r.kit?.applyDate), company:r.company, open:() => openEntry(r)})).filter(x => x.day && items.left(x.day) >= 0),
  ].sort((a, b) => (a.day || '9').localeCompare(b.day || '9')).slice(0, cards.length > 3 ? 3 : 5);

  const nothing = !jobs.length && !desk.kits.some(k => Ledger.countryOf(k) === region);
  const sheet = <section className="sheet" ref={followSheet} aria-label={T('等你的事','For you')}>
    <h1 tabIndex={-1}>{nothing ? T('还没有申请','Nothing here yet') : cards.length ? T(`现在有 ${cards.length} 件事等你`, `${cards.length} ${cards.length === 1 ? 'needs' : 'need'} you now`) : T('今天没有要你做的事','Nothing needs you today')}</h1>
    <DeskError desk={desk} openSettings={openSettings}/>
    {nothing && <div className="empty-account"><button type="button" className="btn first" onClick={() => go('addjob')}>{T('添加职位','Add job')}</button>{!DEMO && <a className="btn ghost" href="?demo=1">{T('看看示例','Try the demo')}</a>}</div>}
    {desk.loading ? <DeskSkeleton/> : cards.slice(0, 3).map(card)}
    {!!next.length && <div className="nextup"><h3>{T('接下来截止','Next to close')}</h3>{next.map(x => <button type="button" className="nx" key={x.key} onClick={x.open}><span>{shortDay(x.day)}</span><b>{x.company}{x.n > 1 && <small> {countOf(x.n, '个职位', 'job')}</small>}</b><Icon name="chevron" size={14}/></button>)}</div>}
    {total ? <a className="allfor" href="#foryou">{T(`全部 ${total} 件等你的事`, `All ${total} that wait for you`)}<Icon name="chevron" size={14}/></a>
      : <p className="quiet-ok">{T('有新回复或快截止的职位时，会出现在这里。','New answers and closing dates show up here.')}</p>}
    <ShortcutsHelp/>
  </section>;

  const toast = undo && <div className="desk-undo" role="status">{undo.kit ? T('步骤已完成','Step finished') : T('已收起','Hidden on this device')}<button type="button" className="btn" onClick={takeBack}>{T('撤销','Undo')}</button></div>;

  if (forYou) {
    const groups = [
      [T('对方有回应','They answered'), items.answers],
      [T('轮到你的步骤','Your turn'), items.yours],
      [T('有截止日','With a closing date'), items.asks.filter(i => i.by)],
      [T('没有截止日','No closing date'), items.asks.filter(i => !i.by)],
    ].filter(g => g[1].length);
    const line = item => {
      const done = !!doneMap[item.key], a = item.ask, company = a ? a.company : item.row.company;
      const list = a ? a.jobs.map(j => <button type="button" key={j.id} className="fy-job" onClick={() => onOpen(j.id)}>{j.role}</button>) : <button type="button" className="fy-job" onClick={() => openEntry(item.row)}>{item.row.role}</button>;
      const link = a && ['account','signin','code'].includes(a.kind) && ApplyKits.url(jobLink(a.jobs[0]));
      const what = a ? askText(a) : item.type === 'kit' ? kitLabel(item.step.text) : meets(item) || stateName(item.row.state);
      return <li className={`fy${done ? ' done' : ''}`} key={item.key}>
        <button type="button" className="tick" disabled={desk.busy} aria-pressed={done} aria-label={T(`完成：${company}`, `Done: ${company}`)} onClick={() => { if (done) { const n = {...doneMap}; delete n[item.key]; setDone(n); writeMap('jobapp:done-for-you', n); } else finish(item); }}><Icon name="check" size={14}/></button>
        <span className="d">{item.by ? shortDay(item.by) : ''}</span><div className="fy-jobs"><b>{company}</b>{list}</div><p className="what">{what}</p>
        {link ? <a className="btn" href={link} target="_blank" rel="noreferrer">{askButton(a.kind)}<Icon name="open" size={14}/></a> : <button type="button" className="btn" onClick={() => a ? onOpen(a.jobs[0].id) : openEntry(item.row)}>{a ? askButton(a.kind) : T('打开','Open')}</button>}</li>;
    };
    return <div className="for-you"><a className="back-link" href="#" onClick={e => { e.preventDefault(); go('now'); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>{T('今天','Today')}</a>
      <h1 tabIndex={-1}>{T(`${total} 件等你`, `${total} ${total === 1 ? 'waits' : 'wait'} for you`)}</h1><DeskError desk={desk}/>
      {groups.map(([title, list]) => <section key={title} className="fy-group"><div className="gh"><h2>{title}</h2><span className="n">{list.length}</span></div><ul>{list.map(line)}</ul></section>)}{toast}</div>;
  }

  // ───── every record ─────
  const query = view.search.trim().toLowerCase();
  const passes = r => (!query || `${r.job.company} ${r.job.role} ${r.job.location}`.toLowerCase().includes(query)) && (view.tier === 'all' || tierKey(r.job) === view.tier) && (!view.state || r.where === view.state) && (!view.teer || teerNumber(r.job) === view.teer);
  const hits = (query ? rows : byGroup[scope]).filter(passes);
  const filtered = !!(query || view.tier !== 'all' || view.state || view.teer);
  const name = r => String(r.job.company || '').replace(/^the /i, '');
  const byName = (a, b) => name(a).localeCompare(name(b));
  const scopes = [['sent', T('已投递','Sent')], ['wait', T('待投','Not sent yet')], ['hold', T('暂缓','Held back')], ['saved', T('已收藏','Saved')]];

  const whenOf = r => r.group === 'sent' ? view.sort === 'day' && !query && r.day && Book.daysBetween(r.day, today) < 14 ? r.kitOnly ? '' : Book.timeOf(r.stamp) : shortDay(r.day) : shortDay(r.job.applicationDeadline);
  const row = r => {
    const job = r.job, role = job.role || T('（无职位名）','(no title)'), company = job.company || T('（无公司）','(no company)'), teer = teerNumber(job);
    const when = whenOf(r);
    // only a written date can have passed: the field also takes words such as "Rolling"
    const over = r.group !== 'sent' && /^\d{4}-\d\d-\d\d/.test(job.applicationDeadline || '') && Book.daysBetween(today, Book.dayOf(job.applicationDeadline)) < 0;
    const state = r.group === 'sent' ? whereName(r.where) : r.group === 'wait' ? needName(Book.need(job)) || T('材料已备','Papers ready') : r.group === 'hold' ? String(job.hold) : job.applicationDeadline ? T('有截止日','Has a closing date') : job.dateAdded ? T(`收藏于 ${shortDay(job.dateAdded)}`, `Saved ${shortDay(job.dateAdded)}`) : '';
    const stand = !over ? state : r.group === 'saved' ? T('截止日已过','Closing date passed') : T(`截止日已过。${state}`, `Closing date passed. ${state}`);
    return <li key={job.id} className="job application-row" data-status={job.status} data-job={job.id} data-entry="row">
      <button type="button" className="job-open" title={`${company} · ${role}`} onClick={() => r.kitOnly ? location.hash = kitHref(r.kit) : onOpen(job.id)}>
        <span className="when">{when}</span><b className="job-sub">{company}</b><span className="role">{role}{teer && <i className="cl" title={T('加拿大职业分类的等级', 'Level in Canada’s job classification')}>TEER {teer}</i>}</span><span className={`stand${['talking','offer'].includes(r.where) ? ' hot' : ''}`}>{stand}</span>
      </button>
      {!r.kitOnly && <details className="job-move" onKeyDown={e => {
        const d = e.currentTarget, buttons = [...d.querySelectorAll('[data-move-status]')];
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); d.open = false; d.querySelector('summary').focus(); }
        if (['ArrowDown','ArrowUp','Home','End'].includes(e.key)) { e.preventDefault(); d.open = true; const i = buttons.indexOf(document.activeElement); buttons[e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length]?.focus(); }
      }} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}><summary aria-label={T(`移动「${role}」到…`, `Move ${role} to…`)}><Icon name="dots"/></summary><div className="move-options" role="group" aria-label={T('移至状态','Move to status')}>{STATUSES.filter(st => st.id !== job.status).map(st => <button type="button" key={st.id} data-move-status={st.id} onClick={e => { e.currentTarget.closest('details').open = false; updateStatus(job.id, st.id); }}>{stName(st)}</button>)}</div></details>}
    </li>;
  };
  const names = list => { const u = [...new Set(list.map(r => r.job.company))]; return u.slice(0, 6).join(', ') + (u.length > 6 ? T(` 等 ${u.length} 家`, ` and ${u.length - 6} more`) : ''); };
  const section = (key, title, meta, list, open) => ({key, title, meta, list, open});
  const drawSection = ({key, title, meta, list, open}, part) => <section className="grp" key={key} data-group={key}>
    {title && <button type="button" className="gh" aria-expanded={open} onClick={() => set({open: {...view.open, [key]: !open}})}><h2>{title}</h2><span className="n">{meta}</span><Icon name={open ? 'down' : 'chevron'} size={14}/></button>}
    {open ? <ul className="rows-list">{part.map(row)}</ul> : <p className="names">{names(list)}</p>}</section>;
  const showMore = (shown, total, more) => {
    const left = total - shown, step = Math.min(MORE_ROWS, left);
    const add = (e, n) => { const list = e.currentTarget.closest('.grp, .application-list'), at = list.querySelectorAll('.job-open').length; more(n); requestAnimationFrame(() => list.querySelectorAll('.job-open')[at]?.focus({preventScroll:true})); };
    return left > 0 && <div className="more-rows" key="more"><button type="button" className="btn" data-more="step" onClick={e => add(e, shown + step)}>{T(`再显示 ${step} 条`, `Show ${step} more`)}</button>{left > step && <button type="button" className="btn" data-more="all" onClick={e => add(e, total)}>{T(`全部 ${total} 条`, `Show all ${total}`)}</button>}</div>;
  };
  const drawList = sections => {
    const open = sections.filter(Boolean), total = open.reduce((n, g) => n + (g.open ? g.list.length : 0), 0);
    let at = 0;
    for (const g of open) {   // a day picked in the strip, or a record opened from elsewhere, is always among the rows shown
      if (g.key === view.jump) view.shown = Math.max(view.shown, at + FIRST_ROWS);
      const i = g.open ? g.list.findIndex(r => r.job.id === view.reveal) : -1;
      if (i >= 0) view.shown = Math.max(view.shown, at + i + 6);
      at += g.open ? g.list.length : 0;
    }
    let room = view.shown;
    const drawn = [];
    for (const g of open) { if (room <= 0) break; const part = g.open ? g.list.slice(0, room) : []; room -= part.length; drawn.push(drawSection(g, part)); }
    const left = open.slice(drawn.length).filter(g => !g.open).map(g => drawSection(g, []));
    return [...drawn, ...(total > view.shown ? [] : left), showMore(Math.min(view.shown, total), total, n => set({shown: n}))];
  };
  const group = (map, key, r) => { if (!map.has(key)) map.set(key, []); map.get(key).push(r); };
  const jobsCount = list => countOf(list.length, '个职位', 'job');

  const body = () => {
    if (!hits.length) return <div className="empty"><h2>{!rows.length ? T(`${rName(REGION_BY[region])}还没有申请`, `No applications in ${rName(REGION_BY[region])} yet`) : filtered ? chips.length ? T('没有符合这些筛选条件的申请','No applications match these filters') : T(`没有找到「${view.search.trim()}」`, `Nothing found for “${view.search.trim()}”`) : T('这一组还是空的','Nothing in this group')}</h2>{filtered ? <button type="button" className="btn" onClick={clear}>{chips.length ? T('清除筛选','Clear filters') : T('清除搜索','Clear search')}</button> : !jobs.length && <button type="button" className="btn" onClick={() => go('addjob')}>{T('添加职位','Add job')}</button>}</div>;
    if (query) return drawList(scopes.map(([k, label]) => { const list = hits.filter(r => r.group === k).sort(byName); return list.length ? section('q' + k, label, String(list.length), list, view.open['q' + k] ?? true) : null; }));
    const map = new Map();
    if (view.sort === 'az') {
      [...hits].sort(byName).forEach(r => { const c = name(r)[0] || '#'; group(map, /[a-z]/i.test(c) ? c.toUpperCase() : '#', r); });
      return drawList([...map].map(([k, list]) => section('az' + k, k, jobsCount(list), list, view.open['az' + k] ?? true)));
    }
    if (scope === 'sent') {
      [...hits].sort((a, b) => String(b.stamp).localeCompare(String(a.stamp))).forEach(r => group(map, !r.day ? 'none' : Book.daysBetween(r.day, today) < 14 ? r.day : 'w' + Book.weekOf(r.day), r));
      const up = r => ['talking','offer','working'].includes(r.where) ? 0 : 1;
      return drawList([...map].map(([k, list]) => {
        list.sort((a, b) => up(a) - up(b));
        const open = view.open[k] ?? true;
        const waiting = list.filter(r => r.where === 'sent').length;
        const facts = ['talking','offer','working','quiet','closed','withdrawn'].map(w => { const n = list.filter(r => r.where === w).length; return n ? T(`${n} ${whereName(w)}`, `${n} ${whereName(w).toLowerCase()}`) : ''; }).filter(Boolean);
        const meta = waiting === list.length ? T(`投了 ${list.length} 份，都在等回复`, `${list.length} sent, all waiting`) : [T(`投了 ${list.length} 份`, `${list.length} sent`), waiting ? T(`${waiting} 份等回复`, `${waiting} waiting`) : '', ...facts].filter(Boolean).join(T('，', ', '));
        const day = k[0] === 'w' ? k.slice(1) : k, ago = k === 'none' ? null : Book.daysBetween(day, today);
        const title = k === 'none' ? T('没有记录日期','No date recorded') : k[0] === 'w' ? T(`${shortDay(day)}那一周`, `Week of ${shortDay(day)}`) : ago === 0 ? T(`今天，${shortDay(day)}`, `Today, ${shortDay(day)}`) : ago === 1 ? T(`昨天，${shortDay(day)}`, `Yesterday, ${shortDay(day)}`) : T(`${weekdayName(day)}，${shortDay(day)}`, `${weekdayName(day)}, ${shortDay(day)}`);
        return section(k, title, meta, list, open);
      }));
    }
    if (scope === 'wait') {
      const dated = hits.filter(r => r.job.applicationDeadline).sort((a, b) => String(a.job.applicationDeadline).localeCompare(String(b.job.applicationDeadline)));
      const open = hits.filter(r => !r.job.applicationDeadline).sort(byName);
      return drawList([dated.length ? section('dated', T('有截止日','With a closing date'), jobsCount(dated), dated, view.open.dated ?? true) : null, open.length ? section('undated', T('没有截止日','No closing date'), jobsCount(open), open, view.open.undated ?? true) : null]);
    }
    if (scope === 'hold') { const list = [...hits].sort(byName); return drawList([section('held', '', '', list, true)]); }
    return [...TIERS.map(t => t.id), ''].map(id => {
      const list = hits.filter(r => tierKey(r.job) === id).sort(byName); if (!list.length) return null;
      const open = filtered || (folds[id] ?? (id === 'T1' || id === ''));
      const shown = Math.max(view.tierShown[id] || FIRST_IN_TIER, list.findIndex(r => r.job.id === view.reveal) + 1);
      return <details className="pipeline-tier grp" key={id} data-tier={id || 'none'} open={open}>
        <summary className="gh" onClick={e => { e.preventDefault(); foldTier(id, !open); }}><h2>{plainTier(id)}</h2><span className="n">{jobsCount(list)}</span><Icon name={open ? 'down' : 'chevron'} size={14}/>{!open && <span className="names">{names(list)}</span>}</summary>
        <ul className="rows-list">{list.slice(0, shown).map(row)}</ul>{showMore(Math.min(shown, list.length), list.length, n => set({tierShown: {...view.tierShown, [id]: n}}))}</details>;
    });
  };

  const clear = () => set({search:'', tier:'all', state:'', teer:''});
  const perDay = {}; byGroup.sent.forEach(r => { if (r.day) perDay[r.day] = (perDay[r.day] || 0) + 1; });
  if (Object.keys(perDay).length && !perDay[today]) perDay[today] = 0;
  const days = Object.keys(perDay).sort().slice(-24), most = Math.max(1, ...days.map(d => perDay[d]));
  const jump = day => {
    const key = Book.daysBetween(day, today) < 14 ? day : 'w' + Book.weekOf(day);
    set({open: {...view.open, [key]: true}, state:'', sort:'day', search:''}); view.jump = key;   // after set, which starts a changed list at its first rows
    requestAnimationFrame(() => document.querySelector(`[data-group="${key}"]`)?.scrollIntoView({block:'start', behavior:'smooth'}));
  };
  const counts = {}; byGroup.sent.forEach(r => { counts[r.where] = (counts[r.where] || 0) + 1; });
  const teers = [...new Set(jobs.map(teerNumber).filter(Boolean))].sort();
  const chips = [view.state && ['state', whereName(view.state), ''], view.tier !== 'all' && ['tier', plainTier(view.tier), 'all'], view.teer && ['teer', `TEER ${view.teer}`, '']].filter(Boolean);

  return <div className={`today tracker-view${forYou ? ' for' : ''}`}>
    {showBatch && <BatchTailorModal region={region} jobs={jobs} setJobs={setJobs} resumeDb={resumeDb} formatting={formatting} onClose={() => setShowBatch(false)}/>}
    {sheet}
    <section className="records" aria-label={T('全部申请','All applications')}>
      <div className="scopes" role="group">{scopes.map(([k, label]) => <button type="button" key={k} data-scope={k} aria-pressed={scope === k} onClick={() => set({scope:k, state:'', open:{}})}>{label}<span>{byGroup[k].length}</span></button>)}<button type="button" className="btn add" onClick={() => go('addjob')}><Icon name="plus" size={14}/>{T('添加职位','Add job')}</button></div>
      {scope === 'sent' && days.length > 1 && <div className="days" role="group" ref={showLatest} aria-label={T('每天投出','Sent per day')}>{days.map((d, i) => {
        const first = i === 0 || d.slice(5, 7) !== days[i-1].slice(5, 7), age = Book.daysBetween(d, today);
        return <button type="button" key={d} className={`${age < 21 ? 'new' : ''}${first ? ' mon' : ''}`} onClick={() => jump(d)} aria-label={T(`${shortDay(d)}：投了 ${perDay[d]} 份`, `${shortDay(d)}: ${perDay[d]} sent`)}>{perDay[d]}<i style={{height:`${Math.max(.125, perDay[d] / most * 2.75)}rem`}}/><u>{age === 0 ? T('今天','Today') : first ? shortDay(d) : Number(d.slice(8))}</u></button>;
      })}</div>}
      <div className="toolbar">
        <label className="field" htmlFor="trk-search"><Icon name="search" size={16}/><span className="sr-only">{T('搜索申请','Search applications')}</span><input id="trk-search" type="search" autoComplete="off" placeholder={T('雇主或职位', isPhone() ? 'Search' : 'Employer or title')} value={view.search} onChange={e => set({search: e.target.value})}/></label>
        {(scope !== 'hold' || view.sort === 'az') && <span className="seg" role="group" aria-label={T('排列方式','Order')}><button type="button" aria-pressed={view.sort === 'day'} onClick={() => set({sort:'day'})}>{scope === 'sent' ? T('按日期','By day') : T('分组','Grouped')}</button><button type="button" aria-pressed={view.sort === 'az'} onClick={() => set({sort:'az'})}>A–Z</button></span>}
        <details className="filter-tools"><summary><Icon name="filter" size={16}/><span>{T('筛选与工具','Filters & tools')}</span></summary><div>
          {scope === 'sent' && Object.keys(counts).length > 1 && <><label htmlFor="trk-state">{T('进展','Where it stands')}</label><select id="trk-state" value={view.state} onChange={e => set({state: e.target.value})}><option value="">{T('全部','All')}</option>{['talking','offer','working','sent','quiet','closed','withdrawn'].filter(w => counts[w]).map(w => <option key={w} value={w}>{whereName(w)} ({counts[w]})</option>)}</select></>}
          <label htmlFor="trk-tier">{T('梯队','Tier')}</label><select id="trk-tier" value={view.tier} onChange={e => set({tier: e.target.value})}><option value="all">{T('全部梯队','All tiers')}</option>{TIERS.map(t => <option key={t.id} value={t.id}>{T(t.zh, t.en)}</option>)}<option value="">{T('未分级','Unranked')}</option></select>
          {!!teers.length && <><label htmlFor="trk-teer">TEER</label><select id="trk-teer" value={view.teer} onChange={e => set({teer: e.target.value})}><option value="">{T('全部','All')}</option>{teers.map(t => <option key={t} value={t}>TEER {t}</option>)}</select></>}
          {lsGet('anthropicKey') && <button type="button" className="btn" onClick={() => setShowBatch(true)}>{T('为多个职位定制简历','Tailor résumés for several jobs')}</button>}
          <button type="button" className="btn" onClick={() => { prefillGhost(jobs.filter(j => j.status === 'interested')); go('ghost'); }}>{T('检查收藏的职位','Check the saved jobs')}</button>
        </div></details>
      </div>
      {filtered && <div className="chips"><p className={hits.length ? 'applications-meta' : 'sr-only'} role="status">{T(`找到 ${hits.length} 条`, `${hits.length} ${hits.length === 1 ? 'match' : 'matches'}`)}</p>{chips.map(([k, label, empty]) => <button type="button" className="chip" key={k} aria-label={T(`去掉筛选：${label}`, `Remove filter: ${label}`)} onClick={() => set({[k]: empty})}>{label}<Icon name="x" size={12}/></button>)}</div>}
      <p id="pipeline-announcement" className="sr-only" role="status" aria-live="polite">{announcement}</p>
      <div className="pipeline application-list" data-region={region} data-scope={scope} data-list={query ? 'all' : scope} data-undated={hits.every(r => !whenOf(r)) || undefined}>{body()}</div>
    </section>
    {toast}
  </div>;
}

// the sheet stays beside the list while it scrolls; one that is higher than the window stops at its own foot
const sheetSize = typeof ResizeObserver === 'function' && new ResizeObserver(([e]) => e.target.style.setProperty('--sheet-h', `${Math.ceil(e.target.offsetHeight)}px`));
const followSheet = el => { if (!sheetSize) return; sheetSize.disconnect(); if (el) sheetSize.observe(el); };

// the day strip opens on its newest days; a stable function, so a later render leaves the reader's scroll alone
const showLatest = el => { if (el) el.scrollLeft = el.scrollWidth; };

// the views that belong under one header tab
function SubNav({tab, go}) {
  const set = [['addjob','watchdog','ghost'], ['apply','library','profile','diagnosis']].find(s => s.includes(tab));
  if (!set || tab === 'apply' && /^#apply\//.test(location.hash)) return null;
  return <div className="place-head"><p className="place">{set[0] === 'addjob' ? T('找职位','Find jobs') : T('材料','Papers')}</p><nav className="subnav" aria-label={T('同一页下的部分','Parts of this page')}>{set.map(id => { const t = TABS.find(x => x.id === id); return <a key={id} data-sub={id} href={tabHref(id)} aria-current={tab === id ? 'page' : undefined} onClick={e => { e.preventDefault(); go(id); }}>{T(t.zh, t.label)}</a>; })}</nav></div>;
}

// old saved rows: hand them to the Ghost check
function OldSaved({jobs, onFill}) {
  const old = jobs.filter(j => j.status === 'interested' && Ledger.age(j.dateAdded) > 30);
  if (!old.length) return null;
  return <div className="saved-health"><p>{T(`${old.length} 条收藏超过 30 天`, `${old.length} saved over 30 days ago`)}</p><button type="button" className="btn" onClick={() => { prefillGhost(old); onFill(); }}>{T('检查这些职位','Check them')}</button></div>;
}
