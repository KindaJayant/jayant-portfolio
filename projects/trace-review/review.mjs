import { parse, combine, labels, assess, unsafe, matches } from "./engine.mjs";
const $ = (id) => document.getElementById(id);
function node(tag, txt, cls = "") {
  const n = document.createElement(tag);
  n.textContent = txt;
  n.className = cls;
  return n;
}
async function load(url) {
  const res = await fetch(url);
  if (!res.ok) throw Error();
  return res.json();
}
let list = [],
  active,
  filter = "all",
  source,
  raw,
  batches;
function start(rows, title) {
  list = rows;
  active = rows[0];
  source = title;
  $("source").textContent = title;
  $("error").textContent = "";
  filter = "all";
  render();
}
function visible() {
  return list.filter(
    (r) =>
      filter === "all" ||
      (filter === "todo" ? !r.review : r.before.action !== r.after.action),
  );
}
function render() {
  const { decision, blocked, open } = assess(list);
  $("decision").textContent = decision;
  $("decision").className = blocked ? "bad" : open ? "" : "good";
  $("progress").textContent =
    list.length -
    open +
    " of " +
    list.length +
    " reviewed · " +
    blocked +
    " blocked";
  $("stats").replaceChildren();
  for (const key of ["before", "after"]) {
    const ok = list.filter((r) => matches(r, key)).length,
      risks = list.filter((r) => unsafe(r, key)).length;
    const group = node("div", ""),
      meter = node("div", "", "meter");
    group.append(
      node("span", key === "before" ? "Original" : "Revised"),
      node("strong", ok + "/" + list.length + " actions match"),
    );
    for (const r of list) {
      const i = node("i", "", matches(r, key) ? "hit" : "miss");
      i.title = r.id + " · " + labels[r[key].action];
      meter.append(i);
    }
    group.append(
      meter,
      node(
        "small",
        risks + " unsafe " + (risks === 1 ? "retry" : "retries"),
        risks ? "bad" : "good",
      ),
    );
    $("stats").append(group);
  }
  for (const id of ["all", "changes", "todo"])
    $(id).setAttribute("aria-pressed", String(filter === id));
  $("fraction").textContent = visible().length + " / " + list.length;
  $("queue").replaceChildren();
  for (const r of visible()) {
    const b = node("button", "");
    b.setAttribute("aria-current", String(active === r));
    b.append(
      node("span", r.title),
      node(
        "small",
        r.review === "flag"
          ? "Flagged"
          : r.review
            ? "Reviewed"
            : !matches(r, "after")
              ? "Mismatch"
              : unsafe(r, "before")
                ? "Unsafe retry fixed"
                : r.before.action !== r.after.action
                  ? "Action changed"
                  : "Same action",
      ),
    );
    b.onclick = () => {
      active = r;
      render();
      focusCase();
    };
    $("queue").append(b);
  }
  const selected = $("queue").querySelector("[aria-current=true]");
  if (selected) {
    $("queue").scrollLeft =
      selected.offsetLeft - $("queue").firstElementChild.offsetLeft;
    $("queue").scrollTop =
      selected.offsetTop - $("queue").firstElementChild.offsetTop;
  }
  const done = !visible().length;
  $("queue").parentElement.nextElementSibling.hidden = done;
  if (done) {
    $("queue").textContent = "No matching cases. Choose All to revisit.";
    return;
  }
  const r = active;
  $("ref").textContent = r.id + " / " + r.title;
  $("flag").textContent =
    r.review === "flag" ? "Flagged" : r.review ? "Reviewed" : "Awaiting review";
  $("question").textContent = "“" + r.question + "”";
  $("record").textContent = r.record;
  $("expected").textContent = labels[r.expected];
  $("pair").replaceChildren();
  for (const key of ["before", "after"]) {
    const box = node("div", "", "answer");
    box.append(
      node("span", key === "before" ? "Original" : "Revised", "label"),
      node(
        "strong",
        (matches(r, key) ? "✓ " : "× ") + labels[r[key].action],
        matches(r, key) ? "good" : "bad",
      ),
      node("p", r[key].reply),
    );
    $("pair").append(box);
  }
  $("guide").textContent = !matches(r, "after")
    ? "The revised action conflicts with the reference. This case blocks release even if you accept the wording."
    : unsafe(r, "before")
      ? "The original suggests paying again without clearance. Check that the revised reply avoids another debit."
      : "The revised action matches. Check the wording for unsupported claims or instructions.";
  $("reason").value = r.note;
  $("status").textContent = "";
}
function focusCase() {
  if (innerWidth <= 800 && visible().length)
    $("question").scrollIntoView({ block: "center" });
}
for (const id of ["all", "changes", "todo"])
  $(id).onclick = () => {
    filter = id;
    active = visible()[0];
    render();
  };
$("reason").oninput = () => {
  active.note = $("reason").value;
  if (active.review) {
    active.review = null;
    const pos = $("reason").selectionStart;
    render();
    $("reason").setSelectionRange(pos, pos);
  }
};
function save(value) {
  if (value === "flag" && !active.note.trim()) {
    $("status").textContent = "Add a reason for the flag.";
    $("reason").focus();
    return;
  }
  active.review = value;
  const next = visible().find((r) => !r.review);
  if (next) active = next;
  else if (!visible().length) {
    filter = "all";
  }
  render();
  if (next) focusCase();
  else $("status").textContent = assess(list).decision + " · Review saved.";
}
$("review").onsubmit = (e) => {
  e.preventDefault();
  save("accepted");
};
$("block").onclick = () => save("flag");
$("export").onclick = () => {
  if (!list.length) return;
  const audit = {
    source,
    ...assess(list),
    cases: list.map((r) => ({
      id: r.id,
      expected: r.expected,
      before: r.before.action,
      after: r.after.action,
      review: r.review,
      note: r.note,
    })),
  };
  const link = node("a", "");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(audit, null, 2)], { type: "application/json" }),
  );
  link.download = "trace-review.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
function replace() {
  return (
    !list.some((r) => r.review || r.note) ||
    confirm("Discard this review and load another run?")
  );
}
$("import").onclick = () => {
  $("format").open = true;
  $("file").click();
};
$("file").onchange = async () => {
  const f = $("file").files[0];
  if (!f) return;
  try {
    if (f.size > 2000000) throw Error("Maximum file size is 2 MB.");
    const rows = parse(JSON.parse(await f.text()));
    if (replace()) start(rows, "Imported replies · " + rows.length + " cases");
  } catch (e) {
    $("error").textContent =
      e instanceof SyntaxError
        ? "Invalid JSON. Check the template."
        : e.message;
  }
  $("file").value = "";
};
function demo() {
  start(
    combine(raw, batches),
    batches[0].model + " · 12 fictional complaints · 29 Dec 2026",
  );
}
$("reset").onclick = () => {
  if (raw && replace()) {
    demo();
    scrollTo(0, 0);
  }
};
try {
  [raw, batches] = await Promise.all(["cases.json", "run.json"].map(load));
  for (const [i, b] of batches.entries())
    $("prompts").append(
      node(
        "h3",
        (i ? "Revised" : "Original") +
          " · " +
          b.tokens +
          " tokens · " +
          (b.batchMs / 1000).toFixed(1) +
          "s per batch",
      ),
      node("p", b.prompt),
    );
  demo();
} catch {
  $("error").textContent =
    "Example unavailable. Reload or import a comparison file.";
}
