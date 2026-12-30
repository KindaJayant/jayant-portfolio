// Compounding each deposit to the final valuation date gives the same
// root as discounting every dated cash flow to the first deposit.
export function xirr(line, end, terminal) {
  const terminalDate = Date.parse(end);
  const years = line.map(({date}) => (terminalDate-Date.parse(date))/31536000000);
  const payments = line.map(({paid}, i) => paid-(line[i-1]?.paid || 0));
  if (!(terminal>0) || !years.some(y=>y>0) || years.some(y=>!Number.isFinite(y)||y<0) || payments.some(v=>!(v>0))) throw Error("Invalid cash flow");
  function balance(rate) {
    return payments.reduce((v,p,i)=>v+p*(1+rate)**years[i],0)-terminal;
  }
  let lo=-1,hi=1;
  if (balance(lo)>=0) throw Error("No finite return");
  while(balance(hi)<0 && hi<1e9) hi*=2;
  if(balance(hi)<0) throw Error("Return outside range");
  // A bounded Newton step usually converges in a few passes. Fall back to
  // bisection for large moves or an ill-conditioned slope.
  let rate=0.08;
  for(let j=0;j<10;j++){
    let gap=-terminal, slope=0;
    for(let i=0;i<years.length;i++){
      const term=payments[i]*(1+rate)**years[i];
      gap+=term;
      slope+=term*years[i]/(1+rate);
    }
    if(Math.abs(gap)<terminal*1e-13) return rate;
    if(gap>0) hi=rate;
    else lo=rate;
    const candidate=rate-gap/slope;
    if(!(candidate>lo && candidate<hi)) break;
    rate=candidate;
  }
  for(let i=0;i<52;i++){
    const mid=(lo+hi)/2;
    if(balance(mid)<0) lo=mid;
    else hi=mid;
  }
  return (lo+hi)/2;
}
export function distribution(data, n, day, cash, plan) {
  const points = Array.from({length:data.length-n+1},(_,start)=>{
    const p=plan(data,start,n,day,cash);
    return xirr(p.line,data[start+n-1].end.date,p.value);
  });
  return points;
}
