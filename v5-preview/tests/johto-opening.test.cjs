'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),{fixture,sourceFixture}=require('./johto-opening-fixtures.cjs');
const plan=f=>V.planJohtoStarterOpening(f);
test('fresh Johto starter begins upstairs; exact stairs, doorway, outdoor path and lab machine reference are separate',async()=>{
 const f=fixture(),j=await plan(f);
 assert.ok(j?.entranceCorridor);assert.equal(j.to,'61');assert.deepEqual(j.rooms.map(r=>r.section),['64','63','60','61']);
 assert.equal(j.rooms[0].openingStartCue,true);assert.equal(j.rooms[0].walkSupported,false);assert.equal(j.rooms[0].exit.target_warp,1);
 assert.equal(j.rooms[1].storyPortalCue,true);assert.equal(j.rooms[1].walkSupported,false);assert.equal(j.rooms[1].exit.key,'w0');
 assert.equal(j.rooms[2].walkSupported,true);assert.equal(j.rooms[2].exit.key,'w0');
 assert.equal(j.rooms[3].destinationUnverified,true);assert.equal(j.rooms[3].walkSupported,false);assert.equal(j.rooms[3].storyDestinationMarker.key,'b9');
 assert.equal(V.guideJourneyRoom(j,'61',null,false,Q.guideWarpMarker),null);
 assert.equal(V.guideJourneyRoom(j,'63',{from:'64',marker:f.sections['64'].markers[0]},false,Q.guideWarpMarker),j.rooms[1]);
});
test('only fresh New Game within exact native New Bark room grouping uses the initial sequence',async()=>{
 for(const target of [{johtoOpening:false},{hasPrior:true},{lookupOnly:true},{prior:fixture().goal},{arrival:{}},{navigationArrival:'Route 29'},{originArea:'Cherrygrove City'},{leagueEntry:true},{goal:{...fixture().goal,id:'other'}}]){const f=fixture();Object.assign(f.targets,target);assert.equal(await plan(f),null);}
 const wrong=fixture();wrong.directory.names['64']='Rival house';assert.equal(await plan(wrong),null);
});
test('source changes preserve the prior verified section rather than jump ahead',async()=>{
 for(const [section,change,rooms] of [['64',s=>s.markers[0].target_warp=0,['64']],['63',s=>s.markers[0].arrival=[695,395],['64','63']],['60',s=>s.markers.push({...s.markers[0],key:'w7'}),['64','63','60']]]){
  const f=fixture();change(f.sections[section]);const j=await plan(f);assert.deepEqual(j.rooms.map(r=>r.section),rooms);assert.equal(j.rooms.at(-1).openingUnavailable,true);assert.equal(j.rooms.at(-1).exit,null);
 }
 const f=fixture();delete f.sections['60'].walkGrid;const j=await plan(f);assert.equal(j.rooms[2].storyPortalCue,true);assert.equal(j.rooms[2].walkSupported,false);
 for(const change of [s=>s.markers[1].script=14,s=>s.markers.push({...s.markers[1]}),s=>s.markers[1].x++]){const g=fixture();change(g.sections['61']);const t=await plan(g);assert.equal(t.rooms.at(-1).openingUnavailable,true);assert.equal(t.rooms.at(-1).destinationUnverified,undefined);}
});
test('approved original Johto metadata supports only the exact town walk, not unsupported indoor or spawn paths',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),j=await plan(f);assert.deepEqual(j.rooms.map(r=>r.section),['64','63','60','61']);assert.deepEqual(j.rooms.map(x=>x.walkSupported),[false,false,true,false]);assert.equal(j.rooms[3].destinationUnverified,true);
 const path=V.guideReferenceWalk(f.sections['60'],32,f.sections['60'].markers.find(x=>x.key==='w1'),f.sections['60'].markers.find(x=>x.key==='w0'),{portalEndpoints:true});assert.equal(path.length,15);
});

