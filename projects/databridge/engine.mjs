// Parse records once for header mapping, validation and the preview table.
export function records(input) {
  if (typeof input !== "string" || input.length > 50000) throw Error("CSV too large");
  const rows = [], text = input.trim();
  let row = [], field = "", quoted = false, closed = false;
  for (let i = 0; i <= text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === undefined) throw Error("Unclosed CSV quote");
      if (c !== '"') field += c;
      else if (text[i+1] === '"') { field += c; i++; }
      else { quoted = false; closed = true; }
    } else if (c === "," || c === "\n" || c === "\r" || c === undefined) {
      row.push(field.trim());
      field = "";
      closed = false;
      if (c !== ",") {
        rows.push(row);
        row = [];
        if (c === "\r" && text[i+1] === "\n") i++;
      }
    } else if (closed) throw Error("Unexpected character after closing quote");
    else if (c === '"') {
      if (field) throw Error("Unexpected CSV quote");
      quoted = true;
    } else field += c;
  }
  return rows;
}
const validId = (x) => typeof x === "string" && /^[a-z0-9_-]{1,40}$/i.test(x);
export function analyze({ csv, columns = [0, 1, 2], ledger = [] }) {
  if (
    typeof csv !== "string" ||
    csv.length > 50000 ||
    !Array.isArray(columns) ||
    columns.length !== 3 ||
    new Set(columns).size !== 3 ||
    !Array.isArray(ledger) ||
    ledger.length > 5000
  )
    throw Error("Use a CSV up to 50 KB and three distinct columns.");
  const [names, ...lines] = records(csv);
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
  lines.forEach((cells, i) => {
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
