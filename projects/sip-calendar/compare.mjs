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
  if (!Number.isInteger(n) || n < 1 || n > data.length ||
      !Number.isInteger(day) || day < 1 || day > 25 || !(amount > 0))
    throw Error("Invalid window");
  // Subtract cumulative holdings to price each window without a ledger.
  const units = [0];
  for (const row of data)
    units.push(units.at(-1) + amount / row.buys[day - 1].nav);
  const samples = Array.from({ length: data.length - n + 1 }, (_, i) => {
    const value = (units[i + n] - units[i]) * data[i + n - 1].end.nav;
    return {
      start: data[i].month,
      end: data[i + n - 1].month,
      gain: value / (amount * n) - 1,
    };
  }).sort((a, b) => a.gain - b.gain);
  return { samples, wins: samples.filter((x) => x.gain >= -1e-12).length };
}
