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
