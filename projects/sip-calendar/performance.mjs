import {distribution} from './returns.mjs';
import {plan} from './compare.mjs';
import {funds} from './model.mjs';
const $=id=>document.getElementById(id);
const fmt=x=>(100*x).toFixed(2)+'%';
const diff=x=>(x>0?'+':'')+(x*100).toFixed(2)+' pp';
const real=(x,h)=>(1+x)/(1+h)-1;
const memo=new Map();
export function compareRates(data,picks,start,n,day) {
  const ref=+$('reference').value, inflation=+$('inflation').value/100;
  const rates=k=>{
    const key=[k,n,day].join(':');
    if(!memo.has(key)){
      if(memo.size>45) memo.clear();
      memo.set(key,distribution(data[k],n,day,1000,plan));
    }
    return memo.get(key);
  };
  const base=rates(ref), samples=picks.map(rates);
  const min=Math.min(0,...samples.flat().map(x=>real(x,inflation)));
  const max=Math.max(.01,...samples.flat().map(x=>real(x,inflation)));
  const pos=v=>100*(real(v,inflation)-min)/(max-min);
  const zero=100*(-min)/(max-min);
  const rows=samples.map((arr,i)=>{
    const a=arr[start],k=picks[i],beat=arr.filter((v,j)=>v>base[j]+1e-10).length;
    return '<tr><th scope="row">'+funds[k]+'</th><td>'+fmt(a)+'</td><td>'+fmt(real(a,inflation))+'</td><td>'+(k===ref?'Reference':diff(a-base[start]))+'</td><td>'+(k===ref?'—':beat+' / '+arr.length)+'</td></tr>';
  });
  $('rateTable').innerHTML='<table><thead><tr><th>Fund</th><th>XIRR</th><th>Real XIRR</th><th>vs. reference</th><th>Wins</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>';
  $('rateRange').innerHTML=samples.map((arr,i)=>{
    const sorted=[...arr].sort((a,b)=>a-b), lo=sorted[0],hi=sorted.at(-1);
    const mid=(sorted[Math.floor((arr.length-1)/2)]+sorted[Math.floor(arr.length/2)])/2;
    return '<div><span>'+funds[picks[i]]+'</span><b>'+fmt(real(mid,inflation))+' median</b></div><div class="band"><i style="left:'+pos(lo)+'%;width:'+(pos(hi)-pos(lo))+'%"></i><em style="left:'+zero+'%"></em><strong style="left:'+pos(mid)+'%"></strong></div><div><span>'+fmt(real(lo,inflation))+' to '+fmt(real(hi,inflation))+'</span><span>'+arr.filter(x=>x>inflation+1e-10).length+' / '+arr.length+' beat inflation</span></div>';
  }).join('');
  $('rateText').textContent=funds[ref]+' returned '+fmt(base[start])+' annualised from '+data[ref][start].month+' to '+data[ref][start+n-1].month+'. The first three columns describe that period. Wins count all '+base.length+' overlapping '+n/12+'-year periods in which each fund beat the reference using the same monthly budget and debit day.';
}
