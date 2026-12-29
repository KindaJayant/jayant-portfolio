import {banks,technical,forecast,decision} from './model.mjs';
const $=id=>document.getElementById(id);
const copy={
 wait:['…','Checking your payment','Please don’t pay again. Your order is saved while we wait for the bank.','Check payment status','The first attempt is unresolved. Checking again asks for a status update without creating a new payment.'],
 offer:['↗','Payment unsuccessful','Your bank confirmed the payment failed. Your bag is still reserved.','Choose another method','The first attempt is closed. Let the shopper choose how to pay for the same order.'],
 paid:['✓','Order confirmed','We received ₹1,490. You only need to pay once.','View receipt','A late confirmation closes checkout. Remove the retry button on every open session.'],
 duplicate:['!','We found two charges','One order is confirmed. We’ve opened a review for the extra charge.','View case','Pause the pilot. Reconcile the second charge before initiating a refund.'],
 help:['?','We need to check this','Your order is saved. Please contact support.','View case','Keep the order on hold.']
};
let state;
function render(){
 const key=decision(state),[icon,title,msg,button,why]=copy[key];
 $('icon').textContent=icon;$('title').textContent=title;$('message').textContent=msg;$('why').textContent=why;
 const c=$('cta'),alt=$('alt');c.textContent=button;c.hidden=false;alt.hidden=true;
 c.onclick=()=>{
 if(key==='wait'){$('message').textContent='Still waiting. In this demo, choose “Late success” to see the bank confirm the payment.';return}
 if(key==='offer'){
 $('title').textContent='Choose how to pay';$('message').textContent='Use your saved card or a different bank account.';
 c.textContent='Card ending 1208';alt.hidden=false;alt.textContent='Another UPI account';
 c.onclick=alt.onclick=(event)=>{state={captured:1,retried:true,method:event.currentTarget===alt?'UPI':'card'};render();$('why').textContent='The alternative succeeded. Test the rare case where the first attempt also settles.';alt.hidden=false;alt.textContent='Simulate a second charge';alt.onclick=()=>{state.captured=2;render()}};
 return
 }
 $('message').textContent=key==='paid'?'NS-2481 · Market tote · ₹1,490 paid via '+(state.retried?state.method:'UPI'):'Case NS-2481-R · Payment review in progress. No action needed.';c.hidden=true;
 };
}
function pick(k){
 state={pending:k==='pending',captured:k==='success'?1:0,confirmed:k!=='pending',reason:'technical'};
 document.querySelectorAll('[data-state]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.state===k)));render()
}
document.querySelectorAll('[data-state]').forEach(b=>b.onclick=()=>pick(b.dataset.state));pick('pending');
function chart(byRate){
 const val=d=>byRate?d[3]:technical(d);
 const sorted=[...banks].sort((a,b)=>val(b)-val(a));
 $('rows').replaceChildren(...sorted.map(d=>{
 const line=document.createElement('div');line.className='bar';
 const name=document.createElement('span'),bar=document.createElement('i'),num=document.createElement('b');
 name.textContent=d[0].replace(' Limited','').replace(' Ltd.','');
 num.textContent=val(d).toFixed(2)+(byRate?'%':'M');bar.style.width=(val(d)/val(sorted[0])*100)+'%';
 line.append(name,bar,num);return line;
 }));
 $('rate').setAttribute('aria-pressed',String(byRate));$('volume').setAttribute('aria-pressed',String(!byRate));
}
$('volume').onclick=()=>chart(false);$('rate').onclick=()=>chart(true);chart(false);
$('raw').innerText=banks.map(([name,v,b,t])=>name+' · '+v+'M attempts × '+t+'% ≈ '+technical([name,v,b,t]).toFixed(2)+'M').join('\n');
const num=x=>x.toLocaleString('en-IN',{maximumFractionDigits:2});
function update(){
 $('math').textContent=$('threshold').textContent='';
 if(!$('inputs').checkValidity()){$('net').textContent='Check inputs';return}
 const f=forecast(Object.fromEntries(['orders','eligible','lift','margin','cost'].map(k=>[k,$(k).valueAsNumber])));
 $('net').textContent=(f.net<0?'−':'')+'₹'+num(Math.abs(f.net));
 $('math').textContent=num(f.exposed)+' eligible orders × '+$('lift').value+' pp lift = '+num(f.extra)+' incremental orders per month.';
 $('threshold').textContent=f.breakEven===null?'No contribution is possible at these inputs.':f.breakEven>100?'Break-even is impossible at this volume and margin.':'Break-even requires '+num(f.breakEven)+' percentage points of lift. '+(f.net>0?'Worth testing if the safety checks pass.':'Hold rollout under these assumptions.');
}
$('inputs').oninput=update;$('inputs').onreset=()=>queueMicrotask(update);$('inputs').onsubmit=e=>e.preventDefault();update();
