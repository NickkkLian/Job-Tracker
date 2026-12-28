// Edits survive a closed page, a save whose answer got lost, and a connection that never answers. The page's own code in a
// stand-in page: SafeMerge from the template, reading and saving from app.jsx, made-up data, no network.
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
const text = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const html = text('src/index.template.html'), app = text('src/app.jsx');
const library = html.slice(html.indexOf('const SafeMerge ='), html.indexOf('/*__APP_JS__*/'));
const io = app.slice(app.indexOf('const shaCache = {};'), app.indexOf('// Tests the given token and repository'));
const copy = v => JSON.parse(JSON.stringify(v)), PATH = 'data/canada_jobs.json';

/** The name git gives a version, as it comes with the file when it is read. */
const gitName = body => createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex');
/** One open page. device: the edits kept in this browser; file: what GitHub holds; answer(n): what happens to save number n. */
function page(device, file, answer, path = PATH) {
  let puts = 0;
  const json = path.endsWith('.json'), encode = v => (json ? JSON.stringify(v) : v), decode = t => (json ? JSON.parse(t) : t);
  const reply = (status, body) => new Response(JSON.stringify(body), { status }), sha = () => (file.savedAs?.[file.version] ?? 's' + file.version);
  const fetch = async (url, init = {}) => {
    if (init.method !== 'PUT') return reply(200, { content: Buffer.from(encode(file.jobs)).toString('base64'), sha: sha(), size: 1 });
    const body = JSON.parse(init.body), how = answer?.(++puts) || '';
    if (how === 'never arrives') throw new TypeError('Failed to fetch');
    if (body.sha !== sha()) return reply(409, { message: 'does not match' });
    const bytes = Buffer.from(body.content, 'base64'); file.jobs = decode(bytes.toString('utf8')); file.version++; (file.savedAs ??= {})[file.version] = gitName(bytes);
    if (how === 'answer lost') throw new TypeError('Failed to fetch');
    return reply(200, { content: { sha: sha() } });
  };
  const c = vm.createContext({ console, Date, Map, Set, Promise, JSON, Response, Error, TypeError, URL, fetch, structuredClone, btoa, atob, escape, unescape, encodeURIComponent, decodeURIComponent, TextEncoder, Uint8Array, crypto: webcrypto,
    DEMO: false, jobSourcePaused: false, jobConnection: { owner: 'o', repo: 'r', token: 'made-up' }, jobLatestWrites: new Map(), jobFailedPaths: new Set(),
    jobSaveStatus: { pending: () => 1, start: () => 1, succeed() {}, fail() {} }, HubSettingsRuntime: { track: f => f(), fileRead() {} },
    PATHS: { resumeDb: 'data/resumeDb.txt' }, ReactDOM: { flushSync: f => f() }, T: (zh, en) => en, dispatchSaveErr() {}, keyToPath: k => k,
    UnsavedCopy: { keep: (k, base, data, sent) => { if (base != null) device.set(k, copy({ base, data, sent })); }, drop: k => { device.delete(k); }, left: async k => copy(device.get(k) ?? null) } });
  vm.runInContext(library + '\nglobalThis.SafeMerge = SafeMerge;\n' + io + '\nglobalThis.page = { ghRead, ghWrite };', c);
  c.SafeMerge.ask = async () => { throw new Error('asked to choose between two versions of the same words'); };
  return { read: async () => decode(await c.page.ghRead(path)), save: jobs => c.page.ghWrite(path, jobs), settled: () => new Promise(r => setTimeout(r, 30)), merge: c.SafeMerge };
}
const start = () => ({ version: 1, jobs: [{ id: 'j1', notes: '' }, { id: 'j2', notes: '' }] });

