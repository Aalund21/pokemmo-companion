'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {audit,routesFromDisk}=require('../scripts/audit-v5-guide-walk.cjs');
const {collision,approach,evidenceGraph}=require('../scripts/v5-guide-map-audit.cjs');
const T=require('../v5-preview/v5-tile-path.js'),R=require('../v5-preview/v5-route-tools.js'),C=require('../v5-preview/v5-challenge.js');
const routes=routesFromDisk(),reference=require('../v5-preview/v5-challenge-reference.js');
test('five-region coverage preserves mandatory, proposed, optional, undecided and badge scopes',()=>{
 const a=audit(routes);
 assert.deepEqual(Object.keys(a.regions),['Kanto','Johto','Hoenn','Sinnoh','Unova']);
 assert.equal(a.areas.length,routes.length);
 assert.equal(a.objectives.length,reference.objectives.length+reference.storyReviewCandidates.length+reference.gymMilestones.length);
 for(const [region,row] of Object.entries(a.regions)){
  const all=a.objectives.filter(r=>r.region===region);
  assert.equal(row.required,reference.objectives.filter(r=>r.areaId.startsWith(region.toLowerCase()+':')&&r.classification==='mandatory').length);
  assert.equal(row.required+row.proposed+row.undecided+row.optional+row.badges,all.length);
  assert.equal(row.requiredVerified,0);
  assert.equal(row.privateMap,null);
  assert.equal(row.directMaps,null);
 }
 const find=id=>a.objectives.find(r=>r.id===id);
 assert.equal(find('nuvema-starter').binding,'guide-action');
 assert.equal(find('nuvema-starter').scope,'proposed');
 assert.equal(find('mt-moon-fossil-choice').binding,'choose one');
 assert.equal(find('tower-rocket-rescue').targets,3);
 assert.equal(find('n-castle-story-zekrom').binding,'story');
});
test('private grids require correct units, size, same-height neighbors and non-diagonal measured edges',()=>{
 const grid=values=>collision({bounds:[0,0,2,2],walkGrid:Buffer.from(values).toString('base64')},1);
 for(const x of [[1,1],[1,0,0,1],[1,2,2,1],[0,0,0,0]])assert.equal(grid(x),null);
 const good=grid([2,2,0,0]);
 assert.equal(approach({x:0,y:1,width:2,height:1},good),true);
 assert.equal(approach({x:0,y:3,width:2,height:1},good),false);
 const m=evidenceGraph({points:{0:0,1:0,31:0,32:0,33:0},edges:[[0,1],[0,33],[31,32],[1,2]]});
 assert.equal(m.edges.size,2);assert.deepEqual([...m.nodes],[0,1]);
});
test('one Johto reviewed replay raises only that objective, revoked by a stale revision or a blocked floor',()=>{
 const route=routes.find(x=>x.id==='johto:route-30'),target=JSON.stringify([route.id,'items','mystery-egg']);
 const grid={...T.create(4,1),revision:'reviewed'};grid.cells.fill('walk');
 const m={id:'interior',floor:'1F',title:route.name,region:route.region,owner:'fixture',tileGrid:grid,
  markers:[{kind:'NPC',label:'Test',routeCheckpoint:target,...T.center(grid,{col:3,row:0})}]};
 const sample={now:1000,owner:m.owner,run:C.newRun({name:'test',id:'test',at:400},1000),history:[],maps:[m],
  position:R.manualNavigationPoint(m,{col:0,row:0},T,600),target};
 const count=()=>audit(routes,{},[sample]).regions.Johto.requiredVerified;
 assert.equal(count(),1);grid.cells[1]='blocked';assert.equal(count(),0);
 grid.cells[1]='walk';grid.revision='changed';assert.equal(count(),0);
});
test('private section probes respect height bands and occupied tiles',()=>{
 const {probe}=require('../scripts/v5-guide-map-audit.cjs');
 const marker=x=>({x,y:0,width:1,height:1,exit:true}),doors=[marker(0),marker(5)];
 const section={w:6,h:1,at:()=>1};
 assert.equal(probe(section,doors),true);
 assert.equal(probe(section,[...doors,{...marker(2),exit:false}]),false);
 assert.equal(probe({...section,at:x=>x<3?1:2},doors),false);
 assert.equal(probe(section,[marker(0)]),null);
});
