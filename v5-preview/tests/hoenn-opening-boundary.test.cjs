'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),D=require('../v5-map-crossing-reference-data.js'),C=require('../v5-challenge.js'),R=require('./regional-room-appearance-fixtures.cjs');
const release='a'.repeat(64),refs=D.hoennOpeningBoundaryRefs;
function goal(d){const id=d.goalId||'handoff:hoenn:'+d.exitName.toLowerCase().replace(/ /g,'-');return Q.guideObjectiveDescriptor(R.read(d.area,'Hoenn'),JSON.stringify([d.routeId,'exits',id]))}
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
test('Hoenn original handoffs use exact map-only boundary references, never linked native portals',async()=>{
 const {sections,directory}=synthetic();assert.equal(Object.keys(refs).length,79);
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
 for(const [key,d] of Object.entries(refs)){const plan=await V.planHoennOpeningBoundary(opts(d,sections,directory));assert.ok(plan,key);assert.equal(plan.compatible,!d.waterReference&&!['0_9>0_16','0_16>0_9','0_16>0_10','0_10>0_16','0_36>0_37','0_37>0_36'].includes(d.section+'>'+d.target),key);assert.equal(plan.walk,null)}
 const d=refs['hoenn:route-102|handoff:hoenn:petalburg-city'],plan=await V.planHoennOpeningBoundary(opts(d,sections,directory,{navigationArrival:'Oldale Town'}));assert.deepEqual(plan.arrival,[49,11]);assert.deepEqual(plan.exit,[0,6]);assert.equal(plan.walk.length,65);
 const o=refs['hoenn:oldale-town|handoff:hoenn:route-103'],opening=await V.planHoennOpeningBoundary(opts(o,sections,directory,{navigationArrival:'Route 101'}));assert.deepEqual(opening.arrival,[9,19]);assert.equal(opening.walk,null);
 const routes=['littleroot-town','route-101','oldale-town','route-103','route-102','petalburg-city','route-104','rustboro-city','route-116','dewford-town','route-106','route-109','slateport-city','route-110','mauville-city','route-111','route-112','route-113','fallarbor-town','route-114','route-115','route-117','verdanturf-town','lavaridge-town','route-118','route-119','fortree-city','route-120','route-121','lilycove-city','route-122','route-124','mossdeep-city','route-127','route-128','route-126','route-129','route-130','route-131','pacifidlog-town','ever-grande-city'].map(n=>require('../routes/hoenn-'+n+'.json'));
 for(const d of Object.values(refs)){const r=routes.find(r=>r.id===d.routeId),dest=routes.find(r=>r.name===d.exitName),key=C.guideMapStepKey(r,{handoff:dest,advisoryHandoff:!!d.waterReference||r.connections.find(c=>c.name===dest.name)?.requires===null||d.section==='0_18'&&d.target==='0_25'||d.section==='0_36'&&d.target==='0_37'||d.section==='0_37'&&d.target==='0_36'||d.section==='0_27'&&d.target==='0_12',scriptedHandoff:d.goalId==='handoff:hoenn:route-111-south'?'hoenn-route112-south':d.section==='0_27'&&d.target==='0_12'?'hoenn-jagged-lavaridge':d.selectedRun===0?'hoenn-route112-north':d.selectedRun===1?'hoenn-route111-south':undefined});assert.ok(key);assert.equal(C.guideMapNavigationHint({id:'run',startedAt:0},r,dest,key,1)?.navigationOnly,d.section==='0_25'&&d.target==='0_18'?undefined:true);}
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

test('Meteor Falls Cozmo source doorway and southern Route 115 exit stay distinct; cable station is an actual transport objective',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const entry=q('Route 114','exits','handoff:hoenn:meteor-falls'),cozmo=q('Meteor Falls','npcs','interaction:hoenn:meteor-falls:cozmo-rescue'),out=q('Meteor Falls','exits','handoff:hoenn:route-115'),south=q('Route 115','exits','handoff:hoenn:rustboro-city'),cable=q('Route 112','npcs','interaction:hoenn:route-112:cable-car-attendant');
 const plan=(goal,prior,nav)=>V.planHoennMeteorStory({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 const a=await plan(entry,null,'Fallarbor Town');assert.deepEqual(a.rooms.map(r=>r.section),['0_29','24_0']);assert.equal(a.rooms[0].exit.key,'w0');assert.deepEqual(a.hoennInteriorArrival.arrival,[39,7]);assert.equal(a.hoennInteriorArrival.walk,null);
 const b=await plan(cozmo,null,'Route 114');assert.deepEqual(b.arrival,[27,18]);assert.equal(b.walk,null);
 const c=await plan(out,cozmo,null);assert.deepEqual(c.rooms.map(r=>r.section),['24_0','0_30']);assert.equal(c.rooms[0].exit.key,'w1');assert.equal(c.rooms[0].walkSupported,false);assert.equal(await plan(out,null,null),null);
 const e=await V.planHoennOpeningBoundary({...options,targets:{goal:south,hasPrior:false,navigationArrival:'Meteor Falls'}});assert.deepEqual(e.arrival,[27,37]);assert.equal(e.walk,null);
 const f=await V.planHoennCableApproach({...options,targets:{goal:cable,hasPrior:false,navigationArrival:'Route 111'}});assert.deepEqual(f.rooms.map(r=>r.section),['0_27','19_0']);assert.equal(f.rooms[0].exit.key,'w0');assert.deepEqual(f.hoennInteriorArrival.arrival,[39,46]);assert.equal(f.hoennInteriorArrival.walk,null);assert.equal(f.rooms[1].storyDestinationMarker.key,'object0');
 d.sections['24_0'].markers.find(m=>m.key==='w1').arrival=[8,63];assert.equal(await plan(out,cozmo,null),null);
});

test('Later Rusturf Strength uses distinct east and west entrances; selected cable transfer starts at the upper station and descends Jagged Pass separately',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance,alternate:Q.guideRoomAlternateAppearance},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const gift=q('Rusturf Tunnel','items','strength'),east=q('Rusturf Tunnel','exits','handoff:hoenn:verdanturf-town'),west=q('Rusturf Tunnel','exits','handoff:hoenn:route-116'),town=q('Verdanturf Town','exits','handoff:hoenn:route-117'),first=q('Mt. Chimney','rooms','chimney-grunts-scene'),meteor=q('Mt. Chimney','rooms','chimney-meteorite'),descent=q('Mt. Chimney','exits','handoff:hoenn:jagged-pass'),out=q('Jagged Pass','exits','handoff:hoenn:route-112');
 const plan=(func,goal,prior,nav)=>func({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 const a=await plan(V.planHoennRusturfLate,gift,null,'Route 116');assert.deepEqual(a.arrival,[4,10]);assert.equal(a.walk,null);
 const b=await plan(V.planHoennRusturfLate,east,gift,null);assert.deepEqual(b.rooms.map(r=>r.section),['24_4','0_14']);assert.equal(b.rooms[0].exit.key,'w1');assert.equal(b.rooms[0].walkSupported,false);
 const c=await plan(V.planHoennRusturfLate,west,null,'Verdanturf Town');assert.deepEqual(c.hoennInteriorArrival.arrival,[29,16]);assert.equal(c.rooms[0].exit.key,'w0');assert.equal(c.hoennInteriorArrival.walk,null);assert.equal(await plan(V.planHoennRusturfLate,east,null,null),null);
 const e=await plan(V.planHoennOpeningBoundary,town,null,'Rusturf Tunnel');assert.deepEqual(e.arrival,[8,1]);assert.equal(e.walk.length,18);
 const f=await plan(V.planHoennChimneyArrival,first,null,'Route 112');assert.deepEqual(f.rooms.map(r=>r.section),['19_1','24_12']);assert.equal(f.rooms[0].exit.key,'w0');assert.ok(f.rooms.every(r=>!r.walkSupported));assert.equal(await plan(V.planHoennChimneyArrival,first,null,'Jagged Pass'),null);
 const g=await plan(V.planHoennJaggedDescent,descent,meteor,null);assert.deepEqual(g.rooms.map(r=>r.section),['24_12','24_13']);assert.equal(g.rooms[0].exit.key,'w2');
 const h=await plan(V.planHoennJaggedDescent,out,null,'Mt. Chimney');assert.deepEqual(h.hoennInteriorArrival.arrival,[13,5]);assert.equal(h.rooms[0].exit.key,'w0');assert.equal(h.hoennInteriorArrival.walk,null);
 const station=q('Route 112','exits','handoff:hoenn:mt-chimney');assert.equal(station.section,'19_0');assert.equal(station.hoennCableTransfer,true);assert.equal(station.goal,undefined);assert.equal(Q.guideObjectiveMarker(station,'19_0',d.sections['19_0'].markers),null);
 const road=require('../routes/hoenn-route-112.json'),summit=require('../routes/hoenn-mt-chimney.json'),k=JSON.stringify([road.id,'exits','handoff:'+summit.id]);assert.equal(C.guideMapStepKey(road,{handoff:summit,advisoryHandoff:true}),null);assert.equal(C.guideMapStepKey(road,{handoff:summit,advisoryHandoff:true,scriptedHandoff:'hoenn-cable-summit'}),k);assert.equal(C.guideMapNavigationHint({id:'r',startedAt:0},road,summit,k,1)?.navigationOnly,true);
 d.sections['24_13'].markers.find(m=>m.key==='w3').arrival=[20,41];assert.equal(await plan(V.planHoennJaggedDescent,descent,meteor,null),null);
});

test('Downhill Lavaridge approach retains the selected Jagged exit, Flannery door and Go-Goggles return, then a distinct southern Route 111 reference',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance,alternate:Q.guideRoomAlternateAppearance},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const lava=q('Route 112','exits','handoff:hoenn:lavaridge-town'),flannery=q('Lavaridge Town','trainers','npc:hoenn:lavaridge-town:gym-leader-flannery'),gift=q('Lavaridge Town','rooms','lavaridge-go-goggles'),south=q('Route 112','exits','handoff:hoenn:route-111-south'),mau=q('Route 111','exits','handoff:hoenn:mauville-city');
 const plan=(func,goal,prior,nav,extra={})=>func({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,...extra}});
 const a=await plan(V.planHoennOpeningBoundary,lava,null,'Jagged Pass');assert.deepEqual(a.arrival,[6,46]);assert.equal(a.walk.length,11);
 const b=await plan(V.planHoennLavaridgeStory,flannery,null,'Route 112');assert.deepEqual(b.rooms.map(r=>r.section),['0_12','4_1']);assert.equal(b.rooms[0].exit.key,'w1');assert.equal(b.hoennInteriorArrival.walk.length,21);assert.equal(b.rooms[1].walkSupported,false);
 const c=await plan(V.planHoennLavaridgeStory,gift,flannery,null);assert.deepEqual(c.rooms.map(r=>r.section),['4_1','0_12']);assert.equal(c.rooms[0].exit.key,'w0');assert.ok(c.rooms.every(r=>!r.walkSupported));assert.equal(await plan(V.planHoennLavaridgeStory,gift,null,null),null);
 const e=await plan(V.planHoennOpeningBoundary,south,null,'Lavaridge Town');assert.deepEqual(e.arrival,[0,47]);assert.deepEqual(e.exit,[39,46]);assert.equal(e.walk,null);
 const f=await plan(V.planHoennOpeningBoundary,mau,null,'Route 112',{hoennSouthJunctionArrival:true});assert.deepEqual(f.arrival,[0,66]);assert.equal(f.walk,null);
 const wrong=await plan(V.planHoennOpeningBoundary,mau,null,'Route 112');assert.deepEqual(wrong.arrival,[0,28]);
 const road=require('../routes/hoenn-route-112.json'),lv=require('../routes/hoenn-lavaridge-town.json'),r111=require('../routes/hoenn-route-111.json'),lavaKey=JSON.stringify([road.id,'exits','handoff:'+lv.id]),southKey=JSON.stringify([road.id,'exits','handoff:hoenn:route-111-south']);
 assert.equal(C.guideMapStepKey(road,{handoff:lv,advisoryHandoff:true}),null);assert.equal(C.guideMapStepKey(road,{handoff:lv,advisoryHandoff:true,scriptedHandoff:'hoenn-jagged-lavaridge'}),lavaKey);assert.equal(C.guideMapNavigationHint({id:'r',startedAt:0},road,lv,lavaKey,1)?.navigationOnly,true);
 assert.equal(C.guideMapStepKey(road,{handoff:r111,scriptedHandoff:'hoenn-route112-south'}),southKey);assert.equal(C.guideMapNavigationHint({id:'r',startedAt:0},road,r111,southKey,1)?.navigationOnly,true);
 d.sections['4_1'].markers.find(m=>m.key==='w0').arrival=[6,15];assert.equal(await plan(V.planHoennLavaridgeStory,flannery,null,'Route 112'),null);
});

