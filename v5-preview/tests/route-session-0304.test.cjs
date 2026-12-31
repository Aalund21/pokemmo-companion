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

test('multi-stop plans summarize the already-reviewed grid instead of recopying it for each route',()=>{
 const now=100000;
 let raw=T.create(50,4);raw.cells.fill('walk');
 raw.cells[1]='grass';raw.cells[2]='cut-tree';raw.cells[3]='surf';
 raw=T.obstacleEdit(raw,point(2),{mode:'timed',minutes:1,replacement:'shallow-water',note:'Observed'},now);
 let copies=0;
 const cells=new Proxy(raw.cells,{get(x,k,r){if(k==='slice')return (...args)=>{copies++;return x.slice(...args)};return Reflect.get(x,k,r)}});
 const m={id:'m',region:'Unova',tileGrid:{...raw,cells}},targets=Array.from({length:8},(_,i)=>({id:String(i),label:'Fixture '+i,point:point(i+3)}));
 const batch=T.multiFindBatch([m],[],point(0),targets,['Surf'],false,false,now);
 assert.equal(batch.rows.length,8);assert.equal(copies,1);
 assert.equal(batch.best.result.terrain.encounters,2);
 assert.deepEqual(batch.best.result.terrain.actions,[{...point(3),terrain:'surf',requires:['Surf']}]);
 copies=0;
 const plan=T.objectivePlan([m],[],point(0),point(15),targets,['Surf'],false,false,now);
 assert.equal(plan.completed,8);assert.equal(copies,1);
 assert.equal(plan.validUntil,now+60000);
 assert.deepEqual(plan.terrain,T.routeTerrain([m],plan.steps,now));
 copies=0;
 const sweep=T.farmSweep([m],[],point(0),point(15),targets,['Surf'],false,false,now);
 assert.equal(sweep.completed,8);assert.equal(copies,1);
 assert.deepEqual(sweep.terrain,plan.terrain);
 // The public summary and returned action arrays must remain independently mutable.
 plan.terrain.actions[0].requires.push('fixture mutation');
 assert.deepEqual(sweep.terrain.actions[0].requires,['Surf']);
 assert.deepEqual(T.terrain.surf.requires,['Surf']);
});

test('snapshot reuse keeps route terrain, expiry and invalid grid validation fresh',()=>{
 const now=100000;let g=T.create(4,1);g.cells=['walk','cut-tree','surf','walk'];
 g=T.obstacleEdit(g,{col:1,row:0},{mode:'timed',minutes:1,replacement:'walk',note:'Observed'},now);
 const m={id:'m',region:'Unova',tileGrid:g},from=point(0),to=point(3);
 const first=T.multiFind([m],[],from,to,['Surf'],false,false,now+1);
 assert.equal(first.status,'Connected');assert.equal(first.validUntil,now+60000);
 assert.deepEqual(first.terrain.actions,[{...point(2),terrain:'surf',requires:['Surf']}]);
 const late=T.multiFind([m],[],from,to,['Surf'],false,false,now+60001);
 assert.notEqual(late.status,'Connected');
 const reopened=T.multiFind([m],[],from,to,['Surf','Cut'],false,false,now+60001);
 assert.deepEqual(reopened.terrain.actions.map(x=>x.terrain),['cut-tree','surf']);
 assert.equal(reopened.validUntil,null);
 assert.throws(()=>T.multiFind([{...m,tileGrid:{...g,cells:['unknown']}}],[],from,to,['Surf','Cut']),/Invalid tile grid/);
});
