import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const app = readFileSync(new URL('../src/app.jsx', import.meta.url), 'utf8');
const kits = ['apply-kits', 'ledger', 'book'].map(f => readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8')).join('\n');
function slice(from, to) {
  const a = app.indexOf(from), b = app.indexOf(to, a);
  assert(a >= 0 && b > a, 'source moved: ' + from);
  return app.slice(a, b);
}
const line = from => slice(from, '\n');
// a clock fixed at one instant; new Date(x) is unchanged
const at = iso => class extends Date { constructor(...a) { super(...(a.length ? a : [iso])); } static now() { return Date.parse(iso); } };

test('a date-only value is shown as that day west of UTC', () => {
  process.env.TZ = 'America/Vancouver';
  const run = vm.createContext({ lang: 'en' });
  vm.runInContext(line('function fmtDate(') + ';globalThis.out=fmtDate', run);
  assert.equal(run.out('2026-12-31'), 'Dec 31, 2026');
  assert.equal(run.out('2026-12-31T06:00:00.000Z'), 'Dec 30, 2026', 'a real instant still follows the local clock');
});

test('Upcoming deadlines keeps a deadline until its day is over', () => {
  process.env.TZ = 'America/Vancouver';
  const list = (now, deadline, more) => {
    const context = vm.createContext({ Date: at(now), tracked: [{ status: 'interested', applicationDeadline: deadline, ...more }] });
    vm.runInContext(kits + '\n' + line('function localISO(') + '\n' + slice('const upcoming = tracked.filter', '\n    return {') + ';globalThis.n=upcoming.length', context);
    return context.n;
  };
  assert.equal(list('2026-12-24T16:00:00Z', '2026-12-24'), 1, 'due today, 9 a.m.');
  assert.equal(list('2026-12-25T02:00:00Z', '2026-12-25'), 1, 'due tomorrow, 7 p.m.');
  assert.equal(list('2026-12-24T16:00:00Z', '2026-12-23'), 0, 'yesterday');
  assert.equal(list('2026-12-24T16:00:00Z', '2026-12-28', { hold: 'One application there is enough' }), 0, 'held back');
  assert.equal(list('2026-12-24T16:00:00Z', '2026-12-28', { hold: ' ', prepared: '2026-12-20' }), 1, 'waiting to be sent');
  assert.equal(list('2026-12-24T16:00:00Z', '2026-12-28', { status: 'applied' }), 0, 'sent');
});

test('a written deadline keeps its day east of UTC', () => {
  process.env.TZ = 'Asia/Shanghai';
  const context = vm.createContext({});
  const start = app.indexOf('function parseJdFields('), end = app.indexOf('applicationDeadline: deadline };\n}', start) + 'applicationDeadline: deadline };\n}'.length;
  vm.runInContext(line('function localISO(') + '\n' + app.slice(start, end) + ';globalThis.out=parseJdFields', context);
  assert.equal(context.out('Apply by December 31, 2026').applicationDeadline, '2026-12-31');
  assert.equal(context.out('Deadline: 2026-12-31').applicationDeadline, '2026-12-31');
  process.env.TZ = 'America/Vancouver';
  assert.equal(context.out('Deadline: 2026-12-31').applicationDeadline, '2026-12-31');
});
