import {readFileSync,writeFileSync} from "node:fs";
import {ranking} from "./ranking.mjs";
const file=name=>new URL(name,import.meta.url);
const read=name=>readFileSync(file(name),"utf8");
const banks=JSON.parse(read("context.json"));
const series=read("../second-attempt/trends.csv").trim().split(/\r?\n/).slice(1).map(s=>s.split(","));
for (const bank of banks) {
  const row=series.find(r=>r[0]===bank.name);
  if (!row) continue;
  const values=row.slice(1).map(x=>Math.round(x*100)).sort((a,b)=>a-b);
  if(values.length!==12) throw Error("Incomplete year");
  bank.typical=(values[5]+values[6])/2;
  bank.worst=values[11];
}
const {pick,metric,rows,description}=ranking(0,banks,series);
const html=read("index.html");
const start=html.indexOf('<div class="board">');
const end=html.indexOf('<div class="row mini">',start);
if(start<0||end<0)throw Error("Missing board");
const next=html.slice(0,start)+`<div class="board">
        <div id="pick" aria-live="polite">${pick}</div>
        <figure class="plot">
          <figcaption id="metric">${metric}</figcaption>
          <div id="ranking" class="hasTrend">${rows}</div>
          <div id="legend">${description}</div>
        </figure>
      </div>
      `+html.slice(end);
if(process.argv.includes("--check")){
  if(next!==html)throw Error("Regenerate the opening bank comparison");
}else writeFileSync(file("index.html"),next);