test('Post-Flannery Route 104 returns through both correct Woods doors before east Petalburg border; Norman and Surf use exact distinct doors',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const woods=q('Route 104','exits','handoff:hoenn:petalburg-city'),norman=q('Petalburg City','trainers','npc:hoenn:petalburg-city:gym-leader-norman'),facade=q('Petalburg City','items','norman-facade'),surf=q('Petalburg City','items','wally-surf'),east=q('Petalburg City','exits','handoff:hoenn:route-102');
 const plan=(func,goal,prior,nav)=>func({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav}});
 const a=await plan(V.planHoennWoodsSouthReturn,woods,null,'Rustboro City');assert.deepEqual(a.rooms.map(r=>r.section),['0_19','24_11','0_19']);assert.deepEqual(a.rooms.map(r=>r.exit?.key),['w2','w2',undefined]);assert.deepEqual(a.hoennSouthBoundary.arrival,[10,38]);assert.deepEqual(a.hoennSouthBoundary.exit,[39,63]);assert.equal(a.hoennSouthBoundary.walk.length,54);assert.equal(a.hoennInteriorArrival.firstRoomOnly,true);assert.equal(await plan(V.planHoennWoodsSouthReturn,woods,null,'Petalburg Woods'),null);
 const b=await plan(V.planHoennNormanStory,norman,null,'Route 104');assert.deepEqual(b.rooms.map(r=>r.section),['0_0','8_1']);assert.equal(b.rooms[0].exit.key,'w2');assert.deepEqual(b.hoennInteriorArrival.arrival,[0,13]);assert.equal(b.hoennInteriorArrival.walk,null);assert.equal(await plan(V.planHoennNormanStory,norman,null,'Route 102'),null);
 const c=await plan(V.planHoennNormanStory,surf,facade,null);assert.deepEqual(c.rooms.map(r=>r.section),['8_1','0_0','8_0']);assert.deepEqual(c.rooms.map(r=>r.exit?.key),['w0','w1',undefined]);assert.equal(c.rooms[2].storyDestinationMarker.key,'object0');assert.equal(await plan(V.planHoennNormanStory,surf,norman,null),null);
 const e=await plan(V.planHoennSurfDeparture,east,surf,null);assert.deepEqual(e.rooms.map(r=>r.section),['8_0','0_0']);assert.equal(e.rooms[0].exit.key,'w0');assert.equal(e.hoennDepartureWalk,null);
 d.sections['8_0'].markers.find(m=>m.key==='w0').arrival=[8,5];assert.equal(await plan(V.planHoennNormanStory,surf,facade,null),null);
});

