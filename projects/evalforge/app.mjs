import { analyze, fixture } from "./engine.mjs";
import { $, table, metrics, output, el } from "./ui.mjs";
$("app").innerHTML =
  `<nav><button id="v0">v12 · Issuer swap</button><button id="v1">v13 · Corrected</button><button id="v2">v14 · Expensive</button></nav>
<section><small>Release decision</small><div id="metrics"></div><div aria-live="polite" id="reason"></div></section>
<div class="grid"><section><h2>Policy</h2><label>Minimum exact match · %<input type="number" min="0" max="100" value="85" id="floor"></label>
<label>Maximum cost increase · %<input type="number" min="0" max="10000" value="20" id="budget"></label><p>Every critical case must pass. Total passes must match or beat the baseline.</p>
<h2>Inspect an answer</h2><label>Case<select id="case"></select></label><label>Candidate answer<input id="answer" maxlength="200"></label><label><input type="checkbox" style="display:inline;width:auto" id="critical"> Critical case</label><pre id="detail"></pre></section>
<section><h2>Paired results</h2><p>Exact string match after trimming spaces. Select a case on the left to edit its answer.</p><div id="results"></div></section></div>
<details><summary>Load your own synthetic suite</summary><label>JSON rows · ID, expected, baseline, candidate, critical, baseline µUSD, candidate µUSD<textarea rows="8" id="raw"></textarea></label><button id="load">Evaluate JSON</button></details>`;
let rows;
const policy = () => ({
  minimum: $("floor").valueAsNumber,
  budget: $("budget").valueAsNumber,
});
function render() {
  $("status").textContent = "";
  try {
    const r = analyze({ rows, ...policy() });
    metrics("metrics", {
      Verdict: r.decision,
      Baseline: r.before + "/" + rows.length,
      Candidate: r.after + "/" + rows.length,
      "Cost · µUSD": r.baseCost + " → " + r.cost,
    });
    $("reason").textContent =
      r.blocks.join(" / ") ||
      "All policy checks passed. No deployment is triggered.";
    table(
      "results",
      ["Case", "Expected", "Baseline", "Candidate", "Change"],
      r.results.map((v) => [
        v.id + (v.critical ? " *" : ""),
        v.expected,
        v.base,
        v.candidate,
        v.delta,
      ]),
    );
    $("detail").textContent =
      "Expected: " +
      rows[+$("case").value][1] +
      "\nCost in µUSD: " +
      rows[+$("case").value].slice(5).join(" → ");
    $("download").disabled = false;
    output({ ...r, ...policy() });
  } catch (e) {
    $("metrics").textContent = "Blocked";
    $("reason").textContent = e.message;
    $("results").textContent = "";
    $("download").disabled = true;
  }
  $("raw").value = JSON.stringify(rows, null, 1);
}
function select() {
  const row = rows[+$("case").value];
  $("answer").value = row[3];
  $("critical").checked = row[4];
  render();
}
function load(data) {
  analyze({ rows: data });
  rows = data;
  $("case").replaceChildren(...rows.map((r, i) => new Option(r[0], String(i))));
  select();
}
$("case").onchange = select;
$("answer").oninput = $("critical").onchange = () => {
  const row = rows[+$("case").value];
  row[3] = $("answer").value;
  row[4] = $("critical").checked;
  render();
};
$("floor").oninput = $("budget").oninput = render;
$("load").onclick = () => {
  try {
    load(JSON.parse($("raw").value));
  } catch {
    $("status").textContent = "Invalid suite. Previous run retained.";
  }
};
for (let i = 0; i < 3; i++) $("v" + i).onclick = () => load(fixture(i));
load(fixture());
