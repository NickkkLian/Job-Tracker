// Papers > Resumes: the finder, the version an employer holds and one thing on every page. Views only: they read, and write nothing.
const resumeKinds = () => [['coordinator', T('行政','Office')], ['accounting', T('会计','Accounting')], ['marketing', T('市场','Marketing')], ['software', T('软件','Software')], ['support', T('支持','Support')], ['data', T('数据','Data')], ['bilingual', T('双语','Bilingual')]];
const resumeKind = id => (resumeKinds().find(k => k[0] === id) || [id, id])[1];
const resumeView = { scope: 'sent', kind: '', q: '', sel: '', last: '' };   // kept while a version is open
const resumeHash = (page, id) => id == null ? '' : `#${page}/${encodeURIComponent(id)}`;
function resumeRoute(hash) {
  const m = /^#(version|thing)\/([^/]+)$/.exec(hash);
  try { return m ? { page: m[1], id: decodeURIComponent(m[2]) } : {}; } catch { return {}; }
}
// "2026-12-30 21:32" is the written local time; it is shown as written
const sentDay = x => String(x.sent || '').slice(0, 10), sentTime = x => String(x.sent || '').slice(11, 16);

function useMedia(query) {
  const [on, setOn] = useState(() => matchMedia(query).matches);
  useEffect(() => { const m = matchMedia(query), f = () => setOn(m.matches); f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f); }, [query]);
  return on;
}

