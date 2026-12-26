// What is typed and not saved is still there after every way out of its view; leaving the page itself asks first.
// Invented records and kits only. Run like the other browser tests, with HARNESS_ROOT set.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';
const harness=process.env.HARNESS_ROOT;if(!harness)throw Error('Set HARNESS_ROOT to the existing app-harness');
const {launch}=await import(pathToFileURL(path.join(harness,'cdp.mjs')));
const {testPage}=await import(pathToFileURL(path.join(harness,'page.mjs')));
const root=fileURLToPath(new URL('../',import.meta.url)),FILE='data/canada_jobs.json';
const job=(id,extra)=>({id,dateAdded:new Date().toISOString(),status:'interested',priority:'T1',company:`Example ${id}`,role:'Office Coordinator',location:'Vancouver, BC',salaryRange:'$50k',notes:'',...extra});
const seed={[FILE]:[job('a'),job('b')],'data/usa_jobs.json':[job('u')],'data/resumeSections.json':[],'data/library.json':[],
 'data/apply-kits.json':[{id:'k',company:'Example Kit',role:'Clerk',postingUrl:'https://example.com/job',resume:{path:'data/apply-kits/k/resume.pdf'},answers:[{id:'why',label:'Why here',editable:true}],steps:['Read it'],actions:[]},
  {id:'m',company:'Example Other Kit',role:'Clerk Two',postingUrl:'https://example.com/job',resume:{path:'data/apply-kits/m/resume.pdf'},answers:[{id:'why',label:'Why here',editable:true}],steps:['Read it'],actions:[]}],
 'data/apply-kit-progress.json':[]};
