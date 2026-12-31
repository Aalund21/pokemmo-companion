'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),R=require('../v5-guide-arrival-references.js'),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),{fixture}=require('./unova-gate-arrival-fixtures.cjs');
const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),refs=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
const route=name=>routes.find(r=>r.region==='Unova'&&r.name===name);
for(const spec of R.unovaGates)for(const [from,to] of [[spec[0][0],spec[3][0]],[spec[3][0],spec[0][0]]])test('exact gate '+from+' to '+to,()=>{
 const source=route(from),dest=route(to),key=JSON.stringify([source.id,'exits','handoff:'+dest.id]),run={id:'gate',startedAt:1};
 assert.equal(C.guideMapStepKey(source,{handoff:dest}),key);
 assert.equal(C.guideMapArrivalHint(run,source,dest,key,2)?.key,key);
 assert.equal(C.guideMapArrivalHint(run,source,{...dest,connections:[]},key,2),null);
 assert.equal(C.guideMapArrivalHint(run,{...source,connections:[...source.connections,{name:to,requires:[]}]},dest,key,2),null);
 assert.equal(C.guideMapStepKey(source,{handoff:dest,advisoryHandoff:true}),null);
 assert.equal(C.guideMapStepKey(source,{handoff:dest,travelHandoff:true}),null);
 assert.equal(C.guideMapStepLocation(source,{handoff:dest}),null);
 assert.equal(C.guideMapArrivalHint(run,source,dest,key,0),null);
 const catalog=fixture(),g=R.reviewedGuideGate(catalog,from,to);
 assert(g);assert.equal(g.entry.v,g.second.v);assert.equal(g.entry.v.referenceWalks.length,1);
 for(const change of [m=>m.conditional=true,m=>m.oneWay=true,m=>m.arrivalKey='stale',m=>m.footprint=[1,1],m=>m.x+=1/32,m=>m.destination.arrival=[0,0]]){
  const clone=structuredClone(catalog),row=R.reviewedGuideGate(clone,from,to);change(row.destination.m);assert.equal(R.reviewedGuideGate(clone,from,to),null);
 }
 const clone=structuredClone(catalog),row=R.reviewedGuideGate(clone,from,to);row.entry.v.markers.push({...row.entry.m,key:'duplicate'});assert.equal(R.reviewedGuideGate(clone,from,to),null);
 row.destination.v.cells=[];assert.equal(R.reviewedGuideGate(clone,from,to),null);
 const other=structuredClone(catalog),entry=R.reviewedGuideGate(other,from,to);entry.first.v.markers.push({key:'new-direct',type:'warp',destination:{name:to}});assert.equal(R.reviewedGuideGate(other,from,to),null);
 assert.equal(R.reviewedGuideGate({...catalog,version:'old'},from,to),null);
});
test('only exact room and eleven field-free item descriptors can request gate arrival',()=>{
 let n=0;for(const spec of R.unovaGates)for(const [from,to] of [[spec[0][0],spec[3][0]],[spec[3][0],spec[0][0]]]){
 const source=route(from),dest=route(to),key=JSON.stringify([source.id,'exits','handoff:'+dest.id]);for(const item of dest.items){
 const goal=Q.guideObjectiveDescriptor(refs(to,'Unova'),JSON.stringify([dest.id,'items',item.id]));
 if(R.unovaGateGoal(from,key,goal)){
  n++;assert.deepEqual(item.requires,[]);assert.equal(R.unovaGateGoal(from,key+' ',goal),false);assert.equal(R.unovaGateGoal(from,key,{...goal,section:'wrong'}),false);
 }
 }}
 assert.equal(n,12);
 assert.equal(C.guideMapStepKey(route('Nuvema Town'),{handoff:route('Route 1')}),null);
});
test('actual hosted catalog derives only mesh-supported gate walks, not synthetic browser lines',async()=>{
 const c=await require('./unova-gate-arrival-fixtures.cjs').generatedFixture();
 for(const spec of R.unovaGates){
  const g=R.reviewedGuideGate(c,spec[0][0],spec[3][0]);assert(g,JSON.stringify(c.areas.map(a=>[a.name,a.views.map(v=>[v.zone,v.matrix,v.markers])])).slice(0,3000));assert.equal(g.entry.v.referenceWalks?.length,1);assert.equal(g.entry.v.referenceWalks[0].points.length,15);
 }
 const r=R.reviewedGuideGate(c,'Accumula Town','Route 2').destination.v;
 assert.equal(r.referenceWalks?.length,1,JSON.stringify(r));assert.deepEqual(new Set([r.referenceWalks[0].from,r.referenceWalks[0].to]),new Set(['319:0','319:actor:9']));
});