test('starter completed: Johto Mom Guide starts in lab, marks exact return doors, town path, Mother but no unsupported indoor path',async()=>{
 for(const f of [fixture(),...(process.env.JOHTO_OPENING_METADATA?[sourceFixture(process.env.JOHTO_OPENING_METADATA)]:[])]){
  const goal=Q.guideObjectiveDescriptor(f.ref,JSON.stringify(['johto:new-bark-town','items','mom-pokegear']));
  f.targets={goal,prior:f.goal,hasPrior:true};
  const j=await V.planGuidePortalConnection(f);assert.deepEqual(j.rooms.map(x=>x.section),['61','60','63']);assert.deepEqual(j.rooms.map(x=>x.walkSupported),[false,true,false]);assert.equal(j.rooms[0].storySourceCue,true);assert.equal(j.rooms[0].exit.key,'w0');assert.equal(j.rooms[1].exit.key,'w1');assert.equal(j.rooms[2].storyDestinationMarker.key,'o0');
  assert.equal(V.guideJourneyRoom(j,'63',null,false,Q.guideWarpMarker),null);
  assert.equal(V.guideJourneyRoom(j,'60',{from:'61',marker:f.sections['61'].markers.find(m=>m.key==='w0')},false,Q.guideWarpMarker),j.rooms[1]);
  f.targets.hasPrior=false;assert.equal(await V.planJohtoMotherReturn(f),null);f.targets.hasPrior=true;
  f.sections['61'].markers.find(m=>m.key==='b9').script=99;const bad=await V.planJohtoMotherReturn(f);assert.equal(bad.rooms.length,1);assert.equal(bad.rooms[0].openingUnavailable,true);
 }
});

test('Route 30 Mystery Egg opens the outdoor map, not the house; departures retain the exact completed room before the road',async()=>{
 for(const f of [fixture(),...(process.env.JOHTO_OPENING_METADATA?[sourceFixture(process.env.JOHTO_OPENING_METADATA)]:[])]){
  const egg=Q.guideObjectiveDescriptor(f.eggRef,JSON.stringify(['johto:route-30','items','mystery-egg']));f.targets={goal:egg,hasPrior:false,prior:null,navigationArrival:'Cherrygrove City'};
  const j=await V.planRegionalNavigationArrival(f);assert.deepEqual(j.rooms.map(r=>r.section),['34','143']);assert.equal(j.rooms[0].openingStartCue,true);assert.equal(j.rooms[0].exit.key,'w0');assert.equal(j.rooms[0].walkSupported,false);assert.equal(j.rooms[1].destinationUnverified,true);
  f.targets.navigationArrival='Route 31';assert.equal(await V.planJohtoEggApproach(f),null);
  const mom=Q.guideObjectiveDescriptor(f.ref,JSON.stringify(['johto:new-bark-town','items','mom-pokegear'])),elm=Q.guideObjectiveDescriptor(f.ref,JSON.stringify(['johto:new-bark-town','npcs','interaction:johto:new-bark-town:elm']));
  for(const [mode,g,ids] of [['egg',egg,['143','34']],['mother',mom,['63','60']],['elm',elm,['61','60']]]){
   f.targets={goal:g,prior:g,hasPrior:true,johtoHouseDeparture:mode};const r=await V.planJohtoHouseDeparture(f);
   assert.deepEqual(r.rooms.map(x=>x.section),ids);assert.equal(r.rooms[0].storySourceCue,true);assert.equal(r.rooms[0].walkSupported,false);assert.equal(r.rooms[1].exit,null);assert.equal(r.rooms[1].openingUnavailable,true);assert.equal(r.navigationArrival,true);
   f.targets.hasPrior=false;assert.equal(await V.planJohtoHouseDeparture(f),null);
  }
  f.targets={goal:egg,hasPrior:false,prior:null,navigationArrival:'Cherrygrove City'};f.sections['34'].markers.find(m=>m.key==='w0').target_warp=99;const broken=await V.planJohtoEggApproach(f);assert.equal(broken.rooms.length,1);assert.equal(broken.rooms[0].openingUnavailable,true);
 }
});

