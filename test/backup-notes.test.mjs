// The backup keeps .txt note files that lie beside the PDF files, and still stops at a file type it does not know.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = n => fs.readFileSync(new URL('../assets/' + n, import.meta.url), 'utf8');
const practice = 'data/interview-practice.json';
const base = {
  'data/canada_jobs.json': '[]', 'data/apply-kits.json': '[]', 'data/apply-kit-progress.json': '[]',
  'data/files/canada_1_resume.pdf': '%PDF-1.4 x', 'data/apply-kits/example/resume.pdf': '%PDF-1.4 y',
};

// the app's own backup code against a made-up repository that answers like the GitHub contents API
async function tool(repo, writes = []) {
  const window = { HubSettingsContract: { complete: c => !!(c.owner && c.repo && c.token), SettingsError: class extends Error { constructor(code) { super(code); this.code = code; } } } };
  const fetch = async (url, options = {}) => {
    const p = decodeURIComponent(new URL(url).pathname.split('/contents/')[1]), under = Object.keys(repo).filter(k => k.startsWith(p + '/'));
    const ok = v => ({ ok: true, status: 200, json: async () => v });
    if (options.method === 'PUT') { const had = p in repo; writes.push([p, had]); repo[p] = Buffer.from(JSON.parse(options.body).content, 'base64').toString('latin1'); return ok({}); }
    if (p in repo) return ok({ type: 'file', content: Buffer.from(repo[p]).toString('base64'), sha: 'x', size: Buffer.byteLength(repo[p]) });
    if (under.length) return ok([...new Set(under.map(k => p + '/' + k.slice(p.length + 1).split('/')[0]))].map(q => ({ path: q, type: q in repo ? 'file' : 'dir' })));
    return { ok: false, status: 404, json: async () => ({}) };
  };
  const context = vm.createContext({
    window, HubSettingsContract: window.HubSettingsContract, fetch, TextEncoder, TextDecoder, Uint8Array, crypto: globalThis.crypto, atob, btoa, URL,
    PATHS: { applyProgress: 'data/apply-kit-progress.json', interviewPractice: practice }, REGIONS: [{ id: 'canada' }],
    ApplyKits: { path: 'data/apply-kits.json', validate() {}, validateProgress() {} }, SuiteSettingsHelpers: {},
  });
  vm.runInContext(read('settings-standard/backup.js'), context);
  context.SuiteBackup = window.SuiteBackup;
  vm.runInContext(fs.readFileSync(new URL('../src/interviews.js', import.meta.url), 'utf8'), context);
  vm.runInContext(fs.readFileSync(new URL('../src/resumes.js', import.meta.url), 'utf8') + '\nglobalThis.Resumes = Resumes;', context);
  vm.runInContext(read('job-backup.js'), context);
  return window.createJobBackup({ app: 'Job-Tracker', connection: () => ({ owner: 'o', repo: 'r', token: 't' }), language: () => 'en', invalidate() {}, async reload() {} });
}
const paths = made => Array.from(made.files, f => f.path).sort();
const backup = async repo => paths(await (await tool(repo)).backup());

test('a note file beside the PDF files is kept in the backup', async () => {
  for (const note of ['data/files/NOTE.txt', 'data/apply-kits/example/NOTE.txt'])
    assert.deepEqual(await backup({ ...base, [note]: 'old version' }), [...Object.keys(base), note].sort());
});

test('a file type the backup does not know still stops it', async () => {
  for (const other of ['data/files/tool.exe', 'data/apply-kits/example/page.html'])
    await assert.rejects(backup({ ...base, [other]: 'x' }));
});

test('interview practice is part of the backup, and a damaged file of it stops the backup', async () => {
  const good = '{"version":1,"apps":{},"marks":{"q1":{"mark":"good"}},"answers":{}}';
  assert.deepEqual(await backup({ ...base, [practice]: good }), [...Object.keys(base), practice].sort());
  await assert.rejects(backup({ ...base, [practice]: '[]' }));
});

test('a backup made before interview practice existed can still be restored', async () => {
  const made = JSON.parse(JSON.stringify(await (await tool(base)).backup()));
  assert.ok(made.absentPaths.includes(practice));
  made.absentPaths = made.absentPaths.filter(p => p !== practice);
  assert.equal((await (await tool(base)).stage(made)).files.length, Object.keys(base).length);
});

const version = (k, words) => JSON.stringify({ version: 1, k, rows: [{ t: words, kind: 'line', b: [0, 0, 1, 1] }], geo: [] });
const index = keys => JSON.stringify({ version: 1, items: keys.map(k => ({ k, emp: 'Example', title: 'Clerk' })) });
const page = 'RIFF0000WEBPx';
const resumes = { 'data/resumes/index.json': index(['one']), 'data/resumes/one.json': version('one', 'old'), 'data/resumes/pages/one.webp': page };

test('the resumes employers hold are part of the backup, and a damaged one stops it', async () => {
  assert.deepEqual(await backup({ ...base, ...resumes }), [...Object.keys(base), ...Object.keys(resumes)].sort());
  await assert.rejects(backup({ ...base, ...resumes, 'data/resumes/one.json': '[]' }));
  await assert.rejects(backup({ ...base, ...resumes, 'data/resumes/pages/one.webp': 'not a picture' }));
});

test('restoring an older backup brings back lost resumes and leaves the ones that are there', async () => {
  const made = JSON.parse(JSON.stringify(await (await tool({ ...base, ...resumes })).backup())), writes = [];
  const now = { ...base, 'data/resumes/index.json': index(['one', 'two']), 'data/resumes/one.json': version('one', 'as sent'), 'data/resumes/two.json': version('two', 'newer') };
  const t = await tool(now, writes);
  await t.restore(await t.stage(made));
  assert.deepEqual(writes.filter(w => w[0].startsWith('data/resumes')), [['data/resumes/pages/one.webp', false]]);
  assert.equal(JSON.parse(now['data/resumes/index.json']).items.length, 2);
  assert.ok(now['data/resumes/one.json'].includes('as sent'));
});

test('a backup made before the resumes were stored can still be restored', async () => {
  const made = JSON.parse(JSON.stringify(await (await tool(base)).backup()));
  assert.ok(made.absentPaths.includes('data/resumes'));
  made.absentPaths = made.absentPaths.filter(p => p !== 'data/resumes');
  assert.equal((await (await tool({ ...base, ...resumes })).stage(made)).files.length, Object.keys(base).length);
});
