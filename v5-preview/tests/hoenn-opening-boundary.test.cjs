'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),D=require('../v5-map-crossing-reference-data.js'),C=require('../v5-challenge.js'),R=require('./regional-room-appearance-fixtures.cjs');
const release='a'.repeat(64),refs=D.hoennOpeningBoundaryRefs;
function goal(d){const id='handoff:hoenn:'+d.exitName.toLowerCase().replace(/ /g,'-');return Q.guideObjectiveDescriptor(R.read(d.area,'Hoenn'),JSON.stringify([d.routeId,'exits',id]))}
function opts(d,sections,directory,extra={}){return {client:{section:async(_,id)=>({section:sections[id]})},region:'BPEE',release,directory,targets:{goal:goal(d),hasPrior:false,...extra}}}
function synthetic(){
 const directory={unit:1,names:{},groups:{}},sections={};
 for(const d of Object.values(refs))for(const [id,name,group,bounds,side] of [[d.section,d.sourceName,d.area,d.sourceBounds,d.goal],[d.target,d.targetName,d.exitName,d.targetBounds,d.reverse]]){
  directory.names[id]=name;directory.groups[group]=[id];
  const s=sections[id]||={bounds,complete_terrain:true,cells:[{x:0,z:0,w:bounds[2],h:bounds[3]}],walkGrid:Buffer.alloc(bounds[2]*bounds[3],3).toString('base64'),markers:[]};
  if(!s.markers.some(m=>m.key===side.key))s.markers.push({type:'warp',status:'boundary-candidate',...structuredClone(side)});
 }
 return {sections,directory};
}
test('early Hoenn land handoffs use exact map-only boundary references, never linked native portals',async()=>{
 const {sections,directory}=synthetic();assert.equal(Object.keys(refs).length,16);
 for(const [key,d] of Object.entries(refs)){
  const g=goal(d);assert.equal(g.kind,'boundary-reference',key);assert.equal(g.referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(g,d.section,sections[d.section].markers),null);
  assert.equal(V.warpHitBox(sections[d.section].markers.find(m=>m.key===d.goal.key),sections[d.section],directory.names,1),null);
  const p=await V.planHoennOpeningBoundary(opts(d,sections,directory));assert.ok(p?.compatible,key);assert.equal(p.walk,null);assert.equal(p.arrival,null);
  const wrong=structuredClone(sections);wrong[d.target].markers.find(m=>m.key===d.reverse.key).candidateRuns[0].length+=1;assert.equal(await V.planHoennOpeningBoundary(opts(d,wrong,directory)),null);
 }
 const d=refs['hoenn:route-102|handoff:hoenn:petalburg-city'];const p=await V.planHoennOpeningBoundary(opts(d,sections,directory,{navigationArrival:'Oldale Town'}));assert.ok(p.walk?.length>1);assert.ok(p.arrival);assert.equal(p.walk[0][0],49.5);
 const prior={section:'0_17',kind:'npcs',id:'unrelated'};const noOrigin=await V.planHoennOpeningBoundary(opts(d,sections,directory,{navigationArrival:'Oldale Town',hasPrior:true,prior}));assert.equal(noOrigin.walk,null);
 const spoof=await V.planHoennOpeningBoundary(opts(d,sections,directory,{navigationArrival:'Littleroot Town'}));assert.equal(spoof.walk,null);assert.equal(spoof.arrival,null);
 const blocked=structuredClone(sections);blocked[d.target].walkGrid=Buffer.alloc(d.targetBounds[2]*d.targetBounds[3],0).toString('base64');const noLane=await V.planHoennOpeningBoundary(opts(d,blocked,directory));assert.equal(noLane.compatible,false);assert.equal(noLane.walk,null);
 assert.equal(await V.planHoennOpeningBoundary(opts(d,sections,directory,{lookupOnly:true})),null);
});
test('approved Hoenn source first roads retain mismatched border candidates without fabricated walking, and Route 102 has a 65-point local approach',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const p=require(process.env.HOENN_OPENING_METADATA).regions.BPEE,sections=p.sections,directory={unit:1,names:p.names,groups:p.groups};
 for(const [key,d] of Object.entries(refs)){const plan=await V.planHoennOpeningBoundary(opts(d,sections,directory));assert.ok(plan,key);assert.equal(plan.compatible,!['0_9>0_16','0_16>0_9','0_16>0_10','0_10>0_16'].includes(d.section+'>'+d.target),key);assert.equal(plan.walk,null)}
 const d=refs['hoenn:route-102|handoff:hoenn:petalburg-city'],plan=await V.planHoennOpeningBoundary(opts(d,sections,directory,{navigationArrival:'Oldale Town'}));assert.deepEqual(plan.arrival,[49,11]);assert.deepEqual(plan.exit,[0,6]);assert.equal(plan.walk.length,65);
 const o=refs['hoenn:oldale-town|handoff:hoenn:route-103'],opening=await V.planHoennOpeningBoundary(opts(o,sections,directory,{navigationArrival:'Route 101'}));assert.deepEqual(opening.arrival,[9,19]);assert.equal(opening.walk,null);
 const routes=['littleroot-town','route-101','oldale-town','route-103','route-102','petalburg-city','route-104','rustboro-city','route-116'].map(n=>require('../routes/hoenn-'+n+'.json'));
 for(const d of Object.values(refs)){const r=routes.find(r=>r.id===d.routeId),dest=routes.find(r=>r.name===d.exitName),key=C.guideMapStepKey(r,{handoff:dest});assert.ok(key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},r,dest,key,1)?.navigationOnly,true);}
});

