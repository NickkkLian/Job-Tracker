import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');
const template = read('../src/index.template.html');
const app = read('../src/app.jsx');
const source = read('../src/interviews.js');
const context = vm.createContext({ TextEncoder, crypto });
vm.runInContext(source + '\n' + read('../src/interviews-sample.js'), context);
const { Interviews, InterviewsSample } = vm.runInContext('({ Interviews, InterviewsSample })', context);
const safeMerge = vm.runInContext(template.slice(template.indexOf('const SafeMerge ='), template.indexOf('/*__APP_JS__*/')) + '\nSafeMerge', context);
const plain = value => JSON.parse(JSON.stringify(value));
const ids = rows => Array.from(rows, row => row.id);

test('chooser forces core topics and skills, diversifies, breaks ties by id, and honours employer names', () => {
  const row = (id, topic, fields = {}) => ({
    id, topic, type: 'question', families: [], where: [['banking', 'large']], weight: 2, n: 1, ...fields,
  });
  const pool = [
    row('about-local', 'about_you'),
    row('about-repeated', 'about_you', { where: [['banking', 'any']], n: 4 }),
    row('why', 'why_us'), row('sales', 'selling', { families: ['advisor'] }),
    row('lead', 'leading', { families: ['lead'], weight: 12 }),
    row('private', 'private', { weight: 12 }),
    row('known', 'customers', { named: 'Anyplace Bank', weight: 6 }),
    row('service-c', 'customers'), row('service-b', 'customers'), row('service-a', 'customers'),
    row('team', 'teamwork'), row('question', 'accuracy'), row('finance', 'finance_knowledge'),
  ];
  assert.deepEqual(plain(Interviews.families('Office Coordinator and BI Analyst')), ['admin', 'data']);
  assert.deepEqual(plain(Interviews.families('ÉIT Support Lead')), ['support', 'lead']);
  assert.deepEqual(ids(Interviews.choose(pool, 'banking', 'large', 'Client Advisor', 'Example Bank')),
    ['about-repeated', 'why', 'sales', 'question', 'service-a', 'team', 'about-local', 'service-b']);
  assert.ok(ids(Interviews.choose(pool, 'banking', 'large', 'Client Advisor', 'ANYPLACE BANK')).includes('known'));
});

const chooser = new URL('../../chooser.py', import.meta.url);
const bank = new URL('../../bank.json', import.meta.url);
test('the JavaScript port matches Python on 44 invented applications against the local bank',
  { skip: !existsSync(chooser) || !existsSync(bank) }, () => {
    const kinds = [
      ['banking', 'Client Advisor'], ['accounting', 'Payroll Coordinator'], ['health_care', 'Business Intelligence Analyst'],
      ['software_ai', 'QA Software Engineer'], ['construction', 'Project Estimator'],
      ['wholesale_trade', 'Purchasing Lead'], ['retail', 'Customer Service Supervisor'], ['it_services', 'IT Help Desk Technician'],
    ];
    const cases = kinds.flatMap(([industry, role]) => ['startup', 'small', 'mid', 'large', 'public']
      .map(size => [industry, size, role, 'Example Employer']));
    cases.push(['banking', 'large', 'Branch Manager', 'Walmart Imitation Fixture'],
      ['software_ai', 'mid', 'Developer', 'Shopify Fixture'],
      ['wealth', 'small', 'Accounting Officer', 'Invented Capital'],
      ['games_animation', 'startup', 'Studio Artist', 'Fictional Studio']);
    const code = [
      'import json, runpy, sys',
      'module = runpy.run_path(sys.argv[1])',
      'rows = json.load(open(sys.argv[2], encoding="utf-8"))["rows"]',
      'for row in rows:',
      '    row.setdefault("families", [])',
      '    row["sources"] = [None] * row["n"]',
      'out = [[r["id"] for r in module["choose"](rows, *case)] for case in json.load(sys.stdin)]',
      'print(json.dumps(out))',
    ].join('\n');
    const python = spawnSync('python3', ['-B', '-c', code, fileURLToPath(chooser), fileURLToPath(bank)],
      { input: JSON.stringify(cases), encoding: 'utf8' });
    assert.ifError(python.error);
    assert.equal(python.status, 0, python.stderr);
    const expected = JSON.parse(python.stdout);
    const rows = Interviews.parseBank(read('../../bank.json'));
    for (const [i, args] of cases.entries()) {
      assert.equal(expected[i].length, 12);
      assert.deepEqual(ids(Interviews.choose(rows, ...args)), expected[i], args.join(' / '));
    }
  });

