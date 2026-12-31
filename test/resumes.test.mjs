// The resumes employers hold: which version belongs to which application, what is said differently now, how the pages are grouped.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8');
const { Resumes, ResumesSample } = vm.runInNewContext(`${read('resumes.js')}\n${read('resumes-sample.js')}\n({ Resumes, ResumesSample })`,
  { URL, localISO: d => d.toISOString().slice(0, 10), encodeURIComponent, console });
const plain = v => JSON.parse(JSON.stringify(v));
const item = (k, emp, title, more = {}) => ({ k, emp, title, url: '', sent: '2026-12-20 10:00', kind: 'data', ...more });
const facts = { version: 1, changed: [['by a quarter', 'by a fifth', 'dock']], letter: [['a quarter', 'a fifth']],
  things: { dock: { name: 'Dock', say: [], never: ['automated'], neverIf: ['trucks', 'the carriers'], now: ['dock_now'] }, desk: { name: 'Desk', say: [], never: [] }, school: { name: 'School', basic: true, say: [], never: ['grades'] } } };

test('a version finds its application by the posting link, then by employer and title', () => {
  const jobs = [
    { id: 'a', company: 'Example Transit', role: 'Clerk', postingUrl: 'https://www.jobs.example.com/12/?utm_source=x' },
    { id: 'b', company: 'Example Transit', role: 'Clerk', postingUrl: '' },
    { id: 'c', company: 'Other Name Inc', role: 'Analyst', url: 'https://board.example.com/j?id=7' },
    { id: 'd', company: 'Other Name Inc', role: 'Planner', url: 'https://board.example.com/j?id=7' },
  ];
  const found = Resumes.match([
    item('by-words', 'example  transit', 'CLERK'), item('by-link', 'Example Transit', 'Clerk', { url: 'http://jobs.example.com/12' }),
    item('one-link-two-jobs', 'Other Name Inc', 'Planner', { url: 'https://board.example.com/j?id=7' }), item('nowhere', 'Example Transit', 'Driver'),
  ], jobs);
  assert.deepEqual(plain([...found].map(([k, j]) => [k, j.id])).sort(), [['by-link', 'a'], ['by-words', 'b'], ['one-link-two-jobs', 'd']]);
});

test('a line or a job title in old words gets the words to say now; a section and a new line do not', () => {
  assert.equal(Resumes.sayOf(facts, { kind: 'line', t: 'Cut waits by a quarter' }), 'by a fifth');
  assert.equal(Resumes.sayOf(facts, { kind: 'head', t: 'Cut waits by a quarter' }), 'by a fifth');
  assert.equal(Resumes.sayOf(facts, { kind: 'sec', t: 'Cut waits by a quarter' }), '');
  assert.equal(Resumes.sayOf(facts, { kind: 'line', t: 'Cut waits by a fifth' }), '');
  assert.deepEqual(plain(Resumes.letterParts(facts, 'Waits fell by a quarter. Truly.')), ['Waits fell by ', ['a quarter', 'a fifth'], '. Truly.']);
  assert.deepEqual(plain(Resumes.neverOf(facts, 'dock', [{ t: 'for trucks' }])), ['automated', 'the carriers']);
  assert.deepEqual(plain(Resumes.neverOf(facts, 'dock', [{ t: 'for boats' }])), ['automated']);
});

test('the finder searches employer and title, newest first, and keeps sent and not sent apart', () => {
  const items = [item('a', 'Example Transit', 'Clerk'), item('b', 'Example Bank', 'Clerk', { sent: '2026-12-22 09:00' }), item('c', 'Example Farm', 'Clerk', { sent: null }), item('d', 'Quite Other', 'Analyst', { head: 'QO Group' })];
  assert.deepEqual(plain(Resumes.find(items, { sent: true, q: 'exam cle' }).map(x => x.k)), ['b', 'a']);
  assert.deepEqual(plain(Resumes.find(items, { sent: false }).map(x => x.k)), ['c']);
  assert.deepEqual(plain(Resumes.find(items, { sent: true, q: 'qo group' }).map(x => x.k)), ['d']);
});

test('one thing: its pages are grouped by wording, old words first, with the right counts', () => {
  const items = [item('a', 'A', 'x', { lead: 'dock' }), item('b', 'B', 'x'), item('c', 'C', 'x', { sent: null }), item('d', 'D', 'x')];
  const words = { version: 1, lines: [['Dock model', ''], ['Cut waits by a quarter', ''], ['Cut waits by a fifth', 'dock_now'], ['Desk', '']],
    pages: { a: { geo: [], rows: [['dock', 'head', 0, 10, 20], ['dock', 'line', 1, 20, 30]] }, b: { geo: [], rows: [['dock', 'head', 0, 50, 60], ['dock', 'line', 2, 60, 70]] },
      c: { geo: [], rows: [['dock', 'head', 0, 10, 20], ['dock', 'line', 2, 20, 30]] }, d: { geo: [], rows: [['desk', 'head', 3, 10, 20]] } } };
  assert.deepEqual(plain(Resumes.count(facts, words, items, 'dock')), { sent: 2, old: 1 });
  const groups = plain(Resumes.wordings(facts, words, items, 'dock').map(g => [g.old, g.text, g.say, g.pages.map(p => p.item.k), g.sent, g.first]));
  assert.deepEqual(groups, [[true, 'Cut waits by a quarter', 'by a fifth', ['a'], 1, 1], [false, 'Cut waits by a fifth', '', ['c', 'b'], 1, 0]]);
  assert.deepEqual(plain(Resumes.named(facts)), ['dock', 'desk']);
  // a job title in old words is named beside each wording and does not pull the pages into one group
  const titled = { ...facts, changed: [...facts.changed, ['^Dock model$', 'Dock study', 'dock']] };
  assert.deepEqual(plain(Resumes.wordings(titled, words, items, 'dock').map(g => [g.old, g.heads])), [[true, [['Dock model', 'Dock study']]], [false, [['Dock model', 'Dock study']]]]);
  assert.deepEqual(plain(Resumes.count(titled, words, items, 'dock')), { sent: 2, old: 2 });
});

test('a file that is not a resume file is refused, never shown as an empty list', () => {
  for (const [path, bad] of [[Resumes.INDEX, '{"version":1}'], [Resumes.INDEX, '[]'], [Resumes.INDEX, '{"version":1,"items":[{"k":"../x","emp":"A"}]}'], [Resumes.FACTS, '{"version":1,"things":{},"changed":[["(",""]],"letter":[]}'], ['data/resumes/a.json', '{"version":2,"rows":[],"geo":[]}']])
    assert.throws(() => Resumes.parse(path, bad), undefined, bad);
});

test('the demo files pass the same reader as his own', () => {
  const day = '2026-12-20T18:00:00.000Z', jobs = [{ company: 'Pine Bay Transit', role: 'Operations Analyst', status: 'applied', appliedAt: day }, { company: 'Clearwater Supply', role: 'Buyer', status: 'interested', dateAdded: day }];
  const files = ResumesSample.make(jobs);
  for (const [path, value] of files) if (path.endsWith('.json')) Resumes.parse(path, JSON.stringify(value));
  assert.deepEqual(plain(files.get(Resumes.INDEX).items.map(x => [x.emp, !!x.sent])), [['Pine Bay Transit', true], ['Clearwater Supply', false]]);
});
