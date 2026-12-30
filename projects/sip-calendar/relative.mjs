// Compare NAV movements independently of the investor's contribution schedule.
export function activeStats(a,b){
  if(a.length!==b.length||a.length<3||![...a,...b].every(x=>Number.isFinite(x)&&x>0)) throw Error('Insufficient or mismatched NAVs');
  const deltas=a.slice(1).map((v,i)=>v/a[i]-b[i+1]/b[i]);
  const mean=deltas.reduce((p,x)=>p+x,0)/deltas.length;
  const tracking=Math.sqrt(12*deltas.reduce((p,x)=>p+(x-mean)**2,0)/(deltas.length-1));
  return {tracking,active:mean*12,ratio:tracking<1e-10?null:mean*12/tracking};
}
