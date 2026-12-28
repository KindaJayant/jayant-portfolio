import { analyze } from "./engine.mjs";
import { $, table, metrics, output } from "./ui.mjs";
const clean =
  "payment,account,amount\nP-401,C12,100.20\nP-402,C15,80.01\nP-403,C15,49.99\nP-401,C12,100.20";
const broken = clean + "\nP-402,C15,80.02\nP-404,C12,-2";
$("app").innerHTML =
  `<nav><button id="bad">With errors</button><button id="clean">Corrected batch</button><button id="swap">New format</button></nav><div class="grid"><section><h2>Incoming payments</h2><div id="incoming"></div><details id="mapping"><summary>Edit CSV and column mapping</summary><label>Unquoted CSV · INR<textarea id="csv" maxlength="50000" rows="7"></textarea></label><div class="row"><label>Payment<select id="tx"></select></label><label>Customer<select id="customer"></select></label><label>Amount<select id="amount"></select></label></div></details></section><aside><h2>Batch summary</h2><div id="metrics"></div><div id="errors" aria-live="polite"></div><div class="row"><button class="main" id="apply">Apply batch</button><button id="undo">Undo import</button></div></aside></div><section class="book"><h2>Local ledger</h2><div id="ledger"></div><button id="reset">Clear ledger</button></section>`;
const tabs = document.querySelectorAll("nav button");
function active(button) {
  for (const t of tabs) t.setAttribute("aria-pressed", String(t === button));
}
active(tabs[0]);
for (const t of tabs) t.addEventListener("click", () => active(t));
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

    const seen = new Set(state.ledger.map((x) => x[0])),
      errors = new Map(r.errors.map((x) => [x[0], x[2]]));
    const items = $("csv")
      .value.trim()
      .split(/\r?\n/)
      .slice(1)
      .map((line, i) => {
        const values = line.split(",").map((x) => x.trim()),
          [id, c, v] = selects.map((s) => values[+s.value] || "—");
        const status = errors.has(i + 2)
          ? "Check"
          : seen.has(id)
            ? "Skipped"
            : "Ready";
        if (status === "Ready") seen.add(id);
        return [id, c, v, status];
      });
    table("incoming", ["Payment", "Client", "INR", "Status"], items);
    $("incoming")
      .querySelectorAll("td:last-child")
      .forEach(
        (td) =>
          (td.className =
            td.textContent === "Check"
              ? "bad"
              : td.textContent === "Ready"
                ? "good"
                : ""),
      );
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
    $("incoming").replaceChildren();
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
$("swap").onclick = () => {
  $("mapping").open = true;
  load("inr,customer_id,reference\n19.75,C16,P-405", [2, 1, 0]);
};
$("apply").onclick = () => {
  const r = preview();
  if (r && !$("apply").disabled)
    save({ ledger: r.next, previous: state.ledger });
};
$("undo").onclick = () => save({ ledger: state.previous, previous: null });
$("reset").onclick = () => save({ ledger: [], previous: null });
load(broken);
import { compare } from "./settlement.mjs";
$("app").insertAdjacentHTML(
  "afterbegin",
  `<section class="audit"><div class="auditHead"><div><small>Settlement review</small><h2>Do the deposits match?</h2></div><button id="repair">Load matching sample</button></div><div id="counts" aria-live="polite"></div><div id="distribution"></div><div id="diff"></div><details><summary>Compare two CSV files</summary><p>Paste fictional records or open a CSV. Use payment,account,amount in that order. Up to 500 rows per file.</p><div class="sources"><div><label>Orders<input type="file" id="left" accept=".csv"></label><textarea aria-label="Order CSV" rows="6" id="orders" maxlength="50000"></textarea></div><div><label>Bank deposits<input type="file" id="right" accept=".csv"></label><textarea aria-label="Bank CSV" rows="6" id="bank" maxlength="50000"></textarea></div></div></details><div class="row"><button id="only">Show all payments</button><button id="report">Download comparison</button></div><p role="status" id="readError"></p></section><h2>Import a batch into the local ledger</h2><p>This independent workflow checks incoming payments for conflicts and retries.</p>`,
);
const orders =
  clean.slice(0, clean.lastIndexOf("\n")) +
  "\nP-404,C22,40.00\nP-405,C13,25.00";
const deposits = orders
  .replace("80.01", "75.01")
  .replace("40.00", "45.00")
  .replace("P-405", "P-406");
let all = false,
  comparison;
function review() {
  $("diff").replaceChildren();
  $("distribution").removeAttribute("style");
  $("report").disabled = $("only").disabled = true;
  try {
    const r = compare($("orders").value, $("bank").value);
    comparison = r;
    const count = r.rows.length - r.matched;
    metrics("counts", {
      "Net difference": money(r.net),
      "Absolute differences": money(r.gross),
      Exceptions: count + " / " + r.rows.length,
    });
    $("distribution").style.setProperty(
      "--part",
      (100 * r.matched) / r.rows.length + "%",
    );
    const fmt = (v) => (v ? v.account + " · " + money(v.amount) : "—");
    if (count || all)
      table(
        "diff",
        ["Payment", "Order", "Deposit", "Result"],
        r.rows
          .filter((x) => all || x.status !== "Matched")
          .map((x) => [x.id, fmt(x.order), fmt(x.paid), x.status]),
      );
    else
      $("diff").textContent = "All payments match by ID, account and amount.";
    $("only").textContent = all ? "Show exceptions" : "Show all payments";
    $("report").disabled = $("only").disabled = false;
  } catch (e) {
    $("counts").textContent = e.message;
  }
}
$("only").onclick = () => {
  all = !all;
  review();
};
$("report").onclick = () => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(comparison, null, 2)], {
      type: "application/json",
    }),
  );
  a.download = "settlement.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
function example(fixed) {
  $("orders").value = orders;
  $("bank").value = fixed ? orders : deposits;
  $("repair").textContent = fixed ? "Restore sample" : "Load matching sample";
  $("repair").onclick = () => example(!fixed);
  all = false;
  for (const id of ["left", "right"]) $(id).value = "";
  $("readError").textContent = "";
  review();
}
for (const [id, target] of [
  ["left", "orders"],
  ["right", "bank"],
]) {
  $(target).oninput = review;
  $(id).onchange = async () => {
    const file = $(id).files[0];
    if (!file) return;
    try {
      if (file.size > 50000) throw Error();
      const value = await file.text();
      if (file !== $(id).files[0]) return;
      $(target).value = value;
      $("readError").textContent = "";
      review();
    } catch {
      $("readError").textContent =
        "File not loaded. Previous input retained. Use CSV files under 50 KB.";
      $(id).value = "";
    }
  };
}
example(false);
