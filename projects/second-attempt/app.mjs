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
el("growth").innerHTML =
  '<svg viewBox="0 0 440 222" role="img" aria-label="Annual UPI volume in billions, data in table below">' +
  annual
    .map(([year, n], i) => {
      const x = 10 + i * 87,
        h = n / 150;
      return `<rect x="${x}" y="${188 - h}" width="71" height="${h}" fill="${i === 4 ? "#aff5ce" : "#729aff"}"/><g text-anchor="middle" fill="white" font-size="16"><text x="${x + 35}" y="${179 - h}">${(n / 100).toFixed(1)}</text><text x="${x + 35}" y="211">${year}</text></g>`;
    })
    .join("") +
  "</svg>";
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
          `<b>${d.name}</b>` +
          d.series
            .map(
              (v) =>
                `<span style="background:hsl(221 70% ${97 - v * 0.59}%);color:${v > 56 ? "white" : "#101c30"}">${v}</span>`,
            )
            .join("") +
          `<div class="median" style="--row:${2 * i + 2}">${d[key]}</div>`,
      )
      .join("");
}
el("sort").onchange = draw;
draw();
function compare() {
  const [a, b] = ["left", "right"].map((id) => data[el(id).value]);
  const wins = a.series.filter((v, i) => v < b.series[i]).length,
    ties = a.series.filter((v, i) => v === b.series[i]).length;
  el("contrast").textContent =
    a === b
      ? "Choose two different banks."
      : `${a.name} had fewer technical declines per 10,000 in ${wins} of 12 months. ${b.name} had fewer in ${12 - wins - ties}. Tied months at reported precision · ${ties}. Worst month · ${a.peak} vs ${b.peak} per 10,000 respectively.`;
}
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
  el("count").textContent = rows.length + " of 50 banks · attempts in millions";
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
