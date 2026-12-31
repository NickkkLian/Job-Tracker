// Run with HARNESS_ROOT, HARNESS_HTTP=1 and HARNESS_OFFLINE=1. Every person, employer and resume here is invented.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';

const harness = process.env.HARNESS_ROOT;
if (!harness) throw Error('Set HARNESS_ROOT to the existing app-harness');
const { launch } = await import(pathToFileURL(path.join(harness, 'cdp.mjs')));
const { testPage } = await import(pathToFileURL(path.join(harness, 'page.mjs')));
const root = fileURLToPath(new URL('../', import.meta.url)), src = f => fs.readFileSync(path.join(root, 'src', f), 'utf8');
const make = vm.runInNewContext(`${src('resumes.js')}\n${src('resumes-sample.js')}\nResumesSample.make`, { URL, encodeURIComponent, localISO: d => d.toISOString().slice(0, 10) });

const job = (id, company, role, more = {}) => ({ id, company, role, status: 'applied', dateAdded: '2026-12-20', appliedAt: '2026-12-21T19:30:00Z', location: 'Vancouver, BC', postingUrl: `https://jobs.example.com/${id}`, ...more });
const jobs = [
  job('old', 'Pine Bay Transit', 'Operations Analyst', { notes: 'They called on Tuesday.', jdText: 'Reports for the bus network.', proof: 'Receipt 1', keep: { me: true } }),
  job('talk', 'Cascade Health', 'Business Intelligence Analyst', { status: 'interviewing' }),
  job('plain', 'Maple Coast Bank', 'Client Advisor'),
  job('open', 'Clearwater Supply', 'Buyer', { status: 'interested', appliedAt: '' }),
  job('none', 'Company Without Resume', 'Clerk', { notes: 'A note of its own.' }),
];
const files = make(jobs), seed = { 'data/canada_jobs.json': jobs, 'data/resumeSections.json': [], 'data/library.json': [] }, binary = {};
for (const [p, v] of files) if (p.endsWith('.json')) seed[p] = v; else binary[p] = Buffer.from(decodeURIComponent(v.split(',')[1])).toString('base64');
const key = company => files.get('data/resumes/index.json').items.find(x => x.emp === company).k;
let made = 0;
function site({ without = [], more = {}, storage = {} } = {}) {
  const config = { owner: 'example', repo: `resumes-${process.pid}-${++made}`, token: 'fictional-only' };
  const t = testPage(root, { seed: Object.fromEntries(Object.entries({ ...seed, ...more }).filter(([p]) => !without.some(w => p.startsWith(w)))), binary,
    storage: { 'jobapp:connection': config, 'pha-config': config, 'pha-lang': 'en', 'jobapp:demo-notice-dismissed': '1', ...storage } });
  const page = fileURLToPath(new URL('index.html', pathToFileURL(t.dir + '/')));   // the switch for "no connection" has to stand before the first read
  fs.writeFileSync(page, fs.readFileSync(page, 'utf8').replace('<meta charset="utf-8">', '<meta charset="utf-8"><script>if(localStorage.getItem("test:offline"))__gh.fail=()=>"offline";</script>'));
  return t;
}
const q = JSON.stringify, text = s => `(document.querySelector(${q(s)})?.innerText||'')`;
const until = (p, s) => p.until(`document.querySelector(${q(s)})`, 12000);
const click = (p, s) => p.eval(`document.querySelector(${q(s)}).click()`);
const type = (p, s, v) => p.eval(`(()=>{const e=document.querySelector(${q(s)});Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${q(v)});e.dispatchEvent(new Event('input',{bubbles:true}))})()`);
const wide = p => p.eval('document.documentElement.scrollWidth-document.documentElement.clientWidth');
const browser = await launch();
let pass = 0, fail = 0;
async function scenario(name, url, fn, options = {}) {
  let page;
  try {
    page = await browser.open(url, { width: 1440, height: 1000, ...options });
    await fn(page);
    assert.deepEqual(page.errors, []);
    console.log('PASS ' + name); pass++;
  } catch (error) { console.error('FAIL ' + name + '\n' + error.stack); fail++; } finally { await page?.close(); }
}
const version = '#version/' + key('Pine Bay Transit'), finder = '?tab=library';

