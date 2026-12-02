const test=require('node:test'),assert=require('node:assert/strict'),T=require('../v5-tile-path.js');
const g={...T.create(4,1),cells:['walk','walk','walk','walk']},maps=[{id:'a',tileGrid:g}],p=col=>({mapId:'a',col,row:0}),from=p(0),to=p(3);
const stops=[{id:'ok',label:'Reviewed item',point:p(1)},{id:'stale',label:'Required entrance',point:p(4),required:true},{id:'deleted',label:'Removed map',point:{mapId:'old',col:0,row:0}}];
test('stale objective markers are reported without discarding valid route or required status',()=>{
 const r=T.objectivePlan(maps,[],from,to,stops);
 assert.equal(r.status,'Required objectives unresolved');
 assert.equal(r.completed,1);
 assert.deepEqual(r.steps.map(x=>x.col),[0,1,2,3]);
 assert.equal(r.omitted.length,2);
 assert.ok(r.omitted.every(x=>/review marker/.test(x.reason)));
 assert.equal(r.omitted.find(x=>x.id==='stale').required,true);
});
test('both farm sweep modes retain valid plots while flagging stale plot coordinates',()=>{
 for(const fixed of [false,true]){
  const r=T.farmSweep(maps,[],from,to,stops,[],false,false,1000,fixed);
  assert.equal(r.status,'Partial farm route');
  assert.equal(r.completed,1);
  assert.deepEqual(r.steps.map(x=>x.col),[0,1,2,3]);
  assert.ok(r.omitted.every(x=>/review marker/.test(x.reason)));
 }
});
test('invalid route endpoints still fail rather than being silently skipped',()=>{
 assert.throws(()=>T.objectivePlan(maps,[],p(4),to,stops),/Choose existing/);
 assert.throws(()=>T.farmSweep(maps,[],from,p(4),stops),/Choose existing/);
});
