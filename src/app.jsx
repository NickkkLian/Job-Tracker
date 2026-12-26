const { useState, useEffect, useRef, useMemo } = React;

// ════════════════════════════════════════════════════════════════
// Bilingual engine — the preference is kept in localStorage under `pha-lang`.
// English by default, 中文 via the toggle. T(zh, en) picks the string; stored enum values
// (status / region ids) and the AI prompt templates are never translated.
// ════════════════════════════════════════════════════════════════
let lang = (() => { try { return localStorage.getItem(HubSettingsContract.preferenceKey("pha-lang")) === 'zh' ? 'zh' : 'en'; } catch (e) { return 'en'; } })();
const T = (zh, en) => lang === 'en' ? en : zh;
let _langSubs = [];
function toggleLang() {
  lang = lang === 'en' ? 'zh' : 'en';
  try { localStorage.setItem(HubSettingsContract.preferenceKey("pha-lang"), lang); } catch (e) {}
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh';
  _langSubs.slice().forEach(fn => { try { fn(); } catch (e) {} });
}
// One top-level subscription is enough: re-rendering App cascades through the whole tree
// (components aren't memoised), so every T() is re-evaluated.
/* Close modals on Esc (accessibility: click-to-close on the backdrop is unusable from the
   keyboard; the right answer is Esc, not a tabindex on a full-screen overlay that creates
   one giant fake focus stop). */
function useEscapeClose(onClose) {
  useEffect(() => {
    if (!onClose) return;
    const h = e => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onClose]);
}

function useLangToggle() {
  const [, f] = useState(0);
  useEffect(() => {
    const fn = () => f(x => x + 1);
    _langSubs.push(fn);
    return () => { _langSubs = _langSubs.filter(x => x !== fn); };
  }, []);
}

// ════════════════════════════════════════════════════════════════
// GITHUB STORAGE
// ════════════════════════════════════════════════════════════════

const LOCAL_PRE  = 'jobapp:';

// ?demo=1 — sample data, nothing saved: lets a visitor try the UI without a GitHub repo.
// ?tab=tracker|insights|… — open a tab directly.
const DEMO = /[?&]demo=1\b/.test(location.search);
const URL_TAB = new URLSearchParams(location.search).get('tab') || '';
// Demo data, per region, every company made up. Canada tells the whole story: two part-time jobs that overlap for a few
// weeks and together pass 30 hours a week (so the hours ledger shows the weekly cap at work), an offer, an interested
// role whose deadline has passed. Two more regions have a few rows; the rest are empty, which shows the empty state.
// Local calendar date (YYYY-MM-DD). toISOString() is the UTC date, which is already tomorrow in the evening west of UTC.
function localISO(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function sampleJobs(region = 'canada') {
  const ago = n => new Date(Date.now() - n * 86400000).toISOString();
  const day = n => localISO(new Date(Date.now() + n * 86400000));
  if (region === 'usa') return [
    { id:'demo-us1', dateAdded:ago(3),  status:'interested',   priority:'T1', company:'Northgate Datalab',   role:'Junior Data Scientist',  location:'Boston, MA',        salaryRange:'$95k – $110k', applicationDeadline:day(12), noc:'', empType:'', applyMethod:'Greenhouse', weeklyHours:'', startDate:'', endDate:'', notes:'', jdText:'Forecasting and experimentation for a logistics marketplace: Python, SQL, causal inference basics.' },
    { id:'demo-us2', dateAdded:ago(9),  status:'applied',      priority:'T2', company:'Larkspur Mutual',     role:'Data Analyst',           location:'Chicago, IL',       salaryRange:'$78k – $88k',  applicationDeadline:'', noc:'', empType:'', applyMethod:'Workday', weeklyHours:'', startDate:'', endDate:'', notes:'', jdText:'Claims analytics: SQL, Tableau, quarterly loss-ratio reviews with actuaries.' },
    { id:'demo-us3', dateAdded:ago(16), status:'interviewing', priority:'T1', company:'Bluefin Parcel',      role:'Analytics Engineer',     location:'Remote (US)',       salaryRange:'$105k',        applicationDeadline:'', noc:'', empType:'', applyMethod:'Direct', weeklyHours:'', startDate:'', endDate:'', notes:'Take-home due Monday.', jdText:'Own the dbt project behind delivery-time reporting; partner with operations.' },
    { id:'demo-us4', dateAdded:ago(25), status:'rejected',     priority:'T3', company:'Juniper Row Health',  role:'Business Analyst',       location:'Philadelphia, PA',  salaryRange:'',             applicationDeadline:'', noc:'', empType:'', applyMethod:'Easy Apply', weeklyHours:'', startDate:'', endDate:'', notes:'', jdText:'Requirements, process maps and KPI definitions for a clinic network.' },
  ];
  if (region === 'uk') return [
    { id:'demo-uk1', dateAdded:ago(4),  status:'interested',         priority:'T1', company:'Brackenmoor Water',  role:'Data Analyst',       location:'Leeds',       salaryRange:'£34k – £38k', applicationDeadline:day(20), noc:'', empType:'', applyMethod:'Direct', weeklyHours:'', startDate:'', endDate:'', notes:'', jdText:'Leakage and demand dashboards; Power BI, SQL Server.' },
    { id:'demo-uk2', dateAdded:ago(11), status:'applied',            priority:'T2', company:'Quillfeather Retail', role:'Insight Analyst',   location:'London',      salaryRange:'£40k',        applicationDeadline:'', noc:'', empType:'', applyMethod:'Workday', weeklyHours:'', startDate:'', endDate:'', notes:'', jdText:'Basket analysis and promotion read-outs for a grocery chain.' },
    { id:'demo-uk3', dateAdded:ago(19), status:'applied',            priority:'T3', company:'Osprey & Finch Logistics', role:'Reporting Analyst', location:'Glasgow', salaryRange:'',          applicationDeadline:'', noc:'', empType:'', applyMethod:'Easy Apply', weeklyHours:'', startDate:'', endDate:'', notes:'', jdText:'Weekly warehouse KPI packs; Excel and SQL.' },
    { id:'demo-uk4', dateAdded:ago(33), status:'interview_rejected', priority:'T2', company:'Tallowby Fintech',   role:'Product Analyst',    location:'Manchester',  salaryRange:'£45k',        applicationDeadline:'', noc:'', empType:'', applyMethod:'Lever', weeklyHours:'', startDate:'', endDate:'', notes:'Final round; they hired internally.', jdText:'Funnel analysis and experiment design for a payments app.' },
  ];
  if (region !== 'canada') return [];
  const core = [
    { id:'demo1', dateAdded:ago(2),  status:'interested',         priority:'T1', company:'Northwind Analytics', role:'Data Analyst',                 location:'Vancouver, BC',          salaryRange:'$65k – $75k', applicationDeadline:day(9), noc:'21223', empType:'', applyMethod:'Greenhouse', weeklyHours:'', startDate:'', endDate:'', notes:'Referred by a former classmate.', jdText:'Own reporting for the growth team: SQL, Python (pandas), Looker dashboards and experiment read-outs. To apply, tell us about one analysis that changed a decision.' },
    { id:'demo2', dateAdded:ago(6),  status:'applied',            priority:'T2', company:'Fathom Robotics',     role:'Junior Software Engineer',     location:'Toronto, ON (hybrid)',   salaryRange:'$80k – $95k', applicationDeadline:'',     noc:'21232', empType:'', applyMethod:'Workday',    weeklyHours:'', startDate:'', endDate:'', notes:'', jdText:'Build internal tooling in TypeScript and Python for a fleet-operations team. Tests, code review, on-call rotation after six months.' },
    { id:'demo3', dateAdded:ago(14), status:'interviewing',       priority:'T1', company:'Cascade Health',      role:'Business Intelligence Analyst', location:'Burnaby, BC',           salaryRange:'$70k – $82k', applicationDeadline:'',     noc:'21223', empType:'', applyMethod:'Direct',     weeklyHours:'', startDate:'', endDate:'', notes:'Second round on Thursday — case study on readmission rates.', jdText:'Maintain the clinical operations data mart (dbt, BigQuery) and ship weekly KPI packs to regional directors.' },
    { id:'demo4', dateAdded:ago(150),status:'working',            priority:'',   company:'Harbourline Logistics', role:'Operations Analyst',         location:'Richmond, BC',           salaryRange:'$58k',        applicationDeadline:'',     noc:'21231', empType:'T4 employee', applyMethod:'Referral', weeklyHours:'20', startDate:day(-120), endDate:'', notes:'', jdText:'Route optimisation, dock scheduling, weekly throughput reporting.' },
    { id:'demo5', dateAdded:ago(21), status:'rejected',           priority:'T3', company:'Glacier Capital',     role:'Investment Analyst',           location:'Vancouver, BC',          salaryRange:'',            applicationDeadline:'',     noc:'11101', empType:'', applyMethod:'Easy Apply', weeklyHours:'', startDate:'', endDate:'', notes:'Auto-rejection after 3 days.', jdText:'Support the public-equities team with models, screens and memo drafts.' },
    { id:'demo6', dateAdded:ago(30), status:'interview_rejected', priority:'T2', company:'Pinecrest Software',  role:'Product Analyst',              location:'Remote (Canada)',        salaryRange:'$72k',        applicationDeadline:'',     noc:'21223', empType:'', applyMethod:'Lever',      weeklyHours:'', startDate:'', endDate:'', notes:'Got to the final round; they went with an internal candidate.', jdText:'Define product metrics, instrument events, run funnel analyses and write decision memos.' },
    { id:'demo7', dateAdded:ago(70), status:'working',            priority:'',   company:'Saltmarsh Policy Lab', role:'Research Assistant (part-time)', location:'Vancouver, BC', salaryRange:'$28/h', applicationDeadline:'', noc:'41200', empType:'T4 employee', applyMethod:'Direct', weeklyHours:'15', startDate:day(-60), endDate:day(-18), notes:'Contract ended after the survey project.', jdText:'Survey data cleaning and literature summaries for a housing-policy project.' },
    { id:'demo8', dateAdded:ago(40), status:'offered',            priority:'T2', company:'Kittiwake Freight',    role:'Data Engineer',                 location:'Delta, BC',     salaryRange:'$84k',  applicationDeadline:'', noc:'21223', empType:'', applyMethod:'Referral', weeklyHours:'', startDate:'', endDate:'', notes:'Offer in hand — answer due next Friday.', jdText:'Airflow pipelines for container tracking; Python, SQL, a little Terraform.' },
    { id:'demo9', dateAdded:ago(12), status:'interested',         priority:'T3', company:'Tidewrack Energy', role:'Analytics Intern',            location:'Victoria, BC',  salaryRange:'$24/h', applicationDeadline:day(-3), noc:'', empType:'', applyMethod:'Direct', weeklyHours:'', startDate:'', endDate:'', notes:'', jdText:'Summer internship: metering data, Python notebooks, one presentation to the board.' },
  ];
  // Sample rows are varied on purpose: three lists whose lengths share no factor with the four tiers, so no tier shows one title or one city over and over
  const savedRoles=['Reporting Analyst','Data Analyst, Customer Insights','Junior Data Engineer','Operations Research Analyst','Product Analyst','LLM Evaluation Analyst','Business Systems Analyst','Analytics Engineer','Research Assistant, Housing Data','Junior Quant Developer','Revenue Operations Analyst'];
  const savedCompanies=['Cedar Street Foods','North Bay Transit','Seabrook Housing','Oakfield Systems','Stillwater Research','Fieldstone Energy','Juniper Ridge Logistics','Lumen & Hart','Mosscliff Health','Driftwood Games','Orca Bay Energy','Redcedar Systems','Ashgrove Capital'];
  const savedPlaces=['Vancouver, BC','Burnaby, BC','Toronto, ON','Remote (Canada)','Calgary, AB','Victoria, BC','Montréal, QC'];
  const saved=Array.from({length:38},(_,i)=>({id:`demo-saved-${i}`,company:i===0?'Kittiwake Freight':savedCompanies[(i*5)%13],role:savedRoles[(i*3)%11],status:'interested',priority:`T${i%4+1}`,dateAdded:ago(i<8?35+i*4:2+i%25),location:savedPlaces[(i*2)%7],salaryRange:'$65k – $80k',applicationDeadline:i===0?day(9):'',postingUrl:i<3?`https://www.linkedin.com/jobs/view/900000000${i}`:`https://example.com/jobs/saved-${i}`,jdText:'SQL reporting and clear operational analysis.'}));
  const sentRoles=['Data Analyst','Product Analyst','Reporting Analyst','Business Analyst','Analytics Engineer','Operations Analyst','Junior Data Scientist'];
  const sent=Array.from({length:11},(_,i)=>({id:`demo-waiting-${i}`,company:['Maple Coast Bank','Clearwater Supply','Westport Research','Bayside Housing','Harrow & Vale'][i%5],role:sentRoles[(i*3)%7],status:'applied',priority:'T2',dateAdded:ago(3+i*3),appliedAt:ago(2+i*3+(i===10?8:0)),location:savedPlaces[(i*3+1)%7],salaryRange:'$70k – $85k',applicationDeadline:''}));
  return [...core.map(j=>j.id==='demo7'?{...j,status:'rejected'}:j),...saved,...sent,{id:'demo-talking',company:'Pine Bay Transit',role:'Operations Analyst',status:'interviewing',priority:'T1',dateAdded:ago(12),location:'Vancouver, BC',notes:'First call on Friday'}];

}

// Demo profile: a made-up person (every name, address and number here is invented), so the demo's prompt buttons have
// a profile to be built from — without it every one of them was disabled, and a visitor never saw what a prompt looks like.
function sampleProfile() {
  const ago = n => new Date(Date.now() - n * 86400000).toISOString();
  const sections = [
    { id:'demo-p1', name:'Contact & Links', source:'template', addedAt:ago(40), content:'Full name: Sam Example\nLocation: Vancouver, BC, Canada\nEmail: sam@example.com\nPortfolio: example.com/sam' },
    { id:'demo-p2', name:'Experience', source:'manual', addedAt:ago(40), content:'Harbourline Logistics — Operations Analyst (Richmond, BC) | Apr 2026 – Present\n• Rebuilt the weekly throughput report in SQL and Looker; the operations review went from two hours to thirty minutes\n• Modelled dock scheduling in Python; peak-hour truck waits fell by a fifth\n\nSaltmarsh Policy Lab — Research Assistant, part-time (Vancouver, BC) | Jul 2026 – Sep 2026\n• Cleaned and documented a 12,000-row housing survey for a policy brief' },
    { id:'demo-p3', name:'Skills', source:'template', addedAt:ago(40), content:'Analysis: SQL, Python (pandas), Excel\nBI: Looker, Tableau\nMethods: A/B testing, regression, forecasting\nLanguages: English, Mandarin' },
  ];
  const library = [
    { id:'demo-r1', name:'Sam Example — general resume', uploadedAt:ago(20), content:'# Sam Example\nVancouver, BC · sam@example.com · example.com/sam\n\n## Experience\n**Harbourline Logistics** — Operations Analyst, Apr 2026 – Present\n- Rebuilt the weekly throughput report in SQL and Looker (two hours → thirty minutes)\n- Modelled dock scheduling in Python; peak-hour truck waits fell by a fifth\n\n## Skills\n- SQL, Python (pandas), Excel, Looker, Tableau' },
  ];
  return { sections, library };
}

// Shared connections are resolved only on the hub; original app storage remains for old pages.
let jobConnection={},jobSourcePaused=false;
const jobDrafts=new Map(),jobFailedPaths=new Set();
const jobSaveStatus=SuiteSaveStatus.create(),jobLatestWrites=new Map(),jobCachedFiles=new Map(),jobBinaryValues=new Map();
function refreshJobSaveConnection(){jobSaveStatus.connection({online:navigator.onLine,connected:!DEMO&&HubSettingsContract.complete(jobConnection)});}
window.addEventListener('online',refreshJobSaveConnection);
window.addEventListener('offline',refreshJobSaveConnection);
function JobSaveStatus({id='job-save-status',loading=false}){
  const node=useRef(null),loadingNow=useRef(loading),refreshView=useRef(null);loadingNow.current=loading;
  useEffect(()=>{
    const view=SuiteSaveStatus.mount(node.current,jobSaveStatus,{language:()=>lang});
    const connect=document.createElement('button');connect.type='button';connect.onclick=()=>window.SuiteSettings?.open('connection');node.current.append(connect);
    const refresh=()=>{
      view.refresh();const state=jobSaveStatus.snapshot(),status=node.current.querySelector('[role=status]');
      connect.textContent=T('连接','Connect');connect.hidden=state.state!=='local'||ghConfigured();
      if(!connect.hidden)status.textContent=T('未保存：尚未连接仓库','Not saved: no repository connected');
      else if(loadingNow.current&&state.state==='ready')status.textContent=T('正在读取…','Loading…');
      else if(innerWidth<900&&state.state==='ready')status.textContent=T('暂无更改','No changes');
      else if(innerWidth<900&&state.state==='saving')status.textContent=T('正在保存…','Saving…');
    };
    refreshView.current=refresh;const unsubscribe=jobSaveStatus.subscribe(refresh);_langSubs.push(refresh);window.addEventListener('resize',refresh);refreshJobSaveConnection();refresh();
    return()=>{unsubscribe();view.destroy();window.removeEventListener('resize',refresh);_langSubs=_langSubs.filter(fn=>fn!==refresh);};
  },[]);
  useEffect(()=>refreshView.current?.(),[loading]);
  return <div id={id} ref={node}/>;
}
// Attachment, deletion and restore paths keep their own write semantics and retry operations.
async function jobSaveOperation(path,retry,operation,binaryValue=null){
  if(binaryValue!==null)jobBinaryValues.set(path,binaryValue);
  const revision=jobSaveStatus.pending(path,retry,{durable:binaryValue!==null&&jobCachedFiles.get(path)===binaryValue}),token=jobSaveStatus.start(path,revision);
  try{const wrote=await operation();jobFailedPaths.delete(path);jobSaveStatus.succeed(token,wrote===false?null:new Date());return wrote;}
  catch(error){if(error.code==='reload'){jobFailedPaths.delete(path);jobSaveStatus.succeed(token);}else{jobFailedPaths.add(path);jobSaveStatus.fail(token,error);}throw error;}
}
let jobRegionLoading=false,jobRegionError=null;
function useSettingsDraft(dirty){
  const id=useRef(Symbol('job-draft'));
  useEffect(()=>{jobDrafts.set(id.current,Boolean(dirty));jobSaveStatus.draft(id.current,dirty);return()=>{jobDrafts.delete(id.current);jobSaveStatus.draft(id.current,false);};},[dirty]);
}
function initializeJobConnection(){
  if(DEMO)return;
  try{
    if(localStorage.getItem('jobapp:connection')===null){
      const oldRepo=localStorage.getItem('jobapp:githubRepo')||'',parts=oldRepo.split('/');
      const local={owner:parts[0]||'',repo:parts[1]||'',token:localStorage.getItem('jobapp:githubToken')||''};
      const raw=JSON.stringify(local);localStorage.setItem('jobapp:connection',raw);
      if(localStorage.getItem('jobapp:connection')!==raw)throw new HubSettingsContract.SettingsError('readback');
    }
    jobConnection=HubSettingsRuntime.resolve('Job-Tracker',HubSettingsContract.object(localStorage.getItem('jobapp:connection'))).config;
    // 'jobapp:githubToken' only fed the one-time copy above and is never read again, so it is a second copy of the token.
    // It is removed once the connection in effect (shared, or this app's own slot) holds a token. With no token in effect
    // it stays untouched and Settings asks to connect; the page never falls back to it.
    if(jobConnection.token)try{localStorage.removeItem('jobapp:githubToken');}catch{}
  }catch{/* Invalid storage is shown in Settings without replacing it. */}
}
initializeJobConnection();
refreshJobSaveConnection();

const PATHS = {
  resumeDb:       'data/resumeDb.txt',
  resumeSections: 'data/resumeSections.json',
  formatting:     'data/formatting.txt',
  glossary:       'data/glossary.txt',
  watchdogProfile:'data/watchdogProfile.txt',
  library:        'data/library.json',
  canadaJobs:     'data/canada_jobs.json',
  hongkongJobs:   'data/hongkong_jobs.json',
  chinaJobs:      'data/china_jobs.json',
  diagnosis:      'data/diagnosis.json',
  applyProgress:  'data/apply-kit-progress.json',
};

const KEY_TO_PATH = {
  resumeDb:        PATHS.resumeDb,
  resumeSections:  PATHS.resumeSections,
  formatting:      PATHS.formatting,
  glossary:        PATHS.glossary,
  watchdogProfile: PATHS.watchdogProfile,
  library:         PATHS.library,
  'canada:jobs':   PATHS.canadaJobs,
  'hongkong:jobs': PATHS.hongkongJobs,
  'china:jobs':    PATHS.chinaJobs,
  diagnosis:       PATHS.diagnosis,
  applyProgress:   PATHS.applyProgress,
};

// Any region maps to data/<id>_jobs.json; adding a region needs no change here
function keyToPath(key){
  if (KEY_TO_PATH[key]) return KEY_TO_PATH[key];
  const m = String(key).match(/^([a-z0-9_-]+):jobs$/i);
  return m ? `data/${m[1]}_jobs.json` : KEY_TO_PATH[key];
}

const shaCache = {};
// Saving a data file (2026-09-23). A save used to fetch the sha right before its PUT when none was cached, and on 409 fetch
// the new sha and send the same content again: whatever had been written since this page read the file (another tab,
// another device, a script) was erased, and the page said nothing. Now SafeMerge (pasted verbatim into the page's
// script by src/index.template.html, from the safe-merge library) does the save: on 409/422 it reads the file again
// and merges three ways (the file as this page last read or wrote it / the file now / this page's copy), and asks only
// when both sides changed the same value. A page that never read a file does not write over it.
//   baseCache[path]    the file as this page last read or wrote it: parsed JSON for .json, the text for .txt. Absent until
//                      a read of that file has worked (shaCache is kept with it: both come from the same read or write).
//   fileHolders[path]  how the page's own copy of the file is read and replaced after a merge (holdFile, called by views)
//   saveQueues[path]   one save at a time per file: two in flight would carry the same sha
const baseCache = {};
const fileHolders = {};
const saveQueues = {};

function ghCfg() {
  return DEMO||jobSourcePaused?{token:'',repo:''}:{token:jobConnection.token||'',repo:jobConnection.owner&&jobConnection.repo?jobConnection.owner+'/'+jobConnection.repo:''};
}

function ghHdrs(tok) {
  return { Authorization: `Bearer ${tok}`, Accept: 'application/vnd.github.v3+json', 'Content-Type': 'application/json' };
}

function toB64(s) { return btoa(unescape(encodeURIComponent(s))); }
function frB64(b) { return decodeURIComponent(escape(atob(b.replace(/\n/g,'')))); }

function ghConfigured() {
  const { token, repo } = ghCfg();
  return !!(token && repo && repo.includes('/'));
}

// A data file's content as the page holds it; a missing file reads as what the loaders give for it: [] or ''
const isJsonPath = path => /\.json$/i.test(path);
function parseFile(path, text) { return isJsonPath(path) ? (text ? JSON.parse(text) : []) : (text || ''); }

// One read of a file, past the browser cache (a save merges against it): { text, sha }, or null when it does not exist
async function ghFetchFile(path) {return HubSettingsRuntime.track(async()=>{/* settings workflow */
  const { token, repo } = ghCfg();
  const [o, r] = repo.split('/');
  const res = await fetch(`https://api.github.com/repos/${o}/${r}/contents/${path}?t=${Date.now()}`, { headers: ghHdrs(token), cache: 'no-store' });
  HubSettingsRuntime.fileRead(jobConnection,path,res.status);
  if (res.status === 404) return null;
  if (!res.ok) { const e = await res.json().catch(()=>({})); throw new Error(`GitHub ${res.status}: ${e.message||'error'}`); }
  const d = await res.json();
  let b64 = d.content;
  // Over 1 MiB the Contents API answers encoding "none" with no content. Read as an empty file, the next save replaced
  // the whole file with the few rows on the page. Read the same blob through the Git Blobs API instead (up to 100 MB).
  if (!b64 && d.sha && d.size > 0) {
    const br = await fetch(`https://api.github.com/repos/${o}/${r}/git/blobs/${d.sha}`, { headers: ghHdrs(token), cache: 'no-store' });
    if (!br.ok) { const e = await br.json().catch(()=>({})); throw new Error(`GitHub ${br.status}: ${e.message||'error'}`); }
    b64 = (await br.json()).content;
    // An answer without the text is a read that failed, not an empty file: taken as empty, the next save would again
    // replace the whole file with the few rows on the page.
    if (!b64) throw new Error(`GitHub sent no content for ${path} (${d.size} bytes)`);
  }
  return { text: frB64(b64), sha: d.sha };
});}

const unsavedKey = path => ghCfg().repo + '/' + path;

async function ghRead(path) {return HubSettingsRuntime.track(async()=>{/* settings workflow */
  const { token, repo } = ghCfg();
  if (!token || !repo) return null;
  const f = await ghFetchFile(path);
  const text = f ? f.text : null;
  baseCache[path] = parseFile(path, text);   // a .json file that does not parse throws here: not a read that worked
  if (f) shaCache[path] = f.sha; else delete shaCache[path];
  const left = await UnsavedCopy.left(unsavedKey(path));   // of a page that was closed before GitHub had its edits
  if (!left) return text;
  const file = baseCache[path], conflicts = [];
  let now = SafeMerge.merge3(left.base, file, left.data, { conflicts });
  // As in a normal save: only the derived resumeDb.txt keeps this page's copy without a question.
  if (conflicts.length) now = SafeMerge.merge3(left.base, file, left.data, { pick: path === PATHS.resumeDb ? 'mine'
    : await SafeMerge.ask(conflicts.map(c => ({ ...c, path: [path, ...c.path] })), T) });
  if (SafeMerge.same(now, file)) { UnsavedCopy.drop(unsavedKey(path)); return text; }
  ghWrite(path, now).catch(dispatchSaveErr);
  return isJsonPath(path) ? JSON.stringify(now) : now;
});}

function ghPut(path, text, sha) {
  const { token, repo } = ghCfg();
  const [o, r] = repo.split('/');
  const body = { message: `jobapp: update ${path}`, content: toB64(text), ...(sha ? { sha } : {}) };
  return fetch(`https://api.github.com/repos/${o}/${r}/contents/${path}`, { method:'PUT', headers: ghHdrs(token), body: JSON.stringify(body) }).then(async res=>{if(!res.ok&&res.status!==409&&res.status!==422){const detail=await res.json().catch(()=>({}));throw new Error('HTTP '+res.status+': '+(detail.message||res.statusText||'Request failed'));}return res;});
}

// A view that holds a file's content registers here while it is mounted: get() gives its copy now, set(v) replaces it.
// After a merge, the save puts the merge result (with this page's newer changes on top) into that copy; without it, the
// next save would take what the merge brought in for something this page deleted. Returns the unregister function.
function holdFile(key, get, set) {
  const path = keyToPath(key), h = { get, set };
  fileHolders[path] = h;
  return () => { if (fileHolders[path] === h) delete fileHolders[path]; };
}

// The conflict dialog names the file, and an item by what the page shows for it: a job by company and role, a
// diagnosis line by its text (the library would show a job's id)
function itemAt(root, path, i) {
  let v = root;
  for (const p of path.slice(0, i + 1)) {
    if (v == null) return null;
    v = typeof p === 'object' ? (Array.isArray(v) ? v.find(x => x && String(x.id) === p.id) : null) : v[p];
  }
  return v;
}
function itemLabel(x) { return x && typeof x === 'object' ? ([x.company, x.role].filter(Boolean).join(' — ') || x.name || x.title || x.text || '') : ''; }

// Save a file's whole content (parsed JSON for .json, the text for .txt). One save runs at a time per file; while it runs,
// only the newest request waits (each carries the whole file), and when the running save has merged, the waiting one is
// rebased onto what it left in the file (that request was made before the merge reached the page).
// opts.derived: the content is rebuilt from another file (resumeDb.txt from the sections): a conflict keeps this page's.
function ghWrite(path, value, opts = {}) {
  jobLatestWrites.set(path,{value:SafeMerge.snapshot(value),opts});
  UnsavedCopy.keep(unsavedKey(path), baseCache[path], value);
  const revision=jobSaveStatus.pending(path,()=>{const latest=jobLatestWrites.get(path);return ghWrite(path,latest.value,latest.opts);});
  const q = saveQueues[path] || (saveQueues[path] = { chain: Promise.resolve(), waiting: null });
  if (q.waiting) { q.waiting.value = value; q.waiting.opts = opts; q.waiting.revision=revision; return q.waiting.done; }
  const w = { value, opts, revision };
  q.waiting = w;
  w.done = q.chain.then(() => { if (q.waiting === w) q.waiting = null; return ghWriteNow(path, w.value, w.opts, q, w.revision); });
  q.chain = w.done.catch(() => {});
  return HubSettingsRuntime.track(()=>w.done);
}

async function ghWriteNow(path, value, opts, q, revision) {return HubSettingsRuntime.track(async()=>{/* settings workflow */
  const attempt=jobSaveStatus.start(path,revision);
  try{
  const { token, repo } = ghCfg();
  if (!token || !repo) throw new Error('GitHub not configured');
  const json = isJsonPath(path);
  const sent = SafeMerge.snapshot(value);
  let remoteNow = null;
  const r = await SafeMerge.save({
    data: sent, sha: shaCache[path] || null, base: path in baseCache ? baseCache[path] : null, T,
    put: (d, sha) => ghPut(path, json ? JSON.stringify(d) : d, sha),
    get: async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */ const f = await ghFetchFile(path); remoteNow = parseFile(path, f && f.text); return { json: remoteNow, sha: f ? f.sha : null }; });},
    askFn: opts.derived ? async () => 'mine'
      : (conflicts, t) => SafeMerge.ask(conflicts.map(c => ({ ...c, path: [path, ...c.path.map((p, i) => typeof p === 'object'
        ? { ...p, label: itemLabel(itemAt(remoteNow, c.path, i) || itemAt(sent, c.path, i)) || p.label } : p)] })), t),
  });
  if (r.sha) shaCache[path] = r.sha; else delete shaCache[path];
  baseCache[path] = SafeMerge.snapshot(r.data);
  if (r.merged) {
    if (q.waiting) {q.waiting.value = SafeMerge.rebase(sent, r.data, q.waiting.value);jobLatestWrites.set(path,{value:SafeMerge.snapshot(q.waiting.value),opts:q.waiting.opts});}
    const h = fileHolders[path];
    if (h) { const next = SafeMerge.rebase(sent, r.data, h.get()); ReactDOM.flushSync(() => h.set(next)); }
  }
  if (q.waiting) UnsavedCopy.keep(unsavedKey(path), baseCache[path], q.waiting.value); else UnsavedCopy.drop(unsavedKey(path));
  jobFailedPaths.delete(path);jobSaveStatus.succeed(attempt,r.wrote?new Date():null);return r;
  }catch(error){if(!(path in baseCache)&&ghConfigured())error.readFailure=true;jobFailedPaths.add(path);jobSaveStatus.fail(attempt,error);throw error;}
});}

// Tests the given token and repository (by default the saved ones) without saving anything
async function testGhConnection(token = ghCfg().token, repo = ghCfg().repo) {return HubSettingsRuntime.track(async()=>{/* settings workflow */
  if (!token || !repo) throw new Error('Not configured');
  const [o, r] = repo.split('/');
  const res = await fetch(`https://api.github.com/repos/${o}/${r}`, { headers: ghHdrs(token) });
  if (!res.ok) { const e = await res.json().catch(()=>({})); throw new Error(`${res.status}: ${e.message||'error'}`); }
  return res.json();
});}

// ── Binary / data-URL file operations (for PDF and HTML resume files) ──

// Convert pdfKey to a GitHub path — always .pdf
function pdfGhPath(pdfKey) {
  return `data/files/${pdfKey.replace(/:/g,'_')}.pdf`;
}

