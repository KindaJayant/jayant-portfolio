import {report} from './stability.mjs';
import {ranking} from "./ranking.mjs";
const $ = (id) => document.getElementById(id);
const fmt = (n) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
async function load(path) {
  const r = await fetch(path);
  if (!r.ok) throw Error(path);
  if (path.endsWith("json")) return r.json();
  return (await r.text())
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => l.split(","));
}
const [banks, voices, rows, series] = await Promise.all(
  [
    "context.json",
    "voices.json",
    "../second-attempt/banks.csv",
    "../second-attempt/trends.csv",
  ].map(load),
);
for (const d of banks) {
  const row = (k) =>
    rows.find(
      ([role, name]) => role === k && name.replace(/ Ltd\.$/, "") === d.name,
    );
  const r = row("remitter"),
    b = row("beneficiary");
  d.out = Math.round(r[5] * 100);
  d.in = Math.round(b[5] * 100);
  d.approved = +r[3];
  const s = series
    .find((x) => x[0] === d.name)
    ?.slice(1)
    .map((x) => Math.round(x * 100))
    .sort((a, b) => a - b);
  if (s) {
    d.typical = (s[5] + s[6]) / 2;
    d.worst = s[11];
  }
  d.reported = d.hours.filter((x) => x != null);
}
function view(i) {
  const {pick,metric,rows,description}=ranking(i,banks,series);
  $("pick").innerHTML=pick;
  $("metric").textContent=metric;
  $("ranking").classList.toggle("hasTrend", i===0);
  $("ranking").innerHTML=rows;
  $("legend").textContent=description;
}
function tabs(id, f) {
  const buttons = [...$(id).children];
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        buttons.forEach((el) =>
          el.setAttribute("aria-pressed", String(el === b)),
        );
        f(i);
      }),
  );
  // The opening ranking is already rendered by render.mjs.
  if (id !== "use") buttons[0].click();
}
tabs("use", view);
function compare() {
  const [a, b] = ["a", "b"].map((id) => banks[$(id).value]);
  if (a === b) {
    $("results").textContent = "Choose two different banks.";
    return;
  }
  const defs = [
    ["Typical sending declines", "typical"],
    ["Worst month for sending", "worst"],
    ["November sending declines", "out"],
    ["November receiving declines", "in"],
    ["November approvals", "approved"],
    ["National ATMs", "atms"],
    ["Off-site ATMs", "offsite"],
  ];
  $("results").innerHTML =
    '<p class="caption">Declines per 10,000 attempts · Dec 2025 to Nov 2026 or November alone as marked. Highlighted figures lead on that measure.</p>' +
    defs
      .map(([label, k]) => {
        const dir = ["approved", "atms", "offsite"].includes(k) ? 1 : -1;
        const cell = (d, e) =>
          `<b class="${e[k] != null && d[k] != null && (d[k] - e[k]) * dir > 0 ? "better" : ""}">${d[k] == null ? "—" : fmt(d[k]) + (k === "approved" ? "%" : "")}</b>`;
        return `<div class="line">${cell(a, b)}<span>${label}</span>${cell(b, a)}</div>`;
      })
      .join("") +
    `<p class="caption">${a.short} · ${a.reported.length} monthly downtime listings. ${b.short} · ${b.reported.length}. Reporting gaps prevent a fair uptime ranking.</p>` + report(a,b,series);
}
for (const id of ["a", "b"]) {
  $(id).innerHTML = banks
    .map((b, i) => `<option value="${i}">${b.short}</option>`)
    .join("");
  $(id).onchange = compare;
}
$("a").value = 3;
compare();
const months = "Dec Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov".split(" ");
$("calendar").innerHTML =
  "<span></span>" + months.map((m) => `<small>${m}</small>`).join("");
banks.forEach((d) => {
  const label = document.createElement("b");
  label.textContent = d.short;
  $("calendar").append(label);
  d.hours.forEach((h, i) => {
    const btn = document.createElement(h == null ? "span" : "button");
    if (h == null) btn.textContent = "–";
    else {
      const description =
        d.name +
        " · " +
        months[i] +
        " " +
        (i ? 2026 : 2025) +
        " · " +
        fmt(h) +
        " hours of reported downtime";
      btn.title = description;
      btn.setAttribute("aria-label", description);
      btn.className = h < 1 ? "low" : h < 4 ? "mid" : "high";
      btn.onclick = () => {
        $("reading").textContent = description;
        document
          .querySelectorAll("#calendar button")
          .forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      };
    }
    $("calendar").append(btn);
  });
});
document.querySelector("#calendar button").click();
$("complaintChart").innerHTML = [
  ["2023–24", 54364, 22.48],
  ["2024–25", 46700, 19.33],
  ["2025–26", 50000, 17.17],
]
  .map(
    ([y, n, p]) =>
      `<div class="rank"><div class="row"><span>${y}</span><strong>${fmt(n)} · ${p}%</strong></div><b style="width:${(100 * n) / 54364}%"></b></div>`,
  )
  .join("");
