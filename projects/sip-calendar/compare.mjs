export function plan(data, start, n, day, amount, skip = 0, count = 0) {
  let units = 0,
    peak = 0,
    draw = 0,
    paid = 0;
  if (
    start < 0 ||
    n < 1 ||
    start + n > data.length ||
    day < 1 ||
    day > 25 ||
    amount <= 0
  )
    throw Error("Invalid window");
  const line = data.slice(start, start + n).map(({ buys, end, month }, i) => {
    const buy = buys[day - 1];
    if (i < skip || i >= skip + count) {
      units += amount / buy.nav;
      paid += amount;
    }
    peak = Math.max(peak, end.nav);
    draw = Math.min(draw, end.nav / peak - 1);
    return {
      month,
      date: buy.date,
      nav: buy.nav,
      close: end.nav,
      paid,
      value: units * end.nav,
    };
  });
  return { line, draw, paid, value: line.at(-1).value };
}
export function history(data, n, day, amount) {
  const samples = Array.from({ length: data.length - n + 1 }, (_, i) => {
    const p = plan(data, i, n, day, amount);
    return {
      start: data[i].month,
      end: data[i + n - 1].month,
      gain: p.value / p.paid - 1,
    };
  }).sort((a, b) => a.gain - b.gain);
  return { samples, wins: samples.filter((x) => x.gain >= -1e-12).length };
}
