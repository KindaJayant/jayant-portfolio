import { analyze } from "./engine.mjs";
import { $, table, metrics, output } from "./ui.mjs";
const clean =
  "payment,account,amount\nP-401,C12,100.20\nP-402,C15,80.01\nP-403,C15,49.99\nP-401,C12,100.20";
const broken = clean + "\nP-402,C15,80.02\nP-404,C12,-2";
$("app").innerHTML =
  `<details id="advanced"><summary>Advanced · Test importing payments into a local ledger</summary><p>This separate example saves a batch in this browser. Try the corrected file, then undo the import.</p><nav><button id="bad">Invalid file</button><button id="clean">Corrected batch</button><button id="swap">New format</button></nav><div class="grid"><section><h2>Incoming payments</h2><div id="incoming"></div><details id="mapping"><summary>Edit CSV and column mapping</summary><label>Unquoted CSV · INR<textarea id="csv" maxlength="50000" rows="7"></textarea></label><div class="row"><label>Payment<select id="tx"></select></label><label>Customer<select id="customer"></select></label><label>Amount<select id="amount"></select></label></div></details></section><aside><h2>Batch summary</h2><div id="metrics"></div><div id="errors" aria-live="polite"></div><div class="row"><button class="main" id="apply">Apply batch</button><button id="undo">Undo import</button></div></aside></div><section class="book"><h2>Local ledger</h2><div id="ledger"></div><button id="reset">Clear ledger</button></section><div id="exportSlot"></div></details>`;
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
$("exportSlot").append($("download"));
$("app").insertAdjacentHTML(
  "afterbegin",
  `
<div class="switcher"><button id="sample">Try the example</button><button id="custom">Compare my files</button></div>
<div id="intro"><h1>Did every order get paid?</h1><p id="story">Your shop recorded five orders. The bank shows five deposits for the same total. Check the payment IDs to see what went wrong.</p></div>
<section id="files" hidden><h2>Choose two CSV files</h2><p>Use fictional data. Both files need the header <code>payment,account,amount</code> and up to 500 rows with amounts in rupees. Files stay in your browser.</p><div class="sources"><div><label>1. Shop orders<input type="file" id="left" accept=".csv"></label><textarea aria-label="Order CSV" rows="5" id="orders" maxlength="50000"></textarea></div><div><label>2. Bank deposits<input type="file" id="right" accept=".csv"></label><textarea aria-label="Bank CSV" rows="5" id="bank" maxlength="50000"></textarea></div></div><p id="readError" role="status"></p></section>
<div id="receipts"><div><span>Shop orders</span><b id="due"></b><small id="orderN"></small></div><div><span>Bank deposits</span><b id="paid"></b><small id="paidN"></small></div></div>
<div id="flow" hidden></div>
<div id="counts" aria-live="polite"></div>
<section id="guide"><div class="guidebar"><span id="step"></span><button id="next">Next issue →</button></div><div aria-live="polite"><h2 id="explain"></h2><p id="action"></p></div></section>
<section class="audit"><div class="auditHead"><h2>Payment details</h2><button id="only">Show all payments</button></div><div id="diff"></div><div class="row"><button id="repair">See corrected example</button><button id="report">Download report ↓</button></div></section>`,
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
let cursor = 0,
  custom = false;
const drafts = ["payment,account,amount\n", "payment,account,amount\n"];
function explain(x) {
  if (!x.order)
    return [
      "Deposit " + x.id + " has no order",
      "Check the bank reference before crediting " +
        money(x.paid.amount) +
        " to a customer. It could belong to an order with a different ID.",
    ];
  if (!x.paid)
    return [
      "No deposit for " + x.id,
      "The shop expected " +
        money(x.order.amount) +
        ". Check whether the payment is still pending or appears under another reference.",
    ];
  if (x.status === "Wrong account")
    return [
      x.id + " went to a different account",
      "The order lists " +
        x.order.account +
        " but the deposit lists " +
        x.paid.account +
        ". Verify both accounts before marking it paid.",
    ];
  return [
    x.id +
      " is " +
      money(Math.abs(x.delta)) +
      (x.delta < 0 ? " short" : " over"),
    "The shop expected " +
      money(x.order.amount) +
      " and the bank recorded " +
      money(x.paid.amount) +
      ". " +
      (x.delta < 0
        ? "Check for a fee or partial payment."
        : "Check whether the extra amount belongs to another order."),
  ];
}
function review() {
  $("diff").replaceChildren();
  for (const id of ["report", "only"]) $(id).disabled = true;
  for (const id of ["receipts", "guide", "flow"]) $(id).hidden = true;
  $("repair").hidden = custom;
  try {
    if (
      custom &&
      [$("orders"), $("bank")].some(
        (x) => x.value.trim().split("\n").length < 2,
      )
    ) {
      $("counts").textContent = "Add rows to both files to start comparing.";
      return;
    }
    const r = compare($("orders").value, $("bank").value);
    comparison = r;
    const issues = r.rows.filter((x) => x.status !== "Matched"),
      count = issues.length;
    $("receipts").hidden = false;
    for (const [key, id, n, unit] of [
      ["order", "due", "orderN", "order"],
      ["paid", "paid", "paidN", "deposit"],
    ]) {
      const a = r.rows.map((x) => x[key]).filter(Boolean);
      $(id).textContent = money(a.reduce((s, v) => s + v.amount, 0));
      $(n).textContent = a.length + " " + unit + (a.length === 1 ? "" : "s");
    }
    const under = (r.gross - r.net) / 2,
      over = (r.gross + r.net) / 2;
    $("flow").hidden = !count;
    $("flow").innerHTML =
      `<div class="flowLabel"><b>${money(under)} short</b><b>${money(over)} extra</b></div>
    <div class="tracks"><div><i style="width:${(100 * under) / Math.max(1, under, over)}%"></i></div><div><i style="width:${(100 * over) / Math.max(1, under, over)}%"></i></div></div>
    <p>${under && over ? money(Math.min(under, over)) + " on each side cancels out in the total. " : ""}Short and extra amounts compare payment IDs. A wrong account can still balance.</p>`;
    $("counts").textContent = count
      ? (r.net === 0
          ? "Same total, but "
          : money(Math.abs(r.net)) + (r.net < 0 ? " short. " : " extra. ")) +
        count +
        " / " +
        r.rows.length +
        " payment IDs need review."
      : "All " + r.rows.length + " payments match.";
    cursor = cursor % Math.max(1, count);
    if (count) {
      $("guide").hidden = false;
      $("step").textContent = "Issue " + (cursor + 1) + " of " + count;
      const [title, action] = explain(issues[cursor]);
      $("explain").textContent = title;
      $("action").textContent = action;
      $("next").hidden = count < 2;
      $("next").textContent =
        cursor === count - 1 ? "First issue ↺" : "Next issue →";
      $("next").onclick = () => {
        cursor++;
        review();
      };
    }
    const fmt = (v) => (v ? money(v.amount) : "—");
    if (count || all) {
      const visible = all ? r.rows : issues;
      table(
        "diff",
        ["Payment", "Order", "Deposit", "Finding"],
        visible.map((x) => [
          x.id,
          fmt(x.order),
          fmt(x.paid),
          x.status === "Amount mismatch"
            ? money(Math.abs(x.delta)) + (x.delta < 0 ? " short" : " over")
            : x.status,
        ]),
      );
      const tr = $("diff").querySelectorAll("tr");
      visible.forEach((x, i) => {
        if (x === issues[cursor]) tr[i + 1].className = "selected";
      });
    } else
      $("diff").textContent = "All payments match by ID, account and amount.";
    $("only").textContent = all ? "Show issues only" : "Show all payments";
    $("report").disabled = $("only").disabled = false;
  } catch (e) {
    $("counts").textContent = e.message;
  }
}
function mode(useFiles) {
  if (custom === useFiles) return;
  if (custom) {
    drafts[0] = $("orders").value;
    drafts[1] = $("bank").value;
  }
  custom = useFiles;
  cursor = 0;
  all = false;
  $("files").hidden = !custom;
  $("intro").hidden = custom;
  $("sample").setAttribute("aria-pressed", String(!custom));
  $("custom").setAttribute("aria-pressed", String(custom));
  if (!custom) return example(false);
  $("orders").value = drafts[0];
  $("bank").value = drafts[1];
  review();
}
$("sample").setAttribute("aria-pressed", "true");
$("sample").onclick = () => mode(false);
$("custom").onclick = () => mode(true);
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
  cursor = 0;
  $("story").textContent = fixed
    ? "The corrected example now has a matching deposit for every order. Switch back to see how two errors cancelled each other out."
    : "Your shop recorded five orders. The bank shows five deposits for the same total. Check the payment IDs to see what went wrong.";
  $("orders").value = orders;
  $("bank").value = fixed ? orders : deposits;
  $("repair").textContent = fixed
    ? "Show original example"
    : "See corrected example";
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
      if (!custom || file !== $(id).files[0]) return;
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