test('Route 31 starts outside Violet gate, not within it; exact two reciprocal lanes and city tower arrival remain separate',async()=>{
 for(const f of [fixture(),...(process.env.JOHTO_OPENING_METADATA?[sourceFixture(process.env.JOHTO_OPENING_METADATA)]:[])]){
  const g=Q.guideObjectiveDescriptor(f.route31Ref,JSON.stringify(['johto:route-31','exits','handoff:johto:violet-city']));f.targets={goal:g,hasPrior:false,prior:null,exitRelease:f.release,navigationArrival:'Route 30'};
  const j=await V.planRegionalNavigationArrival(f);assert.deepEqual(j.rooms.map(r=>r.section),['35','97','73']);assert.equal(j.rooms[0].exit.key,'w0');assert.equal(j.rooms[1].entry.key,'w1');assert.equal(j.rooms[1].exit.key,'w0');assert.equal(j.rooms[1].storyPortalCue,true);assert.equal(j.rooms[2].entry.x,511);assert.equal(j.rooms[0].walkSupported,false);
  const sprout=Q.guideObjectiveDescriptor(f.violetRef,JSON.stringify(['johto:violet-city','exits','handoff:johto:sprout-tower']));f.targets={goal:sprout,hasPrior:false,prior:null,exitRelease:f.release,navigationArrival:'Route 31'};
  const arr=await V.planRegionalNavigationArrival(f);assert.equal(arr.from,'73');assert.equal(arr.back.key,'w0');assert.equal(arr.destinationLeg,false);
  f.sections['97'].markers.find(m=>m.key==='w0').target_warp=99;assert.equal(await V.planRegionalNavigationArrival(f),null);
  f.targets={goal:g,hasPrior:false,prior:null,exitRelease:f.release,navigationArrival:'Route 30'};const broken=await V.planRegionalNavigationArrival(f);assert.deepEqual(broken.rooms.map(r=>r.section),['35','97']);assert.equal(broken.rooms[1].openingUnavailable,true);
 }
});

test('return after rival: Elm delivery opens town and original lab entrance, not the later Everstone or a measured old home arrival',async()=>{
 for(const f of [fixture(),...(process.env.JOHTO_OPENING_METADATA?[sourceFixture(process.env.JOHTO_OPENING_METADATA)]:[])]){
  const g=Q.guideObjectiveDescriptor(f.ref,JSON.stringify(['johto:new-bark-town','npcs','interaction:johto:new-bark-town:elm']));f.targets={goal:g,hasPrior:true,prior:null};
  const j=await V.planGuideDoorwayApproach(f);assert.deepEqual(j.rooms.map(r=>r.section),['60','61']);assert.equal(j.rooms[0].openingStartCue,true);assert.equal(j.rooms[0].exit.key,'w0');assert.equal(j.rooms[0].walkSupported,false);assert.equal(j.rooms[1].destinationUnverified,true);assert.equal(j.rooms[1].storyDestinationMarker.mapOnly,true);
  f.targets.prior=f.goal;assert.equal(await V.planJohtoElmDeliveryApproach(f),null);f.targets.prior=null;f.sections['60'].markers.find(m=>m.key==='w0').target_warp=99;const broken=await V.planJohtoElmDeliveryApproach(f);assert.equal(broken.rooms.length,1);assert.equal(broken.rooms[0].openingUnavailable,true);
 }
});

test('Flash return reverses exact Sprout Tower stairs including repeated floors; next Falkner goal starts at Violet street',async()=>{
 for(const f of [fixture(),...(process.env.JOHTO_OPENING_METADATA?[sourceFixture(process.env.JOHTO_OPENING_METADATA)]:[])]){
  const g=Q.guideObjectiveDescriptor(f.sproutRef,JSON.stringify(['johto:sprout-tower','exits','handoff:johto:violet-city'])),p=Q.guideObjectiveDescriptor(f.sproutRef,JSON.stringify(['johto:sprout-tower','items','flash']));f.targets={goal:g,prior:p,hasPrior:true,exitRelease:f.release};
  const j=await V.planGuidePortalConnection(f);assert.deepEqual(j.rooms.map(r=>r.section),['156','155','110','155','110','73']);assert.deepEqual(j.rooms.map(r=>r.walkSupported),[false,true,true,true,true,false]);assert.equal(j.rooms[0].storySourceCue,true);assert.equal(j.rooms[1].entry.key,'w3');assert.equal(j.rooms[3].entry.key,'w1');assert.equal(j.rooms[4].exit.key,'w0');assert.equal(j.rooms[5].entry.key,'w5');
  const q=V.guideJourneyRoom(j,'155',{from:'156',marker:f.sections['156'].markers.find(x=>x.key==='w0')},false,Q.guideWarpMarker);assert.equal(q,j.rooms[1]);assert.equal(V.guideJourneyRoom(j,'155',null,false,Q.guideWarpMarker),null);
  const gym=Q.guideObjectiveDescriptor(f.violetRef,JSON.stringify(['johto:violet-city','trainers','npc:johto:violet-city:gym-leader-falkner']));f.targets={goal:gym,hasPrior:false,prior:null,navigationArrival:'Sprout Tower'};
  const arr=await V.planRegionalNavigationArrival(f);assert.deepEqual(arr.rooms.map(r=>r.section),['73','135']);assert.equal(arr.rooms[0].entry.key,'w5');assert.equal(arr.rooms[0].exit.key,'w2');assert.equal(arr.rooms[1].storyDestinationMarker.key,'o0');assert.equal(arr.rooms[1].destinationUnverified,true);
  f.sections['155'].markers.find(x=>x.key==='w3').arrival=[15,26];f.targets={goal:g,prior:p,hasPrior:true,exitRelease:f.release};assert.equal(await V.planJohtoSproutReturn(f),null);
 }
});

