const summary=document.querySelector('#result');
try {
  const response=await fetch('./runs.json');
  if(!response.ok) throw Error();
  const rows=await response.json();
  if(rows.length!==10 || !rows.every(r=>r.credits===1 && r.paise===39900 &&
    r.receipt==='replayed' && r.attempts===2 && r.crashExit===42 && r.deliveries===100 &&
    r.duplicates===99 && Number.isFinite(r.recoveryMs) && r.recoveryMs>0)) throw Error();
  const sorted=rows.map(r=>r.recoveryMs).sort((a,b)=>a-b);
  const median=(sorted[4]+sorted[5])/2;
  const max=Math.ceil(sorted.at(-1)/100)*100;
  summary.textContent='All ten runs ended with one ₹399 credit. Median recovery took '+Math.round(median)+' ms.';
  const chart=document.querySelector('#chart');
  chart.style.setProperty('--median',100*median/max+'%');
  rows.forEach(({recoveryMs},i)=>{
    const li=document.createElement('li');
    li.textContent='Run '+(i+1);
    const track=document.createElement('span');
    track.style.setProperty('--value',100*recoveryMs/max+'%');
    const time=document.createElement('b');
    time.textContent=Math.round(recoveryMs)+' ms';
    li.append(track,time);
    chart.append(li);
  });
} catch {
  summary.textContent='Could not verify the run records. Check the source test on GitHub.';
  document.querySelector('.caption').hidden=true;
}
