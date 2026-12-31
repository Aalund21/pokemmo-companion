'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),V=require('../v5-incremental-map-viewer.js'),{fixture,mutate}=require('./kanto-bill-departure-fixtures.cjs');
test('Ticket completion retains the cottage and exact central exit rather than pretending a route boundary is a portal',async()=>{
 const f=fixture(),p=await V.planKantoBillDeparture(f);
 assert(p);assert.equal(p.from,'30_0');assert.equal(p.to,'3_44');assert.equal(p.door.key,'w1');assert.equal(p.back.key,'w0');assert.equal(p.sourceLeg,false);assert.equal(p.destinationLeg,false);assert.deepEqual(p.west,Array.from({length:20},(_,z)=>z));
 const a=V.kantoBillWestApproach(f.outside,f.outside.markers[0],p.west);assert(a.walk.length>1);assert.equal(a.walk.at(-1)[0],.5);assert.equal(a.walk.at(-1)[1],a.z+.5);
});
test('Original actor, three-tile aperture, exact group and reciprocal door are required',async()=>{
 for(const mode of ['stale-door','competing-door','missing-third-tile','stale-bill','partial-cottage','outdoor-door-stale','wrong-directory','wrong-outdoor-label'])assert.equal(await V.planKantoBillDeparture(mutate(fixture(),mode)),null,mode);
 for(const change of [{hasPrior:false},{prior:null},{lookupOnly:true},{arrival:{}},{originArea:'Route 24'},{kantoBillDeparture:false},{goal:{...fixture().targets.goal,id:'other'}}]){const f=fixture();Object.assign(f.targets,change);assert.equal(await V.planKantoBillDeparture(f),null);}
});
test('West approach requires covered, compatible boundary grids and a locally reachable tile; cottage door survives missing border proof',async()=>{
 for(const mode of ['no-west-grid','no-outdoor-grid','blocked-west','different-elevation','blocked-outdoor']){
  const f=mutate(fixture(),mode),p=await V.planKantoBillDeparture(f);assert(p,mode);assert.equal(V.kantoBillWestApproach(f.outside,f.outside.markers[0],p.west),null,mode);
 }
 const f=mutate(fixture(),'one-crossing'),p=await V.planKantoBillDeparture(f);assert.deepEqual(p.west,[11]);const a=V.kantoBillWestApproach(f.outside,f.outside.markers[0],p.west);assert.equal(a.z,11);assert.deepEqual(a.walk.at(-1),[.5,11.5]);
});
test('Only the scoped advisory Route 25 return requests the original cottage handoff map',()=>{
 const C=require('../v5-challenge.js'),R=require('./regional-room-appearance-fixtures.cjs'),a=R.routes.get('kanto:route-25'),b=R.routes.get('kanto:route-24'),target={handoff:b,advisoryHandoff:true,keys:[]};
 assert.equal(C.guideMapStepKey(a,target),JSON.stringify([a.id,'exits','handoff:'+b.id]));
 for(const t of [{...target,done:true},{...target,handoff:{...b,connections:[...b.connections,{name:'Route 25',direction:'east',requires:null}]}},{...target,handoff:{...b,connections:b.connections.map(r=>r.name==='Route 25'?{...r,requires:['Surf']}:r)}},{...target,travelHandoff:true}])assert.equal(C.guideMapStepKey(a,t),null);
});

test('All three source-proven cottage exit tiles select the same outdoor arrival',async()=>{
 const f=fixture(),p=await V.planKantoBillDeparture(f),match=require('../v5-map-npc-card.js').guideWarpMarker;
 for(const marker of f.inside.markers.slice(0,3))assert.equal(V.kantoBillArrivalEntry(p,{from:'30_0',marker},match),true,marker.key);
 assert.equal(V.kantoBillArrivalEntry(p,{from:'30_0',marker:{...f.inside.markers[0],arrival:[50,4]}},match),false);
 assert.equal(V.kantoBillArrivalEntry(p,{from:'30_0',marker:{...f.inside.markers[0],conditional:true}},match),false);
});
