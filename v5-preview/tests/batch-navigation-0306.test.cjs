const test=require('node:test'),assert=require('node:assert/strict'),T=require('../v5-tile-path.js');
const p=(col,row=0,mapId='m')=>({mapId,col,row});
test('same origin and corridor resume one frontier and preserve individual route results',()=>{
 const g=T.create(100,2);g.cells.fill('walk');const maps=[{id:'m',tileGrid:g}],targets=[80,10,99,50,80].map((col,i)=>({id:String(i),point:p(col)})),b=T.multiFindBatch(maps,[],p(0),targets,[],false,false,100000);
 assert.equal(b.searchStats.frontiersBuilt,1);assert.equal(b.searchStats.frontiersReused,3);assert.equal(b.searchStats.reusedPairs,1);assert.equal(b.searchStats.gridPreparations,1);assert.ok(b.searchStats.expandedTiles<=200);
 assert.deepEqual(b.rows.map(x=>x.steps),[80,10,99,50,80]);assert.equal(b.best.id,'1');assert.deepEqual(b.best.result,T.multiFind(maps,[],p(0),p(10),[],false,false,100000));assert.ok(b.rows.every(x=>!Object.hasOwn(x,'result')));
});
test('separate directed corridors, blocked and malformed destinations stay distinct',()=>{
 const g=T.create(3,1);g.cells.fill('walk');const a={id:'a',tileGrid:T.edit(g,p(2),'Exit','B')},b={id:'b',tileGrid:T.edit(g,p(0),'Entrance','A')},c={id:'c',tileGrid:{...g,cells:['walk','blocked','walk']}},links=[{from:T.portalRef(a,p(2)),to:T.portalRef(b,p(0)),requires:[]}],maps=[a,b,c],from=p(0,0,'a'),targets=[{id:'a',point:p(1,0,'a')},{id:'b',point:p(2,0,'b')},{id:'c',point:p(1,0,'c')},{id:'invalid',point:p(99,0,'a')}];
 const batch=T.multiFindBatch(maps,links,from,targets);for(const t of targets.slice(0,3)){const r=T.multiFind(maps,links,from,t.point);assert.equal(batch.rows.find(x=>x.id===t.id).status,r.status)}assert.equal(batch.rows[3].status,'Route review needed');assert.ok(batch.rows[3].error);assert.equal(batch.searchStats.frontiersBuilt,2);
});
test('expiry, direction and regional field access remain scoped to fresh batch',()=>{
 let g=T.create(5,1);g.cells=['walk','cut-tree','walk','east','walk'];g=T.obstacleEdit(g,p(1),{mode:'timed',minutes:1,replacement:'walk',note:'Observed'},100000);const maps=[{id:'m',region:'Unova',tileGrid:g}],targets=[{id:'a',point:p(4)},{id:'b',point:p(2)}];
 const run=(now,access)=>T.multiFindBatch(maps,[],p(0),targets,access,false,false,now);
 assert.equal(run(100000,[]).rows[0].validUntil,160000);assert.equal(run(160000,[]).best,null);assert.equal(run(160000,{byRegion:{Unova:['Cut']},flyMaps:[]}).rows[0].steps,4);assert.equal(T.multiFindBatch(maps,[],p(4),[{id:'a',point:p(0)}],['Cut'],false,false,160000).best,null);
});
