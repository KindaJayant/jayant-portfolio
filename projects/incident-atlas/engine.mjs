export const sample = [
  ["09:51", "payments", "ok", "charge accepted"],
  ["09:52", "checkout", "ok", "order persisted"],
  ["09:54", "catalog", "db", "slow lookup"],
  ["09:56", "checkout", "ok", "order persisted"],
  ["09:58", "checkout", "deploy", "v4.18 · changed pool size"],
  ["09:59", "catalog", "deploy", "v9.1 · labels"],
  ["10:00", "checkout", "db", "connection pool exhausted"],
  ["10:01", "checkout", "error", "timeout · trace 411"],
  ["10:02", "payments", "ok", "charge accepted"],
  ["10:03", "checkout", "error", "timeout · trace 412"],
  ["10:04", "checkout", "ok", "order persisted"],
  ["10:05", "checkout", "rollback", "v4.17"],
  ["10:06", "checkout", "ok", "order persisted"],
  ["10:08", "checkout", "ok", "order persisted"],
];
const minute = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
export function analyze({ events, service, window = 10 }) {
  if (
    !Array.isArray(events) ||
    events.length > 500 ||
    !Number.isInteger(window) ||
    window < 1 ||
    window > 60 ||
    typeof service !== "string" ||
    !service
  )
    throw Error("Check service and time window.");
  for (const row of events) {
    if (
      !Array.isArray(row) ||
      row.length !== 4 ||
      row.some((x) => typeof x !== "string" || !x.trim() || x.length > 140) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(row[0]) ||
      !["deploy", "rollback", "ok", "error", "db"].includes(row[2])
    )
      throw Error("Check the four columns, UTC time and event type.");
  }
  const timeline = events
    .filter((r) => r[1] === service)
    .sort((a, b) => minute(a[0]) - minute(b[0]));
  const first = timeline.find((r) => r[2] === "error");
  if (!first)
    return {
      timeline,
      signals: [],
      phases: [],
      summary: "No errors observed for this service.",
    };
  const start = minute(first[0]);
  const prior = timeline.filter(
    (r) => minute(r[0]) < start && minute(r[0]) >= start - window,
  );
  const lastChange = prior
    .filter((r) => ["deploy", "rollback"].includes(r[2]))
    .at(-1);
  const signals = [
    lastChange?.[2] === "deploy" ? lastChange : null,
    prior.filter((r) => r[2] === "db").at(-1),
  ]
    .filter(Boolean)
    .map((r) => ({ event: r, lead: start - minute(r[0]) }));
  const recovery = timeline.find(
    (r) => r[2] === "rollback" && minute(r[0]) > start,
  );
  const end = recovery ? minute(recovery[0]) : Infinity;
  const phases = [
    ["Before", start - window, start],
    ["Incident", start, end],
    ["After rollback", end, end + window],
  ].map(([name, from, to]) => {
    const observations = timeline.filter(
      (r) =>
        minute(r[0]) >= from &&
        minute(r[0]) < to &&
        ["ok", "error"].includes(r[2]),
    );
    return [
      name,
      observations.filter((r) => r[2] === "error").length,
      observations.length,
    ];
  });
  return {
    timeline,
    signals,
    phases,
    summary:
      "First error at " +
      first[0] +
      ". " +
      (signals.length
        ? "Check the preceding signals against trace IDs before assigning cause."
        : "No matching precursor in this window.") +
      (recovery
        ? " Rollback recorded at " + recovery[0] + "."
        : " No rollback recorded."),
  };
}
