'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),C=require('../v5-challenge.js'),R=require('../v5-guide-arrival-references.js'),Q=require('../v5-map-npc-card.js'),{generatedFixture}=require('./unova-pinwheel-boundary-fixtures.cjs');
const raw=fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),lookup=require('../beta-npc-references.cjs').createReferenceIndex(raw);
const a=routes.find(r=>r.id==='unova:nacrene-city'),b=routes.find(r=>r.id==='unova:pinwheel-forest');
const key=(r,id)=>JSON.stringify([r.id,'items',id]),forward=JSON.stringify([a.id,'exits','handoff:'+b.id]),back=JSON.stringify([b.id,'exits','handoff:'+a.id]);
test('canonical Nacrene/outer Pinwheel handoff pairs and exact eligible pickups',()=>{
 assert.equal(C.guideMapStepKey(a,{handoff:b}),forward);assert.equal(C.guideMapStepKey(b,{handoff:a}),back);
 assert.equal(R.unovaDirectHandoff('Route 3','Pinwheel Forest'),null);
 for(const [from,to,raw,id] of [[a,b,forward,'super1'],[b,a,back,'ultra']]){
  const ref=lookup(to.name,'Unova'),k=key(to,id),g=Q.guideObjectiveDescriptor(ref,k);
  assert(R.unovaDirectExit(to.name,from.name,ref));
  assert(R.unovaDirectGoal(from.name,raw,g,ref));
  assert(R.unovaDirectDeparture(to.name,from.name,k,ref,g));
  assert(!R.unovaDirectGoal(from.name,raw,{...g,section:'155'},ref));
  assert(!R.unovaDirectGoal(from.name,raw,g,{...ref,guideDirectExits:[]}));
  for(const change of [{requires:['Surf']},{conditional:true},{oneWay:true},{referenceOnly:true}]){
   const other={...from,connections:from.connections.map(c=>c.name===to.name?{...c,...change}:c)};
   assert.equal(C.guideMapStepKey(other,{handoff:to}),null);
  }
 }
 const inner=Q.guideObjectiveDescriptor(lookup(b.name,'Unova'),key(b,'root'));
 assert.equal(R.unovaDirectGoal(a.name,forward,inner,lookup(b.name,'Unova')),false);
});
test('a single explicit synthetic seam creates a Guide-only reciprocal boundary and two clear reference approaches',async()=>{
 const c=await generatedFixture(),g=R.reviewedGuideDirect(c,a.name,b.name),r=R.reviewedGuideDirect(c,b.name,a.name);
 assert(g?.boundary&&r?.boundary);
 assert.deepEqual(g.first.m,r.destination.m);assert.deepEqual(g.destination.m,r.first.m);
 for(const view of [g.first.v,g.destination.v]){
  assert.equal(view.markers.some(m=>m.type==='boundary'||m.type==='adjacent'&&m.walkable),false);
  assert(view.markers.some(m=>m.type==='adjacent'&&m.walkable===false));
  assert.equal(view.referenceWalks.length,1);
  const w=view.referenceWalks[0],points=w.from===view.guideBoundary.key?w.points:[...w.points].reverse();
  assert.deepEqual(points[0],[view.guideBoundary.x*32,view.guideBoundary.y*32]);
 }
});
test('missing or ambiguous native evidence never upgrades a diagnostic neighbor',async()=>{
 const mutations=[
  d=>d.candidateNavigation.seams=[],d=>d.candidateNavigation.seams.push([...d.candidateNavigation.seams[0]]),
  d=>d.candidateNavigation.seams.push(['0_19_18',224,'0_18_18',255]),
  d=>d.candidateNavigation.models[16].points[192]=1,
  d=>delete d.candidateNavigation.models[154].points[223],
  d=>d.candidateNavigation.seams[0][1]=193,
  d=>d.candidateNavigation.seams[0][1]=1024,
  d=>d.candidateNavigation.cells['0_19_18'].status='unknown',
  d=>d.nativeEntities.records['16:interactable:4'].anchor=[19,18,0,6],
  d=>d.zoneDirectory.push({name:'Conflicting cell',zone:999,regional:[[0,19,18]]}),
  d=>d.zoneDirectory[1].zone=155,
  d=>d.nativeWarps.records['16:99']={zone:16,target_zone:154,anchor:[19,18,1,8],width:1,height:1,conditional:true},
  d=>d.candidateNavigation.seams[0].push('corrupt')
 ];
 for(const mutate of mutations){
  const c=await generatedFixture(mutate);assert.equal(R.reviewedGuideDirect(c,a.name,b.name),null,mutate.toString());
 }
});
test('stale catalog endpoint and competing marker checks are reciprocal',async()=>{
 for(const change of [
  g=>g.first.m.worldTile[0]++,g=>g.destination.m.elevation++,g=>g.destination.m.arrivalKey='stale',
  g=>g.first.v.cells=[],g=>g.first.m.destination.zone=155,g=>g.first.m.destination.arrival=[0,0],
  g=>g.first.v.markers.push({type:'actor',x:g.first.m.x,y:g.first.m.y,key:'occupied'}),
  g=>g.destination.v.markers.push({type:'warp',key:'conflict',destination:{name:a.name}}),
  g=>g.destination.v.guideBoundary=null
 ]){
  const c=await generatedFixture(),g=R.reviewedGuideDirect(c,a.name,b.name);change(g);
  assert.equal(R.reviewedGuideDirect(c,a.name,b.name),null,change.toString());
 }
});
test('exact reciprocal unit native warps take precedence, competing raw warp suppresses both modes',async()=>{
 function warps(d){d.nativeWarps.records={
  '16:99':{zone:16,id:99,target_zone:154,target_warp:99,anchor:[19,18,0,6],width:1,height:1,conditional:false,reciprocal:true,matrix:'0'},
  '154:99':{zone:154,id:99,target_zone:16,target_warp:99,anchor:[18,18,31,6],width:1,height:1,conditional:false,reciprocal:true,matrix:'0'}
 };}
 const c=await generatedFixture(warps),g=R.reviewedGuideDirect(c,a.name,b.name);assert(g);assert.equal(g.first.m.type,'warp');assert.equal(g.first.v.guideBoundary,undefined);
 const bad=await generatedFixture(d=>{warps(d);d.nativeWarps.records['155:99']={zone:155,target_zone:16,anchor:[99,99,0,0],conditional:true};});
 assert.equal(R.reviewedGuideDirect(bad,a.name,b.name),null);
});