test('Hoenn Surf corridors retain source border references without treating unclassified water as walkable, and Weather Institute uses its exact Route 119 alias',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,triggerMatcher:Q.guideRoomTrigger},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const surf103=q('Route 103','exits','handoff:hoenn:route-110'),surf118=q('Route 118','exits','handoff:hoenn:route-119'),entry=q('Route 119','exits','handoff:hoenn:weather-institute'),shelly=q('Weather Institute','trainers','npc:hoenn:weather-institute:aqua-admin-shelly'),out=q('Weather Institute','exits','handoff:hoenn:route-119'),rival=q('Route 119','rooms','route119-rival-scene');
 const plan=(func,goal,prior,nav)=>func({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 const a=await plan(V.planHoennOpeningBoundary,surf103,null,'Oldale Town'),b=await plan(V.planHoennOpeningBoundary,surf118,null,'Mauville City');assert.equal(a.surfaceUnverified,true);assert.equal(b.surfaceUnverified,true);assert.equal(a.walk,null);assert.equal(b.walk,null);
 for(const goal of [entry,out]){const verified=await V.verifyGuideExitTargets({...options,matcher:Q.guideWarpMarker,objectiveMatcher:Q.guideObjectiveMarker,targets:{goal}});assert.equal(verified.exitRelease,release);}
 const c=await plan(V.planHoennWeatherStory,entry,null,'Route 118');assert.deepEqual(c.rooms.map(r=>r.section),['0_34','32_0']);assert.equal(c.rooms[0].exit.key,'w0');assert.equal(c.hoennInteriorArrival.walk,null);
 const e=await plan(V.planHoennWeatherStory,shelly,null,'Route 119');assert.deepEqual(e.rooms.map(r=>r.section),['32_0','32_1']);assert.equal(e.rooms[0].exit.key,'w2');assert.deepEqual(e.hoennInteriorArrival.arrival,[9,12]);assert.equal(e.rooms[1].storyDestinationMarker.key,'object2');
 const f=await plan(V.planHoennWeatherStory,out,shelly,null);assert.deepEqual(f.rooms.map(r=>r.section),['32_1','32_0','0_34']);assert.deepEqual(f.rooms.map(r=>r.exit?.key),['w0','w0',undefined]);assert.equal(f.rooms[1].walkSupported,true);
 const g=await plan(V.planHoennWeatherStory,rival,null,'Weather Institute');assert.deepEqual(g.arrival,[6,32]);assert.equal(g.walk,null);assert.equal(g.triggerApproach,true);
 d.sections['32_1'].markers.find(m=>m.key==='w0').arrival=[18,1];assert.equal(await plan(V.planHoennWeatherStory,out,shelly,null),null);assert.equal(await plan(V.planHoennWeatherStory,rival,null,'Weather Institute'),null);
});

