const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const html = fs.readFileSync("index.html", "utf8");
assert.doesNotMatch(html, /id="lab"|id="demos"|#demos|<textarea|Field tests/);
const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,new Set(ids).size);
for (const [,id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id),id);
for (const slug of ["databridge","incident-atlas","evalforge"]) {
 assert.ok(html.includes('href="/projects/'+slug+'/"'));
 assert.ok(fs.existsSync('projects/'+slug+'/index.html'));
}
const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
const nodes={};
const node=id=>nodes[id]??={value:"0",scrollIntoView(){}};
const context={document:{getElementById:node,querySelectorAll:()=>[]},window:{addEventListener(){}},location:{hash:"#resume"}};
vm.runInNewContext(js,context,{timeout:1500});
assert.ok(nodes.resume.open);
for(const [i,name] of ["Forward deployed engineering","AI product management","Applied AI engineering"].entries()){
 nodes.role.value=String(i);nodes.role.onchange();
 assert.ok(nodes.paper.innerHTML.includes(name));
 assert.ok(fs.existsSync(nodes.download.href));
}
for(const id of ["ai-cost","help-support","stock-scoring","evaluation"]){
 context.location.hash="#"+id;context.showResume();assert.ok(nodes[id].open)
}
console.log("Homepage links, studies, project routes and résumé variants passed");
