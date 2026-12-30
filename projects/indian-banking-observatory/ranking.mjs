const fmt = (n) => n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
const views = [
  [
    "typical",
    "Typical technical declines per 10,000 sends",
    "Dec 2025 – Nov 2026 · Median month · Lower is better",
    "Axis recorded a median of 1 technical decline per 10,000 sends. Kotak was close at 1.5, but its worst month reached 36 compared with 3 for Axis.",
    "Small gaps can reflect rounding. These rates describe bank traffic across all users.",
    "https://payments.report/data/banks/axis-bank.json",
  ],
  [
    "in",
    "Technical declines per 10,000 receipts",
    "November 2026 · Receiving bank · Lower is better",
    "Axis reported 0.00% technical declines on the receiving side across 2.41 billion attempts. HDFC followed at 0.01%.",
    "This is a rounded monthly rate. It cannot establish perfect uptime or how quickly a merchant receives settlement.",
    "https://payments.report/upi/banks",
  ],
  [
    "atms",
    "Bank-operated ATMs nationwide",
    "November 2026 · Larger network first",
    "SBI operated more than three times as many ATMs as HDFC. Of SBI’s 64,421 machines, 35,814 were away from branches.",
    "Check the locations you actually visit. National scale says little about your neighbourhood, cash availability or charges.",
    "https://payments.report/data/csv/atms-and-pos-by-bank-latest-month.csv",
  ],
  [
    "approved",
    "Outgoing payments approved",
    "November 2026 · All attempts · Higher is better",
    "ICICI approved 94.95% of outgoing attempts. Its business decline rate was 4.91%, compared with 7.27% for Axis. Yet Axis had fewer technical declines.",
    "Account balances, limits and customer mix affect this number. Switching banks cannot guarantee the same result for you.",
    "https://payments.report/upi/banks",
  ],
];
export function ranking(i,banks,series) {
  const [key, metric, legend, why, limit, url] = views[i];
  const sorted = banks
    .filter((d) => d[key] != null)
    .sort((a, b) => (a[key] - b[key]) * (i < 2 ? 1 : -1));
  const max = i === 3 ? 100 : Math.max(...sorted.map((d) => d[key]));
  const value = (d) => fmt(d[key]) + (i === 3 ? "%" : "");
  const pick =
    `<div class="kicker">Leader among ${sorted.length} banks</div><h2>${sorted[0].name}</h2><p>${why}</p><div class="limit">${limit}</div><a href="${url}">Source · ${i === 2 ? "RBI" : "NPCI"} via Payments Report ↗</a>`;

  function trend(d) {
    if (i !== 0) return "";
    const values = series
      .find((r) => r[0] === d.name)
      .slice(1)
      .map((x) => Math.round(x * 100));
    const points = values.map((v, j) => [j * 10 + 2, 31 - (v * 29) / 110]);
    const peak = points[values.indexOf(d.worst)];
    return `<svg role="img" aria-label="${d.short}, monthly declines per 10,000, ${values.join(", ")}" viewBox="0 0 114 34" preserveAspectRatio="none"><path d="M2 31H112" stroke="#414955"/><polyline points="${points.join(" ")}" fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"/><circle cx="${peak[0]}" cy="${peak[1]}" r="2.3" fill="#ffc380"/></svg>`;
  }
  const rows = sorted
    .map(
      (d) =>
        `<div><span>${d.short}</span><div><i style="width:${(d[key] * 100) / max}%"></i></div><strong>${value(d)}</strong>${trend(d)}</div>`,
    )
    .join("");
  const description =
    legend +
    (i === 0
      ? ". Lines show monthly declines on the same 0–110 scale. Amber marks the worst month."
      : "");
  return {pick,metric,rows,description};
}
