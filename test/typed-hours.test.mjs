// Weekly hours are typed as text. "12,5" is 12.5 for the hours count, words after the number do not matter, and text that is no
// number or could mean two is not counted and says so under the box.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const app=fs.readFileSync(new URL('../src/app.jsx',import.meta.url),'utf8');
const between=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert.ok(i>=0&&j>i,`snippet ${a}`);return s.slice(i,j);};
const code=between(app,'const CEC_TARGET','// Application tiers')+between(app,'const teerOf =','const stName =')+'this.count=cecHours;';
const c={};vm.runInNewContext(code,c);
const day=ago=>new Date(Date.now()-ago*864e5).toISOString().slice(0,10);
const rate=weeklyHours=>c.count([{id:'j',status:'working',startDate:day(28),weeklyHours,noc:'21223'}]).weeklyRate;

test('a decimal comma is a decimal',()=>{
  const got=Object.fromEntries(['12,5','12.5','7,25','0,5','20','20 h','20-25','20,'].map(t=>[t,rate(t)]));
  assert.deepEqual(got,{'12,5':12.5,'12.5':12.5,'7,25':7.25,'0,5':.5,'20':20,'20 h':20,'20-25':20,'20,':20});
});
test('text that is no number, or could mean two, is not counted',()=>{
  const got=Object.fromEntries(['1,234','1,234.5','1.234,56','12,5,7','-3','abc'].map(t=>[t,rate(t)]));
  assert.deepEqual(got,{'1,234':0,'1,234.5':0,'1.234,56':0,'12,5,7':0,'-3':0,'abc':0});
});
test('the form says so under the box',()=>{
  assert.match(between(app,"<Fld id={id('weeklyHours')}",'</Fld>'),/error=\{[^}]*weeklyNumber\(/);
});
