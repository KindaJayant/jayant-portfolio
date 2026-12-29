const $ = (id) => document.getElementById(id);
document.querySelector(".tiles").innerHTML =
  "<i></i>".repeat(198) + '<i class="miss"></i>'.repeat(152);
const csv = await fetch("judges.csv");
const data = (await csv.text())
  .trim()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.split(","));
function show() {
  const key = +$("metric").value;
  $("scores").innerHTML = [...data]
    .sort((a, b) => b[key] - a[key])
    .map(
      ([name, ...rates]) =>
        `<tr class="${name === "GPT-4o" ? "selected" : ""}"><th>${name}</th>${rates.map((r) => `<td style="--score:${r}%">${r}%</td>`).join("")}</tr>`,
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
show();
