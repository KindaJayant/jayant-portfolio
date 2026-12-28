const validId = (x) => typeof x === "string" && /^[a-z0-9_-]{1,40}$/i.test(x);
export function analyze({ csv, columns = [0, 1, 2], ledger = [] }) {
  if (
    typeof csv !== "string" ||
    csv.length > 50000 ||
    csv.includes('"') ||
    !Array.isArray(columns) ||
    columns.length !== 3 ||
    new Set(columns).size !== 3 ||
    !Array.isArray(ledger) ||
    ledger.length > 5000
  )
    throw Error("Use an unquoted CSV up to 50 KB and three distinct columns.");
  const [head, ...lines] = csv.trim().split(/\r?\n/);
  const names = head.split(",").map((x) => x.trim());
  if (
    names.some((x) => !x) ||
    new Set(names).size !== names.length ||
    columns.some((i) => !Number.isInteger(i) || i < 0 || i >= names.length) ||
    !lines.length ||
    lines.length > 500
  )
    throw Error(
      "Check the header and map three distinct fields. Supply 1–500 rows.",
    );
  const known = new Map();
  for (const [id, customer, paise] of ledger) {
    if (
      !validId(id) ||
      !validId(customer) ||
      known.has(id) ||
      !Number.isSafeInteger(paise) ||
      paise < 1 ||
      paise > 99999999999
    )
      throw Error("Invalid ledger");
    known.set(id, [customer, paise]);
  }
  const additions = [],
    errors = [],
    replays = [];
  lines.forEach((line, i) => {
    const cells = line.split(",").map((x) => x.trim());
    const [id, customer, amount] = columns.map((k) => cells[k]);
    function fail(msg) {
      errors.push([i + 2, id || "—", msg]);
    }
    if (cells.length !== names.length) return fail("Column count");
    if (!validId(id) || !validId(customer)) return fail("Invalid ID");
    if (!/^\d{1,9}(\.\d{1,2})?$/.test(amount)) return fail("Invalid amount");
    const [whole, frac = ""] = amount.split(".");
    const paise = Number(whole) * 100 + Number(frac.padEnd(2, "0"));
    if (!paise) return fail("Zero amount");
    if (known.has(id)) {
      const [c, v] = known.get(id);
      if (c !== customer || v !== paise) return fail("Conflicting transaction");
      replays.push(id);
      return;
    }
    known.set(id, [customer, paise]);
    additions.push([id, customer, paise]);
  });
  if (known.size > 5000) throw Error("Ledger capacity exceeded");
  return {
    errors,
    replays,
    additions,
    totalPaise: additions.reduce((s, r) => s + r[2], 0),
    next: errors.length ? ledger : [...ledger, ...additions],
  };
}
