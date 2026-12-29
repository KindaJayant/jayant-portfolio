// NSE SCORES 2.0 tables, chronological order: opening, received, closed, pending.
export const brokers = [
  [
    "Zerodha",
    "2516&memName=ZERODHA+BROKING+LIMITED",
    [
      [70, 77, 81, 66],
      [66, 42, 71, 37],
      [37, 61, 46, 52],
      [52, 52, 49, 55],
      [55, 59, 57, 57],
      [57, 47, 55, 49],
    ],
  ],
  [
    "Angel One",
    "397",
    [
      [89, 94, 93, 90],
      [90, 93, 103, 80],
      [80, 90, 83, 87],
      [87, 175, 90, 172],
      [172, 105, 180, 97],
      [97, 77, 85, 89],
    ],
  ],
  [
    "Upstox",
    "2513",
    [
      [127, 63, 102, 88],
      [88, 74, 83, 79],
      [79, 78, 75, 82],
      [82, 57, 73, 66],
      [66, 66, 63, 69],
      [69, 39, 57, 51],
    ],
  ],
  [
    "ICICI Securities",
    "346&memName=ICICI+SECURITIES+LIMITED",
    [
      [57, 71, 68, 60],
      [60, 66, 63, 63],
      [63, 85, 63, 85],
      [85, 76, 85, 76],
      [76, 53, 72, 57],
      [57, 65, 45, 77],
    ],
  ],
];
export function audit(rows) {
  const sums = [0, 0];
  rows.forEach(([opening, incoming, closed, pending], i) => {
    if (
      opening + incoming - closed !== pending ||
      (i && rows[i - 1][3] !== opening)
    )
      throw Error("Unbalanced complaint series");
    sums[0] += incoming;
    sums[1] += closed;
  });
  return [rows[0][0], ...sums, rows.at(-1)[3]];
}
