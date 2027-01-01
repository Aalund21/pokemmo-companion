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
 const {sections,directory}=synthetic();assert.equal(Object.keys(refs).length,40);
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
 const routes=['littleroot-town','route-101','oldale-town','route-103','route-102','petalburg-city','route-104','rustboro-city','route-116','dewford-town','route-106','route-109','slateport-city','route-110','mauville-city','route-111','route-112','route-113','fallarbor-town','route-114','route-115','route-117','verdanturf-town'].map(n=>require('../routes/hoenn-'+n+'.json'));
 for(const d of Object.values(refs)){const r=routes.find(r=>r.id===d.routeId),dest=routes.find(r=>r.name===d.exitName),key=C.guideMapStepKey(r,{handoff:dest,advisoryHandoff:r.connections.find(c=>c.name===dest.name)?.requires===null,scriptedHandoff:d.selectedRun===0?'hoenn-route112-north':d.selectedRun===1?'hoenn-route111-south':undefined});assert.ok(key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},r,dest,key,1)?.navigationOnly,true);}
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

test('Hoenn Rusturf early rescue and return use the original west door only; no moving actor path or Rock Smash crossing',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const entry=q('Route 116','exits','handoff:hoenn:rusturf-tunnel'),actor=q('Rusturf Tunnel','trainers','npc:hoenn:rusturf-tunnel:team-aqua-grunt'),goods=q('Rusturf Tunnel','items','goods'),out=q('Rusturf Tunnel','exits','handoff:hoenn:route-116'),west=q('Route 116','exits','handoff:hoenn:rustboro-city');
 const plan=(goal,prior,nav)=>V.planHoennRusturfStory({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 const a=await plan(entry,null,'Rustboro City');assert.deepEqual(a.rooms.map(r=>r.section),['0_31','24_4']);assert.equal(a.rooms[0].exit.key,'w0');assert.deepEqual(a.hoennInteriorArrival.arrival,[0,8]);assert.equal(a.hoennInteriorArrival.walk,null);
 const b=await plan(actor,null,'Route 116');assert.deepEqual(b.arrival,[4,10]);assert.equal(b.walk,null);
 assert.equal(await plan(out,actor,null),null);assert.equal(await plan(entry,null,'Verdanturf Town'),null);assert.equal(await plan(actor,null,'Verdanturf Town'),null);
 const c=await plan(out,goods,null);assert.deepEqual(c.rooms.map(r=>r.section),['24_4','0_31']);assert.equal(c.rooms[0].exit.key,'w0');assert.equal(c.rooms[0].walkSupported,false);
 const e=await V.planHoennOpeningBoundary({...options,targets:{goal:west,hasPrior:false,navigationArrival:'Rusturf Tunnel'}});assert.deepEqual(e.arrival,[47,8]);assert.deepEqual(e.exit,[0,8]);assert.equal(e.walk,null);
 d.sections['24_4'].markers.find(m=>m.key==='w0').arrival=[65,10];assert.equal(await plan(entry,null,'Rustboro City'),null);assert.equal(await plan(out,goods,null),null);assert.equal(await plan(actor,null,'Route 116'),null);
});

test('Hoenn Roxanne departure and Devon original doorway/stair journey preserve prior step, with distinct rewards and no assumed actor tile',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance,alternate:Q.guideRoomAlternateAppearance},q=(kind,id)=>{const r=R.read('Rustboro City','Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const rox=q('trainers','npc:hoenn:rustboro-city:gym-leader-roxanne'),east=q('exits','handoff:hoenn:route-116'),employee=q('items','devon-ball'),stone=q('rooms','devon-stone-rewards');
 const a=await V.planHoennFirstGymDeparture({...options,targets:{goal:east,prior:rox,hasPrior:true}});assert.deepEqual(a.rooms.map(r=>r.section),['11_3','0_3']);assert.equal(a.rooms[0].exit.key,'w0');assert.equal(a.rooms[0].walkSupported,false);
 const plan=(goal,prior)=>V.planHoennDevonReturn({...options,targets:{goal,prior,hasPrior:true}});
 const b=await plan(stone,employee);assert.deepEqual(b.rooms.map(r=>r.section),['0_3','11_0','11_1','11_2']);assert.deepEqual(b.rooms.map(r=>r.exit?.key),['w5','w2','w1',undefined]);assert.deepEqual(b.rooms.map(r=>r.walkSupported),[false,true,true,false]);
 assert.equal(await plan(stone,stone),null);assert.equal(await plan(stone,rox),null);assert.equal(await plan({...stone,section:'11_1'},employee),null);
 d.sections['11_1'].markers.find(m=>m.key==='w1').arrival=[3,1];assert.equal(await plan(stone,employee),null);
});

test('Devon third-floor departure and Rustboro return to Briney use exact reverse stairs and distinct north/south woods passages',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance,alternate:Q.guideRoomAlternateAppearance},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const prior=q('Rustboro City','rooms','devon-stone-rewards'),out=q('Rustboro City','exits','handoff:hoenn:route-104'),briney=q('Route 104','npcs','interaction:hoenn:route-104:briney-dewford-boat');
 const devon=await V.planHoennDevonDeparture({...options,targets:{goal:out,prior,hasPrior:true}});assert.deepEqual(devon.rooms.map(r=>r.section),['11_2','11_1','11_0','0_3']);assert.deepEqual(devon.rooms.map(r=>r.exit?.key),['w0','w0','w0',undefined]);assert.deepEqual(devon.rooms.map(r=>r.walkSupported),[false,true,true,false]);assert.equal(devon.hoennDepartureEntry,'11_0');assert.equal(devon.hoennDepartureWalk,null);
 const plan=nav=>V.planHoennBrineyApproach({...options,targets:{goal:briney,hasPrior:false,navigationArrival:nav}});
 const a=await plan('Rustboro City');assert.deepEqual(a.rooms.map(r=>r.section),['0_19','24_11','0_19','17_0']);assert.deepEqual(a.rooms.map(r=>r.exit?.key),['w2','w2','w0',undefined]);assert.equal(a.hoennInteriorArrival.firstRoomOnly,true);assert.deepEqual(a.hoennInteriorArrival.arrival,[12,0]);assert.equal(a.hoennInteriorArrival.walk,null);assert.equal(a.rooms.at(-1).storyDestinationMarker.key,'object0');
 assert.equal(V.guideJourneyRoom(a,'0_19',null,true,Q.guideWarpMarker),a.rooms[0]);assert.equal(V.guideJourneyRoom(a,'0_19',{from:'24_11',marker:d.sections['24_11'].markers.find(m=>m.key==='w2')},false,Q.guideWarpMarker),a.rooms[2]);
 assert.equal(V.guideJourneyRoom(a,'0_19',{from:'24_11',marker:d.sections['24_11'].markers.find(m=>m.key==='w0')},false,Q.guideWarpMarker),null);
 assert.equal(await plan('Petalburg Woods'),null);assert.equal(await plan('Petalburg City'),null);
 d.sections['24_11'].markers.find(m=>m.key==='w3').arrival=[10,30];assert.equal(await plan('Rustboro City'),null);
 d.sections['11_1'].markers.find(m=>m.key==='w0').arrival=[13,1];assert.equal(await V.planHoennDevonDeparture({...options,targets:{goal:out,prior,hasPrior:true}}),null);
});

