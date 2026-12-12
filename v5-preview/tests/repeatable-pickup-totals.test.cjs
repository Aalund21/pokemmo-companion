'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js');
const bridge=require('../routes/unova-driftveil-drawbridge.json');
const weekly=require('../routes/hoenn-pacifidlog-town.json');
const fossils=require('../routes/hoenn-mirage-tower.json');
const key=(r,i)=>JSON.stringify([r.id,'items',i.id]);
test('canonical Drawbridge shadow rewards never count as fixed pickups',()=>{
 const checks={[key(bridge,bridge.items[0])]:true},totals=A.completionSummary([bridge],checks);
 assert.equal(totals.itemObjectives,0);
 assert.equal(totals.itemObjectivesDone,0);
 assert.equal(totals.repeatable,7);
 assert.equal(totals.repeatableCollected,1);
 assert.equal(A.acquisition([bridge],bridge.items[0].name).length,1);
});
test('weekly gifts are distinct from fixed items and alternate fossils remain one goal',()=>{
 const repeat=weekly.items.filter(i=>i.repeat==='Weekly');
 assert.equal(repeat.length,2);
 const checks=Object.fromEntries(repeat.map(i=>[key(weekly,i),true]));
 const base=A.completionSummary([weekly,fossils],checks);
 assert.equal(base.itemObjectives,weekly.items.length-repeat.length+1);
 assert.equal(base.itemObjectivesDone,0);
 assert.equal(base.repeatableCollected,2);
 const selected=A.completionSummary([weekly,fossils],{...checks,[key(fossils,fossils.items[0])]:true});
 assert.equal(selected.itemObjectivesDone,1);
 assert.equal(selected.choiceGroups,1);
 assert.equal(selected.repeatableCollected,2);
});
