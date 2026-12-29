const el = (id) => document.getElementById(id);
async function read(file) {
  const r = await fetch(file + ".csv");
  if (!r.ok) throw Error(file);
  return (await r.text())
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((line) => line.split(","));
}
const fmt = (n) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const [annual, trend, bank] = await Promise.all(
  ["annual", "trends", "banks"].map(read),
);
function plot(value) {
  const vals = annual.map((r) => (value ? +r[2] : r[1] / 100));
  const x = (i) => 38 + i * 110,
    y = (v) => 215 - (v / (value ? 350 : 250)) * 172;
  const pts = vals.map((v, i) => x(i) + "," + y(v)).join(" ");
  el("value").setAttribute("aria-pressed", String(value));
  el("volume").setAttribute("aria-pressed", String(!value));
  el("total").innerHTML =
    `<strong>${value ? "₹" : ""}${vals[4].toFixed(1)}<small>${value ? " lakh crore" : " billion"}</small></strong><span>${(vals[4] / vals[0]).toFixed(2)}× since FY22</span>`;
  el("growth").innerHTML =
    `<svg viewBox="0 0 516 265" role="img" aria-label="Annual UPI ${value ? "value in lakh crore" : "volume in billions"} from FY22 to FY26. Exact values below.">
 <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity=".015"/></linearGradient></defs>
 ${[43, 86, 129, 172, 215].map((h) => `<path d="M38 ${h}H478" stroke="var(--line)" stroke-dasharray="4 5"/>`).join("")}
 <polygon points="38,215 ${pts} 478,215" fill="url(#area)"/><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="3"/>
 ${vals.map((v, i) => `<g transform="translate(${x(i)},0)" text-anchor="middle"><circle cy="${y(v)}" r="6" stroke="var(--bg)" stroke-width="2" fill="currentColor"/><text y="${y(v) - 18}" fill="var(--text)" font-size="19">${v.toFixed(1)}</text><text y="249" font-size="18" fill="var(--muted)">FY${i + 22}</text></g>`).join("")}</svg>`;
}
el("value").onclick = () => plot(true);
el("volume").onclick = () => plot(false);
plot(false);
el("years").innerHTML = annual
  .map(
    ([year, n, v]) =>
      `<tr><th>${year}</th><td>${fmt(+n)}</td><td>${v}</td><td>₹${fmt(Math.round((v * 1e5) / n))}</td></tr>`,
  )
  .join("");
const data = trend.map(([name, ...rates]) => {
  const series = rates.map((x) => Math.round(x * 100)),
    s = [...series].sort((a, b) => a - b);
  return {
    name,
    series,
    median: (s[5] + s[6]) / 2,
    peak: s[11],
    last: series[11],
  };
});
function draw() {
  const key = el("sort").value;
  el("heat").innerHTML =
    '<b class="blank">Bank</b>' +
    "Dec Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov"
      .split(" ")
      .map((m) => '<div class="month">' + m + "</div>")
      .join("") +
    '<div class="blank">' +
    { median: "Median", peak: "Peak", last: "Nov" }[key] +
    "</div>" +
    [...data]
      .sort((a, b) => a[key] - b[key])
      .map(
        (d, i) =>
          `<b style="--row:${2 * i + 2}">${d.name}</b>` +
          d.series
            .map(
              (v) =>
                `<span style="background:color-mix(in srgb,#ffbd70 ${Math.round(Math.sqrt(v / 109) * 100)}%,#192028);color:${v < 25 ? "#fff" : "#050608"}">${v}</span>`,
            )
            .join("") +
          `<div class="median" style="--row:${2 * i + 2}">${d[key]}</div>`,
      )
      .join("");
}
el("sort").onchange = draw;
draw();
let month = 10;
const months = "Dec Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov".split(" ");
el("month").innerHTML = months
  .map(
    (m, i) =>
      `<button data-idx="${i}" aria-label="${m} ${i ? 2026 : 2025}">${m}</button>`,
  )
  .join("");
for (const button of el("month").children)
  button.onclick = () => {
    month = +button.dataset.idx;
    compare();
  };