test('Dewford to Granite Cave and return follow every original marked staircase, while Slateport onward uses compatible reference lanes',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const brawly=q('Dewford Town','trainers','npc:hoenn:dewford-town:gym-leader-brawly'),north=q('Dewford Town','exits','handoff:hoenn:route-106'),entry=q('Route 106','exits','handoff:hoenn:granite-cave'),letter=q('Granite Cave','items','steel-wing'),out=q('Granite Cave','exits','handoff:hoenn:route-106'),south=q('Route 106','exits','handoff:hoenn:dewford-town');
 const a=await V.planHoennFirstGymDeparture({...options,targets:{goal:north,prior:brawly,hasPrior:true}});assert.deepEqual(a.rooms.map(r=>r.section),['3_3','0_11']);assert.equal(a.hoennDepartureWalk.walk.length,25);assert.equal(a.rooms[0].walkSupported,false);
 const b=await V.planHoennGraniteApproach({...options,targets:{goal:entry,hasPrior:false,navigationArrival:'Dewford Town',exitRelease:release}});assert.deepEqual(b.rooms.map(r=>r.section),['0_21','24_7']);assert.equal(b.hoennInteriorArrival.walk.length,20);
 const ret=()=>V.planHoennGraniteReturn({...options,targets:{goal:out,prior:letter,hasPrior:true,exitRelease:release}});const c=await ret();assert.deepEqual(c.rooms.map(r=>r.section),['24_10','24_7','24_8','24_9','24_8','24_7','0_21']);assert.deepEqual(c.rooms.map(r=>r.exit?.key),['w0','w1','w2','w1','w1','w0',undefined]);assert.deepEqual(c.rooms.map(r=>r.walkSupported),[false,true,true,true,true,true,false]);
 const e=await V.planHoennOpeningBoundary({...options,targets:{goal:south,hasPrior:false,navigationArrival:'Granite Cave'}});assert.deepEqual(e.arrival,[48,16]);assert.equal(e.walk.length,20);
 const f=await V.planHoennOpeningBoundary({...options,targets:{goal:q('Slateport City','exits','handoff:hoenn:route-110'),hasPrior:false,navigationArrival:'Route 109'}});assert.deepEqual(f.arrival,[17,59]);assert.equal(f.walk.length,61);
 const g=await V.planHoennOpeningBoundary({...options,targets:{goal:q('Route 110','exits','handoff:hoenn:mauville-city'),hasPrior:false,navigationArrival:'Slateport City'}});assert.deepEqual(g.arrival,[15,99]);assert.equal(g.walk,null);
 d.sections['24_9'].markers.find(m=>m.key==='w1').arrival=[27,21];assert.equal(await ret(),null);
});

