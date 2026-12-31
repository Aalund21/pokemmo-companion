'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),C=require('../v5-challenge.js'),E=require('../v5-story-evidence.js'),T=require('../v5-route-tools.js'),R=require('../v5-guide-arrival-references.js'),Q=require('../v5-map-npc-card.js'),{generatedFixture}=require('./unova-direct-cave-fixtures.cjs');
const raw=fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),lookup=require('../beta-npc-references.cjs').createReferenceIndex(raw);
const route=routes.find(r=>r.id==='unova:route-3'),cave=routes.find(r=>r.id==='unova:wellspring-cave'),key=JSON.stringify([route.id,'items','repel']),detect=JSON.stringify([cave.id,'items','tm-detect']),run=C.newRun({id:'direct',name:'Synthetic cave test',mode:'completion',at:10},100);
const forward=JSON.stringify([route.id,'exits','handoff:'+cave.id]),reverse=JSON.stringify([cave.id,'exits','handoff:'+route.id]);
test('canonical reciprocal direct cave handoff and scoped manual pickup provenance',()=>{
 assert.equal(C.guideMapStepKey(route,{handoff:cave}),forward);assert.equal(C.guideMapStepKey(cave,{handoff:route}),reverse);
 assert.equal(C.guideMapArrivalHint(run,route,cave,forward,50)?.key,forward);
 assert.equal(C.guideMapArrivalHint(run,cave,route,reverse,50)?.key,reverse);
 for(const change of [{requires:['Surf']},{requires:null},{oneWay:true},{conditional:true},{referenceOnly:true}]){
  const source={...route,connections:route.connections.map(e=>e.name===cave.name?{...e,...change}:e)};
  assert.equal(C.guideMapStepKey(source,{handoff:cave}),null);
 }
 assert.equal(C.guideMapStepKey(route,{handoff:routes.find(r=>r.id==='unova:striaton-city')}),null);
 for(const [a,b,k] of [[route,cave,key],[cave,route,detect]]){
  const h=E.record([],run,a,T,C,{kind:'item-collected',objective:k,actionCompleted:true,confirmed:true,at:20,evidence:'Synthetic local test'},100),completed=new Set([k]),target={handoff:b};
  assert.equal(C.guideMapDepartureReference(run,a,target,h,completed,100),k);
  assert.equal(C.guideMapDepartureReference(run,a,target,[...h,{...h[0],objective:'later',at:25}],completed,100),null);
  assert.equal(C.guideMapDepartureReference(run,a,target,[{...h[0],source:'imported'}],completed,100),null);
 }
 const data=lookup('Route 3','Unova'),c=lookup('Wellspring Cave','Unova');
 assert.deepEqual(data.guideDirectExits,[{to:cave.name,key:forward}]);assert.deepEqual(c.guideDirectExits,[{to:route.name,key:reverse}]);
 const goal=Q.guideObjectiveDescriptor(data,key),d=Q.guideObjectiveDescriptor(c,detect),rescue=Q.guideObjectiveDescriptor(c,C.guideMapObjectiveKey(cave,C.guideActionOptions(cave)[0].key));
 assert(R.unovaDirectDeparture(route.name,cave.name,key,data,goal));assert(R.unovaDirectDeparture(cave.name,route.name,detect,c,d));
 assert(R.unovaDirectGoal(route.name,forward,d,c));assert(R.unovaDirectGoal(cave.name,reverse,goal,data));assert(R.unovaDirectGoal(route.name,forward,rescue,c));assert(R.unovaDirectRescue(rescue));
 assert.equal(R.unovaDirectGoal(route.name,forward,{...d,section:'325'},c),false);
 for(const bad of [{...c,guideDirectExits:[]},{...c,guideDirectExits:[...c.guideDirectExits,...c.guideDirectExits]},{...c,requestedArea:'Other'},{...c,collectibles:c.collectibles.map(i=>i.id==='tm-detect'?{...i,requires:['Surf']}:i)}])assert.equal(R.unovaDirectGoal(route.name,forward,d,bad),false);
 const deeper=JSON.stringify([cave.id,'items','revive']);assert.equal(R.unovaDirectGoal(route.name,forward,Q.guideObjectiveDescriptor(c,deeper),c),false);
 const altered=routes.map(r=>r.id===cave.id?{...r,connections:[]}:r),index=require('../beta-npc-references.cjs').createReferenceIndex('const V5Routes='+JSON.stringify(altered)+';');
 assert.equal(index(route.name,'Unova').guideDirectExits,undefined);assert.equal(index(cave.name,'Unova').guideDirectExits,undefined);
});
test('generated direct pair requires explicitly reciprocal unit native warps and actual mesh',async()=>{
 const c=await generatedFixture(),g=R.reviewedGuideDirect(c,route.name,cave.name),back=R.reviewedGuideDirect(c,cave.name,route.name);
 assert(g&&back);assert.equal(g.first.m,back.destination.m);assert.equal(g.destination.m,back.first.m);
 assert.equal(g.first.v.referenceWalks.length,1);assert.equal(g.destination.v.referenceWalks.length,1);
 for(const view of [g.first.v,g.destination.v])assert(view.referenceWalks[0].points.length>=2);
 for(const mutate of [m=>delete m.nativeUnitPortal,m=>m.conditional=true,m=>m.oneWay=true,m=>m.footprint=[1,2],m=>m.arrivalKey='324:666',m=>m.x+=.01,m=>m.destination.arrival=[0,0],m=>m.destination.matrix='wrong']){
  const bad=structuredClone(c),row=R.reviewedGuideDirect(bad,route.name,cave.name);mutate(row.first.m);assert.equal(R.reviewedGuideDirect(bad,route.name,cave.name),null);
 }
 const bad=structuredClone(c),row=R.reviewedGuideDirect(bad,route.name,cave.name);row.destination.area.views[1].markers.push({...row.destination.m,key:'325:99'});assert.equal(R.reviewedGuideDirect(bad,route.name,cave.name),null);
 const conflict=structuredClone(c),conflictRow=R.reviewedGuideDirect(conflict,route.name,cave.name);conflictRow.first.v.markers.push({type:'adjacent',walkable:true,key:'competing',x:conflictRow.first.m.x,y:conflictRow.first.m.y,destination:{name:'Other'}});assert.equal(R.reviewedGuideDirect(conflict,route.name,cave.name),null);
 const missing=structuredClone(c);R.reviewedGuideDirect(missing,route.name,cave.name).destination.v.cells=[];assert.equal(R.reviewedGuideDirect(missing,route.name,cave.name),null);
 for(const change of [d=>delete d.nativeWarps.records['321:99'].reciprocal,d=>delete d.nativeWarps.records['321:99'].height,d=>d.nativeWarps.records['321:99'].width=2,d=>d.nativeWarps.records['321:99'].conditional=true]){
  const no=await generatedFixture(change);assert.equal(R.reviewedGuideDirect(no,route.name,cave.name),null);assert.equal(no.areas.find(a=>a.name===route.name).views[0].referenceWalks,undefined);
 }
});
