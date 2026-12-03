const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),C=require('../v5-catalog.js');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),start=html.indexOf('const berryRows='),end=html.indexOf('BERRIES.splice',start);
const rows=new Function(html.slice(start,end)+"return berryRows.map(([name,hours,min,max,d])=>{let degrees=String(d).padStart(5,'0').split('').map(Number);return {name,hours,min,max,degrees,alternatives:recipeAlternatives(degrees)}})")();
test('64 reviewed reviewed descriptions match the full catalog without converting flavor labels to seed totals',()=>{
 const q=C.berryAudit(rows);assert.equal(q.counts.rows,64);assert.equal(q.counts.tooltipVerified,64);assert.equal(q.counts.growthConflicts,0);assert.equal(q.counts.flavorConflicts,0);assert.equal(q.rows.filter(x=>x.verification).length,64);
 assert.equal(q.rows.find(x=>x.name==='Leppa').verification.thirst,'Thirsty');assert.equal(q.rows.find(x=>x.name==='Shuca').verification.thirst,'Not very thirsty');
 assert.equal(q.rows.find(x=>x.name==='Micle').verification.sellPrice,700);
});
test('growth and qualitative flavor discrepancies remain separate from inferred seed quantities',()=>{
 const b=rows.find(x=>x.name==='Cheri'),q=C.berryAudit([{...b,hours:20,degrees:[1,0,0,0,0]}]);assert.equal(q.counts.growthConflicts,1);assert.equal(q.counts.flavorConflicts,1);assert.equal(q.counts.conflicts,1);
 assert.equal(C.berryAudit([{...b,degrees:[4,0,0,0,0]}]).counts.flavorConflicts,0);
});
test('tooltip facts do not establish market prices or watering intervals',()=>{
 const x=C.berryTooltipEvidence.Leppa;assert.equal(x.wiltHours,8);assert.equal(x.marketPrice,undefined);assert.equal(x.maxGap,undefined);assert.equal(x.yield,undefined);
 assert.equal(C.berryAudit(rows).rows.find(x=>x.name==='Rowap').verification.growth,44);
});

test('recovered six tooltip records retain individual growth, sell and qualitative flavor values',()=>{
 const e=C.berryTooltipEvidence;assert.equal(e.Cornn.growth,20);assert.equal(e.Cornn.sellPrice,600);assert.equal(e.Cornn.flavor.join(''),'02100');
 for(const name of ['Passho','Yache','Kebia','Belue']){assert.equal(e[name].growth,42);assert.equal(e[name].sellPrice,700);assert.equal(e[name].wiltHours,8)}
 assert.equal(e.Rowap.growth,44);assert.equal(e.Rowap.flavor.join(''),'20002');assert.equal(e.Belue.flavor.join(''),'10002');assert.equal(e.Passho.flavor.join(''),'02020');assert.equal(e.Yache.flavor.join(''),'02002');assert.equal(e.Kebia.flavor.join(''),'02002');
});
