// Chronological windows reveal clusters hidden by a single loss count.
export function cohorts(samples) {
  const ordered = [...samples].sort((a,b) => a.start.localeCompare(b.start));
  let streak = 0, longest = 0, end = -1;
  for (const [i, row] of ordered.entries()) {
    streak = row.gain < -1e-12 ? streak + 1 : 0;
    if (streak > longest) {
      longest = streak;
      end = i;
    }
  }
  return {ordered, longest, first: ordered[end - longest + 1]?.start, last: ordered[end]?.start};
}

export function drawCohorts(samples, amount, months) {
  const {ordered, longest, first, last} = cohorts(samples);
  const $ = id => document.getElementById(id);
  const money = new Intl.NumberFormat("en-IN", {style:"currency",currency:"INR",maximumFractionDigits:0});
  const peak = Math.max(.001, ...ordered.map(r => Math.abs(r.gain)));
  const select = $("cohortDate");
  select.replaceChildren(...ordered.map((r,i) => new Option(r.start,i)));
  const graph = $("cohortGraph");
  const w = ordered.length * 5;
  graph.innerHTML = `<svg viewBox="0 0 ${w} 120" preserveAspectRatio="none" width="100%" height="124" aria-hidden="true">
    <path d="M0 60H${w}" stroke="#98a4b5"/>
    ${ordered.map(({gain},i) => {
      const height = Math.abs(gain / peak)*58;
      return `<rect x="${i*5}" y="${gain<0 ? 60 : 60-height}" width="4" height="${height}" fill="${gain<0 ? '#ffb389' : '#7de5ce'}"/>`;
    }).join("")}
    <rect id="cohortMark" width="5" height="120" fill="white" opacity=".26"/></svg>`;
  $("cohortRun").textContent = longest
    ? `The longest stretch of losing starts ran from ${first} to ${last} (${longest} ${longest===1?'month':'months'}). Adjacent plans share ${months-1} of ${months} deposits, so a single downturn can affect many starts.`
    : "Every start covered its contributions in this sample. A future plan could still lose money.";
  function show(i) {
    select.value = i;
    $("cohortMark").setAttribute("x", i*5);
    const r = ordered[i];
    $("cohortResult").textContent = `${r.start} → ${r.end} · ${money.format(amount*months)} invested · ${money.format(amount*months*(1+r.gain))} final (${(100*r.gain).toFixed(1)}%)`;
  }
  select.onchange = () => show(+select.value);
  graph.onclick = e => show(Math.max(0,Math.min(ordered.length-1, Math.floor((e.clientX-graph.getBoundingClientRect().left)*ordered.length/graph.clientWidth))));
  $("cohortWorst").onclick = () => show(ordered.indexOf(samples[0]));
  $("cohortWorst").onclick();
}
