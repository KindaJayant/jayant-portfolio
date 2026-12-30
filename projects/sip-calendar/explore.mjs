import {drawCohorts} from "./cohorts.mjs";
import {compareRates} from "./performance.mjs";
import { plan, history } from "./compare.mjs";
import { funds, days, median } from "./model.mjs";
const $ = (id) => document.getElementById(id),
  num = (id) => +$(id).value,
  rs = (v) => "₹" + Math.round(v).toLocaleString("en-IN"),
  pc = (v) => (v * 100).toFixed(1) + "%",
  colors = ["#7de5ce", "#ffb389", "#afaaff", "#bcc4cd"];
function options(id, items, selected) {
  $(id).replaceChildren(...items.map(([key, text]) => new Option(text, key)));
  if (items.some(([k]) => k == selected)) $(id).value = selected;
}
function graph(el, seq, dates, point) {
  const w = Math.max(el.clientWidth, 215),
    bottom = 240,
    low = Math.min(0, ...seq.flat()),
    high = Math.max(0, ...seq.flat()),
    extent = Math.max(Math.abs(low), high),
    step = Math.max(1, Math.ceil(extent / (low < 0 && high > 0 ? 2 : 4))),
    min = low < 0 ? (high > 0 ? -2 : -4) * step : 0,
    unit = extent >= 1e7 ? 1e7 : extent >= 1e5 ? 1e5 : extent >= 1000 ? 1000 : 1,
    suffix = {1:"",1000:"k",100000:"L",10000000:"Cr"}[unit];
  const x = (i) => 54 + ((w - 62) * i) / (dates.length - 1),
    y = (v) => bottom - ((v - min) / (4 * step)) * 220;
  const label = (pos, row, t, anchor = "start") =>
    `<text x="${pos}" y="${row}" fill="#b6c4cc" font-size="11" text-anchor="${anchor}">${t}</text>`;
  let body = "";
  for (let i = 0; i < 5; i++) {
    const v = min + step * i;
    body +=
      `<path d="M54 ${y(v)}H${w}" stroke="${v === 0 ? "#9dabb7" : "#33414a"}"/>` +
      label(
        0,
        y(v) + 4,
        +(v / unit).toFixed(2) + suffix,
      );
  }
  seq.forEach(
    (a, j) =>
      (body += `<polyline fill="none" stroke="${colors[j]}" stroke-width="2.4" stroke-linejoin="round" stroke-dasharray="${j === 3 ? "4 5" : "none"}" points="${a.map((v, i) => x(i) + "," + y(v)).join(" ")}"/>`),
  );
  if (point != null) {
    body += `<path d="M${x(point)} 10V240" stroke="#b8c6ce" stroke-dasharray="2 3"/>`;
    seq.forEach(
      (a, j) =>
        (body += `<circle cx="${x(point)}" cy="${y(a[point])}" r="4" fill="${colors[j]}"/>`),
    );
  }
  for (let i = 0; i <= (w > 420 ? 4 : 1); i++) {
    const idx = Math.round((i * (dates.length - 1)) / (w > 420 ? 4 : 1));
    body += label(
      x(idx),
      260,
      dates[idx],
      i === 0 ? "start" : idx === dates.length - 1 ? "end" : "middle",
    );
  }
  el.innerHTML = `<svg width="100%" height="270" role="img" aria-label="${el.id === "pauseChart" ? "Continuous balance minus paused balance including cash" : "Monthly balances"} in rupees, ${dates[0]} through ${dates.at(-1)}">${body}</svg>`;
}
export function explore(data, codes) {
  const all = data[codes[0]],
    ids = ["one", "two", "three"],
    entries = codes.map((k) => [k, funds[k]]);
  $("explorer").hidden = false;
  $("lines").innerHTML = ids
    .map(
      (id, i) =>
        `<label style="--c:${colors[i]}"><select aria-label="Fund ${i + 1}" id="${id}"></select><b id="v${id}"></b><span id="d${id}"></span></label>`,
    )
    .join("");
  ids.forEach((id, i) => options(id, entries, [120716, 118778, 119707][i]));
  options("pausedFund", entries, codes[0]);
  options(
    "day",
    days.map((d) => [d, "Day " + d]),
    5,
  );
  $("riskSpan").innerHTML = $("span").innerHTML;
  let n, start, amount, day, picks, series, dates, cache;
  function curve() {
    const i = num("point");
    graph(
      $("wealth"),
      [
        ...series.map((s) => s.line.map((x) => x.value)),
        series[0].line.map((x) => x.paid),
      ],
      dates,
      i,
    );
    ids.forEach((id, j) => {
      $("v" + id).textContent = rs(series[j].line[i].value);
      $("d" + id).textContent = "Max NAV drop " + pc(series[j].draw);
    });
    $("asof").textContent = dates[i];
    $("pointLabel").textContent = "Paid in " + rs(series[0].line[i].paid);
    $("point").setAttribute("aria-valuetext", [dates[i], $("pointLabel").textContent,
      ...picks.map((k,j)=>funds[k]+" "+rs(series[j].line[i].value))].join(", "));
    const tip = $("monthTip");
    tip.textContent = dates[i];
    tip.style.left = Math.min($("wealth").clientWidth - 40, 54 + ($("wealth").clientWidth - 62) * i / (n-1)) + "px";
  }
  let measuredDay;
  const lengths = [12, 36, 60, 84, 120];
  function horizons() {
    if (measuredDay === day) return;
    measuredDay = day;
    const board = $("horizons");
    board.innerHTML =
      "<div>Fund</div>" +
      lengths.map((h) => "<span>" + h / 12 + "y</span>").join("");
    for (const k of codes) {
      const rates = lengths.map((h) => {
        const { samples, wins } = history(data[k], h, day, amount);
        return { loss: samples.length - wins, total: samples.length, h };
      });
      if (k === 119132)
        $("contrast").textContent =
          "On day " +
          day +
          ", HDFC Gold finished below contributions in " +
          rates[0].loss +
          " of " +
          rates[0].total +
          " one-year periods and " +
          rates[2].loss +
          " of " +
          rates[2].total +
          " five-year periods. A single reliability badge would hide that difference.";
      const name = document.createElement("div");
      name.textContent = funds[k];
      board.append(name);
      for (const { loss, total, h } of rates) {
        const b = document.createElement("button");
        b.title =
          funds[k] +
          " · " +
          h / 12 +
          " years · " +
          loss +
          " losses in " +
          total +
          " windows";
        b.textContent = loss ? ((100 * loss) / total).toFixed(1) + "%" : "0%";
        b.setAttribute("aria-label", b.textContent + " · " + b.title);
        b.style.background = loss
          ? "rgba(216,109,62," +
            Math.min(0.64, 0.1 + (loss / total) * 1.8) +
            ")"
          : "#17332e";
        b.onclick = () => {
          $("riskSpan").value = h;
          risk();
          $("riskSpan").focus();
          $("reliability").scrollIntoView();
        };
        board.append(b);
      }
    }
  }
  options("cohortFund", entries, 118778);
  function risk() {
    horizons();
    const h = num("riskSpan");
    const result = codes.map((k) => {
      const { samples, wins } = history(data[k], h, day, amount);
      return {
        k,
        samples, worst: samples[0],
        mid: median(samples.map((s) => s.gain)),
        loss: samples.length - wins,
        total: samples.length,
      };
    });
    const update = () => drawCohorts(result.find(r => r.k === num("cohortFund")).samples, amount, h);
    $("cohortFund").onchange = update;
    update();
    result.sort(
      [
        (a, b) => a.loss - b.loss || b.worst.gain - a.worst.gain,
        (a, b) => b.worst.gain - a.worst.gain,
        (a, b) => b.mid - a.mid,
      ][$("sort").selectedIndex],
    );
    $("sample").textContent =
      "Day " +
      day +
      " · " +
      result[0].total +
      " overlapping " +
      h / 12 +
      "-year periods per fund, using the full archive. Each period counts once, regardless of how deep a loss was.";
    $("riskRows").innerHTML =
      "<div><span>Fund</span><span>Losses</span><span>Worst</span><span>Median</span></div>" +
      result
        .map(
          (r) =>
            `<div><span>${funds[r.k]}</span><span>${r.loss}/${r.total}<i style="--loss:${(r.loss / r.total) * 100}%"></i></span><span>${pc(r.worst.gain)}</span><span>${pc(r.mid)}</span></div>`,
        )
        .join("");
    $("worst").innerHTML = result
      .map(
        (r) =>
          "<p>" +
          funds[r.k] +
          ": " +
          r.worst.start +
          " to " +
          r.worst.end +
          " · " +
          pc(r.worst.gain) +
          "</p>",
      )
      .join("");
  }
  function pause(shock = false) {
    const d = data[num("pausedFund")],
      len = num("length");
    const possible = dates.slice(0, n - len + 1).map((m, i) => [i, m]);
    options("skip", possible, $("skip").value || Math.floor(n / 2));
    let worst = 0,
      index = 0;
    for (let i = 1; i <= n - len; i++) {
      let change =
        d[start + i - 1].end.nav /
          (i === 1 ? d[start].end.nav : d[start + i - 2].end.nav) -
        1;
      if (change < worst) {
        worst = change;
        index = i;
      }
    }
    $("shock").disabled = !index;
    $("shock").textContent = index
      ? "Pause after the " + pc(worst) + " fall in " + dates[index - 1]
      : "No eligible decline";
    if (shock && index) $("skip").value = index;
    const skip = num("skip"),
      a = plan(d, start, n, day, amount),
      b = plan(d, start, n, day, amount, skip, len),
      reserve = a.paid - b.paid,
      diff = a.value - (b.value + reserve);
    $("scenario").innerHTML =
      `<small>${dates[0]} to ${dates.at(-1)} · ${rs(amount)} monthly · day ${day}</small><p><b>Continuous ${rs(a.value)}</b> &nbsp; <b style="color:var(--peach)">Paused + cash ${rs(b.value + reserve)}</b></p>`;
    graph(
      $("pauseChart"),
      [a.line.map((x, i) => x.value - (b.line[i].value + x.paid - b.line[i].paid))],
      dates,
    );
    $("gap").textContent =
      "Pause from " +
      dates[skip] +
      " through " +
      dates[skip + len - 1] +
      ". " +
      rs(b.value) +
      " invested balance + " +
      rs(reserve) +
      " cash. The pause left " +
      rs(Math.abs(diff)) +
      (diff < 0 ? " more" : " less") +
      " at the end. Cash here earns no interest.";
  }
  function render() {
    n = num("span");
    amount = num("amount");
    day = num("day");
    options(
      "until",
      all.map((x, i) => [i, x.month]).slice(n - 1),
      Math.max(n - 1, +($("until").value || all.length - 1)),
    );
    start = num("until") - n + 1;
    picks = ids.map(num);
    ids.forEach((id) => {
      for (const opt of $(id).options)
        opt.disabled = picks.includes(+opt.value) && +opt.value !== num(id);
    });
    series = picks.map((k) => plan(data[k], start, n, day, amount));
    dates = series[0].line.map((x) => x.month);
    $("monthTip").hidden = true;
    $("point").max = n - 1;
    $("point").value = n - 1;
    curve();
    const best = series.indexOf(
      series.reduce((a, b) => (a.value >= b.value ? a : b)),
    );
    $("leadResult").textContent =
      "From " +
      dates[0] +
      " to " +
      dates.at(-1) +
      ", " +
      funds[picks[best]] +
      " finished highest among these three at " +
      rs(series[best].value) +
      " on " +
      rs(amount * n) +
      " deposited. Drawdown shows how far the fund price fell from a previous month-end peak.";
    cache = [
      [
        "Month",
        "Total paid",
        ...picks.flatMap((k) => [
          k + " purchase date",
          k + " NAV",
          k + " close",
          k + " balance",
        ]),
      ],
      ...dates.map((m, i) => [
        m,
        amount * (i + 1),
        ...series.flatMap((s) => {
          let r = s.line[i];
          return [r.date, r.nav, r.close, r.value.toFixed(2)];
        }),
      ]),
    ];
    const ledger = $("audit").closest("details");
    ledger.ontoggle = () => {
      if (!ledger.open) return;
      $("audit").innerHTML =
      "<table>" +
      cache
        .map(
          (r, i) =>
            "<tr>" +
            r
              .map((v,j) => {
                if (!i) return "<th scope='col'>" + (j<2 ? v : v.replace(/^\d+/, funds[picks[Math.floor((j-2)/4)]])) + "</th>";
                return "<td>" + (j===1 || j%4===1 ? rs(+v) : v) + "</td>";
              })
              .join("") +
            "</tr>",
        )
        .join("") +
      "</table>";
    };
    if (ledger.open) ledger.ontoggle();
    else $("audit").replaceChildren();
    const updateRates=()=>compareRates(data,picks,start,n,day);
    $("reference").onchange=$("inflation").onchange=updateRates;
    updateRates();
    $("riskSpan").value = n;
    risk();
    pause();
  }
  $("savePlan").onclick = () => {
    let a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([cache.map((r) => r.join(",")).join("\n")], {
        type: "text/csv",
      }),
    );
    a.download = "sip-comparison.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  for (const id of [...ids, "amount", "day", "until", "span"])
    $(id).onchange = render;
  $("sort").onchange = $("riskSpan").onchange = risk;
  $("point").oninput = curve;
  $("wealth").onpointerleave = $("point").onblur = () => $("monthTip").hidden = true;
  $("point").onfocus = () => $("monthTip").hidden = false;
  function inspect(event) {
    $("monthTip").hidden = false;
    const box = $("wealth").getBoundingClientRect();
    const next = Math.round(
      Math.min(
        1,
        Math.max(0, (event.clientX - box.left - 54) / (box.width - 62)),
      ) *
        (n - 1),
    );
    if (next !== num("point")) {
      $("point").value = next;
      curve();
    }
  }
  $("wealth").onpointerdown = inspect;
  $("wealth").onpointermove = (e) => {
    if (e.pointerType === "mouse" || e.buttons) inspect(e);
  };
  for (const id of ["skip", "pausedFund", "length"])
    $(id).onchange = () => pause();
  $("shock").onclick = () => pause(true);
  render();
  new ResizeObserver(() => {
    curve();
    pause();
  }).observe($("wealth"));
}
