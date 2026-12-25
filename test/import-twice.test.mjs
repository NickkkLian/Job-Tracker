import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../src/app.jsx', import.meta.url), 'utf8');
function slice(from, to) {
  const a = app.indexOf(from), b = app.indexOf(to, a);
  assert(a >= 0 && b > a, 'source moved: ' + from);
  return app.slice(a, b);
}
async function importJobs(existing, found) {
  let saved = null;
  const context = vm.createContext({ HubSettingsRuntime: { track: fn => fn() }, found: found.map((j, i) => ({ ...j, _id: 'f' + i })), selected: new Set(found.map((_, i) => 'f' + i)), jobs: existing,
    T: (zh, en) => en, newId: () => Math.random().toString(36), region: 'china', saveJson: async (_, v) => { saved = v; },
    setAdding() {}, setMsg() {}, setJobs() {}, setAdded() {}, setStep() {} });
  vm.runInContext(slice('const norm = s =>', 'const hasKey') + ';globalThis.run=addToTracker', context);
  await context.run();
  return saved ? saved.length : existing.length;
}
test('Alerts does not add a job with a Chinese name a second time', async () => {
  const job = { company: '示例银行', role: '数据分析师' };
  assert.equal(await importJobs([{ ...job }], [job]), 1);
  assert.equal(await importJobs([{ ...job }], [{ company: '示例银行', role: '产品经理' }]), 2, 'another role is still added');
});
test('Alerts adds a job returned twice by one search only once', async () => {
  const job = { company: 'Maple Analytics', role: 'Data Analyst' };
  assert.equal(await importJobs([], [job, { ...job }]), 1);
});
test('Alerts matches a company name with and without accents, and keeps other scripts apart', async () => {
  const role = 'Data Analyst';
  for (const [a, b] of [['Nestl\u00e9', 'Nestle'], ['Nestle', 'Nestle\u0301']])
    assert.equal(await importJobs([{ company: a, role }], [{ company: b, role }]), 1, b);
  assert.equal(await importJobs([{ company: '中国银行', role }], [{ company: '中国工商银行', role }]), 2, 'two Chinese banks');
  assert.equal(await importJobs([{ company: 'がんだ', role }], [{ company: 'かんた', role }]), 2, 'kana marks are not accents');
});