test('actual verified handoff descriptors, not only navigation-only hints, preserve Violet gate and Sprout return arrivals',async()=>{
 for(const f of [fixture(),...(process.env.JOHTO_OPENING_METADATA?[sourceFixture(process.env.JOHTO_OPENING_METADATA)]:[])]){
  const gate=Q.guideObjectiveDescriptor(f.route31Ref,JSON.stringify(['johto:route-31','exits','handoff:johto:violet-city'])),tower=Q.guideObjectiveDescriptor(f.violetRef,JSON.stringify(['johto:violet-city','exits','handoff:johto:sprout-tower']));
  f.targets={goal:tower,hasPrior:false,prior:null,exitRelease:f.release,arrival:gate};
  const j=await V.planGuideDoorwayApproach(f);assert.equal(j.johtoVioletTowerArrival,true);assert.equal(j.back.key,'w0');
  f.targets.arrival={...gate,goal:{...gate.goal,x:2}};assert.equal(await V.planGuideDoorwayApproach(f),null);
  const g=Q.guideObjectiveDescriptor(f.violetRef,JSON.stringify(['johto:violet-city','trainers','npc:johto:violet-city:gym-leader-falkner'])),r=Q.guideObjectiveDescriptor(f.sproutRef,JSON.stringify(['johto:sprout-tower','exits','handoff:johto:violet-city']));
  f.targets={goal:g,hasPrior:false,prior:null,arrival:r};const gym=await V.planGuideArrivalConnection(f);assert.equal(gym.rooms[0].entry.key,'w5');assert.equal(gym.rooms[0].exit.key,'w2');
  f.targets.arrival={...r,reciprocal:{...r.reciprocal,x:488}};assert.equal(await V.planGuideArrivalConnection(f),null);
 }
});

test('Violet Mart egg is separate from Route 30 egg and directs the original Mart exit before Route 32',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),g=Q.guideObjectiveDescriptor(f.violetRef,JSON.stringify(['johto:violet-city','items','mart-egg']));
 f.targets={goal:g,prior:g,hasPrior:true,johtoHouseDeparture:'mart'};const j=await V.planJohtoHouseDeparture(f);
 assert.deepEqual(j.rooms.map(r=>r.section),['157','73']);assert.equal(j.rooms[0].sourceWalkMarker,true);assert.equal(j.rooms[0].walkSupported,true);assert.equal(j.rooms[0].exit.key,'w0');assert.equal(j.rooms[1].entry.key,'w10');assert.match(j.rooms[1].storyMessage,/Route 32/);assert.equal(j.rooms[1].exit,null);
 const egg=Q.guideObjectiveDescriptor(f.eggRef,JSON.stringify(['johto:route-30','items','mystery-egg']));f.targets={goal:egg,prior:egg,hasPrior:true,johtoHouseDeparture:'mart'};assert.equal(await V.planJohtoHouseDeparture(f),null);
});

