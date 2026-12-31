'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const R=require('../v5-guide-arrival-references.js'),C=require('../v5-challenge.js'),V=require('../v5-incremental-map-viewer.js');
const raw=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
const byId=new Map(routes.map(r=>[r.id,r]));
test('one registry owns every reviewed handoff and every native objective',()=>{
 const keys=new Set();
 for(const r of R.rows){
  const key=r.sourceRoute+'|'+r.id;assert(!keys.has(key),key);keys.add(key);
  const source=byId.get(r.sourceRoute),dest=byId.get(r.destinationRoute);
  assert.equal(source.name,r.fromArea);assert.equal(dest.name,r.toArea);
  assert.equal(source.region,r.region);assert.equal(dest.region,r.region);
  assert.equal(R.destination(source.id,r.id),dest.id);
  assert.equal(R.destination(source.id,r.id+'-other'),null);
  const step=JSON.stringify([source.id,'exits',r.id]),run={id:'r',startedAt:1};
  assert.equal(C.guideMapArrivalHint(run,source,dest,step,2)?.key,step,key);
  assert.equal(C.guideMapArrivalHint(run,source,{...dest,id:dest.id+'-other'},step,2),null);
  assert.equal(C.guideMapArrivalHint(run,{...source,id:source.id+'-other'},dest,step,2),null);
  const goals=new Set();
  for(const [kind,id] of r.goals){
   const goal={region:r.region,area:r.toArea,section:r.to,kind,id};
   assert(!goals.has(kind+'|'+id));goals.add(kind+'|'+id);
   assert.equal(V.guideArrivalCandidate(r.region,r.fromArea,r.id,goal),r);
   for(const bad of [{...goal,section:'other'},{...goal,id:id+'-other'},{...goal,region:'Unova'},{...goal,kind:'other'},{...goal,area:r.toArea+' other'}])assert.equal(V.guideArrivalCandidate(r.region,r.fromArea,r.id,bad),null);
   assert.equal(V.guideArrivalCandidate(r.region,r.fromArea+' other',r.id,goal),null);
  }
 }
 assert.equal(R.destination('__proto__','constructor'),null);
});
test('arrival registry is deeply immutable including native labels and objective pairs',()=>{
 assert(Object.isFrozen(R));assert(Object.isFrozen(R.rows));
 for(const r of R.rows){assert(Object.isFrozen(r));assert(Object.isFrozen(r.labels));assert(Object.isFrozen(r.goals));assert(r.goals.every(Object.isFrozen));}
 assert.throws(()=>{R.rows[0].goals[0][1]='wrong'},TypeError);
});
test('both browser entry points load registry before the consumer, and missing module fails closed',()=>{
 for(const [name,consumer,prefix] of [['index.html','v5-challenge.js',''],['unova-local-review.html','v5-incremental-map-viewer.js','./']]){
  const html=fs.readFileSync(path.join(__dirname,'..',name),'utf8'),ref='src="'+prefix+'v5-guide-arrival-references.js"',c='src="'+prefix+consumer+'"';
  assert.equal(html.split(ref).length,2);assert(html.indexOf(ref)>=0&&html.indexOf(ref)<html.indexOf(c));
 }
 const context=vm.createContext({});const run=name=>vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),context);
 run('v5-challenge.js');const r=R.rows[0],source=byId.get(r.sourceRoute),dest=byId.get(r.destinationRoute),step=JSON.stringify([source.id,'exits',r.id]);
 assert.equal(context.V5Challenge.guideMapArrivalHint({id:'r',startedAt:1},source,dest,step,2),null);
 run('v5-map-request.js');run('v5-incremental-map-viewer.js');
 const [kind,id]=r.goals[0],goal={region:r.region,area:r.toArea,section:r.to,kind,id};
 assert.equal(context.V5IncrementalMapViewer.guideArrivalCandidate(r.region,r.fromArea,r.id,goal),null);
});