test('approved Hoenn selected arrives at Birch’s bag and first rival, then original laboratory and first Norman dialogue; no dynamic actor or Gym puzzle walk',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const bag=q('Route 101','npcs','interaction:hoenn:route-101:birch-starter-bag'),rival=q('Route 103','trainers','npc:hoenn:route-103:rival'),dex=q('Littleroot Town','items','birch-dex'),norman=q('Petalburg City','trainers','npc:hoenn:petalburg-city:gym-leader-norman');
 const plan=(goal,from,extra={})=>V.planHoennOpeningStoryArrival({...options,targets:{goal,hasPrior:false,navigationArrival:from,...extra}});
 const a=await plan(bag,'Littleroot Town');assert.deepEqual(a.arrival,[10,19]);assert.equal(a.walk,null);
 const b=await plan(rival,'Oldale Town');assert.deepEqual(b.arrival,[8,21]);assert.equal(b.walk,null);
 const c=await plan(dex,'Route 101');assert.deepEqual(c.rooms.map(r=>r.section),['0_9','1_4']);assert.equal(c.rooms[0].exit.key,'w2');assert.equal(c.hoennInteriorArrival.walk,null);assert.equal(c.rooms[1].storyDestinationMarker.key,'object1');
 const e=await plan(norman,'Route 102');assert.deepEqual(e.rooms.map(r=>r.section),['0_0','8_1']);assert.equal(e.hoennInteriorArrival.walk.length,22);assert.equal(e.rooms[1].walkSupported,false);assert.equal(e.rooms[1].storyDestinationMarker,undefined);assert.match(e.rooms[1].storyMessage,/do not count a Gym win/);
 assert.equal(await plan(norman,'Route 104'),null);assert.equal(await plan(norman,'Route 102',{hasPrior:true}),null);
 const out=q('Petalburg City','exits','handoff:hoenn:route-104'),j=await V.planHoennFirstGymDeparture({...options,targets:{goal:out,prior:norman,hasPrior:true}});assert.deepEqual(j.rooms.map(r=>r.section),['8_1','0_0']);assert.equal(j.rooms[0].exit.key,'w0');assert.equal(j.hoennDepartureWalk,null);
 d.sections['8_1'].markers.find(m=>m.key==='w1').arrival=[14,8];const stale=await plan(norman,'Route 102');assert.deepEqual(stale.rooms.map(r=>r.section),['0_0']);assert.equal(stale.rooms[0].exit,null);
});

