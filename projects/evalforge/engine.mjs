export const suite = [
  ["Issuer", "ALPHA", "ALPHA", "ALPHA POWER", true],
  ["Period", "Q2", "Q2", "Q2", true],
  ["Revenue", "120", "120", "120", true],
  ["Currency", "INR", "INR", "INR", false],
  ["Citation", "p.14", "p.12", "p.14", false],
  ["Missing metric", "Abstain", "Abstain", "Abstain", true],
  ["Scale", "crore", "crore", "crore", false],
  ["Year", "2026", "2026", "2026", false],
];
export function analyze({ rows, budget = 20, minimum = 85 }) {
  if (
    !Array.isArray(rows) ||
    !rows.length ||
    rows.length > 500 ||
    !Number.isInteger(budget) ||
    budget < 0 ||
    budget > 10000 ||
    !Number.isInteger(minimum) ||
    minimum < 0 ||
    minimum > 100
  )
    throw Error("Check the release policy.");
  let before = 0,
    after = 0,
    baseCost = 0,
    cost = 0;
  const ids = new Set(),
    blocks = [],
    results = [];
  for (const r of rows) {
    if (!Array.isArray(r) || r.length !== 7) throw Error("Incomplete pair");
    const [id, expected, base, candidate, critical, a, b] = r;
    if (
      [id, expected, base, candidate].some(
        (x) => typeof x !== "string" || !x.trim() || x.length > 200,
      ) ||
      ids.has(id.trim()) ||
      typeof critical !== "boolean" ||
      [a, b].some((x) => !Number.isInteger(x) || x < 0 || x > 10000000)
    )
      throw Error("Check case IDs, answers and integer costs.");
    ids.add(id.trim());
    const old = base.trim() === expected.trim(),
      pass = candidate.trim() === expected.trim();
    before += Number(old);
    after += Number(pass);
    baseCost += a;
    cost += b;
    if (critical && !pass) blocks.push("Critical miss · " + id);
    results.push({
      id,
      expected,
      base,
      candidate,
      critical,
      delta:
        old === pass
          ? pass
            ? "Pass"
            : "Still failing"
          : pass
            ? "Fixed"
            : "Regression",
      a,
      b,
    });
  }
  if (after * 100 < minimum * rows.length)
    blocks.push("Below the accuracy floor");
  if (after < before) blocks.push("Fewer passes than baseline");
  if (cost * 100 > baseCost * (100 + budget))
    blocks.push("Cost budget exceeded");
  return {
    decision: blocks.length ? "Block" : "Eligible",
    blocks,
    before,
    after,
    baseCost,
    cost,
    results,
  };
}
export function fixture(mode = 0) {
  return suite.map((row, i) => [
    ...row.slice(0, 3),
    mode ? row[1] : row[3],
    row[4],
    100 + i * 5,
    (mode === 2 ? 170 : 105) + i * 5,
  ]);
}