test('Fortree obstruction and gym stay sequential, Lilycove Center keeps original doorway and local reference, Surf remains unverified',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const scope=q('Route 120','items','scope'),blocker=q('Fortree City','npcs','interaction:hoenn:fortree-city:kecleon-gym-blocker'),winona=q('Fortree City','trainers','npc:hoenn:fortree-city:gym-leader-winona'),east=q('Fortree City','exits','handoff:hoenn:route-120'),center=q('Lilycove City','npcs','map-service:bpee:13_6:object0'),west=q('Lilycove City','exits','handoff:hoenn:route-121');
 const plan=(func,goal,prior,nav)=>func({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 const a=await plan(V.planHoennFortreeStory,scope,null,'Fortree City');assert.deepEqual(a.arrival,[0,7]);assert.equal(a.walk,null);
 const b=await plan(V.planHoennFortreeStory,blocker,null,'Route 120');assert.deepEqual(b.arrival,[39,7]);assert.equal(b.walk,null);
 const c=await plan(V.planHoennFortreeStory,winona,blocker,null);assert.deepEqual(c.rooms.map(r=>r.section),['0_4','12_1']);assert.equal(c.rooms[0].exit.key,'w2');assert.equal(c.rooms[1].walkSupported,false);assert.equal(await plan(V.planHoennFortreeStory,winona,null,null),null);
 const e=await plan(V.planHoennFirstGymDeparture,east,winona,null);assert.deepEqual(e.rooms.map(r=>r.section),['12_1','0_4']);assert.equal(e.rooms[0].exit.key,'w0');
 const f=await plan(V.planHoennLilycoveCenter,center,null,'Route 121');assert.deepEqual(f.rooms.map(r=>r.section),['0_5','13_6']);assert.deepEqual(f.hoennInteriorArrival.arrival,[0,15]);assert.equal(f.hoennInteriorArrival.walk.length,27);assert.match(f.rooms[1].storyMessage,/No Fly access/);
 const g=await plan(V.planHoennLilycoveCenter,west,center,null);assert.deepEqual(g.rooms.map(r=>r.section),['13_6','0_5']);assert.equal(g.hoennDepartureWalk.walk.length,27);
 d.sections['0_4'].markers.find(m=>m.key==='object6').x+=1;assert.equal(await plan(V.planHoennFortreeStory,winona,blocker,null),null);
 d.sections['13_6'].markers.find(m=>m.key==='w0').arrival=[8,14];assert.equal(await plan(V.planHoennLilycoveCenter,center,null,'Route 121'),null);
});

test('Mt. Pyre story enters through the south door, west exterior and summit, then reverses from the elder; no Surf or gate clearance inferred',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,groupMatcher:Q.guideRegionalSceneGroupMarkers},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const entry=q('Route 122','exits','handoff:hoenn:mt-pyre'),summit=q('Mt. Pyre','npcs','interaction:hoenn:mt-pyre:aqua-summit-approach'),elder=q('Mt. Pyre','npcs','interaction:hoenn:mt-pyre:summit-elder'),out=q('Mt. Pyre','exits','handoff:hoenn:route-122');
 const plan=(goal,prior,nav)=>V.planHoennPyreStory({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 for(const goal of [entry,out]){const verified=await V.verifyGuideExitTargets({...options,matcher:Q.guideWarpMarker,objectiveMatcher:Q.guideObjectiveMarker,targets:{goal}});assert.equal(verified.exitRelease,release);}
 const a=await plan(entry,null,'Route 121');assert.deepEqual(a.rooms.map(r=>r.section),['0_37','24_15']);assert.deepEqual(a.hoennInteriorArrival.arrival,[33,0]);assert.equal(a.hoennInteriorArrival.walk,null);
 const b=await plan(summit,null,'Route 122');assert.deepEqual(b.rooms.map(r=>r.section),['24_15','24_21','24_22']);assert.deepEqual(b.rooms.map(r=>r.exit?.key),['w1','w1',undefined]);assert.equal(b.hoennInteriorArrival.walk.length,27);assert.equal(b.rooms[1].walkSupported,false);assert.equal(await plan(summit,null,'Route 121'),null);
 const c=await plan(out,elder,null);assert.deepEqual(c.rooms.map(r=>r.section),['24_22','24_21','24_15','0_37']);assert.deepEqual(c.rooms.map(r=>r.exit?.key),['w1','w0','w0',undefined]);assert.equal(c.rooms[2].walkSupported,true);assert.equal(await plan(out,summit,null),null);
 const road=require('../routes/hoenn-route-122.json'),pyre=require('../routes/hoenn-mt-pyre.json');for(const [r,d] of [[road,pyre],[pyre,road]]){const key=C.guideMapStepKey(r,{handoff:d,advisoryHandoff:true});assert.equal(key,JSON.stringify([r.id,'exits','handoff:'+d.id]));assert.equal(C.guideMapNavigationHint({id:'r',startedAt:0},r,d,key,1)?.navigationOnly,true)}
 d.sections['24_22'].markers.find(m=>m.key==='w2').arrival=[20,10];assert.equal(await plan(out,elder,null),null);
});

test('Magma Hideout uses the original Jagged Pass doorway and previously traversed interior return; no gate clearance or shortcut inferred',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const entry=q('Jagged Pass','exits','handoff:hoenn:magma-hideout'),first=q('Magma Hideout','exits','magma-hideout-first-door'),maxie=q('Magma Hideout','trainers','npc:hoenn:magma-hideout:maxie-18'),out=q('Magma Hideout','exits','handoff:hoenn:jagged-pass');
 const plan=(goal,prior,nav)=>V.planHoennMagmaStory({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 for(const goal of [entry,first,out]){const verified=await V.verifyGuideExitTargets({...options,matcher:Q.guideWarpMarker,objectiveMatcher:Q.guideObjectiveMarker,targets:{goal}});assert.equal(verified.exitRelease,release);}
 const a=await plan(entry,null,'Mt. Chimney');assert.deepEqual(a.rooms.map(r=>r.section),['24_13','24_86']);assert.deepEqual(a.hoennInteriorArrival.arrival,[13,5]);assert.equal(a.hoennInteriorArrival.walk,null);
 const b=await plan(first,null,'Jagged Pass');assert.deepEqual(b.rooms.map(r=>r.section),['24_86','24_87']);assert.deepEqual(b.hoennInteriorArrival.arrival,[10,34]);assert.equal(b.hoennInteriorArrival.walk,null);
 const c=await plan(out,maxie,null);assert.deepEqual(c.rooms.map(r=>r.section),['24_91','24_89','24_87','24_86','24_13']);assert.deepEqual(c.rooms.map(r=>r.exit?.key),['w0','w2','w1','w0',undefined]);assert.equal(await plan(out,null,null),null);
 d.sections['24_13'].markers.find(m=>m.key==='w4').arrival=[11,34];assert.equal(await plan(out,maxie,null),null);
});

test('Second cable visit from Lavaridge uses the original lower and upper station doors without reusing the old Magma scene or creating a walking ride',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const lower=q('Route 112','exits','handoff:hoenn:mt-chimney'),upper=q('Mt. Chimney','exits','handoff:hoenn:jagged-pass');
 const plan=(goal,nav,extra={})=>V.planHoennCableReturn({...options,targets:{goal,hasPrior:false,navigationArrival:nav,exitRelease:release,...extra}});
 const a=await plan(lower,'Lavaridge Town');assert.deepEqual(a.rooms.map(r=>r.section),['0_27','19_0']);assert.deepEqual(a.hoennInteriorArrival.arrival,[0,47]);assert.equal(a.hoennInteriorArrival.walk,null);assert.equal(a.rooms[1].exit,null);
 const b=await plan(upper,'Route 112');assert.deepEqual(b.rooms.map(r=>r.section),['19_1','24_12','24_13']);assert.deepEqual(b.rooms.map(r=>r.exit?.key),['w0','w2',undefined]);assert.equal(b.rooms[1].walkSupported,false);assert.equal(b.hoennInteriorArrival,undefined);
 assert.equal(await plan(lower,'Route 111'),null);assert.equal(await plan(upper,'Route 112',{hasPrior:true}),null);assert.equal(await plan(upper,'Route 112',{exitRelease:'b'.repeat(64)}),null);
 d.sections['19_1'].markers.find(m=>m.key==='w1').arrival=[19,36];assert.equal(await plan(upper,'Route 112'),null);
});

test('Aqua Hideout departure from Matt reverses every original story panel, retaining repeated floors and rejecting wrong portal identity',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const first=q('Aqua Hideout','exits','aqua-hideout-down-1f'),matt=q('Aqua Hideout','trainers','npc:hoenn:aqua-hideout:aqua-admin-matt-9'),out=q('Aqua Hideout','exits','handoff:hoenn:lilycove-city');
 const plan=(goal,prior,nav)=>V.planHoennAquaReturn({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 const a=await plan(first,null,'Lilycove City');assert.deepEqual(a.rooms.map(r=>r.section),['24_23','24_24']);assert.deepEqual(a.hoennInteriorArrival.arrival,[13,27]);assert.equal(a.hoennInteriorArrival.walk,null);
 const b=await plan(out,matt,null);assert.deepEqual(b.rooms.map(r=>r.section),['24_25','24_25','24_24','24_25','24_25','24_24','24_24','24_24','24_23','0_5']);assert.deepEqual(b.rooms.map(r=>r.exit?.key),['w8','w1','w3','w5','w0','w6','w8','w0','w0',undefined]);
 assert.equal(b.rooms.filter(r=>r.walkSupported).length,7);
 for(let i=1;i<b.rooms.length;i++){const room=b.rooms[i],prior=b.rooms[i-1],m=d.sections[prior.section].markers.find(m=>m.key===prior.exit.key);assert.equal(V.guideJourneyRoom(b,room.section,{from:prior.section,marker:m},false,Q.guideWarpMarker),room)}
 assert.equal(await plan(out,null,null),null);d.sections['24_25'].markers.find(m=>m.key==='w8').arrival=[9,8];assert.equal(await plan(out,matt,null),null);
});

test('Ocean routes retain exact original border and selected entrance cues without inventing Surf or Waterfall paths',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const lily=q('Lilycove City','exits','handoff:hoenn:route-124'),moss=q('Route 124','exits','handoff:hoenn:mossdeep-city'),waterfall=q('Route 128','exits','handoff:hoenn:ever-grande-city');
 const plan=(goal,nav)=>V.planHoennOpeningBoundary({...options,targets:{goal,hasPrior:false,navigationArrival:nav}});
 const a=await plan(lily,'Aqua Hideout');assert.deepEqual(a.arrival,[70,5]);assert.deepEqual(a.exit,[79,30]);assert.equal(a.surfaceUnverified,true);assert.equal(a.walk,null);
 const b=await plan(moss,'Lilycove City');assert.deepEqual(b.arrival,[0,40]);assert.deepEqual(b.exit,[79,52]);assert.equal(b.surfaceUnverified,true);assert.equal(b.walk,null);
 const c=await plan(waterfall,'Route 127');assert.deepEqual(c.arrival,[32,0]);assert.deepEqual(c.exit,[119,19]);assert.equal(c.waterfallUnverified,true);assert.equal(c.walk,null);
 d.sections['24_23'].markers.find(m=>m.key==='w0').arrival=[71,5];assert.equal(await plan(lily,'Aqua Hideout'),null);
});

test('Mossdeep paired Gym, Space Center and Steven’s Dive house retain original doors and separate scene confirmations',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance,alternate:Q.guideRoomAlternateAppearance},q=(kind,id)=>{const r=R.read('Mossdeep City','Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const gym=q('trainers','npc:hoenn:mossdeep-city:gym-leader-tate-and-liza'),spaceEntry=q('exits','handoff:hoenn:mossdeep-space-center'),battle=q('npcs','interaction:hoenn:mossdeep-city:steven-space-center'),out=q('exits','hoenn-space-center-return'),dive=q('items','dive');
 const plan=(goal,prior,nav)=>V.planHoennMossdeepStory({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 const a=await plan(gym,null,'Route 124');assert.deepEqual(a.rooms.map(r=>r.section),['0_6','14_0']);assert.deepEqual(a.hoennInteriorArrival.arrival,[0,12]);assert.equal(a.hoennInteriorArrival.walk,null);
 const b=await plan(spaceEntry,gym,null);assert.deepEqual(b.rooms.map(r=>r.section),['14_0','0_6','14_9']);assert.deepEqual(b.rooms.map(r=>r.exit?.key),['w0','w8',undefined]);assert.equal(await plan(spaceEntry,null,null),null);
 const c=await plan(battle,null,'Mossdeep Space Center (selected entrance)');assert.deepEqual(c.rooms.map(r=>r.section),['14_9','14_10']);assert.deepEqual(c.hoennInteriorArrival.arrival,[7,9]);assert.equal(c.hoennInteriorArrival.walk,null);assert.equal(await plan(battle,null,'Mossdeep City'),null);
 const e=await plan(out,battle,null);assert.deepEqual(e.rooms.map(r=>r.section),['14_10','14_9','0_6']);assert.deepEqual(e.rooms.map(r=>r.exit?.key),['w0','w0',undefined]);
 const f=await plan(dive,null,'Mossdeep Space Center');assert.deepEqual(f.rooms.map(r=>r.section),['0_6','14_7']);assert.deepEqual(f.hoennInteriorArrival.arrival,[64,15]);
 d.sections['14_0'].markers.find(m=>m.key==='object8').x+=1;assert.equal(await plan(spaceEntry,gym,null),null);
});

test('Dive source maps do not invent surface coordinates; Seafloor and Sky Pillar original return legs retain exact doors',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const archie=q('Seafloor Cavern','trainers','npc:hoenn:seafloor-cavern:aqua-admin-archie-deepest-room'),sfout=q('Seafloor Cavern','exits','handoff:hoenn:route-128'),skyEntry=q('Route 131','exits','handoff:hoenn:sky-pillar'),first=q('Sky Pillar','exits','sky-pillar-exit-cave'),ray=q('Sky Pillar','npcs','interaction:hoenn:sky-pillar:rayquaza-scene'),skyOut=q('Sky Pillar','exits','handoff:hoenn:route-131');
 const plan=(fn,goal,prior,nav)=>fn({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 for(const [area,id,section] of [['Route 128','seafloor-cavern','0_43'],['Route 126','sootopolis-city','0_41'],['Seafloor Cavern','route-128','24_27'],['Sootopolis City','route-126','0_7']]){const g=q(area,'exits','handoff:hoenn:'+id);assert.equal(g.section,section);assert.equal(g.kind,'boundary-reference');assert.equal(g.goal,undefined);assert.ok(g.hoennDiveTransfer);}
 const a=await plan(V.planHoennSeafloorReturn,sfout,archie,null);assert.deepEqual(a.rooms.map(r=>r.section),['24_36','24_35','24_30','24_33','24_29','24_28','24_27']);assert.equal(a.rooms.at(-1).exit,null);assert.equal(await plan(V.planHoennSeafloorReturn,sfout,null,null),null);
 const b=await plan(V.planHoennSkyReturn,skyEntry,null,'Pacifidlog Town');assert.deepEqual(b.rooms.map(r=>r.section),['0_46','24_77']);assert.deepEqual(b.hoennInteriorArrival.arrival,[0,16]);assert.equal(b.hoennInteriorArrival.walk,null);
 const c=await plan(V.planHoennSkyReturn,first,null,'Route 131');assert.deepEqual(c.rooms.map(r=>r.section),['24_77','24_78']);assert.equal(c.hoennInteriorArrival.walk.length,19);
 const e=await plan(V.planHoennSkyReturn,skyOut,ray,null);assert.equal(e.rooms.length,9);assert.deepEqual(e.rooms.map(r=>r.exit?.key),['w0','w0','w1','w0','w0','w0','w0','w0',undefined]);assert.ok(e.rooms.filter(r=>['24_80','24_81','24_82'].includes(r.section)).every(r=>r.walkSupported===false));
 d.sections['24_82'].markers.find(m=>m.key==='w1').arrival=[8,1];assert.equal(await plan(V.planHoennSkyReturn,skyOut,ray,null),null);
});

test('Pacifidlog Center preserves the original east landing and exact nurse doorway without inferring Surf or Fly access',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker},r=R.read('Pacifidlog Town','Hoenn'),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'npcs','map-service:bpee:7_0:object0']));
 const plan=nav=>V.planHoennPacifidlogCenter({...options,targets:{goal,hasPrior:false,navigationArrival:nav}});
 const a=await plan('Route 131');assert.deepEqual(a.rooms.map(r=>r.section),['0_15','7_0']);assert.deepEqual(a.hoennInteriorArrival.arrival,[19,16]);assert.equal(a.hoennInteriorArrival.walk,null);assert.match(a.rooms[1].storyMessage,/No Fly access is inferred/);assert.equal(await plan('Sootopolis City'),null);
 d.sections['7_0'].markers.find(m=>m.key==='w1').arrival=[9,15];assert.equal(await plan('Route 131'),null);
});

