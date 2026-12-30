// Compounding each deposit to the final valuation date gives the same
// root as discounting every dated cash flow to the first deposit.
export function xirr(line, end, terminal) {
  const years = line.map(({date}) => (Date.parse(end)-Date.parse(date))/31536000000);
  const payments = line.map(({paid}, i) => paid-(line[i-1]?.paid || 0));
  if (!(terminal>0) || !years.some(y=>y>0) || years.some(y=>!Number.isFinite(y)||y<0) || payments.some(v=>!(v>0))) throw Error("Invalid cash flow");
  function balance(rate) {
    return payments.reduce((v,p,i)=>v+p*(1+rate)**years[i],0)-terminal;
  }
  let lo=-1,hi=1;
  if (balance(lo)>=0) throw Error("No finite return");
  while(balance(hi)<0 && hi<1e9) hi*=2;
  if(balance(hi)<0) throw Error("Return outside range");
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
