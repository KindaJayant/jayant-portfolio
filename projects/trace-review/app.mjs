const $=id=>document.getElementById(id);
let items=[],index=0,revision=0;
function text(s,max=2000){
 if(typeof s!=='string'||!s.trim()||s.length>max)throw Error('Check required text fields.');
 return s.trim()
}
function parse(data){
 if(!Array.isArray(data)||!data.length||data.length>100)throw Error('Supply 1 to 100 cases.');
 const seen=new Set(),rows=[];
 for(const x of data){
 const id=text(x.id,60),cs=x.gradingResult?.componentResults;
 if(seen.has(id)||!Array.isArray(cs)||!cs.length||cs.length+rows.length>100)throw Error('Unique IDs and 1 to 100 assertions required.');
 seen.add(id);
 cs.forEach((c,i)=>{
 if(typeof c.pass!=='boolean')throw Error('Each grade needs a boolean pass field.');
 const key=c.metadata?.traceId?'traceId':c.metadata?.uploadId?'uploadId':null;
 const trace=key?text(c.metadata[key],120):null;
 rows.push({id,component:i+1,question:text(x.question),source:text(x.source),answer:text(x.answer),reason:text(c.reason),pass:c.pass,key,trace});
 })
 }
 return rows
}
function load(data,name){
 const parsed=parse(data);
 items=parsed;index=0;$('mode').textContent=name;$('warning').textContent='';render()
}
function render(){
 const x=items[index];$('queue').replaceChildren();
 items.forEach((r,i)=>{
 const b=document.createElement('button');b.setAttribute('aria-current',String(index===i));
 const a=document.createElement('small');a.textContent=r.id+' / '+r.component+' · '+(r.decision||(!r.trace?'Missing ID':'Open'));
 b.append(a,document.createTextNode(r.question));b.onclick=()=>{index=i;render()};$('queue').append(b)
 });
 $('progress').textContent=items.filter(r=>r.decision).length+' of '+items.length+' reviewed';
 $('ref').textContent=x.id+' / assertion '+x.component;$('verdict').textContent=x.pass?'Grader passed':'Grader failed';
 for(const k of ['question','source','answer','reason'])$(k).textContent=x[k];
 $('trace').textContent=x.trace?x.key+' · '+x.trace:'No audit reference. Flag this case for investigation.';
 $('record').hidden=true;$('record').textContent=JSON.stringify({pass:x.pass,reason:x.reason,metadata:x.trace?{[x.key]:x.trace}:{}},null,2);
 $('inspect').textContent='Inspect record';$('agree').hidden=$('appeal').hidden=!x.trace;$('missing').hidden=!!x.trace;$('note').hidden=true;$('why').value=x.note||'';
 $('decision').textContent=x.decision?'Saved · '+x.decision+(x.note?' — '+x.note:''):'';
 $('export').disabled=!items.some(r=>r.decision)
}
function save(decision,note=''){
 Object.assign(items[index],{decision,note});
 const next=items.findIndex(r=>!r.decision);
 if(next>=0)index=next;render();
 $('warning').textContent=next<0?'Review complete. Export the decisions or reopen any case.':'Saved. The next open assertion is selected.'
}
$('inspect').onclick=()=>{$('record').hidden=!$('record').hidden;$('inspect').textContent=$('record').hidden?'Inspect record':'Hide record'};
$('agree').onclick=()=>save('Upheld');$('missing').onclick=()=>save('Missing trace');
$('appeal').onclick=()=>{$('note').hidden=false;$('why').focus()};
$('note').onsubmit=e=>{e.preventDefault();if($('why').value.trim())save('Disputed',$('why').value.trim())};
$('export').onclick=()=>{
 const decisions=items.map(({id,component,pass,key,trace,decision,note})=>({id,component,pass,key,trace,decision:decision||'Open',note}));
 const a=document.createElement('a');a.download='decisions.json';a.href=URL.createObjectURL(new Blob([JSON.stringify(decisions,null,2)],{type:'application/json'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
};
async function start(file){
 const current=++revision;
 try{
 if(file?.size>1000000)throw Error();
 const data=file?JSON.parse(await file.text()):await (await fetch('sample.json')).json();
 if(current===revision)load(data,file?'Imported run':'Sample run');
 }catch{if(current===revision)$('warning').textContent='Unable to load. Check the sample format and 1 MB size limit.'}
}
$('load').onchange=()=>{if($('load').files[0])start($('load').files[0])};
$('reset').onclick=()=>{$('load').value='';start()};start();