// Write a data URL as a binary file to GitHub (raw base64, not re-encoded)
async function ghWriteDataUrl(path, dataUrl) {return HubSettingsRuntime.track(()=>jobSaveOperation(path,()=>ghWriteDataUrl(path, dataUrl),async()=>{
  const base64 = (dataUrl||'').split(',')[1];
  if (!base64) throw new Error('Invalid data URL');
  const { token, repo } = ghCfg();
  if (!token || !repo) throw new Error('GitHub not configured');
  const [o, r] = repo.split('/');
  const url = `https://api.github.com/repos/${o}/${r}/contents/${path}`;

  if (!shaCache[path]) {
    const c = await fetch(url, { headers: ghHdrs(token) });
    if (c.ok) { const d = await c.json(); shaCache[path] = d.sha; }
  }

  const doWrite = async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    const body = { message: `jobapp: update ${path}`, content: base64, ...(shaCache[path] ? {sha: shaCache[path]} : {}) };
    return fetch(url, { method:'PUT', headers: ghHdrs(token), body: JSON.stringify(body) });
  });};

  let res = await doWrite();
  if (res.status === 409) {
    const fresh = await fetch(url, { headers: ghHdrs(token) });
    if (fresh.ok) { const d = await fresh.json(); shaCache[path] = d.sha; }
    else delete shaCache[path];
    res = await doWrite();
  }
  if (!res.ok) { const e = await res.json().catch(()=>({})); throw new Error(`GitHub ${res.status}: ${e.message||'error'}`); }
  const d = await res.json();
  shaCache[path] = d.content.sha;
},dataUrl));}
// Write a binary file only if the repo does not have it yet. No sha is sent, so GitHub refuses (422) a file that exists
// by then, and nothing is replaced.
async function ghCreateDataUrl(path, dataUrl) {return HubSettingsRuntime.track(()=>jobSaveOperation(path,()=>ghCreateDataUrl(path, dataUrl),async()=>{
  const base64 = (dataUrl||'').split(',')[1];
  if (!base64) throw new Error('Invalid data URL');
  const { token, repo } = ghCfg();
  if (!token || !repo) throw new Error('GitHub not configured');
  const [o, r] = repo.split('/');
  const res = await fetch(`https://api.github.com/repos/${o}/${r}/contents/${path}`, { method:'PUT', headers: ghHdrs(token),
    body: JSON.stringify({ message: `jobapp: add ${path}`, content: base64 }) });
  if (!res.ok) {
    const e = await res.json().catch(()=>({}));
    if (res.status === 422 && /sha/i.test(e.message||'')) {
      const err = new Error(T('仓库里已经有这个文件，没有覆盖它','Your repo already has this file; it was not replaced'));
      err.exists = true;
      throw err;
    }
    throw new Error(`GitHub ${res.status}: ${e.message||'error'}`);
  }
  shaCache[path] = (await res.json()).content.sha;
},dataUrl));}
// Whether a binary file is in the repo: its data URL when it is ('' when it is too big for the Contents API to send its
// content), null when GitHub answers 404. Any other answer throws: "not in the repo" is never concluded from a failed read.
async function ghFindDataUrl(path, mimeType) {return HubSettingsRuntime.track(async()=>{/* settings workflow */
  const { token, repo } = ghCfg();
  if (!token || !repo) throw new Error('GitHub not configured');
  const [o, r] = repo.split('/');
  const res = await fetch(`https://api.github.com/repos/${o}/${r}/contents/${path}?t=${Date.now()}`, { headers: ghHdrs(token), cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) { const e = await res.json().catch(()=>({})); throw new Error(`GitHub ${res.status}: ${e.message||'error'}`); }
  const d = await res.json();
  shaCache[path] = d.sha;
  return d.content ? `data:${mimeType};base64,${d.content.replace(/\n/g,'')}` : '';
});}

// Read a binary file from GitHub and return as a data URL
async function ghReadDataUrl(path, mimeType) {return HubSettingsRuntime.track(async()=>{/* settings workflow */
  const { token, repo } = ghCfg();
  if (!token || !repo) return null;
  const [o, r] = repo.split('/');
  const res = await fetch(`https://api.github.com/repos/${o}/${r}/contents/${path}`, { headers: ghHdrs(token) });
  if (res.status === 404) return null;
  if (!res.ok) return null; // fail silently, fall back to localStorage
  const d = await res.json();
  shaCache[path] = d.sha;
  return `data:${mimeType};base64,${d.content.replace(/\n/g,'')}`;
});}

// Delete a file from GitHub (best-effort — used when deleting jobs)
async function ghDeleteFile(path) {return HubSettingsRuntime.track(()=>jobSaveOperation(path,()=>ghDeleteFile(path),async()=>{
  const { token, repo } = ghCfg();
  if (!token || !repo) throw new Error('GitHub not configured');
  const [o, r] = repo.split('/');
  const url = `https://api.github.com/repos/${o}/${r}/contents/${path}`;
  if (!shaCache[path]) {
    const c = await fetch(url, { headers: ghHdrs(token) });
    if(c.status===404)return false; // Already absent: no repository write.
    if(!c.ok)throw new Error('HTTP '+c.status);
    const d = await c.json();
    shaCache[path] = d.sha;
  }
  const body = { message: `jobapp: delete ${path}`, sha: shaCache[path] };
  const res = await fetch(url, { method:'DELETE', headers: ghHdrs(token), body: JSON.stringify(body) });
  if(!res.ok)throw new Error('HTTP '+res.status);
  delete shaCache[path];
}));}
// Storage helpers
async function loadText(key)  {return HubSettingsRuntime.track(async()=>{/* settings workflow */ try { return await ghRead(keyToPath(key)) || ''; } catch { return ''; } });}
async function saveText(key, v, opts){return HubSettingsRuntime.track(async()=>{/* settings workflow */ if (DEMO && !ghConfigured()) return; try { return await ghWrite(keyToPath(key), v, opts); } catch(e){ console.error(e); dispatchSaveErr(e); } });}
async function loadJson(key)  {return HubSettingsRuntime.track(async()=>{/* settings workflow */ try { const t = await ghRead(keyToPath(key)); return t ? JSON.parse(t) : []; } catch { return []; } });}
// Reads that must not fail quietly: a missing file (404) is empty, anything else is an error the view shows. loadJson and
// loadText turn every error into "empty", so a bad token looked exactly like "no applications yet" — and the next save
// could then overwrite the real file with a nearly empty one.
async function loadJsonStrict(key) {return HubSettingsRuntime.track(async()=>{/* settings workflow */ const t = await ghRead(keyToPath(key)); return t ? JSON.parse(t) : []; });}
async function loadTextStrict(key) {return HubSettingsRuntime.track(async()=>{/* settings workflow */ return (await ghRead(keyToPath(key))) || ''; });}
async function saveJson(key, v){return HubSettingsRuntime.track(async()=>{/* settings workflow */ if (DEMO && !ghConfigured()) return; try { return await ghWrite(keyToPath(key), v); } catch(e){ console.error(e); dispatchSaveErr(e); } });}

function dispatchSaveErr(e) { window.dispatchEvent(new CustomEvent('jobapp:saveerror', {detail: e})); }

// Combine all profile sections into one string for AI prompts
function combineSections(sections) {
  if (!sections || !sections.length) return '';
  if (sections.length === 1) return sections[0].content || '';
  return sections.map(s => `[${s.name}]\n${s.content || ''}`).join('\n\n---\n\n');
}

function lsGet(k)  { if(DEMO&&['anthropicKey','githubToken','githubRepo'].includes(k))return '';return localStorage.getItem(LOCAL_PRE + k) || ''; }
function lsSet(k,v){ localStorage.setItem(LOCAL_PRE + k, v); }
function lsDel(k)  { localStorage.removeItem(LOCAL_PRE + k); }

// ════════════════════════════════════════════════════════════════
// CONSTANTS
// ════════════════════════════════════════════════════════════════

const REGIONS = [
  { id:'canada',      name:'Canada',          zh:'加拿大',     contactNote:'include a Canadian phone (+1) and email only — leave out phone numbers from other countries.', phoneTip:'Exclude non-local phone numbers from the contact line' },
  { id:'usa',         name:'United States',   zh:'美国',    contactNote:'include a US phone (+1), email and city/state; leave out non-local numbers.' },
  { id:'uk',          name:'United Kingdom',  zh:'英国', contactNote:'include a UK phone (+44), email and city; leave out non-local numbers.' },
  { id:'australia',   name:'Australia',       zh:'澳大利亚', contactNote:'include an Australian phone (+61), email and city; leave out non-local numbers.' },
  { id:'singapore',   name:'Singapore',       zh:'新加坡',    contactNote:'include a Singapore phone (+65) and email.' },
  { id:'hongkong',    name:'Hong Kong',       zh:'香港' },
  { id:'china',       name:'Mainland China',  zh:'中国大陆' },
  { id:'germany',     name:'Germany',         zh:'德国',   contactNote:'include a German phone (+49), email and city; leave out non-local numbers.' },
  { id:'netherlands', name:'Netherlands',     zh:'荷兰', contactNote:'include a Dutch phone (+31), email and city.' },
  { id:'japan',       name:'Japan',           zh:'日本',     contactNote:'include a Japan phone (+81) and email.' },
  { id:'uae',         name:'UAE',             zh:'阿联酋',    contactNote:'include a UAE phone (+971) and email.' },
  { id:'remote',      name:'Remote / Global', zh:'远程 / 全球', contactNote:'include email and the best phone number; note open to remote / relocation.' },
];
const REGION_BY = Object.fromEntries(REGIONS.map(r => [r.id, r]));
// The region on screen; App sets it on every render. CEC hours (the Canadian Experience Class) are Canada's, so the
// Canada region has the hours ledger, its five fields, its help and the status name "Working (CEC hours)"; other
// regions say plain "Working".
let regionNow = 'canada';
const inCanada = () => regionNow === 'canada';
// The public demo (?demo=1) leaves the CEC hours feature out: no ledger, no hours fields, plain "Working". Real
// accounts in the Canada region keep all of it.
const cecShown = () => inCanada() && !DEMO;
// Display name for a region (the id is the stable key used for storage and AI search; never changes)
const rName = r => r ? T(r.zh || r.name, r.name) : '';
function regionContact(region){ const r = REGION_BY[region]; return (r && r.contactNote) || 'include all phone numbers, email, and location.'; }

const STATUSES = [
  { id:'interested',       label:'Saved',          zh:'已收藏',       cls:'bg-purple-100 text-purple-800 border-purple-200' },
  { id:'applied',          label:'Sent',             zh:'已投递',       cls:'bg-blue-100 text-blue-800 border-blue-200'   },
  { id:'interviewing',     label:'Talking',        zh:'沟通中',       cls:'bg-yellow-100 text-yellow-800 border-yellow-200' },
  { id:'offered',          label:'Offer',             zh:'已获 Offer',   cls:'bg-green-100 text-green-800 border-green-200'  },
  { id:'working',          label:'Working (CEC hours)', zh:'在职·计工时',  cls:'bg-teal-100 text-teal-800 border-teal-200'    },
  { id:'rejected',         label:'Closed',            zh:'已结束',       cls:'bg-red-100 text-red-800 border-red-200'      },
  { id:'interview_rejected', label:'Closed after interview', zh:'面试后结束', cls:'bg-orange-100 text-orange-800 border-orange-200' },
];
// Display only: the stored value is the id (interested/applied…); label/zh are presentation
// ── CEC hours ledger: hours above 30/week don't count; only status='working' jobs with a start date and weekly hours are counted
const CEC_TARGET = 1560;
// Application tiers: the `priority` field stores T1..T4; empty = unranked
const TIERS = [
  { id:'T1', zh:'第一梯队 · 立刻投', en:'Tier 1 — apply now',   cls:'bg-red-100 text-red-800 border-red-200' },
  { id:'T2', zh:'第二梯队 · 优先',   en:'Tier 2 — high',        cls:'bg-orange-100 text-orange-800 border-orange-200' },
  { id:'T3', zh:'第三梯队 · 常规',   en:'Tier 3 — normal',      cls:'bg-sky-100 text-sky-800 border-sky-200' },
  { id:'T4', zh:'第四梯队 · 备选',   en:'Tier 4 — backup',      cls:'bg-gray-100 text-gray-700 border-gray-200' },
];
const tierMeta = id => TIERS.find(t => t.id === id) || null;
// The group a job sits in on the Tracker: its tier, or Unranked when it has none or one this version does not know
// (an old value). Display only — the stored value stays as it is. Without this a job with an unknown tier was in no
// group and did not appear on the Tracker at all (fixture check 2026-09-23: 29 of 30 shown).
const tierKey = j => TIERS.some(t => t.id === j.priority) ? j.priority : '';
const teerOf = noc => (noc && /^\d{5}$/.test(noc.trim())) ? noc.trim()[1] : '';
const teerOk  = noc => ['1','2','3'].includes(teerOf(noc));
function cecHours(jobs){
  // ⚠ IRCC's 30 h/week cap applies to **all jobs combined**, not to each job separately.
  // Approach: slice by week, sum every active job's hours for that week, then cap at 30.
  const now = new Date(); const MS = 7*24*3600*1000;
  const live = (jobs||[]).filter(j => j.status==='working' && j.startDate && j.weeklyHours &&
      !isNaN(new Date(j.startDate)) && teerOk(j.noc||'12200'));
  if (!live.length) return { total:0, per:[], weeklyRate:0, remain:CEC_TARGET, eta:null, capped:0 };
  const starts = live.map(j=>new Date(j.startDate).getTime());
  const t0 = Math.min(...starts);
  const t1 = Math.max(...live.map(j => j.endDate && !isNaN(new Date(j.endDate)) ? new Date(j.endDate).getTime() : now.getTime()));
  let total = 0, capped = 0;
  const per = live.map(j => ({ id:j.id, role:j.role, company:j.company, noc:j.noc||'', weekly:parseFloat(j.weeklyHours)||0, hours:0 }));
  for (let t = t0; t < t1; t += MS) {
    const frac = Math.min(1, (t1 - t) / MS);
    let raw = 0; const active = [];
    live.forEach((j, i) => {
      const st = new Date(j.startDate).getTime();
      const en = j.endDate && !isNaN(new Date(j.endDate)) ? new Date(j.endDate).getTime() : now.getTime();
      if (t >= st && t < en) { raw += (parseFloat(j.weeklyHours)||0); active.push(i); }
    });
    const eff = Math.min(raw, 30);
    if (raw > 30) capped += (raw - 30) * frac;
    total += eff * frac;
    if (raw > 0) active.forEach(i => { per[i].hours += (parseFloat(live[i].weeklyHours)||0) / raw * eff * frac; });
  }
  const weeklyRate = Math.min(30, live.filter(j => !j.endDate || new Date(j.endDate) > now)
                                      .reduce((a,j)=>a+(parseFloat(j.weeklyHours)||0),0));
  const remain = Math.max(0, CEC_TARGET - total);
  const eta = weeklyRate > 0 ? new Date(Date.now() + remain/weeklyRate*7*24*3600*1000) : null;
  return { total, per, weeklyRate, remain, eta, capped };
}
const stName = s => s.id === 'working' && !cecShown() ? T('在职', 'Working') : T(s.zh, s.label);
const statusLabel = id => stName(STATUSES.find(x => x.id === id) || STATUSES[0]);

// Regional views follow the picker (each region keeps its own job list and tailored
// resumes, data/<region>_jobs.json). Shared views include Apply, profile, library and diagnosis.
// Ids are the ?tab= values and never change.
const TABS = [
  { id:'now', label:'Now', zh:'现在', icon:'check', scope:'shared' },
  { id:'about', label:'How it works', zh:'了解原理', icon:'flow', scope:'shared' },
  { id:'apply',    label:'Apply kits',      zh:'投递材料包',     icon:'file',    scope:'shared' },
  { id:'addjob',   label:'Add job',    zh:'添加职位',   icon:'plus',    scope:'region' },
  { id:'tracker',  label:'Applications',    zh:'申请清单',       icon:'list',    scope:'region' },
  { id:'insights', label:'Insights',   zh:'数据',       icon:'flow',    scope:'region' },
  { id:'watchdog', label:'Alerts',     zh:'提醒',       icon:'mail',    scope:'region' },
  { id:'profile',  label:'My profile', zh:'我的资料',   icon:'person',  scope:'shared' },
  { id:'diagnosis',label:'Diagnosis',  zh:'诊断',       icon:'compass', scope:'shared' },
  { id:'library',  label:'Resumes',    zh:'简历库',     icon:'file',    scope:'shared' },
  { id:'ghost',    label:'Ghost check',zh:'幽灵岗检查', icon:'ghost',   scope:'shared' },
];
const tabFromUrl = () => { if (/^#apply\//.test(location.hash)) return 'apply'; const t = new URLSearchParams(location.search).get('tab') || ''; return TABS.some(x => x.id === t) ? t : 'now'; };
// A link can open a region: ?region=usa (any id in REGIONS). Read once when the page opens; the region picker still
// changes it and does not write it back, so a link keeps meaning the same thing.
const regionFromUrl = () => { const r = new URLSearchParams(location.search).get('region') || ''; return REGION_BY[r] ? r : 'canada'; };
// A view's address keeps every other parameter (demo=1 in particular) and changes only tab=
function tabHref(id) { const q = new URLSearchParams(location.search); q.set('tab', id); return '?' + q.toString(); }

// ════════════════════════════════════════════════════════════════
// PROMPT GENERATORS  (no AI needed — user pastes into Claude.ai)
// ════════════════════════════════════════════════════════════════

const CLAUDE_URL = 'https://claude.ai/new';
// Prompts are pasted into Claude.ai (200K token context) — no length limits needed.

function promptTailorResume(resumeDb, job, formatting, region) {
  return `Generate a one-page Letter PDF resume using Claude's code execution (Python, reportlab). Extract the candidate's first and last name from the PROFILE below and save the file as /mnt/user-data/outputs/{Firstname}_{Lastname}_Resume.pdf (e.g. Jane_Doe_Resume.pdf). Present it as a downloadable file. Do NOT output HTML, markdown, or wrap code in fences without running it. After the file is generated, add ONE short confirming sentence — no more.

PROFILE:
${resumeDb||''}

JOB: ${job.role||'(role)'} at ${job.company||'(company)'}${job.location?` · ${job.location}`:''}${job.salaryRange?` · ${job.salaryRange}`:''}

JD:
${job.jdText||''}

CONTACT LINE: ${regionContact(region)}

REPORTLAB LAYOUT (Platypus — SimpleDocTemplate + story list):
• Letter; margins L/R 0.6", T/B 0.5"; Helvetica throughout.
• Header: Paragraph(name, 16pt-bold ALL CAPS centered, spaceAfter=4) then Paragraph(contact, 9.5pt centered, " · " separator, spaceAfter=8). The spaceAfter=4 on the name style is mandatory — without it the name and contact line visually merge into one block.
• Each section is ONE Table with the section title as a spanning first row:

  data = [
    [Paragraph("EDUCATION", section_style), ''],       # row 0: header
    [Paragraph("2022–2026", date_style), content_list], # row 1+: entries
  ]
  t = Table(data, colWidths=[78, None])
  t.setStyle(TableStyle([
    ('SPAN', (0,0), (1,0)),
    ('LINEBELOW', (0,0), (1,0), 0.75, colors.black),
    ('VALIGN', (0,0), (-1,-1), 'TOP'),
    ('LEFTPADDING', (0,0), (-1,-1), 0),
    ('RIGHTPADDING', (0,0), (-1,-1), 0),
    ('RIGHTPADDING', (0,1), (0,-1), 8),  # 8pt gap after date/label — prevents merging with content
    ('TOPPADDING', (0,0), (-1,-1), 0),
    ('TOPPADDING', (0,1), (-1,1), 6),  # gap below the section divider line — keeps first row off the line
    ('BOTTOMPADDING', (0,0), (-1,0), 4),
    ('BOTTOMPADDING', (0,1), (-1,-1), 5),
  ]))
  story.append(Spacer(1, 6))
  story.append(t)

This guarantees alignment — the section title and dates are in the same Table, so they share the same x=0. No separate HRFlowable needed (use LINEBELOW instead).

• ALL section tables — education, certifications, experience, projects, skills — must use colWidths=[78, None] without exception. Never let any table auto-size or use a different first-column width. Inconsistent colWidths across sections make the date column appear to jump left and right.
• Date format: always "Month YYYY" or "Season YYYY" — e.g. "Summer 2025", "Feb 2026", "2022–2026". Never invert to "2025, Summer" or "2024, Summer".
• Define ALL ParagraphStyles from scratch — do NOT use getSampleStyleSheet(). Set leftIndent=0, firstLineIndent=0 on every style.
• Section title: 10pt Helvetica-Bold ALL CAPS.
• Date column: 9.5pt Helvetica, 78pt wide with 8pt right padding — ensures "Summer 2025" never visually runs into the content column.
• Content column: title 10pt-bold, subtitle 9.5pt, link 9pt, bullets 9.5pt with "• " prefix and leftIndent=11.
• Skills section: same Table with colWidths=[78, None]. Each row is [Paragraph(category_label, bold_style), Paragraph(values, normal_style)] — the label MUST be in the LEFT cell and values in the RIGHT cell. Do NOT put both in a single cell. Do NOT use inline bold inside a single paragraph. Example row: [Paragraph('Technical:', label_style), Paragraph('Python, SQL, Excel...', body_style)].
• Section order: EDUCATION, CERTIFICATIONS (skip if none), EXPERIENCE, PROJECTS, SKILLS.

IMPORTANT — avoid these common bugs:
• Do NOT use HRFlowable (leftIndent is not a valid parameter and it misaligns with Tables). Use LINEBELOW in TableStyle instead.
• Do NOT implement a "tighten" function that mutates TableStyle._cmds — it corrupts the PDF. Instead, just build the resume ONCE with already-trimmed content.
• Do NOT call getSampleStyleSheet() — its Heading styles have hidden leftIndent that causes misalignment.

ONE PAGE — MANDATORY (two pages = failure):
Before writing code, mentally estimate if all content fits. If borderline, CUT the weakest bullets or remove one project entirely. Build the PDF ONCE with already-trimmed content — do NOT generate a 2-page PDF and then try to shrink it programmatically.
Verify page count after doc.build() using len(PdfReader(buffer).pages).
If it overflows to 2 pages: binary-search the spacing — try BOTTOMPADDING=3, spaceBefore=4; if still 2 pages, cut one more bullet and retry. If it fits with room to spare, binary-search upward (see FILL THE PAGE below).

FILL THE PAGE — if content fits with more than ~0.8" empty at the bottom, spread it out: binary-search larger spacing values — increase section spaceBefore up to 16pt, entry BOTTOMPADDING up to 12pt, Spacer before each section up to 10pt — rebuild and check until the content fills the page naturally. A resume that uses the full page looks more intentional than one that ends halfway down.

CONTENT:
- Tailor to this JD; mirror its keywords.
- Quantify with REAL numbers from my profile only — never invent metrics.
- Past tense for completed roles and education.
- For courses and skills: include directly relevant ones first, then adjacent ones that show transferable capability or intellectual range — e.g. a quant role values stats/ML courses even if the JD says "finance"; an AM role values Python/data skills even if it says "research". Don't omit something just because it's not an exact keyword match — include it if a thoughtful hiring manager would see the connection.
- Course listing rules: never append grades next to course names (no "(A+)", no "A", no grade at all — keep the list clean). Select courses by relevance to the role, not by grade — the only exception is to silently omit a course where the grade was poor AND the course is directly relevant to a quantitative or analytical claim in the resume (e.g. a weak math grade when applying for a quant role).
${(formatting||'').trim() ? `- Custom requirements: ${formatting.trim()}` : ''}

TONE — I'm a recent graduate seeking entry-level roles:
- BANNED words: leveraged, spearheaded, drove, transformed, revolutionized, championed, orchestrated, pioneered, optimized (vague), strategic, dynamic, innovative, passionate, results-driven, thought leader, go-getter, value-add.
- USE plain verbs: built, wrote, analyzed, tested, presented, supported, contributed to, helped, researched, prepared, modeled, documented, automated, implemented, debugged.
- "Built" not "led". "Helped develop" not "delivered". "Supported" not "drove".
- Internships are 3 months — describe specific deliverables, not long-term strategic impact.
- Don't inflate scope. Don't claim ownership of team outcomes.
- Modest specificity beats inflated claims. Bullets sounding measured is fine.`.trim();
}

function promptCoverLetter(resumeDb, job) {
  return `Generate a PDF cover letter using Claude's code execution (Python, reportlab). Extract the candidate's first and last name from the profile/conversation context and save the file as /mnt/user-data/outputs/{Firstname}_{Lastname}_Cover_Letter.pdf (e.g. Jane_Doe_Cover_Letter.pdf). Present it as a downloadable file. ONE short confirming sentence after generating — no more.

CONTEXT: If you already generated my tailored resume earlier in this conversation, use that resume content and background — you don't need to re-read the PROFILE below. If this is a fresh chat, use PROFILE:

PROFILE (skip if resume context already exists in this conversation):
${resumeDb||''}

JOB: ${job.role||'(role)'} at ${job.company||'(company)'}${job.location?` · ${job.location}`:''}

JD:
${job.jdText||''}

LAYOUT:
- Letter; margins T/B 0.85", L/R 0.95"; Helvetica or Times-Roman; 11pt body; 1.45 leading; 13pt paragraph spacing.
- No header, salutation, sign-off, or contact block — body paragraphs only.

CONTENT (300–380 words, 3–4 paragraphs):
- Para 1: Open with something specific to ${job.company||'this firm'} — their strategy, investment philosophy, track record, firm size, or a recent initiative. Connect it directly and concretely to why my background fits. No generic openers. Never "I am writing to express my interest..."
- Para 2: Pick 2 achievements that specifically match THIS role type (discretionary vs. quant, finance vs. engineering, client-facing vs. analytical). For each, explain the "so what" — not just the number but what it shows about my judgment, capability, or work style. Real numbers only — never invent.
- Para 3: Acknowledge briefly that I'm early-career, then redirect to what I bring — specific preparation (a professional qualification, relevant coursework, hands-on projects), directly applicable skills, and genuine interest in this firm's specific approach. Don't apologize; reframe.
- Para 4 (only if Para 3 feels overloaded): short, direct call to action. Otherwise fold it into Para 3.

COMBINED PDF (only if explicitly needed):
If the application asks you to email everything together, or the job posting specifies one file: generate a single 2-page PDF — tailored resume on page 1, cover letter on page 2 — and save it as /mnt/user-data/outputs/{Firstname}_{Lastname}_Resume_Cover_Letter.pdf.
Otherwise (most online portals have separate upload fields): generate only the cover letter as a standalone one-page PDF saved to /mnt/user-data/outputs/{Firstname}_{Lastname}_Cover_Letter.pdf.

TONE — recent graduate seeking entry-level roles:
- BANNED: leveraged, spearheaded, drove, transformed, championed, passionate, results-driven, thought leader, dynamic, innovative, value-add, synergized.
- No claims of leadership or ownership of team outcomes.
- No dashes (— or –) in the body paragraphs. Use commas, semicolons, or restructure the sentence instead.
- Plain language, short sentences, no filler. It's OK to be early-career — show concrete fit.`.trim();
}

function promptInterviewPrep(resumeDb, job) {
  return `Please help me prepare for an interview for this role.

MY BACKGROUND:
${resumeDb||''}

TARGET ROLE: ${job.role||'(role)'} at ${job.company||'(company)'}

JOB DESCRIPTION:
${job.jdText||''}

Please provide:

1. **My strengths for this role** — summarize the concrete strengths from my background that match this role. Cover all four angles, with specific examples drawn from my actual experience:
   - **Geographic / regional fit**: any work authorization, cultural familiarity, regional networks, or local language skills relevant to ${job.location ? job.location : 'this role\'s location'}
   - **Language abilities**: which of my languages are useful here, and how (e.g. client-facing in Cantonese, internal Mandarin documentation, English business communication)
   - **Interdisciplinary skills**: combinations across my domains (finance + AI, business + technical, etc.) that map to the role's stated needs
   - **Practical / hands-on abilities**: specific tools, models, or deliverables I have actually produced — quoting concrete examples from my background
   For each angle, also flag any *gap* honestly so I can prepare a thoughtful answer if asked.

2. **8 likely interview questions** — mix of behavioral, technical, and role-specific
3. For each question, one sentence on what they are really testing
4. **3 specific areas I should study or prepare** before the interview
5. **Any red flags or challenges** to be aware of in this JD
6. ${job.location ? `Any tips specific to interviewing in ${job.location}` : 'General interview etiquette tips for this type of role'}`.trim();
}

function promptNetworking(resumeDb, job) {
  return `Please suggest a LinkedIn networking strategy for this job application.

TARGET ROLE: ${job.role||'(role)'} at ${job.company||'(company)'}
LOCATION: ${job.location||''}

JOB DESCRIPTION:
${job.jdText||''}

MY BACKGROUND:
${resumeDb||''}

Please provide:
1. 4 specific types of people I should connect with on LinkedIn — be specific about their titles
2. For each: exact LinkedIn search keywords to find them, and what to write in the connection request
3. What to ask or discuss once connected (specific, not generic)
4. Any tips for networking in this specific region/industry for this role`.trim();
}

function promptJobAnalysis(job) {
  return `Please analyze this job description for me.

ROLE: ${job.role||'(role)'} at ${job.company||'(company)'}
LOCATION: ${job.location||''}

JOB DESCRIPTION:
${job.jdText||''}

Please provide:
1. What this role actually does day-to-day (not just what the JD says)
2. What success looks like in the first 3–6 months
3. The 5 most important requirements (ranked by importance)
4. Any red flags or things that seem unusual in this JD
5. Realistic salary range for this role and location (if not stated)
6. How competitive this role likely is and what would make a candidate stand out`.trim();
}

function promptTranslateResume(resumeContent, targetLang, glossary) {
  const isSimplified = targetLang === 'simplified';
  const glossaryBlock = (glossary||'').trim()
    ? `\nPERSONAL TRANSLATION GLOSSARY (use these exact translations — do not deviate):\n${glossary.trim()}\n`
    : '';

  const simplified = `Please translate the following resume into Simplified Chinese (简体中文) and reformat it to match the standard Mainland China 简历 format.

RESUME TO TRANSLATE AND REFORMAT:
${resumeContent||''}
${glossaryBlock}
TRANSLATION REQUIREMENTS:
1. Translate all text into Simplified Chinese — keep proper nouns in English (company names, school names, tools, programming languages, product names) UNLESS a preferred Chinese translation is listed in the glossary above
2. Use standard Mainland China professional terminology (e.g. 工作经历 not 工作經歷, 教育背景, 技能, 项目经历, 自我评价)
3. Keep all numbers, dates, metrics, and quantified achievements accurate
4. For technical terms with no natural translation, keep English and add Chinese in parentheses if helpful

MAINLAND CHINA 简历 FORMAT REQUIREMENTS (apply after translating):
- Header: Full name (large, centered) → contact line with phone | email | city | LinkedIn or GitHub if relevant
- Personal information block directly under header: 性别 | 出生年月 | 籍贯 (use placeholder values like "男/女 | 199X年XX月 | [省份]" if not in source — note these as placeholders)
- Section order: 求职意向 (target role) → 教育背景 → 工作经历 → 项目经历 → 专业技能 → 获奖情况 (if any) → 自我评价
- 求职意向: one line stating the target role and city preference
- 教育背景: institution → degree → graduation year → GPA or awards if present
- 工作经历: company | location | dates (right-aligned) → job title → bullet points starting with action verbs
- 项目经历: project name | date → role → bullet points with outcomes and tech stack
- 专业技能: grouped by category with label, e.g. 编程语言：Python、R、SQL
- 自我评价: 3–4 sentences, first-person, confident tone summarising strengths
- Dates: use Chinese format — XXXX年XX月 or XXXX年XX月–XXXX年XX月
- Bullet points: use • or ·, start with action verb in Chinese, quantify outcomes
- Output clean Markdown — no commentary before or after`;

  const traditional = `Please translate the following resume into Traditional Chinese (繁體中文) and reformat it to match the standard Hong Kong professional CV format.

RESUME TO TRANSLATE AND REFORMAT:
${resumeContent||''}
${glossaryBlock}
TRANSLATION REQUIREMENTS:
1. Translate all text into Traditional Chinese — keep proper nouns in English (company names, school names, tools, programming languages, product names) UNLESS a preferred Chinese translation is listed in the glossary above
2. Use standard Hong Kong professional terminology (e.g. 工作經驗 not 工作经历, 學歷, 技能, 項目經驗, 個人簡介)
3. Keep all numbers, dates, metrics, and quantified achievements accurate
4. For technical terms with no natural translation, keep English and add Chinese in parentheses if helpful

HONG KONG PROFESSIONAL CV FORMAT REQUIREMENTS (apply after translating):
- Header: Full name in English AND Chinese characters (大名) centered at top → contact line: phone | email | LinkedIn/GitHub
- Personal details block: 性別 | 出生日期 | 居住地區 | 國籍/居留權 (use placeholder values if not in source — note these as placeholders)
- No photo placeholder needed in text format
- Section order: 個人簡介 → 學歷 → 工作經驗 → 項目經驗 → 技能 → 語言能力 → 證書及獎項 (if any)
- 個人簡介: 3–4 sentences, professional tone, summarising background and value proposition
- 學歷: institution (include both English and Chinese name if known) → degree → year → relevant awards or distinctions
- 工作經驗: company | location | date range → job title → 3–4 bullet points with quantified achievements
- 項目經驗: project name → date → brief description → bullet points on contribution and outcome
- 技能: grouped by category, e.g. 程式語言：Python、R、SQL
- 語言能力: list each language with proficiency, e.g. 英語（流利）、法語（基礎）
- Dates: Month YYYY format or YYYY年MM月 in Chinese
- Bullet points: use •, open with strong action verb in Traditional Chinese, quantify outcomes
- Output clean Markdown — no commentary before or after`;

  return isSimplified ? simplified : traditional;
}

// ════════════════════════════════════════════════════════════════
// FILE UTILITIES
// ════════════════════════════════════════════════════════════════

let pdfjsPromise = null;
// pdf.js is loaded the first time a .pdf is read, from vendor/ like every other library (see vendor/SOURCE.md)
function loadPdfJs() {
  if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
  if (pdfjsPromise) return pdfjsPromise;
  const V = '3.11.174';
  pdfjsPromise = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = `vendor/pdf-${V}.min.js`;
    s.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = `vendor/pdf.worker-${V}.min.js`;
      res(window.pdfjsLib);
    };
    s.onerror = () => rej(new Error('Failed to load PDF library'));
    document.head.appendChild(s);
  });
  return pdfjsPromise;
}

async function extractPdfText(file) {return HubSettingsRuntime.track(async()=>{/* settings workflow */
  const lib = await loadPdfJs();
  const buf = await file.arrayBuffer();
  const pdf = await lib.getDocument({ data: buf }).promise;
  const parts = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const items = content.items.map(it => ({ str: it.str, y: it.transform?.[5] ?? 0, x: it.transform?.[4] ?? 0 }));
    items.sort((a, b) => (b.y - a.y) || (a.x - b.x));
    const lines = [];
    let cy = null, cl = [];
    for (const it of items) {
      if (cy === null || Math.abs(it.y - cy) > 2) { if (cl.length) lines.push(cl.join(' ').trim()); cl = [it.str]; cy = it.y; }
      else cl.push(it.str);
    }
    if (cl.length) lines.push(cl.join(' ').trim());
    parts.push(lines.filter(Boolean).join('\n'));
  }
  return parts.join('\n\n').trim();
});}

async function readFileAsText(file) {return HubSettingsRuntime.track(async()=>{/* settings workflow */
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (['txt','md','markdown'].includes(ext)) return file.text();
  if (ext === 'docx') {
    const buf = await file.arrayBuffer();
    const r = await mammoth.extractRawText({ arrayBuffer: buf });
    return (r?.value || '').trim();
  }
  if (ext === 'pdf') {
    const t = await extractPdfText(file);
    if (!t || t.length < 10) throw new Error('Could not extract text — PDF may be scanned/image-based');
    return t;
  }
  if (ext === 'doc') throw new Error('.doc not supported — save as .docx first');
  throw new Error(`Unsupported: .${ext} — use .txt, .md, .docx, or .pdf`);
});}

