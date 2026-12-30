export const funds = {
  118955: "HDFC Flexi Cap",
  118989: "HDFC Mid Cap",
  119598: "SBI Large Cap",
  119707: "SBI Gilt",
  119063: "HDFC Nifty 50",
  120716: "UTI Nifty 50",
  120684: "ICICI Prudential Nifty Next 50",
  119132: "HDFC Gold ETF FoF",
  118778: "Nippon India Small Cap",
};
export const days = Array.from({ length: 25 }, (_, i) => i + 1);
export function parse(text) {
  const months = new Map();
  let prev = "";
  for (const row of text.trim().split(/\r?\n/).slice(1)) {
    const [date, n] = row.split(","),
      month = date.slice(0, 7);
    if (date <= prev || !(+n > 0) || !Number.isFinite(+n))
      throw Error("Invalid NAV");
    prev = date;
    if (!months.has(month)) months.set(month, []);
    months.get(month).push({ date, nav: +n });
  }
  return [...months].map(([month, rows], i) => {
    if (month !== new Date(Date.UTC(2013, i, 1)).toISOString().slice(0, 7))
      throw Error("Missing month");
    let cursor = 0;
    const buys = days.map((d) => {
      while (cursor < rows.length && +rows[cursor].date.slice(-2) < d) cursor++;
      return rows[cursor];
    });
    if (buys.some((v) => !v)) throw Error(month);
    return { month, buys, end: rows.at(-1) };
  });
}
export function testPlan(data, h = 36, base = 5) {
  if (!days.includes(base) || ![12, 24, 36].includes(h))
    throw Error("Invalid plan");
  function values(start) {
    const rows = data.slice(start, start + h);
    return days.map(
      (_, i) =>
        rows.reduce((u, r) => u + 5000 / r.buys[i].nav, 0) *
        rows.at(-1).end.nav,
    );
  }
  const runs = [];
  for (let i = h; i <= data.length - h; i++) {
    const past = values(i - h),
      future = values(i),
      pick = past.indexOf(Math.max(...past)),
      ref = future[base - 1];
    const delta = future[pick] - ref;
    runs.push({
      i,
      past,
      future,
      pick,
      delta,
      edge: (100 * delta) / ref,
      start: data[i].month,
      end: data[i + h - 1].month,
    });
  }
  return runs;
}
export const median = (a) => {
  const s = [...a].sort((a, b) => a - b);
  return (s[Math.floor((s.length - 1) / 2)] + s[Math.floor(s.length / 2)]) / 2;
};
