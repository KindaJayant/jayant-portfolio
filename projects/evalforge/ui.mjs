export const $ = (id) => document.getElementById(id);
export const el = (tag, value) => {
  const t = document.createElement(tag);
  t.textContent = value;
  return t;
};
export function table(id, head, rows) {
  const t = el("table", "");
  for (const [i, row] of [head, ...rows].entries()) {
    const tr = t.insertRow();
    for (const col of row) tr.append(el(i ? "td" : "th", col));
  }
  $(id).className = "scroll";
  $(id).replaceChildren(t);
}
export function metrics(id, items) {
  $(id).className = "metrics";
  $(id).replaceChildren(
    ...Object.entries(items).map(([key, v]) => {
      const box = el("div", "");
      const a = el("b", v);
      a.className = "metric";
      box.append(el("small", key), a);
      return box;
    }),
  );
}
export function output(data) {
  $("download").onclick = () => {
    const a = el("a", "");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    a.download = document.title.split(" ")[0] + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
}