test('Union Cave selected entrance and exit remain distinct; Kurt appointment maps NPC, house exit, Well door independently',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),d=(a,k,id)=>Q.guideObjectiveDescriptor(R.read(a,'Johto'),JSON.stringify([R.read(a,'Johto').routeId,k,id]));
 const entry=d('Route 32','exits','handoff:johto:union-cave'),exit=d('Union Cave','exits','handoff:johto:route-33');
 f.targets={goal:exit,arrival:entry,prior:null,hasPrior:false,exitRelease:f.release};const cross=await V.planGuideDoorwayApproach(f);assert.equal(cross.from,'99');assert.equal(cross.back.key,'w0');assert.equal(cross.destinationLeg,false);assert.equal(cross.navigationArrival,true);
 const kurt=d('Azalea Town','npcs','interaction:johto:azalea-town:kurt'),well=d('Azalea Town','exits','handoff:johto:slowpoke-well');
 f.targets={goal:kurt,prior:null,hasPrior:false};const house=await V.planGuideEntranceConnection(f);assert.deepEqual(house.rooms.map(r=>r.section),['74','164']);assert.equal(house.rooms[1].storyDestinationMarker.mapOnly,true);
 f.targets={goal:well,prior:kurt,hasPrior:true,exitRelease:f.release};const j=await V.planGuidePortalConnection(f);assert.deepEqual(j.rooms.map(r=>r.section),['164','74','114']);assert.equal(j.rooms[1].exit.key,'w7');assert.equal(j.rooms[0].walkSupported,false);assert.equal(j.rooms[1].walkSupported,false);
 f.sections['74'].markers.find(m=>m.key==='w7').target_warp=99;const broken=await V.planJohtoKurtToWell(f);assert.deepEqual(broken.rooms.map(r=>r.section),['164','74']);assert.equal(broken.rooms[1].openingUnavailable,true);
});

test('Slowpoke Well first Rocket room starts at entrance staircase, and Proton return uses exact reverse staircase and doorway',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),r=R.read('Slowpoke Well','Johto'),q=(kind,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]));
 const grunt=q('trainers','npc:johto:slowpoke-well:grunt-1');f.targets={goal:grunt,prior:null,hasPrior:false,roomRelease:f.release};f.roomMatcher=Q.guideRoomMatch;
 const j=await V.planGuideDoorwayApproach(f);assert.deepEqual(j.rooms.map(x=>x.section),['114','177']);assert.equal(j.rooms[0].walkSupported,true);assert.equal(j.rooms[1].exit,null);assert.match(j.rooms[1].storyMessage,/exact opponent identity/);
 f.targets.sceneContinued=true;assert.equal(await V.planJohtoWellGruntsEntry(f),null);
 const proton=q('trainers','npc:johto:slowpoke-well:proton'),exit=q('exits','handoff:johto:azalea-town');
 f.targets={goal:exit,prior:proton,hasPrior:true,exitRelease:f.release};const ret=await V.planGuidePortalConnection(f);assert.deepEqual(ret.rooms.map(x=>x.section),['177','114','74']);assert.deepEqual(ret.rooms.map(x=>x.walkSupported),[false,true,false]);
});

test('after Slowpoke Well, Bugsy starts outside and uses separate exact original Gym entrance/leader room doors; puzzle paths not inferred',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),a=R.read('Azalea Town','Johto'),w=R.read('Slowpoke Well','Johto');
 const g=Q.guideObjectiveDescriptor(a,JSON.stringify([a.routeId,'trainers','npc:johto:azalea-town:gym-leader-bugsy'])),r=Q.guideObjectiveDescriptor(w,JSON.stringify([w.routeId,'exits','handoff:johto:azalea-town']));
 f.targets={goal:g,prior:null,hasPrior:true,arrival:r};const j=await V.planGuideArrivalConnection(f);assert.deepEqual(j.rooms.map(x=>x.section),['74','136','180']);assert.equal(j.rooms[0].entry.key,'w7');assert.equal(j.rooms[0].exit.key,'w2');assert.equal(j.rooms[1].exit.key,'w1');assert.equal(j.rooms[2].storyDestinationMarker.key,'o5');assert.deepEqual(j.rooms.map(x=>x.walkSupported),[false,false,false]);
 f.sections['136'].markers.find(x=>x.key==='w1').target_warp=99;const b=await V.planGuideArrivalConnection(f);assert.deepEqual(b.rooms.map(x=>x.section),['74','136']);assert.equal(b.rooms[1].openingUnavailable,true);
});

