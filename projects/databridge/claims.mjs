import { links, facts, examples, check } from "./facts.mjs";
const el = (id) => document.getElementById(id),
  money = (v) =>
    "₹" + v.toLocaleString("en-IN", { maximumFractionDigits: 6 }) + " cr";
let report = [];
function draw() {
  const lines = el("claims")
    .value.trim()
    .split(/\r?\n/)
    .filter((x) => x.trim());
  report = [];
  el("factCards").replaceChildren();
  el("saveFacts").disabled = !lines.length || lines.length > 100;
  if (el("saveFacts").disabled) {
    el("outcomes").textContent = "Enter 1 to 100 lines.";
    return;
  }
  report = lines.map((line) => ({ line, ...check(line) }));
  const total = report.length;
  el("outcomes").innerHTML = ["Match", "Mismatch", "Review"]
    .map((label) => {
      const n = report.filter((x) => x.label === label).length;
      return `<div>${label} <b>${n}</b><i style="width:${(100 * n) / total}%"></i></div>`;
    })
    .join("");
  const missed = report.filter((x) => x.label === "Mismatch" && x.found).length;
  el("outcomes").insertAdjacentHTML(
    "beforeend",
    "<p>" +
      missed +
      " of " +
      total +
      " claims use a number that exists in the extract but belongs to a different company, period or metric.</p>",
  );
  for (const x of report) {
    const box = document.createElement("article"),
      line = document.createElement("p"),
      desc = document.createElement("p");
    box.className = "fact " + x.label;
    line.textContent = x.line;
    desc.textContent = x.reason;
    const label = document.createElement("b");
    label.textContent = x.label;
    box.append(label, line, desc);
    if (x.fact) {
      const f = x.fact,
        m = Math.max(x.value, f.value);
      for (const [key, v] of [
        ["Claim", x.value],
        ["Source", f.value],
      ]) {
        const bar = document.createElement("div");
        bar.className = "factBar";
        bar.textContent = key + " · " + money(v);
        bar.style.setProperty("--w", (100 * v) / m + "%");
        box.append(bar);
      }
      const a = document.createElement("a");
      a.href = links[f.company];
      a.textContent = f.company + " · " + f.period + " · " + f.metric + " ↗";
      box.append(a);
    }
    el("factCards").append(box);
  }
}
el("factsTable").innerHTML = facts
  .map(
    (f) =>
      "<tr><td>" +
      f.company +
      "</td><td>" +
      f.period +
      "</td><td>" +
      f.metric +
      "</td><td>" +
      money(f.value) +
      "</td></tr>",
  )
  .join("");
el("claims").oninput = draw;
el("examples").onclick = () => {
  el("claims").value = examples.join("\n");
  draw();
};
el("examples").click();
el("saveFacts").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
  );
  a.download = "claim-audit.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
