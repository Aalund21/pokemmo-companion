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

test('reviewed source mesh validation preserves direction and refuses stale, diagonal or malformed paths',()=>{
 const start={key:'a',type:'actor',x:.5/32,y:.5/32},end={key:'b',type:'actor',x:4.5/32,y:.5/32};
 const row={from:'a',to:'b',points:[[1.5,.5],[2.5,.5],[3.5,.5]]};
 const view={kind:'native',w:1,h:1,zone:99,referenceWalks:[row],cells:[{x:0,y:0,size:1}],markers:[start,end]};
 const direct=R.meshSegment(view,start,end);assert.equal(direct.points,'1.5,0.5 2.5,0.5 3.5,0.5');assert.match(direct.label,/exact PokeMMO walking tiles.*not verified/);
 assert.equal(R.meshSegment(view,end,start).points,'3.5,0.5 2.5,0.5 1.5,0.5');
 assert.deepEqual(R.gateMeshSegment(view,start,end),direct);assert.equal(R.gateMeshSegment,R.meshSegment);
 assert.deepEqual(row.points,[[1.5,.5],[2.5,.5],[3.5,.5]],'reverse must not mutate cached source points');
 for(const v of [{...view,w:'1'},{...view,h:0},{...view,kind:'diagram'},{...view,referenceWalks:[row,row]},
  {...view,referenceWalks:[{...row,points:[[1.5,.5],[3.5,.5]]}]},
  {...view,referenceWalks:[{...row,points:[[1.5,.5],[2.5,1.5],[3.5,.5]]}]},
  {...view,referenceWalks:[{...row,points:[[1.5,.5],[2,.5],[3.5,.5]]}]},
  {...view,referenceWalks:[{...row,points:[[0.5,.5],[1.5,.5],[2.5,.5],[3.5,.5]]}]}])
  assert.equal(R.meshSegment(v,start,end),null);
 assert.equal(R.meshSegment(view,{...start,referenceMapOnly:true},end),null);
 assert.equal(R.meshSegment(view,start,{...end,referenceMapOnly:true}),null);
 assert.equal(R.meshSegment(view,start,start),null);
 for(const v of [{...view,cells:null},{...view,cells:{}},{...view,cells:[]},{...view,cells:[{x:0,y:0,size:'1'}]},
  {...view,markers:null},{...view,markers:{}},
  {...view,markers:[...view.markers,{key:'block',type:'actor',x:2.5/32,y:.5/32}]},
  {...view,markers:[...view.markers,{key:'block',type:'warp',x:1.5/32,y:.5/32,footprint:[3,1]}]},
  {...view,markers:[...view.markers,null]},
  {...view,markers:[...view.markers,{key:'invalid',type:'actor',x:'bad',y:.5/32}]},
  {...view,markers:[...view.markers,{key:'invalid',type:'actor',x:2/32,y:.5/32}]},
  {...view,markers:[...view.markers,{key:'invalid',type:'warp',x:5.5/32,y:.5/32,footprint:null}]},
  {...view,markers:[...view.markers,{key:'invalid',type:'warp',x:5.5/32,y:.5/32,footprint:[1,1,1]}]},
  {...view,markers:[...view.markers,{key:'invalid',type:'warp',x:5.5/32,y:.5/32,footprint:[1,33]}]},
  {...view,markers:[...view.markers,{key:'invalid',type:'warp',x:5.5/32,y:.5/32,footprint:[]}]}])
  {assert.equal(R.gateMeshSegment(v,start,end),null);assert.equal(R.meshSegment(v,start,end),null,'ordinary corridor must also reject unavailable or occupied source geometry');}
});
test('wide original Gym doorway identity permits only the reviewed footprint and boundary seams',()=>{
 const door={key:'7:0',type:'warp',x:11.5/32,y:43.5/32,footprint:[3,1],striatonGymDoor:true},npc={key:'7:actor:0',type:'actor',x:15.5/32,y:41.5/32};
 const view={kind:'native',zone:7,w:1,h:2,cells:[{x:0,y:1,size:1}],markers:[door,npc],referenceWalks:[{from:door.key,to:npc.key,points:[[13.5,42.5],[14.5,42.5],[15.5,42.5]]}]};
 assert.equal(R.meshSegment(view,door,npc),null);
 assert.equal(R.gateMeshSegment(view,door,npc,door).points,'13.5,42.5 14.5,42.5 15.5,42.5');
 assert.equal(R.gateMeshSegment({...view,zone:8},door,npc,door),null);
 assert.equal(R.gateMeshSegment(view,{...door,striatonGymDoor:false},npc,door),null);
 const seam={key:'seam',type:'adjacent',walkable:true,nativeSeam:true,x:.5/32,y:.5/32},end={key:'end',type:'actor',x:3.5/32,y:.5/32};
 const v={kind:'native',w:1,h:1,markers:[seam,end],cells:[{x:0,y:0,size:1}],referenceWalks:[{from:seam.key,to:end.key,points:[[.5,.5],[1.5,.5],[2.5,.5]]}]};
 assert.equal(R.gateMeshSegment(v,seam,end).points,'0.5,0.5 1.5,0.5 2.5,0.5');
 assert.equal(R.gateMeshSegment(v,{...seam,nativeSeam:false},end),null);
});