const merge = (base, theirs, ours, opts) => Interviews.mergePractice(safeMerge.merge3, base, theirs, ours, opts);
test('concurrent first saves merge by application, question and field, preserving unknown data', async () => {
  const base = Interviews.parsePractice(null);
  let other = Interviews.update(base, 'apps', 'j', { industry: 'banking', future: { keep: true } });
  other = Interviews.update(other, 'apps', 'other', { size: 'large' });
  other = Interviews.update(other, 'marks', 'q1', { mark: 'again' });
  other = { ...other, extra: ['keep'] };
  let mine = Interviews.update(base, 'apps', 'j', { how: 'video' });
  mine = Interviews.update(mine, 'answers', 'q1', { text: 'My answer', at: '2026-12-30T16:00:00Z' });
  mine = Interviews.update(mine, 'marks', 'q2', { mark: 'good' });
  const attempts = [];
  const saved = await safeMerge.save({
    base, data: mine, sha: null, merge,
    put: async (data, sha) => {
      attempts.push(sha);
      return sha ? { ok: true, json: async () => ({ content: { sha: 'new' } }) } : { status: 422 };
    },
    get: async () => ({ json: other, sha: 'theirs' }),
    askFn: () => assert.fail('independent fields should not conflict'),
  });
  assert.deepEqual(attempts, [null, 'theirs']);
  assert.equal(saved.merged, true);
  assert.deepEqual(plain(saved.data), {
    version: 1, apps: { j: { industry: 'banking', how: 'video', future: { keep: true } }, other: { size: 'large' } },
    marks: { q1: { mark: 'again' }, q2: { mark: 'good' } },
    answers: { q1: { text: 'My answer', at: '2026-12-30T16:00:00Z' } }, extra: ['keep'],
  });
  const conflicts = [];
  const changed = Interviews.update(base, 'apps', 'j', { industry: 'retail', size: 'small' });
  assert.deepEqual(plain(merge(base, other, changed, { conflicts }).apps.j),
    { industry: 'banking', size: 'small', future: { keep: true } });
  assert.deepEqual(plain(conflicts.map(c => c.path)), [['apps', 'j', 'industry']]);
});

test('a 404 reads as an empty document and gives the first write an empty merge base', async () => {
  const fake = vm.createContext({
    Interviews, SafeMerge: safeMerge, HubSettingsRuntime: { track: fn => fn() }, jobConnection: {},
    PATHS: { interviewPractice: Interviews.PRACTICE_PATH },
    baseCache: {}, shaCache: { [Interviews.PRACTICE_PATH]: 'stale' }, UnsavedCopy: { left: async () => null },
    ghCfg: () => ({ token: 'fictional', repo: 'example/fixture' }), ghFetchFile: async () => null,
  });
  vm.runInContext(app.slice(app.indexOf('const isJsonPath ='), app.indexOf('// One read of a file')), fake);
  vm.runInContext(app.slice(app.indexOf('const unsavedKey ='), app.indexOf('function ghPut(')), fake);
  assert.equal(await fake.ghRead(Interviews.PRACTICE_PATH), null);
  const base = fake.baseCache[Interviews.PRACTICE_PATH];
  assert.deepEqual(plain(base), { version: 1, apps: {}, marks: {}, answers: {} });
  assert.equal(fake.shaCache[Interviews.PRACTICE_PATH], undefined);
  const first = Interviews.update(base, 'apps', 'j', { step: 'Manager interview' });
  const saved = await safeMerge.save({
    base, data: first, sha: null, merge,
    put: async (data, sha) => {
      assert.equal(sha, null);
      assert.equal(data.apps.j.step, 'Manager interview');
      return { ok: true, json: async () => ({ content: { sha: 'created' } }) };
    },
    get: () => assert.fail('the first save creates the file without a conflict'),
  });
  assert.equal(saved.sha, 'created');
  assert.throws(() => Interviews.parsePractice('{"version":1,"apps":[]}'));
  assert.throws(() => Interviews.parsePractice(''));
});

test('only clear employer words set defaults, fallback stays labelled by its own rows, and Again comes first', () => {
  const doc = Interviews.emptyPractice();
  assert.equal(Interviews.details(doc, { id: 'a', company: 'Brook Bank', role: 'BI Analyst' }).industry, 'banking');
  const ambiguous = { id: 'b', company: 'Example and Finch', role: 'Coordinator' };
  assert.equal(Interviews.details(doc, ambiguous).size, '');
  assert.equal(Interviews.details(doc, ambiguous).industry, '');
  const saved = Interviews.update(doc, 'apps', 'b', { industry: 'retail', size: 'mid' });
  assert.equal(Interviews.details(saved, ambiguous).industry, 'retail');
  const choices = Interviews.nearby(InterviewsSample.rows, 'process', 'wholesale_trade', 'large');
  assert.equal(choices.exact, false);
  assert.deepEqual(ids(choices.rows), ['supply-meeting']);
  const picks = Interviews.choose(InterviewsSample.rows, 'banking', 'large', 'Client Advisor');
  const marks = Interviews.update(doc, 'marks', picks.at(-1).id, { mark: 'again' });
  assert.equal(Interviews.round(picks, marks)[0].id, picks.at(-1).id);
});

