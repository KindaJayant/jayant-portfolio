import { analyze } from "./engine.mjs";
import { $, table, metrics, output } from "./ui.mjs";
const clean =
  "payment,account,amount\nP-401,C12,100.20\nP-402,C15,80.01\nP-403,C15,49.99\nP-401,C12,100.20";
const broken = clean + "\nP-402,C15,80.02\nP-404,C12,-2";
$("app").innerHTML =
  `<nav><button id="bad">Exceptions</button><button id="clean">Corrected batch</button><button id="swap">Alternate schema</button></nav>
<div class="grid"><section><h2>01 / Source CSV</h2><label>Unquoted rows · INR<textarea id="csv" maxlength="50000" rows="8"></textarea></label><label>Transaction ID<select id="tx"></select></label><label>Customer<select id="customer"></select></label><label>Amount<select id="amount"></select></label></section>
<div><section><h2>02 / Preflight</h2><div id="metrics"></div><div id="errors"></div><nav><button class="main" id="apply">Apply batch</button><button id="undo">Undo last batch</button></nav></section>
<section><h2>03 / Browser ledger</h2><div id="ledger"></div><button id="reset">Clear demo ledger</button></section></div></div>`;
const selects = ["tx", "customer", "amount"].map($);
let state = { ledger: [], previous: null };
try {
  state = JSON.parse(localStorage.getItem("databridge.v1")) || state;
} catch {}
const money = (x) => "₹" + (x / 100).toFixed(2);
function preview() {
  $("apply").disabled = true;
  $("undo").disabled = !state.previous;
  $("status").textContent = "";
  try {
    const r = analyze({
      csv: $("csv").value,
      columns: selects.map((x) => +x.value),
      ledger: state.ledger,
    });
    metrics("metrics", {
      Proposed: money(r.totalPaise),
      Replays: r.replays.length,
      Errors: r.errors.length,
    });
    if (r.errors.length) table("errors", ["Line", "ID", "Reason"], r.errors);
    else
      $("errors").textContent = r.additions.length
        ? r.additions.length + " ready to apply"
        : "Already imported. No changes.";
    $("apply").disabled = !!r.errors.length || !r.additions.length;
    table(
      "ledger",
      ["Payment", "Customer", "INR"],
      state.ledger.map(([id, c, v]) => [id, c, money(v)]),
    );
    output(r);
    return r;
  } catch (e) {
    $("metrics").textContent = "";
    $("errors").textContent = e.message;
    $("download").disabled = true;
    return null;
  } finally {
    $("download").disabled = !$("metrics").children.length;
  }
}
function save(next) {
  try {
    localStorage.setItem("databridge.v1", JSON.stringify(next));
    state = next;
    preview();
  } catch {
    $("status").textContent = "Storage unavailable. No changes applied.";
  }
}
function load(value, order = [0, 1, 2]) {
  $("csv").value = value;
  selects.forEach((s, i) => {
    s.replaceChildren(
      ...value
        .split("\n")[0]
        .split(",")
        .map((v, j) => new Option(v, String(j))),
    );
    s.selectedIndex = order[i];
    s.onchange = preview;
  });
  preview();
}
$("csv").oninput = () =>
  load(
    $("csv").value,
    selects.map((s) => s.selectedIndex),
  );
$("bad").onclick = () => load(broken);
$("clean").onclick = () => load(clean);
$("swap").onclick = () => load("inr,customer_id,reference\n19.75,C16,P-405");
$("apply").onclick = () => {
  const r = preview();
  if (r && !$("apply").disabled)
    save({ ledger: r.next, previous: state.ledger });
};
$("undo").onclick = () => save({ ledger: state.previous, previous: null });
$("reset").onclick = () => save({ ledger: [], previous: null });
load(broken);