test('Slateport original shipyard to Oceanic Museum routes, separate Aqua scenes and Stern departure, and Route 110 rival selected arrival',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance,alternate:Q.guideRoomAlternateAppearance},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const dock=q('Slateport City','npcs','interaction:hoenn:slateport-city:shipyard-story-assistant'),first=q('Slateport City','rooms','slateport-aqua-first'),second=q('Slateport City','rooms','slateport-aqua-second'),stern=q('Slateport City','npcs','interaction:hoenn:slateport-city:stern-museum-devon-goods'),out=q('Slateport City','exits','handoff:hoenn:route-110'),rival=q('Route 110','items','itemfinder');
 const plan=(goal,prior,nav)=>V.planHoennSlateportStory({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav}});
 const a=await plan(dock,null,'Route 109');assert.deepEqual(a.rooms.map(r=>r.section),['0_1','9_0']);assert.equal(a.hoennInteriorArrival.walk.length,29);assert.equal(a.rooms[1].storyDestinationMarker.key,'object0');
 const b=await plan(first,dock,null);assert.deepEqual(b.rooms.map(r=>r.section),['9_0','0_1','9_7','9_8']);assert.deepEqual(b.rooms.map(r=>r.exit?.key),['w0','w5','w2',undefined]);assert.ok(b.rooms[1].storyPortalCue&&b.rooms[2].storyPortalCue);assert.ok(b.rooms.every(r=>!r.walkSupported));
 assert.equal(await plan(second,first,null),null);assert.equal(await plan(stern,second,null),null);assert.equal(await plan(out,second,null),null);
 const c=await plan(out,stern,null);assert.deepEqual(c.rooms.map(r=>r.section),['9_8','9_7','0_1']);assert.deepEqual(c.rooms.map(r=>r.exit?.key),['w0','w0',undefined]);assert.equal(c.hoennDepartureEntry,'9_7');assert.equal(c.hoennDepartureWalk,null);
 const rr=()=>V.planHoennRoute110RivalArrival({...options,targets:{goal:rival,hasPrior:false,navigationArrival:'Slateport City'}});const e=await rr();assert.deepEqual(e.arrival,[15,99]);assert.equal(e.walk,null);
 d.sections['0_25'].markers.find(m=>m.key==='object28').x=33;assert.equal(await rr(),null);
 d.sections['9_7'].markers.find(m=>m.key==='w2').arrival=[7,1];assert.equal(await plan(first,dock,null),null);assert.equal(await plan(out,stern,null),null);
});

