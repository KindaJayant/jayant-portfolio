const $ = (id) => document.getElementById(id);
const response = await fetch("judges.csv");
const data = (await response.text())
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((row) => {
    const [name, ...nums] = row.split(",");
    const [overall, sense, mt, success, time, cost] = nums.map(Number);
    return { name, overall, sense, mt, success, time, cost };
  });
$("judge").innerHTML = data
  .map(({ name }, i) => `<option value="${i}">${name}</option>`)
  .join("");
$("judge").value = "1";
function show() {
  const d = data[+$("judge").value];
  $("total").innerHTML =
    `<strong>${d.overall}%</strong><span>4 tasks · equal weight</span>`;
  $("tasks").innerHTML = [
    ["JudgeSense", d.sense],
    ["MT-Bench", d.mt],
  ]
    .map(
      ([name, n]) =>
        `<div><span>${name}</span><div><i style="width:${n}%"></i></div><b>${n}%</b></div>`,
    )
    .join("");
  $("ops").innerHTML =
    `<div><small>Mean latency</small><br>${d.time.toFixed(2)} s</div><div><small>Per 1k results</small><br>$${(d.cost * 1000).toFixed(2)}</div><div><small>Non-empty</small><br>${d.success}%</div>`;
  $("scores").innerHTML = data
    .map(
      (m) =>
        `<tr class="${m === d ? "chosen" : ""}"><th>${m.name}</th><td>${m.overall}%</td><td>${m.success}%</td><td>${m.time.toFixed(2)} s</td><td>$${m.cost.toFixed(5)}</td></tr>`,
    )
    .join("");
  mix();
}
function mix() {
  const n = +$("mix").value;
  $("share").textContent = n.toLocaleString("en-US");
  const max = Math.max(...data.map((d) => d.cost));
  $("bars").innerHTML = data
    .map(
      (d, i) =>
        `<div class="rank ${i === +$("judge").value ? "chosen" : ""}"><div class="row">${d.name}<strong>$${(d.cost * n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></div><b style="width:${(100 * d.cost) / max}%"></b></div>`,
    )
    .join("");
}
$("judge").onchange = show;
$("mix").oninput = mix;
$("original").onclick = () => {
  $("mix").value = 100000;
  mix();
};
show();
const candidates = (await (await fetch("candidates.csv")).text())
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((r) => r.split(","));
function compare() {
  const k = +$("domain").value;
  $("candidate").innerHTML = [...candidates]
    .sort((a, b) => b[k] - a[k])
    .map(
      (d) =>
        `<div class="rank"><div class="row"><span>${d[0]} <small>${d[1]}</small></span><strong>${d[k]}%</strong></div><b style="width:${d[k]}%"></b></div>`,
    )
    .join("");
}
$("domain").onchange = compare;
compare();
function action(s, l) {
  if (l === "settled") return "paid";
  if (l === "stale" || l === "debit" || s === "paid") return "verify";
  if (s === "failed") return "retry";
  if (s === "business") return "limit";
  return "wait";
}
const copy = {
  paid: [
    "Payment complete",
    "This order is paid. View your receipt. If you see another debit, contact support.",
  ],
  verify: [
    "Check the transaction",
    "The payment records need checking. Don’t pay again. Open the status page or contact support.",
  ],
  retry: [
    "Offer another attempt",
    "The bank confirmed a technical decline and this order has no open payment. You can try again or choose another linked account.",
  ],
  limit: [
    "Explain the limit",
    "The bank reported an account limit. Check the limit with your bank.",
  ],
  wait: [
    "Wait for confirmation",
    "We haven’t received a final response. Check the status before making another payment.",
  ],
};
function explain() {
  const [title, message] = copy[action($("status").value, $("ledger").value)];
  $("outcome").innerHTML = `<h3>${title}</h3><p class="note">${message}</p>`;
}
$("status").onchange = $("ledger").onchange = explain;
explain();
const expected = [
  ["verify", "wait", "paid", "verify"],
  ["verify", "retry", "paid", "verify"],
  ["verify", "verify", "paid", "verify"],
  ["verify", "limit", "paid", "verify"],
];
for (const s of $("status").options)
  for (const l of $("ledger").options) {
    const a = action(s.value, l.value),
      p = document.createElement("p");
    p.textContent =
      (a === expected[s.index][l.index] ? "✓" : "Mismatch") +
      " " +
      s.text +
      " · " +
      l.text +
      " → " +
      copy[a][0];
    $("checks").append(p);
  }
