// The Today page: what the three optional fields (prepared, need, hold) do, that no edit loses them or any
// field this app does not know, and that a long history folds. Invented records only.
//   HARNESS_ROOT=/path/to/app-harness HARNESS_HTTP=1 HARNESS_OFFLINE=1 TMPDIR=/path/to/tmp node test/today.browser.mjs
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL,fileURLToPath} from 'node:url';
const harness=process.env.HARNESS_ROOT;if(!harness)throw Error('Set HARNESS_ROOT to the existing app-harness');
const {launch}=await import(pathToFileURL(path.join(harness,'cdp.mjs')));
const {testPage}=await import(pathToFileURL(path.join(harness,'page.mjs')));
const root=fileURLToPath(new URL('../',import.meta.url)),FILE='data/canada_jobs.json';
const at=n=>{const d=new Date(Date.now()-n*864e5);d.setHours(12,0,0,0);return d.toISOString();};
const day=n=>{const d=new Date(Date.now()-n*864e5);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
const job=(id,extra)=>({id,dateAdded:at(3),status:'interested',priority:'T1',company:`Example ${id}`,role:'Office Coordinator',location:'Vancouver, BC',notes:'',...extra});
const jobs=[
 job('ready',{prepared:day(1),need:'ready',applicationDeadline:day(-9),toolNote:{kept:[1,2]},salaryRange:'$50k'}),
 job('account',{prepared:day(1),need:'account',applicationDeadline:day(-3),postingUrl:'https://example.com/careers'}),
 job('odd',{prepared:day(1),need:'something-new'}),
 job('held',{prepared:day(1),need:'account',hold:'Pays under the floor'}),
 job('saved',{}),
 job('was-ready',{status:'applied',appliedAt:at(1),prepared:day(2),need:'account',hold:'old reason'}),
 ...Array.from({length:260},(_,i)=>job(`sent${i}`,{status:'applied',appliedAt:at(2+Math.floor(i/5))}))];
// Each scenario has its own made-up repository: the copies share one origin, and the app keeps a copy of an edit that
// GitHub had not acknowledged when a page closed (assets/unsaved-copy.js), which would otherwise reach the next one.
let made=0;const settings=()=>{const c={owner:'o',repo:`fixture-${process.pid}-${++made}`,token:'fictional-only'};return {'pha-config':c,'jobapp:connection':c,'pha-lang':'en'};};
const browser=await launch();let passed=0,failed=0;
async function scenario(name,fn,extra={}){let p;try{
 const f=testPage(root,{seed:{[FILE]:jobs,'data/resumeSections.json':[],'data/library.json':[],...extra},storage:settings()});
 const html=path.join(f.dir,'index.html');fs.writeFileSync(html,fs.readFileSync(html,'utf8').replace('<head>','<head><meta name="settings-host" content="same-origin-v1"><meta name="settings-manager" content="/?app=Job-Tracker#keys-and-connections"><script>localStorage.clear()</script>'));
 p=await browser.open(f.url+'?tab=tracker',{width:1440,height:900});await p.until("document.querySelectorAll('.job-open').length>0",15000);
 await fn(p);assert.deepEqual(p.errors,[]);console.log('PASS '+name);passed++;
}catch(e){console.log('FAIL '+name+': '+e.stack);failed++;}finally{await p?.close();}}
const count=(p,scope)=>p.eval(`Number(document.querySelector('[data-scope=${scope}] span').textContent)`);
const open=async(p,scope)=>{await p.click(`[data-scope=${scope}]`);await p.until(`document.querySelector('.application-list').dataset.scope==='${scope}'`);};
const ids=p=>p.eval("[...document.querySelectorAll('.application-list li.job')].map(e=>e.dataset.job).sort()");
const stored=(p,id)=>p.eval(`__gh.json('${FILE}').find(j=>j.id==='${id}')`);
const writes=p=>p.eval("__gh.log.filter(r=>['PUT','PATCH','POST','DELETE'].includes(r.method)).length");
try{
 await scenario('the three fields sort records into the four groups and opening the page writes nothing',async p=>{
  assert.deepEqual([await count(p,'sent'),await count(p,'wait'),await count(p,'hold'),await count(p,'saved')],[261,3,1,1]);
  await open(p,'wait');assert.deepEqual(await ids(p),['account','odd','ready']);
  const text=await p.eval("document.querySelector('.application-list').textContent");
  assert.match(text,/Needs an account/);assert.match(text,/Needs your check/);assert.match(text,/Ready to send/);
  await open(p,'hold');assert.deepEqual(await ids(p),['held']);assert.match(await p.eval("document.querySelector('.application-list').textContent"),/Pays under the floor/);
  await open(p,'saved');assert.deepEqual(await ids(p),['saved']);
  // the sheet holds only what needs the person: not the ready, held or already sent ones
  const sheet=await p.eval("document.querySelector('.sheet').textContent");
  assert.match(sheet,/Example account/);assert.doesNotMatch(sheet,/Example (held|was-ready|ready)\b/);
  assert.equal(await writes(p),0);
 });
 await scenario('a long history shows its first rows, so the end of the page is near; the rest opens on request',async p=>{
  const rows=()=>p.eval("document.querySelectorAll('.application-list li.job').length"),screens=()=>p.eval('document.scrollingElement.scrollHeight/innerHeight');
  assert.equal(await rows(),25);assert.ok(await screens()<3,`the page is ${await screens()} screens long`);
  assert.equal(await count(p,'sent'),261,'the count stays the count of all');
  await p.click('[data-more=step]');await p.until("document.querySelectorAll('.application-list li.job').length===65");
  await p.until("[...document.querySelectorAll('.application-list .job-open')].indexOf(document.activeElement)===25");   // the focus is on the first new row
  await p.click('[data-more=all]');await p.until("document.querySelectorAll('.application-list li.job').length===261");
  assert.equal(await p.eval("!!document.querySelector('.more-rows')"),false,'nothing is left to show');
  await p.click('.toolbar .seg button:last-child');await p.until("document.querySelectorAll('.application-list li.job').length===25");   // another order starts at its first rows
 });
 await scenario('a picked day, a search and a folded day reach records that are not shown yet',async p=>{
  const last=await p.eval("document.querySelector('.days button').getAttribute('aria-label')");
  await p.click('.days button');await p.until("document.querySelectorAll('.application-list li.job').length>25");
  const group=await p.eval("[...document.querySelectorAll('.application-list .grp')].at(-1).querySelectorAll('li.job').length");assert.ok(group>0,last);
  await p.eval("(()=>{const i=document.querySelector('#trk-search');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'sent259');i.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await p.until("document.querySelectorAll('.application-list li.job').length===1");assert.deepEqual(await ids(p),['sent259']);
  await p.eval("(()=>{const i=document.querySelector('#trk-search');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(i,'');i.dispatchEvent(new Event('input',{bubbles:true}));})()");
  await p.until("document.querySelectorAll('.application-list li.job').length===25");
  await p.click('.application-list .gh');await p.until("document.querySelector('.application-list .gh').getAttribute('aria-expanded')==='false'");
  assert.equal(await p.eval("document.querySelectorAll('.application-list li.job').length"),25,'a folded day makes room for the next one');
 });
 await scenario('marking sent keeps every field, and the record then counts as sent',async p=>{
  await open(p,'wait');await p.click('li.job[data-job=ready] .job-open');await p.until("document.querySelector('.job-detail-sheet')");
  await p.click('.job-detail-sheet .acts .btn');
  await p.until(`__gh.json('${FILE}').find(j=>j.id==='ready').status==='applied'`,6000);
  const j=await stored(p,'ready');
  assert.deepEqual(j.toolNote,{kept:[1,2]});assert.equal(j.prepared,day(1));assert.equal(j.need,'ready');assert.ok(j.appliedAt);
  await p.click('.job-detail-sheet .back-link');await p.until("document.querySelector('.application-list')");
  assert.deepEqual([await count(p,'sent'),await count(p,'wait')],[262,2]);
 });
 await scenario('editing the details keeps the fields the form does not show',async p=>{
  await open(p,'wait');await p.click('li.job[data-job=ready] .job-open');await p.until("document.querySelector('.job-detail-sheet')");
  await p.click('#jt-notes');await p.eval("[...document.querySelectorAll('#jp-notes button')].find(b=>b.textContent==='Edit details').click()");
  await p.until("document.querySelector('#edit-h')");
  await p.eval(`(()=>{const e=[...document.querySelectorAll('#jp-notes input')].find(i=>i.value==='$50k');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'$58k');e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await p.eval("[...document.querySelectorAll('#jp-notes button')].find(b=>b.textContent==='Save changes').click()");
  await p.until(`__gh.json('${FILE}').find(j=>j.id==='ready').salaryRange==='$58k'`,6000);
  const j=await stored(p,'ready');
  assert.deepEqual(j.toolNote,{kept:[1,2]});assert.equal(j.prepared,day(1));assert.equal(j.need,'ready');assert.equal(j.status,'interested');
 });
 await scenario('phone, both themes and Chinese: no sideways scroll and 16px text fields',async p=>{
  for(const width of [390,1230,1920]){await p.size(width,900);assert.ok(await p.eval('document.documentElement.scrollWidth<=innerWidth'),'overflow at '+width);}
  await p.size(390,844);await p.click('#suite-theme-toggle');await p.click('#suite-language-toggle');
  await p.until("/件事/.test(document.querySelector('.sheet h1').textContent)");
  assert.ok(await p.eval('document.documentElement.scrollWidth<=innerWidth'));
  assert.ok(await p.eval("parseFloat(getComputedStyle(document.querySelector('#trk-search')).fontSize)>=16"));
 });
 // applications that exist only as a sent kit, next to one whose kit is linked to a record
 const kit=(id,jobRef)=>({id,company:`Kit ${id}`,role:'File Clerk',postingUrl:'https://example.com/job',resume:{path:`data/apply-kits/${id}/resume.pdf`},answers:[],steps:[],actions:[],...(jobRef?{jobRef}:{})});
 const sent=(id,ago,extra={})=>({id,appliedAt:at(ago),appliedDate:day(ago),...extra});
 const kits=[kit('linked',{region:'canada',id:'saved'}),kit('waiting'),kit('declined'),kit('unsent'),kit('elsewhere',{region:'australia',id:'x'})];
 const progress=[sent('linked',2),sent('waiting',2),sent('declined',5,{outcome:'declined',outcomeDate:day(1),outcomeNote:''}),sent('elsewhere',2)];
 await scenario('a sent kit without a record counts as sent once, on Today and on Numbers, and nothing is written',async p=>{
  await p.until("document.querySelector('li.job[data-job=kit-waiting]')",8000);
  // 261 records already sent, the record its linked kit marks as sent, and two kits that have no record
  assert.deepEqual([await count(p,'sent'),await count(p,'saved'),await count(p,'wait'),await count(p,'hold')],[264,0,3,1]);
  const shown=await ids(p);
  for(const id of ['saved','kit-waiting','kit-declined'])assert.equal(shown.filter(x=>x===id).length,1,id);
  for(const id of ['kit-linked','kit-unsent','kit-elsewhere'])assert.ok(!shown.includes(id),id);
  const cell=(id,c)=>p.eval(`document.querySelector('li.job[data-job=${id}] .${c}').textContent`);
  assert.deepEqual([await cell('kit-waiting','when'),await cell('kit-waiting','stand'),await cell('kit-declined','stand')],['','Waiting','Closed']);
  assert.equal(await p.eval("document.querySelectorAll('li.job[data-job^=kit-] .job-move').length"),0);
  // its day: five records, the linked record and the kit
  assert.match(await p.eval(`document.querySelector('[data-group="${day(2)}"] .gh .n').textContent`),/^7 sent/);
  assert.ok((await p.eval("[...document.querySelectorAll('.days button')].map(b=>b.getAttribute('aria-label'))")).some(l=>l.endsWith(': 7 sent')));
  await p.eval("[...document.querySelectorAll('.toolbar .seg button')].find(b=>b.textContent==='A–Z').click()");
  await p.click('[data-more=all]');await p.until("document.querySelector('[data-group=azK] li.job[data-job=kit-declined]')");
  await p.eval(`(()=>{const e=document.querySelector('#trk-search');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'kit waiting');e.dispatchEvent(new Event('input',{bubbles:true}));})()`);
  await p.until("document.querySelectorAll('.application-list li.job').length===1");
  await p.click('li.job[data-job=kit-waiting] .job-open');await p.until("location.hash==='#apply/waiting'&&document.querySelector('.kit-desk')");
  // the same month, counted on the numbers page
  const now=new Date(),inMonth=v=>new Date(v).getFullYear()===now.getFullYear()&&new Date(v).getMonth()===now.getMonth();
  const expected=[...jobs.filter(j=>j.status!=='interested').map(j=>j.appliedAt),at(2),at(2),at(5)].filter(inMonth).length;
  await p.eval("location.hash='';[...document.querySelectorAll('a[href]')].find(a=>a.getAttribute('href')==='?tab=insights').click()");
  await p.until("document.querySelector('.month-figures')");
  assert.equal(await p.eval("Number(document.querySelector('.month-figures b').textContent)"),expected);
  assert.match(await p.eval("document.querySelector('#pipe-eq').textContent"),/^264 applications =/);
  assert.equal(await p.eval("[...document.querySelectorAll('.stand-list b')].reduce((sum,b)=>sum+Number(b.textContent),0)"),264,'the counts under the bar add up to the applications');
  assert.equal(await writes(p),0);
 },{'data/apply-kits.json':kits,'data/apply-kit-progress.json':progress});
 // 2026-12-26: a sent kit with no record was listed in every country, and the menu counted saved jobs where the page counts sent ones
 await scenario('each country lists its own applications, and the menu, Today and Numbers say the same number',async p=>{
  const menu=()=>p.eval("Object.fromEntries([...document.querySelectorAll('.region-menu [role=menuitem]')].map(b=>[b.firstChild.textContent,b.querySelector('span').textContent]))");
  const pick=async name=>{await p.click('.region-menu summary');await p.until("!document.querySelector('.region-menu').textContent.includes('…')",8000);
   const shown=await menu();await p.eval(`[...document.querySelectorAll('.region-menu [role=menuitem]')].find(b=>b.firstChild.textContent===${JSON.stringify(name)}).click()`);return shown;};
  await p.until("document.querySelector('li.job[data-job=kit-waiting]')",8000);
  // 'odd' waits: its linked kit was withdrawn before anything was sent
  assert.deepEqual([await count(p,'sent'),await count(p,'wait')],[264,3]);
  const shown=await pick('Mainland China');
  assert.deepEqual([shown.Canada,shown['Mainland China'],shown.Australia,shown.Japan],['264','2','1','0']);
  await p.until("document.querySelector('li.job[data-job=cn1]')",8000);
  assert.deepEqual([...await ids(p)].sort(),['cn1','cn2']);
  assert.deepEqual([await count(p,'sent'),await count(p,'saved')],[2,1]);
  await p.eval("[...document.querySelectorAll('a[href]')].find(a=>a.getAttribute('href')==='?tab=insights').click()");
  await p.until("document.querySelector('#pipe-eq')");
  assert.match(await p.eval("document.querySelector('#pipe-eq').textContent"),/^2 applications =/);
  assert.equal(await p.eval("[...document.querySelectorAll('.stand-list b')].reduce((sum,b)=>sum+Number(b.textContent),0)"),2,'the counts under the bar add up to the applications');
  assert.equal(await writes(p),0);
 },{'data/apply-kits.json':[...kits,kit('gone',{region:'canada',id:'odd'})],'data/apply-kit-progress.json':[...progress,{id:'gone',outcome:'withdrawn',outcomeDate:day(3),outcomeNote:''}],'data/china_jobs.json':[
  {id:'cn1',company:'Example Bank',role:'Analyst',status:'rejected',dateAdded:at(9)},{id:'cn2',company:'Example Soft',role:'Tester',status:'offered',dateAdded:at(8)},{id:'cn3',company:'Example Shop',role:'Clerk',status:'interested',dateAdded:at(7)}]});
 await scenario('the bar and the table name the same states in the same order with the same counts, in both languages',async p=>{
  await p.eval("[...document.querySelectorAll('a[href]')].find(a=>a.getAttribute('href')==='?tab=insights').click()");
  await p.until("document.querySelector('.stand-list')");
  const view=n=>p.eval(`document.querySelectorAll('.insights-view .ch-head .seg button')[${n}].click()`);
  for(const words of [['No reply yet','Talking','Offer','Working','Closed after interview','Closed'],['未回复','沟通中','Offer','在职','面试后结束','已结束']]){
   const bar=await p.eval("[...document.querySelectorAll('.stand-list li')].map(l=>[l.querySelector('span').textContent,l.querySelector('b').textContent])");
   // every label is one of the six words, in their order (a rare state with nothing in it is not listed)
   const at=bar.map(r=>words.indexOf(r[0]==='Offers'?'Offer':r[0]));
   assert.ok(bar.length>=3&&at.every((n,i)=>n>=0&&(!i||n>at[i-1])),JSON.stringify(bar));
   await view(1);await p.until("document.querySelector('.tablewrap tbody')");
   const rows=await p.eval("[...document.querySelectorAll('.tablewrap tbody tr')].map(r=>[r.cells[0].textContent,r.cells[1].textContent])");
   assert.deepEqual(rows.slice(1),bar,'after the total, the table is the bar row for row');
   assert.equal(Number(rows[0][1]),bar.reduce((sum,r)=>sum+Number(r[1]),0));
   await view(0);await p.until("document.querySelector('.stand-list')");
   if(words[0]==='No reply yet'){await p.click('.topbar [data-suite-entry=language], .topbar [aria-label*="中文"], .topbar [aria-label*="anguage"]');await p.until("document.querySelector('.stand-list span').textContent==='未回复'");}
  }
 });
 // 2027-01-01: a saved job went on saying "Has a closing date" after that date had passed
 await scenario('an unsent job says when its closing date has passed; the day itself, free text and sent ones do not',async p=>{
  const stand=id=>p.eval(`document.querySelector('li.job[data-job=${id}] .stand').textContent`);
  const sent=await stand('gone-sent');assert.doesNotMatch(sent,/Closing/);
  await open(p,'saved');
  assert.deepEqual([await stand('gone'),await stand('last-day'),await stand('words')],['Closing date passed','Has a closing date','Has a closing date']);
  await open(p,'hold');assert.equal(await stand('gone-held'),'Closing date passed. Doubtful advert.');
  await open(p,'wait');assert.equal(await stand('gone-ready'),'Closing date passed. Ready to send');
  assert.equal(await writes(p),0);
 },{[FILE]:[job('gone',{applicationDeadline:day(1)}),job('last-day',{applicationDeadline:day(0)}),job('words',{applicationDeadline:'January 15'}),
  job('gone-held',{applicationDeadline:day(1),hold:'Doubtful advert.'}),job('gone-ready',{applicationDeadline:day(1),prepared:day(3),need:'ready'}),job('gone-sent',{applicationDeadline:day(1),status:'applied',appliedAt:at(2)})]});
}finally{await browser.close();}
console.log(`Today browser: ${passed} passed; ${failed} failed.`);process.exitCode=failed?1:0;