function compare() {
  const [a, b] = ["left", "right"].map((id) => data[el(id).value]);
  const wins = a.series.filter((v, i) => v < b.series[i]).length,
    ties = a.series.filter((v, i) => v === b.series[i]).length;
  const short = el("lines").clientWidth < 560;
  const w = short ? 360 : 900,
    step = (w - 50) / 11,
    x = (i) => 37 + i * step,
    max = Math.ceil(Math.max(a.peak, b.peak) / 20) * 20,
    y = (v) => 204 - (v / max) * 182;
  el("lines").innerHTML =
    `<svg viewBox="0 0 ${w} ${short ? 216 : 235}" role="img" aria-label="Monthly decline rates. Choose a month below for exact values.">
 ${[0, 1, 2, 3, 4].map((i) => `<path d="M37 ${y((max * i) / 4)}H${w - 13}" stroke="var(--line)" stroke-dasharray="4 5"/><text x="26" text-anchor="end" y="${y((max * i) / 4) + 4}" font-size="13" fill="var(--muted)">${(max * i) / 4}</text>`).join("")}
 <path d="M${x(month)} 12V210" stroke="var(--muted)" stroke-dasharray="3 4"/>
 ${[a, b].map((d, j) => `<g stroke="${j ? "var(--second)" : "var(--ink)"}" stroke-width="2.5"><polyline fill="none" points="${d.series.map((v, i) => x(i) + "," + y(v)).join(" ")}" ${j ? 'stroke-dasharray="6 3"' : ""}/>${d.series.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${i === month ? 6 : 3}" fill="var(--panel)"/>`).join("")}</g>`).join("")}
 ${(short ? [] : months).map((m, i) => `<text text-anchor="middle" x="${x(i)}" y="229" font-size="${short ? 11 : 14}" fill="${month === i ? "var(--text)" : "var(--muted)"}">${m}</text>`).join("")}</svg>`;
  for (const button of el("month").children)
    button.setAttribute("aria-pressed", String(+button.dataset.idx === month));
  [a, b].forEach(
    (d, i) => (el(i ? "bRate" : "aRate").textContent = d.series[month]),
  );
  el("contrast").textContent =
    a === b
      ? "Choose two different banks."
      : `${months[month]} ${month ? 2026 : 2025} · ${a.name} recorded ${a.series[month]} declines per 10,000 versus ${b.series[month]} for ${b.name}. ${wins >= 12 - wins - ties ? a.name : b.name} had fewer declines in ${Math.max(wins, 12 - wins - ties)} of 12 months.${ties ? " Tied in " + ties + "." : ""}`;
}
new ResizeObserver(() => compare()).observe(el("lines"));
for (const id of ["left", "right"]) {
  el(id).innerHTML = data
    .map((d, i) => `<option value="${i}">${d.name}</option>`)
    .join("");
  el(id).onchange = compare;
}
el("left").value = 2;
compare();
function table() {
  const key = +el("rank").value,
    q = el("find").value.trim().toLowerCase();
  const rows = bank
    .filter(
      ([side, name]) =>
        side === el("side").value &&
        (name.toLowerCase().includes(q) ||
          name
            .split(" ")
            .map((s) => s[0])
            .join("")
            .toLowerCase()
            .startsWith(q)),
    )
    .sort((a, b) => (a[key] - b[key]) * (key <= 3 ? -1 : 1));
  el("count").textContent = rows.length
    ? rows.length + " of 50 banks · attempts in millions"
    : "No banks match. Try a shorter name or switch bank role.";
  el("rows").innerHTML = rows
    .map(
      ([, name, n, ...rates]) =>
        `<tr><th>${name}</th><td>${fmt(n / 1e6)}</td>` +
        rates.map((r) => "<td>" + Number(r).toFixed(2) + "%</td>").join("") +
        "</tr>",
    )
    .join("");
  el("rows").closest(".scroll").scrollTop = 0;
}
for (const id of ["rank", "side", "find"]) el(id).oninput = table;
table();
