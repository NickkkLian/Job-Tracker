import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// What a visitor reads in the sample rows: ordinary tasks of a person who applies, never a robot check to tick.
test('no sample row speaks of a robot check, automatic answers or a fixed calendar day', () => {
  const app = fs.readFileSync(new URL('../src/app.jsx', import.meta.url), 'utf8');
  const jobs = app.slice(app.indexOf('function sampleJobs('), app.indexOf('function sampleProfile('));
  const desk = fs.readFileSync(new URL('../src/ledger-demo.js', import.meta.url), 'utf8');
  assert.ok(jobs.length > 1000 && desk.includes('Finish the cover letter'));
  for (const text of [jobs, desk]) assert.doesNotMatch(text, /robot[- ]|人机验证|captcha|auto-|Easy Apply|need:'consent'/i);
  assert.doesNotMatch(jobs, /'20\d\d-\d\d-\d\d'/);
});