test('Mauville Rock Smash giver, Wally and Wattson use their separate selected house and gym doors; avoid inferred desert movement',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const rock=q('Mauville City','items','rock-smash'),wally=q('Mauville City','trainers','npc:hoenn:mauville-city:wally-first'),wattson=q('Mauville City','trainers','npc:hoenn:mauville-city:gym-leader-wattson'),out=q('Mauville City','exits','handoff:hoenn:route-111');
 const plan=(goal,prior,nav)=>V.planHoennMauvilleStory({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav}});
 const a=await plan(rock,null,'Route 110');assert.deepEqual(a.rooms.map(r=>r.section),['0_2','10_2']);assert.equal(a.hoennInteriorArrival.walk.length,19);assert.equal(a.rooms[0].exit.key,'w4');
 const b=await plan(wally,rock,null);assert.deepEqual(b.rooms.map(r=>r.section),['10_2','0_2']);assert.equal(b.rooms[0].exit.key,'w0');assert.equal(b.rooms[1].storyDestinationMarker.key,'object5');assert.equal(b.rooms[1].walkSupported,false);
 const c=await plan(wattson,wally,null);assert.deepEqual(c.rooms.map(r=>r.section),['0_2','10_0']);assert.equal(c.rooms[0].exit.key,'w0');assert.ok(c.rooms.every(r=>!r.walkSupported));assert.equal(await plan(wattson,rock,null),null);
 const e=await V.planHoennFirstGymDeparture({...options,targets:{goal:out,prior:wattson,hasPrior:true}});assert.deepEqual(e.rooms.map(r=>r.section),['10_0','0_2']);assert.equal(e.hoennDepartureWalk,null);
 const f=await V.planHoennOpeningBoundary({...options,targets:{goal:q('Route 111','exits','handoff:hoenn:route-113'),hasPrior:false,navigationArrival:'Mauville City'}});assert.ok(f.compatible);assert.equal(f.walk,null);
 d.sections['10_0'].markers.find(m=>m.key==='w0').arrival=[9,5];assert.equal(await plan(wattson,wally,null),null);
});

test('Fiery Path selects southern and northern junctions explicitly, keeping the separate crossing action and original north return',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const south=q('Route 111','exits','handoff:hoenn:route-112'),entry=q('Route 112','exits','handoff:hoenn:fiery-path'),cross=q('Fiery Path','exits','hoenn-fiery-cross'),out=q('Fiery Path','exits','handoff:hoenn:route-112'),north=q('Route 112','exits','handoff:hoenn:route-111'),next=q('Route 111','exits','handoff:hoenn:route-113');
 const boundary=(goal,nav)=>V.planHoennOpeningBoundary({...options,targets:{goal,hasPrior:false,navigationArrival:nav}}),path=(goal,prior,nav)=>V.planHoennFieryApproach({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 const a=await boundary(south,'Mauville City');assert.deepEqual(a.exit,[0,66]);assert.equal(a.walk,null);
 const b=await path(entry,null,'Route 111');assert.deepEqual(b.rooms.map(r=>r.section),['0_27','24_14']);assert.equal(b.rooms[0].exit.key,'w4');assert.deepEqual(b.hoennInteriorArrival.arrival,[39,46]);assert.equal(b.hoennInteriorArrival.walk.length,38);
 const c=await path(out,cross,null);assert.deepEqual(c.rooms.map(r=>r.section),['24_14','0_27']);assert.equal(c.rooms[0].exit.key,'w1');assert.equal(c.rooms[0].walkSupported,false);assert.equal(await path(out,null,null),null);
 const e=await boundary(north,'Fiery Path');assert.deepEqual(e.arrival,[22,10]);assert.deepEqual(e.exit,[39,10]);assert.equal(e.walk.length,19);
 const f=await boundary(next,'Route 112');assert.deepEqual(f.arrival,[0,28]);assert.equal(f.walk.length,61);
 for(const [from,to,phase] of [['route-111','route-112','hoenn-route111-south'],['route-112','route-111','hoenn-route112-north'],['route-112','fiery-path','hoenn-fiery-south'],['fiery-path','route-112','hoenn-fiery-north']]){
  const r=require('../routes/hoenn-'+from+'.json'),t=require('../routes/hoenn-'+to+'.json');assert.equal(C.guideMapStepKey(r,{handoff:t}),null);assert.equal(C.guideMapStepKey(r,{handoff:t,scriptedHandoff:'wrong'}),null);assert.equal(C.guideMapStepKey(r,{handoff:t,scriptedHandoff:phase}),JSON.stringify([r.id,'exits','handoff:'+t.id]));
 }
 d.sections['24_14'].markers.find(m=>m.key==='w1').arrival=[11,36];assert.equal(await path(out,cross,null),null);assert.equal(await path(entry,null,'Route 111'),null);
});
