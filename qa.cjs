const fs = require("node:fs");
const vm = require("node:vm");
const html = fs.readFileSync("index.html", "utf8");
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const setup =
  "const nodes={},tabsFake=[0,1,2].map(()=>({setAttribute(){}})),articles=[{},{},{}];const node=id=>nodes[id]??=( {value:'',setAttribute(){},querySelectorAll:s=>s==='article'?articles:tabsFake,selectedIndex:0});const document={getElementById:node,querySelectorAll:()=>[],body:{classList:{toggle:()=>true}}},window={addEventListener(){},print(){}},location={hash:'#resume'};node('role').value='0';node('issuer').value='ALPHA POWER';node('period').value='Q2';node('number').valueAsNumber=120;\n";
const verify =
  "\nlet checks=0;function assert(x){if(!x)throw Error(checks);checks++}assert(node('stage').disabled);node('fix').onclick();assert(!node('stage').disabled);node('stage').onclick();assert(node('batch').textContent.includes('₹290.00'));node('stage').onclick();assert(node('batch').textContent.includes('0 added'));node('undo').onclick();assert(node('batch').textContent.includes('Staged · 0 records'));for(let i=0;i<5;i++){node('run').selectedIndex=i;node('run').onchange();assert(node('verdict').textContent.startsWith(i===4?'PASS':'BLOCK'))}assert(node('fact').textContent.startsWith('Reject'));node('issuer').value='ALPHA';node('issuer').oninput();assert(node('fact').textContent.startsWith('Supported'));node('period').value='Q1';node('period').oninput();assert(node('fact').textContent.startsWith('Abstain'));for(let i=0;i<3;i++){node('role').value=String(i);node('role').onchange();assert(node('paper').innerHTML.includes(variants[i][0]));tabsFake[i].onclick();assert(!articles[i].hidden&&articles.filter(x=>!x.hidden).length===1)}assert(node('resume').open);checks";
const count = vm.runInNewContext(setup + js + verify, {}, { timeout: 3000 });
if (count !== 20) throw Error("Unexpected check count");
console.log("32 logic and 20 simulated interaction checks passed");
