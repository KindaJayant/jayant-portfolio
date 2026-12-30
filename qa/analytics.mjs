import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {paired} from '../projects/indian-banking-observatory/stability.mjs';
import {activeStats} from '../projects/sip-calendar/relative.mjs';
import {parse,funds} from '../projects/sip-calendar/model.mjs';
const banks=readFileSync('projects/second-attempt/trends.csv','utf8').trim().split('\n').slice(1).map(r=>r.split(',').slice(1).map(x=>Math.round(+x*100)));
assert.equal(banks.length,9);
for(const a of banks) for(const b of banks){
 const x=paired(a,b),y=paired(b,a);
 assert.equal(x.lower,y.higher);assert.equal(x.stable,y.stable);assert.ok(x.margin===-y.margin);
}
assert.throws(()=>paired([],[]));
assert.equal(activeStats([1,2,3],[1,2,3]).ratio,null);
assert.throws(()=>activeStats([1,2,0],[1,2,3]));
const example=activeStats([100,110,110],[100,100,100]);
assert.ok(Math.abs(example.ratio-Math.sqrt(6))<1e-10);
const nav=Object.keys(funds).map(k=>parse(readFileSync('projects/sip-calendar/'+k+'.csv','utf8')).map(r=>r.end.nav));
for(const a of nav) for(const b of nav)for(const n of [12,36,60,120]){
 const x=activeStats(a.slice(-n),b.slice(-n)), y=activeStats(b.slice(-n),a.slice(-n));
 assert.ok(x.ratio===null?y.ratio===null:Math.abs(x.ratio+y.ratio)<1e-9);
}
console.log('81 bank pairs and 324 fund comparisons passed');
