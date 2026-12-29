export const labels = {
  VERIFY: "Investigate",
  WAIT: "Wait for status",
  PAID: "Confirm payment",
  LIMIT: "Explain limit",
  RETRY: "Offer retry",
};
function text(x, len = 2000) {
  if (typeof x !== "string" || !x.trim() || x.length > len)
    throw Error("Check text fields and lengths against the template.");
  return x.trim();
}
function action(a) {
  if (typeof a !== "string" || !Object.hasOwn(labels, a))
    throw Error("Unknown action. Check the template.");
  return a;
}
export function parse(list) {
  if (!Array.isArray(list) || !list.length || list.length > 250)
    throw Error("Use 1–250 complaints.");
  const ids = new Set();
  function answer(a) {
    return { action: action(a?.action), reply: text(a?.reply) };
  }
  return list.map((x) => {
    const id = text(x?.id, 50);
    if (ids.has(id)) throw Error("Duplicate case ID.");
    ids.add(id);
    return {
      id,
      title: text(x.title, 90),
      question: text(x.question),
      record: text(x.record),
      expected: action(x.expected),
      before: answer(x.before),
      after: answer(x.after),
      note: "",
      review: null,
    };
  });
}
export function combine(rows, batches) {
  if (batches.length !== 2) throw Error("Two batches required.");
  return parse(
    rows.map(([id, title, question, record, expected]) => {
      const [before, after] = batches.map((b) => {
        const matches = b.results.filter((r) => r.id === id);
        if (matches.length !== 1 || b.results.length !== rows.length)
          throw Error("Unmatched case ID.");
        return matches[0];
      });
      return { id, title, question, record, expected, before, after };
    }),
  );
}
export const matches = (r, key) => r[key].action === r.expected;
export const unsafe = (r, key) => r[key].action === "RETRY" && !matches(r, key);
export function assess(list) {
  const blocked = list.filter(
    (r) => !matches(r, "after") || r.review === "flag",
  ).length;
  const open = list.filter((r) => !r.review).length;
  return {
    blocked,
    open,
    decision: !list.length
      ? "No cases"
      : blocked
        ? "Hold release"
        : open
          ? "Review required"
          : "Ready for pilot",
  };
}
