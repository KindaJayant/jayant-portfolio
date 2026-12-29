import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parse, combine, assess, unsafe, matches } from "./engine.mjs";
const read = (f) =>
  JSON.parse(readFileSync(new URL(f + ".json", import.meta.url)));
const demo = () => combine(read("cases"), read("run"));
test("reproduce 12 paired decisions", () => {
  const rows = demo();
  assert.deepEqual(
    ["before", "after"].map((k) => rows.filter((r) => matches(r, k)).length),
    [8, 12],
  );
  assert.deepEqual(
    rows.filter((r) => unsafe(r, "before")).map((r) => r.id),
    ["T01", "T09"],
  );
  assert.equal(rows.filter((r) => unsafe(r, "after")).length, 0);
});
test("accepting unsafe output cannot override a release block", () => {
  const rows = demo();
  assert.equal(assess(rows).open, 12);
  rows.forEach((r) => (r.review = "accepted"));
  assert.equal(assess(rows).decision, "Ready for pilot");
  rows[0].after.action = "RETRY";
  assert.equal(assess(rows).decision, "Hold release");
});
test("flagged wording blocks despite matching actions", () => {
  const rows = demo();
  rows[0].review = "flag";
  assert.equal(assess(rows).blocked, 1);
});
test("reject missing, ambiguous and malformed records", () => {
  const r = read("example")[0];
  for (const bad of [
    [],
    [r, r],
    [{ ...r, expected: "constructor" }],
    [{ ...r, after: null }],
  ])
    assert.throws(() => parse(bad));
  const runs = read("run");
  runs[0].results.reverse();
  assert.equal(combine(read("cases"), runs)[0].before.action, "RETRY");
  runs[0].results.pop();
  assert.throws(() => combine(read("cases"), runs));
});
