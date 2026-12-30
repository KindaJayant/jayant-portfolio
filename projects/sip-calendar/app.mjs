import { explore } from "./explore.mjs";
import { funds, parse, testPlan, days, median } from "./model.mjs";
const $ = (id) => document.getElementById(id),
  codes = [
    120716, 120684, 118778, 119132, 118955, 118989, 119598, 119707, 119063,
  ],
  data = {};
const cash = (n) => "₹" + Math.round(n).toLocaleString("en-IN"),
  pct = (n) => (n > 0 ? "+" : "") + n.toFixed(2) + "%",
  month = (m) =>
    new Date(m + "-01T00:00:00Z").toLocaleString("en-GB", {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
let runs, rows, base, h;
function chart() {
  const w = $("plot").clientWidth,
    H = 244,
    step = (w - 48) / runs.length,
    max =
      Math.ceil(Math.max(...runs.map((r) => Math.abs(r.edge))) * 10) / 10 || 1;
  const tick = (x, y, t) =>
    '<text x="' +
    x +
    '" y="' +
    y +
    '" font-size="11" fill="#bec9ce">' +
    t +
    "</text>";
  let s = [-1, 0, 1]
    .map(
      (t) =>
        tick(0, 115 - 95 * t, (t * max).toFixed(1) + "%") +
        '<path d="M46 ' +
        (111 - 95 * t) +
        "H" +
        w +
        '" stroke="' +
        (t ? "#344047" : "#86929b") +
        '"/>',
    )
    .join("");
  runs.forEach((r, i) => {
    const v = (95 * r.edge) / max;
    s +=
      '<rect x="' +
      (47 + i * step) +
      '" y="' +
      (111 - Math.max(v, 0)) +
      '" width="' +
      step * 0.78 +
      '" height="' +
      Math.max(1, Math.abs(v)) +
      '" fill="' +
      (v > 0 ? "#7de5ce" : v < 0 ? "#ffab83" : "#aaa") +
      '"><title>' +
      month(r.start) +
      " · " +
      pct(r.edge) +
      "</title></rect>";
  });
  s +=
    tick(46, 235, month(runs[0].start)) +
    tick(w - 56, 235, month(runs.at(-1).start));
  $("plot").innerHTML =
    '<svg role="img" aria-label="Forward tests by investment start month. Inspect each result with the slider below." viewBox="0 0 ' +
    w +
    " " +
    H +
    '">' +
    s +
    "</svg>";
}
function inspect() {
  const r = runs[+$("window").value],
    d = r.pick + 1,
    a = r.future[r.pick],
    b = r.future[base - 1];
  $("date").textContent = month(r.start);
  $("case").textContent =
    "From " +
    month(rows[r.i - h].month) +
    " to " +
    month(rows[r.i - 1].month) +
    ", day " +
    d +
    " finished first. Lock that date and invest " +
    cash(h * 5000) +
    " in " +
    h +
    " monthly instalments through " +
    month(r.end) +
    ".";
  $("balance").innerHTML = [
    ["Pick · day " + d, a],
    ["Fixed · day " + base, b],
  ]
    .map(
      ([t, v]) =>
        "<div>" +
        t +
        "<strong>" +
        cash(v) +
        '</strong></div><i style="width:' +
        (100 * v) / Math.max(a, b) +
        '%"></i>',
    )
    .join("");
  $("difference").textContent =
    (r.delta === 0
      ? "Same balance"
      : cash(Math.abs(r.delta)) +
        (r.delta > 0 ? " ahead" : " behind") +
        " · " +
        pct(r.edge)) +
    " at a final NAV of ₹" +
    rows[r.i + h - 1].end.nav +
    ". Values rounded separately.";
  $("ledger").innerHTML = rows
    .slice(r.i, r.i + h)
    .map(
      (m) =>
        "<tr><td>" +
        month(m.month) +
        "</td>" +
        [m.buys[r.pick], m.buys[base - 1]]
          .map((x) => "<td>" + x.date + "</td><td>" + x.nav + "</td>")
          .join("") +
        "</tr>",
    )
    .join("");
}
function render() {
  h = +$("years").value;
  base = +$("base").value;
  rows = data[$("fund").value];
  runs = testPlan(rows, h, base);
  const wins = (day) => testPlan(rows, h, day).filter((r) => r.delta > 0).length;
  $("sensitivity").textContent =
    `The same strategy beat day 1 in ${wins(1)} of ${runs.length} periods and day 5 in ${wins(5)}. Adjacent periods share ${h - 1} months, so these are overlapping comparisons.`;
  const n = runs.filter((r) => r.delta > 0).length,
    t = runs.filter((r) => r.delta === 0).length;
  $("score").textContent = "Ahead in " + n + " of " + runs.length + " periods";
  $("median").innerHTML =
    pct(median(runs.map((r) => r.edge))) + "<span>Median difference</span>";
  $("explanation").textContent =
    "Pick the best day from the previous " +
    h +
    " months. Invest for the next " +
    h +
    " months. Compared with day " +
    base +
    ", the pick finished behind " +
    (runs.length - n - t) +
    " times and tied " +
    t +
    " times.";
  $("window").max = runs.length - 1;
  $("compare").textContent =
    "Each cell compares the historical pick with day " +
    base +
    " of the month.";
  $("matrix").innerHTML =
    "<div>Fund</div><span>1 year</span><span>2 years</span><span>3 years</span>";
  for (const k of codes) {
    $("matrix").insertAdjacentHTML("beforeend", "<div>" + funds[k] + "</div>");
    for (const len of [12, 24, 36]) {
      const v = median(testPlan(data[k], len, base).map((r) => r.edge)),
        b = document.createElement("button");
      b.style.background =
        "rgba(" +
        (v < 0 ? "253,145,98" : "85,215,180") +
        "," +
        Math.min(0.4, 0.06 + Math.abs(v) * 0.6) +
        ")";
      b.textContent = pct(v);
      b.setAttribute("aria-label", funds[k] + " " + len + " months " + pct(v));
      b.setAttribute("aria-pressed", k == $("fund").value && len === h);
      b.onclick = () => {
        $("fund").value = k;
        $("years").value = len;
        render();
        $("fund").focus();
        $("lab").scrollIntoView();
      };
      $("matrix").append(b);
    }
  }
  chart();
  extreme(false);
}
function extreme(high) {
  $("window").value = runs.reduce(
    (j, r, i) =>
      (high ? r.edge > runs[j].edge : r.edge < runs[j].edge) ? i : j,
    0,
  );
  inspect();
}
$("sources").innerHTML = codes
  .map(
    (k) =>
      "<div>" +
      funds[k] +
      ' · <a href="https://api.mfapi.in/mf/' +
      k +
      '">MFapi ' +
      k +
      '</a> · <a download href="' +
      k +
      '.csv">Daily CSV ↓</a></div>',
  )
  .join("");
try {
  await Promise.all(
    codes.map(async (k) => {
      const response = await fetch(k + ".csv");
      if (!response.ok) throw Error();
      data[k] = parse(await response.text());
      if (data[k].length !== 167) throw Error();
    }),
  );
  codes.forEach((k) => $("fund").add(new Option(funds[k], k)));
  days.forEach((d) => $("base").add(new Option("Day " + d, d)));
  $("base").value = 5;
  for (const id of ["years", "base", "fund"]) $(id).onchange = render;
  $("window").oninput = inspect;
  $("high").onclick = () => extreme(true);
  $("low").onclick = () => extreme(false);
  $("export").onclick = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [
          [
            "scheme,months,start,end,chosen_day,fixed_day,chosen_inr,fixed_inr,difference_pct",
            ...runs.map((r) =>
              [
                $("fund").value,
                h,
                r.start,
                r.end,
                r.pick + 1,
                base,
                r.future[r.pick],
                r.future[base - 1],
                r.edge,
              ].join(","),
            ),
          ].join("\n"),
        ],
        { type: "text/csv" },
      ),
    );
    a.download = "sip-" + $("fund").value + "-" + h + "-day" + base + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const yieldUI = () => globalThis.scheduler?.yield?.() ?? new Promise(resolve => setTimeout(resolve, 0));
  await yieldUI();
  explore(data, codes);
  $("loading").hidden = true;
  await yieldUI();
  $("lab").hidden = false;
  render();
  // The browser tries to resolve these fragments while the explorer is hidden.
  if (["#growth","#reliability","#pause","#timing","#methods"].includes(location.hash) && scrollY === 0) {
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }
  new ResizeObserver(chart).observe($("plot"));
} catch (e) {
  $("lab").hidden = true;
  $("loading").hidden = false;
  $("loading").textContent =
    "The chart data could not load. Reload or use the source files below.";
  console.error(e);
}
