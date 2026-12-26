// Which group of Today a record is in, and how the numbers page counts it
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = ['apply-kits.js', 'ledger.js', 'book.js'].map(f => fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8')).join('\n');
const {Ledger, Book} = vm.runInNewContext(src + '\n({Ledger, Book})', {URL});

test('a record with no status was never sent: not under Sent, not an application on the numbers page', () => {
  const job = {id: 'x', company: 'Example', role: 'Clerk'};
  assert.equal(Book.group(job, Ledger.state(null, {}, job)), 'saved');
  assert.equal(Ledger.applications([job], [], [], 'canada')[0].status, 'interested');
  const rejected = {...job, status: 'rejected'};
  assert.equal(Book.group(rejected, Ledger.state(null, {}, rejected)), 'sent');
});
