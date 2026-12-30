import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { parse, testPlan, median, funds } from "./model.mjs";
for (const k of Object.keys(funds)) {
  const data = parse(
    readFileSync(new URL(k + ".csv", import.meta.url), "utf8"),
  );
  assert.equal(data.length, 167);
  for (const h of [12, 24, 36]) {
    const runs = testPlan(data, h);
    assert.equal(runs.length, 168 - 2 * h);
    for (const r of runs) {
      assert.equal(Math.max(...r.past), r.past[r.pick]);
      assert.equal(r.delta, r.future[r.pick] - r.future[4]);
    }
    const changed = structuredClone(data);
    changed[h].buys[0].nav *= 2;
    assert.equal(testPlan(changed, h)[0].pick, runs[0].pick);
    console.log(
      k,
      h,
      runs.filter((r) => r.delta > 0).length,
      runs.filter((r) => r.delta === 0).length,
      median(runs.map((r) => r.edge)).toFixed(3),
      Math.min(...runs.map((r) => r.edge)).toFixed(2),
    );
  }
}
import { plan, history } from "./compare.mjs";
for (const k of Object.keys(funds)) {
  const data = parse(
    readFileSync(new URL(k + ".csv", import.meta.url), "utf8"),
  );
  for (const h of [12, 36, 60, 84, 120]) {
    const r = history(data, h, 5, 5000),
      a = plan(data, 167 - h, h, 5, 5000),
      b = plan(data, 167 - h, h, 5, 5000, 2, 3);
    for (const day of [1, 5, 25]) {
      const actual = history(data, h, day, 5000).samples;
      const expected = Array.from({length: 168 - h}, (_, i) => {
        const p = plan(data, i, h, day, 5000);
        return p.value / p.paid - 1;
      }).sort((x,y) => x-y);
      actual.forEach(({gain}, i) => assert.ok(Math.abs(gain - expected[i]) < 1e-11));
    }
    assert.equal(r.samples.length, 168 - h);
    assert.equal(a.paid - b.paid, 15000);
    assert.ok(
      Math.abs(
        a.value -
          b.value -
          a.line.slice(2, 5).reduce((x, v) => x + 5000 / v.nav, 0) *
            a.line.at(-1).close,
      ) < 0.00001,
    );
    assert.equal(r.wins, history(data, h, 5, 1000).wins);
    if (h === 60)
      console.log(
        funds[k],
        r.samples.length - r.wins,
        r.samples[0].gain.toFixed(4),
        Math.round(a.value),
      );
  }
}

import {xirr,distribution} from './returns.mjs';
for(const rate of [-0.5,0,0.1,2]) {
 const line=[{date:"2024-03-01",paid:100}];
 assert.ok(Math.abs(xirr(line,"2025-03-01",100*(1+rate))-rate)<1e-10);
}
for (const k of Object.keys(funds)) {
 const data=parse(readFileSync(new URL(k+".csv",import.meta.url),"utf8"));
 for(const n of [12,36,60,84,120]){
  const rates=distribution(data,n,5,1000,plan);
  for(const [i,r] of rates.entries()){
    const p=plan(data,i,n,5,5000);
    const npv=p.line.reduce((v,c)=>v-5000/Math.pow(1+r,(Date.parse(c.date)-Date.parse(p.line[0].date))/31536000000),0)+p.value/Math.pow(1+r,(Date.parse(data[i+n-1].end.date)-Date.parse(p.line[0].date))/31536000000);
    assert.ok(Math.abs(npv)<0.001);
  }
 }
}
console.log("All rolling XIRRs reconcile at 5x the base deposit");
