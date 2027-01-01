// Run with HARNESS_ROOT, HARNESS_HTTP=1 and HARNESS_OFFLINE=1. Set INTERVIEWS_SHOTS to capture the design matrix.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import vm from 'node:vm';

const harness = process.env.HARNESS_ROOT;
if (!harness) throw Error('Set HARNESS_ROOT to the existing app-harness');
const { launch } = await import(pathToFileURL(path.join(harness, 'cdp.mjs')));
const { testPage } = await import(pathToFileURL(path.join(harness, 'page.mjs')));
const root = fileURLToPath(new URL('../', import.meta.url));
const designShots = new URL('../../design/shots/', import.meta.url);
const sample = vm.runInNewContext(fs.readFileSync(path.join(root, 'src/interviews-sample.js'), 'utf8') + '\nInterviewsSample.rows');
const bank = 'data/interview-bank.json', practice = 'data/interview-practice.json', jobsFile = 'data/canada_jobs.json';
const fixture = {
  id: 'iv-job', status: 'interviewing', company: 'Example Bank', role: 'Client Advisor', dateAdded: '2026-12-20',
  appliedAt: '2026-12-22T11:00:00Z', notes: 'An invented interview.', unknown: { keep: true },
};
const bankDoc = { version: 1, made: '2026-12-30', rows: sample.map(row => ({
  ...row, sources: [{ url: 'https://example.com/interview', evidence: row.id === 'conflict' ? 'candidate' : 'guide', date: '2026-06' }],
})) };
const clean = { version: 1, apps: {}, marks: {}, answers: {} };
const quote = JSON.stringify;
let made = 0;
function privatePage(options = {}) {
  const config = { owner: 'example', repo: `interviews-${process.pid}-${++made}`, token: 'fictional-only' };
  return testPage(root, {
    seed: { [jobsFile]: [fixture], 'data/resumeSections.json': [], 'data/library.json': [], ...options.seed },
    storage: { 'jobapp:connection': config, 'pha-config': config, 'pha-lang': 'en', 'jobapp:demo-notice-dismissed': '1' },
    big: options.big,
  });
}
const until = (page, selector) => page.until(`document.querySelector(${quote(selector)})`, 10000);
const click = (page, selector) => page.eval(`document.querySelector(${quote(selector)}).click()`);
const action = (page, label) => page.eval(`[...document.querySelectorAll('button')].find(b=>b.checkVisibility()&&b.textContent.trim()===${quote(label)}).click()`);
const set = (page, selector, value) => page.eval(`(() => {
  const el = document.querySelector(${quote(selector)});
  Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value').set.call(el, ${quote(value)});
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', {bubbles:true}));
})()`);
const readPath = (page, file) => page.eval(`__gh.json(${quote(file)})`);
const edits = file => `__gh.puts(${quote(file)})`;
const size = '#jp-interview select[aria-label="Size of employer"]';
const industry = '#jp-interview select[aria-label="Kind of employer"]';
const wideJobs = '?tab=interviews#application/iv-job';
const ready = '[data-interviews="application"] .iv-panel .pick';
const browser = await launch();
let pass = 0, fail = 0;

async function scenario(name, url, fn, options = {}) {
  let page;
  try {
    page = await browser.open(url, { width: 1440, height: 900, ...options });
    await fn(page);
    assert.deepEqual(page.errors, []);
    console.log('PASS ' + name);
    pass++;
  } catch (error) {
    console.error('FAIL ' + name + '\n' + error.stack);
    fail++;
  } finally {
    await page?.close();
  }
}

async function reveal(page) {
  await until(page, '[data-interviews="question"]');
  await action(page, 'Show a good answer');
  await until(page, '#iv-my-answer');
}