async function readResumeFile(path) {
  const { token, repo } = ghCfg(), connection = jobConnection;
  const res = await fetch(`https://api.github.com/repos/${repo}/contents/${path}?t=${Date.now()}`, { headers: { ...ghHdrs(token), Accept: 'application/vnd.github.raw' }, cache: 'no-store' });
  HubSettingsRuntime.fileRead(connection, path, res.status);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub ${res.status}`);
  return res.blob();
}

// Every file is { value, loading, kept, error }: kept is the time of the copy on this device that is shown because GitHub gave none.
function useResumes(generation, repo) {
  const [, refresh] = useState(0);
  const store = useMemo(() => ({ files: new Map(), alive: true, sample: DEMO ? ResumesSample.make(sampleJobs('canada')) : null }), [generation, repo]);
  useEffect(() => { store.alive = true; return () => { store.alive = false; store.files.forEach(f => { if (String(f.value).startsWith('blob:')) URL.revokeObjectURL(f.value); }); }; }, [store]);
  const get = path => store.sample ? { value: store.sample.get(path) } : store.files.get(path) || {};
  const valueOf = async (path, blob) => path.endsWith('.json') ? Resumes.parse(path, await blob.text()) : URL.createObjectURL(blob);
  const open = async (path, rev = '', again = false) => {
    if (store.sample || !repo) return;
    const had = store.files.get(path);
    if (had && had.rev === rev && !again) return;
    const put = patch => { if (store.files.get(path) === file && store.alive) { Object.assign(file, patch); refresh(n => n + 1); } };
    const file = { rev, value: had?.value, loading: true };
    store.files.set(path, file); refresh(n => n + 1);
    const copy = await ResumeCopies.get(repo, path);
    let shown = null;
    if (copy) try { shown = await valueOf(path, copy.blob); put({ value: shown }); } catch { /* a damaged copy is read again */ }
    if (shown && rev && copy.rev === rev) return put({ loading: false });
    try {
      const blob = await readResumeFile(path);
      if (!blob) return put({ loading: false, value: undefined, missing: true });
      const value = await valueOf(path, blob);
      put({ loading: false, value });
      await ResumeCopies.put(repo, path, blob, rev, new Date().toISOString());
    } catch (error) { console.warn('Resume file not read', path, error); put({ loading: false, error, kept: shown ? copy.at : '' }); }
  };
  const index = get(Resumes.INDEX);
  return {
    index, facts: get(Resumes.FACTS), words: get(Resumes.WORDS), items: index.value?.items || [],
    connected: !!store.sample || !!repo, missing: !store.sample && (!repo || !!index.missing),
    version: item => get(Resumes.versionPath(item.k)), page: item => get(Resumes.pagePath(item.k)),
    openFinder: again => { void open(Resumes.INDEX, '', again); void open(Resumes.FACTS, '', again); },
    openWords: again => void open(Resumes.WORDS, '', again),
    openVersion: (item, again) => { void open(Resumes.versionPath(item.k), item.rev, again); void open(Resumes.pagePath(item.k), item.rev, again); },
  };
}
// the finder shows its kept copy when GitHub cannot be reached, so the page that blocks everything else stays away from it
const resumesKept = async () => tabFromUrl() === 'library' && !!await ResumeCopies.get(ghCfg().repo, Resumes.INDEX);

function ResumeNotice({ file, again, what }) {
  if (!file.error) return null;
  const at = file.kept && `${shortDay(file.kept)} ${Book.timeOf(file.kept)}`;
  return <p className="rz-notice" role="status">{file.kept ? T(`没有连上你的仓库。这里是 ${at} 读到的内容。`, `Your repository could not be reached. This is the copy loaded ${at}.`) : what || T('没能读取简历。', 'The resumes could not be loaded.')}
    <button type="button" className="btn btn-sm" onClick={again}>{T('重试','Retry')}</button></p>;
}
function ResumeLink({ go, page, id, className, children, ...rest }) {
  const hash = resumeHash(page, id);
  return <a {...rest} className={className} href={tabHref('library') + hash} onClick={e => { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); go('library', { hash }); }}>{children}</a>;
}
const ResumeBack = ({ go }) => <button type="button" className="back-link" onClick={() => go('library')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>{T('简历库','Resumes')}</button>;

// The page as printed, with a red line under the words he says differently now
function ResumePage({ item, rz, className = '' }) {
  const page = rz.page(item), own = rz.version(item).value, facts = rz.facts.value;
  const marks = own ? own.rows.filter(r => Resumes.sayOf(facts, r)).flatMap(r => r.kind === 'head' ? [r.b] : own.geo.filter(g => g[1] >= r.b[1] - 4 && g[3] <= r.b[3] + 4)) : [];
  return <div className={`pagepic ${className}`} aria-busy={!page.value && !page.error}>
    {page.value ? <img src={page.value} alt={T(`发给 ${item.emp} 的简历`, `Resume for ${item.emp}`)}/> : page.error && <p>{T('没能读取这一页。','This page could not be loaded.')}</p>}
    {page.value && marks.map((g, i) => <i key={i} style={{ left: `${g[0] / 10}%`, top: `${g[1] / 10}%`, width: `${(g[2] - g[0]) / 10}%`, height: `${(g[3] - g[1] + 3) / 10}%` }}/>)}
  </div>;
}

function Marked({ text, q }) {
  const w = q.trim().toLowerCase(), i = w ? text.toLowerCase().indexOf(w) : -1;
  return i < 0 ? text : <>{text.slice(0, i)}<mark>{text.slice(i, i + w.length)}</mark>{text.slice(i + w.length)}</>;
}

function ResumesTab({ rz, loading, rows, jobs, go, hash, library, renderJob, uploads }) {
  const route = resumeRoute(hash), [slow, setSlow] = useState(false);   // on a slow connection the resume comes before its application
  useEffect(() => { setSlow(false); if (!loading) return; const t = setTimeout(() => setSlow(true), 1500); return () => clearTimeout(t); }, [loading]);
  const found = useMemo(() => Resumes.match(rz.items, jobs), [rz.items, jobs]);
  if (!rz.index.value) return <><SubNav tab="library" go={go}/><PageHead title={T('简历库','Resumes')}/>{rz.index.error ? <ResumeNotice file={rz.index} again={() => rz.openFinder(true)}/> : <DeskSkeleton/>}</>;
  if (loading && !slow) return route.page ? <DeskSkeleton/> : <><SubNav tab="library" go={go}/><PageHead title={T('简历库','Resumes')}/><DeskSkeleton/></>;
  const item = route.page === 'version' && rz.items.find(x => x.k === route.id);
  if (item) { resumeView.last = item.k; const job = found.get(item.k); return job ? renderJob(job) : <HeldAlone key={item.k} item={item} rz={rz} go={go}/>; }
  if (route.page === 'thing' && rz.facts.value?.things[route.id] && !rz.facts.value.things[route.id].basic) return <ThingPage key={route.id} id={route.id} rz={rz} go={go}/>;
  const where = new Map(rows.map(r => [r.job, r.where]));
  return <><SubNav tab="library" go={go}/><ResumeFinder rz={rz} go={go} whereOf={x => where.get(found.get(x.k)) || ''} library={library} uploads={uploads}/></>;
}

function ResumeFinder({ rz, go, whereOf, library, uploads }) {
  const view = resumeView, [, redraw] = useState(0), set = patch => { Object.assign(view, patch); redraw(n => n + 1); };
  const phone = useMedia('(max-width:760px)'), wide = useMedia('(min-width:1001px)');
  const items = rz.items, facts = rz.facts.value, q = view.q;
  const scope = view.scope === 'uploads' && !library.length ? 'sent' : view.scope, listing = scope === 'sent' || scope === 'un';
  const all = listing ? Resumes.find(items, { sent: scope === 'sent', q }) : [], hits = view.kind ? all.filter(x => x.kind === view.kind) : all;
  const groups = [], add = (title, x) => { let g = groups.find(g => g.title === title); if (!g) groups.push(g = { title, list: [] }); g.list.push(x); };
  const talks = x => ['talking', 'offer'].includes(whereOf(x));
  hits.filter(talks).forEach(x => add(T('沟通中','Talking'), x));
  hits.filter(x => !talks(x)).forEach(x => add(!x.sent ? T('还没投出','Not sent yet') : T(`${weekdayName(sentDay(x))}，${shortDay(sentDay(x))}`, `${weekdayName(sentDay(x))}, ${shortDay(sentDay(x))}`), x));
  const first = groups[0]?.list[0], picked = hits.find(x => x.k === view.sel) || first;
  const [look, setLook] = useState(picked);   // the page beside the list follows the pointer after a short rest
  useEffect(() => { const t = setTimeout(() => setLook(picked), look ? 120 : 0); return () => clearTimeout(t); }, [picked]);
  useEffect(() => { if (wide && listing && look) rz.openVersion(look); }, [wide, listing, look]);
  useEffect(() => { if (scope === 'facts') rz.openWords(); }, [scope, rz.words]);
  useEffect(() => { const b = view.last && document.querySelector(`[data-row="${CSS.escape(view.last)}"]`); view.last = ''; if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'center' }); } }, []);
  const openVersion = x => go('library', { hash: resumeHash('version', x.k) });
  const scopes = [['sent', T('已投','Sent'), items.filter(x => x.sent).length], ['un', T('未投','Not sent'), items.filter(x => !x.sent).length], ['facts', T('经历','Facts'), Resumes.named(facts).length], ...(library.length ? [['uploads', T('上传的','Uploaded'), library.length]] : [])];
  const kinds = [...resumeKinds(), ...[...new Set(all.map(x => x.kind))].filter(k => !resumeKinds().some(x => x[0] === k)).map(k => [k, k])];
  const chosen = wide && picked;
  return <div className="rz">{scope !== 'uploads' && <PageHead title={T('简历库','Resumes')}/>}<ResumeNotice file={rz.index} again={() => rz.openFinder(true)}/>
    <div className={listing ? 'find' : ''}><div>
      <div className="scopes" role="group">{scopes.map(([id, label, n]) => <button type="button" key={id} data-scope={id} aria-pressed={scope === id} onClick={() => set({ scope: id, kind: '' })}>{label}<span>{n}</span></button>)}</div>
      {listing && <>
        <label className="field" htmlFor="resume-search"><Icon name="search" size={20}/><span className="sr-only">{T('雇主或职位','Employer or title')}</span><input id="resume-search" type="search" autoComplete="off" placeholder={T('雇主或职位','Employer or title')} value={q} onChange={e => set({ q: e.target.value, sel: '' })} onKeyDown={e => { if (e.key === 'Enter' && picked && !e.nativeEvent.isComposing) { e.preventDefault(); openVersion(picked); } }}/></label>
        <div className="kinds" role="group" aria-label={T('简历种类','Kind of resume')}><button type="button" aria-pressed={!view.kind} onClick={() => set({ kind: '' })}>{T('全部','All')}</button>{kinds.filter(([id]) => id === view.kind || all.some(x => x.kind === id)).map(([id, name]) => <button type="button" key={id} data-kind={id} aria-pressed={view.kind === id} onClick={() => set({ kind: id })}>{name}<span>{all.filter(x => x.kind === id).length}</span></button>)}</div>
        {groups.map((g, i) => <section className="grp-r" key={g.title}><h2>{g.title}{!(g.list[0] && talks(g.list[0])) && <span>{g.list[0].sent ? T(`投了 ${g.list.length} 份`, `${g.list.length} sent`) : g.list.length}</span>}{!i && <span className="c3">{T('页面第一项','First on the page')}</span>}</h2>
          {g.list.map(x => <div className="rr" key={x.k} data-on={chosen === x || undefined}><button type="button" data-row={x.k} onPointerEnter={() => { if (wide && x !== picked) set({ sel: x.k }); }} onFocus={() => { if (wide && x !== picked) set({ sel: x.k }); }} onClick={() => openVersion(x)}>
            <b><Marked text={x.emp} q={q}/></b><span className="role"><Marked text={x.title} q={q}/>{Resumes.twins(items, x) && `, ${x.branch}`}</span><span className="first">{phone ? x.sent && shortDay(sentDay(x)) : Resumes.thing(facts, x.lead).name}</span></button></div>)}</section>)}
        {!hits.length && <p>{q.trim() ? T(`没有找到「${q.trim()}」`, `Nothing found for “${q.trim()}”`) : T('这一组还是空的','Nothing in this group')}</p>}
      </>}
      {scope === 'facts' && (rz.words.value && facts ? Resumes.named(facts).map(id => ({ id, f: facts.things[id], ...Resumes.count(facts, rz.words.value, items, id) })).sort((a, b) => b.sent - a.sent).map(x =>
        <ResumeLink go={go} page="thing" id={x.id} className="thing" key={x.id}><b>{x.f.name}</b><span>{x.f.full}</span><span>{T(`投过 ${x.sent} 份`, `${x.sent} sent`)}</span><span className="oldw">{!!x.old && T(`${x.old} 份是旧说法`, `${x.old} in old words`)}</span></ResumeLink>)
        : rz.words.error || rz.facts.error ? <ResumeNotice file={rz.words.error ? rz.words : rz.facts} again={() => { rz.openFinder(true); rz.openWords(true); }}/> : <DeskSkeleton/>)}
      {scope === 'uploads' && uploads}
    </div>{wide && listing && look && <button type="button" className="look" onClick={() => openVersion(look)} aria-label={T(`打开发给 ${look.emp} 的简历`, `Open the resume for ${look.emp}`)}><ResumePage item={look} rz={rz}/></button>}</div></div>;
}

// An application page waits for the list of versions, so it is drawn once and not first without its resume
function WithResumes({ rz, children }) {
  const drawn = useRef(false);
  if (rz.missing || rz.index.value || rz.index.error) drawn.current = true;
  return drawn.current ? children : <DeskSkeleton/>;
}

// ───── one version: the head of the application page, then what the employer holds ─────
function VersionHead({ item, name, role, facts, does, stamp, sent, acts, headRef }) {
  const qa = item.qa || [];
  return <div className="vhead">
    <header className="jh"><h1 id="job-sheet-title" ref={headRef} tabIndex={-1}>{name}</h1><p className="jh-role">{role}</p>
      <p className="facts">{facts}<span className="kind-of">{T(`${resumeKind(item.kind)}简历`, `${resumeKind(item.kind)} resume`)}</span></p>
      <p className="sent-line">{sent}</p>{does && <p className="they">{does}</p>}<div className="acts">{acts}</div>{stamp}</header>
    <div className="qas">{!!qa.length && <section><h2>{T('他们可能会问','They may ask')}</h2><dl className="qa">{qa.map(([ask, answer], i) => <React.Fragment key={i}>{ask && <dt>{ask}</dt>}<dd>{answer}</dd></React.Fragment>)}</dl></section>}
      {item.ask && <AskThem item={item} className="on-phone"/>}</div>
  </div>;
}
const AskThem = ({ item, className = '' }) => <section className={`gap ${className}`}><h2>{T('问他们','Ask them')}</h2><p>{item.ask[0].toUpperCase() + item.ask.slice(1)}</p></section>;

function NeverSay({ facts, entry, hot }) {
  const never = Resumes.neverOf(facts, entry.th, entry.lines);
  return never.length ? <p className={`never${hot ? ' hot' : ''}`}><b>{T('不要说','Never say')}</b> {never.join(', ')}</p> : null;
}
function ThingName({ facts, id, go }) {
  const f = Resumes.thing(facts, id);
  return facts?.things[id] && !f.basic ? <ResumeLink go={go} page="thing" id={id} className="nm">{f.name}</ResumeLink> : <span className="nm">{f.name}</span>;
}

// Each note stands beside its line; where two would touch, the lower one moves down
function HeldNotes({ item, rz, own, go }) {
  const box = useRef(null), facts = rz.facts.value;
  const notes = Resumes.entries(own.rows).map(entry => ({ entry, says: [entry.head, ...entry.lines].map(r => [r, Resumes.sayOf(facts, r)]).filter(x => x[1]) })).filter(n => n.says.length || Resumes.neverOf(facts, n.entry.th, n.entry.lines).length);
  React.useLayoutEffect(() => {
    const el = box.current, page = el.querySelector('.pagepic'), wires = el.querySelector('.wires');
    const place = () => {
      const N = [...el.querySelectorAll('.note-r')], h = page.offsetHeight, w = page.offsetWidth, left = el.querySelector('.notes').offsetLeft; let floor = 0;
      const Y = N.map(n => { const y = Math.max(n.dataset.y / 1000 * h - 3, floor); floor = y + n.offsetHeight + 18; return y; });
      let over = Math.max(0, floor - 18 - h);
      for (let i = N.length - 1; i >= 0 && over > 0; i--) { const max = (i === N.length - 1 ? h : Y[i + 1] - 18) - N[i].offsetHeight; if (Y[i] > max) Y[i] = Math.max(0, max); else break; }
      // too many notes for the page: they run on below it, never over each other
      for (let i = 1; i < N.length; i++) Y[i] = Math.max(Y[i], Y[i - 1] + N[i - 1].offsetHeight + 18);
      el.style.minHeight = N.length ? `${Y.at(-1) + N.at(-1).offsetHeight}px` : '';
      N.forEach((n, i) => { n.style.top = `${Y[i]}px`; const a = n.dataset.y / 1000 * h + 9, b = Y[i] + 12, x = left - 26 - i % 4 * 6; wires.children[i].setAttribute('d', `M${w * .915} ${a}H${x}L${x} ${b}H${left - 10}`); });
    };
    place();
    const watch = new ResizeObserver(place); watch.observe(el); el.querySelectorAll('.note-r').forEach(n => watch.observe(n));
    return () => watch.disconnect();
  }, [own, facts, lang]);
  return <div className="held" ref={box}><div><ResumePage item={item} rz={rz}/></div>
    <div className="notes">{notes.map(({ entry, says }) => <div className="note-r" key={entry.th + entry.head.t} data-y={says.length ? says[0][0].b[1] : entry.head.b[1]}><ThingName facts={facts} id={entry.th} go={go}/>{says.map(([r, say]) => <p className="sayit" key={r.t}>{say}</p>)}<NeverSay facts={facts} entry={entry} hot={says.length > 0}/></div>)}</div>
    <svg className="wires" aria-hidden="true">{notes.map(({ entry, says }) => <path key={entry.th + entry.head.t} className={says.length ? 'red' : ''}/>)}</svg></div>;
}

function HeldBody({ item, rz, go, children }) {
  const narrow = useMedia('(max-width:1000px)'), [picture, setPicture] = useState(false), letterAt = useRef(null);
  useEffect(() => { rz.openVersion(item); }, [item]);
  const file = rz.version(item), own = file.value, facts = rz.facts.value;
  const again = () => { rz.openFinder(true); rz.openVersion(item, true); };
  if (!own) return <div className="rz">{file.error ? <ResumeNotice file={file} again={again} what={T('没能读取这份简历。','This resume could not be loaded.')}/> : <DeskSkeleton/>}{children}</div>;
  const entries = Resumes.entries(own.rows), on = new Set(own.rows.map(r => r.th)), left = Resumes.named(facts).filter(id => !on.has(id));
  const differ = own.rows.map(r => [r, Resumes.sayOf(facts, r)]).filter(x => x[1]);
  const about = { unsure: T('起草过，记录没有说明是否寄出','Drafted. The record does not show whether it went.'), 'not sent': T('起草过，没有寄出','Drafted, not sent'), 'later rewrite': T('不是他们手里那封：这个文件是后来重写的','Not the one they hold: this file is a later rewrite') }[own.ls];
  const letter = <section className="sec-r" ref={letterAt}><h2>{own.letter ? T('求职信','Letter') : T('没有求职信','No letter')}{own.letter && about && <span>{about}</span>}</h2>{own.letter && <div className="letter">{Resumes.letterParts(facts, own.letter).map((p, i) => typeof p === 'string' ? p : <React.Fragment key={i}><u>{p[0]}</u><ins>{p[1]}</ins></React.Fragment>)}</div>}</section>;
  const form = !!own.ans?.length && <section className="gap"><h2>{T('表格上写的','On the form')}</h2><dl className="pairs">{own.ans.map(([a, b], i) => <div key={i}><dt>{a}</dt><dd>{b}</dd></div>)}</dl></section>;
  const absent = !!left.length && <section className="gap"><h2>{T('这一页上没有','Not on this page')}</h2><div className="names-r">{left.map(id => <ResumeLink go={go} page="thing" id={id} key={id}>{facts.things[id].name}</ResumeLink>)}</div></section>;
  const notice = <ResumeNotice file={rz.index.error ? rz.index : file} again={again}/>;
  if (!narrow) return <div className="rz">{notice}<HeldNotes item={item} rz={rz} own={own} go={go}/><div className="under"><div>{letter}{children}</div><div>{item.ask && <AskThem item={item}/>}{form}{absent}</div></div></div>;
  return <div className="rz">{notice}
    {!!differ.length && <section className="differs"><h2>{T('现在换个说法','Say it differently now')}</h2><ul className="differ">{differ.map(([r, say]) => <li key={r.t}><span>{Resumes.thing(facts, r.th).name}</span><p className="sayit">{say}</p></li>)}</ul></section>}
    <div className="seg switch2" role="group" aria-label={T('看什么','What to show')}><button type="button" aria-pressed={!picture} onClick={() => setPicture(false)}>{T('简历','Resume')}</button><button type="button" aria-pressed="false" onClick={() => letterAt.current.scrollIntoView({ block: 'start' })}>{T('求职信','Letter')}</button><button type="button" aria-pressed={picture} onClick={() => setPicture(true)}>{T('原页','Picture')}</button></div>
    {picture ? <ResumePage item={item} rz={rz}/> : <div>{entries.map(entry => <section className="ent" key={entry.th + entry.head.t}><h3>{Resumes.thing(facts, entry.th).basic ? entry.head.t : Resumes.thing(facts, entry.th).name}{entry.head.d && <span>{entry.head.d}</span>}</h3>
      {Resumes.sayOf(facts, entry.head) && <><p className="old-w">{entry.head.t}</p><p className="sayit">{Resumes.sayOf(facts, entry.head)}</p></>}
      {entry.lines.filter(r => r.kind !== 'sub' || Resumes.thing(facts, entry.th).basic).map(r => { const say = Resumes.sayOf(facts, r); return say ? <React.Fragment key={r.t}><p className="old-w">{r.t}</p><p className="sayit">{say}</p></React.Fragment> : <p key={r.t}>{r.t}</p>; })}<NeverSay facts={facts} entry={entry} hot={[entry.head, ...entry.lines].some(r => Resumes.sayOf(facts, r))}/></section>)}</div>}
    <div className="gap">{letter}{children}{form}{absent}</div></div>;
}

const SentStamp = ({ sent, got, when }) => <div className={`stamp${sent ? '' : ' off'}`}><big>{!sent ? T('未投出','Not sent') : got ? T('已送达','Received') : T('已投出','Sent')}</big>{sent && when}</div>;
const sentWords = (sent, got, day, time) => !sent ? T('未投出','Not sent') : `${got ? T('已送达','Received') : T('已投出','Sent')} ${day}${time ? `, ${time}` : ''}`;

// a version whose application is not in this list of applications: the same page without its status and tabs
function HeldAlone({ item, rz, go }) {
  const h1 = useRef(null);
  useEffect(() => { scrollTo(0, 0); h1.current?.focus({ preventScroll: true }); }, []);
  const day = shortDay(sentDay(item));
  return <div className="job-detail-sheet rz-page"><ResumeBack go={go}/><div className="rz"><VersionHead item={item} name={item.emp} role={item.title} headRef={h1} does={item.does} sent={sentWords(!!item.sent, item.got, day, sentTime(item))}
    facts={ApplyKits.url(item.url) && <a href={item.url} target="_blank" rel="noreferrer">{T('招聘页面','Posting')} <Icon name="open" size={14}/></a>} stamp={<SentStamp sent={!!item.sent} got={item.got} when={`${day} ${sentTime(item)}`}/>}/></div><HeldBody item={item} rz={rz} go={go}/></div>;
}

// ───── one thing: what to say, and every page that carries it ─────
function MiniPage({ page, geo, id, go, named }) {
  const { item, rows } = page, inside = g => rows.some(r => g[1] >= r.top - 3 && g[3] <= r.bottom + 3);
  const path = list => list.map(g => `M${g[0]} ${Math.round(g[1] * 1.294)}h${g[2] - g[0]}v${Math.max(9, Math.round((g[3] - g[1]) * .72))}h-${g[2] - g[0]}z`).join('');
  const title = item.title.replace(/\s*\([A-Z]{1,4}\d{4,}\)/, '');
  return <ResumeLink go={go} page="version" id={item.k} className={`mini${item.sent ? '' : ' un'}`} title={`${item.emp}, ${item.title}`} aria-label={`${item.emp}, ${item.title}`}><svg viewBox="0 0 1000 1294" aria-hidden="true"><path className="g" d={path(geo.filter(g => !inside(g)))}/><path className="l" d={path(geo.filter(inside))}/></svg>{named && <><b>{item.emp}</b><span>{title}</span></>}</ResumeLink>;
}
function ThingPage({ id, rz, go }) {
  const h1 = useRef(null), facts = rz.facts.value, f = facts.things[id], words = rz.words.value;
  useEffect(() => { scrollTo(0, 0); h1.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { rz.openWords(); }, [rz.words]);
  const groups = useMemo(() => words ? Resumes.wordings(facts, words, rz.items, id) : [], [words, facts, rz.items, id]);
  return <div className="job-detail-sheet rz-page"><ResumeBack go={go}/><div className="rz"><div className="fact-head"><div><h1 ref={h1} tabIndex={-1}>{f.name}</h1><p>{f.full}</p><p>{f.when}</p></div>
      {!!f.say.length && <div><h2>{T('可以说','Say')}</h2><ul>{f.say.map(s => <li key={s}>{s}</li>)}</ul></div>}{!!f.never.length && <div><h2 className="no">{T('不要说','Never say')}</h2><ul>{f.never.map(s => <li key={s}>{s}</li>)}</ul></div>}</div>
    <ResumeNotice file={rz.words} again={() => rz.openWords(true)}/>{!words && !rz.words.error && <DeskSkeleton/>}
    {groups.map(g => { const big = g.old || g.pages.length <= 9, un = g.pages.length - g.sent;
      const count = [g.sent && T(`投过 ${g.sent} 份`, `${g.sent} sent`), un && T(`未投 ${un} 份`, `${un} not sent`), g.first && T(`${g.first} 份放在最前`, `first on the page for ${g.first}`), g.different > 1 && T(`${g.different} 种写法`, `in ${g.different} wordings`)].filter(Boolean).join(T('，', ', '));
      return <section className={`word${g.old ? ' old' : ''}`} key={g.key}><blockquote>{g.key === 'few' ? T(`另外 ${g.wordings} 种写法`, `${g.wordings} other wordings`) : g.text}</blockquote>{g.say && <p className="use"><b>{T('现在说','Say')}</b> {g.say}</p>}{g.heads.map(([was, say]) => <p className="use" key={was}><u>{was}</u> <b>{T('现在说','Say')}</b> {say}</p>)}<p className="cnt">{count}</p>
        <div className={`minis${big ? ' big' : ''}`}>{[...g.pages.filter(p => p.item.sent), ...g.pages.filter(p => !p.item.sent)].map(p => <MiniPage key={p.item.k} page={p} geo={words.pages[p.item.k].geo} id={id} go={go} named={big}/>)}</div></section>; })}</div></div>;
}