test('an edit whose save never arrived is there, and is saved, when the page is opened again', async () => {
  const device = new Map(), file = start(), p = page(device, file, () => 'never arrives'), jobs = await p.read();
  jobs[0].notes = 'call Ann'; await assert.rejects(p.save(jobs));
  assert.equal(file.jobs[0].notes, '');
  file.jobs[1].notes = 'from the phone'; file.version++;
  const later = page(device, file), seen = await later.read(); await later.settled();
  assert.deepEqual(seen.map(j => j.notes), ['call Ann', 'from the phone']);
  assert.deepEqual(file.jobs.map(j => j.notes), ['call Ann', 'from the phone']); assert.equal(device.size, 0);
});
test('a change taken back after a save whose answer got lost stays taken back', async () => {
  const file = start(), p = page(new Map(), file, n => (n === 1 ? 'answer lost' : '')), jobs = await p.read();
  jobs[0].notes = 'applied'; await assert.rejects(p.save(copy(jobs))); assert.equal(file.jobs[0].notes, 'applied');
  jobs[0].notes = ''; await p.save(copy(jobs));
  assert.equal(file.jobs[0].notes, '');
});
test('typing on after a save whose answer got lost asks nothing', async () => {
  const file = start(), p = page(new Map(), file, n => (n === 1 ? 'answer lost' : '')), jobs = await p.read();
  jobs[0].notes = 'call'; await assert.rejects(p.save(copy(jobs)));
  jobs[0].notes = 'call Ann'; await p.save(copy(jobs));
  assert.equal(file.jobs[0].notes, 'call Ann');
});
test('a save arrived, its answer was lost, more was typed and the page closed: the last words come back without a question', async () => {
  const run = async elsewhere => {
    const device = new Map(), file = start(), p = page(device, file, n => (n === 1 ? 'answer lost' : 'never arrives')), jobs = await p.read();
    jobs[0].notes = 'called Ann'; await assert.rejects(p.save(copy(jobs))); await p.settled(); assert.equal(file.jobs[0].notes, 'called Ann');
    jobs[0].notes = 'called Ann, answer on Friday'; await assert.rejects(p.save(copy(jobs)));
    if (elsewhere) { file.jobs[elsewhere[0]].notes = elsewhere[1]; file.version++; }
    const later = page(device, file); let asked = 0; later.merge.ask = async () => { asked++; return 'mine'; };
    const seen = await later.read(); await later.settled(); assert.equal(device.size, 0); assert.deepEqual(seen, file.jobs); return [asked, ...file.jobs.map(j => j.notes)];
  };
  assert.deepEqual(await run(), [0, 'called Ann, answer on Friday', '']);
  assert.deepEqual(await run([0, 'from the phone']), [1, 'called Ann, answer on Friday', ''], 'another device changed the same words: a question is asked');
});
test('a text written elsewhere since the page was closed is not overwritten without a question', async () => {
  for (const name of ['glossary', 'formatting', 'watchdogProfile', 'resumeDb']) {
    const path = 'data/' + name + '.txt', device = new Map(), file = { version: 1, jobs: 'start text' };
    const p = page(device, file, () => 'never arrives', path); await p.read(); await assert.rejects(p.save('old words typed here'));
    file.jobs = 'new words written on the phone'; file.version++;
    let asked = 0;
    const later = page(device, file, undefined, path); later.merge.ask = async () => { asked++; return 'theirs'; };
    const seen = await later.read(); await later.settled();
    // resumeDb.txt is rebuilt from the sections, so this page's copy wins there, as in a normal save.
    const [questions, words] = name === 'resumeDb' ? [0, 'old words typed here'] : [1, 'new words written on the phone'];
    assert.deepEqual([asked, seen, file.jobs, device.size], [questions, words, words, 0], name);
  }
});
test('a request that gets no answer ends', async () => {
  const waits = [], c = vm.createContext({ AbortController, AbortSignal, Response, TypeError, Promise, clearTimeout() {}, setTimeout: (f, ms) => { waits.push(ms); setImmediate(f); }, window: { fetch: () => new Promise(() => {}) } });
  assert.match(html, /<script src="assets\/github-request-limit\.js/);
  vm.runInContext(text('assets/github-request-limit.js'), c);
  await assert.rejects(c.window.fetch('https://api.github.com/repos/o/r/contents/' + PATH, { method: 'PUT' }), /network timeout/);
  assert.deepEqual(waits, [120000]);
  assert.match(text('src/ledger.jsx'), /signal:AbortSignal\.timeout\(120000\)/, 'a save of several files at once ends too');
});