let made=0,passed=0,failed=0;const browser=await launch();
async function scenario(name,width,fn){let p;try{
 const c={owner:'o',repo:`drafts-${process.pid}-${++made}`,token:'fictional-only'};
 const f=testPage(root,{seed,storage:{'pha-config':c,'jobapp:connection':c,'pha-lang':'en'}});
 const html=path.join(f.dir,'index.html');fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace('<head>','<head><script>localStorage.clear()</script>'));
 p=await browser.open(f.url+'?tab=tracker',{width,height:900});await p.until("document.querySelectorAll('.job-open').length>0",15000);
 await fn(p);assert.deepEqual(p.errors,[]);console.log('PASS '+name);passed++;
}catch(e){console.log('FAIL '+name+': '+e.stack);failed++;}finally{await p?.close();}}
const q=JSON.stringify;
const there=(p,sel)=>p.until(`document.querySelector(${q(sel)})`,6000);
const click=async(p,sel)=>{await there(p,sel);await p.click(sel);};
const press=async(p,text,scope='body')=>{const find=`[...document.querySelectorAll(${q(scope+' button')})].find(b=>b.textContent.trim()===${q(text)})`;await p.until(find,6000);await p.eval(`${find}.click()`);};
const type=async(p,sel,value)=>{await there(p,sel);await p.eval(`(()=>{const e=document.querySelector(${q(sel)});e.focus();const P={TEXTAREA:HTMLTextAreaElement,SELECT:HTMLSelectElement}[e.tagName]||HTMLInputElement;Object.getOwnPropertyDescriptor(P.prototype,'value').set.call(e,${q(value)});e.dispatchEvent(new Event(e.tagName==='SELECT'?'change':'input',{bubbles:true}));})()`);};
const value=async(p,sel)=>{await there(p,sel);return p.eval(`document.querySelector(${q(sel)}).value`);};
const header=p=>p.eval("document.querySelector('#job-save-status [role=status]').textContent");
const asks=p=>p.eval("(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return e.defaultPrevented})()");
const free="(()=>{const e=new Event('beforeunload',{cancelable:true});dispatchEvent(e);return !e.defaultPrevented})()";   // nothing is kept: leaving does not ask
const writes=p=>p.eval("__gh.log.filter(r=>['PUT','PATCH','POST','DELETE'].includes(r.method)).length");
const place=(p,id,bar='header')=>click(p,`${bar} a[data-place=${id}]`);
const region=async(p,name)=>{await click(p,'.region-menu>summary');await p.eval(`[...document.querySelectorAll('.region-menu [role=menuitem]')].find(b=>b.textContent.startsWith(${q(name)})).click()`);};
const record=(p,id)=>click(p,`li.job[data-job=${id}] .job-open`);
try{
 await scenario('notes and details of a record survive every way out',1440,async p=>{
  assert.equal(await asks(p),false);
  await record(p,'a');await click(p,'#jt-notes');await type(p,'#det-notes','half a note');
  const back=async way=>{await record(p,'a');assert.equal(await value(p,'#det-notes'),'half a note',way);};
  await place(p,'insights');await there(p,'.month-figures');assert.match(await header(p),/finish editing/);assert.equal(await asks(p),true);await place(p,'now');await back('header tab');
  await region(p,'United States');await there(p,'li.job[data-job=u]');await region(p,'Canada');await back('region menu');
  await click(p,'.job-detail-sheet .back-link');await back('All applications');
  await p.eval("document.querySelector('.job-detail-sheet h1').focus()");await p.key('Escape');await back('Escape');
  await click(p,'.job-detail-sheet .back-link');await record(p,'b');assert.equal(await value(p,'#det-notes'),'');await click(p,'.job-detail-sheet .back-link');await back('another record');
  await place(p,'apply');await there(p,'.sub-nav, .kit-groups');await p.eval('history.back()');await there(p,'li.job[data-job=a]');await back('browser back');
  await press(p,'Edit details');await type(p,'#ed-salaryRange','$61k');await place(p,'addjob');await there(p,'#add-jd');await place(p,'now');
  await record(p,'a');await click(p,'#jt-notes');assert.equal(await value(p,'#ed-salaryRange'),'$61k');assert.equal(await value(p,'#det-notes'),'half a note');
  assert.equal(await writes(p),0);
  await press(p,'Cancel','#jp-notes');await press(p,'Save notes');await p.until(`__gh.json('${FILE}').find(j=>j.id==='a').notes==='half a note'`,6000);
  await p.until(free,6000);await p.until("!/finish editing/.test(document.querySelector('#job-save-status').textContent)",6000);
  assert.equal(await p.eval(`__gh.json('${FILE}').find(j=>j.id==='a').salaryRange`),'$50k');
 });
 await scenario('on a phone, the bottom bar and browser back keep a half-written note',390,async p=>{
  await record(p,'a');await click(p,'#jt-notes');await type(p,'#det-notes','from the phone');
  await place(p,'now','.bottom-nav');await record(p,'a');assert.equal(await value(p,'#det-notes'),'from the phone');
  await place(p,'insights','.bottom-nav');await there(p,'.month-figures');await p.eval('history.back()');await record(p,'a');assert.equal(await value(p,'#det-notes'),'from the phone');
 });
 await scenario('a half-filled Add job form stays until it is saved',1440,async p=>{
  await place(p,'addjob');await type(p,'#add-company','Example New');await type(p,'#add-jd','a long posting');
  await place(p,'now');await there(p,'li.job');await place(p,'addjob');assert.equal(await value(p,'#add-company'),'Example New');
  await region(p,'United States');await there(p,'#add-jd');assert.equal(await value(p,'#add-company'),'');
  await region(p,'Canada');await p.until("document.querySelector('#add-company')?.value==='Example New'",6000);assert.equal(await value(p,'#add-jd'),'a long posting');
  await press(p,'Save to tracker','#main');await p.until(`__gh.json('${FILE}').length===3`,6000);
  await place(p,'addjob');assert.equal(await value(p,'#add-company'),'');assert.equal(await asks(p),false);
 });
 await scenario('the hours fields fold away until they are used, and keep what was typed',1440,async p=>{
  const open=()=>p.eval("document.querySelector('.cec-fields').open");
  await place(p,'addjob');await type(p,'#add-company','Example Hours');assert.equal(await open(),false);
  await click(p,'.cec-fields>summary');await type(p,'#add-weeklyHours','20');
  await click(p,'.cec-fields>summary');await p.until("!document.querySelector('.cec-fields').open");
  await place(p,'now');await there(p,'li.job');await place(p,'addjob');assert.equal(await value(p,'#add-weeklyHours'),'20');assert.equal(await open(),true);
  await press(p,'Save to tracker','#main');await p.until(`__gh.json('${FILE}').find(j=>j.company==='Example Hours')?.weeklyHours==='20'`,6000);
  await p.until("!document.querySelector('.cec-fields')",6000);   // the saved job opens
  await place(p,'addjob');await there(p,'.cec-fields');assert.equal(await open(),false);
  await type(p,'#add-status','working');await p.until("document.querySelector('.cec-fields').open");
 });
 await scenario('a kit answer, an outcome and a new step stay until saved',1440,async p=>{
  await place(p,'apply');await click(p,'.kit-groups a');
  await type(p,'#answer-k-why-edit','because of the hours');
  await p.eval("document.querySelectorAll('.kit-page details').forEach(d=>d.open=true)");
  await type(p,'#outcome-k','declined');await type(p,'#outcome-note-k','they said no');await type(p,'#manual-step-text','call them');
  await place(p,'now');await there(p,'li.job');await place(p,'apply');await click(p,'.kit-groups a');
  assert.deepEqual([await value(p,'#answer-k-why-edit'),await value(p,'#outcome-k'),await value(p,'#outcome-note-k'),await value(p,'#manual-step-text')],['because of the hours','declined','they said no','call them']);
  assert.equal(await writes(p),0);assert.equal(await asks(p),true);
  await press(p,'Save answer');await p.until("__gh.json('data/apply-kit-progress.json')[0]?.answers?.why==='because of the hours'",6000);
 });
 await scenario('profile sections, formatting and a new diagnosis line stay until saved',1440,async p=>{
  const sub=(id)=>click(p,`a[href="?tab=${id}"]`);
  await place(p,'apply');await sub('profile');await press(p,'Add section');await type(p,'textarea.sec-text','what I did');
  await type(p,'textarea[aria-labelledby=fmt-h]','one page');
  await place(p,'now');await there(p,'li.job');await place(p,'apply');await sub('profile');
  assert.equal(await value(p,'textarea.sec-text'),'what I did');assert.equal(await value(p,'textarea[aria-labelledby=fmt-h]'),'one page');
  assert.equal(await p.eval("[...document.querySelectorAll('#main button')].find(b=>b.textContent.trim()==='Save all').disabled"),false);
  await sub('diagnosis');await type(p,'.el-add input','a new strength');await place(p,'insights');await there(p,'.month-figures');await place(p,'apply');await sub('diagnosis');
  assert.equal(await value(p,'.el-add input'),'a new strength');assert.equal(await writes(p),0);assert.equal(await asks(p),true);
 });
 // A draft whose saved value has moved on elsewhere: it is still shown, and saving asks the question a save asks.
 const PROGRESS='data/apply-kit-progress.json';
 const elsewhere=(p,file,change)=>p.eval(`__gh.outside(${q(file)},r=>{${change}})`);
 const rec=p=>p.eval(`__gh.json('${FILE}').find(j=>j.id==='a')`);
 // (pressed by script: the list still moves after a record changes its group, and a pointer can land on the neighbour)
 const shownRecord=async(p,id)=>{const row=`li.job[data-job=${id}] .job-open`;await there(p,'.application-list');if(!await p.eval(`!!document.querySelector('${row}')`))await p.eval("document.querySelector('[data-scope=saved]').click()");await there(p,row);await p.eval(`document.querySelector('${row}').click()`);await p.until(`document.querySelector('#job-sheet-title')?.textContent==='Example ${id}'`,6000);};
 const answer=async(p,choice)=>{await there(p,'[role=dialog] [data-choice]');await p.eval(`document.querySelector('[role=dialog] [data-choice=${choice}]').click()`);await p.until("!document.querySelector('[role=dialog] [data-choice]')");};
 const saved=(p,sel,v)=>p.until(`document.querySelector(${q(sel)})?.value===${q(v)}`,6000);
 const quiet=p=>p.until("!/finish editing/.test(document.querySelector('#job-save-status').textContent)",6000);
 // another record's status is saved on the page, which brings the other device's change into the page
 const mergeThroughB=async p=>{await shownRecord(p,'b');await click(p,'[data-status-set=applied]');await p.until(`__gh.json('${FILE}').find(j=>j.id==='b').status==='applied'`,6000);await click(p,'.job-detail-sheet .back-link');};
 await scenario('a note kept while another save brought in a change asks before it writes; the saved version can be kept',1440,async p=>{
  await record(p,'a');await click(p,'#jt-notes');await type(p,'#det-notes','mine');await click(p,'.job-detail-sheet .back-link');
  await elsewhere(p,FILE,"r.find(j=>j.id==='a').notes='theirs'");await mergeThroughB(p);
  await shownRecord(p,'a');assert.equal(await value(p,'#det-notes'),'mine');await press(p,'Save notes');await there(p,'[role=dialog] [data-choice]');
  assert.equal((await rec(p)).notes,'theirs');await answer(p,'theirs');await saved(p,'#det-notes','theirs');assert.equal((await rec(p)).notes,'theirs');await p.until(free,6000);await quiet(p);
 });
 await scenario('details kept over a region switch ask about the moved field only, and an untyped field follows the file',1440,async p=>{
  await record(p,'a');await click(p,'#jt-notes');await press(p,'Edit details');await type(p,'#ed-salaryRange','$mine');
  await elsewhere(p,FILE,"const a=r.find(j=>j.id==='a');a.salaryRange='$theirs';a.notes='second device'");
  await region(p,'United States');await there(p,'li.job[data-job=u]');await region(p,'Canada');await shownRecord(p,'a');
  assert.deepEqual([await value(p,'#ed-salaryRange'),await value(p,'#det-notes')],['$mine','second device']);
  await press(p,'Save changes');await answer(p,'mine');await p.until(`__gh.json('${FILE}').find(j=>j.id==='a').salaryRange==='$mine'`,6000);
  assert.equal((await rec(p)).notes,'second device');await quiet(p);
 });
 await scenario('a field nobody typed in shows the saved value and is never written back old',1440,async p=>{
  await record(p,'a');await elsewhere(p,FILE,"r.find(j=>j.id==='a').notes='theirs'");
  await click(p,'[data-status-set=applied]');await p.until(`__gh.json('${FILE}').find(j=>j.id==='a').status==='applied'`,6000);
  await click(p,'#jt-notes');await saved(p,'#det-notes','theirs');await click(p,'.job-detail-sheet .back-link');
  if(!await p.eval("!!document.querySelector('li.job[data-job=a] .job-open')"))await click(p,'[data-scope=sent]');
  await record(p,'a');await click(p,'#jt-notes');assert.equal(await value(p,'#det-notes'),'theirs');assert.equal(await asks(p),false);
  // typed and then put back: no change of his, so no question and the other device's note stays
  await type(p,'#det-notes','x');await type(p,'#det-notes','theirs');
  await press(p,'Edit details');await type(p,'#ed-salaryRange','$60k');await press(p,'Save changes');
  await p.until(`__gh.json('${FILE}').find(j=>j.id==='a').salaryRange==='$60k'`,6000);
  assert.equal((await rec(p)).notes,'theirs');assert.equal(await p.eval("!!document.querySelector('[role=dialog] [data-choice]')"),false);
 });
 await scenario('a kit answer and an outcome note kept over another kit save ask before they write',1440,async p=>{
  const kit=async id=>{await p.eval(`location.hash='#apply/${id}'`);await there(p,`.kit-page[data-kit=${id}]`);await p.eval("document.querySelectorAll('.kit-page details').forEach(d=>d.open=true)");};
  await kit('k');await type(p,'#answer-k-why-edit','first');await press(p,'Save answer');await p.until(`__gh.json('${PROGRESS}')[0]?.answers?.why==='first'`,6000);
  await type(p,'#answer-k-why-edit','mine');await type(p,'#outcome-k','declined');await type(p,'#outcome-note-k','my reason');
  await kit('m');await elsewhere(p,PROGRESS,"const k=r.find(x=>x.id==='k');k.answers.why='theirs';k.outcome='declined';k.outcomeDate='2026-01-05';k.outcomeNote='their reason'");
  await type(p,'#answer-m-why-edit','x');await press(p,'Save answer');await p.until(`__gh.json('${PROGRESS}').some(r=>r.id==='m')`,6000);
  await kit('k');assert.deepEqual([await value(p,'#answer-k-why-edit'),await value(p,'#outcome-note-k')],['mine','my reason']);
  const k=()=>p.eval(`__gh.json('${PROGRESS}').find(r=>r.id==='k')`);
  await press(p,'Save answer');await answer(p,'theirs');await saved(p,'#answer-k-why-edit','theirs');assert.equal((await k()).answers.why,'theirs');
  await click(p,'[data-save-outcome=k]');await answer(p,'mine');await p.until(`__gh.json('${PROGRESS}').find(r=>r.id==='k').outcomeNote==='my reason'`,6000);
  assert.equal((await k()).answers.why,'theirs');
 });
}finally{await browser.close();}
console.log(`Drafts browser: ${passed} passed; ${failed} failed.`);process.exitCode=failed?1:0;