test('Bugsy exit reaches moving Silver reference then exact Ilex gate; no path is inferred from Silver moving staging tile',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),r=R.read('Azalea Town','Johto'),q=(k,id)=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,k,id]));
 const bug=q('trainers','npc:johto:azalea-town:gym-leader-bugsy'),silver=q('trainers','npc:johto:azalea-town:silver'),exit=q('exits','handoff:johto:ilex-forest');
 f.targets={goal:silver,prior:bug,hasPrior:true};const j=await V.planGuidePortalConnection(f);assert.deepEqual(j.rooms.map(x=>x.section),['180','136','74']);assert.deepEqual(j.rooms.map(x=>x.walkSupported),[false,false,false]);assert.equal(j.rooms[2].storyDestinationMarker.key,'o9');
 f.targets={goal:exit,prior:silver,hasPrior:true,exitRelease:f.release};const r2=await V.planGuidePortalConnection(f);assert.deepEqual(r2.rooms.map(x=>x.section),['74','100','117']);assert.deepEqual(r2.rooms.map(x=>x.walkSupported),[false,true,false]);assert.equal(r2.rooms[0].storySourceCue,true);assert.equal(r2.rooms[2].entry.key,'w0');
 f.sections['100'].markers.find(x=>x.key==='w1').target_warp=99;const broken=await V.planJohtoSilverToIlex(f);assert.deepEqual(broken.rooms.map(x=>x.section),['74','100']);assert.equal(broken.rooms[1].openingUnavailable,true);
});

test('Ilex entrance and reward are separate original references; only confirmed Cut prior enables exact north gatehouse route',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),a=R.read('Azalea Town','Johto'),i=R.read('Ilex Forest','Johto');
 const inGate=Q.guideObjectiveDescriptor(a,JSON.stringify([a.routeId,'exits','handoff:johto:ilex-forest'])),cut=Q.guideObjectiveDescriptor(i,JSON.stringify([i.routeId,'items','cut'])),out=Q.guideObjectiveDescriptor(i,JSON.stringify([i.routeId,'exits','handoff:johto:route-34']));
 f.targets={goal:cut,arrival:inGate,prior:null,hasPrior:false};const j=await V.planGuideArrivalConnection(f);assert.equal(j.johtoIlexPuzzle,true);assert.equal(j.back.key,'w0');assert.equal(j.destinationLeg,false);
 f.targets.arrival={...inGate,goal:{...inGate.goal,x:2}};assert.equal(await V.planGuideArrivalConnection(f),null);
 f.targets={goal:out,prior:cut,hasPrior:true,exitRelease:f.release};const r=await V.planGuidePortalConnection(f);assert.deepEqual(r.rooms.map(x=>x.section),['117','171','38']);assert.deepEqual(r.rooms.map(x=>x.walkSupported),[false,true,false]);assert.equal(r.rooms[0].exit.key,'w2');assert.equal(r.rooms[1].exit.key,'w0');assert.match(r.rooms[0].storyMessage,/permitted field Cut action/);
 f.targets.hasPrior=false;assert.equal(await V.planJohtoIlexNorthReturn(f),null);f.targets.hasPrior=true;f.sections['171'].markers.find(x=>x.key==='w0').target_warp=99;const bad=await V.planJohtoIlexNorthReturn(f);assert.deepEqual(bad.rooms.map(x=>x.section),['117','171']);assert.equal(bad.rooms[1].openingUnavailable,true);
});

test('Ilex Cut advisory handoff requests a map reference, not inferred field permission or movement',()=>{
 const C=require('../v5-challenge.js'),route=require('../routes/johto-ilex-forest.json'),dest=require('../routes/johto-route-34.json');
 const key=JSON.stringify([route.id,'exits','handoff:'+dest.id]),target={handoff:dest,advisoryHandoff:true,done:false,keys:[]};
 assert.equal(C.guideMapStepKey(route,target),key);assert.equal(C.guideMapStepKey({...route,navigationNotes:[]},target),null);assert.equal(C.guideMapStepKey(route,{...target,travelHandoff:true}),null);assert.equal(C.guideMapStepKey(route,{...target,done:true}),null);
});