try {
  const eager = privatePage({ seed: { [bank]: bankDoc }, big: [bank] });
  await scenario('Today reads the dates of interviews only, never the question bank; Interview uses the blob and first save creates practice only', eager.url + '?tab=tracker', async page => {
    await until(page, 'li.job[data-job="iv-job"] .job-open');
    // the record is in talks, so the page asks once for its interview date; the large question bank waits for the Interview tab
    const reads = () => page.eval('__gh.log.filter(r=>r.path.startsWith("data/interview-")).map(r=>r.method+" "+r.path)');
    await page.until('__gh.log.some(r=>r.path.startsWith("data/interview-"))');
    assert.deepEqual(await reads(), [`GET ${practice}`]);
    await click(page, 'li.job[data-job="iv-job"] .job-open');
    await until(page, '#jt-interview');
    assert.equal(await page.eval('document.querySelector(".jt [role=tab]").id'), 'jt-interview');
    assert.deepEqual(await reads(), [`GET ${practice}`]);
    await click(page, '#jt-interview');
    await until(page, size);
    await page.until(`__gh.log.some(r=>r.method==="GET-BLOB"&&r.path.startsWith(${quote(bank)}))`);
    assert.equal(await page.eval(`document.querySelector(${quote(industry)}).value`), 'banking');
    assert.equal(await page.eval(`document.querySelector(${quote(size)}).value`), '');
    assert.equal(await readPath(page, practice), null);
    await set(page, size, 'large');
    await page.until(`__gh.json(${quote(practice)})?.apps["iv-job"].size==="large"`);
    assert.equal((await page.eval(edits(practice)))[0].status, 201);
    assert.deepEqual(await readPath(page, jobsFile), [fixture]);
    await page.click('#jt-notes');
    await page.key('Home');
    assert.equal(await page.eval('document.activeElement.id'), 'jt-interview');
    assert.equal(await page.eval(`__gh.log.filter(r=>r.method==="GET"&&r.path===${quote(bank)}).length`), 1);
  });

  const missing = privatePage();
  await scenario('a missing bank, a failed read and Retry are distinct', missing.url + '?tab=interviews', async page => {
    await page.until('document.querySelector(".records [role=alert]")?.textContent.includes("missing")');
    await page.eval(`__gh.put(${quote(bank)},${quote(bankDoc)}); __gh.fail=(method,p)=>method==="GET"&&p===${quote(bank)}?500:0`);
    await click(page, '.records .iv-read button');
    await page.until('document.querySelector(".records [role=alert]")?.textContent.includes("Couldn’t read")');
    await page.eval('__gh.fail=null');
    await click(page, '.records .iv-read button');
    await until(page, '#iv-search');
    assert.equal(await page.eval(edits(practice) + '.length'), 0);
  });

  const merge = privatePage({ seed: { [bank]: bankDoc, [practice]: { ...clean, extras: ['keep'] } } });
  await scenario('two edits merge by entry and field, and a round saves its answer and mark', merge.url + wideJobs, async page => {
    await until(page, ready);
    await page.eval(`__gh.outside(${quote(practice)}, d=>{d.apps["iv-job"]={how:"video",future:"keep"};d.marks.remote={mark:"good"};})`);
    await set(page, size, 'large');
    await page.until(`__gh.json(${quote(practice)})?.apps["iv-job"].size==="large"`);
    assert.deepEqual((await readPath(page, practice)).apps['iv-job'], { how: 'video', future: 'keep', size: 'large' });
    await page.until('document.querySelector(".meet p")?.textContent.includes("Video")');
    await click(page, '.meet a.btn');
    await reveal(page);
    await set(page, '#iv-my-answer', 'A fictional practice answer.');
    await action(page, 'Again');
    await page.until(`Object.values(__gh.json(${quote(practice)}).answers).some(a=>a.text==="A fictional practice answer.")`);
    await page.until(`Object.values(__gh.json(${quote(practice)}).marks).some(a=>a.mark==="again")`);
    const saved = await readPath(page, practice);
    assert.deepEqual(saved.extras, ['keep']);
    assert.equal(saved.marks.remote.mark, 'good');
    assert.ok((await page.eval(edits(practice))).some(write => write.status === 409));
    assert.deepEqual(await readPath(page, jobsFile), [fixture]);
  });

  const recovery = privatePage({ seed: { [bank]: bankDoc } });
  await scenario('a failed first write stays in the header and is recovered after reloading', recovery.url + wideJobs, async page => {
    await until(page, ready);
    await page.eval(`__gh.fail=(method,p)=>method==="PUT"&&p===${quote(practice)}?500:0`);
    await set(page, size, 'large');
    await page.until(`${edits(practice)}.some(write=>write.status===500)`);
    await page.until('document.querySelector("#job-save-status").textContent.includes("Retry")');
    assert.equal(await readPath(page, practice), null);
    await page.reload();
    await until(page, ready);
    await page.until(`__gh.json(${quote(practice)})?.apps["iv-job"].size==="large"`);
    assert.equal(await page.eval(`document.querySelector(${quote(size)}).value`), 'large');
  });

  const phone = privatePage({ seed: { [bank]: bankDoc } });
  await scenario('phone search keeps its focused field and results visible and shows measured source language', phone.url + '?tab=interviews', async page => {
    await until(page, '#iv-search');
    await page.click('#iv-search');
    await page.type('conflict');
    await until(page, '#iv-results .q');
    assert.match(await page.eval('document.querySelector("#iv-results .iv-source a").textContent'), /candidate’s own report, 2026/);
    await page.eval('scrollBy(0,100)');
    assert.ok(await page.eval(`(() => {
      const el=document.querySelector('#iv-search'), field=el.getBoundingClientRect(), result=document.querySelector('#iv-results .q').getBoundingClientRect();
      const header=document.querySelector('.topbar').getBoundingClientRect();
      return el===document.activeElement && field.top>=header.bottom-1 && field.bottom<innerHeight && result.bottom>field.bottom;
    })()`));
    assert.ok(await page.eval('document.documentElement.scrollWidth<=innerWidth'));
    await click(page, '#suite-theme-toggle');
    await click(page, '#suite-language-toggle');
    await page.until('document.documentElement.lang.startsWith("zh")');
    assert.match(await page.eval('document.querySelector(".bottom-nav [aria-current]").textContent'), /面试/);
    assert.ok(await page.eval('document.documentElement.scrollWidth<=innerWidth'));
    await click(page, '#suite-language-toggle');   // the pages after this one share the browser's language and theme
    await click(page, '#suite-theme-toggle');
    await page.until('document.documentElement.lang.startsWith("en")');
  }, { width: 320, height: 610 });

  const demo = testPage(root, { storage: { 'pha-lang': 'en', 'jobapp:demo-notice-dismissed': '1' } });
  await scenario('demo starts offline, times a question, pauses, puts Again first, and ends with a repeat action', demo.url + '?demo=1&tab=interviews', async page => {
    await until(page, '.sheet .now-card a.btn');
    await click(page, '.sheet .now-card a.btn');
    await until(page, '.clock');
    await page.until('document.querySelector(".clock time").textContent!=="0:00"');
    await click(page, '.clock');
    await page.until('document.querySelector(".clock").getAttribute("aria-label")==="Resume timer"');
    const first = await page.eval('document.querySelector(".ask h1").textContent');
    await reveal(page);
    await action(page, 'Again');
    while (await page.eval('!!document.querySelector("[data-interviews=question]")')) {
      await reveal(page);
      await action(page, 'Good');
      await page.until('document.querySelector("[data-interviews=question],[data-interviews=done]")');
    }
    await until(page, '[data-interviews="done"]');
    assert.match(await page.eval('document.querySelector(".ask h1").textContent'), /1 to say again/);
    await action(page, 'Say the 1 again');
    assert.equal(await page.eval('document.querySelector(".ask h1").textContent'), first);
    assert.deepEqual(await page.eval('__gh.log'), []);
    assert.deepEqual(await page.eval('performance.getEntriesByType("resource").filter(r=>new URL(r.name).origin!==location.origin).map(r=>r.name)'), []);
  });

  const shots = process.env.INTERVIEWS_SHOTS;
  if (shots) {
    fs.mkdirSync(shots, { recursive: true });
    const names = fs.readdirSync(designShots).filter(name => name.endsWith('.png')).sort();
    for (const name of names) {
      const [, screen, width, theme] = /^(.+)-(\d+)-(light|dark)\.png$/.exec(name);
      const phone = width === '390';
      const storage = { 'pha-lang': 'en', 'pha-theme': theme, 'jobapp:demo-notice-dismissed': '1' };
      const page = testPage(root, { storage });
      const url = page.url + '?demo=1&tab=interviews';
      const target = screen.startsWith('a2') ? '#application/demo-waiting-0' : screen.startsWith('b') ? '#practise/demo-waiting-0'
        : screen.startsWith('c1') ? '#employer/banking' : '';
      await scenario(name, url + target, async view => {
        if (screen.startsWith('a1')) await until(view, '#iv-search');
        if (screen.startsWith('a2')) await until(view, '#jp-interview .steps');
        if (screen.startsWith('b1')) await until(view, '.clock');
        if (screen.startsWith('b2')) await reveal(view);
        if (screen.startsWith('b3')) {
          for (let n = 0; await view.eval('!document.querySelector("[data-interviews=done]")'); n++) {
            await reveal(view);
            await action(view, n % 4 === 1 ? 'Again' : 'Good');
          }
        }
        if (screen.startsWith('c1')) {
          await until(view, '.kind-grid');
          await action(view, 'Large');
          await click(view, '.kind-grid .q');
        }
        if (screen.startsWith('c2')) {
          await until(view, '#iv-search');
          await view.click('#iv-search');
          await view.type('conflict');
          await until(view, '#iv-results .q');
        }
        if (/^(a2|b2|c1)/.test(screen)) {
          const height = await view.eval('document.documentElement.scrollHeight');
          await view.size(Number(width), height);
          await view.eval('scrollTo(0,0)');
        }
        assert.ok(await view.eval('document.documentElement.scrollWidth<=innerWidth'));
        await view.eval('document.fonts.ready.then(()=>true)');
        await view.shot(path.join(shots, name));
      }, { width: Number(width), height: phone ? 844 : 900, colorScheme: theme });
    }
  }
} finally {
  await browser.close();
}
console.log(`Interviews browser: ${pass} passed; ${fail} failed.`);
process.exitCode = fail ? 1 : 0;
