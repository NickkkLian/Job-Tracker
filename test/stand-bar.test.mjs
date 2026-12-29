import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// The counting behind the bar "Where all of them stand", taken from the source as it is.
const app=fs.readFileSync(new URL('../src/app.jsx',import.meta.url),'utf8');
const piece=(from,to)=>{const a=app.indexOf(from),b=app.indexOf(to,a);assert.ok(a>=0&&b>a,from);return app.slice(a,b);};
const {STATUSES,pipelineCounts,standRows}=new Function('T',
  piece('const STATUSES = [','];')+'];\n'+piece('function pipelineCounts','function StandBar')+'\nreturn {STATUSES,pipelineCounts,standRows};')((zh,en)=>en);
const jobs=counts=>Object.entries(counts).flatMap(([status,n])=>Array.from({length:n},()=>({status})));
const rows=counts=>standRows(pipelineCounts(jobs(counts)));

test('every sent state has its count and the counts add up to the applications',()=>{
  const counts=Object.fromEntries(STATUSES.map((s,i)=>[s.id,i+2]));counts['a stored status from elsewhere']=1;
  const p=pipelineCounts(jobs(counts)),shown=standRows(p);
  assert.deepEqual(shown.map(r=>[r.label,r.n]),[['No reply yet',counts.applied],['Talking',counts.interviewing],['Offer'+(counts.offered===1?'':'s'),counts.offered],
    ['Working',counts.working],['Closed after interview',counts.interview_rejected],['Closed',counts.rejected],['Other status',1]]);
  assert.equal(shown.reduce((sum,r)=>sum+r.n,0),p.apps);
  assert.equal(p.apps,jobs(counts).length-counts.interested,'saved jobs are not applications');
});

test('Talking, Offer and Closed show at 0; the rare states do not',()=>{
  assert.deepEqual(rows({applied:3,interested:4}).map(r=>[r.id,r.n]),[['noanswer',3],['talking',0],['offer',0],['closed',0]]);
});
