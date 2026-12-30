const median = xs => {
  const s = [...xs].sort((a,b)=>a-b), mid = Math.floor(s.length/2);
  return (s[mid]+s[s.length-1-mid])/2;
};
export function paired(a,b){
  if(a.length!==12 || b.length!==12 || ![...a,...b].every(x=>Number.isFinite(x)&&x>=0)) throw Error("Need twelve matched months");
  const gaps = a.map((v,i)=>v-b[i]);
  const skip = (s,i)=>median(s.filter((_,k)=>i!==k));
  const margin=median(a)-median(b);
  return {gaps,margin, stable:gaps.filter((_,i)=>Math.sign(skip(a,i)-skip(b,i))===Math.sign(margin)).length,
    lower:gaps.filter(x=>x<0).length, higher:gaps.filter(x=>x>0).length};
}
export function report(a,b,series){
  const get = bank => series.find(r=>r[0]===bank.name).slice(1).map(x=>Math.round(+x*100));
  const {gaps,margin,stable,lower,higher}=paired(get(a),get(b));
  const bars=gaps.map((v,i)=>`<span class="${v<0?'first':v>0?'last':'equal'}" title="${['Dec','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov'][i]} · ${v===0?'Tie':(v<0?a.short:b.short)+' lower by '+Math.abs(v)}">${v<0?'A':v>0?'B':'='}</span>`).join('');
  return `<section class="robust"><h3>How often did each bank have fewer technical declines?</h3>
  <p>A · ${a.short} ${lower} &nbsp; B · ${b.short} ${higher} &nbsp; Tied ${12-lower-higher}</p>
  <div class="month-strip" aria-label="Monthly results from December 2025 to November 2026">${bars}</div>
  <small>Dec 2025 → Nov 2026 · One cell per month</small>
  <p>${margin===0?'The medians tie.':(margin<0?a.short:b.short)+' had a lower median by '+Math.abs(margin)+' per 10,000 sends.'} Leaving out one month at a time preserved that result in <strong>${stable} of 12</strong> comparisons.</p>
  <small>${Math.abs(margin)<=1?'The gap is within one reporting increment. Rounding alone can obscure small differences. ':''}This checks sensitivity to a single month. It cannot predict your next payment or establish statistical confidence.</small></section>`;
}