test('story-selected Goldenrod/Route 35/park advisory gates resolve exact original pairs without travel evidence',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),C=require('../v5-challenge.js');
 const route=n=>require('../routes/johto-'+n+'.json'),ref=n=>R.read(route(n).name,'Johto');
 for(const [from,to,ids,walk] of [['goldenrod-city','route-35',['184','76','101','39'],[false,false,true,false]],['route-35','national-park',['39','102','96'],[false,true,false]],['national-park','route-36',['96','104','40'],[false,true,false]]]){
  const a=route(from),b=route(to),target={handoff:b,advisoryHandoff:true,keys:[]},key=C.guideMapStepKey(a,target);
  assert.equal(key,JSON.stringify([a.id,'exits','handoff:'+b.id]));assert.equal(C.guideMapArrivalHint({id:'r',startedAt:0},a,b,key,1),null);
  const g=Q.guideObjectiveDescriptor(ref(from),key);assert.equal(g.referenceMapOnly,true);assert.equal(g.advisoryStoryDoor,true);
  const prior=from==='goldenrod-city'?Q.guideObjectiveDescriptor(ref(from),JSON.stringify([a.id,'items','squirt'])):null;
  f.targets={goal:g,prior,hasPrior:!!prior,exitRelease:f.release};const j=await (prior?V.planGuidePortalConnection(f):V.planGuideDoorwayApproach(f));assert.deepEqual(j.rooms.map(r=>r.section),ids);assert.deepEqual(j.rooms.map(r=>r.walkSupported),walk);assert.equal(j.rooms.at(-1).exit,null);
  assert.equal(C.guideMapStepKey({...a,connections:[...a.connections,...a.connections.filter(x=>x.name===b.name)]},target),null);
 }
});

test('explicitly selected park map handoffs retain exact original entrance markers but do not create travel confirmation',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),C=require('../v5-challenge.js'),route=n=>require('../routes/johto-'+n+'.json'),ref=n=>R.read(route(n).name,'Johto');
 for(const [from,area,to,entry] of [['goldenrod-city','route-35','national-park','w0'],['route-35','national-park','route-36','w0']]){
  const source=route(from),dest=route(area),key=JSON.stringify([source.id,'exits','handoff:'+dest.id]),hint=C.guideMapNavigationHint({id:'r',startedAt:0},source,dest,key,1);
  assert.equal(hint.navigationOnly,true);assert.equal(C.guideMapArrivalHint({id:'r',startedAt:0},source,dest,key,1),null);
  const g=Q.guideObjectiveDescriptor(ref(area),JSON.stringify([dest.id,'exits','handoff:'+route(to).id]));
  f.targets={goal:g,prior:null,hasPrior:false,exitRelease:f.release,navigationArrival:source.name};const j=await V.planRegionalNavigationArrival(f);assert.equal(j.rooms[0].entry.key,entry);assert.equal(j.rooms[0].walkSupported,false);assert.equal(j.rooms[0].storyPortalCue,true);
 }
 const g=Q.guideObjectiveDescriptor(ref('route-36'),JSON.stringify(['johto:route-36','npcs','interaction:johto:route-36:sudowoodo-roadblock']));
 f.targets={goal:g,prior:null,hasPrior:false,navigationArrival:'National Park'};const j=await V.planRegionalNavigationArrival(f);assert.equal(j.back.key,'w1');assert.equal(j.destinationLeg,false);assert.equal(j.johtoSudowoodoArrival,true);
});

test('Ecruteak theater requires original entrance before Rocket and separate Surf, then exact theater exit and Burned Tower doorway',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),r=R.read('Ecruteak City','Johto'),b=R.read('Burned Tower','Johto'),q=(ref,k,id)=>Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,k,id]));
 const rocket=q(r,'trainers','npc:johto:ecruteak-city:rocket-grunt'),surf=q(r,'items','surf'),door=q(r,'exits','handoff:johto:burned-tower');
 f.targets={goal:rocket,prior:null,hasPrior:false};const j=await V.planGuideEntranceConnection(f);assert.deepEqual(j.rooms.map(x=>x.section),['78','86']);assert.equal(j.rooms[1].storyDestinationMarker.mapOnly,true);
 f.targets={goal:door,prior:surf,hasPrior:true,exitRelease:f.release};const out=await V.planGuidePortalConnection(f);assert.deepEqual(out.rooms.map(x=>x.section),['86','78','7']);assert.deepEqual(out.rooms.map(x=>x.walkSupported),[false,false,false]);
 const rival=q(b,'trainers','npc:johto:burned-tower:rival-silver');f.targets={goal:rival,prior:null,hasPrior:false,navigationArrival:'Ecruteak City'};const into=await V.planRegionalNavigationArrival(f);assert.equal(into.back.key,'w0');assert.equal(into.destinationLeg,false);
});

