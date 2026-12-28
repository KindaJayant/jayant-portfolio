import { analyze, sample } from "./engine.mjs";
import { $, table, metrics, output, el } from "./ui.mjs";
$("app").innerHTML =
  `<nav><button id="standard">Pool saturation</button><button id="noise">Unrelated release</button><button id="ongoing">No rollback</button></nav>
<div class="grid"><div><section><h2>Signal review</h2><label>Service<select id="service"></select></label><label>Lookback and recovery window<select id="window"><option value="10">10 min</option><option value="2">2 min</option><option value="30">30 min</option></select></label>
<p id="summary" aria-live="polite"></p><ol id="signals"></ol><div id="phases"></div></section>
<section><h2>Handoff</h2><pre id="notes"></pre><button id="copy">Copy incident notes</button></section></div>
<section><h2>Event stream</h2><div id="metrics"></div><div id="timeline"></div></section></div>
<details><summary>Edit synthetic events</summary><label>Single day · HH:MM | service | deploy, rollback, db, error or ok | detail<textarea id="raw" rows="12"></textarea></label><button id="parse">Load events</button></details>`;
let events;
function render() {
  const r = analyze({
    events,
    service: $("service").value,
    window: +$("window").value,
  });
  $("status").textContent = "";
  $("summary").textContent = r.summary;
  const signals = r.signals.map((x) => x.lead + " min earlier · " + x.event[3]);
  $("signals").replaceChildren(...signals.map((x) => el("li", x)));
  metrics("metrics", {
    Events: r.timeline.length,
    Errors: r.timeline.filter((x) => x[2] === "error").length,
    Precursors: signals.length,
  });
  table(
    "timeline",
    ["UTC", "Type", "Evidence"],
    r.timeline.map(([time, , type, detail]) => [time, type, detail]),
  );
  table(
    "phases",
    ["Period", "Errors", "Requests"],
    r.phases.map(([p, n, t]) => [p, t ? n : "—", t]),
  );
  $("notes").textContent = [
    $("service").value + " / UTC",
    r.summary,
    ...signals,
    ...r.phases.map(
      ([p, n, t]) =>
        p + ": " + (t ? n + "/" + t + " failed" : "no requests observed"),
    ),
  ].join("\n");
  output({ ...r, notes: $("notes").textContent });
}
function load(rows) {
  try {
    if (!rows.length) throw Error("No events");
    analyze({ events: rows, service: rows[0][1] });
    events = rows;
    const services = [...new Set(rows.map((r) => r[1]))];
    $("service").replaceChildren(...services.map((v) => new Option(v, v)));
    $("service").value = services.includes("checkout")
      ? "checkout"
      : services[0];
    $("raw").value = rows.map((r) => r.join(" | ")).join("\n");
    render();
  } catch (e) {
    $("status").textContent =
      "Events rejected. Previous investigation retained. " + e.message;
  }
}
$("standard").onclick = () => load(sample);
$("noise").onclick = () =>
  load(
    sample.filter(
      (r) => r[1] !== "checkout" || !["deploy", "rollback"].includes(r[2]),
    ),
  );
$("ongoing").onclick = () => load(sample.slice(0, 11));
$("parse").onclick = () =>
  load(
    $("raw")
      .value.trim()
      .split("\n")
      .map((line) => line.split("|").map((x) => x.trim())),
  );
$("window").onchange = $("service").onchange = render;
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText($("notes").textContent);
    $("status").textContent = "Notes copied.";
  } catch {
    $("status").textContent = "Select the handoff text to copy manually.";
  }
};
load(sample);
