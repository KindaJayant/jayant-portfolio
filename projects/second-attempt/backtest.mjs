const $ = (id) => document.getElementById(id);
const rows = (await (await fetch("history.csv")).text())
  .trim()
  .split(/\r?\n/)
  .map((r) => r.split(","));
const names = rows.shift().slice(1);
const data = rows.map((r) =>
  r.slice(1).map((v) => Math.round(Number(v) * 100)),
);
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
function select(start, end) {
  const scores = names.map((_, j) =>
    mean(data.slice(start, end).map((row) => row[j])),
  );
  return names
    .map((_, j) => j)
    .filter((j) => scores[j] === Math.min(...scores));
}
function run() {
  const lag = +$("lag").value,
    start = +$("period").value,
    end = start === 60 ? 83 : 60;
  const dates = rows.slice(start, end).map((r) => r[0]);
  const results = [1, 3, 6, 0].map((n) => {
    const chosen = dates.map((_, k) =>
      n
        ? select(start + k - lag - n, start + k - lag)
        : select(start - 12, start),
    );
    const series = chosen.map((js, k) =>
      mean(js.map((j) => data[start + k][j])),
    );
    return {
      label: n
        ? n + " month" + (n === 1 ? "" : "s")
        : "Fixed · " + names[chosen[0][0]],
      chosen,
      series,
      avg: mean(series),
    };
  });
  const max = Math.max(...results.map((r) => r.avg));
  $("runs").innerHTML = results
    .map(
      (r) =>
        `<div class="rank"><div class="row">${r.label}<strong>${r.avg.toFixed(2)}</strong></div><b style="width:${(r.avg / max) * 100}%"></b></div>`,
    )
    .join("");
  const gap = results[0].avg - results[3].avg;
  $("finding").textContent =
    `Across ${dates.length} months the one-month rule averaged ${Math.abs(gap).toFixed(2)} ${gap >= 0 ? "more" : "fewer"} technical declines per 10,000 than keeping the prior year’s pick. The six-month rule chose ${new Set(results[2].chosen.flat()).size} distinct bank(s).`;
  const audit = dates.flatMap((date, k) =>
    results.map((r) => [
      date,
      lag,
      r.label,
      r.chosen[k].map((j) => names[j]).join(" / "),
      r.series[k].toFixed(2),
    ]),
  );
  $("audit").innerHTML = audit
    .map((a) => "<tr>" + a.map((v) => "<td>" + v + "</td>").join("") + "</tr>")
    .join("");
  $("download").href =
    "data:text/csv;charset=utf-8," +
    encodeURIComponent(
      [
        "month,extra_lag,rule,selection,technical_per_10000",
        ...audit.map((r) => r.join(",")),
      ].join("\n"),
    );
}
$("period").onchange = $("lag").onchange = run;
run();