test('Burned Tower descent preserves all three beast references; reverse staircase starts basement and Morty starts original street',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),b=R.read('Burned Tower','Johto'),e=R.read('Ecruteak City','Johto'),q=(ref,k,id)=>Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,k,id]));
 f.groupMatcher=Q.guideRegionalSceneGroupMarkers;
 const rival=q(b,'trainers','npc:johto:burned-tower:rival-silver'),beasts=q(b,'npcs','interaction:johto:burned-tower:beasts-scene'),out=q(b,'exits','handoff:johto:ecruteak-city'),morty=q(e,'trainers','npc:johto:ecruteak-city:gym-leader-morty');
 f.targets={goal:beasts,prior:rival,hasPrior:true};const j=await V.planGuidePortalConnection(f);assert.deepEqual(j.rooms.map(x=>x.section),['7','217']);assert.equal(j.rooms[1].storyDestinationMarker.key,'o0');assert.equal(j.rooms[1].destinationUnverified,true);assert.deepEqual(j.rooms.map(x=>x.walkSupported),[false,false]);assert.equal(Q.guideRegionalSceneGroupMarkers(beasts,'217',f.sections['217'].markers).length,3);
 f.targets={goal:out,prior:beasts,hasPrior:true,exitRelease:f.release};const ret=await V.planGuidePortalConnection(f);assert.deepEqual(ret.rooms.map(x=>x.section),['217','7','78']);assert.deepEqual(ret.rooms.map(x=>x.walkSupported),[false,false,false]);
 f.targets={goal:morty,prior:null,hasPrior:true,arrival:out};const m=await V.planGuideArrivalConnection(f);assert.deepEqual(m.rooms.map(x=>x.section),['78','80']);assert.equal(m.rooms[0].entry.key,'w0');assert.equal(m.rooms[0].exit.key,'w7');assert.equal(m.rooms[1].storyDestinationMarker.key,'o1');
 f.sections['217'].markers=f.sections['217'].markers.filter(x=>x.key!=='o2');f.targets={goal:beasts,prior:rival,hasPrior:true};const bad=await V.planGuidePortalConnection(f);assert.equal(bad.rooms[1].openingUnavailable,true);assert.equal(bad.rooms[1].destinationUnverified,undefined);
});


test('Morty victory leaves the original Gym through the east gatehouse to Route 38, without assuming Gym puzzle state or street walking',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),e=R.read('Ecruteak City','Johto'),q=(k,id)=>Q.guideObjectiveDescriptor(e,JSON.stringify([e.routeId,k,id]));
 const prior=q('trainers','npc:johto:ecruteak-city:gym-leader-morty'),goal=q('exits','handoff:johto:route-38');
 f.targets={goal,prior,hasPrior:true,exitRelease:f.release};const j=await V.planGuidePortalConnection(f);assert.deepEqual(j.rooms.map(x=>x.section),['80','78','172','42']);assert.equal(j.rooms[0].walkSupported,false);assert.equal(j.rooms[2].walkSupported,true);assert.equal(j.rooms[3].entry.key,'w0');
 f.sections['172'].markers.find(m=>m.key==='w1').target_warp=9;const bad=await V.planGuidePortalConnection(f);assert.deepEqual(bad.rooms.map(x=>x.section),['80','78','172']);assert.equal(bad.rooms.at(-1).openingUnavailable,true);
});


test('first lighthouse visit leads from original Olivine doorway up ordinary stairs, then stops before unresolved puzzle drop',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),o=R.read('Olivine City','Johto'),l=R.read('Glitter Lighthouse','Johto'),q=(ref,k,id)=>Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,k,id]));
 f.targets={goal:q(o,'exits','handoff:johto:glitter-lighthouse'),prior:null,hasPrior:false,exitRelease:f.release};const door=await V.planGuideDoorwayApproach(f);assert.deepEqual(door.rooms.map(r=>r.section),['77','115']);
 f.targets={goal:q(l,'npcs','interaction:johto:glitter-lighthouse:jasmine-amphy'),prior:null,hasPrior:false,navigationArrival:'Olivine City'};const j=await V.planRegionalNavigationArrival(f);assert.deepEqual(j.rooms.map(r=>r.section),['115','220','222','223']);assert.deepEqual(j.rooms.map(r=>r.walkSupported),[true,true,true,false]);assert.equal(j.rooms[3].openingUnavailable,true);assert.equal(j.rooms[3].exit,null);
});
