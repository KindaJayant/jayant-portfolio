const $ = (id) => document.getElementById(id);
const csv = await fetch("judges.csv");
const data = (await csv.text())
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.split(","));
$("judge").innerHTML = data
  .map(([name], i) => `<option value="${i}">${name}</option>`)
  .join("");
function judge() {
  const d = data[+$("judge").value],
    n = Math.round(d[5] * 3.5);
  $("total").innerHTML =
    `<strong>${d[5]}%</strong><span>${n} of 350 correct</span>`;
  document.querySelector(".tiles").innerHTML =
    "<i></i>".repeat(n) + '<i class="miss"></i>'.repeat(350 - n);
  $("key").innerHTML =
    `<b>● &nbsp;${n} correct</b><span>○ &nbsp;${350 - n} incorrect</span>`;
  $("active").textContent = d[0];
  $("tasks").innerHTML = ["Knowledge", "Reasoning", "Math", "Coding"]
    .map(
      (name, i) =>
        `<div><span>${name}</span><div><i style="width:${d[i + 1]}%"></i></div><b>${d[i + 1]}%</b></div>`,
    )
    .join("");
  show();
}
$("judge").onchange = judge;
function show() {
  const key = +$("metric").value;
  $("scores").innerHTML = [...data]
    .sort((a, b) => b[key] - a[key])
    .map(
      ([name, ...rates]) =>
        `<tr class="${name === data[+$("judge").value][0] ? "selected" : ""}"><th>${name}</th>${rates.map((r) => `<td style="--score:${r}%">${r}%</td>`).join("")}</tr>`,
    )
    .join("");
  $("scores").closest(".scroll").scrollTop = 0;
}
function mix() {
  const part = $("mix").value / 100;
  $("share").textContent = $("mix").value + "%";
  const scores = [data[0], data[4]].map(([name, k, r, m, c]) => [
    name,
    m * part + ((1 - part) * (154 * k + 98 * r + 42 * c)) / 294,
  ]);
  $("bars").innerHTML = scores
    .map(
      ([name, n]) =>
        `<div class="rank"><div class="row">${name}<strong>${n.toFixed(2)}%</strong></div><b style="width:${n}%"></b></div>`,
    )
    .join("");
}
$("metric").onchange = show;
$("mix").oninput = mix;
$("original").onclick = () => {
  $("mix").value = 16;
  mix();
};
mix();
judge();