test('Sootopolis Steven, Wallace B1F dialogue, reverse Cave of Origin door chain and Juan Gym retain distinct manual story outcomes',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const steven=q('Sootopolis City','npcs','interaction:hoenn:sootopolis-city:steven-origin'),entry=q('Sootopolis City','exits','handoff:hoenn:cave-of-origin'),wallace=q('Cave of Origin','npcs','interaction:hoenn:cave-of-origin:wallace-sky-pillar'),out=q('Cave of Origin','exits','handoff:hoenn:sootopolis-city'),waterfall=q('Sootopolis City','rooms','wallace-waterfall'),juan=q('Sootopolis City','trainers','npc:hoenn:sootopolis-city:gym-leader-juan');
 const plan=(goal,prior,nav)=>V.planHoennSootopolisStory({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release}});
 const a=await plan(entry,steven,null);assert.deepEqual(a.rooms.map(r=>r.section),['0_7','24_37']);assert.equal(a.rooms[0].walkSupported,false);assert.equal(await plan(entry,null,null),null);
 const b=await plan(wallace,null,'Sootopolis City');assert.deepEqual(b.rooms.map(r=>r.section),['24_37','24_38','24_42']);assert.deepEqual(b.hoennInteriorArrival.arrival,[9,20]);assert.equal(b.hoennInteriorArrival.walk.length,14);assert.equal(b.rooms[1].walkSupported,true);assert.equal(b.rooms[2].walkSupported,false);
 const c=await plan(out,wallace,null);assert.deepEqual(c.rooms.map(r=>r.section),['24_42','24_38','24_37','0_7']);assert.equal(c.rooms.filter(r=>r.walkSupported).length,2);assert.equal(await plan(out,null,null),null);
 const e=await plan(juan,waterfall,null);assert.deepEqual(e.rooms.map(r=>r.section),['0_7','15_0']);assert.equal(e.rooms[1].walkSupported,false);assert.equal(await plan(juan,steven,null),null);
 d.sections['24_42'].markers.find(m=>m.key==='w0').arrival=[15,5];assert.equal(await plan(wallace,null,'Sootopolis City'),null);
});