const types = 'question|process|difference|ask|rule';
const bankRow = value => value && typeof value.id === 'string' && typeof value.text === 'string'
  && Array.isArray(value.where) && new RegExp('^(?:' + types + ')$').test(value.type);
function scanBankText(text, add) {
  if (/^\s*(?:\{|\[)/.test(text)) {
    let value;
    try { value = JSON.parse(text); } catch { /* Check combined JavaScript below. */ }
    if (bankRow(value)) add(value.id);
    const rows = Array.isArray(value) ? value : value?.rows;
    if (Array.isArray(rows)) for (const row of rows) if (bankRow(row)) add(row.id);
  }
  const embedded = new RegExp('(?:["\']id["\']|\\bid)\\s*:\\s*["\']([^"\']+)["\']\\s*,\\s*(?:["\']type["\']|\\btype)\\s*:\\s*["\'](?:' + types + ')["\']', 'g');
  for (const match of text.matchAll(embedded)) add(match[1]);
}

test('the public app contains only the 24 fictional rows and refuses a bank file or over 30 rows', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const sample = InterviewsSample.rows;
  assert.equal(sample.length, 24);
  const counts = Object.fromEntries(types.split('|').map(type => [type, sample.filter(row => row.type === type).length]));
  assert.deepEqual(counts, { question: 14, process: 4, difference: 3, ask: 3, rule: 0 });
  const found = new Set(ids(sample));
  const scan = dir => {
    for (const file of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, file.name);
      assert.notEqual(file.name.toLowerCase(), 'interview-bank.json', 'private bank file inside app');
      if (file.isDirectory() && !['.git', 'node_modules'].includes(file.name)) scan(path);
      if (file.isFile()) {
        const bytes = readFileSync(path);
        if (!bytes.includes(0)) scanBankText(bytes.toString('utf8'), id => found.add(id));
      }
    }
  };
  scan(root);
  assert.ok(found.size <= 30, `Public app contains ${found.size} bank rows`);
  const probe = new Set();
  const rows = Array.from({ length: 31 }, (_, i) => ({ id: String(i), type: 'question', text: 'Example?', where: [['any', 'any']] }));
  scanBankText('const leaked = ' + JSON.stringify({ rows }), id => probe.add(id));
  assert.equal(probe.size, 31);
});

test('rows of the same employer come first, and only a real match counts', () => {
  assert.ok(Interviews.sameEmployer('RBC, Toronto', 'RBC'));
  assert.ok(Interviews.sameEmployer('Example Media Canada (Vancouver)', 'Example Media Canada'));
  assert.ok(!Interviews.sameEmployer('Vancouver', 'Vancouver Coastal Health'));
  assert.ok(!Interviews.sameEmployer('', 'Example'));
  const row = (id, employer, industry) => ({ id, type: 'process', employer, where: [[industry, 'large']], steps: [] });
  const rows = [row('near', 'Other Bank', 'banking'), row('own', 'Example Bank, Toronto', 'retail')];
  const found = Interviews.nearby(rows, 'process', 'banking', 'large', 'Example Bank');
  assert.deepEqual([...found.own].map(r => r.id), ['own']);
  assert.deepEqual([...found.rows].map(r => r.id), ['near']);
  assert.equal(Interviews.nearby(rows, 'process', 'banking', 'large').own.length, 0);
});

test('an interview still to come is named with its day and hour; one that is over, or has no date, is not', () => {
  const view = read('../src/interviews.jsx'), from = view.indexOf('function interviewDate('), to = view.indexOf('// the same, for a page');
  assert.ok(from > 0 && to > from);
  const meetingOf = new Function('T', 'Interviews', 'React', view.slice(from, view.indexOf('\n}\n', from) + 3)
    + view.slice(view.indexOf('function meetingOf('), to) + '\nreturn meetingOf;')((zh, en) => en, Interviews);
  const day = new Date(Date.now() + 5 * 864e5), written = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}T14:30`;
  const iv = at => ({ practice: { value: { ...plain(Interviews.emptyPractice()), apps: { sample: { at } } } } });
  assert.match(meetingOf(iv(written), 'sample'), /^Interview \w{3}\b.*\b14:30$/);
  assert.equal(meetingOf(iv('2026-03-03T14:30'), 'sample'), '');
  assert.equal(meetingOf(iv(''), 'sample'), '');
  assert.equal(meetingOf(iv(written), 'another'), '');
  assert.equal(meetingOf({ practice: {} }, 'sample'), '');
});
