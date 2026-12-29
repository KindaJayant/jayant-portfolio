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
