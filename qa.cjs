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
assert.equal((html.match(/href="[^"]+\.pdf"/g)||[]).length,1)
assert.doesNotMatch(html,/id="role"|id="paper"|Download selected PDF|<select/)
assert.deepEqual(fs.readdirSync('.').filter(f=>f.endsWith('.pdf')),['Jayant_Singh_Bisht_Resume.pdf'])
for(const id of ["ai-cost","help-support","stock-scoring","evaluation"]){
 const target={closest:s=>s==="details.study"?target:null,scrollIntoView(){}};
 vm.runInNewContext(js,{location:{hash:"#"+id},document:{querySelectorAll:()=>[],getElementById:key=>key===id?target:null},window:{addEventListener(){}}});
 assert.ok(target.open)
}
console.log("Homepage links, studies, project routes and single résumé passed")
require("node:child_process").execFileSync(process.execPath,["qa/analytics.mjs"],{stdio:"inherit"});
