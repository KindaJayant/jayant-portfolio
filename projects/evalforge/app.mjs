import { analyze, fixture } from "./engine.mjs";
import { $, table, metrics, output, el } from "./ui.mjs";
$("app").innerHTML =
  `<nav><button id="v0">v12 · Issuer swap</button><button id="v1">v13 · Corrected</button><button id="v2">v14 · Higher cost</button></nav><div class="verdict"><div id="metrics"></div><p aria-live="polite" id="reason"></p></div><div class="grid"><section><h2>Exact matches</h2><div id="bars"></div><p>Select a case to edit it. An asterisk marks a critical case.</p><div id="results"></div></section><aside id="inspector"><h2>Case inspector</h2><label>Case<select id="case"></select></label><label>Candidate answer<input id="answer" maxlength="200"></label><label><input type="checkbox" id="critical"> Critical case</label><pre id="detail"></pre><details open><summary>Release policy</summary><label>Minimum accuracy (%)<input type="number" min="0" max="100" value="85" id="floor"></label><label>Maximum cost increase (%)<input type="number" min="0" max="10000" value="20" id="budget"></label><p>All critical cases must pass. Total passes must match or beat the baseline. Leading and trailing spaces are ignored.</p></details></aside></div><details><summary>Import a test suite</summary><label>JSON rows · ID, expected, baseline, candidate, critical, baseline µUSD, candidate µUSD<textarea rows="8" id="raw"></textarea></label><button id="load">Evaluate JSON</button></details>`;
const tabs = document.querySelectorAll("nav button");
function active(button) {
  for (const t of tabs) t.setAttribute("aria-pressed", String(t === button));
}
active(tabs[0]);
for (const t of tabs) t.addEventListener("click", () => active(t));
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

    $("metrics").querySelector("b").className +=
      " " + (r.blocks.length ? "bad" : "good");
    $("bars").replaceChildren();
    for (const [key, label, count] of [
      ["base", "Baseline", r.before],
      ["candidate", "Candidate", r.after],
    ]) {
      const line = el("div", label),
        strip = el("span", "");
      if (r.results.length > 32) strip.style.gap = "0";
      for (const v of r.results) {
        const mark = el("i", "");
        const pass = v[key].trim() === v.expected.trim();
        mark.title = v.id + (pass ? " · pass" : " · miss");
        if (!pass) mark.className = "bad";
        strip.append(mark);
      }
      line.append(
        strip,
        el("b", Math.round((100 * count) / rows.length) + "%"),
      );
      $("bars").append(line);
    }
    $("results")
      .querySelectorAll("tr")
      .forEach((tr, i) => {
        if (!i) return;
        const cells = tr.cells,
          b = el("button", cells[0].textContent);
        cells[0].replaceChildren(b);
        if (i - 1 === +$("case").value) b.setAttribute("aria-current", "true");
        b.onclick = () => {
          $("case").value = String(i - 1);
          select();
          $("answer").focus();
        };
        ["Expected", "Baseline", "Candidate"].forEach(
          (x, j) => (cells[j + 1].dataset.label = x),
        );
        cells[4].className = ["Pass", "Fixed"].includes(cells[4].textContent)
          ? "good"
          : "bad";
      });
    $("detail").textContent =
      "Expected: " +
      rows[+$("case").value][1] +
      "\nCost in µUSD: " +
      rows[+$("case").value].slice(5).join(" → ");
    $("download").disabled = false;
    output({ ...r, ...policy() });
  } catch (e) {
    $("bars").replaceChildren();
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