test('both explicitly selected Littleroot house references lead from clock to opposing rival room, and from actual chosen house toward Route 101',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker},r=R.read('Littleroot Town','Hoenn'),q=(k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id]));
 const clock=q('npcs','interaction:hoenn:littleroot-town:opening-wall-clock'),ball=q('npcs','interaction:hoenn:littleroot-town:opening-rival-ball'),shoes=q('items','mom-shoes'),out=q('exits','handoff:hoenn:route-101');
 const plan=(goal,prior)=>V.planHoennHouseVariants({...options,targets:{goal,prior,hasPrior:true}});
 const neighbor=await plan(ball,clock);assert.deepEqual(Object.keys(neighbor),['1_1','1_3']);
 assert.deepEqual(neighbor['1_1'].rooms.map(r=>r.section),['1_1','1_0','0_9','1_2','1_3']);
 assert.deepEqual(neighbor['1_3'].rooms.map(r=>r.section),['1_3','1_2','0_9','1_0','1_1']);
 for(const n of Object.values(neighbor)){assert.equal(n.rooms[0].walkSupported,false);assert.equal(n.rooms[2].walkSupported,true);assert.equal(n.rooms.at(-1).walkSupported,false)}
 assert.equal(neighbor['1_1'].rooms.at(-1).storyDestinationMarker.key,'object15');assert.equal(neighbor['1_3'].rooms.at(-1).storyDestinationMarker.key,'object14');
 const departure=await plan(out,ball);assert.deepEqual(departure['1_1'].rooms.map(r=>r.section),['1_1','1_0','0_9']);assert.deepEqual(departure['1_3'].rooms.map(r=>r.section),['1_3','1_2','0_9']);
 const later=await plan(out,shoes);assert.deepEqual(Object.keys(later),['1_0','1_2']);assert.deepEqual(later['1_0'].rooms.map(r=>r.section),['1_0','0_9']);assert.deepEqual(later['1_2'].rooms.map(r=>r.section),['1_2','0_9']);
 const without=await V.planHoennHouseVariants({...options,targets:{goal:ball,prior:clock,hasPrior:false}});assert.equal(without,null);
 d.sections['1_2'].markers.find(m=>m.key==='w0').arrival=[13,8];const stale=await plan(ball,clock);assert.deepEqual(stale['1_1'].rooms.map(r=>r.section),['1_1','1_0','0_9']);assert.equal(stale['1_1'].rooms[2].exit,null);
});

test('source Hoenn first Petalburg Woods journey uses original south main and north exit pairs, never Cut-side or later south return',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const entry=q('Route 104','exits','handoff:hoenn:petalburg-woods'),aqua=q('Petalburg Woods','trainers','npc:hoenn:petalburg-woods:aqua'),out=q('Petalburg Woods','exits','handoff:hoenn:route-104'),rust=q('Route 104','exits','handoff:hoenn:rustboro-city'),cutter=q('Rustboro City','items','cutter-cut');
 const plan=(goal,prior,nav)=>V.planHoennWoodsStory({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 const a=await plan(entry,null,'Petalburg City');assert.deepEqual(a.rooms.map(r=>r.section),['0_19','24_11']);assert.equal(a.rooms[0].exit.key,'w4');assert.equal(a.hoennInteriorArrival.walk.length,54);
 const b=await plan(aqua,null,'Route 104');assert.deepEqual(b.arrival,[16,38]);assert.equal(b.walk,null);
 const c=await plan(out,aqua,null);assert.equal(c.rooms[0].exit.key,'w0');assert.equal(c.rooms[0].walkSupported,false);assert.equal(await plan(out,null,null),null);
 const e=await V.planHoennOpeningBoundary({...options,targets:{goal:rust,hasPrior:false,navigationArrival:'Petalburg Woods'}});assert.deepEqual(e.arrival,[10,30]);assert.equal(e.compatible,true);assert.equal(e.walk,null);
 const f=await V.planHoennOpeningStoryArrival({...options,targets:{goal:cutter,hasPrior:false,navigationArrival:'Route 104'}});assert.deepEqual(f.rooms.map(x=>x.section),['0_3','11_11']);assert.equal(f.rooms[0].exit.key,'w8');assert.equal(f.rooms[1].storyDestinationMarker.key,'object0');
 const route=require('../routes/hoenn-petalburg-woods.json'),next=require('../routes/hoenn-route-104.json'),key=JSON.stringify([route.id,'exits','handoff:'+next.id]);assert.equal(C.guideMapStepKey(route,{handoff:next,scriptedHandoff:'hoenn-woods-north'}),key);assert.equal(C.guideMapStepKey(route,{handoff:next,scriptedHandoff:'hoenn-woods-south'}),null);assert.equal(C.guideMapNavigationHint({id:'r',startedAt:0},route,next,key,1)?.navigationOnly,true);
 d.sections['24_11'].markers.find(m=>m.key==='w3').arrival=[12,38];assert.equal(await plan(entry,null,'Petalburg City'),null);
});
