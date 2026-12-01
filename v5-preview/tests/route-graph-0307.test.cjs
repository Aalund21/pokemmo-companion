const test=require('node:test'),assert=require('node:assert/strict'),T=require('../v5-tile-path.js');
const p=(col,row,mapId='m')=>({mapId,col,row});
test('large objective plan compiles one graph and reuses bounded frontiers across many origins',()=>{
 const g=T.create(100,100);g.cells.fill('walk');const targets=Array.from({length:12},(_,i)=>({id:String(i),label:String(i),point:p((i*13+10)%99,(i*17+9)%99)}));
 const r=T.objectivePlan([{id:'m',tileGrid:g}],[],p(0,0),p(99,99),targets,[],false,false,100000);
 assert.equal(r.completed,12);assert.equal(r.searchStats.graphsBuilt,1);assert.equal(r.searchStats.graphsReused,90);assert.ok(r.searchStats.frontiersReused>50);assert.ok(r.searchStats.frontiersEvicted>0);assert.ok(r.searchStats.peakFrontierTiles<=80000);assert.ok(r.searchStats.expandedTiles<250000);
});
test('different directed corridors do not share compiled graphs or crossing state',()=>{
 const g=T.create(4,1);g.cells.fill('walk');const a={id:'a',region:'Unova',tileGrid:T.edit(g,p(3,0),'Exit','B')},b={id:'b',region:'Unova',tileGrid:T.edit(g,p(0,0),'Entrance','A')},links=[{from:T.portalRef(a,p(3,0)),to:T.portalRef(b,p(0,0)),requires:['Cut']}],maps=[a,b],targets=[{id:'a',point:p(2,0,'a')},{id:'b',point:p(3,0,'b')},{id:'c',point:p(1,0,'b')}];
 const r=T.multiFindBatch(maps,links,p(0,0,'a'),targets,['Cut'],false,false,100000);
 assert.equal(r.searchStats.graphsBuilt,2);assert.equal(r.searchStats.graphsReused,1);assert.deepEqual(r.rows.map(x=>x.steps),[2,7,5]);assert.equal(T.multiFindBatch(maps,links,p(0,0,'a'),targets,[],false,false,100000).rows[1].steps,null);
});
test('farm plans and fresh timed obstacle snapshots keep previous safety rules',()=>{
 let g=T.create(20,1);g.cells.fill('walk');g.cells[10]='cut-tree';g=T.obstacleEdit(g,p(10,0),{mode:'timed',minutes:1,replacement:'walk',note:'Observed'},100000);
 const maps=[{id:'m',tileGrid:g}],targets=Array.from({length:16},(_,i)=>({id:String(i),label:'Plot '+i,point:p(i+1,0)}));
 const r=T.farmSweep(maps,[],p(0,0),p(19,0),targets,[],false,false,100000);assert.equal(r.completed,16);assert.equal(r.validUntil,160000);assert.equal(r.searchStats.graphsBuilt,1);assert.equal(T.farmSweep(maps,[],p(0,0),p(19,0),targets,[],false,false,160000).completed,0);
});