function downloadText(filename, content, mime='text/plain') {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

// Read file as base64 data URL (for HTML/PDF binary storage)
function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

// PDF/HTML localStorage helpers (device-local, not synced to GitHub)
const PDF_LS_PRE = 'jobapp-pdf:';
const pdfScope=()=>encodeURIComponent((jobConnection.owner||'')+'/'+(jobConnection.repo||''));
function pdfCacheKey(key){return 'jobapp-pdf-v2:'+pdfScope()+':'+key;}
function migratePdfCache(){
  if(DEMO||!HubSettingsContract.complete(jobConnection))return;
  const scope=pdfScope(),marker='jobapp:legacy-pdf-source';
  try{
    let original=localStorage.getItem(marker);
    if(original===null){localStorage.setItem(marker,scope);if(localStorage.getItem(marker)!==scope)return;original=scope;}
    if(original!==scope)return;
    for(const key of Object.keys(localStorage).filter(k=>k.startsWith(PDF_LS_PRE))){
      const target=pdfCacheKey(key.slice(PDF_LS_PRE.length));
      if(localStorage.getItem(target)===null)localStorage.setItem(target,localStorage.getItem(key));
    }
  }catch{/* Original recovery bytes remain if quota prevents an additive copy. */}
}
migratePdfCache();
function savePdfLocal(key,dataUrl){
  if(DEMO)return true;
  let kept=false;
  try{localStorage.setItem(pdfCacheKey(key),dataUrl);kept=localStorage.getItem(pdfCacheKey(key))===dataUrl;}
  catch(error){console.warn('Local PDF cache unavailable');}
  const path=pdfGhPath(key);if(kept)jobCachedFiles.set(path,dataUrl);else jobCachedFiles.delete(path);jobSaveStatus.retained(path,kept&&jobBinaryValues.get(path)===dataUrl);return kept;
}
function loadPdfLocal(key){return DEMO?null:localStorage.getItem(pdfCacheKey(key));}
function deletePdfLocal(key){
  if(DEMO)return;
  localStorage.removeItem(pdfCacheKey(key));
  const path=pdfGhPath(key);jobCachedFiles.delete(path);jobSaveStatus.retained(path,false);
  if(localStorage.getItem('jobapp:legacy-pdf-source')===pdfScope())localStorage.removeItem(PDF_LS_PRE+key);
}

function safeName(s) { return (s||'file').replace(/[^\w\s-]/g,'').replace(/\s+/g,'_').slice(0,60) || 'file'; }
function stripMd(md) {
  return (md||'').replace(/^#{1,6}\s+/gm,'').replace(/\*\*([^*]+)\*\*/g,'$1').replace(/\*([^*]+)\*/g,'$1')
    .replace(/^[-*]\s+/gm,'• ').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1');
}

// ════════════════════════════════════════════════════════════════
// UTILITY HELPERS
// ════════════════════════════════════════════════════════════════

function newId() { return `${Date.now()}_${Math.random().toString(36).slice(2,8)}`; }
// Dates follow the page's language, not the browser's (the Chinese page used to show "9 Sept 2026")
function fmtDate(iso) { if (!iso) return ''; const d = new Date(iso); if (isNaN(d)) return String(iso); return d.toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB', {year:'numeric',month:'short',day:'numeric',...(/^\d{4}-\d{2}-\d{2}$/.test(iso)&&{timeZone:'UTC'})}); }
function fmtNum(n) { return Math.round(n).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-GB'); }

// ════════════════════════════════════════════════════════════════
// JD FIELD EXTRACTOR  (heuristic, no AI)
// ════════════════════════════════════════════════════════════════

function parseJdFields(text) {
  const t = text || '';
  const lines = t.split('\n').map(l => l.trim()).filter(Boolean);

  // ── Strip noise lines before parsing structured fields ────────
  // Remove lines that are clearly company contact/boilerplate, not job info.
  // This only affects field extraction — the raw JD text is stored unmodified.
  const NOISE_PATTERNS = [
    /^\s*(?:tel|phone|fax|email|e-mail|website|web|url|www\.)\s*[:\-]/i,
    /^\s*(?:apply (?:now|here|online|via|through|at)|how to apply|to apply)/i,
    /^\s*(?:equal opportunity|eeo|diversity|we are an|we welcome|we do not discriminate)/i,
    /^\s*(?:copyright|all rights reserved|privacy policy|terms)/i,
    /^\+?[\d\s\-().]{7,}$/,                          // phone number lines
    /^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$/, // email-only lines
    /^https?:\/\//i,                                  // URL-only lines
    /^\s*(?:p\.?o\.?\s*box|suite|floor|unit)\s+\d/i, // PO box / suite lines
    /^\s*(?:confidential|disclaimer|note:|please note)/i,
  ];
  const cleanLines = lines.filter(l => !NOISE_PATTERNS.some(p => p.test(l)));
  const head = cleanLines.slice(0, 80).join('\n');

  // For salary/deadline, search the full text (deadlines can be at the bottom)
  // but skip noise lines
  const all = cleanLines.join('\n');

  // ── Helpers ──────────────────────────────────────────────────
  const firstMatch = (patterns, src) => {
    for (const p of patterns) {
      const m = src.match(p);
      if (m) return m[1]?.trim() || m[0]?.trim();
    }
    return '';
  };
  const clean = s => s ? s.replace(/\s+/g,' ').replace(/[|·–—:]+$/,'').trim() : '';

  // ── Role ─────────────────────────────────────────────────────
  const roleRaw = firstMatch([
    /(?:job title|position|role|title)\s*[:\-]\s*(.+)/i,
    /^#+\s*(.+)$/m,
    /^\*\*(.+?)\*\*/m,
  ], head) || clean(cleanLines[0]);
  const role = clean(roleRaw.replace(/\s+(?:at|@)\s+.+$/i, '').slice(0, 80));

  // ── Company ───────────────────────────────────────────────────
  const company = clean(firstMatch([
    /(?:company|employer|organisation|organization|hiring company)\s*[:\-]\s*(.+)/i,
    /(?:about|join)\s+([A-Z][A-Za-z0-9 &.,'-]{1,50})(?:\s*[–—-]|\s*$)/m,
    /(?:at|@)\s+([A-Z][A-Za-z0-9 &.,'-]{1,50})(?:\s|$)/,
    /^([A-Z][A-Za-z0-9 &,.']+(?:Inc\.?|Ltd\.?|Corp\.?|Co\.?|Limited|Group|Bank|Technologies|Solutions|Consulting|Capital|Partners))(?:\s|$)/m,
  ], head));

  // ── Location ─────────────────────────────────────────────────
  const location = clean(firstMatch([
    /(?:location|city|based in|office)\s*[:\-]\s*(.+)/i,
    /(?:remote|hybrid)\s*(?:[-–—,/|]\s*([A-Za-z ,]+))?/i,
    /([A-Z][a-z]+(?: [A-Z][a-z]+)?,\s*(?:BC|AB|ON|QC|MB|SK|NS|NB|PE|NL|NT|NU|YT|CA|NY|TX|WA|HK|SG|London|Tokyo|Shanghai|Beijing|Shenzhen|Hong Kong)[^,\n]{0,30})/,
  ], head));

  // ── Salary range ─────────────────────────────────────────────
  const salary = clean(firstMatch([
    /(?:salary|compensation|pay|remuneration|package)\s*[:\-]\s*(.+)/i,
    /(?:CAD|HKD|CNY|USD|RMB|HK\$|\$|¥)\s*[\d,]+(?:k|K)?(?:\s*[-–—to]+\s*(?:CAD|HKD|CNY|USD|RMB|HK\$|\$|¥)?\s*[\d,]+(?:k|K)?)?/,
    /[\d,]+(?:k|K)?\s*[-–—to]+\s*[\d,]+(?:k|K)?\s*(?:CAD|HKD|USD|CNY|per year|per month|annually|\/yr|\/mo)?/i,
  ], all));

  // ── Application deadline ──────────────────────────────────────
  const deadlineRaw = firstMatch([
    /(?:apply by|deadline|closing date|application closes?|due date|submit by)\s*[:\-]?\s*([A-Za-z]+\s+\d{1,2}[,\s]+\d{2,4}|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4})/i,
    /(?:apply by|deadline)\s*[:\-]?\s*(\d{4}[\/.-]\d{1,2}[\/.-]\d{1,2})/i,
  ], all);

  let deadline = '';
  if (deadlineRaw) {
    const d = new Date(deadlineRaw);
    if (!isNaN(d.getTime()) && d.getFullYear() > 2020) {
      deadline = /^\d{4}-\d{2}-\d{2}$/.test(deadlineRaw) ? deadlineRaw : localISO(d);
    }
  }

  return { role, company, location, salaryRange: salary, applicationDeadline: deadline };
}

// ════════════════════════════════════════════════════════════════
// UI PRIMITIVES — family components (app.css); colours come from design tokens only
// ════════════════════════════════════════════════════════════════

// Line icons: 24-unit box, 2px round strokes in currentColor (drawn like the family's gear)
const ICON_PATHS = {
  dots:    <path d="M5 12h.01M12 12h.01M19 12h.01"/>,
  info:    <><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/></>,
  check:   <path d="m5 12 4 4L19 6"/>,
  plus:    <path d="M12 5v14M5 12h14"/>,
  list:    <path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h10M5 6.5h.01M5 12h.01M5 17.5h.01"/>,
  flow:    <path d="M3 12h5c3.5 0 4.5-6.5 8-6.5h5M8 12h13M8 12c3.5 0 4.5 6.5 8 6.5h5"/>,
  mail:    <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/></>,
  person:  <><circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-3.5 3.6-5.5 7-5.5s6.2 2 7 5.5"/></>,
  compass: <><circle cx="12" cy="12" r="8.5"/><path d="M15 9l-1.8 4.2L9 15l1.8-4.2z"/></>,
  file:    <path d="M6.5 3.5h7l4 4v13h-11zM13.5 3.5v4h4M9.5 12.5h5M9.5 16h5"/>,
  trash:   <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-12M9 7V4h6v3"/>,
  edit:    <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>,
  open:    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>,
  eye:     <><path d="M2.5 12c2.2-4 5.5-6.5 9.5-6.5s7.3 2.5 9.5 6.5c-2.2 4-5.5 6.5-9.5 6.5S4.7 16 2.5 12z"/><circle cx="12" cy="12" r="3"/></>,
  eyeOff:  <><path d="M2.5 12c2.2-4 5.5-6.5 9.5-6.5s7.3 2.5 9.5 6.5c-2.2 4-5.5 6.5-9.5 6.5S4.7 16 2.5 12z"/><circle cx="12" cy="12" r="3"/><path d="M4 4l16 16"/></>,
  x:       <path d="M6 6l12 12M18 6L6 18"/>,
  chevron: <path d="M9 6l6 6-6 6"/>,
  down:    <path d="M6 9l6 6 6-6"/>,
  ghost:   <><path d="M5.5 20.5V11a6.5 6.5 0 0 1 13 0v9.5l-2.2-1.6-2.2 1.6-2.1-1.6-2.1 1.6-2.2-1.6z"/><path d="M9.5 11h.01M14.5 11h.01"/></>,
};
function Icon({ name, size=18, className }) {
  return (
    <svg className={className} viewBox="0 0 24 24" width={size} height={size} style={{width:`calc(${size} * var(--suite-px, 1px))`,height:`calc(${size} * var(--suite-px, 1px))`}} fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICON_PATHS[name]}</svg>
  );
}
// The product mark: the family frame and seal, and three bars that get shorter (applications narrowing to offers)
function BrandMark() {
  return <img className="app-logo" src="assets/app-logo/logo.svg" width="32" height="32" alt="" />;
}

function Card({ children, className='' }) {
  return <div className={`card ${className}`}>{children}</div>;
}

function Btn({ children, onClick, variant='secondary', disabled=false, className='', title, type='button', ...rest }) {
  const v = { primary:'btn-primary', secondary:'', danger:'btn-danger', ghost:'btn-ghost' };
  return <button type={type} onClick={onClick} disabled={disabled} title={title} className={`btn ${v[variant] || ''} ${className}`} {...rest}>{children}</button>;
}

// Status colours: interested is a draft (dashed, not sent yet), applied waits (info), interviewing needs attention
// (warning), offered and working went well (success), the two rejections are over (neutral: a rejection is the most
// common outcome of a job search, not an error, and red is kept for errors and destructive actions)
const STATUS_TAG = { interested:'tag-draft', applied:'tag-neutral', interviewing:'tag-info', offered:'tag-success', working:'tag-success', rejected:'tag-neutral', interview_rejected:'tag-neutral' };
function StatusPill({ status }) {
  const s = STATUSES.find(x => x.id === status);
  return <span className={`tag ${STATUS_TAG[status] || 'tag-neutral'}`}>{s ? stName(s) : String(status || '')}</span>;
}

function TierPill({ tier }) {
  const t = tierMeta(tier);
  if (!t) return null;
  return <span className="chip">{T(t.zh, t.en)}</span>;
}

// A status label that is also the control that changes it. A stored value this version does not know keeps an option
// of its own, shown as it is, so opening the row never rewrites it.
function StatusField({ value, onChange, name }) {
  const known = STATUSES.some(s => s.id === value);
  return (
    <label className="status-field" data-status={known ? value : 'unknown'}>
      {name && <span className="sr-only">{name}</span>}
      <select value={value || ''} onChange={e => onChange(e.target.value)}>
        {!known && <option value={value || ''}>{String(value || '—')}</option>}
        {STATUSES.map(s => <option key={s.id} value={s.id}>{stName(s)}</option>)}
      </select>
      <Icon name="down" size={12} className="chev" />
    </label>
  );
}
function StatusSelect({ value, onChange }) {
  return <StatusField value={value} onChange={onChange} name={T('状态','Status')} />;
}

function SectionHdr({ title, action }) {
  return <div className="card-head"><h2>{title}</h2>{action}</div>;
}

// Messages: one status bar per kind (info, warning, error, done); the kind shows in colour and words, not a symbol
function Alert({ type='warning', children }) {
  const k = { warning:'warn', error:'error', info:'', success:'done' }[type] ?? '';
  return <div className={`note ${k}`} role={type === 'error' ? 'alert' : undefined}>{children}</div>;
}

// A view's heading row: the region (or "shared by all regions"), the view's name, and the screen's one primary action
function PageHead({ eyebrow, title, sub, action }) {
  return (
    <div className="page-head">
      <div className="titles">

        <h1 tabIndex={-1}>{title}</h1>
        {sub && <details className="page-help"><summary aria-label={T('页面说明','About this page')}><Icon name="info"/></summary><p className="sub">{sub}</p></details>}
      </div>
      {action && <div className="acts">{action}</div>}
    </div>
  );
}

function ErrorCard({ title, error, onRetry, openSettings }) {
  const msg = String((error && error.message) || error || '');
  const auth = /GitHub 40[13]\b/.test(msg);
  return (
    <section className="error" role="alert">
      <h2>{title}</h2>
      <p>{msg}</p>
      {auth && <p className="hint">{T('令牌可能过期了，或者没有 repo 权限。','The token may have expired or lost the repo scope.')}</p>}
      <div className="btn-row">
        {auth && openSettings ? <Btn onClick={e => openSettings(e.currentTarget, '#set-token')}>{T('打开设置','Open settings')}</Btn>
                              : <Btn onClick={onRetry}>{T('再试一次','Try again')}</Btn>}
      </div>
    </section>
  );
}

// The name of an icon-only button, on mouse hover, keyboard focus or a long press. Ported from Clipbind (initTips in
// the shared tooltip pattern) unchanged but for where it keeps its handle: it listens on document and finds [data-tip],
// so it does not care that React draws the buttons.
function initTips(){
  var tip = document.createElement('div');
  tip.className = 'tip'; tip.setAttribute('aria-hidden', 'true');
  document.body.appendChild(tip);
  var hoverTimer = null, pressTimer = null, pressClear = null, pressShown = false, current = null, via = null;
  function tipFor(el){ return el && el.closest ? el.closest('[data-tip]') : null; }
  function overlaps(a, b){ return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }
  function place(btn){
    var r = btn.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, gap = 6, pad = 8;
    var left = Math.min(Math.max(pad, r.left + r.width / 2 - w / 2), window.innerWidth - w - pad);
    var others = Array.prototype.filter.call(document.querySelectorAll('button, a, input, select'), function (o) { return o !== btn && o.offsetParent; })
      .map(function (o) { return o.getBoundingClientRect(); });
    var bars = Array.prototype.filter.call(document.querySelectorAll('.topbar'), function (b) { return b.offsetParent; })
      .map(function (b) { return b.getBoundingClientRect(); });
    function placeAt(top){ return { left: left, right: left + w, top: top, bottom: top + h }; }
    var above = placeAt(r.top - gap - h), below = placeAt(r.bottom + gap);
    var free = function (box) { return box.top >= pad && box.bottom <= window.innerHeight - pad && !bars.some(function (o) { return overlaps(box, o); }); };
    var clear = function (box) { return free(box) && !others.some(function (o) { return overlaps(box, o); }); };
    var box = clear(above) ? above : clear(below) ? below : free(above) ? above : free(below) ? below : (r.top - gap - h >= pad ? above : below);
    tip.style.left = Math.round(box.left) + 'px'; tip.style.top = Math.round(box.top) + 'px';
  }
  function show(btn, why){
    clearTimeout(hoverTimer);
    if (!btn.isConnected) return;
    current = btn; via = why;
    tip.textContent = btn.getAttribute('data-tip') || '';
    tip.classList.add('is-on');
    place(btn);
  }
  function hide(){ clearTimeout(hoverTimer); current = null; via = null; tip.classList.remove('is-on'); }
  function keyboardFocus(el){ try { return el.matches(':focus-visible'); } catch (err) { return true; } }
  function follow(){ if (via === 'focus' && current && document.activeElement === current) place(current); else hide(); }
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType === 'touch') return;
    var b = tipFor(e.target); if (!b || b === current) return;
    clearTimeout(hoverTimer); hoverTimer = setTimeout(function () { show(b, 'hover'); }, 120);
  });
  document.addEventListener('pointerout', function (e) {
    if (e.pointerType === 'touch') return;
    var b = tipFor(e.target); if (!b || b.contains(e.relatedTarget)) return;
    clearTimeout(hoverTimer); if (current === b && via === 'hover') hide();
  });
  document.addEventListener('focusin', function (e) { var b = tipFor(e.target); if (b && keyboardFocus(b)) show(b, 'focus'); });
  document.addEventListener('focusout', function (e) { var b = tipFor(e.target); if (b && current === b && via === 'focus') hide(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
  window.addEventListener('scroll', follow, true);
  window.addEventListener('resize', follow);
  document.addEventListener('touchstart', function (e) {
    clearTimeout(pressTimer); clearTimeout(pressClear); pressShown = false;
    var b = tipFor(e.target); if (!b) return;
    pressTimer = setTimeout(function () { pressShown = true; show(b, 'press'); }, 450);
  }, { passive: true });
  document.addEventListener('touchmove', function () { clearTimeout(pressTimer); }, { passive: true });
  document.addEventListener('touchend', function () {
    clearTimeout(pressTimer);
    if (!pressShown) return;
    setTimeout(function () { if (via === 'press') hide(); }, 1400);
    pressClear = setTimeout(function () { pressShown = false; }, 800);
  }, { passive: true });
  // capture phase: a long press names the button and does not also run its action; any other click hides the name
  document.addEventListener('click', function (e) {
    if (pressShown && tipFor(e.target)) { e.preventDefault(); e.stopPropagation(); pressShown = false; clearTimeout(pressClear); return; }
    hide();
  }, true);
  window.__docketTips = { show: show, hide: hide, el: tip };   // exposed for UI checks
}

// ════════════════════════════════════════════════════════════════
// COPY / DOWNLOAD / UPLOAD BUTTONS
// ════════════════════════════════════════════════════════════════

// Two small buttons instead of a menu: the family has no menu component, and two choices do not need one
function DownloadMenu({ content, baseFilename }) {
  const fn = safeName(baseFilename);
  return (
    <span className="dl-pair">
      <Btn className="btn-sm" onClick={()=>downloadText(`${fn}.md`, content||'','text/markdown')}>{T('下载 .md','Download .md')}</Btn>
      <Btn className="btn-sm" onClick={()=>downloadText(`${fn}.txt`, stripMd(content||''))}>{T('下载 .txt','Download .txt')}</Btn>
    </span>
  );
}

function FileUploadButton({ onFile, label=T('上传文件…','Upload file…'), primary=false, accept='.txt,.md,.markdown,.docx,.pdf' }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const handle = async e => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    setErr(''); setBusy(true);
    try { const t = await readFileAsText(file); if (!t.trim()) { setErr(T('文件为空或无法读取','File is empty or unreadable')); return; } onFile(t, file.name); }
    catch(e) { setErr(e.message||T('读取文件失败','Failed to read file')); }
    finally { setBusy(false); }
  });};
  return (
    <span className="upload">
      <Btn variant={primary?'primary':'secondary'} onClick={()=>ref.current?.click()} disabled={busy}>
        {busy ? T('读取中…','Reading…') : label}
      </Btn>
      <input ref={ref} type="file" accept={accept} onChange={handle} className="hidden" />
      {err && <span className="field-err" role="alert">{err}</span>}
    </span>
  );
}

// ════════════════════════════════════════════════════════════════
// PROMPT MODAL
// ════════════════════════════════════════════════════════════════

// A modal dialog on the native <dialog>, as the family does it: showModal(), the --overlay backdrop, Esc or a click on
// the backdrop closes it, and focus goes back to whatever opened it. It is rendered only while open: the parent
// unmounts it to close it.
function Dialog({ labelId, onClose, wide, children }) {
  const ref = useRef(null);
  const opener = useRef(document.activeElement);
  const closeRef = useRef(onClose); closeRef.current = onClose;
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } }
    // showModal() puts focus on the first control; a field marked data-autofocus (the only thing to do next) takes it instead
    const af = d && d.querySelector('[data-autofocus]');
    if (af) af.focus();
    const onCancel = e => { e.preventDefault(); closeRef.current(); };
    if (d) d.addEventListener('cancel', onCancel);
    return () => {
      if (d) d.removeEventListener('cancel', onCancel);
      const o = opener.current;
      if (o && o.isConnected && o.focus) setTimeout(() => o.focus(), 0);
    };
  }, []);
  // a pointer click on the backdrop closes; keyboard-made clicks (detail 0, at 0,0) never count
  const onClick = e => {
    const d = ref.current;
    if (e.target !== d || !e.detail) return;
    const r = d.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) closeRef.current();
  };
  return <dialog ref={ref} className={`dlg${wide ? ' dlg-wide' : ''}`} aria-labelledby={labelId} onClick={onClick}>{children}</dialog>;
}

// The read-only prompt, and what to do with it: copy (a failed copy says so, it used to fail silently), open Claude.ai
// in a new tab, close. Clicking the text selects all of it, as before.
function PromptBlock({ prompt, onClose, id }) {
  const [state, setState] = useState('idle');   // idle | copied | failed
  const copy = async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    try { await navigator.clipboard.writeText(prompt); setState('copied'); setTimeout(() => setState(s => s === 'copied' ? 'idle' : s), 2000); }
    catch (e) { setState('failed'); }
  });};
  return (
    <>
      <label htmlFor={id} className="sr-only">{T('提示词','Prompt')}</label>
      <textarea id={id} className="prompt-box" value={prompt} readOnly onClick={e => e.target.select()} />
      <div className="dlg-acts">
        <Btn variant="primary" onClick={copy}>{state === 'copied' ? T('已复制','Copied') : T('复制提示词','Copy prompt')}</Btn>
        <a className="btn" href={CLAUDE_URL} target="_blank" rel="noreferrer">{T('打开 Claude.ai','Open Claude.ai')}<Icon name="open" size={14} /></a>
        <Btn onClick={onClose}>{T('关闭','Close')}</Btn>
      </div>
      <p className="sr-only" role="status">{state === 'copied' ? T('提示词已复制到剪贴板','The prompt is on the clipboard') : ''}</p>
      {state === 'failed' && <p className="field-err" role="alert">{T('没能复制——选中上面的文字，按 ⌘C / Ctrl+C。','Couldn’t copy — select the text above and press ⌘C / Ctrl+C.')}</p>}
      <p className="hint dlg-foot">{T('用的是你自己的 Claude.ai 订阅，不另外收费。','Uses your Claude.ai subscription — no extra cost.')}</p>
    </>
  );
}

function PromptModal({ title, prompt, onClose }) {
  const steps = [
    T('复制提示词。','Copy the prompt.'),
    T('打开 Claude.ai，它会在新标签页里打开。','Open Claude.ai — it opens in a new tab.'),
    T('粘贴（⌘V / Ctrl+V）并发送。','Paste it (⌘V / Ctrl+V) and send it.'),
    T('定制简历、求职信：先打开 Analysis 工具；Claude 会写出一个 PDF，下载后上传到这个职位下面。','Tailored resume and cover letter: turn on the Analysis tool first; Claude writes a PDF — download it and upload it to this job.'),
    T('其余几个：直接读 Claude 的回答来用。','The others: read Claude’s answer and use it.'),
  ];
  return (
    <Dialog labelId="prompt-h" onClose={onClose} wide>
      <h2 id="prompt-h">{title}</h2>
      <h3 className="eyebrow">{T('怎么用','How to use')}</h3>
      <ol className="how">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
      <PromptBlock prompt={prompt} onClose={onClose} id="prompt-text" />
    </Dialog>
  );
}

// ════════════════════════════════════════════════════════════════
// TRANSLATE SOURCE PICKER MODAL
// ════════════════════════════════════════════════════════════════

function TranslatePickerModal({ targetLang, tailoredResume, library, glossary, onClose }) {
  const langLabel = targetLang === 'simplified' ? T('简体中文','Simplified Chinese') : T('繁體中文','Traditional Chinese');
  const sources = [
    ...(tailoredResume?.trim() ? [{ id:'tailored', label:T('这个职位的定制简历','The tailored resume saved for this job'), text: tailoredResume }] : []),
    ...(library||[]).map(r => ({ id:`lib:${r.id}`, label:T('简历库：','Resume library: ') + r.name, text: r.content || '' })),
    { id:'custom', label:T('粘贴我自己的文字','Paste my own text'), text: null },
  ];
  const [sel, setSel]               = useState(sources[0]?.id || 'custom');
  const [customText, setCustomText] = useState('');
  const [showPrompt, setShowPrompt] = useState(false);
  const cur = sources.find(s => s.id === sel) || sources[sources.length - 1];
  const content = cur.id === 'custom' ? customText : (cur.text || '');
  const prompt  = promptTranslateResume(content, targetLang, glossary);
  const steps = [
    T('复制提示词，打开 Claude.ai。','Copy the prompt and open Claude.ai.'),
    T('粘贴（⌘V / Ctrl+V）并发送。','Paste it (⌘V / Ctrl+V) and send it.'),
    T('Claude 用 Markdown 返回译好的简历：复制下来，贴进 Word 自己排版，或者再用一条提示词做成 PDF。','Claude returns the translated resume in Markdown: copy it into a Word document, format it yourself, or turn it into a PDF with another prompt.'),
  ];
  return (
    <Dialog labelId="tr-h" onClose={onClose} wide>
      <h2 id="tr-h">{T(`把一份简历翻译成${langLabel}`, `Translate a resume into ${langLabel}`)}</h2>
      <fieldset className="pick-list">
        <legend>{T('哪一份简历？','Which resume?')}</legend>
        {sources.map(s => (
          <label key={s.id} className="pick-row">
            <input type="radio" name="tr-source" value={s.id} checked={sel === s.id} onChange={() => { setSel(s.id); setShowPrompt(false); }} />
            <span className="nm">{s.label}</span>
            {s.text != null && <span className="num">{fmtNum(s.text.length)} {T('字符','chars')}</span>}
          </label>
        ))}
      </fieldset>
      {sel === 'custom' && (
        <div className="fld">
          <label htmlFor="tr-custom">{T('把你的简历贴在这里','Paste your resume here')}</label>
          <textarea id="tr-custom" className="jd-box" value={customText} onChange={e => { setCustomText(e.target.value); setShowPrompt(false); }}
            placeholder={T('要翻译的简历全文…','The resume text you want translated…')} data-autofocus />
          <p className="hint num">{fmtNum(customText.length)} {T('字符','chars')}</p>
        </div>
      )}
      {sel !== 'custom' && content && (
        <details className="preview">
          <summary>{T('预览这份内容','Preview source')}</summary>
          <pre className="sunken">{content.slice(0, 1000)}{content.length > 1000 ? '\n…' : ''}</pre>
        </details>
      )}
      {!showPrompt ? (
        <div className="dlg-acts">
          <Btn variant="primary" disabled={!content.trim()} onClick={() => setShowPrompt(true)}>{T('生成提示词','Generate prompt')}</Btn>
          <Btn onClick={onClose}>{T('关闭','Close')}</Btn>
        </div>
      ) : (
        <>
          <h3 className="eyebrow">{T('怎么用','How to use')}</h3>
          <ol className="how">{steps.map((s, i) => <li key={i}>{s}</li>)}</ol>
          <PromptBlock prompt={prompt} onClose={onClose} id="tr-prompt" />
        </>
      )}
    </Dialog>
  );
}

// ════════════════════════════════════════════════════════════════
// AI PROMPT BUTTONS (reused in AddJobTab and JobDetail)
// ════════════════════════════════════════════════════════════════

// Without a profile the prompts have nothing to be built from: the buttons are disabled and the reason is on the page,
// with a way to fix it (it used to be an alert() after the click). Translating needs no profile and stays available.
function AiPromptSection({ resumeDb, job, formatting, glossary, tailoredResume, library, region, onOpenProfile }) {
  const [modal, setModal]                 = useState(null);
  const [translateLang, setTranslateLang] = useState(null); // 'simplified' | 'traditional'
  const hasResume = !!(resumeDb || '').trim();
  const hasJd     = !!(job?.jdText || '').trim();
  const btns = [
    { id:'tailor',  label:T('定制简历','Tailor resume'),     fn: () => promptTailorResume(resumeDb, job, formatting, region) },
    { id:'cover',   label:T('求职信','Cover letter'),        fn: () => promptCoverLetter(resumeDb, job) },
    { id:'prep',    label:T('面试准备','Interview prep'),     fn: () => promptInterviewPrep(resumeDb, job) },
    { id:'network', label:T('人脉拓展','Networking'),         fn: () => promptNetworking(resumeDb, job) },
    { id:'analyze', label:T('分析这个职位','Analyze this job'), fn: () => promptJobAnalysis(job) },
  ];
  return (
    <section className="card ai-help" aria-labelledby="ai-h">
      <div className="card-head"><h2 id="ai-h">{T('用 Claude.ai 帮忙','AI help via Claude.ai')}</h2><details className="page-help"><summary aria-label={T('这些按钮怎么用','How these buttons work')}><Icon name="info"/></summary><p className="hint">{T('简历和求职信由 Claude 直接做成 PDF，下载后上传到职位里；其余三个在 Claude.ai 里直接读。',
        'For the resume and the cover letter Claude makes the PDF itself: download it and upload it to the job. Read the other three in Claude.ai.')}</p></details></div>
      <p className="hint">{T('每个按钮写出一段可以直接贴进 Claude.ai 的提示词。','Each button writes a prompt to paste into Claude.ai.')}</p>
      {!hasResume && (
        <p className="need" id="ai-need">
          {T('先在「我的资料」里加上你的资料——提示词是用它写的。','Add your profile in My profile first — the prompts are built from it.')}{' '}
          {onOpenProfile && <button type="button" className="btn-link" onClick={onOpenProfile}>{T('打开我的资料','Open My profile')}</button>}
        </p>
      )}
      {hasResume && !hasJd && <p className="hint">{T('加上职位描述，提示词才会针对这个职位。','Add a job description for prompts about this job.')}</p>}
      <div className="btn-row">
        {btns.map(b => (
          <Btn key={b.id} disabled={!hasResume} aria-describedby={!hasResume ? 'ai-need' : undefined} onClick={() => setModal({ title: b.label, prompt: b.fn() })}>{b.label}</Btn>
        ))}
      </div>
      <div className="ai-translate">
        <h3 className="sub-label">{T('翻译一份简历','Translate a resume')}</h3>
        <div className="btn-row">
          <Btn onClick={() => setTranslateLang('simplified')}>{T('译成简体中文','Into Simplified Chinese')}</Btn>
          <Btn onClick={() => setTranslateLang('traditional')}>{T('译成繁體中文','Into Traditional Chinese')}</Btn>
        </div>
      </div>
      {modal && <PromptModal title={modal.title} prompt={modal.prompt} onClose={() => setModal(null)} />}
      {translateLang && <TranslatePickerModal targetLang={translateLang} tailoredResume={tailoredResume || ''} library={library || []} glossary={glossary || ''} onClose={() => setTranslateLang(null)} />}
    </section>
  );
}

// ════════════════════════════════════════════════════════════════
// MARKDOWN RENDERER (simple, for resume preview)
// ════════════════════════════════════════════════════════════════

