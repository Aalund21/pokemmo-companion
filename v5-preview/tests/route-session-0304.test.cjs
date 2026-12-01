const test=require('node:test'),assert=require('node:assert/strict'),T=require('../v5-tile-path.js');
const point=(col,row=0,mapId='m')=>({mapId,col,row});
function grid(){const g=T.create(30,3);g.cells.fill('walk');return g}
test('many objectives reuse grid snapshots and exact directed pairs within one plan',()=>{
 const m={id:'m',tileGrid:grid()},targets=Array.from({length:12},(_,i)=>({id:String(i),label:'Objective '+i,point:point(i+1)}));
 const r=T.objectivePlan([m],[],point(0),point(29),targets,[],false,false,100000);
 assert.equal(r.completed,12);assert.equal(r.steps.length,30);assert.equal(r.searchStats.gridPreparations,1);assert.ok(r.searchStats.reusedGrids+r.searchStats.graphsReused>50);assert.ok(r.searchStats.reusedPairs>=1);assert.ok(r.searchStats.terrainChecks<=90);
});
test('farm sweep preserves fixed or reverse order and reuses exact duplicate access points',()=>{
 const m={id:'m',tileGrid:grid()},targets=Array.from({length:24},(_,i)=>({id:String(i),label:'Plot '+i,point:point(Math.floor(i/2)+1)}));
 const r=T.farmSweep([m],[],point(29),point(0),targets,[],false,false,100000);assert.equal(r.completed,24);assert.equal(r.steps.length,30);assert.equal(r.legs[0].id,'23');assert.equal(r.searchStats.gridPreparations,1);assert.ok(r.searchStats.reusedPairs>=12);
 const fixed=T.farmSweep([m],[],point(29),point(0),targets,[],false,false,100000,true);assert.equal(fixed.legs[0].id,'0');
});
test('new plan rechecks terrain, obstacle expiry and regional ability restrictions',()=>{
 let g=T.create(3,1);g.cells=['walk','cut-tree','walk'];g=T.obstacleEdit(g,{col:1,row:0},{mode:'timed',minutes:1,replacement:'walk',note:'Observed'},100000);
 const m={id:'m',region:'Unova',tileGrid:g},targets=[{id:'x',label:'Stop',point:point(1)}];
 const run=(time,access)=>T.objectivePlan([m],[],point(0),point(2),targets,access,false,false,time);
 assert.equal(run(100000,[]).validUntil,160000);assert.equal(run(160000,[]).completed,0);assert.equal(run(160000,{byRegion:{Kanto:['Cut']},flyMaps:[]}).completed,0);assert.equal(run(160000,{byRegion:{Unova:['Cut']},flyMaps:[]}).completed,1);
});
test('directed paths are not reused in reverse and trainer risk is recalculated per plan',()=>{
 const g=T.create(3,2);g.cells=['walk','east','walk','blocked','blocked','blocked'];const m={id:'m',tileGrid:g},targets=[{id:'x',label:'East',point:point(2)}];
 assert.equal(T.objectivePlan([m],[],point(0),point(2),targets).completed,1);assert.equal(T.objectivePlan([m],[],point(2),point(0),targets).completed,0);
 const withTrainer={...m,tileGrid:T.trainerEdit(g,'Trainer',point(1),'east',1)};
 assert.equal(T.objectivePlan([withTrainer],[],point(0),point(2),targets,[],true).completed,0);
 assert.equal(T.objectivePlan([withTrainer],[],point(0),point(2),targets,[],false).completed,1);
});