try {
  await scenario('finder: groups, search, Enter opens the version, Back keeps the search', site().url + finder, async p => {
    await until(p, '[data-row]');
    assert.match(await p.eval(text('.scopes')), /Sent\s*3\s*Not sent\s*1\s*Facts\s*5/);
    assert.equal(await p.eval(text('.grp-r h2')).then(t => t.split('\n')[0]), 'Talking');
    await type(p, '#resume-search', 'pine');
    await p.until('document.querySelectorAll("[data-row]").length===1');
    await p.until('document.querySelector(".look img")', 8000);
    await p.eval('document.querySelector("#resume-search").focus()'); await p.key('Enter');
    await until(p, '.held .pagepic img');
    assert.equal(await p.eval('location.hash'), version);
    await click(p, '.back-link'); await until(p, '#resume-search');
    assert.equal(await p.eval('document.querySelector("#resume-search").value'), 'pine');
    await type(p, '#resume-search', 'nobody'); await p.until(`${text('.find')}.includes('Nothing found')`);
    assert.deepEqual(await p.eval('__gh.log.filter(r=>r.method==="PUT"&&r.path.startsWith("data/resumes"))'), []);
  });
  await scenario('version: page, words to say now, questions, letter, and the old notes are still there', site().url + finder + version, async p => {
    await until(p, '.held .pagepic img');
    assert.equal(await p.eval('document.querySelector(".jt [aria-selected=true]").textContent'), 'What they hold');
    assert.match(await p.eval(text('.vhead')), /Pine Bay Transit[\s\S]*Received[\s\S]*They may ask[\s\S]*What did your report change/i);
    assert.match(await p.eval(text('.notes')), /Dock scheduling\s+Peak-hour truck waits fell by a fifth\s+Never say “fully automated”/);
    assert.ok(await p.eval('document.querySelectorAll(".held .pagepic i").length>0'), 'no line under the old words');
    assert.match(await p.eval(text('.letter')), /by a quarter\s*by a fifth/);
    assert.match(await p.eval(text('#jp-hold')), /They called on Tuesday\.[\s\S]*Reports for the bus network\./);
    assert.ok(await p.eval(`(()=>{const n=[...document.querySelectorAll('.note-r')].map(x=>x.getBoundingClientRect());return n.every((r,i)=>!i||r.top>=n[i-1].bottom)})()`), 'two notes lie over each other');
    await click(p, '#jt-notes'); assert.match(await p.eval(text('#jp-notes')), /What happened[\s\S]*Receipt 1/);
  });
  await scenario('the status button changes the application and nothing else', site().url + finder + version, async p => {
    await until(p, '.state-menu summary');
    assert.match(await p.eval(text('.state-menu summary')), /Waiting/);
    await click(p, '.state-menu summary'); await click(p, '[data-status-set=interviewing]');
    await p.until(`${text('.state-menu summary')}.includes('Talking')&&__gh.json('data/canada_jobs.json').find(j=>j.id==='old').status==='interviewing'`, 10000);
    const saved = await p.eval("__gh.json('data/canada_jobs.json')");
    assert.deepEqual(saved.filter(j => j.id !== 'old'), jobs.filter(j => j.id !== 'old'));
    assert.deepEqual(saved.find(j => j.id === 'old').keep, { me: true });
    assert.deepEqual(await p.eval('__gh.log.filter(r=>r.method!=="GET"&&r.path.startsWith("data/resumes"))'), []);
  });
  await scenario('Facts: one thing on every page, and from there to a version', site().url + finder, async p => {
    await until(p, '[data-scope=facts]'); await click(p, '[data-scope=facts]'); await until(p, '.thing');
    assert.match(await p.eval(text('.rz')), /Dock scheduling[\s\S]*1 in old words/);
    await p.eval("[...document.querySelectorAll('.thing')].find(a=>a.textContent.includes('Dock scheduling')).click()");
    await until(p, '.word.old .mini');
    assert.match(await p.eval(text('.fact-head')), /Say[\s\S]*Never say/);
    assert.match(await p.eval(text('.word.old')), /by a quarter\s+Say Peak-hour truck waits fell by a fifth\s+1 sent/);
    await click(p, '.word.old .mini'); await until(p, '.held .pagepic img');
    assert.match(await p.eval('location.hash'), /^#version\//);
  });
  await scenario('an application opened from Today shows its resume; one without a resume keeps its notes', site().url + '?tab=tracker', async p => {
    await until(p, 'li.job[data-job="old"] .job-open'); await click(p, 'li.job[data-job="old"] .job-open'); await until(p, '.held .pagepic img');
    assert.match(await p.eval(text('.back-link')), /All applications/);
    await click(p, '.back-link'); await until(p, 'li.job[data-job="none"] .job-open'); await click(p, 'li.job[data-job="none"] .job-open'); await until(p, '#jt-hold');
    assert.deepEqual(await p.eval("[...document.querySelectorAll('.jt [role=tab]')].map(b=>b.textContent)"), ['Interview', 'What they hold', 'Notes and details', 'Files and prompts']);
    assert.match(await p.eval(text('#jp-hold')), /A note of its own\./);
  });
  for (const [width, height] of [[390, 844], [320, 568]]) await scenario(`phone ${width}: the first question is on the first screen, nothing is cut off`, site().url + finder + version, async p => {
    await until(p, '.switch2'); await p.eval('document.fonts.ready.then(()=>1)');
    const bar = await p.eval("(document.querySelector('.bottom-nav')?.getBoundingClientRect().top)||innerHeight");
    assert.ok(await p.eval("scrollY===0&&document.querySelector('.qa dt').getBoundingClientRect().bottom") <= bar, 'the first question is below the first screen');
    assert.equal(await wide(p), 0);
    assert.match(await p.eval(text('.differs')), /Say it differently now[\s\S]*Peak-hour truck waits fell by a fifth/);
    await p.eval("[...document.querySelectorAll('.switch2 button')][2].click()"); await until(p, '.pagepic img');
    assert.equal(await wide(p), 0);
  }, { width, height, mobile: true });
  const kept = site();
  await scenario('without a connection the last copy is shown and says so', kept.url + finder, async p => {
    await until(p, '[data-row]'); await click(p, `[data-row="${key('Pine Bay Transit')}"]`); await until(p, '.held .pagepic img');
    await p.eval("new Promise(r=>setTimeout(r,400)).then(()=>localStorage.setItem('test:offline','1'))");
    await p.reload(); await until(p, '.held .pagepic img');
    assert.match(await p.eval(text('.rz-notice')), /could not be reached\. This is the copy loaded /);
    assert.match(await p.eval(text('.qas')), /What did your report change/);
    await click(p, '.back-link'); await until(p, '[data-row]');
    assert.match(await p.eval(text('.rz-notice')), /This is the copy loaded /);
    assert.equal(await p.eval("document.querySelector('[data-scope=uploads]')"), null);
    // the other pages still refuse to work on lists that were not read
    await p.eval("[...document.querySelectorAll('.desktop-nav a')].find(a=>a.textContent.includes('Today')).click()");
    await p.until("document.body.innerText.includes('read your Canada applications')", 8000);
    await p.eval("[...document.querySelectorAll('.desktop-nav a')].find(a=>a.textContent.includes('Papers')).click()");
    await p.eval("[...document.querySelectorAll('a,button')].find(a=>a.textContent.trim()==='Resumes').click()"); await until(p, '.rz-notice button');
    assert.deepEqual(await p.eval('__gh.log.filter(r=>r.method!=="GET")'), []);
    // the connection is back: Retry reads the applications too
    await p.eval("localStorage.removeItem('test:offline');__gh.fail=null");   // the scenarios share one browser storage
    await click(p, '.rz-notice button'); await p.until("!document.querySelector('.rz-notice')&&document.querySelector('.grp-r h2')?.innerText.startsWith('Talking')", 8000);
  });
  await scenario('uploaded resumes are offered only after they were read', site({ more: { 'data/library.json': [{ id: 'up', name: 'Old upload', tags: [], content: 'Text' }] } }).url + finder, async p => {
    await until(p, '[data-scope=uploads]'); await click(p, '[data-scope=uploads]');
    await p.until("document.body.innerText.includes('Old upload')", 5000);
  });
  await scenario('without resume files the list of uploaded resumes stands there as before', site({ without: ['data/resumes'], more: { 'data/library.json': [{ id: 'up', name: 'Old upload', tags: [], content: 'Text' }] } }).url + finder, async p => {
    await p.until("document.body.innerText.includes('Old upload')", 10000);
    assert.equal(await p.eval("document.querySelector('.scopes [data-scope=sent]')"), null);
  });
  await scenario('demo: invented resumes, no request leaves', site().url + '?demo=1&tab=library', async p => {
    await until(p, '[data-row]'); await click(p, '[data-row]'); await until(p, '.pagepic img');
    assert.deepEqual(await p.eval('__gh.log.length'), 0);
  });
  await scenario('Chinese labels', site().url + finder + version, async p => {
    await until(p, '.held .pagepic img');
    await p.click('#suite-language-toggle'); await p.until("document.querySelector('.jt').innerText.includes('他们手里的')");
    assert.match(await p.eval(text('.vhead')), /已送达[\s\S]*他们可能会问/); assert.match(await p.eval(text('.jt')), /他们手里的/);
  });
} finally { await browser.close(); }
console.log(`${pass} pass, ${fail} fail`);
process.exitCode = fail ? 1 : 0;
