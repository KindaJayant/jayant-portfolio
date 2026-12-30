// Consolidated INR crore. Preserve net profit and parent-only profit as distinct rows.
export const links = {
  Infosys:
    "https://www.infosys.com/investors/reports-filings/financials/profit-loss-data.html",
  TCS: "https://www.tcs.com/content/dam/tcs/investor-relations/financial-statements/2025-26/q4/IND%20AS/Press%20Release%20-%20INR.pdf",
};
export const facts = [];
function series(company, periods, metrics) {
  for (const [metric, values] of Object.entries(metrics))
    periods.forEach((period, i) =>
      facts.push({ company, period, metric, value: values[i] }),
    );
}
series("Infosys", ["FY26", "FY25", "FY24"], {
  Revenue: [178650, 162990, 153670],
  "Gross profit": [53915, 49643, 46257],
  "Operating profit": [36254, 34424, 31747],
  "Profit before tax": [39995, 37608, 35988],
  "Income tax": [10521, 10858, 9740],
  "Profit including minorities": [29474, 26750, 26248],
  "Profit to owners": [29440, 26713, 26233],
});
series("TCS", ["Q4 FY26", "Q4 FY25"], {
  Revenue: [70698, 64479],
  "Profit before tax": [18362, 16402],
  "Income tax": [4578, 4109],
  "Profit including minorities": [13784, 12293],
  "Profit to owners": [13718, 12224],
});
series("TCS", ["FY26"], { Revenue: [267021] });
export const examples = [
  "Infosys | FY26 | Profit to owners | 29474 | crore",
  "TCS | FY26 | Revenue | 70698 | crore",
  "Infosys | FY26 | Revenue | 267021 | crore",
  "Infosys | FY25 | Revenue | 1629900 | million",
  "TCS | Q4 FY26 | Profit to owners | 13718 | crore",
  "Infosys | FY24 | Operating profit | 31747 | million",
  "TCS | FY24 | Revenue | 230000 | crore",
  "Infosys | FY26 | Revenue | 178650 | crore",
];
export function check(line) {
  const parts = line.split("|").map((x) => x.trim().toLowerCase());
  const [company, period, metric, grouped, unit] = parts;
  const raw = grouped?.replaceAll(",", "");
  const invalid = {
    label: "Review",
    reason:
      "Use five fields, a positive amount and INR crore or million.",
  };
  if (
    parts.length !== 5 ||
    !/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d+)?$/.test(grouped) ||
    !/^\d{1,10}(\.\d{1,4})?$/.test(raw) ||
    +raw <= 0 ||
    !["crore", "million"].includes(unit)
  )
    return invalid;
  const value = Number(raw) / (unit === "million" ? 10 : 1);
  const fact = facts.find(
    (f) => f.company.toLowerCase() === company && f.period.toLowerCase() === period && f.metric.toLowerCase() === metric,
  );
  if (!fact)
    return {
      label: "Review",
      reason:
        "No matching company, period and metric in this extract. Check the original statement.",
    };
  const match = facts.find((f) => f.value === value);
  const common = { fact, value, found: !!match };
  if (fact.value === value)
    return {
      ...common,
      label: "Match",
      reason: "Exact match after normalising units.",
    };
  const reason = match
    ? "This amount belongs to " +
      match.company +
      " · " +
      match.period +
      " · " +
      match.metric +
      "."
    : facts.some((f) => f.value === Number(raw))
      ? "The raw number appears in the source, but the unit changes its value."
      : "This amount differs from the selected statement row. Check rounding and units.";
  return { ...common, label: "Mismatch", reason };
}
