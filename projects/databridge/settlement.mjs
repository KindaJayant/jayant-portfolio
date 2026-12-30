import { analyze, records } from "./engine.mjs";
export function compare(orders, bank) {
  const parse = (csv, name) => {
    const r = analyze({ csv });
    if (JSON.stringify(records(csv)[0]) !== JSON.stringify(["payment","account","amount"]))
      throw Error(name + ": expected payment,account,amount");
    if (r.errors.length)
      throw Error(name + " line " + r.errors[0][0] + ": " + r.errors[0][2]);
    if (r.replays.length) throw Error(name + ": duplicate " + r.replays[0]);
    return new Map(
      r.additions.map(([id, account, amount]) => [id, { account, amount }]),
    );
  };
  const a = parse(orders, "Orders"),
    b = parse(bank, "Bank");
  let gross = 0,
    net = 0,
    matched = 0;
  const rows = Array.from(new Set([...a.keys(), ...b.keys()]), (id) => {
    const order = a.get(id),
      paid = b.get(id);
    const status = !order
      ? "Bank only"
      : !paid
        ? "Unpaid"
        : order.account !== paid.account
          ? "Wrong account"
          : order.amount !== paid.amount
            ? "Amount mismatch"
            : "Matched";
    const delta = (paid?.amount ?? 0) - (order?.amount ?? 0);
    gross += Math.abs(delta);
    net += delta;
    matched += Number(status === "Matched");
    return { id, order, paid, delta, status };
  });
  return { rows, net, gross, matched };
}