$("escalations").innerHTML = banks
  .filter((d) => d.complaints)
  .map((d) => {
    const [a, b] = d.complaints;
    return `<div><span>${d.short}</span><span>${fmt(a)} → ${fmt(b)}</span><b style="color:var(--${a > b ? "ink" : "second"})">${b > a ? "+" : ""}${Math.round(100 * (b / a - 1))}%</b></div>`;
  })
  .join("");
$("themes").textContent = [...$("topic").options].slice(1)
  .map(o => o.value + " · " + voices.filter(v => v[0] === o.value).length)
  .join("   /   ") + ". These counts describe the selected sources. Reports may cover the same outage.";
function stories() {
  const items = voices.filter(
    (r) => !$("topic").selectedIndex || r[0] === $("topic").value,
  );
  $("n").textContent = items.length + " sources";
  $("stories").innerHTML = items
    .map(
      ([tag, source, title, issue, idea, url]) =>
        `<article><span class="kicker">${tag}</span><h3>${title}</h3><p>${issue}</p><p><strong>Design response</strong> · ${idea}</p><a href="${url}">${source} ↗</a></article>`,
    )
    .join("");
}
$("topic").onchange = stories;
stories();
tabs(
  "states",
  (i) =>
    ($("message").textContent = [
      "Checking payment · The debit is unresolved. Keep this order open and check its status before paying again.",
      "Paid · The merchant confirmed receipt. Show the receipt for this order.",
      "Unpaid · The provider confirmed a technical decline. No debit or other attempt is outstanding. Another payment is available.",
    ][i]),
);

// Show the full distribution behind the median, using a common baseline.
const paths = series
  .map(([name, ...rates]) => {
    const values = rates.map((r) => Math.round(+r * 100)),
      sorted = [...values].sort((a, b) => a - b);
    return {
      name,
      values,
      median: (sorted[5] + sorted[6]) / 2,
      peak: sorted[11],
    };
  })
  .sort((a, b) => a.median - b.median);
const dates = [
  "Dec 2025",
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov 2026",
];
function drawHistory() {
  const index = +$("focusMonth").value;
  const scale = Math.ceil(Math.max(...paths.map((x) => x.peak)) / 10) * 10;
  $("focusMonth").setAttribute("aria-valuetext", dates[index]);
  $("monthText").textContent =
    dates[index] + (index > 0 && index < 11 ? " 2026" : "");
  $("historyGrid").innerHTML = paths
    .map(({ name, values, median, peak }) => {
      const points = values.map((v, i) => [8 + i * 24, 100 - (90 * v) / scale]);
      const line = points.map((p) => p.join(",")).join(" ");
      return `<div><div class="sparkTitle">${name} <b>${values[index]}</b></div>
 <svg viewBox="0 0 280 110" role="img" aria-label="${name}, monthly declines per ten thousand: ${values.join(", ")}">
 <path d="M8 10H272M8 55H272M8 100H272" stroke="var(--line)"/>
 <polygon points="8,100 ${line} 272,100" fill="var(--ink)" opacity=".09"/>
 <polyline points="${line}" fill="none" stroke="var(--ink)" stroke-width="2.5"/>
 <path d="M${points[index][0]} 6V100" stroke="var(--second)" stroke-dasharray="3 3"/>
 <circle cx="${points[index][0]}" cy="${points[index][1]}" r="5" fill="var(--second)"/>
 </svg><div class="sparkTitle">Median ${median}<span>Peak ${peak} · ${dates[values.indexOf(peak)]}</span></div></div>`;
    })
    .join("");
}
$("focusMonth").oninput = drawHistory;
drawHistory();
import { brokers, audit } from "./brokers.mjs";
const sourceLink = (id) =>
  "https://enit.nseindia.com/MemDirWeb/brokerDetailPage_Beta?h_MemType=members&memID=" +
  id;