function MdView({ text }) {
  if (!text) return null;
  const lines = text.split('\n');
  const out = []; let listBuf = [];
  const flushList = () => {
    if (!listBuf.length) return;
    out.push(<ul key={out.length}>{listBuf.map((li,i)=><li key={i}>{renderInline(li)}</li>)}</ul>);
    listBuf = [];
  };
  const renderInline = s => s.split(/(\*\*[^*]+\*\*)/).map((p,i) =>
    p.startsWith('**') && p.endsWith('**') ? <strong key={i}>{p.slice(2,-2)}</strong> : <span key={i}>{p}</span>
  );
  lines.forEach((raw,i) => {
    const l = raw.replace(/\r$/,'');
    if (/^#\s/.test(l))      { flushList(); out.push(<h1 key={i}>{l.slice(2)}</h1>); }
    else if (/^##\s/.test(l)){ flushList(); out.push(<h2 key={i}>{l.slice(3)}</h2>); }
    else if (/^###\s/.test(l)){ flushList(); out.push(<h3 key={i}>{l.slice(4)}</h3>); }
    else if (/^\s*[-*]\s/.test(l)){ listBuf.push(l.replace(/^\s*[-*]\s/,'')); }
    else if (l.trim()==='')  { flushList(); out.push(<div key={i} className="md-gap"/>); }
    else                     { flushList(); out.push(<p key={i}>{renderInline(l)}</p>); }
  });
  flushList();
  return <div className="md">{out}</div>;
}

// ════════════════════════════════════════════════════════════════
// SETTINGS PANEL (GitHub only)
// ════════════════════════════════════════════════════════════════

// Settings lives in the pinned suite panel; contextual links open its named section.


// ════════════════════════════════════════════════════════════════
// PROFILE TAB
// ════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════
// TEMPLATES — profile skeleton + per-role skills blocks (one click to insert, then edit freely)
// ════════════════════════════════════════════════════════════════
const PROFILE_STARTER = [
  { name:'Contact & Links', content:'Full name:\nLocation (city, country):\nPhone(s):\nEmail:\nLinkedIn:\nPortfolio / GitHub / personal site:\nWork authorization (per region, e.g. citizen / PR / visa / open to sponsorship):' },
  { name:'Professional Summary', content:'2–3 sentences: who you are, years of experience, 2–3 top strengths, and the role/industry you target.\n\ne.g. "Data analyst with 3 years turning messy data into decisions; strong in SQL, Python and dashboarding; targeting analytics roles in fintech."' },
  { name:'Work Experience', content:'Company — Job Title (City) | Mon YYYY – Mon YYYY (or Present)\n• Bullet = strong verb + what you did + measurable impact (%, $, #, time saved)\n• …\n\nCompany — Job Title (City) | Mon YYYY – Mon YYYY\n• …' },
  { name:'Education', content:'School — Degree, Major (City) | Graduated YYYY\n• GPA / honors / relevant coursework / thesis (optional)' },
  { name:'Skills', content:'Core / hard skills: \nTools & software: \nProgramming / technical: \nSpoken languages (with level): \nSoft skills: ' },
  { name:'Projects', content:'Project name — your role | link (if any)\n• What it does · your contribution · tools/tech used · result.\n\nProject name — …' },
  { name:'Certifications & Awards', content:'Certification — Issuer | YYYY\nAward / Scholarship — Body | YYYY' },
];
const SKILL_TEMPLATES = [
  { role:'Software / Web Developer', content:'Languages: Python, JavaScript/TypeScript, Java, Go, SQL\nFrontend: React, Vue, HTML/CSS, Tailwind\nBackend: Node.js, Django/Flask, Spring, REST & GraphQL APIs\nDevOps & cloud: Git, Docker, Kubernetes, CI/CD, AWS/GCP/Azure\nConcepts: data structures & algorithms, system design, testing/TDD, Agile/Scrum' },
  { role:'Data Analyst / Scientist', content:'Analysis: SQL, Python (pandas, NumPy), R, Excel (advanced)\nViz/BI: Tableau, Power BI, Looker, matplotlib\nStats/ML: A/B testing, regression, classification, clustering, scikit-learn\nData eng: ETL, dbt, Airflow, BigQuery/Snowflake, data modeling\nSoft: storytelling with data, stakeholder communication' },
  { role:'Product Manager', content:'Discovery: user research, interviews, JTBD, market/competitor analysis\nExecution: roadmapping, PRDs, backlog grooming, Agile/Scrum, Jira\nData: KPIs/OKRs, funnel & cohort analysis, SQL, A/B testing, amplitude/mixpanel\nDesign: wireframing (Figma), prototyping, UX collaboration\nSoft: prioritization, cross-functional leadership, stakeholder management' },
  { role:'Digital Marketing', content:'Channels: SEO/SEM, Google Ads, Meta/TikTok ads, email, content marketing\nAnalytics: GA4, Google Tag Manager, attribution, conversion optimization\nTools: HubSpot, Mailchimp, Hootsuite, Semrush/Ahrefs, Canva\nSkills: copywriting, A/B testing, campaign management, budget management' },
  { role:'Finance / Accounting', content:'Core: financial modeling, valuation (DCF/comps), forecasting & budgeting, variance analysis\nReporting: GAAP/IFRS, financial statements, month-end close, AP/AR\nTools: Excel (advanced), QuickBooks, SAP, Oracle, Bloomberg\nSkills: FP&A, audit support, reconciliation, attention to detail' },
  { role:'UX / UI Designer', content:'Design: Figma, Sketch, Adobe XD, design systems, prototyping\nResearch: user interviews, usability testing, personas, journey mapping\nSkills: wireframing, interaction design, accessibility (WCAG), responsive design\nNice to have: HTML/CSS, motion, basic frontend handoff' },
  { role:'Sales / Business Dev', content:'Cycle: prospecting, lead gen, discovery, demos, negotiation, closing\nCRM/tools: Salesforce, HubSpot, Outreach, LinkedIn Sales Navigator\nMetrics: pipeline, quota attainment, win rate, ARR/MRR\nSkills: relationship building, consultative selling, account management' },
  { role:'Operations / Project Mgmt', content:'PM: project planning, Gantt/roadmaps, risk management, stakeholder updates\nMethod: Agile/Scrum, Kanban, Lean/Six Sigma, process improvement\nTools: Jira, Asana, Trello, MS Project, Excel\nSkills: vendor management, budgeting, cross-functional coordination' },
  { role:'HR / Recruiting', content:'Recruiting: sourcing, screening, interviewing, ATS (Greenhouse/Lever)\nHR ops: onboarding, performance management, HRIS (Workday/BambooHR)\nSkills: employer branding, compensation basics, employment law awareness, DEI' },
  { role:'Customer Success / Support', content:'Tools: Zendesk, Intercom, Salesforce Service Cloud\nMetrics: CSAT, NPS, churn, retention, time-to-resolution\nSkills: onboarding, account health, upsell/renewal, troubleshooting, empathy' },
];

function ProfileTab({ sections, updateSections, formatting, setFormatting, glossary, setGlossary, region, resumeDb }) {
  const [showTpl, setShowTpl] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [editingId, setEditingId]   = useState(null);
  const [editName, setEditName]     = useState('');
  const [saving, setSaving]         = useState(false);
  const [saved, setSaved]           = useState(false);
  const [dirty, setDirty]           = useState(false);   // section edits live on this page until Save all writes them
  const [fmtDraft, setFmtDraft]     = useState(formatting || '');
  const [glsDraft, setGlsDraft]     = useState(glossary || '');
  useSettingsDraft(dirty||fmtDraft!==(formatting||'')||glsDraft!==(glossary||'')||editingId!==null);

  // keep the drafts in step when the saved values change from outside (first load)
  useEffect(() => { setFmtDraft(formatting || ''); }, [formatting]);
  useEffect(() => { setGlsDraft(glossary  || ''); }, [glossary]);

  const local = next => { updateSections(next, false); setDirty(true); };   // false = not written to GitHub yet
  const handleUpload = (text, filename) => {
    const name = filename.replace(/\.[^.]+$/, '') || 'Untitled';
    local([...sections, { id: newId(), name, content: text, source: 'upload', filename, addedAt: new Date().toISOString() }]);
  };
  const handleAddManual = () => {
    const section = { id: newId(), name: T('新的一节','New section'), content: '', source: 'manual', addedAt: new Date().toISOString() };
    local([...sections, section]);
    setExpandedId(section.id); setEditingId(section.id); setEditName(section.name);
  };
  const insertSection = (name, content) => local([...sections, { id:newId(), name, content, source:'template', addedAt:new Date().toISOString() }]);
  const insertStarter = () => {
    const now = new Date().toISOString();
    local([...sections, ...PROFILE_STARTER.map(t => ({ id:newId(), name:t.name, content:t.content, source:'template', addedAt:now }))]);
    setShowTpl(false);
  };
  const handleDelete = id => {
    if (!window.confirm(T('从你的资料里移除这一节？','Remove this section from your profile?'))) return;
    local(sections.filter(s => s.id !== id));
  };
  const handleContentChange = (id, val) => local(sections.map(s => s.id === id ? {...s, content: val} : s));
  const startRename = s => { setEditingId(s.id); setEditName(s.name); };
  const commitRename = id => {
    if (editName.trim()) local(sections.map(s => s.id === id ? {...s, name: editName.trim()} : s));
    setEditingId(null);
  };
  const handleSaveAll = async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    setSaving(true);
    await updateSections(sections, true);   // true = written to GitHub
    setSaving(false); setDirty(false); setSaved(true); setTimeout(() => setSaved(false), 1500);
  });};

  const totalChars = sections.reduce((n, s) => n + (s.content || '').length, 0);
  const SOURCE = { upload:T('上传的','Uploaded'), manual:T('在这里写的','Written here'), template:T('模板','Template'), library:T('来自简历库','From library') };
  const lines = s => s.trim() ? s.trim().split('\n').filter(Boolean).length : 0;
  const glsN = lines(glsDraft), fmtN = lines(fmtDraft);
  const glsSavedNow = glsDraft === (glossary || ''), fmtSavedNow = fmtDraft === (formatting || '');

  return (
    <>
      <PageHead eyebrow={T('所有地区共用','Shared by all regions')} title={T('我的资料','My profile')}
        sub={T('每一节都会合在一起，随 AI 提示词一起发出去。','Every section is combined and sent with the AI prompts.')}
        action={<>
          {dirty && <span className="reason">{T('有没保存的修改','Unsaved changes')}</span>}
          <Btn variant="primary" onClick={handleSaveAll} disabled={saving}>{saving ? T('保存中…','Saving…') : saved ? T('已保存','Saved') : T('全部保存','Save all')}</Btn>
        </>} />
      <div className="stack">
        <section className="card" aria-labelledby="sec-h">
          <div className="card-head"><h2 id="sec-h">{T('资料分节','Profile sections')}</h2><span className="num faint">{fmtNum(totalChars)} {T('字符','chars')}</span></div>
          <div className="btn-row">
            <FileUploadButton onFile={handleUpload} label={T('上传文件…','Upload file…')} />
            <Btn onClick={() => setShowTpl(v => !v)} aria-expanded={showTpl}>{T('模板','Templates')}</Btn>
            <Btn onClick={handleAddManual}>{T('添加一节','Add section')}</Btn>
          </div>
          {showTpl && (
            <div className="tpl-panel">
              <div className="tpl-top">
                <Btn onClick={insertStarter}>{T('插入资料骨架','Insert the starter skeleton')}</Btn>
                <p className="hint">{T('加上 联系方式 · 概述 · 经历 · 教育 · 技能 · 项目 · 证书 这几节，你再往里填。','Adds Contact · Summary · Experience · Education · Skills · Projects · Certifications as sections to fill in.')}</p>
                <button type="button" className="btn-link tpl-close" onClick={() => setShowTpl(false)}>{T('关闭','Close')}</button>
              </div>
              <p className="eyebrow">{T('按岗位加一组技能','A skills block by role')}</p>
              <div className="tpl-grid">
                {SKILL_TEMPLATES.map(t => (
                  <button key={t.role} type="button" className="tpl-btn" onClick={() => insertSection('Skills — ' + t.role, t.content)}>
                    <b>{t.role}</b><span>{T('作为一节插入','Insert as a section')}</span>
                  </button>
                ))}
              </div>
              <p className="hint">{T('插入后随便改名、编辑、删除，最后点「全部保存」。','Rename, edit or remove what you insert, then choose Save all.')}</p>
            </div>
          )}
          {sections.length === 0 ? (
            <div className="empty">
              <h2>{T('还没有资料分节','No profile sections yet')}</h2>
              <p>{T('上传一个文件、插入资料骨架，或者自己写一节。','Upload a file, insert the starter skeleton, or write one yourself.')}</p>
              <Btn onClick={insertStarter}>{T('插入资料骨架','Insert the starter skeleton')}</Btn>
            </div>
          ) : (
            <ul className="sections">
              {sections.map(s => {
                const open = expandedId === s.id;
                const renameName = T(`重命名「${s.name}」`, `Rename section`), removeName = T('移除这一节','Remove section');
                return (
                  <li key={s.id} className="sec">
                    <div className="sec-row">
                      {editingId === s.id ? (
                        <input className="sec-rename" aria-label={T('这一节的名字','Section name')} value={editName} onChange={e => setEditName(e.target.value)}
                          onBlur={() => commitRename(s.id)} onKeyDown={e => { if (e.nativeEvent.isComposing || e.keyCode === 229) return; if (e.key === 'Enter') commitRename(s.id); if (e.key === 'Escape') setEditingId(null); }} autoFocus />
                      ) : (
                        <button type="button" className="sec-open" aria-expanded={open} onClick={() => setExpandedId(open ? null : s.id)}>
                          <Icon name="chevron" size={14} className={`chev${open ? ' open' : ''}`} /><span>{s.name}</span>
                        </button>
                      )}
                      <span className="sec-meta"><span className="cat">{SOURCE[s.source] || SOURCE.manual}</span><span className="num faint">{fmtNum((s.content || '').length)}</span></span>
                      <span className="sec-icons">
                        <button type="button" className="btn btn-ghost btn-icon" aria-label={renameName} data-tip={T('重命名','Rename section')} onClick={() => startRename(s)}><Icon name="edit" /></button>
                        <button type="button" className="btn btn-ghost btn-icon btn-quiet" aria-label={removeName} data-tip={removeName} onClick={() => handleDelete(s.id)}><Icon name="trash" /></button>
                      </span>
                    </div>
                    {open && <textarea className="sec-text mono" aria-label={s.name} value={s.content || ''} onChange={e => handleContentChange(s.id, e.target.value)} placeholder={T('这一节的内容…','What this section says…')} />}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="card" aria-labelledby="gls-h">
          <div className="card-head"><h2 id="gls-h">{T('翻译词汇表','Translation glossary')}</h2></div>
          <p className="hint">{T('给你的名字、公司、学校等专有名词定下中文译法，每行一条。每一条「翻译」提示词都会带上它，Claude 就会用你定的译法。',
            'Your preferred Chinese for names, companies, schools and other proper nouns, one entry per line. Every translate prompt carries it, so Claude uses your translations.')}</p>
          <textarea className="mono lined" aria-labelledby="gls-h" rows={7} value={glsDraft} onChange={e => setGlsDraft(e.target.value)}
            placeholder={`One entry per line, format: English term → Chinese translation\n\nExamples:\nYour Name → 你的中文名\nYour University → 大学名称\nYour Company → 公司名称\nVancouver → 温哥华`} />
          <div className="save-row">
            <p className="hint" role="status">{!glsN ? T('还没有词条——人名等译法由 Claude 自己判断。','No entries yet — Claude uses its own judgement for names.')
              : glsSavedNow ? T(`${glsN} 条——每条翻译提示词都会带上`, `${glsN} ${glsN === 1 ? 'entry' : 'entries'} — added to every translate prompt`)
              : T(`${glsN} 条，还没保存`, `${glsN} ${glsN === 1 ? 'entry' : 'entries'}, not saved yet`)}</p>
            <Btn onClick={async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */ setGlossary(glsDraft); await saveText('glossary', glsDraft); });}}>{T('保存词汇表','Save glossary')}</Btn>
          </div>
        </section>

        <section className="card" aria-labelledby="fmt-h">
          <div className="card-head"><h2 id="fmt-h">{T('简历排版规则','Resume formatting rules')}</h2></div>
          <p className="hint">{T('写清楚你要的简历排版。每一条「定制简历」提示词都会带上它——Claude 看不到你上传文件的样式，只能照这里写的来。',
            'How you want your resume laid out. Every tailored-resume prompt carries it — Claude cannot see the styling of the files you upload, only what you write here.')}</p>
          <textarea className="mono lined" aria-labelledby="fmt-h" rows={8} value={fmtDraft} onChange={e => setFmtDraft(e.target.value)}
            placeholder={T(`比如：\n\n- 最多一页\n- 顺序：概述、经历、教育、技能\n- 每段经历最多 4 条\n- 日期靠右，公司和职位靠左\n- 不写求职目标\n- 公司名和职位加粗`,
              `For example:\n\n- One page maximum\n- Sections in this order: Summary, Experience, Education, Skills\n- At most 4 bullets per role\n- Dates on the right, company and title on the left\n- No objective statement\n- Bold company names and job titles`)} />
          <div className="save-row">
            <p className="hint" role="status">{!fmtN ? T('还没有规则——Claude 用它默认的排版。','No rules yet — Claude uses its default layout.')
              : fmtSavedNow ? T(`${fmtN} 条规则——每条定制简历提示词都会带上`, `${fmtN} ${fmtN === 1 ? 'rule' : 'rules'} — included in every tailored-resume prompt`)
              : T(`${fmtN} 条规则，还没保存`, `${fmtN} ${fmtN === 1 ? 'rule' : 'rules'}, not saved yet`)}</p>
            <Btn onClick={async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */ setFormatting(fmtDraft); await saveText('formatting', fmtDraft); });}}>{T('保存规则','Save rules')}</Btn>
          </div>
        </section>

        <GeneralResumeSection resumeDb={resumeDb} formatting={formatting} glossary={glossary} region={region} />
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════
// GENERAL RESUME GENERATOR
// ════════════════════════════════════════════════════════════════

// Which prompt a region gets. 2026-09-23: every region other than Canada, Hong Kong and Mainland China was labelled
// "English resume" but got the Simplified Chinese prompt (the prompt chooser predates the twelve regions). They now get
// the English prompt their label names. The prompt texts themselves are unchanged.
const generalResumeKind = region => region === 'hongkong' ? 'hk' : region === 'china' ? 'zh' : 'en';

function GeneralResumeSection({ resumeDb, formatting, glossary, region }) {
  const [showModal, setShowModal] = useState(false);
  const kind = generalResumeKind(region);
  const label = kind === 'hk' ? T('繁體中文 + 英文，两页 · 香港','Traditional Chinese + English, 2 pages · Hong Kong')
    : kind === 'zh' ? T('简体中文简历 · 中国大陆','Simplified Chinese resume · Mainland China')
    : T(`英文简历 · ${rName(REGION_BY[region])}`, `English resume · ${rName(REGION_BY[region])}`);

  function buildPrompt() {
    if (kind === 'en') {
      return `Generate a one-page Letter PDF general resume (NOT tailored to any specific job) using Claude's code execution (Python, reportlab). Extract the candidate's name and save as /mnt/user-data/outputs/{Firstname}_{Lastname}_Resume.pdf (e.g. Jane_Doe_Resume.pdf).

PROFILE:
${resumeDb||''}

REPORTLAB LAYOUT (Platypus — SimpleDocTemplate + story list):
• Letter; margins L/R 0.6", T/B 0.5"; Helvetica throughout.
• Header: Paragraph(name, 16pt-bold ALL CAPS centered, spaceAfter=4) then Paragraph(contact, 9.5pt centered, " · " separator, spaceAfter=8).
• ALL section tables use colWidths=[78, None] without exception.
• Each section is ONE Table with section title as spanning first row:
  ('SPAN', (0,0), (1,0)), ('LINEBELOW', (0,0), (1,0), 0.75, colors.black)
  ('TOPPADDING', (0,1), (-1,1), 6), ('BOTTOMPADDING', (0,0), (-1,0), 4)
  ('RIGHTPADDING', (0,1), (0,-1), 8)
• Define ALL ParagraphStyles from scratch — no getSampleStyleSheet(). leftIndent=0, firstLineIndent=0 on every style.
• Date format: "Month YYYY" or "Season YYYY" — never inverted.
• Skills: each row is [Paragraph(label, bold), Paragraph(values, normal)] — label in LEFT cell, all values on ONE line.
• Section order: EDUCATION, CERTIFICATIONS (skip if none), EXPERIENCE, PROJECTS, SKILLS.
• No HRFlowable. No tighten functions. Verify page count with PdfReader.
• FILL THE PAGE if extra space — binary-search spacing upward.

CONTENT:
- General resume — showcase breadth and strongest work.
- Select the most impressive content. Cut weaker items to fit one page. 2-3 bullets per entry.
- Courses: select broadly. Never show grades.
${(formatting||'').trim() ? `- Custom: ${formatting.trim()}` : ''}

ONE PAGE — MANDATORY. Cut weakest first. FILL THE PAGE if space remains. Verify page count.

TONE: Recent graduate. No buzzwords. Plain verbs. Modest specificity.`.trim();

    } else if (kind === 'hk') {
      return `Generate a TWO-PAGE A4 PDF using Claude's code execution (Python, reportlab). Page 1: Traditional Chinese. Page 2: English. Save as /mnt/user-data/outputs/{Firstname}_{Lastname}_Resume.pdf (e.g. Jane_Doe_Resume.pdf).

Use the content below. Page 1: make a Hong Kong Traditional Chinese professional resume — use your own professional HK-style layout and formatting, do NOT copy the structure or formatting from the profile text, only use the content.
Page 2: standard English resume using the same content.

CONTENT TO USE:
${resumeDb||''}
${glossary ? `\nTRANSLATION GLOSSARY (use these translations for proper nouns):\n${glossary}\n` : ''}
FONT (critical — no pip install, no font download):
import glob
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
paths = glob.glob('/usr/share/fonts/**/Noto*CJK*.ttc', recursive=True) + \
        glob.glob('/usr/share/fonts/**/Noto*CJK*.ttf', recursive=True) + \
        glob.glob('/usr/share/fonts/**/*wqy*.ttf', recursive=True) + \
        glob.glob('/usr/share/fonts/**/*wqy*.ttc', recursive=True)
if not paths: raise Exception('No CJK font found on system')
pdfmetrics.registerFont(TTFont('CJK', paths[0]))

CRITICAL RULES:
1. Contact line: local phone ｜ secondary phone (if any) ｜ email — NO home address
2. Line breaks in bullet text: set wordWrap='CJK' on all paragraph styles for page 1. This prevents reportlab from inserting line breaks at every English word or number that appears inside Chinese sentences. Without this, "DCF" or "20+" causes an unwanted newline.
3. Spacing: use generous spacing — spaceBefore/spaceAfter on section headers at least 10pt, between entries at least 8pt. If page has blank space at the bottom, increase spacing further to fill naturally.
4. Page 1 uses fontName='CJK' for all text. Page 2 uses fontName='Helvetica'.
5. No AI Workflows as a separate skill section — include relevant items in Technical.
6. Order projects by relevance to the target role, strongest first.
7. Both pages must fill a full A4 page. Use 3 bullets for experience, 2 per project, include all courses.
8. Separate pages with PageBreak(). Verify page count = 2 with PdfReader.`.trim();

        } else {
      return `Generate a one-page A4 PDF resume in Simplified Chinese using Claude's code execution (Python, reportlab). Save as /mnt/user-data/outputs/{Firstname}_{Lastname}_Resume.pdf (e.g. Jane_Doe_Resume.pdf).

PROFILE:
${resumeDb||''}
${glossary ? `\nTRANSLATION GLOSSARY:\n${glossary}\n` : ''}
FONT SETUP (do this FIRST — do NOT use UnicodeCIDFont or STSong/MSung):
import glob
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
cjk_paths = glob.glob('/usr/share/fonts/**/Noto*CJK*.ttc', recursive=True) + \
            glob.glob('/usr/share/fonts/**/Noto*CJK*.ttf', recursive=True) + \
            glob.glob('/usr/share/fonts/**/*WenQuanYi*.ttf', recursive=True) + \
            glob.glob('/usr/share/fonts/**/*wqy*.ttc', recursive=True)
if cjk_paths:
    pdfmetrics.registerFont(TTFont('CJK', cjk_paths[0]))
    CJK_FONT = 'CJK'
else:
    raise Exception('No CJK font found — install fonts-noto-cjk')

LAYOUT — EXACT same Platypus structure as a standard English resume:
• A4 page, margins 2cm all sides
• Each section is ONE Table with section title as spanning first row:
  ('SPAN', (0,0), (1,0)), ('LINEBELOW', (0,0), (1,0), 0.75, colors.black)
  ('VALIGN', (0,0), (-1,-1), 'TOP'), ('LEFTPADDING', (0,0), (-1,-1), 0)
  ('RIGHTPADDING', (0,0), (-1,-1), 0), ('RIGHTPADDING', (0,1), (0,-1), 8)
  ('TOPPADDING', (0,0), (-1,-1), 0), ('TOPPADDING', (0,1), (-1,1), 6), ('BOTTOMPADDING', (0,0), (-1,0), 4), ('BOTTOMPADDING', (0,1), (-1,-1), 5)
• colWidths=[78, None] for ALL tables
• Define ALL ParagraphStyles from scratch (leftIndent=0, firstLineIndent=0) — no getSampleStyleSheet()
• ALL styles use fontName=CJK_FONT
• Header: name 14pt bold centered (spaceAfter=4), contact 10pt centered (spaceAfter=8)
• Section title: 11pt bold; body: 10pt; skills ONE line per category

CONTENT:
- Write ENTIRELY in Simplified Chinese. English only for proper nouns and technical terms.
- Do NOT mix Chinese and English randomly — translate everything with a standard Chinese equivalent
- 简历格式：个人信息、教育背景、实习经历、项目经历、技能特长、语言能力
- 2-3 strongest bullets per entry. ONE PAGE mandatory.
- Courses: never show grades. Skills: one line per category.
- FILL THE PAGE if space remains. Verify page count with PdfReader.`.trim();
        }
  }


  const has = !!resumeDb?.trim();
  return (
    <section className="card" aria-labelledby="gen-h">
      <div className="card-head"><h2 id="gen-h">{T('通用简历','General resume')}</h2></div>
      <p className="hint">
        {T('用你的资料做一份不针对任何职位的简历。','A resume from your profile that is not tailored to any one job.')}{' '}
        {kind === 'en' ? T('Claude 用 Analysis 工具做成一页 PDF。','Claude makes a one-page PDF with the Analysis tool.')
         : kind === 'hk' ? T('两页 PDF：第 1 页繁體中文，第 2 页英文。','A two-page PDF: Traditional Chinese on page 1, English on page 2.')
         : T('Claude 用 Analysis 工具做成一页简体中文 PDF。','Claude makes a one-page PDF in Simplified Chinese with the Analysis tool.')}
      </p>
      <div className="btn-row">
        <Btn onClick={() => setShowModal(true)} disabled={!has} aria-describedby={!has ? 'gen-need' : undefined}>{label}</Btn>
      </div>
      {!has && <p className="hint" id="gen-need">{T('先加一节资料。','Add a profile section first.')}</p>}
      {showModal && <PromptModal title={label} prompt={buildPrompt()} onClose={() => setShowModal(false)} />}
    </section>
  );
}


// ════════════════════════════════════════════════════════════════
// RESUME LIBRARY TAB
// ════════════════════════════════════════════════════════════════

function LibraryTab({ library, setLibrary, updateSections }) {
  const [expandedId, setExpandedId] = useState(null);

  const handleUpload = async (text, filename) => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    const entry = { id: newId(), name: filename.replace(/\.[^.]+$/,'') || 'Untitled', content: text, uploadedAt: new Date().toISOString() };
    const updated = [entry, ...library];
    setLibrary(updated); await saveJson('library', updated);
  });};
  const handleDelete = async id => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    if (!window.confirm(T('删除这份简历？','Delete this resume?'))) return;
    const updated = library.filter(r=>r.id!==id); setLibrary(updated); await saveJson('library', updated);
  });};
  const handleRename = async id => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    const cur = library.find(r=>r.id===id); if (!cur) return;
    const next = window.prompt(T('新名字：','Rename:'), cur.name); if (!next||next===cur.name) return;
    const updated = library.map(r=>r.id===id?{...r,name:next}:r); setLibrary(updated); await saveJson('library', updated);
  });};
  const handleUseAsProfile = async entry => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    if (!window.confirm(T(`用「${entry.name}」替换你的整份资料？\n\n现有的各节会被这份简历这一节取代。`,`Replace your whole profile with "${entry.name}"?\n\nAll your sections are replaced by one section holding this resume.`))) return;
    await updateSections([{ id: newId(), name: entry.name, content: entry.content, source: 'library', addedAt: new Date().toISOString() }], true);
  });};
  const upload = <FileUploadButton onFile={handleUpload} label={T('上传简历…','Upload resume…')} primary />;

  return (
    <>
      <PageHead eyebrow={T('所有地区共用','Shared by all regions')} title={T('简历库','Resumes')}
        sub={T('存几个版本的简历，随时拿来用作资料或翻译。支持 .txt、.md、.docx、.pdf。','Keep several versions of your resume, to use as your profile or to translate. .txt, .md, .docx or .pdf.')}
        action={library.length ? upload : null} />
      {library.length === 0 ? (
        <div className="empty">
          <h2>{T('还没有简历','No resumes yet')}</h2>
          <p>{T('上传一个 .txt、.md、.docx 或 .pdf 文件。','Upload a .txt, .md, .docx or .pdf file.')}</p>
          {upload}
        </div>
      ) : (
        <div className="stack">
          {library.map(r => {
            const open = expandedId === r.id;
            const renameName = T('重命名','Rename'), delName = T('删除这份简历','Delete resume');
            return (
              <section key={r.id} className="card resume" aria-label={r.name}>
                <div className="resume-top">
                  <button type="button" className="resume-open" aria-expanded={open} onClick={() => setExpandedId(open ? null : r.id)}>
                    <Icon name="chevron" size={14} className={`chev${open ? ' open' : ''}`} />
                    <span><b>{r.name}</b><span className="num faint">{fmtDate(r.uploadedAt)} · {fmtNum(r.content.length)} {T('字符','chars')}</span></span>
                  </button>
                </div>
                <div className="resume-acts">
                  <span className="btn-row">
                    <Btn className="btn-sm" onClick={() => handleUseAsProfile(r)}>{T('用作资料','Use as profile')}</Btn>
                    <DownloadMenu content={r.content} baseFilename={r.name} />
                  </span>
                  <span className="sec-icons">
                    <button type="button" className="btn btn-ghost btn-icon" aria-label={renameName} data-tip={renameName} onClick={() => handleRename(r.id)}><Icon name="edit" /></button>
                    <button type="button" className="btn btn-ghost btn-icon btn-quiet" aria-label={delName} data-tip={delName} onClick={() => handleDelete(r.id)}><Icon name="trash" /></button>
                  </span>
                </div>
                {open && <div className="sunken md-box"><MdView text={r.content} /></div>}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

// ════════════════════════════════════════════════════════════════
// ADD JOB TAB
// ════════════════════════════════════════════════════════════════

// One field: its label, the control, an optional hint and an optional error (the error is announced and the control
// points at it with aria-describedby, set by the caller)
function Fld({ id, label, hint, error, wide, children }) {
  return (
    <div className={`fld${wide ? ' wide' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="field-err" id={`${id}-err`} role="alert">{error}</p>}
    </div>
  );
}

// The job's fields, in two groups: the job itself and, in Canada, the five the CEC hours ledger reads (only once you work
// there).
// Shared by Add job and by Edit details on a job. Stored values are never rewritten by the form: a tier outside T1–T4
// or a start date in another format stays as it is (cecHours still reads any date new Date() can parse).
function JobFields({ form, set, idPrefix, error, onTyped }) {
  const id = k => `${idPrefix}-${k}`;
  const v = k => form[k] || '';
  const isoOrEmpty = s => !s || /^\d{4}-\d{2}-\d{2}$/.test(s);
  const tierKnown = !form.priority || TIERS.some(t => t.id === form.priority);
  const errId = error ? `${id('company')}-err` : undefined;
  const text = (k, extra = {}) => <input id={id(k)} type="text" value={v(k)} onChange={e => { set(k, e.target.value); onTyped && onTyped(k); }} {...extra} />;
  const dateOrText = k => isoOrEmpty(v(k)) ? <input id={id(k)} type="date" value={v(k)} onChange={e => set(k, e.target.value)} /> : text(k);
  return (
    <>
      <fieldset className="fs">
        <legend>{T('职位','The job')}</legend>
        <p className="hint">{T('* 公司和职位名称至少填一个。','* Fill in at least one of these two.')}</p>
        <div className="form-grid">
          <Fld id={id('company')} label={T('公司 *','Company *')} error={error}>
            {text('company', { placeholder:'Northwind Analytics', 'aria-invalid': error ? 'true' : undefined, 'aria-describedby': errId })}
          </Fld>
          <Fld id={id('role')} label={T('职位名称 *','Job title *')}>
            {text('role', { placeholder:T('数据分析师','Data Analyst'), 'aria-invalid': error ? 'true' : undefined, 'aria-describedby': errId })}
          </Fld>
          <Fld id={id('location')} label={T('地点','Location')}>{text('location', { placeholder:T('多伦多 / 远程','Toronto, ON / Remote') })}</Fld>
          <Fld id={id('salaryRange')} label={T('薪资范围','Salary range')}>{text('salaryRange', { placeholder:'$70k – $85k' })}</Fld>
          <Fld id={id('applicationDeadline')} label={T('申请截止日期','Application deadline')}>{dateOrText('applicationDeadline')}</Fld>
          <Fld id={id('status')} label={T('状态','Status')}>
            <select id={id('status')} value={v('status') || 'interested'} onChange={e => set('status', e.target.value)}>
              {!STATUSES.some(s => s.id === form.status) && form.status && <option value={form.status}>{form.status}</option>}
              {STATUSES.map(s => <option key={s.id} value={s.id}>{stName(s)}</option>)}
            </select>
          </Fld>
          <Fld id={id('priority')} label={T('梯队','Tier')}>
            <select id={id('priority')} value={v('priority')} onChange={e => set('priority', e.target.value)}>
              {TIERS.map(t => <option key={t.id} value={t.id}>{T(t.zh, t.en)}</option>)}
              <option value="">{T('未分级','Unranked')}</option>
              {!tierKnown && <option value={form.priority}>{form.priority}</option>}
            </select>
          </Fld>
          <Fld id={id('applyMethod')} label={T('投递方式','Apply method')}>{text('applyMethod', { placeholder:T('Easy Apply / 直投 / ATS','Easy Apply / direct / ATS') })}</Fld>
        </div>
      </fieldset>
      {cecShown() && <fieldset className="fs">
        <legend>{T('给 CEC 工时账用','For the CEC hours ledger')}</legend>
        <p className="hint">{T('在这份工作上班之后再填：状态是「在职·计工时」时工时账才会算它。','Only needed once you work in this job: the ledger counts it when the status is Working.')}</p>
        <div className="form-grid">
          <Fld id={id('noc')} label={T('NOC 编码（加拿大职业分类）','NOC code (Canada’s job classification)')} hint={T('5 位数字，第二位是 TEER','5 digits; the second digit is the TEER')}>
            {text('noc', { inputMode:'numeric', placeholder:'21223', 'aria-describedby': `${id('noc')}-hint` })}
          </Fld>
          <Fld id={id('empType')} label={T('雇佣类型','Employment type')}>
            {text('empType', { list:`${idPrefix}-emp-types`, placeholder:T('T4 雇员','T4 employee') })}
            <datalist id={`${idPrefix}-emp-types`}><option value="T4 employee" /><option value="Contractor" /><option value="Unknown" /></datalist>
          </Fld>
          <Fld id={id('weeklyHours')} label={T('每周工时','Weekly hours')}>{text('weeklyHours', { inputMode:'decimal', placeholder:'20' })}</Fld>
          <Fld id={id('startDate')} label={T('入职日期','Start date')}>{dateOrText('startDate')}</Fld>
          <Fld id={id('endDate')} label={T('离职日期（还在职就空着）','End date (empty while you work there)')}>{dateOrText('endDate')}</Fld>
        </div>
      </fieldset>}
    </>
  );
}

function AddJobTab({ resumeDb, formatting, glossary, library, jobs, setJobs, region, onSaved, onOpenProfile }) {
  const empty = { company:'', role:'', location:'', salaryRange:'', applicationDeadline:'', status:'interested', jdText:'', notes:'', noc:'', weeklyHours:'', empType:'', applyMethod:'', startDate:'', endDate:'', priority:'' };
  const [form, setForm]     = useState(empty);
  useSettingsDraft(!SafeMerge.same(form,empty));
  const [filled, setFilled] = useState(null);   // { keys } — which empty fields the last fill wrote
  const [error, setError]   = useState('');
  const set = (k, v) => setForm(f => ({...f, [k]:v}));

  // Fill only the fields that are still empty, from the uploaded file or from the pasted text (the paste used to fill
  // nothing, although the placeholder said the fields would be filled from it)
  const fillFrom = (text, extra = {}) => {
    const parsed = parseJdFields(text);
    const update = { ...extra }, keys = [];
    for (const [k, val] of Object.entries(parsed)) { if (val && !form[k]) { update[k] = val; keys.push(k); } }
    setForm(f => ({ ...f, ...update }));
    setFilled({ keys });
    if (keys.includes('company') || keys.includes('role')) setError('');
  };
  const handleJdUpload = text => fillFrom(text, { jdText: text });

  const handleSave = async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    if (!form.company.trim() && !form.role.trim()) { setError(T('公司和职位名称至少填一个。','Fill in the company or the job title.')); return; }
    const job = { id: newId(), dateAdded: new Date().toISOString(), ...form };
    const updated = [job, ...jobs];
    setJobs(updated); await saveJson(`${region}:jobs`, updated);
    if (DEMO && !ghConfigured()) window.dispatchEvent(new CustomEvent('jobapp:toast', { detail: T('已添加——演示数据，不会保存。','Added — demo data, not saved.') }));
    setForm(empty); setFilled(null);
    onSaved?.(job.id);
  });};
  const names = { company:T('公司','company'), role:T('职位','role'), location:T('地点','location'), salaryRange:T('薪资','salary'), applicationDeadline:T('截止日期','deadline') };

  return (
    <>
      <PageHead eyebrow={rName(REGION_BY[region])} title={T('添加职位','Add job')}
        sub={T('先贴职位描述——公司、职位、地点、薪资和截止日期会帮你填好，你再核对。','Paste the job description first — company, role, location, salary and deadline are filled in for you to check.')} />
      <div className="stack">
        <section className="card" aria-labelledby="jd-h">
          <div className="card-head"><h2 id="jd-h">{T('职位描述','Job description')}</h2></div>
          <textarea id="add-jd" className="jd-box" aria-labelledby="jd-h" rows={10} value={form.jdText} onChange={e => set('jdText', e.target.value)}
            placeholder={T('把完整的职位描述贴在这里，或者上传一个文件。','Paste the full job description here, or upload a file.')} />
          <div className="jd-acts">
            <FileUploadButton onFile={handleJdUpload} label={T('上传职位描述文件…','Upload job description…')} accept=".txt,.md,.markdown,.docx,.pdf" />
            <Btn onClick={() => fillFrom(form.jdText)} disabled={!form.jdText.trim()}>{T('从描述里填字段','Fill fields from the description')}</Btn>
            <span className="count num">{fmtNum(form.jdText.length)} {T('字符','chars')}</span>
          </div>
          {filled && (
            <p className={`status-bar${filled.keys.length ? ' done' : ''}`} role="status">
              {filled.keys.length
                ? T(`已从描述里填好：${filled.keys.map(k => names[k]).join('、')}——请在下面核对。`, `Filled in from the description: ${filled.keys.map(k => names[k]).join(', ')} — check them below.`)
                : T('描述里没有能填进空字段的内容。','Nothing in the description fitted an empty field.')}
            </p>
          )}
        </section>
        <section className="card" aria-label={T('职位信息','Job details')}>
          <JobFields form={form} set={set} idPrefix="add" error={error} onTyped={k => { if (k === 'company' || k === 'role') setError(''); }} />
          <Fld id="add-notes" label={T('备注','Notes')}>
            <textarea id="add-notes" rows={3} value={form.notes} onChange={e => set('notes', e.target.value)} placeholder={T('招聘者名字、在哪看到的、第一印象…','Recruiter name, how you found it, first impressions…')} />
          </Fld>
          <div className="form-acts"><Btn variant="primary" onClick={handleSave}>{T('保存到追踪','Save to tracker')}</Btn></div>
        </section>
        <AiPromptSection resumeDb={resumeDb} job={form} formatting={formatting} glossary={glossary} tailoredResume="" library={library} region={region} onOpenProfile={onOpenProfile} />
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════
// TRACKER TAB
// ════════════════════════════════════════════════════════════════

// ════════════════════════════════════════════════════════════════
// BATCH TAILOR — prompt + jsPDF renderer + modal
// ════════════════════════════════════════════════════════════════

function promptBatchTailor(resumeDb, job, formatting, region) {
  return `You are tailoring a resume for a specific job application.

CANDIDATE PROFILE:
${resumeDb||''}

JOB DETAILS:
Company: ${job.company||''}
Role: ${job.role||''}
Location: ${job.location||''}
Job Description:
${job.jdText||''}

${(formatting||'').trim() ? `CUSTOM FORMATTING RULES:\n${formatting.trim()}\n\n` : ''}TAILORING RULES:
- Select and reword bullets to match the JD's language and priorities
- Emphasise skills/experiences the JD asks for; deprioritise unrelated ones
- Never invent metrics or experience. Leave out leveraged, spearheaded, drove, transformed, oversaw: from a recent graduate they read as inflated
- Prefer: built, wrote, designed, implemented, analysed, supported, assisted
- Treat the candidate as a recent graduate — no long-term strategic impact claims
- Courses: select those relevant to this role. Never show grades.
- ${(REGION_BY[region]&&REGION_BY[region].phoneTip)||'Use phone numbers appropriate to the target region'}
- ONE PAGE — select only strongest and most relevant content

The reply has this structure (the values show what each field holds):
{
  "name": "Full Name",
  "contact": "phone · email · location",
  "sections": [
    {
      "title": "EDUCATION",
      "entries": [{"date":"2022–2026","org":"University Name","role":"Degree","bullets":["Course or award line"]}]
    },
    {
      "title": "CERTIFICATIONS",
      "entries": [{"date":"2025","org":"Issuing Body","role":"Certification Name","bullets":[]}]
    },
    {
      "title": "EXPERIENCE",
      "entries": [{"date":"Summer 2025","org":"Company Name","role":"Job Title · Location","bullets":["bullet 1","bullet 2","bullet 3"]}]
    },
    {
      "title": "PROJECTS",
      "entries": [{"date":"2026","org":"Project Name","role":"stack · github link if any","bullets":["bullet 1","bullet 2"]}]
    },
    {
      "title": "SKILLS",
      "type": "skills",
      "entries": [{"label":"Technical","items":"Python, SQL, ..."},{"label":"Professional","items":"..."},{"label":"Languages","items":"..."}]
    }
  ]
}`;
}

// The shape of promptBatchTailor's reply, held by the API (structured outputs). Skills entries are {label, items}; the
// other sections' entries are {date, org, role, bullets}; "type" is "skills" for the skills section and "" otherwise.
const TAILOR_SCHEMA = (() => {
  const obj = (props) => ({ type:'object', additionalProperties:false, properties:props, required:Object.keys(props) });
  const str = { type:'string' };
  const entry = obj({ date:str, org:str, role:str, bullets:{ type:'array', items:str } });
  const skill = obj({ label:str, items:str });
  return obj({ name:str, contact:str,
    sections:{ type:'array', items:obj({ title:str, type:str, entries:{ type:'array', items:{ anyOf:[entry, skill] } } }) } });
})();

// The job lists that "Scan an email" and "Discover new jobs" get back, held by the API (structured outputs, which work
// together with web search).
const JOBS_SCHEMA = (() => {
  const str = { type:'string' };
  const job = { type:'object', additionalProperties:false,
    properties:{ company:str, role:str, location:str, description:str, url:str, salary:str, score:{ type:'integer' }, reason:str },
    required:['company', 'role', 'location', 'description', 'url', 'salary', 'score', 'reason'] };
  return { type:'object', additionalProperties:false, properties:{ jobs:{ type:'array', items:job } }, required:['jobs'] };
})();

// ── jsPDF resume renderer ────────────────────────────────────────

function renderResumePDF(data) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit:'pt', format:'letter' });
  const PW=612, PH=792, ML=43.2, MR=43.2, MT=36, MB=36;
  const CW = PW-ML-MR;          // content width = 525.6
  const DATE_W = 78;             // date column width
  const CONTENT_X = ML+DATE_W;  // content starts at 121.2
  const CONTENT_W = CW-DATE_W;  // 447.6pt

  let y = MT;

  function checkPage(need=12) {
    if (y+need > PH-MB) { doc.addPage(); y=MT; }
  }


  // ── Header ───────────────────────────────────────────────────
  doc.setFont('Helvetica','bold'); doc.setFontSize(16); doc.setTextColor('#111');
  doc.text((data.name||'').toUpperCase(), PW/2, y, {align:'center'});
  y += 20;
  doc.setFont('Helvetica','normal'); doc.setFontSize(9.5);
  doc.text(data.contact||'', PW/2, y, {align:'center'});
  y += 16;

  // ── Sections ─────────────────────────────────────────────────
  for (const sec of (data.sections||[])) {
    checkPage(24);
    y += 8;

    // Section title + rule
    doc.setFont('Helvetica','bold'); doc.setFontSize(10); doc.setTextColor('#111');
    doc.text(sec.title||'', ML, y);
    y += 3;
    doc.setLineWidth(0.75); doc.setDrawColor('#111');
    doc.line(ML, y, PW-MR, y);
    y += 8;

    if (sec.type==='skills') {
      // Skills: "Label:  item1, item2"
      for (const e of (sec.entries||[])) {
        checkPage(14);
        doc.setFont('Helvetica','bold'); doc.setFontSize(9.5); doc.setTextColor('#111');
        doc.text((e.label||'')+': ', ML, y);
        const labelW = doc.getTextWidth((e.label||'')+':  ');
        doc.setFont('Helvetica','normal');
        const lines = doc.splitTextToSize(e.items||'', CW-labelW);
        doc.text(lines[0]||'', ML+labelW, y);
        for (let i=1;i<lines.length;i++) { y+=11; checkPage(); doc.text(lines[i], ML+labelW, y); }
        y += 13;
      }
    } else {
      // Regular entries
      for (const e of (sec.entries||[])) {
        checkPage(16);

        // Org name (bold) + date right-aligned
        const orgY = y;
        doc.setFont('Helvetica','bold'); doc.setFontSize(10); doc.setTextColor('#111');
        const orgLines = doc.splitTextToSize(e.org||'', CONTENT_W-80);
        doc.text(orgLines[0]||'', CONTENT_X, y);
        doc.setFont('Helvetica','normal'); doc.setFontSize(9.5);
        doc.text(e.date||'', PW-MR, orgY, {align:'right'});
        for (let i=1;i<orgLines.length;i++) { y+=11; doc.setFont('Helvetica','bold'); doc.text(orgLines[i], CONTENT_X, y); }
        y += 12;

        // Role/subtitle
        if (e.role) {
          checkPage(11);
          doc.setFont('Helvetica','normal'); doc.setFontSize(9.5); doc.setTextColor('#333');
          const roleLines = doc.splitTextToSize(e.role, CONTENT_W);
          roleLines.forEach((ln,i) => { if(i>0){y+=11;checkPage();} doc.text(ln, CONTENT_X, y); });
          y += 12;
        }

        // Bullets
        for (const b of (e.bullets||[])) {
          if (!b.trim()) continue;
          checkPage(11);
          doc.setFont('Helvetica','normal'); doc.setFontSize(9.5); doc.setTextColor('#111');
          const blines = doc.splitTextToSize(b, CONTENT_W-12);
          blines.forEach((ln, i) => {
            checkPage(11);
            doc.text(i===0 ? '• ' : '  ', CONTENT_X, y);
            doc.text(ln, CONTENT_X+11, y);
            y += 11;
          });
        }
        y += 6; // entry gap
      }
    }
  }
  return doc;
}

// ── Batch Tailor Modal ───────────────────────────────────────────

function BatchTailorModal({ region, jobs, setJobs, resumeDb, formatting, onClose }) {
  const [selected, setSelected] = useState(new Set());
  const [progress, setProgress] = useState({}); // id → 'queued'|'running'|'done'|'error'|'skip'
  const [running, setRunning]   = useState(false);
  const [log, setLog]           = useState([]);

  const eligible = jobs.filter(j => j.status === 'interested' && (j.jdText||'').trim().length > 50 && !loadPdfLocal(`${region}:${j.id}:resume`));
  const noJd     = jobs.filter(j => j.status === 'interested' && (j.jdText||'').trim().length <= 50);
  const haveResume = jobs.filter(j => j.status === 'interested' && loadPdfLocal(`${region}:${j.id}:resume`)).length;

  useEffect(() => {
    setSelected(new Set(eligible.map(j=>j.id)));
  }, []);

  function addLog(msg) { setLog(l => [...l, msg]); }

  async function startBatch() {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    const toProcess = eligible.filter(j=>selected.has(j.id));
    if (!toProcess.length) return;
    const key = lsGet('anthropicKey');
    if (!key) { addLog(T('没有 Anthropic API 密钥——请在「设置」里添加。','No Anthropic API key — add one in Settings.')); return; }

    setRunning(true);
    const initProg = {};
    toProcess.forEach(j => { initProg[j.id]='queued'; });
    setProgress(initProg);

    let updatedJobs = [...jobs];

    for (let i=0; i<toProcess.length; i++) {
      const job = toProcess[i];
      const pdfKey = `${region}:${job.id}:resume`, pdfPath = pdfGhPath(pdfKey);
      addLog(T(`第 ${i+1} 个职位，共 ${toProcess.length} 个：${job.company} — ${job.role} …`, `Job ${i+1} of ${toProcess.length}: ${job.company} — ${job.role} …`));
      setProgress(p=>({...p,[job.id]:'running'}));

      try {
        // Whether a job already has a tailored resume is decided by the repo, not only by this browser's copies. In
        // another browser those copies are missing, and a run used to tailor the job again and write over the PDF in the
        // repo. A resume found there is kept (and copied into this browser); to tailor again, delete it in the job first.
        if (ghConfigured()) {
          const inRepo = await ghFindDataUrl(pdfPath, 'application/pdf');
          if (inRepo !== null) {
            if (inRepo) savePdfLocal(pdfKey, inRepo);
            setProgress(p=>({...p,[job.id]:'skip'}));
            addLog(T('  跳过：仓库里已经有这个职位的定制简历，没有动它。要重新定制，先在职位里删掉它。',
              '  Skipped: your repo already has a tailored resume for this job, left as it is. To tailor it again, delete that one in the job first.'));
            continue;
          }
        }

        const prompt = promptBatchTailor(resumeDb, job, formatting, region);
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method:'POST',
          headers:{
            'Content-Type':'application/json',
            'x-api-key': key,
            'anthropic-version':'2023-06-01',
            'anthropic-dangerous-direct-browser-access':'true',
          },
          body: JSON.stringify({
            model:'claude-sonnet-5-5',
            max_tokens:16000,   // Sonnet 5.5 thinks on every request and the thinking counts toward this
            messages:[{role:'user',content:prompt}],
            output_config:{ format:{ type:'json_schema', schema:TAILOR_SCHEMA } },
          }),
        });

        if (!res.ok) {
          const e = await res.json().catch(()=>({}));
          throw new Error(`API ${res.status}: ${e.error?.message||'error'}`);
        }

        const apiData = await res.json();
        const text = anthropicText(apiData);
        const resumeJson = JSON.parse(text);

        // Render PDF
        const doc = renderResumePDF(resumeJson);
        const dataUrl = doc.output('datauristring');

        // Save to GitHub + localStorage. The repo gets it only as a new file: a resume that reached the repo from
        // elsewhere while this one was being made is kept, and then this browser keeps no copy of the new one either.
        // When the write fails for any other reason, the new resume stays in this browser, as it always did: the API
        // call is paid for, and the job shows it.
        if (ghConfigured()) {
          try { await ghCreateDataUrl(pdfPath, dataUrl); }
          catch (e) {
            if (e.exists) throw e;
            savePdfLocal(pdfKey, dataUrl);
            console.warn(e);
            e.resumeSave=true; throw e;
          }
          savePdfLocal(pdfKey, dataUrl);
        } else {
          savePdfLocal(pdfKey, dataUrl);
          try { await ghWriteDataUrl(pdfPath, dataUrl); } catch(e) { console.warn(e); e.resumeSave=true; throw e; }   // not connected: fails with "GitHub not configured", as before
        }

        setProgress(p=>({...p,[job.id]:'done'}));
        addLog(T('  已保存','  Saved'));

        // Brief pause between calls
        if (i < toProcess.length-1) await new Promise(r=>setTimeout(r,2000));

      } catch(e) {
        setProgress(p=>({...p,[job.id]:'error'}));
        console.warn(e);
        addLog(e.resumeSave ? T('  简历保存失败，仍保存在这个浏览器里。请检查连接后重试。','  Failed to save the resume to the repository. It is kept in this browser. Check the connection, then retry.') : T('  简历未能完成，请检查网络和设置后重试。','  Failed to complete the resume. Check your connection and Settings, then retry.'));
        if (e.message.includes('429')) {
          addLog(T('  触发限流——等 30 秒…','  Rate limited — waiting 30 s…'));
          await new Promise(r=>setTimeout(r,30000));
        }
      }
    }

    addLog(T('\n已处理完所选职位。请查看每个职位的结果；失败原因见上方记录。','\nFinished checking the selected jobs. Review each result; any failures are explained above.'));
    setRunning(false);
  });}

  const TAG = { queued:['tag-neutral', T('等待前面的职位处理完','Waiting for earlier jobs')], running:['tag-info', T('正在生成简历','Creating resume')], done:['tag-success', T('简历已保存','Resume saved')], error:['tag-danger', T('未保存到 GitHub，见下方记录','Not saved to GitHub; see log')], skip:['tag-neutral', T('已有简历，已保留','Existing resume kept')] };
  const total = Object.keys(progress).length;
  const finished = Object.values(progress).filter(s => s === 'done' || s === 'error' || s === 'skip').length;
  const plural = (n, one, many) => n === 1 ? one : many;

  // while a run is going the dialog cannot be closed (Esc and the backdrop do nothing, Cancel is disabled), as before
  return (
    <Dialog labelId="bt-h" onClose={running ? () => {} : onClose} wide>
      <h2 id="bt-h">{T('为多个职位定制简历','Tailor résumés for several jobs')}</h2>
      <p className="hint">{T('每个职位调用一次 API，每份约 $0.02–0.04；结果是一页 PDF，存到这个职位下。','One API call per job, about $0.02–0.04 each; each result is a one-page PDF saved to the job.')}</p>
      <div className="bt-head">
        <p className="bt-count">{T(`${eligible.length} 个「感兴趣」的职位可以定制`, `${eligible.length} Interested ${plural(eligible.length, 'job', 'jobs')} to tailor`)}</p>
        <span className="btn-row">
          <button type="button" className="btn-link" onClick={() => setSelected(new Set(eligible.map(j=>j.id)))} disabled={running}>{T('全选','Select all')}</button>
          <button type="button" className="btn-link" onClick={() => setSelected(new Set())} disabled={running}>{T('取消全选','Deselect all')}</button>
        </span>
      </div>
      {eligible.length ? (
        <ul className="bt-list">
          {eligible.map(j => (
            <li key={j.id}>
              <label><input type="checkbox" checked={selected.has(j.id)} disabled={running} onChange={() => { const s = new Set(selected); s.has(j.id) ? s.delete(j.id) : s.add(j.id); setSelected(s); }} />
                <span className="nm"><b>{j.role}</b> · {j.company}</span></label>
              {progress[j.id] && <span className={`tag ${TAG[progress[j.id]][0]}`}>{TAG[progress[j.id]][1]}</span>}
            </li>
          ))}
        </ul>
      ) : <p className="hint">{T('没有带职位描述的「感兴趣」职位。先加几个状态为「感兴趣」的职位，并贴上它们的描述。','No Interested jobs have a job description. Add jobs with the status Interested and paste their descriptions first.')}</p>}
      {noJd.length > 0 && <p className="hint">{T(`${noJd.length} 个「感兴趣」职位没有职位描述——先打开它们贴上描述。`, `${noJd.length} Interested ${plural(noJd.length, 'job has', 'jobs have')} no job description — open ${plural(noJd.length, 'it', 'them')} and paste one first.`)}</p>}
      {haveResume > 0 && <p className="hint">{T(`${haveResume} 个「感兴趣」职位已经有定制简历（不在上面）。在职位里删掉简历就能重新定制。`, `${haveResume} Interested ${plural(haveResume, 'job already has', 'jobs already have')} a tailored resume (not listed). Delete the resume in the job to tailor it again.`)}</p>}
      {running && total > 0 && (
        <div className="bt-progress">
          <div className="progress" role="progressbar" aria-label={T('进度','Progress')} aria-valuemin={0} aria-valuemax={total} aria-valuenow={finished}><i style={{ transform: `scaleX(${finished / total})` }}></i></div>
          <p className="hint" role="status">{T(`正在定制第 ${Math.min(finished + 1, total)} / ${total} 份…`, `Tailoring resume ${Math.min(finished + 1, total)} of ${total}…`)}</p>
        </div>
      )}
      {log.length > 0 && <pre className="sunken bt-log" role="log" aria-live="polite">{log.join('\n')}</pre>}
      <div className="dlg-acts">
        <span className="hint bt-sel">{T(`已选 ${selected.size} 个`, `${selected.size} jobs selected`)}</span>
        <Btn onClick={onClose} disabled={running}>{log.length && !running ? T('关闭','Close') : T('取消','Cancel')}</Btn>
        <Btn variant="primary" onClick={startBatch} disabled={running || !selected.size || !eligible.length}>
          {running ? T('处理中…','Working…') : T(`定制 ${selected.size} 份简历`, `Tailor ${selected.size} ${plural(selected.size, 'resume', 'resumes')}`)}
        </Btn>
      </div>
    </Dialog>
  );
}



// Stages are a view of the existing status values, never a new stored field.
const PIPELINE_STAGES = [
  {id:'want',statuses:['interested'],en:'To apply',zh:'待投递',glyph:<path d="M10 7.5h8v13l-4-3-4 3z"/>},
  {id:'sent',statuses:['applied'],en:'Applied',zh:'已投递',glyph:<><path d="M7 10h14v9H7z"/><path d="m7 10.5 7 5 7-5"/></>},
  {id:'talk',statuses:['interviewing'],en:'Interviewing',zh:'面试中',glyph:<><path d="M7.5 9.5h9v6h-5l-3 2.5v-2.5h-1z"/><path d="M18.5 12.5h2v5.5h-1v2l-2.5-2h-4"/></>},
  {id:'won',statuses:['offered','working'],en:'Offer · Working',zh:'Offer · 在职',glyph:<path d="m9 14.5 3.3 3.3L19 11"/>},
  {id:'shut',statuses:['rejected','interview_rejected'],en:'Closed',zh:'已结束',glyph:<path d="m10 10 8 8M18 10l-8 8"/>},
];
const pipelineStage = status => PIPELINE_STAGES.find(s=>s.statuses.includes(status)) || PIPELINE_STAGES[4];
const ledgerDate = value => {const d=new Date(value);return !value?'':isNaN(d)?String(value):d.toLocaleDateString(lang==='zh'?'zh-CN':'en-GB',{month:'short',day:'numeric',timeZone:'UTC'});};
function StageStamp({stage,size=28}) {
  return <svg className="stage-stamp" width={size} height={size} style={{width:`calc(${size} * var(--suite-px, 1px))`,height:`calc(${size} * var(--suite-px, 1px))`}} viewBox="0 0 28 28" aria-hidden="true"><circle className="ring" cx="14" cy="14" r="12.2"/><circle className="ring2" cx="14" cy="14" r="10"/><g className="glyph">{stage.glyph}</g></svg>;
}
const GROUP_GLYPHS = {
  talk:<><path d="M7.500 9.500h9v6h-5l-3 2.500v-2.500h-1z"/><path d="M18.500 12.500h2v5.500h-1v2l-2.500-2h-4"/></>,
  yours:<path d="M10 20.500v-13M10 8h8.500l-2.600 3.250 2.600 3.250H10"/>,
  ready:<path d="m7.500 14 13-6-4.500 12.500-2.500-5z"/>,
  sent:<><path d="M7 10h14v9H7z"/><path d="m7 10.500 7 5 7-5"/></>,
  want:<path d="M10 7.500h8v13l-4-3-4 3z"/>,
  working:<path d="m9 14.500 3.300 3.300L19 11"/>,
  quiet:<><circle cx="14" cy="14" r="5.500"/><path d="M14 11v3.200l2 1.300"/></>,
  shut:<path d="m10 10 8 8M18 10l-8 8"/>,
};
const GROUP_OF_STATE = {talking:'talk',offer:'working',yours:'yours',ready:'ready',sent:'sent',saved:'want',working:'working',quiet:'quiet',closed:'shut'};
function GroupStamp({group,size=28}) {
  const id=GROUP_GLYPHS[group]?group:GROUP_OF_STATE[group]||'shut';
  return <svg className={`group-stamp stamp-${id}`} width={size} height={size} viewBox="0 0 28 28" aria-hidden="true" focusable="false"><circle className="ring" cx="14" cy="14" r="12.200"/><circle className="ring2" cx="14" cy="14" r="9.800"/><g className="glyph">{GROUP_GLYPHS[id]}</g></svg>;
}
function tierFolds(region) {
  try { const saved=JSON.parse(localStorage.getItem(`jobapp:tier-folds:${region}`)||'{}');return saved&&typeof saved==='object'?saved:{}; } catch { return {}; }
}
function TrackerTab({region,jobs,setJobs,onOpen,resumeDb,formatting,initialStatus,onAdd,focusJobId,onFocused,desk,go}) {
  const [filter,setFilter]=useState(initialStatus||'all'),[tierFilter,setTierFilter]=useState('all'),[search,setSearch]=useState(''),[showBatch,setShowBatch]=useState(false),[folds,setFolds]=useState(()=>tierFolds(region)),[groups,setGroups]=useState(()=>{try{return JSON.parse(localStorage.getItem(`jobapp:groups:${region}`)||'{}');}catch{return {};}}),[focusId,setFocusId]=useState(focusJobId||null),[announcement,setAnnouncement]=useState('');
  useEffect(()=>{if(!focusJobId)return;const job=jobs.find(j=>j.id===focusJobId);if(!job)return;setFilter('all');if(job.status==='interested')foldTier(tierKey(job),true);foldGroup(groupFor(display(job)),true);setFocusId(focusJobId);},[focusJobId,jobs]);
  useEffect(()=>{if(!focusId)return;const b=document.querySelector(`[data-job="${CSS.escape(String(focusId))}"] .job-open`);if(b?.checkVisibility()){b.focus();setFocusId(null);onFocused?.();}},[focusId,jobs,folds,groups,filter]);
  const foldTier=(tier,open)=>setFolds(old=>{const next={...old,[tier]:open};try{localStorage.setItem(`jobapp:tier-folds:${region}`,JSON.stringify(next));}catch{}return next;});
  const foldGroup=(id,open)=>setGroups(old=>{const next={...old,[id]:open};try{localStorage.setItem(`jobapp:groups:${region}`,JSON.stringify(next));}catch{}return next;});
  const linked=job=>desk.kits.find(k=>k.jobRef?.region===region&&String(k.jobRef.id)===String(job.id));
  const record=kit=>desk.progress.find(r=>r.id===kit?.id)||{};
  const display=job=>{const kit=linked(job);return Ledger.state(kit,record(kit),job);};
  useListMovement('[data-job]',jobs.map(j=>`${j.id}:${j.status}`).join(','));
  const groupFor=state=>({talking:'talk',offer:'talk',yours:'ready',ready:'ready',sent:'sent',saved:'want',working:'working',quiet:'quiet',closed:'shut'})[state]||'shut';
  const groupNames={talk:T('沟通中','Talking'),ready:T('待发送','Ready to send'),sent:T('已投递','Sent'),want:T('已收藏','Saved'),working:T(cecShown()?'在职·计工时':'在职',cecShown()?'Working (CEC hours)':'Working'),quiet:T('未回复','No reply'),shut:T('已结束','Closed')};
  const filtered=jobs.filter(j=>(tierFilter==='all'||tierKey(j)===tierFilter)&&(!search||`${j.company} ${j.role} ${j.location}`.toLowerCase().includes(search.toLowerCase()))).sort((a,b)=>String(a.company||'').localeCompare(String(b.company||'')));
  const visible=filtered.filter(j=>filter==='all'||j.status===filter||groupFor(display(j))===filter);
  const updateStatus=async(id,status)=>HubSettingsRuntime.track(async()=>{
    const job=jobs.find(j=>j.id===id);if(!job)return;
    const updated=jobs.map(j=>j.id===id?{...j,...Ledger.jobStatusPatch(j,status)}:j);
    setFilter('all');if(status==='interested')foldTier(tierKey(job),true);
    foldGroup(groupFor(Ledger.state(null,{},updated.find(j=>j.id===id))),true);
    const kit=linked(job);
    if(kit){const ok=await desk.update(kit.id,r=>Ledger.progressForStatus(r,status),{jobStatus:status});if(!ok)return;}
    else{setJobs(updated);await saveJson(`${region}:jobs`,updated);}
    setFocusId(id);setAnnouncement(T(`${job.role}：${statusLabel(status)}`,`${job.role}: ${statusLabel(status)}`));
  });
  const clear=()=>{setFilter('all');setTierFilter('all');setSearch('');};
  const decisionFact=job=>{
    const kit=linked(job),progress=record(kit),state=display(job);
    const sentAt=progress.appliedAt||job.appliedAt;
    const sentAge=Ledger.age(sentAt);
    if(state==='offer')return stateName('offer');
    if(['sent','quiet'].includes(state)&&sentAge!=null)return T(`已投递 ${sentAge} 天`,`Sent ${sentAge} days ago`);
    if(progress.outcome)return `${kitOutcomeLabel(progress.outcome)}${progress.outcomeDate?' '+ledgerDate(progress.outcomeDate):''}`;
    const deadline=kit?.deadline||job.applicationDeadline;
    if(deadline&&!['closed','working','talking'].includes(state))return `${ApplyKits.days(deadline,localISO(new Date()))<0?T('已截止 ','Closed '):T('截止 ','Closes ')}${ledgerDate(deadline)}`;
    const firstLine=text=>String(text||'').split(/\n|\s[—–]\s/)[0].trim();
    if(state==='talking')return firstLine(progress.outcomeNote||job.notes);
    if(['sent','quiet'].includes(state))return T('未记录投递日期','No send date');
    if(state==='working')return job.startDate?T(`${ledgerDate(job.startDate)} 入职`,`Since ${ledgerDate(job.startDate)}`):job.location||'';
    if(state==='closed')return job.status==='interview_rejected'?T('面试后结束','After an interview'):job.statusChangedAt?ledgerDate(job.statusChangedAt):'';
    return job.location||'';
  };
  const card=job=>{
    const role=job.role||T('（无职位名）','(no title)'),company=job.company||T('（无公司）','(no company)'),fact=decisionFact(job);
    return <li key={job.id} className="job application-row" data-status={job.status} data-job={job.id} data-entry="row">
      <button className="job-open" title={`${role} · ${company}${fact?` · ${fact}`:''}`} onClick={()=>onOpen(job.id)}><b className="role">{role}</b><span className="job-line"><span className="job-sub">{company}</span>{fact&&<span className="row-fact">{fact}</span>}</span></button>
      <details className="job-move" onKeyDown={e=>{
        const d=e.currentTarget,items=[...d.querySelectorAll('[data-move-status]')];
        if(e.key==='Escape'){e.preventDefault();e.stopPropagation();d.open=false;d.querySelector('summary').focus();}
        if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();d.open=true;const i=items.indexOf(document.activeElement);items[e.key==='Home'?0:e.key==='End'?items.length-1:(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();}
      }} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))e.currentTarget.open=false;}}><summary aria-label={T(`移动「${role}」到…`,`Move ${role} to…`)}><Icon name="dots"/></summary><div className="move-options" role="group" aria-label={T('移至状态','Move to status')}>{STATUSES.filter(st=>st.id!==job.status).map(st=><button type="button" key={st.id} data-move-status={st.id} onClick={e=>{e.currentTarget.closest('details').open=false;updateStatus(job.id,st.id);}}>{stName(st)}</button>)}</div></details>
    </li>;
  };
  return <div className="tracker-view">{showBatch&&<BatchTailorModal region={region} jobs={jobs} setJobs={setJobs} resumeDb={resumeDb} formatting={formatting} onClose={()=>setShowBatch(false)}/>}
    <div className="list-header"><PageHead title={T('申请清单','Applications')}/><Btn variant="primary" onClick={onAdd}>{T('添加职位','Add job')}</Btn><label className="sr-only" htmlFor="trk-search">{T('搜索申请','Search applications')}</label><input id="trk-search" type="search" placeholder={T('搜索申请','Search applications')} value={search} onChange={e=>setSearch(e.target.value)}/><details className="filter-tools"><summary>{T('筛选与工具','Filters & tools')}<Icon name="down" size={14}/></summary><div><label htmlFor="trk-tier">{T('梯队','Tier')}</label><select id="trk-tier" value={tierFilter} onChange={e=>setTierFilter(e.target.value)}><option value="all">{T('全部梯队','All tiers')}</option>{TIERS.map(t=><option key={t.id} value={t.id}>{T(t.zh,t.en)}</option>)}<option value="">{T('未分级','Unranked')}</option></select>{lsGet('anthropicKey')&&<Btn onClick={()=>setShowBatch(true)}>{T('为多个职位定制简历','Tailor résumés for several jobs')}</Btn>}<button className="btn" onClick={()=>{prefillGhost(jobs.filter(j=>j.status==='interested'));go('ghost');}}>{T('检查收藏','Check saved rows')}</button></div></details>{(filter!=='all'||tierFilter!=='all'||search)&&<Btn onClick={clear}>{T('清除筛选','Clear filters')}</Btn>}</div>
    <DeskError desk={desk}/>{(search||tierFilter!=='all'||filter!=='all')&&<p className="applications-meta" role="status">{T(`找到 ${visible.length} 条`,`${visible.length} matches`)}</p>}<p id="pipeline-announcement" className="sr-only" role="status" aria-live="polite">{announcement}</p>
    <div className="pipeline application-list" data-region={region}>{Object.keys(groupNames).map(group=>{
      const items=visible.filter(j=>groupFor(display(j))===group);if(!items.length)return null;
      return <section className={`pipeline-stage s-${group}`} data-stage={group} key={group}><details className="application-group" open={groups[group]??!['quiet','shut'].includes(group)}><summary onClick={e=>{e.preventDefault();foldGroup(group,!(groups[group]??!['quiet','shut'].includes(group)));}}><GroupStamp group={group}/><h2>{groupNames[group]}</h2><span className="stage-n">{items.length}</span><Icon name="chevron" size={14}/></summary>
        {group==='want'?[...TIERS.map(t=>t.id),''].map(id=>{const tierJobs=items.filter(j=>tierKey(j)===id);if(!tierJobs.length)return null;return <details className="pipeline-tier" key={id} data-tier={id||'none'} open={folds[id]??(id==='T1'||id==='')}><summary onClick={e=>{e.preventDefault();foldTier(id,!(folds[id]??(id==='T1'||id==='')));}}><Icon name="chevron" size={12}/><span>{id?T(`第 ${id.slice(1)} 梯队`,`Tier ${id.slice(1)}`):T('未分级','Unranked')}</span><span className="stage-n">{tierJobs.length}</span></summary><ul className="pipeline-cards">{tierJobs.map(card)}</ul></details>;}):<ul className="pipeline-cards">{items.map(card)}</ul>}
      </details></section>;
    })}</div>{!visible.length&&<div className="empty"><h2>{jobs.length?T('没有符合这些筛选条件的申请','No applications match these filters'):T(`${rName(REGION_BY[region])}还没有申请`,`No applications in ${rName(REGION_BY[region])} yet`)}</h2><Btn onClick={jobs.length?clear:onAdd}>{jobs.length?T('清除筛选','Clear filters'):T('添加职位','Add job')}</Btn></div>}
  </div>;
}


// ════════════════════════════════════════════════════════════════
// PDF / HTML UPLOAD + PREVIEW FIELD
// ════════════════════════════════════════════════════════════════

// A PDF for this job (the tailored resume, or the cover letter): read from this browser first, then from the repo;
// upload keeps a copy here at once and then syncs to the repo; download and remove as before.
function PdfUploadField({ label, pdfKey }) {
  const [dataUrl, setDataUrl]   = useState(() => loadPdfLocal(pdfKey));
  const [blobUrl, setBlobUrl]   = useState(null);
  const [busy, setBusy]         = useState(false);
  const [ghSaving, setGhSaving] = useState(false);
  const [err, setErr]           = useState(null);   // { kind: 'error' | 'warn', msg }
  const ref = useRef(null);
  const headId = `slot-${pdfKey.replace(/[^a-zA-Z0-9]/g, '-')}`;
  // An older attachment can be an .html file. It is shown in a sandbox with nothing allowed (no scripts, no forms, its own
  // origin), so a page saved from the web cannot run code next to the token and key kept in this browser. A PDF is not
  // sandboxed: Chrome will not open its PDF viewer in a sandboxed frame.
  const isHtml = /^data:text\/html[;,]/i.test(dataUrl || '');

  // data URL → blob URL for the iframe (works in Safari, Chrome, Firefox)
  useEffect(() => {
    if (!dataUrl) { setBlobUrl(null); return; }
    try {
      const [header, b64] = dataUrl.split(',');
      const mime = header.match(/:(.*?);/)?.[1] || 'application/pdf';
      const bytes = atob(b64);
      const arr = new Uint8Array(bytes.length);
      for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
      const url = URL.createObjectURL(new Blob([arr], { type: mime }));
      setBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    } catch { setBlobUrl(null); }
  }, [dataUrl]);

  // nothing cached here: pull it from the repo (another device may have uploaded it); .pdf first, then the older .html
  useEffect(() => {
    if (dataUrl || !ghConfigured()) return;
    (async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
      for (const [ext, mime] of [['pdf','application/pdf'],['html','text/html']]) {
        try {
          const url = await ghReadDataUrl(`data/files/${pdfKey.replace(/:/g,'_')}.${ext}`, mime);
          if (url) { setDataUrl(url); savePdfLocal(pdfKey, url); return; }
        } catch {}
      }
    });})();
  }, [pdfKey]);

  const handleUpload = async e => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    const file = e.target.files?.[0]; e.target.value = '';
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (ext !== 'pdf') { setErr({ kind:'error', msg: T('请上传 PDF 文件：定制简历和求职信的提示词会让 Claude 直接做出 PDF，要上传的就是那个文件。','Upload a PDF: the tailored-resume and cover-letter prompts have Claude make a PDF, and that is the file to upload here.') }); return; }
    setBusy(true); setErr(null);
    try {
      const url = await readFileAsDataUrl(file);
      savePdfLocal(pdfKey, url);   // here first, for the preview
      setDataUrl(url);
      setGhSaving(true);
      await ghWriteDataUrl(pdfGhPath(pdfKey), url);
    } catch(e2) {
      console.warn(e2);
      const msg = e2.message || T('上传失败','Upload failed');
      setErr(msg.includes('GitHub') || msg.includes('configured')
        ? { kind:'warn', msg: T('已保存在这个浏览器里，但未保存到 GitHub。请重新选择文件再试一次。','Saved in this browser, but not saved to GitHub. Choose the file again to retry.') }
        : { kind:'error', msg: T('文件未能保存。请重新选择文件再试一次。','The file could not be saved. Choose the file again to retry.') });
    }
    finally { setBusy(false); setGhSaving(false); }
  });};

  const handleDelete = () => {
    if (!window.confirm(T('移除这个 PDF？','Remove this PDF?'))) return;
    deletePdfLocal(pdfKey);
    for (const ext of ['pdf','html']) ghDeleteFile(`data/files/${pdfKey.replace(/:/g,'_')}.${ext}`).catch(()=>{});
    setDataUrl(null); setErr(null);
  };

  const handleDownload = () => {
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl; a.download = `${pdfKey.replace(/:/g,'_')}.pdf`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };
  const removeName = T('移除这个 PDF','Remove this PDF');

  return (
    <section className="card file-slot" aria-labelledby={headId}>
      <div className="slot-head">
        <h3 id={headId}>{label}</h3>
        <div className="slot-acts">
          {dataUrl && <Btn className="btn-sm" onClick={handleDownload}>{T('下载 PDF','Download PDF')}</Btn>}
          <input ref={ref} type="file" accept=".pdf,application/pdf" onChange={handleUpload} className="hidden" />
          <Btn className="btn-sm" onClick={() => ref.current?.click()} disabled={busy || ghSaving}>{busy ? T('读取中…','Reading…') : T('上传 PDF…','Upload PDF…')}</Btn>
          {dataUrl && <button type="button" className="btn btn-ghost btn-icon btn-quiet" aria-label={removeName} data-tip={removeName} onClick={handleDelete}><Icon name="trash" /></button>}
        </div>
      </div>
      {ghSaving && <p className="status-bar" role="status">{T('正在保存到你的仓库…','Saving to your repo…')}</p>}
      {err && <p className={`status-bar ${err.kind}`} role="alert">{err.msg}</p>}
      {dataUrl ? (blobUrl ? <iframe className="pdf-view" src={blobUrl} title={label} {...(isHtml ? { sandbox: '' } : {})} />
                         : <div className="pdf-view skel-block" aria-busy="true"><span className="sr-only">{T('正在显示 PDF…','Rendering the PDF…')}</span></div>)
               : <p className="drop">{T('还没有 PDF','No PDF yet')}</p>}
    </section>
  );
}

// ════════════════════════════════════════════════════════════════
// JOB DETAIL
// ════════════════════════════════════════════════════════════════

function JobDetail({ region, job, resumeDb, formatting, glossary, library, jobs, setJobs, onBack, onOpenProfile, desk, kit }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm]       = useState({...job});
  const [saving, setSaving]   = useState(false);
  const [notesSaved, setNotesSaved] = useState(false);
  const openedWith=useRef(SafeMerge.snapshot(job)),latestForm=useRef(form);latestForm.current=form;
  useSettingsDraft((editing&&!SafeMerge.same(form,job))||(form.notes||'')!==(job.notes||''));
  const h1 = useRef(null);

  useEffect(() => { setForm({...job}); setEditing(false); }, [job.id]);
  useEffect(() => { if (h1.current) h1.current.focus(); }, [job.id]);   // opening a job lands on its name

  const set = (k,v) => setForm(f=>({...f,[k]:v}));
  const updateJob = async patch => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    const kit=desk?.kits.find(k=>k.jobRef?.region===region&&String(k.jobRef.id)===String(job.id));
    if(kit&&patch.status&&patch.status!==job.status)return desk.update(kit.id,r=>Ledger.progressForStatus(r,patch.status),{jobStatus:patch.status,jobPatch:patch});
    const change=patch.status&&patch.status!==job.status?{...patch,...Ledger.jobStatusPatch(job,patch.status)}:patch;
    const updated = jobs.map(j=>j.id===job.id?{...j,...change}:j); setJobs(updated);const saved=await saveJson(`${region}:jobs`, updated);return DEMO||!!saved;
  });};
  const handleSaveAll = async () => HubSettingsRuntime.track(async()=>{
    const sent=SafeMerge.snapshot(form),patch=SafeMerge.formChanges(openedWith.current,sent);
    setSaving(true);const ok=await updateJob(patch);setSaving(false);
    if(ok){openedWith.current={...openedWith.current,...patch};setEditing(!SafeMerge.same(sent,latestForm.current));}
  });
  const cancelEdit = () => { setForm(f => ({ ...job, notes: f.notes })); setEditing(false); };
  const handleSaveNotes = async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    const ok=await updateJob({ notes: form.notes });
    if(ok){setNotesSaved(true); setTimeout(()=>setNotesSaved(false),1500);}
  });};
  const deleteJob = async () => HubSettingsRuntime.track(async()=>{
    if (!window.confirm(T('删除这条投递？它的定制简历和求职信 PDF 也会一起删除。','Delete this application? Its tailored resume and cover-letter PDFs are deleted too.'))) return;
    deletePdfLocal(`${region}:${job.id}:resume`);
    deletePdfLocal(`${region}:${job.id}:cover`);
    for (const type of ['resume','cover']) for (const ext of ['html','pdf']) ghDeleteFile(`data/files/${region}_${job.id}_${type}.${ext}`).catch(()=>{});
    const updated=jobs.filter(j=>j.id!==job.id);
    setJobs(updated);onBack();await saveJson(`${region}:jobs`,updated);
  });

  const t = tierMeta(form.priority);
  const dash = '—';
  const kv = [
    [T('添加于','Added'), fmtDate(form.dateAdded) || dash],
    [T('薪资','Salary'), form.salaryRange || dash],
    [T('截止','Deadline'), form.applicationDeadline ? fmtDate(form.applicationDeadline) : dash],
    [T('投递方式','Apply method'), form.applyMethod || dash],
    ...(cecShown() ? [
      ['NOC', form.noc ? form.noc + (teerOf(form.noc) ? ` (TEER ${teerOf(form.noc)})` : '') : dash],
      [T('雇佣类型','Employment type'), form.empType || dash],
      [T('每周工时','Weekly hours'), form.weeklyHours || dash],
      [T('入职 · 离职','Start · End'), `${form.startDate ? fmtDate(form.startDate) : dash} · ${form.endDate ? fmtDate(form.endDate) : dash}`],
    ] : []),
  ];

  return (
    <>
      <button type="button" className="back-link" onClick={onBack}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>{T('返回申请清单','Back to Applications')}</button>
      {desk&&<DeskError desk={desk}/>}
      <div className="page-head">
        <div className="titles">
          <h1 id="job-sheet-title" ref={h1} tabIndex={-1}>{form.role || T('（无职位名）','(no title)')}</h1>
          <p className="sub">{form.company || T('（无公司）','(no company)')}{form.location ? ` · ${form.location}` : ''}{t ? ` · ${T(t.zh, t.en)}` : ''}</p>
        </div>
        <div className="acts">
          <StatusField value={form.status} onChange={val => { set('status', val); updateJob({ status: val }); }} name={T('状态','Status')} />
          {kit && <a className="btn btn-primary" href={kitHref(kit)}>{T('打开投递材料包','Open the Apply kit')}</a>}
          {!editing && <Btn onClick={() => {openedWith.current=SafeMerge.snapshot(job);setEditing(true);}}>{T('编辑详情','Edit details')}</Btn>}
        </div>
      </div>
      <div className="stack">
        {!editing ? (
          <section className="sheet-facts" aria-labelledby="det-h">
            <h2 id="det-h" className="sr-only">{T('详情','Details')}</h2>
            <dl className="kv4">{kv.filter(([, val]) => val && val !== dash && val !== `${dash} · ${dash}`).map(([k, val]) => <div key={k}><dt>{k}</dt><dd>{val}</dd></div>)}</dl>
          </section>
        ) : (
          <section className="card" aria-labelledby="edit-h">
            <div className="card-head"><h2 id="edit-h">{T('编辑详情','Edit details')}</h2></div>
            <JobFields form={form} set={set} idPrefix="ed" />
            <Fld id="ed-jd" label={T('职位描述','Job description')}>
              <textarea id="ed-jd" className="jd-box mono" value={form.jdText || ''} onChange={e => set('jdText', e.target.value)} />
            </Fld>
            <div className="form-acts">
              <Btn onClick={cancelEdit}>{T('取消','Cancel')}</Btn>
              <Btn variant="primary" onClick={handleSaveAll} disabled={saving}>{saving ? T('保存中…','Saving…') : T('保存更改','Save changes')}</Btn>
            </div>
          </section>
        )}
        <AiPromptSection resumeDb={resumeDb} job={form} formatting={formatting} glossary={glossary} tailoredResume={form.tailoredResume||''} library={library} region={region} onOpenProfile={onOpenProfile} />
        <div className="slots-wrap">
          <div className="card-head"><h2>{T('这份申请的 PDF','PDFs for this application')}</h2><details className="page-help"><summary aria-label={T('怎么拿到 PDF','How to get the PDFs')}><Icon name="info"/></summary><p className="hint">{T('从 Claude 拿 PDF：打开 Analysis 工具，粘贴提示词，下载生成的文件，再上传到这里。多数投递系统要分开上传简历和求职信；只要一个文件时（比如用邮件投递），求职信提示词已经让 Claude 做成两页：第一页简历，第二页求职信。文件保存在你仓库的 data/files/ 里，并缓存在这个浏览器中。',
            'Get the PDF from Claude: turn on the Analysis tool, paste the prompt, download the file, upload it here. Most application portals take the resume and the cover letter as separate files; when one file is wanted (an email application, say), the cover-letter prompt already asks Claude for two pages, the resume first. Files are saved to data/files/ in your repo and cached in this browser.')}</p></details></div>
          <div className="slots">
            <PdfUploadField label={T('定制简历 · PDF','Tailored resume · PDF')} pdfKey={`${region}:${job.id}:resume`} />
            <PdfUploadField label={T('求职信 · PDF','Cover letter · PDF')} pdfKey={`${region}:${job.id}:cover`} />
          </div>
        </div>
        <section className="card" aria-labelledby="notes-h">
          <div className="card-head"><h2 id="notes-h">{T('我的备注','My notes')}</h2></div>
          <textarea id="det-notes" aria-labelledby="notes-h" rows={3} value={form.notes||''} onChange={e=>set('notes',e.target.value)}
            placeholder={T('招聘者姓名、沟通内容、未录用原因、面试感受…','Recruiter names, conversation notes, reasons for a decision, interview impressions…')} />
          <div className="form-acts"><Btn onClick={handleSaveNotes}>{notesSaved ? T('已保存','Saved') : T('保存备注','Save notes')}</Btn></div>
        </section>
        {form.jdText && (
          <details className="fold jd-orig">
            <summary>{T('原始职位描述','Original job description')}</summary>
            <pre className="sunken">{form.jdText}</pre>
          </details>
        )}
        <div className="sheet-foot"><Btn className="btn-quiet" onClick={deleteJob}>{T('删除这条投递','Delete application')}</Btn></div>
      </div>
    </>
  );
}

// The text of a Messages API reply, read by block type: thinking and web-search blocks come before and between the
// text blocks. A refusal, or a reply cut off at max_tokens, is an error rather than half an answer.
function anthropicText(data) {
  if (data && data.stop_reason === 'refusal') throw new Error(T('模型拒绝了这个请求。','The model refused this request.'));
  if (data && data.stop_reason === 'max_tokens') throw new Error(T('回复太长被截断了——请减少一次处理的内容。','The reply was too long and was cut off — send less at once.'));
  return ((data && data.content) || []).filter(b => b.type === 'text').map(b => b.text).join('');
}

// ════════════════════════════════════════════════════════════════
// WATCHDOG TAB  (LinkedIn email scanner — requires Anthropic API key)
// ════════════════════════════════════════════════════════════════

function WatchdogTab({ region, jobs, setJobs, resumeDb, onOpenKey, openSettings }) {
  const [step, setStep]           = useState('setup');
  const [profile, setProfile]     = useState('');
  const [pastedText, setPastedText] = useState('');
  const [found, setFound]         = useState([]);
  const [selected, setSelected]   = useState(new Set());
  const [msg, setMsg]             = useState('');
  const [adding, setAdding]       = useState(false);
  const [added, setAdded]         = useState([]);
  useSettingsDraft(step!=='done'&&(Boolean(pastedText.trim())||found.length>0));

  const DEFAULT_PROFILE = 'Edit this profile to describe yourself in 2-3 sentences. Include: degree, key skills, relevant experience, target roles, and languages. This is used to score and match jobs — the more specific, the better the results.';

  // The profile is saved only after a read that worked. While the read is pending, or after it failed, leaving the field
  // or "Reset to default" writes nothing: a failed read used to show the default text (and a pending one an empty box),
  // and one click in and out of the field then replaced the saved profile with it (2026-09-23). A missing file (404) still
  // reads as empty, so the default text shows and saving works as before.
  const [profileOk, setProfileOk]   = useState(false);
  const [profileErr, setProfileErr] = useState(null);
  const [profileTry, setProfileTry] = useState(0);
  useEffect(() => {
    if (!ghConfigured()) { setProfile(DEFAULT_PROFILE); setProfileOk(true); return; }
    setProfileOk(false); setProfileErr(null);
    loadTextStrict('watchdogProfile').then(t => { setProfile(t || DEFAULT_PROFILE); setProfileOk(true); }, e => setProfileErr(e));
  }, [profileTry]);
  const saveProfile = (val) => { if (!profileOk) return; setProfile(val); saveText('watchdogProfile', val); };
  // after a save of the profile merges, the field shows the merge result (holdFile)
  const profileNow = useRef(profile); profileNow.current = profile;
  useEffect(() => holdFile('watchdogProfile', () => profileNow.current, setProfile), []);

  const anthropicKey = () => lsGet('anthropicKey');

  // One request, with one retry after 30 s when rate limited. Returns the parsed reply.
  async function postMessages(key, body) {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    const send = () => fetch('https://api.anthropic.com/v1/messages', {
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        'x-api-key': key,
        'anthropic-version':'2023-06-01',
        'anthropic-dangerous-direct-browser-access':'true',
      },
      body: JSON.stringify(body),
    });
    const res = await send();
    if (res.status === 429) {
      setMsg(T('触发限流 — 等待 30 秒后重试…','Rate limited — waiting 30s and retrying…'));
      await new Promise(r => setTimeout(r, 30000));
      const retry = await send();
      if (!retry.ok) { const e = await retry.json().catch(()=>({})); throw new Error(`API ${retry.status}: ${e.error?.message||T('触发限流 — 请等待一分钟后再试。','Rate limit — wait a minute and try again.')}`); }
      return retry.json();
    }
    if (!res.ok) { const e = await res.json().catch(()=>({})); throw new Error(`API ${res.status}: ${e.error?.message||'error'}`); }
    return res.json();
  });}

  // A web search runs on Anthropic's side and can stop mid-turn with stop_reason "pause_turn". The turn is continued by
  // sending the conversation back with the paused assistant turn appended (no extra user message), at most
  // MAX_CONTINUATIONS times; the answer is the JSON text of the last assistant turn.
  const MAX_CONTINUATIONS = 3;
  async function callClaude(messages, useWebSearch = false) {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    const key = anthropicKey();
    if (!key) throw new Error(T('没有 Anthropic API 密钥——请在「设置」里添加。','No Anthropic API key — add one in Settings.'));
    const body = {
      model:'claude-sonnet-5-5',
      max_tokens:16000,   // Sonnet 5.5 thinks on every request and the thinking counts toward this
      output_config:{ format:{ type:'json_schema', schema:JOBS_SCHEMA } },
    };
    if (useWebSearch) body.tools = [{ type:'web_search_20260209', name:'web_search', max_uses: 5 }];
    const turn = [...messages], replies = [];
    for (let n = 0; ; n++) {
      const data = await postMessages(key, { ...body, messages: turn });
      replies.push(data);
      if (data.stop_reason !== 'pause_turn') break;
      if (n >= MAX_CONTINUATIONS) throw new Error(T('网页搜索暂停次数过多，没有得到完整结果——请减少一次粘贴的内容后再试。','The web search paused too many times without finishing — paste less at once and try again.'));
      setMsg(T('搜索还在进行，继续…','The search is still running, continuing…'));
      turn.push({ role:'assistant', content: data.content });
    }
    return anthropicText(replies[replies.length - 1]);
  });}

  function parseJobs(text) {
    try { const o = JSON.parse(text || ''); return Array.isArray(o.jobs) ? o.jobs : []; } catch { return []; }
  }

  async function scan() {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    if (!pastedText.trim()) return;
    setStep('scanning'); setFound([]); setSelected(new Set());
    setMsg(T('正在读取粘贴的文本并搜索完整职位详情…','Reading pasted text and searching for full job details…'));
    try {
      // Truncate inputs to stay under rate limits
      const trimmedText = pastedText.slice(0, 8000);
      const trimmedProfile = profile.slice(0, 500);

      // Single API call: extract jobs + web search company career pages + score
      const resultText = await callClaude([{ role:'user', content:
        `Extract ALL job listings from the email text below. Then search the web for full descriptions.

RULES:
- Extract EVERY job listing in the email — do not skip any
- Use the EXACT job title and company name from the company's career page — these are the official titles used in applications
- Search the company's career page (Workday/Greenhouse/Lever) for the full JD, not LinkedIn

MY PROFILE (for scoring 1-10): ${trimmedProfile}

For each job return: company (from career page), role (exact title from career page), location, description (from career page search), url (career page link), salary (or ""), score (1-10), reason.

EMAIL TEXT:
${trimmedText}` }], true);

      const rawJobs = parseJobs(resultText);
      if (!rawJobs.length) {
        setMsg(T('未能提取到任何职位。请尝试复制更多邮件内容。','Could not extract any job listings. Try copying more of the email.'));
        setStep('review'); return;
      }

      const merged = rawJobs.map((j,i) => ({
        ...j, score: j.score||5, reason: j.reason||'', _id:`j${i}_${Date.now()}`
      })).sort((a,b) => b.score - a.score);

      setFound(merged);
      setSelected(new Set(merged.filter(j=>j.score>=7).map(j=>j._id)));
      setMsg(T(`找到 ${merged.length} 个职位 — 已预选 ${merged.filter(j=>j.score>=7).length} 个高匹配（≥7）。`,`${merged.length} jobs found — ${merged.filter(j=>j.score>=7).length} high-fit (≥7) pre-selected.`));
      setStep('review');
    } catch(e) { setMsg(T(`错误：${e.message}`,`Error: ${e.message}`)); setStep('review'); }
  });}

  // Where "Discover new jobs" searches, for every region in REGIONS: the place named in the prompt and a short hint of
  // its cities. `skip` and `none` are the prompt's two "not elsewhere" lines; the default names the US and the UK, which
  // the United States, United Kingdom and Remote regions cannot use, so they have their own.
  const SEARCH_SKIP = 'skip any US, UK, or other country results';
  const SEARCH_NONE = 'Do NOT include US jobs, remote-US jobs, or jobs from any other country.';
  const REGION_SEARCH = {
    canada:      { label:'Canada',         hint:'PRIORITY: the city named in the profile first, then Toronto and Vancouver. Other Canadian cities only if very strong fit.' },
    usa:         { label:'United States',  hint:'Cities: New York, San Francisco, Seattle, Boston, Chicago, Austin',
                   skip:'skip any Canadian, UK, or other country results', none:'Do NOT include Canadian jobs, UK jobs, or jobs from any other country.' },
    uk:          { label:'United Kingdom', hint:'Cities: London, Manchester, Edinburgh, Cambridge, Bristol',
                   skip:'skip any US, Canadian, or other country results', none:'Do NOT include US jobs, remote-US jobs, or jobs from any other country.' },
    australia:   { label:'Australia',      hint:'Cities: Sydney, Melbourne, Brisbane, Perth' },
    singapore:   { label:'Singapore',      hint:'Cities: Singapore (Central, one-north, Jurong)' },
    hongkong:    { label:'Hong Kong',      hint:'Cities: Hong Kong, Central, Kowloon' },
    china:       { label:'Mainland China', hint:'Cities: Shanghai, Beijing, Shenzhen, Guangzhou, Nanjing' },
    germany:     { label:'Germany',        hint:'Cities: Berlin, Munich, Hamburg, Frankfurt' },
    netherlands: { label:'Netherlands',    hint:'Cities: Amsterdam, Rotterdam, The Hague, Utrecht, Eindhoven' },
    japan:       { label:'Japan',          hint:'Cities: Tokyo, Osaka, Yokohama, Fukuoka' },
    uae:         { label:'UAE',            hint:'Cities: Dubai, Abu Dhabi' },
    remote:      { label:'Remote',         hint:'Fully remote roles that hire from any country; the company can be based anywhere',
                   skip:'skip on-site and hybrid roles', none:'Do NOT include on-site or hybrid jobs, or remote jobs open only to residents of one country.' },
  };
  const regionSearch = REGION_SEARCH[region] || REGION_SEARCH.canada;

  async function manualSearch() {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    if (!profile || profile.startsWith('Edit this profile')) {
      setMsg(T('请先写好你的资料概述——Claude 要靠它决定搜哪些职位。','Write your profile summary first — Claude needs it to know which jobs to search for.'));
      return;
    }
    setStep('scanning'); setFound([]); setSelected(new Set());
    const { label: loc, hint, skip = SEARCH_SKIP, none = SEARCH_NONE } = regionSearch;
    setMsg(T(`正在搜索 ${loc} 的职位…`,`Searching for jobs in ${loc}…`));
    try {
      const trimmedProfile = profile.slice(0, 500);
      // The button says "last 24 h", so the prompt asks for exactly that window, with both ends written out
      const utc = d => d.toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
      const now = new Date(), since = new Date(now.getTime() - 24 * 3600 * 1000);
      const resultText = await callClaude([{ role:'user', content:
        `Find real job postings for this person, located in ${loc} and published in the last 24 hours (between ${utc(since)} and ${utc(now)}). The results fill a "new in ${loc}, last 24 h" list, so leave out any posting outside ${loc} (${skip}), any older posting, and any posting whose date you cannot find. ${none}

Person: ${trimmedProfile}
Where to look: ${hint}. You have 5 web searches. Company career pages (Workday, Greenhouse, Lever) carry the real job details and posting dates, so start from ${loc}-based companies that are hiring now for the role type in the profile, and go to their career pages.

For each job return: company, role (the exact title on the career page), location, description, url (the career page link), salary (or ""), score (1-10 fit with the person), reason.` }], true);

      const rawJobs = parseJobs(resultText);
      if (!rawJobs.length) {
        const len = (resultText||'').length;
        const tail = (resultText || '(empty)').slice(-500);
        setMsg(T(`无法从响应中解析 JSON（${len} 字符）。响应结尾："…${tail}"`,`Could not parse JSON from response (${len} chars). End of response: "…${tail}"`));
        setStep('review'); return;
      }

      const merged = rawJobs.map((j,i) => ({
        ...j, score:j.score||5, reason:j.reason||'', _id:`j${i}_${Date.now()}`
      })).sort((a,b) => b.score - a.score);

      setFound(merged);
      setSelected(new Set(merged.filter(j=>j.score>=7).map(j=>j._id)));
      setMsg(T(`在 ${loc} 找到 ${merged.length} 个职位 — 已预选 ${merged.filter(j=>j.score>=7).length} 个高匹配（≥7）。`,`${merged.length} jobs found in ${loc} — ${merged.filter(j=>j.score>=7).length} high-fit (≥7) pre-selected.`));
      setStep('review');
    } catch(e) { setMsg(T(`错误：${e.message}`,`Error: ${e.message}`)); setStep('review'); }
  });}

  // Fuzzy match for duplicate detection — handles "RBC" vs "Royal Bank of Canada", "Analyst" vs "Financial Analyst I"
  // Latin accents are folded (Nestlé = Nestle); NFC puts other scripts' marks and syllables back together.
  const norm = s => (s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N} ]/gu,'').replace(/\s+/g,' ').trim();
  const fuzzy = (a, b) => { const na=norm(a), nb=norm(b); if (!na||!nb) return false; return na===nb || (na.length>3 && nb.length>3 && (na.includes(nb) || nb.includes(na))); };

  async function addToTracker() {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    setAdding(true);
    const toAdd = found.filter(j => selected.has(j._id));
    const newJobs = [];
    let skipped = 0;
    for (const j of toAdd) {
      if ([...jobs, ...newJobs].some(e => fuzzy(e.company, j.company) && fuzzy(e.role, j.role))) { skipped++; continue; }
      newJobs.push({ id:newId(), dateAdded:new Date().toISOString(), company:j.company||'', role:j.role||'', location:j.location||'', salaryRange:j.salary||'', applicationDeadline:'', status:'interested', jdText:j.description||'', notes:[j.url?`Apply: ${j.url}`:'', j.salary?`Salary: ${j.salary}`:''].filter(Boolean).join('\n') });
    }
    if (!newJobs.length) { setMsg(T(`所选的 ${skipped} 个职位都已在你的追踪中（按公司+职位模糊匹配）。`,`All ${skipped} selected job${skipped!==1?'s':''} already in your tracker (fuzzy-matched by company + role).`)); setAdding(false); return; }
    const updated = [...jobs, ...newJobs];
    setJobs(updated);
    await saveJson(`${region}:jobs`, updated);
    setAdded(newJobs);
    setMsg(T(`已添加 ${newJobs.length} 个职位。${skipped ? ` 跳过 ${skipped} 个（已在追踪中）。` : ''}`,`${newJobs.length} job${newJobs.length!==1?'s':''} added.${skipped ? ` ${skipped} skipped (already in tracker).` : ''}`));
    setStep('done');
    setAdding(false);
  });}

  const hasKey = !!anthropicKey();
  const toggle = id => { const s = new Set(selected); s.has(id)?s.delete(id):s.add(id); setSelected(s); };
  const [editingId, setEditingId] = useState(null);
  const updateJob = (id, field, value) => setFound(f => f.map(j => j._id===id ? {...j, [field]:value} : j));
  // What "Discover new jobs" searches: the region's own place (REGION_SEARCH above)
  const loc = regionSearch.label;
  const regionLabel = rName(REGION_BY[region]);
  const msgKind = /^(Error|错误)/.test(msg) ? 'error' : (step === 'review' && !found.length && msg) ? 'warn' : '';
  const reset = () => { setStep('setup'); setFound([]); setAdded([]); setMsg(''); setSelected(new Set()); };
  const plural = (n, one, many) => n === 1 ? one : many;

  return (
    <>
      <PageHead eyebrow={regionLabel} title={T('提醒','Alerts')}
        sub={T('粘贴一封 LinkedIn 职位提醒邮件：Claude 到每家公司的招聘页找完整的职位描述，再按你的资料打分，挑好的一次加进追踪。',
          'Paste a LinkedIn job-alert email; Claude looks up each posting on the company’s careers page and scores it against your profile, and you add the good ones to the tracker in one go.')} />
      <div className="stack">
        {!hasKey && (
          <div className="status-bar warn al-key" id="al-need">
            <p>{T('添加 API 密钥后可扫描邮件','Add an API key to scan emails')}</p><details><summary>{T('费用与密钥','Cost and key storage')}</summary><p>{T('每次约 $0.01–0.05，密钥只存在这个浏览器。','About $0.01–0.05 per scan. The key stays in this browser.')}</p></details>
            {onOpenKey && <Btn className="btn-sm" onClick={e => onOpenKey(e.currentTarget)}>{T('去「设置」里添加','Add a key in Settings')}</Btn>}
          </div>
        )}

        {step === 'setup' && (
          <>
            <section className="card" aria-labelledby="al-h1">
              <div className="card-head"><h2 id="al-h1">{T('扫描一封提醒邮件','Scan an alert email')}</h2></div>
              {profileErr ? <ErrorCard title={T('没能从 GitHub 读到你的提醒资料','Couldn’t read your alert profile from GitHub')} error={profileErr} onRetry={() => setProfileTry(n => n + 1)} openSettings={openSettings} /> : <>
              <Fld id="al-profile" label={T('你的资料（用来匹配和打分）','Your profile, for matching')} hint={T('离开这个框时保存到你的仓库。','Saved to your repo when you leave the field.')}>
                <textarea id="al-profile" rows={3} value={profile} onChange={e=>setProfile(e.target.value)} onBlur={e=>{ if (profileOk) saveText('watchdogProfile', e.target.value); }}
                  aria-describedby="al-profile-hint" placeholder={T('用 2–3 句话介绍你自己，用来匹配职位…','Describe yourself in 2–3 sentences for job matching…')} />
              </Fld>
              <p className="al-reset"><button type="button" className="btn-link" onClick={()=>saveProfile(DEFAULT_PROFILE)}>{T('恢复默认','Reset to default')}</button></p>
              </>}
              <Fld id="al-email" label={T('LinkedIn 职位提醒邮件','LinkedIn job-alert email')}>
                <textarea id="al-email" rows={8} value={pastedText} onChange={e=>setPastedText(e.target.value)}
                  placeholder={T("打开一封 LinkedIn 职位提醒邮件 → Ctrl+A → Ctrl+C → 粘贴到这里。\n邮件里有职位名称和公司名——Claude 找完整职位只需要这些。","Open a LinkedIn job alert email → Ctrl+A → Ctrl+C → paste here.\nThe email has job titles and company names — that's all Claude needs to search for the full listings.")} />
              </Fld>
              <div className="form-acts">
                <Btn variant="primary" onClick={scan} disabled={!profile.trim()||!pastedText.trim()||!hasKey} aria-describedby={!hasKey ? 'al-need' : undefined}>{T('搜索并打分','Search & score jobs')}</Btn>
              </div>
            </section>
            <p className="or" aria-hidden="true"><span>{T('或','or')}</span></p>
            <section className="card al-discover" aria-labelledby="al-h2">
              <div className="card-head"><h2 id="al-h2">{T('发现新职位','Discover new jobs')}</h2></div>
              <p className="hint">{T(`Claude 在网上找「${loc}」里符合你资料的新职位，不需要邮件。`, `Claude searches the web for fresh postings in ${loc} that match your profile. No email needed.`)}</p>
              <div className="btn-row"><Btn onClick={manualSearch} disabled={!profile.trim()||!hasKey} aria-describedby={!hasKey ? 'al-need' : undefined}>{T('搜索新职位（近 24 小时）','Search new jobs (last 24 h)')}</Btn></div>
            </section>
          </>
        )}

        {step === 'scanning' && (
          <section className="card" aria-busy="true" aria-labelledby="al-h3">
            <h2 id="al-h3" className="sr-only">{T('正在搜索','Searching')}</h2>
            <p className="status-bar" role="status"><span className="pulse" aria-hidden="true"></span>{msg}</p>
            <p className="hint">{T('可能要 20–40 秒：每个职位都要做一次网络搜索。','This can take 20–40 seconds: one web search per job.')}</p>
          </section>
        )}

        {step === 'review' && (
          <section className="card" aria-labelledby="al-h4">
            <h2 id="al-h4" className="sr-only">{T('搜索结果','Results')}</h2>
            {msg && <p className={`status-bar ${msgKind}`} role={msgKind === 'error' ? 'alert' : 'status'}>{msg}</p>}
            {found.length > 0 ? (
              <>
                <div className="al-head">
                  <span className="num">{T(`已选 ${selected.size} / ${found.length}`, `${selected.size} of ${found.length} selected`)}</span>
                  <span className="btn-row">
                    <button type="button" className="btn-link" onClick={()=>setSelected(new Set(found.map(j=>j._id)))}>{T('全选','Select all')}</button>
                    <button type="button" className="btn-link" onClick={()=>setSelected(new Set())}>{T('取消全选','Deselect all')}</button>
                    <button type="button" className="btn-link" onClick={()=>setStep('setup')}><svg className="back-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>{T('返回','Back')}</button>
                  </span>
                </div>
                <ul className="al-list">
                  {found.map(j => {
                    const isSel = selected.has(j._id), isEdit = editingId === j._id;
                    const isDup = jobs.some(e => fuzzy(e.company, j.company) && fuzzy(e.role, j.role));
                    const editName = T('添加前编辑','Edit before adding');
                    const f = (k, label, wide) => (
                      <Fld id={`al-${j._id}-${k}`} label={label} wide={wide}>
                        {k === 'description'
                          ? <textarea id={`al-${j._id}-${k}`} rows={6} value={j[k]||''} onChange={e=>updateJob(j._id,k,e.target.value)} />
                          : <input id={`al-${j._id}-${k}`} type="text" value={j[k]||''} onChange={e=>updateJob(j._id,k,e.target.value)} className={k === 'url' ? 'mono' : undefined} />}
                      </Fld>
                    );
                    return (
                      <li key={j._id} className={`al-row${isSel ? ' sel' : ''}${isEdit ? ' editing' : ''}`}
                        onClick={e => { if (!isEdit && !e.target.closest('a,button,input,textarea,select,label')) toggle(j._id); }}>
                        <div className="al-top">
                          <label className="al-pick"><input type="checkbox" checked={isSel} disabled={isEdit} onChange={()=>toggle(j._id)} /><span><b>{j.role}</b> · {j.company}</span></label>
                          <button type="button" className="btn btn-ghost btn-icon" aria-label={editName} data-tip={editName} aria-pressed={isEdit} onClick={()=>setEditingId(isEdit ? null : j._id)}><Icon name="edit" /></button>
                        </div>
                        <div className="al-tags">
                          <span className="chip">{j.score}/10</span>
                          {j.score >= 7 && <span className="tag tag-success">{T('高匹配','high fit')}</span>}
                          {isDup && <span className="tag tag-warning">{T('已在追踪里','Already in tracker')}</span>}
                        </div>
                        {!isEdit ? (
                          <div className="al-body">
                            {j.location && <p className="hint">{j.location}</p>}
                            {j.salary && <p className="hint">{T('薪资：','Salary: ')}{j.salary}</p>}
                            {j.reason && <p className="al-reason">{j.reason}</p>}
                            {j.description && <p className="caption">{j.description.slice(0,300)}{j.description.length>300?'…':''}</p>}
                            {j.url && <a className="al-link" href={j.url} target="_blank" rel="noreferrer">{T('查看职位','View posting')}<Icon name="open" size={14} /></a>}
                          </div>
                        ) : (
                          <div className="form-grid two al-edit">
                            {f('company', T('公司','Company'))}{f('role', T('职位','Role'))}{f('location', T('地点','Location'))}{f('salary', T('薪资','Salary'))}
                            {f('url', T('申请链接','Apply URL'), true)}{f('description', T('职位描述','Job description'), true)}
                            <div className="form-acts fld wide"><Btn onClick={()=>setEditingId(null)}>{T('简历已保存','Resume saved')}</Btn></div>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="form-acts">
                  <Btn variant="primary" onClick={addToTracker} disabled={!selected.size||adding}>
                    {adding ? T('添加中…','Adding…') : T(`把 ${selected.size} 个职位加进追踪`, `Add ${selected.size} ${plural(selected.size, 'job', 'jobs')} to tracker`)}
                  </Btn>
                </div>
              </>
            ) : <div className="btn-row"><Btn onClick={()=>setStep('setup')}><svg className="back-chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>{T('返回','Back')}</Btn></div>}
          </section>
        )}

        {step === 'done' && (
          <section className="card" aria-labelledby="al-h5">
            <h2 id="al-h5" className="sr-only">{T('已添加','Added')}</h2>
            <p className="status-bar done" role="status">{msg}</p>
            <ul className="rows">
              {added.map(j => (
                <li key={j.id}><span><b>{j.role}</b> · {j.company}{j.location ? ` · ${j.location}` : ''}{j.notes && j.notes.split('\n').map((n,i)=><span key={i} className="hint al-note">{n}</span>)}</span></li>
              ))}
            </ul>
            <div className="form-acts"><Btn onClick={reset}>{T('再扫一次','Scan more jobs')}</Btn></div>
          </section>
        )}
      </div>
    </>
  );
}


// ════════════════════════════════════════════════════════════════
// INSIGHTS TAB
// ════════════════════════════════════════════════════════════════

// Where applications stand, counted once each at their current status. Applications = everything past Interested.
// 2026-09-23: Working now counts as an interview that ended in a job — before, Working was in the total but flowed
// nowhere (5 applications flowed out as 1 + 1 + 2 = 4), and the response and offer rates left it out.
function pipelineCounts(jobs) {
  const c = {}; jobs.forEach(j => { c[j.status] = (c[j.status] || 0) + 1; });
  const known = new Set(STATUSES.map(s => s.id));
  const other = jobs.filter(j => !known.has(j.status)).length;   // a stored status this version does not know
  const interested = c.interested || 0;
  const apps = jobs.length - interested;
  const noAnswer = c.applied || 0, rejected = c.rejected || 0;
  const offers = c.offered || 0, working = c.working || 0, inProgress = c.interviewing || 0, noOffer = c.interview_rejected || 0;
  const interviews = offers + working + inProgress + noOffer;
  return { interested, apps, noAnswer, rejected, interviews, other, offers, working, inProgress, noOffer };
}

// English labels follow the count: "1 offer", "2 offers" (Chinese has no plural)
const plur = (n, zh, one, many) => T(zh, n === 1 ? one : many);

function PipelineChart({ p, titleId, eqId }) {
  const wrapRef = useRef(null);
  const [W, setW] = useState(0);
  useEffect(() => {
    const el = wrapRef.current; if (!el) return;
    setW(Math.floor(el.clientWidth));
    // the drawing is laid out at the container's own width, one unit per pixel, so text never scales down with it
    const ro = new ResizeObserver(entries => setW(Math.floor(entries[0].contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const w = W || 600;
  // every length in the drawing is a multiple of k, the page's scale (root font size / 16), so the chart grows with
  // the rest of the page on wide screens and its words stay the size of the words around it
  const k = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
  // three widths: wide (the source's label left of it), middle, and narrow — a phone, where three columns of labels do
  // not fit side by side, so the source's label moves to a line above the drawing and the left margin goes
  const wide = w >= 640 * k, narrow = w < 480 * k;
  const H = (wide ? 260 : narrow ? 250 : 220) * k, nw = 12 * k, gap = 6 * k, minH = 6 * k;
  const top0 = narrow ? 28 * k : 0;
  const L = (wide ? 104 : narrow ? 8 : 88) * k, R = (wide ? 128 : 112) * k;
  const x0 = L, x2 = w - R - nw, x1 = Math.round((x0 + x2) / 2);
  const plotH = H - top0;
  const unit = p.apps ? Math.min(40 * k, (plotH - 16 * k) / p.apps) : 0;
  const hOf = n => n > 0 ? Math.max(n * unit, minH) : 0;
  const stack = (nodes, center) => {
    const list = nodes.filter(n => n.n > 0).map(n => ({ ...n, h: hOf(n.n) }));
    const total = list.reduce((a, n) => a + n.h, 0) + gap * Math.max(0, list.length - 1);
    let y = Math.max(top0, Math.min(H - total, center - total / 2));
    list.forEach(n => { n.y = y; y += n.h + gap; });
    return list;
  };
  const srcH = hOf(p.apps), srcY = top0 + (plotH - srcH) / 2;
  const col1 = stack([
    { id:'noanswer',   n:p.noAnswer,   kind:'unk', label:T('未回复','No answer') },
    { id:'rejected',   n:p.rejected,   kind:'end', label:T('被拒','Rejected') },
    { id:'interviews', n:p.interviews, kind:'fwd', label:plur(p.interviews, '面试', 'Interview', 'Interviews') },
    { id:'other',      n:p.other,      kind:'unk', label:T('其他状态','Other status') },
  ], top0 + plotH / 2);
  const iv = col1.find(n => n.id === 'interviews');
  const col2 = iv ? stack([
    { id:'offers',     n:p.offers,     kind:'fwd', label:plur(p.offers, 'Offer', 'Offer', 'Offers') },
    { id:'working',    n:p.working,    kind:'fwd', label:T('在职','Working') },
    { id:'inprogress', n:p.inProgress, kind:'unk', label:T('进行中','In progress') },
    { id:'nooffer',    n:p.noOffer,    kind:'end', label:T('无 Offer','No offer') },
  ], iv.y + iv.h / 2) : [];
  const band = (xa, ya, ha, xb, yb, hb) => {
    const mx = (xa + xb) / 2;
    return `M${xa},${ya} C${mx},${ya} ${mx},${yb} ${xb},${yb} L${xb},${yb + hb} C${mx},${yb + hb} ${mx},${ya + ha} ${xa},${ya + ha}Z`;
  };
  // a link leaves its source as a slice of exactly n units, so the slices of one node add up to the node
  const links = (src, sy, targets, xa, xb) => { let y = sy; return targets.map(t => { const hs = t.n * (src ? unit : 0); const d = band(xa, y, hs, xb, t.y, t.h); y += hs; return { d, kind: t.kind === 'fwd' ? 'link-fwd' : 'link-end', id: t.id, node: t }; }); };
  const l1 = links(true, srcY, col1, x0 + nw, x1);
  const l2 = iv ? links(true, iv.y, col2, x1 + nw, x2) : [];
  // the source's label: the count over the word, right-aligned beside its bar
  const label = (x, y, n, word, anchor) => (
    <>
      <text className="n" x={x} y={y} textAnchor={anchor}>{n}</text>
      <text className="w" x={x} y={y + 16 * k} textAnchor={anchor}>{word}</text>
    </>
  );
  // a node's label: the count and the word on one line beside the node, so a column of labels needs a third less height
  const nodeLabel = (x, y, n, word) => <text x={x} y={y}><tspan className="n">{n}</tspan><tspan className="w" dx={6 * k}>{word}</tspan></text>;
  const pct = n => p.apps ? Math.round(n / p.apps * 100) : 0;
  const tipOf = n => T(`${n.label}：${n.n} 条，占全部申请的 ${pct(n.n)}%`, `${n.label}: ${n.n} of ${p.apps} applications (${pct(n.n)}%)`);
  const nodeRect = (x, n) => (
    <>
      <rect x={x} y={n.y} width={nw} height={n.h} rx="2" className={`${n.kind} node-${n.id}`}><title>{tipOf(n)}</title></rect>
      {n.kind === 'unk' && <rect x={x + .5} y={n.y + .5} width={nw - 1} height={Math.max(0, n.h - 1)} rx="2" className="unk-edge" />}
    </>
  );
  // Labels in one column never run into each other. A one-line label is about 16 units tall, so consecutive labels
  // keep 24 units between their baselines (40 for the two-line labels of the middle column on a phone, where one line
  // would run into the next column): each label starts at the middle of its node, is moved down past the one above,
  // then, if the last one would leave the drawing, they are moved back up. With a handful of applications nothing
  // moves; with dozens, thin nodes sit close together and their labels used to overlap.
  const spread = (col, twoLine) => {
    const step = (twoLine ? 40 : 24) * k, low = H - (twoLine ? 22 : 6) * k;
    const ys = col.map(n => Math.max(top0 + 14 * k, Math.min(low, n.y + n.h / 2 + (twoLine ? -3 : 5) * k)));
    for (let i = 1; i < ys.length; i++) ys[i] = Math.max(ys[i], ys[i - 1] + step);
    for (let i = ys.length - 1; i >= 0; i--) ys[i] = Math.min(ys[i], i === ys.length - 1 ? low : ys[i + 1] - step);
    return ys;
  };
  const ly1 = spread(col1, narrow), ly2 = spread(col2, false);
  return (
    <div className="sankey" ref={wrapRef}>
      {W > 0 && (
        <svg viewBox={`0 0 ${w} ${H}`} width={w} height={H} role="img" aria-labelledby={`${titleId} ${eqId}`}>
          <defs>
            <pattern id="docket-hatch" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(135)">
              <rect width="7" height="7" fill="var(--paper)" />
              <rect width="3" height="7" className="hatch-bar" />
            </pattern>
          </defs>
          {l1.map(l => <path key={'a' + l.id} d={l.d} className={`${l.kind} link-${l.id}`}><title>{tipOf(l.node)}</title></path>)}
          {l2.map(l => <path key={'b' + l.id} d={l.d} className={`${l.kind} link-${l.id}`}><title>{tipOf(l.node)}</title></path>)}
          <rect x={x0} y={srcY} width={nw} height={srcH} rx="2" className="src"><title>{T(`申请：${p.apps} 条`, `Applications: ${p.apps}`)}</title></rect>
          {narrow
            ? <text x={x0} y={18 * k}><tspan className="n">{p.apps}</tspan><tspan className="w" dx={6 * k}>{T('申请', p.apps === 1 ? 'application' : 'applications')}</tspan></text>
            : label(x0 - 8 * k, srcY + srcH / 2 - 2 * k, p.apps, T('申请', p.apps === 1 ? 'Application' : 'Applications'), 'end')}
          {col1.map((n, i) => <React.Fragment key={n.id}>{nodeRect(x1, n)}{narrow ? label(x1 + nw + 8 * k, ly1[i], n.n, n.label, 'start') : nodeLabel(x1 + nw + 8 * k, ly1[i], n.n, n.label)}</React.Fragment>)}
          {col2.map((n, i) => <React.Fragment key={n.id}>{nodeRect(x2, n)}{nodeLabel(x2 + nw + 8 * k, ly2[i], n.n, n.label)}</React.Fragment>)}
        </svg>
      )}
    </div>
  );
}

function InsightsTab({ jobs, regionName, onWorking, onAdd, desk }) {
  const [view, setView] = useState('chart');
  const monthRows=Ledger.entries(jobs,desk.kits,desk.progress,regionNow);
  const monthSent=monthRows.filter(r=>Ledger.inPeriod(r.sentAt,'month')).length;
  const monthReplies=monthRows.filter(r=>Ledger.isReply(r)&&Ledger.inPeriod(r.record?.outcomeDate||r.job?.outcomeDate||r.job?.statusChangedAt,'month')).length;
  const monthPrepared=desk.kits.filter(k=>{return Ledger.inPeriod(k.preparedAt||k.handoff?.updatedAt,'month');}).length;
  const stats = useMemo(() => {
    const total  = jobs.length;
    const applied = jobs.filter(j => j.status !== 'interested').length;
    // Working counts as a response and as an offer: a job you work in answered you and hired you (see pipelineCounts)
    const responded = jobs.filter(j => ['interviewing','offered','working','interview_rejected'].includes(j.status)).length;
    const offered   = jobs.filter(j => ['offered','working'].includes(j.status)).length;
    const responseRate = applied ? Math.round(responded/applied*100) : 0;
    const offerRate    = applied ? Math.round(offered/applied*100) : 0;
    const now  = Date.now();
    const last7  = jobs.filter(j=>now-new Date(j.dateAdded).getTime()<7*86400000).length;
    const last30 = jobs.filter(j=>now-new Date(j.dateAdded).getTime()<30*86400000).length;
    const coMap = {}; jobs.forEach(j=>{if(j.company) coMap[j.company]=(coMap[j.company]||0)+1;});
    const topCos = Object.entries(coMap).sort((a,b)=>b[1]-a[1]).slice(0,5);
    const upcoming = jobs.filter(j=>j.status==='interested' && (ApplyKits.days(j.applicationDeadline,localISO(new Date())) ?? (new Date(j.applicationDeadline)>new Date() ? 0 : -1)) >= 0)
      .sort((a,b)=>new Date(a.applicationDeadline)-new Date(b.applicationDeadline)).slice(0,5);
    return { responseRate, offerRate, last7, last30, topCos, total, applied, upcoming };
  }, [jobs]);

  // ── the signature panel: the CEC hours ledger. Every working job's counted hours add up to the total counted ──
  const c = cecHours(jobs);
  const workingJobs = jobs.filter(j => j.status === 'working');
  const bad = workingJobs.filter(j => j.noc && !teerOk(j.noc));
  const noType = workingJobs.filter(j => !(j.empType||'').trim());
  const shown = c.per.slice(0, 3);
  const rest = c.per.slice(3);
  const segs = shown.map(x => ({ ...x, label: [x.role || T('（无职位名）','(no title)'), x.company || T('（无公司）','(no company)')].join(' · ') + (x.noc ? ` · NOC ${x.noc} (TEER ${teerOf(x.noc)})` : '') }));
  if (rest.length) segs.push({ id:'rest', company:T('其他岗位','Other jobs'), label:T(`其他 ${rest.length} 个岗位`, `${rest.length} other jobs`), hours: rest.reduce((a, x) => a + x.hours, 0) });
  const segColours = ['var(--point)', 'var(--on-band-2)', 'var(--on-band-3)', 'var(--on-band-3)'];
  const counted = Math.round(c.total);
  const perSum = segs.reduce((a, x) => a + Math.round(x.hours), 0);
  const off = perSum - counted;   // the equation's check is computed, not typed: rounding may leave at most 1 h
  const plural = (n, one, many) => n === 1 ? one : many;
  const lede = c.weeklyRate > 0
    ? (c.remain <= 0
        ? T('1,560 小时已经数满。每周所有岗位合计超过 30 小时的部分不计入。','All 1,560 hours are counted. Hours above 30 a week, across all jobs combined, do not count.')
        : T(`按每周 ${fmtNum(c.weeklyRate)} 小时，${fmtDate(c.eta)} 数满 1,560 小时。每周所有岗位合计超过 30 小时的部分不计入。`,
            `At ${fmtNum(c.weeklyRate)} hours a week you reach 1,560 on ${fmtDate(c.eta)}. Hours above 30 a week, across all jobs combined, do not count.`))
    : T('把在职岗位的状态设为「在职·计工时」，填上入职日期和每周工时，这里才开始计数。','Set a job to Working (CEC hours) with a start date and weekly hours to start counting.');

  const p = pipelineCounts(jobs);
  const eq1 = p.noAnswer + p.rejected + p.interviews + p.other;
  const eq2 = p.offers + p.working + p.inProgress + p.noOffer;
  const mark = (a, b) => a === b ? <span className="ok">✓</span> : <span className="bad">{T(`✗ 差 ${Math.abs(a - b)}`, `✗ off by ${Math.abs(a - b)}`)}</span>;
  const share = n => p.apps ? Math.round(n / p.apps * 100) + '%' : '—';

  return (
    <div className="insights-view">
      <PageHead title={T('数据','Insights')}/><section className="month-line" aria-labelledby="month-h"><h2 id="month-h">{T('本月','This month')}</h2><ul className="month-figures">
        <li data-entry="tile"><b>{monthSent}</b><span>{T('份已投','sent')}</span></li>
        <li data-entry="tile"><b>{monthPrepared}</b><span>{T('份材料备好',monthPrepared===1?'kit prepared':'kits prepared')}</span></li>
        <li data-entry="tile"><b>{monthReplies}</b><span>{T('份有回复',monthReplies===1?'reply':'replies')}</span></li>
      </ul></section>{cecShown() && !workingJobs.length&&<p className="cec-empty">{T('CEC 工时：尚无在职记录','CEC hours: no working jobs recorded yet')} · <a href="#hours-how">{T('工时如何计算','How hours are counted')}</a><span id="hours-how">{T('每周所有工作合计最多计 30 小时。','At most 30 hours count per week across all jobs.')}</span></p>}{cecShown()&&!!workingJobs.length&&<>
      <section className="plate" aria-labelledby="ins-h">
        <svg className="ledger-mark" hidden width="64" height="64" viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12.2" fill="none" stroke="currentColor" strokeWidth="1.2"/><circle cx="14" cy="14" r="10" fill="none" stroke="currentColor" strokeWidth=".6"/><path d="M14 7.5v6.5l4 2.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg><div className="plate-in">
          <div>
            <h2 id="ins-h" className="display" tabIndex={-1}>{T(`CEC 工时 ${fmtNum(c.total)} / ${fmtNum(CEC_TARGET)}`, `${fmtNum(c.total)} of ${fmtNum(CEC_TARGET)} CEC hours`)}</h2>
            <p className="cec-eta">{c.eta?T(`预计 ${fmtDate(c.eta)} 数满`,`Target reached ${fmtDate(c.eta)}`):T('填写入职日期和工时后开始计数','Add dates and weekly hours to count')}</p>
          </div>
              <div className="sum-bar" aria-hidden="true">
                {segs.map((x, i) => <span key={x.id} style={{ width: Math.min(100, x.hours / CEC_TARGET * 100) + '%', background: segColours[i] }}></span>)}
              </div>
<details className="cec-details"><summary>{T('查看详情','Details')}</summary>          <div className="plate-head">
            <p className="eyebrow">{T('数据','Insights')} · {regionName}</p>
            <button type="button" className="btn" onClick={onWorking}>
              {workingJobs.length ? T(`在职岗位（${workingJobs.length}）`, `Working jobs (${workingJobs.length})`) : T('把一个岗位标为在职','Mark a job as Working')}
            </button>
          </div>
          {segs.length > 0 && (
            <>
              <details className="hours-breakdown"><summary>{T('各岗位工时','Hours by job')}</summary><ul className="sum-legend">
                {segs.map((x, i) => <li key={x.id}><i style={{ background: segColours[i] }}></i><span>{x.label}</span> <b>{fmtNum(x.hours)} h</b></li>)}
                <li><i className="track"></i><span>{T('还差','still to count')}</span> <b>{fmtNum(c.remain)} h</b></li>
              </ul>
              <p className="sum-eq">
                {segs.map(x => `${x.company || x.label} ${fmtNum(x.hours)} h`).join(' + ')} = {fmtNum(counted)} h {T('已计入','counted')}{' '}
                {Math.abs(off) <= 1 ? <span className="ok">✓</span> : <span className="bad">{T(`✗ 差 ${Math.abs(off)} h`, `✗ off by ${Math.abs(off)} h`)}</span>}
                {' · '}{fmtNum(c.capped)} h {T('超出每周上限、不计入','above the weekly cap not counted')}
              </p></details>
            </>
          )}
          {(bad.length > 0 || noType.length > 0) && (
            <ul className="plate-notes">
              {bad.length > 0 && <li>{T(`${bad.length} 个在职岗位的 NOC 不在 TEER 1–3，它的工时不计入`, `${bad.length} working ${plural(bad.length,'job has','jobs have')} a NOC outside TEER 1–3 — ${plural(bad.length,'its','their')} hours are not counted`)}</li>}
              {noType.length > 0 && <li>{T(`${noType.length} 个在职岗位没填雇佣类型——承包人的工时不计入`, `${noType.length} working ${plural(noType.length,'job has','jobs have')} no employment type — contractor hours don’t count`)}</li>}
            </ul>
          )}
      <details className="hours-help"><summary>{T('怎么算','How hours are counted')}</summary><p>{lede}</p><p>{T('计入的是状态为「在职·计工时」、填了入职日期和每周工时的岗位，从入职日算到离职日（没有离职日就算到今天）；NOC 不在 TEER 1–3 的岗位不计入。',
        'Counts jobs marked Working that have a start date and weekly hours, from the start date to the end date (or today); a job whose NOC is outside TEER 1–3 is left out.')}</p></details></details>
        </div>
      </section>

      </>}

      {!jobs.length ? (
        <div className="empty">
          <h2>{inCanada() ? T('还没有投递','No applications yet') : T(`${regionName}还没有投递`, `No applications in ${regionName} yet`)}</h2>
          <p>{T('加几条职位之后，这里会画出它们走到了哪一步。','Once you add some jobs, this page draws where each of them stands.')}</p>
          <Btn variant={inCanada() ? 'secondary' : 'primary'} onClick={onAdd}>{T('添加职位','Add job')}</Btn>
        </div>
      ) : (
        <>
<details className="insights-extra" open><summary>{T('申请统计','Application statistics')}<Icon name="down" size={14}/></summary><div className="stats">
            <div className="stat" data-entry="tile"><span className="big">{stats.total}</span><span className="lbl">{T('追踪中','tracked')}</span><small className="amt">{T(`${p.interested} 条待投`, `${p.interested} to apply`)}</small></div>
            <div className="stat" data-entry="tile"><span className="big">{stats.last7}</span><span className="lbl">{T('本周新增','added this week')}</span><small className="amt">{T(`30 天内 ${stats.last30}`, `${stats.last30} in 30 days`)}</small></div>
            <div className="stat" data-entry="tile"><span className="big">{stats.responseRate}%</span><span className="lbl">{T('回应率','response rate')}</span><small className="amt">{T(`基于 ${stats.applied} 条已投`, `of ${stats.applied} applied`)}</small></div>
            <div className="stat" data-entry="tile"><span className="big">{stats.offerRate}%</span><span className="lbl">{T('Offer 率','offer rate')}</span><small>{T(`基于 ${stats.applied} 条已投`,`of ${stats.applied} sent`)}</small></div>
          </div>
          <div className="insights-grid">
          <section className="chart" aria-labelledby="pipe-h">
            <div className="ch-head">
              <h2 id="pipe-h">{T('申请进展','Applications')}</h2>
              <div className="seg" role="group" aria-label={T('显示方式','Show as')}>
                <button type="button" aria-pressed={view === 'chart'} onClick={() => setView('chart')}>{T('图','Chart')}</button>
                <button type="button" aria-pressed={view === 'table'} onClick={() => setView('table')}>{T('表','Table')}</button>
              </div>
              <p>{T('每条投递只按它现在的状态算一次。','Each application counted once, at its current status.')}</p>
            </div>
            {p.interested > 0 && <p className="chart-note">{T(`另有 ${p.interested} 条感兴趣、还没投`, `+${p.interested} interested, not applied yet`)}</p>}
            {view === 'chart' ? (
              p.apps > 0 ? <PipelineChart p={p} titleId="pipe-h" eqId="pipe-eq" /> : <p className="hint">{T('还没有投出去的申请。','No applications sent yet.')}</p>
            ) : (
              <div className="tablewrap">
                <table className="data">
                  <thead><tr><th scope="col">{T('阶段','Stage')}</th><th scope="col" className="num">{T('申请数','Applications')}</th><th scope="col" className="num">{T('占比','Share')}</th></tr></thead>
                  <tbody>
                    <tr><td>{T('申请','Applications')}</td><td className="num">{p.apps}</td><td className="num">{share(p.apps)}</td></tr>
                    <tr><td className="sub">{T('未回复','No answer')}</td><td className="num">{p.noAnswer}</td><td className="num">{share(p.noAnswer)}</td></tr>
                    <tr><td className="sub">{T('被拒','Rejected')}</td><td className="num">{p.rejected}</td><td className="num">{share(p.rejected)}</td></tr>
                    <tr><td className="sub">{T('面试','Interviews')}</td><td className="num">{p.interviews}</td><td className="num">{share(p.interviews)}</td></tr>
                    <tr><td className="sub sub2">{T('Offer','Offers')}</td><td className="num">{p.offers}</td><td className="num">{share(p.offers)}</td></tr>
                    <tr><td className="sub sub2">{T('在职','Working')}</td><td className="num">{p.working}</td><td className="num">{share(p.working)}</td></tr>
                    <tr><td className="sub sub2">{T('进行中','In progress')}</td><td className="num">{p.inProgress}</td><td className="num">{share(p.inProgress)}</td></tr>
                    <tr><td className="sub sub2">{T('无 Offer','No offer')}</td><td className="num">{p.noOffer}</td><td className="num">{share(p.noOffer)}</td></tr>
                    {p.other > 0 && <tr><td className="sub">{T('其他状态','Other status')}</td><td className="num">{p.other}</td><td className="num">{share(p.other)}</td></tr>}
                    <tr><td>{T('感兴趣（还没投）','Interested (not applied)')}</td><td className="num">{p.interested}</td><td className="num">—</td></tr>
                  </tbody>
                </table>
              </div>
            )}
            <p className="chart-eq" id="pipe-eq">
              {T(`${p.apps} 条申请 = ${p.noAnswer} 未回复 + ${p.rejected} 被拒 + ${p.interviews} 面试`, `${p.apps} ${p.apps === 1 ? 'application' : 'applications'} = ${p.noAnswer} no answer + ${p.rejected} rejected + ${p.interviews} ${p.interviews === 1 ? 'interview' : 'interviews'}`)}
              {p.other > 0 ? T(` + ${p.other} 其他状态`, ` + ${p.other} other status`) : ''} {mark(eq1, p.apps)}
              {' · '}
              {T(`${p.interviews} 面试 = ${p.offers} Offer + ${p.working} 在职 + ${p.inProgress} 进行中 + ${p.noOffer} 无 Offer`, `${p.interviews} ${p.interviews === 1 ? 'interview' : 'interviews'} = ${p.offers} ${p.offers === 1 ? 'offer' : 'offers'} + ${p.working} working + ${p.inProgress} in progress + ${p.noOffer} no offer`)} {mark(eq2, p.interviews)}
            </p>
          </section>

          <div className="insights-side">
            {stats.upcoming.length > 0 && (
              <section className="card" aria-labelledby="ins-due">
                <div className="card-head"><h2 id="ins-due">{T('即将截止','Upcoming deadlines')}</h2></div>
                <ul className="rows">
                  {stats.upcoming.map(j => <li key={j.id} data-entry="row"><span className="deadline-date">{ledgerDate(j.applicationDeadline)}</span><span className="deadline-job">{j.role} <small>· {j.company}</small></span></li>)}
                </ul>
              </section>
            )}
            {stats.topCos.length > 0 && (
              <section className="card" aria-labelledby="ins-cos">
                <div className="card-head"><h2 id="ins-cos">{T('投递最多的公司','Top companies')}</h2></div>
                <ul className="company-chips">
                  {stats.topCos.map(([co, n]) => <li key={co} data-entry="chip"><span>{co}</span><b>×{n}</b></li>)}
                </ul>
              </section>
            )}
          </div>
          </div></details>
        </>
      )}
    </div>
  );
}


// ════════════════════════════════════════════════════════════════
// DIAGNOSIS TAB — career diagnosis (a personal take on the six-step funnel, 2026-08-18)
// Order: stage → strengths → target profile → reality check → resume narrative → decisions
// ════════════════════════════════════════════════════════════════

const DIAG_DEFAULT = () => ({
  stage: '', stageNote: '',
  strengths: [],
  target: { industry: '', role: '', constraints: '', note: '' },
  alignment: [],
  resume: { checks: {}, note: '' },
  decisions: [],
  updatedAt: null,
});

const RESUME_CHECKS = [
  { id: 'r1', zh: '讲的是行为模式与轨迹，不是关键词堆砌', en: 'Tells behavioral patterns & trajectory, not keyword stuffing' },
  { id: 'r2', zh: '每段经历都回答「我怎么做的、带来什么变化」', en: 'Each entry answers "what I did and what changed"' },
  { id: 'r3', zh: '与下面第③步的目标画像对齐', en: 'Aligned with the target profile in step 3' },
  { id: 'r4', zh: '读起来像自己说话，只是更清晰', en: 'Sounds like you, only sharper' },
  { id: 'r5', zh: '整页有一条叙事线，不是条目拼盘', en: 'The page reads as one narrative, not a list of fragments' },
];

// A step card: "Step 2 of 6" (the circled numbers were rice-grain small in the old screenshots), the step's name, the hint
function DiagSection({ num, title, hint, children }) {
  return (
    <section className="card diag" aria-labelledby={`diag-${num}`}>
      <p className="eyebrow">{T(`第 ${num} 步，共 6 步`, `Step ${num} of 6`)}</p>
      <h2 id={`diag-${num}`}>{title}</h2>
      {hint && <p className="hint">{hint}</p>}
      {children}
    </section>
  );
}

// An editable list: each row (optional checkbox) text and a remove button that is always visible (it used to appear
// only on mouse hover, so keyboard and phone users could not see it); the last row adds (Enter adds too)
function DiagList({ items, onAdd, onRemove, onToggle, placeholder, checkable, label }) {
  const [draft, setDraft] = useState('');
  const add = () => { const t = draft.trim(); if (!t) return; onAdd(t); setDraft(''); };
  const rmName = T('移除','Remove');
  return (
    <ul className="edit-list">
      {(items || []).map(it => (
        <li key={it.id} className={it.done ? 'done' : undefined}>
          {checkable ? (
            <label className="el-text"><input type="checkbox" checked={!!it.done} onChange={() => onToggle(it.id)} /><span>{it.text}</span></label>
          ) : <span className="el-text">{it.text}</span>}
          <button type="button" className="btn btn-ghost btn-icon btn-quiet" aria-label={`${rmName}: ${it.text}`} data-tip={rmName} onClick={() => onRemove(it.id)}><Icon name="x" /></button>
        </li>
      ))}
      <li className="el-add">
        <input type="text" aria-label={label} value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) add(); }} placeholder={placeholder} />
        <Btn onClick={add} disabled={!draft.trim()}>{T('添加','Add')}</Btn>
      </li>
    </ul>
  );
}

function DiagnosisTab({ diagnosis, setDiagnosis }) {
  const d = diagnosis || DIAG_DEFAULT();
  useSettingsDraft(diagnosis!==null&&!SafeMerge.same(diagnosis,baseCache[PATHS.diagnosis]));
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  const patch = (p) => setDiagnosis({ ...d, ...p });
  const patchTarget = (p) => patch({ target: { ...d.target, ...p } });
  const patchResume = (p) => patch({ resume: { ...d.resume, ...p } });
  const listOps = (key, checkable) => ({
    onAdd:    t  => patch({ [key]: [...(d[key]||[]), { id: newId(), text: t, ...(checkable ? { done:false } : {}) }] }),
    onRemove: id => patch({ [key]: (d[key]||[]).filter(x => x.id !== id) }),
    onToggle: id => patch({ [key]: (d[key]||[]).map(x => x.id === id ? { ...x, done: !x.done } : x) }),
  });
  const save = async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    setSaving(true);
    const next = { ...d, updatedAt: new Date().toISOString() };
    setDiagnosis(next);
    await saveJson('diagnosis', next);
    setSaving(false); setSavedFlash(true); setTimeout(() => setSavedFlash(false), 1800);
  });};
  // the two stages are toggle buttons: pressing the chosen one again clears the choice, as before
  const stageBtn = (val, zh, en, desc) => (
    <button type="button" className="stat choice" aria-pressed={d.stage === val} onClick={() => patch({ stage: d.stage === val ? '' : val })}>
      <b>{T(zh, en)}</b><span className="lbl">{desc}</span>
    </button>
  );
  const lastSaved = d.updatedAt ? new Date(d.updatedAt).toLocaleString(lang === 'zh' ? 'zh-CN' : 'en-GB', { dateStyle:'medium', timeStyle:'short' }) : '';

  return (
    <div className="diag-col">
      <PageHead eyebrow={T('所有地区共用','Shared by all regions')} title={T('求职诊断','Diagnosis')}
        sub={<>{T('先想清楚，再投递——六步走完再回「添加职位」。','Think first, then apply — finish the six steps before Add job.')}{lastSaved && <> {T('上次保存：','Last saved ')}{lastSaved}</>}</>}
        action={<Btn variant="primary" onClick={save} disabled={saving}>{saving ? T('保存中…','Saving…') : savedFlash ? T('已保存','Saved') : T('保存','Save')}</Btn>} />
      <div className="stack">
        <DiagSection num={1} title={T('阶段定位','Where you are')}
          hint={T('两种状态要的动作完全不同：定方向阶段狂投是弯路，攻坚阶段反复自省是拖延。','The two stages need different actions: mass-applying while lost is a detour; endless self-reflection while executing is procrastination.')}>
          <div className="choices">
            {stageBtn('explore', '探索方向', 'Exploring direction', T('还不确定要做什么、去哪个行业','Not yet sure what role or industry'))}
            {stageBtn('execute', '攻坚投递', 'Executing search', T('目标明确，卡在拿面试或过面试','Target clear; stuck on getting or passing interviews'))}
          </div>
          <Fld id="diag-stage-note" label={T('现在最卡的一件事','The biggest blocker right now')}>
            <textarea id="diag-stage-note" rows={2} value={d.stageNote} onChange={e => patch({ stageNote: e.target.value })} placeholder={T('现在最卡的一件事是什么？','What is the single biggest blocker right now?')} />
          </Fld>
        </DiagSection>
        <DiagSection num={2} title={T('优势清单','Strengths')}
          hint={T('写「我反复被证明擅长的事」，不是「我会的技能名词」。每条最好带一个真实事例。','List what you are repeatedly proven good at — not skill nouns. Each item ideally carries one real example.')}>
          <DiagList items={d.strengths} {...listOps('strengths')} label={T('新的一条优势','A new strength')} placeholder={T('例：把混乱信息整理成能执行的清单（例子：××项目）','e.g. Turning messy info into executable checklists (example: …)')} />
        </DiagSection>
        <DiagSection num={3} title={T('目标画像','Target profile')} hint={T('从第 2 步推出来，不是从招聘网站上抄下来。','Derived from step 2 — not copied from job boards.')}>
          <div className="form-grid two">
            <Fld id="diag-industry" label={T('目标行业','Industry')}><input id="diag-industry" type="text" value={d.target.industry} onChange={e => patchTarget({ industry: e.target.value })} placeholder={T('哪个行业需要第 2 步里的东西','Which industry needs step 2')} /></Fld>
            <Fld id="diag-role" label={T('目标岗位','Role')}><input id="diag-role" type="text" value={d.target.role} onChange={e => patchTarget({ role: e.target.value })} placeholder={T('岗位名（可以不止一个）','Role title(s)')} /></Fld>
            <Fld id="diag-constraints" label={T('硬约束','Hard constraints')} wide><input id="diag-constraints" type="text" value={d.target.constraints} onChange={e => patchTarget({ constraints: e.target.value })} placeholder={T('地点、签证、最低薪资、时间窗……','Location / visa / salary floor / timing…')} /></Fld>
          </div>
        </DiagSection>
        <DiagSection num={4} title={T('岗位对齐','Reality check')}
          hint={T('拿 3–5 个真实职位描述对照第 3 步：他们反复要求、而我没证据的能力，逐条记在这里补。','Check 3–5 real job descriptions against step 3. What they repeatedly ask for and you cannot yet evidence — list here to fix.')}>
          <DiagList items={d.alignment} {...listOps('alignment', true)} checkable label={T('新的一条差距','A new gap')} placeholder={T('例：职位描述都要 SQL，我只有课程练习 → 做一个真数据集项目','e.g. job descriptions ask for SQL; I only have coursework → build one real-data project')} />
        </DiagSection>
        <DiagSection num={5} title={T('简历叙事自查','Resume story check')}
          hint={T('多数 AI 简历工具只是往 CV 里塞关键词；这五条检查的是叙事。改完简历回来逐条勾。','Most AI resume tools stuff keywords. These five check the narrative. Re-check after each resume revision.')}>
          <ul className="checks-list">
            {RESUME_CHECKS.map(c => (
              <li key={c.id}><label><input type="checkbox" checked={!!d.resume.checks[c.id]} onChange={() => patchResume({ checks: { ...d.resume.checks, [c.id]: !d.resume.checks[c.id] } })} /><span>{T(c.zh, c.en)}</span></label></li>
            ))}
          </ul>
          <Fld id="diag-resume-note" label={T('没过的那几条差在哪','What the unchecked ones are missing')}>
            <textarea id="diag-resume-note" rows={2} value={d.resume.note} onChange={e => patchResume({ note: e.target.value })} placeholder={T('没过的那几条，差在哪？','For unchecked items — what exactly is missing?')} />
          </Fld>
        </DiagSection>
        <DiagSection num={6} title={T('关键决策','High-stakes decisions')}
          hint={T('记下会改变方向的大决定（接不接 offer、转不转赛道、搬不搬家），写清「什么条件下选哪边」。','Log direction-changing decisions (offers, pivots, relocation) with the condition that decides each.')}>
          <DiagList items={d.decisions} {...listOps('decisions')} label={T('新的一条决策','A new decision')} placeholder={T('例：若 X 月前拿不到 Y，则转 Z','e.g. If no Y by month X, switch to Z')} />
        </DiagSection>
      </div>
    </div>
  );
}

// ════════════════════════════════════════════════════════════════
// REGION APP
// ════════════════════════════════════════════════════════════════

function RegionApp({ region, tab, go, openJobId, setOpenJobId, trackerStatus, onCount, openSettings, sharedErr, sharedLoading, onRetryShared, desk, resumeDb, sections, updateSections, formatting, setFormatting, glossary, setGlossary, library, setLibrary, diagnosis, setDiagnosis }) {
  const regionMeta = REGIONS.find(r=>r.id===region);
  const regionLabel = rName(regionMeta);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [focusJob, setFocusJob] = useState(null);   // back from a job: its row takes focus again
  const [loadErr, setLoadErr] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const retryReadDone = useRef(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setLoadErr(null);jobRegionLoading=true;jobRegionError=null;
    (async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
      try {
        const j = (DEMO && !ghConfigured()) ? sampleJobs(region) : await loadJsonStrict(`${region}:jobs`);
        if (!cancelled) { setJobs(Array.isArray(j) ? j : []); setLoading(false); FirstRead.ready(region); }
      } catch (e) { if (!cancelled) { setLoadErr(e); setLoading(false);jobRegionError=e; FirstRead.fail(()=>new Promise(resolve=>{retryReadDone.current=resolve;setAttempt(a=>a+1);}),T,true,region,e); } }finally{jobRegionLoading=false;retryReadDone.current?.();retryReadDone.current=null;}
    });})();
    return () => { cancelled=true; };
  }, [region, attempt]);
  useEffect(() => { onCount(loading ? null : jobs.length); }, [loading, jobs.length]);
  // after a save of this region's applications merges, the list becomes the merge result (holdFile)
  const jobsNow = useRef(jobs); jobsNow.current = jobs;
  useEffect(() => holdFile(`${region}:jobs`, () => jobsNow.current, setJobs), [region]);

  const tabMeta = TABS.find(t => t.id === tab) || TABS[0];
  const shared = T('所有地区共用','Shared by all regions');
  const eyebrow = tabMeta.scope === 'region' ? regionLabel : shared;
  // The Ghost check reads nothing from the repo, so it works before (and without) any GitHub setup
  if (tab === 'ghost') return <GhostTab eyebrow={eyebrow} />;
  if (tab === 'apply') return <ApplyTab openSettings={openSettings} desk={desk} go={go}/>;
  if (tab === 'about') return <AboutTab go={go} openSettings={openSettings}/>;
  if (tab === 'now') return <>{loadErr&&<ErrorCard title={T('没能读取地区申请','Couldn’t read regional applications')} error={loadErr} onRetry={()=>setAttempt(a=>a+1)} openSettings={openSettings}/>}<NowTab region={region} jobs={jobs} desk={desk} go={go} openSettings={openSettings}/></>;
  if (loading) return (
    <>
      <PageHead eyebrow={eyebrow} title={T(tabMeta.zh, tabMeta.label)} />
      <div className="card loading" aria-busy="true">
        <span className="sr-only">{T(`正在加载${regionLabel}的投递…`, `Loading ${regionLabel} applications…`)}</span>
        <span className="skel" style={{width:'40%'}}></span><span className="skel" style={{width:'85%'}}></span><span className="skel" style={{width:'70%'}}></span>
      </div>
    </>
  );

  if (tabMeta.scope === 'region' && loadErr) return (
    <>
      <PageHead eyebrow={eyebrow} title={T(tabMeta.zh, tabMeta.label)} />
      <ErrorCard title={T(`没能从 GitHub 读到${regionLabel}的投递`, `Couldn’t read your ${regionLabel} applications from GitHub`)} error={loadErr} onRetry={() => setAttempt(a => a + 1)} openSettings={openSettings} />
    </>
  );
  if (tabMeta.scope === 'shared' && sharedLoading) return (
    <>
      <PageHead eyebrow={eyebrow} title={T(tabMeta.zh, tabMeta.label)} />
      <div className="card loading" aria-busy="true">
        <span className="sr-only">{T('正在读取你的资料…', 'Loading your profile…')}</span>
        <span className="skel" style={{width:'40%'}}></span><span className="skel" style={{width:'85%'}}></span><span className="skel" style={{width:'70%'}}></span>
      </div>
    </>
  );
  if (tabMeta.scope === 'shared' && sharedErr) return (
    <>
      <PageHead eyebrow={eyebrow} title={T(tabMeta.zh, tabMeta.label)} />
      <ErrorCard title={T('没能从 GitHub 读到你的资料','Couldn’t read your profile from GitHub')} error={sharedErr} onRetry={onRetryShared} openSettings={openSettings} />
    </>
  );

  const openJob = tab === 'tracker' ? jobs.find(j=>j.id===openJobId) : null;

  return (
    <>
      {tab==='addjob'  && <AddJobTab resumeDb={resumeDb} formatting={formatting} glossary={glossary} library={library} jobs={jobs} setJobs={setJobs} region={region} onSaved={id=>{setFocusJob(id);go('tracker');window.dispatchEvent(new CustomEvent('jobapp:toast',{detail:T('已加入收藏','Added to Saved')}));}} onOpenProfile={()=>go('profile')} />}
      {tab==='tracker' && <TrackerTab region={region} jobs={jobs} setJobs={setJobs} resumeDb={resumeDb} formatting={formatting} initialStatus={trackerStatus} onAdd={()=>go('addjob')} onOpen={id=>setOpenJobId(id)} focusJobId={focusJob} onFocused={()=>setFocusJob(null)} desk={desk} go={go}/>}
      {tab==='tracker' && openJob && <div className="job-detail-sheet"><Dialog labelId="job-sheet-title" wide onClose={()=>{setFocusJob(openJob.id);setOpenJobId(null);}}>{!DEMO&&<div className="sheet-save"><JobSaveStatus id="job-sheet-save-status"/></div>}<JobDetail kit={desk.kits.find(k=>k.jobRef?.region===region&&String(k.jobRef.id)===String(openJob.id))} desk={desk} region={region} job={openJob} resumeDb={resumeDb} formatting={formatting} glossary={glossary} library={library} jobs={jobs} setJobs={setJobs} onBack={()=>{ setFocusJob(openJob.id); setOpenJobId(null); }} onOpenProfile={()=>go('profile')} /></Dialog></div>}
      {tab==='profile' && <ProfileTab sections={sections} updateSections={updateSections} formatting={formatting} setFormatting={setFormatting} glossary={glossary} setGlossary={setGlossary} region={region} resumeDb={resumeDb} />}
      {tab==='diagnosis' && <DiagnosisTab diagnosis={diagnosis} setDiagnosis={setDiagnosis} />}
      {tab==='library' && <LibraryTab library={library} setLibrary={setLibrary} updateSections={updateSections} />}
      {tab==='insights'&& <InsightsTab desk={desk} jobs={jobs} regionName={regionLabel} onWorking={()=>go('tracker', { status: jobs.some(j => j.status === 'working') ? 'working' : null })} onAdd={()=>go('addjob')} />}
      {tab==='watchdog'&& <WatchdogTab region={region} jobs={jobs} setJobs={setJobs} resumeDb={resumeDb} onOpenKey={opener => openSettings(opener, '#set-key')} openSettings={openSettings} />}
    </>
  );
}

// ════════════════════════════════════════════════════════════════
// GHOST CHECK — "probably not hiring" flags with their reasons (rules: src/ghost-flags.js, no score, no model)
// ════════════════════════════════════════════════════════════════

let ghostDraft = '';   // the pasted lines survive a visit to another view (not saved anywhere)
const GHOST_VERDICT = {
  'not-hiring': { cls:'tag-neutral', en:'Probably not hiring', zh:'大概率不在招' },
  check:        { cls:'tag-warning', en:'Check first',         zh:'先核实' },
  unknown:      { cls:'tag-draft',   en:'Not enough to tell',  zh:'信息不够判断' },
  clear:        { cls:'tag-success', en:'No warning signs found', zh:'没发现危险信号' },   // the calm one: it was tag-info, which is pink with a red dot in this palette and read as the alarm
};
const GHOST_ORDER = ['not-hiring', 'check', 'unknown', 'clear'];
function GhostTab({ eyebrow }) {
  const [text, setText] = useState(() => ghostDraft || (DEMO ? GhostFlags.SAMPLE : ''));
  const [results, setResults] = useState(null);
  const [isSample, setIsSample] = useState(() => !ghostDraft && DEMO);
  const run = (t, sample) => {
    ghostDraft = t; setIsSample(!!sample);
    setResults(GhostFlags.check(t, { today: localISO(new Date()) }));
  };
  useEffect(() => { if (text.trim()) run(text, isSample); }, []);
  const L = x => T(x.zh, x.en);
  const counts = results ? GHOST_ORDER.map(v => [v, results.filter(r => r.verdict === v).length]).filter(([, n]) => n) : [];
  const bad = results ? results.filter(r => r.verdict === 'unreadable') : [];
  const bare = results ? results.filter(r => !r.error && r.given === 0).length : 0;   // a link and nothing else: say what to add
  return (
    <>
      <PageHead eyebrow={eyebrow} title={T('幽灵岗检查','Ghost check')}
        sub={T('一行一个职位：先放链接，再写上职位页面上的信息（公司、职位、发布日期）。每条都给出结论和理由——没有打分，也不用 AI。本页不会打开链接，只贴链接只会得到「信息不够判断」。',
               'One line per posting: the link, then what the posting says (company, title, posted date). Each line gets a flag and the reasons behind it — no score, no AI. This page never opens a link, so a link on its own comes back “not enough to tell”.')} />
      <div className="stack">
        {ghostAddedDates&&<p className="note">{T('用的是收藏日期，不是发布日期。','Added date used in place of the posting date.')} {!!ghostMissingLinks&&T(` ${ghostMissingLinks} 条没有职位链接，未参加检查。`,` ${ghostMissingLinks} rows had no posting link and were left out.`)}</p>}
        <div className="card">
          <label htmlFor="ghost-in" className="card-head"><h2>{T('职位链接和页面信息','Postings: link, then what it says')}</h2></label>
          <textarea id="ghost-in" className="mono lined ghost-in" rows={8} value={text} spellCheck={false}
            onChange={e => { setText(e.target.value); ghostDraft = e.target.value; setIsSample(false); }}
            placeholder={'https://www.linkedin.com/jobs/view/… | company: … | title: … | posted: 12 days ago'} />
          <p className="hint">{T('每行先放链接，后面用 " | " 接上职位页面上的信息：company:（公司）、title:（职位）、posted:（日期或「N days ago」）、live:（存活检查结果，由 ghost-check.mjs --live 写）。规则读的是这些信息：至少要有发布日期，公司和职位能让另外两条规则查得了。',
            'Each line starts with the link; after it, separated by " | ", what the posting says: company:, title:, posted: (a date or "N days ago") and live: (what a liveness check found; ghost-check.mjs --live writes it). These are what the rules read: give at least the posting date; company and title let two more rules look.')}</p>
          <p className="hint">{T('例子：', 'Example: ')}<span className="mono ghost-ev">https://www.linkedin.com/jobs/view/4000000002 | company: Larkspur Mutual | title: Claims Analyst | posted: 52 days ago</span>{T(' → 「大概率不在招」：发布超过 30 天，而且只在招聘网站上。', ' → “probably not hiring”: posted more than 30 days ago, and only on a job board.')}</p>
          <div className="btn-row ghost-acts">
            <Btn variant="primary" onClick={() => run(text, isSample)} disabled={!text.trim()}>{T('检查','Check')}</Btn>
            <Btn onClick={() => { setText(GhostFlags.SAMPLE); run(GhostFlags.SAMPLE, true); }}>{T('试试 20 条示例链接','Try 20 sample links')}</Btn>
            {text && <Btn variant="ghost" onClick={() => { setText(''); ghostDraft = ''; setResults(null); }}>{T('清空','Clear')}</Btn>}
          </div>
        </div>
        {results && (
          <div className="card" aria-live="polite">
            <div className="card-head"><h2>{T(`${results.length - bad.length} 条结果`, `${results.length - bad.length} results`)}</h2></div>
            {isSample && <p className="hint">{T('示例数据：公司都是编的，链接不指向真实职位。','Sample data: every company is made up and the links point to no real posting.')}</p>}
            <p className="ghost-sum">{counts.map(([v, n]) => <span key={v} className={'tag ' + GHOST_VERDICT[v].cls}>{n} · {L(GHOST_VERDICT[v])}</span>)}</p>
            {bare > 0 && <Alert type="warning">{T(`${bare} 行只有链接，后面什么都没写。本页不会打开链接，规则没有东西可读：在链接后面加上 " | company: … | title: … | posted: 12 days ago"（发布日期最要紧），或者在本机运行 node ghost-check.mjs 链接.txt --live 看哪些已经关闭。`,
              `${bare} ${bare > 1 ? 'lines were' : 'line was'} a link with nothing after it. This page never opens links, so the rules had nothing to read: add " | company: … | title: … | posted: 12 days ago" after the link (the posting date matters most), or run node ghost-check.mjs links.txt --live on your computer to see which postings are closed.`)}</Alert>}
            {bad.length > 0 && <Alert type="warning">{T(`${bad.length} 行不是以链接开头，跳过了：`, `${bad.length} line${bad.length > 1 ? 's' : ''} did not start with a link and ${bad.length > 1 ? 'were' : 'was'} skipped: `)}{bad.map(b => b.line).join(' · ')}</Alert>}
            <ol className="ghost-list">
              {results.filter(r => r.verdict !== 'unreadable').map((r, i) => (
                <li key={i} className={'ghost-item ghost-' + r.verdict}>
                  <div className="ghost-top">
                    <span className={'tag ' + GHOST_VERDICT[r.verdict].cls}>{L(GHOST_VERDICT[r.verdict])}</span>
                    <span className="ghost-what">{[r.company, r.title].filter(Boolean).join(' · ') || T('（没写公司和职位）','(no company or title given)')}</span>
                  </div>
                  <p className="ghost-url mono">{isSample ? r.url : <a href={r.url} target="_blank" rel="noopener noreferrer">{r.url}</a>}</p>
                  {r.reasons.length > 0 && <ul className="ghost-reasons">{r.reasons.map((x, j) => (
                    <li key={j}><b>{L(x)}</b>{x.evidence && <span className="ghost-ev"> {T('证据：','Evidence: ')}{x.evidence.map(u => u.replace(/^https?:\/\/(www\.)?/, '')).join(', ')}</span>}</li>))}</ul>}
                  {(r.seen.length > 0 || r.unknown.length > 0) && (
                    <details className="ghost-more">
                      <summary>{T(`查过的 ${r.seen.length} 项 · 查不了的 ${r.unknown.length} 项`, `Checked ${r.seen.length} · couldn’t check ${r.unknown.length}`)}</summary>
                      <ul>{r.seen.map((x, j) => <li key={'s' + j}>✓ {L(x)}</li>)}{r.unknown.map((x, j) => <li key={'u' + j} className="faint">? {L(x)}</li>)}</ul>
                    </details>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}
        <div className="card">
          <h2>{T('它查什么，查不了什么','What it checks, and what it can’t know')}</h2>
          <ul className="ghost-rules">
            <li>{T('存活：职位页面说已关闭或已下架 → 直接判「大概率不在招」。页面还在不代表真在招。',
                   'Liveness: the posting’s page says it is closed or gone → “probably not hiring” on its own. A page that is still up proves nothing.')}</li>
            <li>{T('发布超过 30 天。','Posted more than 30 days ago.')}</li>
            <li>{T('同一网站上同一公司同一职位出现不止一次、链接不同（重复发布）。','The same company and title on the same site more than once, under different links (reposted).')}</li>
            <li>{T('只在招聘网站上，清单里没有雇主官网或其招聘系统（Greenhouse、Lever、Workday…）的链接。','Only on a job board, with no link on the employer’s own site or applicant system (Greenhouse, Lever, Workday, …) in the list.')}</li>
          </ul>
          <p className="hint">{T('存活单独一条就够；另外三条中了两条 →「大概率不在招」，中一条 →「先核实」。它不知道雇主心里怎么想、岗位是不是内定、招聘网站的日期准不准；这个页面也不会去打开链接（浏览器不允许读别的网站）——要查存活，在本机运行 node ghost-check.mjs 链接.txt --live，把它输出的行贴回来。',
            'Liveness alone is enough; two of the other three → “probably not hiring”, one → “check first”. It cannot know what the employer intends, whether the role is already promised to someone, or whether a job board’s date is right; and this page never opens the links (a browser page may not read other sites). To check liveness, run node ghost-check.mjs links.txt --live on your computer and paste the lines it prints back here.')}</p>
        </div>
      </div>
    </>
  );
}

// ════════════════════════════════════════════════════════════════
// MAIN APP — the family shell: top bar (band), navigation (sage), the view, the honest footer (band)
// ════════════════════════════════════════════════════════════════

const GEAR = <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d="M10.34 5.10L10.58 2.51L13.42 2.51L13.66 5.10A7.1 7.1 0 0 1 15.71 5.95L17.71 4.28L19.72 6.29L18.05 8.29A7.1 7.1 0 0 1 18.90 10.34L21.49 10.58L21.49 13.42L18.90 13.66A7.1 7.1 0 0 1 18.05 15.71L19.72 17.71L17.71 19.72L15.71 18.05A7.1 7.1 0 0 1 13.66 18.90L13.42 21.49L10.58 21.49L10.34 18.90A7.1 7.1 0 0 1 8.29 18.05L6.29 19.72L4.28 17.71L5.95 15.71A7.1 7.1 0 0 1 5.10 13.66L2.51 13.42L2.51 10.58L5.10 10.34A7.1 7.1 0 0 1 5.95 8.29L4.28 6.29L6.29 4.28L8.29 5.95A7.1 7.1 0 0 1 10.34 5.10Z"/><circle cx="12" cy="12" r="3"/></svg>;

function App() {
  useLangToggle();
  useEffect(()=>{
    const replaceLanguageIcon=()=>{
      const button=document.getElementById('suite-language-toggle');
      if(!button||button.querySelector('svg'))return;
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),path=document.createElementNS('http://www.w3.org/2000/svg','path');
      svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
      path.setAttribute('d','M3 5h12M9 3v2M5 7c1 5 5 8 9 10M13 7c-1 5-5 8-9 10m10 3 4-10 4 10m-7-3h6');svg.append(path);button.replaceChildren(svg);
    };
    const observer=new MutationObserver(replaceLanguageIcon);observer.observe(document.querySelector('#root header.topbar'),{childList:true,subtree:true});replaceLanguageIcon();return()=>observer.disconnect();
  },[]);
  useEffect(()=>{requestAnimationFrame(()=>document.fonts.load('600 32px \"Noto Serif SC Variable\"').catch(()=>{}));},[]);
  useEffect(()=>{const header=document.querySelector('#root header.topbar');const observer=new ResizeObserver(()=>document.documentElement.style.setProperty('--header-height',`${header.getBoundingClientRect().height}px`));observer.observe(header);return()=>observer.disconnect();},[]);
  const [region, setRegionState] = useState(regionFromUrl);
  regionNow = region;
  const [route,setRoute]=useState(()=>({tab:tabFromUrl(),hash:location.hash}));
  const tab=route.hash.startsWith('#apply/')?'apply':route.tab;
  const setTab=value=>setRoute({tab:value,hash:location.hash});
  // Reveal the active phone tab without moving a deep-linked card vertically.
  useEffect(() => {
    const reveal = () => {
      const links=document.querySelector('.nav-links'), active=links?.querySelector('[aria-current="page"]');
      if (links && active && getComputedStyle(links).display === 'flex') links.scrollLeft=active.offsetLeft-links.offsetLeft-8;
    };
    const frame=requestAnimationFrame(reveal);
    window.addEventListener('resize',reveal);
    return () => {cancelAnimationFrame(frame); window.removeEventListener('resize',reveal);};
  }, [tab]);
  const [openJobId, setOpenJobId]   = useState(null);
  const [trackerStatus, setTrackerStatus] = useState(null);
  const [jobCount, setJobCount]     = useState(null);
  const [sections, setSections]     = useState([]);
  const [resumeDb, setResumeDb]     = useState('');
  const [formatting, setFormatting] = useState('');
  const [glossary, setGlossary]     = useState('');
  const [library, setLibrary]       = useState([]);
  const [diagnosis, setDiagnosis]   = useState(null);
  const [loaded, setLoaded]         = useState(false);
  const [ghOk, setGhOk]             = useState(false);
  const [saveErr, setSaveErr]       = useState('');
  const [info, setInfo]             = useState('');
  const gearRef = useRef(null);
  const phoneMenuRef = useRef(null);
  useEffect(()=>{
    const close=e=>{const d=phoneMenuRef.current;if(d?.open&&!d.contains(e.target))d.open=false;};
    const escape=e=>{const d=phoneMenuRef.current;if(e.key==='Escape'&&d?.open){d.open=false;d.querySelector('summary').focus();}};
    document.addEventListener('pointerdown',close);document.addEventListener('keydown',escape);
    return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',escape);};
  },[]);
  const latest = useRef({});

  useEffect(() => {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('root').style.display = '';
  }, []);

  const [sharedErr, setSharedErr] = useState(null);
  const [sharedTry, setSharedTry] = useState(0);
  const [connGen, setConnGen] = useState(0);   // bumped by every reconnect: the region part mounts again and reads its file
  // true while the shared files are being read again (Try again, a reconnect): the shared views show a loading state,
  // not what is still in memory — empty after a failed read, the other repository's after switching — which a save in
  // that window used to write back (fixed 2026-09-23). The error stays until a new read has worked.
  const [sharedLoading, setSharedLoading] = useState(false);
  const desk=useApplyDesk(connGen+sharedTry);
  const [regionCounts,setRegionCounts]=useState(()=>DEMO?Object.fromEntries(REGIONS.map(r=>[r.id,sampleJobs(r.id).length])):{});
  const [demoNotice,setDemoNotice]=useState(()=>{try{return !localStorage.getItem('jobapp:demo-notice-dismissed');}catch{return true;}});
  useEffect(()=>{if(jobCount!=null)setRegionCounts(old=>({...old,[region]:jobCount}));},[region,jobCount]);
  useEffect(()=>{const open=e=>{setRegionState(e.detail.region);go('tracker',{openJobId:e.detail.id});};window.addEventListener('jobapp:openlinked',open);return()=>window.removeEventListener('jobapp:openlinked',open);},[tab]);
  const readRegionCounts=async()=>{
    if(DEMO||!ghConfigured())return;
    const counts=await Promise.all(REGIONS.map(async r=>{if(r.id===region)return [r.id,jobCount];try{const file=await ghFetchFile(keyToPath(`${r.id}:jobs`));const rows=file?JSON.parse(file.text):[];return [r.id,Array.isArray(rows)?rows.length:null];}catch{return [r.id,null];}}));
    setRegionCounts(Object.fromEntries(counts));
  };

  const sharedRetryDone = useRef(null);
  useEffect(() => {
    const ok = ghConfigured(); setGhOk(ok);
    if (!ok) {   // no dialog on arrival: the connect card on every view opens Settings
      if (DEMO) { const demo = sampleProfile(); setSections(demo.sections); setResumeDb(combineSections(demo.sections)); setLibrary(demo.library); }
      setLoaded(true); return;
    }
    (async () => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
      let rawSecs, oldDb, fmt, gls, lib, diag;
      setSharedLoading(true);
      try {
        [rawSecs, oldDb, fmt, gls, lib, diag] = await Promise.all([
          loadJsonStrict('resumeSections'),
          loadTextStrict('resumeDb'),
          loadTextStrict('formatting'),
          loadTextStrict('glossary'),
          loadJsonStrict('library'),
          loadJsonStrict('diagnosis'),
        ]);
      } catch (e) { setSharedErr(e); setSharedLoading(false); setLoaded(true); FirstRead.fail(()=>new Promise(resolve=>{sharedRetryDone.current=resolve;setSharedTry(n=>n+1);}),T,true,'shared',e); sharedRetryDone.current?.();sharedRetryDone.current=null;return; }
      setSharedErr(null); FirstRead.ready('shared');
      setDiagnosis(diag && !Array.isArray(diag) ? diag : null);
      let secs = rawSecs;
      if ((!secs || secs.length === 0) && oldDb.trim()) {
        secs = [{ id: newId(), name: 'My Profile', content: oldDb, source: 'manual', addedAt: new Date().toISOString() }];
      }
      setSections(secs);
      setResumeDb(combineSections(secs));
      setFormatting(fmt);
      setGlossary(gls);
      setLibrary(lib);
      setSharedLoading(false);
      setLoaded(true);
      sharedRetryDone.current?.();sharedRetryDone.current=null;
    });})();
  }, [sharedTry]);

  // Keep a plain, translated save failure visible until dismissed; diagnostics stay in the console.
  useEffect(() => {
    const h = e => { console.warn(e.detail); setSaveErr(e.detail?.readFailure?'unread':'failed'); };
    window.addEventListener('jobapp:saveerror', h);
    return () => window.removeEventListener('jobapp:saveerror', h);
  }, []);

  // after a save of a shared file merges, the page's copy becomes the merge result (holdFile)
  const sharedNow = useRef({});
  sharedNow.current = { sections, library, diagnosis, formatting, glossary };
  useEffect(() => {
    const off = [
      holdFile('resumeSections', () => sharedNow.current.sections, v => { setSections(v); setResumeDb(combineSections(v)); }),
      holdFile('library', () => sharedNow.current.library, setLibrary),
      holdFile('diagnosis', () => sharedNow.current.diagnosis, setDiagnosis),
      holdFile('formatting', () => sharedNow.current.formatting, setFormatting),
      holdFile('glossary', () => sharedNow.current.glossary, setGlossary),
    ];
    return () => off.forEach(f => f());
  }, []);

  // information that needs no action ("Added — demo data, not saved") shows for a few seconds and goes
  useEffect(() => {
    let timer = null;
    const h = e => { setInfo(String(e.detail || '')); clearTimeout(timer); timer = setTimeout(() => setInfo(''), 4000); };
    window.addEventListener('jobapp:toast', h);
    return () => { window.removeEventListener('jobapp:toast', h); clearTimeout(timer); };
  }, []);

  // views are addresses (?tab=…): the browser's back and forward move between them
  useEffect(() => {
    const h = () => { setTab(tabFromUrl()); setOpenJobId(null); setTrackerStatus(null); };
    window.addEventListener('popstate', h);
    window.addEventListener('hashchange', h);
    return () => { window.removeEventListener('popstate', h); window.removeEventListener('hashchange', h); };
  }, []);

  const updateSections = async (newSecs, persist = true) => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    setSections(newSecs);
    const combined = combineSections(newSecs);
    setResumeDb(combined);
    if (persist) {
      // resumeDb.txt is the sections joined into one text. It is written after them, from the sections now in the file, so
      // sections merged in from elsewhere reach it too; a conflict on it keeps this page's text, which is rebuilt from those
      // merged sections (a dialog there could only ask which side's sections to leave out of the text).
      const r = await saveJson('resumeSections', newSecs);
      if (r) await saveText('resumeDb', combineSections(r.data), { derived: true });
    }
  });};

  // Reconnecting in Settings reads the shared files again exactly as the first load does (loadJsonStrict / loadTextStrict,
  // diagnosis included): a failed read shows the error card on the shared views, where every save of shared data lives,
  // instead of empty data that the next save would write over the repo (2026-09-23). A missing file (404) is still empty.
  // The region's applications are read again too (RegionApp is keyed by connGen): connected to another repository, the
  // page used to keep the first one's applications, and the next change wrote them over the new repository's file.
  const handleGhChange = async ok => {return HubSettingsRuntime.track(async()=>{/* settings workflow */
    setGhOk(ok);
    if (ok) { setSharedTry(t => t + 1); setConnGen(g => g + 1); }
  });};
  latest.current = { ghOk, handleGhChange,sharedLoading,sharedErr };
  window.jobSettingsBridge={
    reload(){ReactDOM.flushSync(()=>{setGhOk(ghConfigured());setSharedTry(t=>t+1);setConnGen(g=>g+1);});},
    status:()=>({loading:latest.current.sharedLoading||jobRegionLoading,error:latest.current.sharedErr||jobRegionError}),
    refresh(){_langSubs.slice().forEach(fn=>fn());},
  };
  const openSettings = (opener,focus) => window.SuiteSettings?.open(focus==='#set-key'?'ai':focus==='appearance'?'app':focus?'connection':'app');

  const go = (t, opts = {}) => {
    if(phoneMenuRef.current)phoneMenuRef.current.open=false;
    if (t !== tab || location.hash) { try { history.pushState(null, '', tabHref(t)); } catch (e) {} }
    setTab(t); setOpenJobId(opts.openJobId || null); setTrackerStatus(opts.status || null);
  };
  // changing region keeps the view you are on (it used to jump back to Add job)
  const setRegion = r => { setRegionState(r); setOpenJobId(null); setJobCount(null); };

  useEffect(()=>{
    if(new URLSearchParams(location.search).get('connect')!=='1')return;
    let frame;const show=()=>{if(window.SuiteSettings)openSettings(null,'#set-repo');else frame=requestAnimationFrame(show);};show();return()=>cancelAnimationFrame(frame);
  },[]);
  const repo = ghCfg().repo;
  const pill = ghOk ? { short: T('你的仓库','Your repo'), long: ` · ${repo}`, warn: false }
    : DEMO ? { short: T('演示','Demo'), long: T(' · 示例数据，不会保存',' · sample data, nothing is saved'), warn: true }
    : { short: T('未保存','Not saved'), long: T(' · 没有连接仓库',' · no repo connected'), warn: true };
  const skip = e => { e.preventDefault(); const h = document.querySelector('#main h1'); if (h) h.focus(); };
  const navLink = t => (
    <a key={t.id} href={tabHref(t.id)} aria-current={tab === t.id ? 'page' : undefined} onClick={e => { e.preventDefault(); go(t.id); }}>
      <span className="ico"><Icon name={t.icon} size={16} /></span><span>{T(t.zh, t.label)}</span>
      {t.id === 'tracker' && jobCount != null && <span className="cnt">{jobCount}</span>}
    </a>
  );

  return (
    <>
      <a className="skip" href="#main" onClick={skip}>{T('跳到内容','Skip to content')}</a>
      <header className="topbar">
        <a className="brand" href={tabHref('now')} aria-label={T('ApplyLedger 首页','ApplyLedger home')} onClick={e=>{e.preventDefault();go('now');}}><BrandMark/><b>ApplyLedger</b></a>
        <HeaderMenu className="region-menu" onOpen={readRegionCounts} label={rName(REGION_BY[region])}>
          {REGIONS.filter(r=>regionCounts[r.id]!==0).map(r=><button role="menuitem" key={r.id} onClick={()=>setRegion(r.id)}>{rName(r)}<span>{regionCounts[r.id]??'…'}</span></button>)}
          {REGIONS.some(r=>regionCounts[r.id]===0)&&<p>{T('还没有申请','No applications yet')}</p>}{REGIONS.filter(r=>regionCounts[r.id]===0).map(r=><button role="menuitem" key={r.id} onClick={()=>setRegion(r.id)}>{rName(r)}<span>0</span></button>)}
        </HeaderMenu>
        <nav className="desktop-nav" aria-label={T('页面','Sections')}>{['now','tracker','apply','insights','watchdog'].map(id=>navLink(TABS.find(t=>t.id===id)))}<HeaderMenu label={T('更多','More')}>{['profile','library','diagnosis','ghost'].map(id=><button key={id} role="menuitem" onClick={()=>go(id)}>{T(TABS.find(t=>t.id===id).zh,TABS.find(t=>t.id===id).label)}</button>)}</HeaderMenu></nav>
        {DEMO?<div id="job-save-status" className="demo-save">{T('示例','Demo')}</div>:<JobSaveStatus loading={!loaded||sharedLoading||desk.loading}/>}
        <span data-settings-slot=""><button type="button" className="btn btn-ghost btn-icon suite-gear" id="nl-settings-button" onClick={e=>openSettings(e.currentTarget)} ref={node=>{gearRef.current=node;if(node)window.SuiteHeaderEntry?.mount(node);}} aria-haspopup="dialog" aria-label="Settings / 设置" aria-keyshortcuts="Meta+, Control+," title="Settings / 设置 (⌘,)">{GEAR}</button></span>
      </header>
      {DEMO&&demoNotice&&<div className="demo-notice"><span>{T('虚构示例，不会保存','Fictional sample · not saved')}</span><button onClick={()=>go('about')}>{T('了解原理','How it works')}</button><button className="dismiss-demo" aria-label={T('关闭示例说明','Dismiss sample notice')} onClick={()=>{setDemoNotice(false);try{localStorage.setItem('jobapp:demo-notice-dismissed','1');}catch{}}}><Icon name="x" size={14}/></button></div>}
      <span className="font-probe" aria-hidden="true">.</span><nav className="bottom-nav" aria-label={T('页面','Sections')}>{['now','tracker','apply'].map(id=>navLink(TABS.find(t=>t.id===id)))}<HeaderMenu className="bottom-more" label={T('更多','More')}>{['insights','watchdog','profile','library','diagnosis','ghost'].map(id=><button key={id} role="menuitem" onClick={()=>go(id)}>{T(TABS.find(t=>t.id===id).zh,TABS.find(t=>t.id===id).label)}</button>)}</HeaderMenu></nav>
      <div className="shell">
        <main id="main" className="main">
          <div className="main-in">
            <div className="mobile-region" hidden><label htmlFor="phone-region" className="sr-only">{T('地区','Region')}</label><select id="phone-region" value={region} onChange={e=>setRegion(e.target.value)}>{REGIONS.map(r=><option key={r.id} value={r.id}>{rName(r)}</option>)}</select></div>
            {!ghOk && !DEMO && (
              <section className="card connect" aria-labelledby="connect-h">
                <h1 id="connect-h" tabIndex={-1}>{T('连接你的私有数据仓库','Connect your private data repo')}</h1>
                <p>{T('ApplyLedger 把你的投递存在你自己的 GitHub 私有仓库里。连接之前，在这里添加的东西都不会保存。','ApplyLedger keeps your applications in a private GitHub repo you own. Until you connect one, nothing you add here is saved.')}</p>
                <div className="acts">
                  <Btn variant="primary" onClick={e => openSettings(e.currentTarget, '#set-repo')}>{T('连接…','Connect…')}</Btn>
                  <a href="?demo=1">{T('先看演示','Try the demo')}</a>
                </div>
              </section>
            )}
            {loaded && (ghOk||DEMO||tab!=='now') && (
              <RegionApp
                key={`${region}:${connGen}`}
                region={region}
                tab={tab}
                desk={desk}
                go={go}
                openJobId={openJobId}
                setOpenJobId={setOpenJobId}
                trackerStatus={trackerStatus}
                onCount={setJobCount}
                openSettings={openSettings}
                sharedErr={sharedErr}
                sharedLoading={sharedLoading}
                onRetryShared={() => setSharedTry(n => n + 1)}
                resumeDb={resumeDb}
                sections={sections}
                diagnosis={diagnosis}
                setDiagnosis={setDiagnosis}
                updateSections={updateSections}
                formatting={formatting}
                setFormatting={setFormatting}
                glossary={glossary}
                setGlossary={setGlossary}
                library={library}
                setLibrary={setLibrary}
              />
            )}
          </div>
        </main>
      </div>

      <footer className="honest"><span>ApplyLedger</span><a href="https://github.com/NickkkLian/Job-Tracker" rel="noopener">{T('源码','Source')}</a><button onClick={()=>go('about')}>{T('了解原理','How it works')}</button><span>{T('职位描述的提取结果请自行核对。','Check fields extracted from job descriptions.')}</span></footer>

      {info && !saveErr && <div className="toasts"><div className="toast" role="status"><p>{info}</p></div></div>}
      {saveErr && (
        <div className="toasts">
          <div className="toast" role="alert">
            <p>{saveErr === 'unread' ? T('这个页面没能读到已保存的内容，这次没有保存。请在加载失败提示里点「重试」，读取完成后再保存。','This page never read your saved work, so nothing was saved. Use Retry in the load-failure message, then save after loading.') : T('没能保存到 GitHub。更改仍在此页，请在页首点重试。','Couldn’t save to GitHub. Your changes are still in this page. Use Retry in the header.')}</p>
            <Btn className="btn-sm" onClick={e => openSettings(e.currentTarget)}>{T('打开设置','Open settings')}</Btn>
            <button type="button" className="btn btn-ghost btn-icon btn-sm" aria-label={T('关闭','Dismiss')} data-tip={T('关闭','Dismiss')} onClick={() => setSaveErr('')}><Icon name="x" /></button>
          </div>
        </div>
      )}
    </>
  );
}

// Mount
initTips();
ReactDOM.createRoot(document.getElementById('root')).render(<App />);