test('Ever Grande separates the south cave entrance, Wally, confirmed north exit, League lobby and fresh consecutive attempt',{skip:!process.env.HOENN_OPENING_METADATA},async()=>{
 const L=require('../beta-map-content-links.cjs'),d=structuredClone(require(process.env.HOENN_OPENING_METADATA).regions.BPEE),directory={unit:1,names:d.names,groups:d.groups};
 for(const [id,s] of Object.entries(d.sections))s.markers=s.markers.map(m=>L.regionalMarkerAnnotation('BPEE',id,m));
 const options={region:'BPEE',release,directory,client:{section:async(_,id)=>({section:d.sections[id]})},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},q=(area,kind,id)=>{const r=R.read(area,'Hoenn');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const entry=q('Ever Grande City','exits','handoff:hoenn:victory-road'),wally=q('Victory Road','trainers','npc:hoenn:victory-road:wally'),cross=q('Victory Road','exits','hoenn-victory-cross'),league=q('Victory Road','exits','handoff:hoenn:pokemon-league'),sidney=q('Ever Grande City','trainers','npc:hoenn:ever-grande-city:elite-four-sidney');
 const plan=(goal,prior,nav,leagueEntry=false)=>V.planHoennVictoryLeague({...options,targets:{goal,prior,hasPrior:!!prior,navigationArrival:nav,exitRelease:release,leagueEntry}});
 const a=await plan(entry,null,'Route 128');assert.deepEqual(a.rooms.map(r=>r.section),['0_8','24_43']);assert.deepEqual(a.hoennInteriorArrival.arrival,[0,59]);assert.equal(a.hoennInteriorArrival.walk,null);
 const b=await plan(wally,null,'Ever Grande City');assert.deepEqual(b.arrival,[15,40]);assert.equal(b.walk,null);
 const c=await plan(league,cross,null);assert.deepEqual(c.rooms.map(r=>r.section),['0_8','16_10']);assert.deepEqual(c.hoennInteriorArrival.arrival,[18,27]);assert.equal(c.hoennInteriorArrival.walk.length,37);assert.equal(await plan(league,null,null),null);
 const e=await plan(sidney,null,null,true);assert.deepEqual(e.rooms.map(r=>r.section),['16_10','16_9','16_0']);assert.equal(e.rooms[1].walkSupported,true);assert.equal(await plan(sidney,null,null,false),null);
 d.sections['16_9'].markers.find(m=>m.key==='w3').arrival=[10,1];assert.equal(await plan(sidney,null,null,true),null);
});