const summary = brokers.map(([name, id, r]) => [name, id, audit(r)]);
$("brokerTotals").innerHTML = summary
  .map(
    ([name, id, [open, received, closed, end]], idx) =>
      `<button data-id="${idx}">${name}<b>${open} → ${end}</b><span>${end === open ? "Unchanged" : Math.abs(end - open) + (end > open ? " more" : " fewer")} pending</span></button>`,
  )
  .join("");
const brokerButtons = [...$("brokerTotals").children];
function brokerView(index) {
  const [name, id, periods] = brokers[index],
    [open, received, closed, end] = audit(periods);
  brokerButtons.forEach((b, i) => b.setAttribute("aria-pressed", index === i));
  $("brokerTitle").textContent = name;
  $("brokerDesc").textContent =
    open +
    " opening + " +
    received +
    " received − " +
    closed +
    " closed = " +
    end +
    " still pending. " +
    [
      "More cases closed than arrived, but the queue grew in three consecutive periods after P2.",
      "The queue nearly doubled in P4. Closures then hit 180 in P5, bringing it back below 100. An unchanged ending balance hides the spike.",
      "The pending count fell by 76. That tells us the queue shrank, but says nothing about the age of the remaining 51 cases.",
      "The queue returned to 57 in P5 before rising by 20 in the final period. Request age buckets before assuming a staffing issue.",
    ][index];
  $("brokerPlot").innerHTML = periods
    .map(
      ([o, r, c, p], i) =>
        `<div><div class="pairBars"><span data-count="${r}" style="height:${r / 2}%">${r}</span><span data-count="${c}" style="height:${c / 2}%">${c}</span></div>P${i + 1}<b>${p}</b></div>`,
    )
    .join("");
  $("brokerLink").href = sourceLink(id);
  $("brokerLedger").innerHTML =
    "<tr><th>Period</th><th>Open</th><th>In</th><th>Closed</th><th>Left</th></tr>" +
    periods
      .map(
        (row, i) =>
          "<tr><td>P" +
          (i + 1) +
          "</td>" +
          row.map((n) => "<td>" + n + "</td>").join("") +
          "</tr>",
      )
      .join("");
}
brokerButtons.forEach((b, i) => (b.onclick = () => brokerView(i)));
brokerView(1);
$("brokerCsv").onclick = () => {
  const csv = [
    "broker,relative_period,opening,received,closed,pending,source",
    ...brokers.flatMap(([name, id, r]) =>
      r.map((row, i) => [name, i + 1, ...row, sourceLink(id)].join(",")),
    ),
  ].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = "broker-complaints.csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

// FY26 flows divided by rounded March-end stocks, not customer probabilities.
const denominators = [
  ["SBI",530,"https://nsearchives.nseindia.com/annual_reports/AR_29279_SBIN_2025_2026_A_22551017_26052026223038.pdf#page=7"],
  ["HDFC",100.6,"https://www.sec.gov/Archives/edgar/data/1144967/000119312526322004/d88195d20f.htm"],
  ["Axis",54,"https://www.axis.bank.in/about-us/corporate-profile"],
  ["PNB",185.3,"https://pnb.bank.in/downloadprocess.aspx?fid=zacSfEB%2BU3AXx5zzlTC0Ag%3D%3D#page=107"],
  ["Kotak",52,"https://www.kotak.bank.in/content/dam/Kotak/investor-relation/Financial-Result/QuarterlyReport/FY-2026/q4/PressRelease/Q4FY26_Press-Release.pdf#page=2"],
].map(([name,base,source])=>{
  const count=banks.find(b=>b.short===name).complaints[1];
  return {name,base,source,count,rate:count/base};
});
function adjusted() {
  const key=$("scaleBy").value;
  const ordered=[...denominators].sort((a,b)=>b[key]-a[key]);
  $("baseChart").innerHTML=ordered.map(b=>`
    <div class="baseRow">
      <a href="${b.source}" aria-label="${b.name} customer source">${b.name} ↗</a>
      <span class="baseTrack"><i style="width:${100*b[key]/ordered[0][key]}%"></i></span>
      <strong>${Math.round(b[key]).toLocaleString('en-IN')}</strong>
      <small>${b.count.toLocaleString("en-IN")} escalations · ${b.base}m${["PNB","HDFC"].includes(b.name)?"+":""} customers</small>
    </div>`).join("");
}
$("scaleBy").onchange=adjusted;
adjusted();
