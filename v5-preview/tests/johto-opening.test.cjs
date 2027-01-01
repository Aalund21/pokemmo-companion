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

test('source-reviewed Cianwood pharmacy, Chuck and moving Fly giver preserve original doorway sequence; Jasmine starts outside her gym',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),q=(area,kind,id)=>{const r=R.read(area,'Johto');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const secret=q('Cianwood City','items','secret'),chuck=q('Cianwood City','trainers','npc:johto:cianwood-city:gym-leader-conditional'),fly=q('Cianwood City','items','fly'),jasmine=q('Olivine City','trainers','npc:johto:olivine-city:gym-leader-conditional');
 const plan=(goal,prior=null,navigationArrival=null)=>V.planGuideDoorwayApproach({...f,targets:{goal,prior,hasPrior:!!prior,navigationArrival},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const a=await plan(secret);assert.deepEqual(a.rooms.map(r=>r.section),['75','233']);assert.equal(a.rooms[1].destinationUnverified,true);assert.equal(a.rooms[1].walkSupported,false);
 const b=await plan(chuck,secret);assert.deepEqual(b.rooms.map(r=>r.section),['233','75','139']);assert.equal(b.rooms[0].walkSupported,false);assert.equal(b.rooms[1].walkSupported,true);assert.equal(b.rooms[2].destinationUnverified,true);assert.equal(b.rooms[2].walkSupported,false);
 const c=await plan(fly,chuck);assert.deepEqual(c.rooms.map(r=>r.section),['139','75']);assert.equal(c.rooms[1].destinationUnverified,true);assert.equal(c.rooms[1].walkSupported,false);
 const d=await plan(jasmine);assert.deepEqual(d.rooms.map(r=>r.section),['77','138']);assert.equal(d.rooms[1].destinationUnverified,true);
 const stale=sourceFixture(process.env.JOHTO_OPENING_METADATA);stale.sections['233'].markers.find(m=>m.key==='o0').script=8;const broken=await V.planGuideDoorwayApproach({...stale,targets:{goal:chuck,prior:secret,hasPrior:true},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});assert.equal(broken.rooms.length,1);assert.equal(broken.rooms[0].openingUnavailable,true);
});

test('Route 38 reverse gate and selected later Ecruteak east exit use exact original reciprocal portals; Strength scene has no guessed walk',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),q=(area,kind,id)=>{const r=R.read(area,'Johto');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const a=q('Route 38','exits','handoff:johto:ecruteak-city'),b=q('Ecruteak City','exits','handoff:johto:route-42'),c=q('Route 42','items','strength');
 const run=(goal,nav=null)=>V.planGuideDoorwayApproach({...f,targets:{goal,hasPrior:false,exitRelease:f.release,navigationArrival:nav},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const west=await run(a);assert.deepEqual(west.rooms.map(r=>r.section),['42','172','78']);assert.equal(west.rooms[1].walkSupported,true);
 const east=await run(b,'Route 38');assert.deepEqual(east.rooms.map(r=>r.section),['78','132','44']);assert.equal(east.rooms[0].entry.key,'w8');assert.equal(east.rooms[0].walkSupported,false);assert.equal(east.rooms[1].walkSupported,true);
 const strength=await V.planRegionalNavigationArrival({...f,targets:{goal:c,hasPrior:false,navigationArrival:'Ecruteak City'},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});assert.equal(strength.back.key,'w0');assert.equal(strength.destinationLeg,false);
});

test('Mahogany north gate returns from the Lake of Rage to Lance and reveals the original HQ staircase only after the separate scene',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),q=(area,kind,id)=>{const r=R.read(area,'Johto');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const options={...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},door=(goal,prior=null)=>V.planGuideDoorwayApproach({...options,targets:{goal,prior,hasPrior:!!prior,exitRelease:f.release}});
 const north=await door(q('Mahogany Town','exits','handoff:johto:route-43'));assert.deepEqual(north.rooms.map(r=>r.section),['87','142','45']);assert.equal(north.rooms[1].walkSupported,true);
 const south=await door(q('Route 43','exits','handoff:johto:mahogany-town'));assert.deepEqual(south.rooms.map(r=>r.section),['45','142','87']);assert.equal(south.rooms[1].walkSupported,true);
 const lance=q('Mahogany Town','npcs','interaction:johto:mahogany-town:lance-souvenir-shop'),hq=q('Mahogany Town','exits','handoff:johto:team-rocket-hq');
 const approach=await V.planRegionalNavigationArrival({...options,targets:{goal:lance,hasPrior:false,navigationArrival:'Route 43'}});assert.deepEqual(approach.rooms.map(r=>r.section),['87','116']);assert.equal(approach.rooms[1].destinationUnverified,true);
 assert.equal(await door(hq),null);const entry=await door(hq,lance);assert.deepEqual(entry.rooms.map(r=>r.section),['116','247']);assert.equal(entry.rooms[0].walkSupported,false);
});

test('Rocket HQ password route uses the original southeast staircase; after Whirlpool the exact return and all Pryce rooms preserve manual story boundaries',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),q=(area,kind,id)=>{const r=R.read(area,'Johto');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const options={...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,groupMatcher:Q.guideRegionalSceneGroupMarkers},password=q('Team Rocket HQ','npcs','interaction:johto:team-rocket-hq:password-grunts');
 const start=await V.planRegionalNavigationArrival({...options,targets:{goal:password,hasPrior:false,navigationArrival:'Mahogany Town'}});
 assert.deepEqual(start.rooms.map(r=>r.section),['247','248','249']);assert.equal(start.rooms[1].exit.key,'w1');assert.equal(start.rooms[2].destinationUnverified,true);assert.equal(start.rooms.some(r=>r.walkSupported),false);
 const out=q('Team Rocket HQ','exits','handoff:johto:mahogany-town'),whirl=q('Team Rocket HQ','items','b2f-hm-whirlpool');
 const ret=await V.planGuidePortalConnection({...options,targets:{goal:out,prior:whirl,hasPrior:true,exitRelease:f.release}});assert.deepEqual(ret.rooms.map(r=>r.section),['248','247','116','87']);assert.equal(ret.rooms[3].entry.key,'w5');
 const pryce=q('Mahogany Town','trainers','npc:johto:mahogany-town:gym-leader-pryce'),gym=await V.planRegionalNavigationArrival({...options,targets:{goal:pryce,hasPrior:false,navigationArrival:'Team Rocket HQ'}});
 assert.deepEqual(gym.rooms.map(r=>r.section),['87','397','396','140']);assert.equal(gym.rooms[0].entry.key,'w5');assert.equal(gym.rooms[3].destinationUnverified,true);assert.equal(gym.rooms.some(r=>r.walkSupported),false);
});

test('Ice Path to Blackthorn and Dragon’s Den preserve the completed Kimono and Clair scenes, with no assumed ice or water route',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),q=(area,kind,id)=>{const r=R.read(area,'Johto');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const options={...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker},door=(goal,prior=null)=>V.planGuideDoorwayApproach({...options,targets:{goal,prior,hasPrior:!!prior,exitRelease:f.release}}),go=(goal,prior)=>V.planGuidePortalConnection({...options,targets:{goal,prior,hasPrior:true,exitRelease:f.release}}),arrival=(goal,from)=>V.planRegionalNavigationArrival({...options,targets:{goal,prior:null,hasPrior:false,navigationArrival:from}});
 const ice=q('Route 44','exits','handoff:johto:ice-path'),waterfall=q('Ice Path','items','waterfall'),kimono=q('Ice Path','npcs','interaction:johto:ice-path:kimono-girl'),exit=q('Ice Path','exits','handoff:johto:blackthorn-city'),clair=q('Blackthorn City','trainers','npc:johto:blackthorn-city:gym-leader-clair'),den=q('Blackthorn City','exits','handoff:johto:dragon-s-den'),trial=q("Dragon's Den",'items','dratini');
 assert.deepEqual((await door(ice)).rooms.map(r=>r.section),['46','120']);const a=await arrival(waterfall,'Route 44');assert.equal(a.back.key,'w0');assert.equal(a.destinationLeg,false);
 assert.equal(await door(exit),null);const b=await go(exit,kimono);assert.deepEqual(b.rooms.map(r=>r.section),['120','89']);assert.equal(b.rooms[0].walkSupported,false);
 const c=await arrival(clair,'Ice Path');assert.deepEqual(c.rooms.map(r=>r.section),['89','141']);assert.equal(c.rooms[0].entry.key,'w0');assert.equal(c.rooms[1].storyDestinationMarker.key,'o0');assert.equal(c.rooms[0].walkSupported,false);
 assert.equal(await door(den),null);const d=await go(den,clair);assert.deepEqual(d.rooms.map(r=>r.section),['141','89','125']);assert.equal(d.rooms.some(r=>r.walkSupported),false);
 const e=await arrival(trial,'Blackthorn City');assert.deepEqual(e.rooms.map(r=>r.section),['125','253','288']);assert.deepEqual(e.rooms.map(r=>r.walkSupported),[true,false,false]);assert.equal(e.rooms[2].storyDestinationMarker.label,'Shrine master');
 f.sections['125'].markers.find(m=>m.key==='w1').target_warp=9;const stale=await arrival(trial,'Blackthorn City');assert.deepEqual(stale.rooms.map(r=>r.section),['125']);assert.equal(stale.rooms[0].exit,null);
});

test('Rocket disguise uses exact northern underground door; Petrel’s basement key and warehouse return preserve original floors, with the dynamic finale lift unplotted',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),q=(area,kind,id)=>{const r=R.read(area,'Johto');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const opts={...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch},door=(goal,originArea=null,navigationArrival=null)=>V.planGuideDoorwayApproach({...opts,targets:{goal,prior:null,hasPrior:!!originArea,originArea,navigationArrival,exitRelease:f.release}}),go=(goal,prior,originArea=null)=>V.planGuidePortalConnection({...opts,targets:{goal,prior,hasPrior:true,originArea,exitRelease:f.release}});
 const disguise=q('Goldenrod Tunnel','npcs','interaction:johto:goldenrod-tunnel:rocket-uniform-grunt'),tower=q('Goldenrod City','exits','handoff:johto:goldenrod-radio-tower'),petrel=q('Goldenrod Radio Tower','trainers','npc:johto:goldenrod-radio-tower:executive-petrel-area'),out=q('Goldenrod Radio Tower','exits','handoff:johto:goldenrod-city'),wing=q('Goldenrod Radio Tower','rooms','johto-rainbow-wing'),tunnel=q('Goldenrod City','exits','handoff:johto:goldenrod-tunnel'),card=q('Goldenrod Tunnel','items','card-key-8'),returning=q('Goldenrod Tunnel','exits','handoff:johto:goldenrod-city');
 assert.equal(await door(disguise),null);const a=await door(disguise,'Goldenrod City');assert.deepEqual(a.rooms.map(r=>r.section),['76','118','199']);assert.equal(a.rooms[1].exit.key,'w6');assert.equal(a.rooms[2].storyDestinationMarker.key,'o8');
 const b=await go(tower,disguise,'Goldenrod Tunnel');assert.deepEqual(b.rooms.map(r=>r.section),['199','118','76','112']);assert.equal(b.rooms.some(r=>r.walkSupported),false);
 const c=await go(out,petrel);assert.deepEqual(c.rooms.map(r=>r.section),['189','188','187','186','112','76']);assert.deepEqual(c.rooms.slice(0,-1).map(r=>r.exit.key),['w0','w0','w0','w0','w0']);assert.equal(c.rooms.some(r=>r.walkSupported),false);
 const d=await door(tunnel,null,'Goldenrod Radio Tower');assert.deepEqual(d.rooms.map(r=>r.section),['76','118']);assert.equal(d.rooms[0].entry.key,'w7');assert.equal(d.rooms[0].exit.key,'w10');
 const e=await go(returning,card);assert.deepEqual(e.rooms.map(r=>r.section),['202','201','118','76']);assert.equal(e.rooms.some(r=>r.walkSupported),false);
 const back=await door(tower,null,'Goldenrod Tunnel');assert.deepEqual(back.rooms.map(r=>r.section),['76','112']);assert.equal(back.rooms[0].entry.key,'w10');
 const finale=await go(out,wing);assert.deepEqual(finale.rooms.map(r=>r.section),['190']);assert.equal(finale.rooms[0].exit,null);assert.match(finale.rooms[0].storyMessage,/elevator.*dynamic/);
 f.sections['118'].markers.find(m=>m.key==='w6').target_warp=6;const stale=await door(disguise,'Goldenrod City');assert.deepEqual(stale.rooms.map(r=>r.section),['76','118']);assert.equal(stale.rooms[1].exit,null);
});

test('Dragon’s Den return and Kimono-to-Bellchime route preserve exact original portals and stop at unverified reverse tower puzzle',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),q=(area,kind,id)=>{const r=R.read(area,'Johto');return Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,kind,id]))};
 const opts={...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch},door=(goal,nav=null)=>V.planGuideDoorwayApproach({...opts,targets:{goal,prior:null,hasPrior:false,exitRelease:f.release,navigationArrival:nav}}),go=(goal,prior)=>V.planGuidePortalConnection({...opts,targets:{goal,prior,hasPrior:true,exitRelease:f.release}});
 const rising=q("Dragon's Den",'rooms','johto-rising-badge'),den=q("Dragon's Den",'exits','handoff:johto:blackthorn-city'),kimono=q('Ecruteak City','trainers','npc:johto:ecruteak-city:kimono-girl-zuki'),bell=q('Ecruteak City','items','bell'),trail=q('Ecruteak City','exits','handoff:johto:bellchime-trail'),tower=q('Bellchime Trail','exits','handoff:johto:bell-tower'),back=q('Bellchime Trail','exits','handoff:johto:ecruteak-city'),roof=q('Bell Tower','rooms','ho-oh-roof-scene'),out=q('Bell Tower','exits','handoff:johto:bellchime-trail');
 const a=await go(den,rising);assert.deepEqual(a.rooms.map(r=>r.section),['288','253','125','89']);assert.deepEqual(a.rooms.map(r=>r.walkSupported),[false,false,true,false]);
 const b=await V.planGuideEntranceConnection({...opts,targets:{goal:kimono,hasPrior:false}});assert.deepEqual(b.rooms.map(r=>r.section),['78','86']);assert.equal(b.rooms[1].storyDestinationMarker.key,'o10');assert.equal(b.rooms[1].walkSupported,false);
 assert.equal(await door(trail),null);const c=await go(trail,bell);assert.deepEqual(c.rooms.map(r=>r.section),['86','78','83','216','6']);assert.equal(c.rooms.some(r=>r.walkSupported),false);
 const d=await door(tower,'Ecruteak City');assert.deepEqual(d.rooms.map(r=>r.section),['6','111']);assert.equal(d.rooms[0].entry.key,'w0');
 const e=await go(out,roof);assert.deepEqual(e.rooms.map(r=>r.section),['340','341']);assert.equal(e.rooms[0].exit.key,'w0');assert.equal(e.rooms[1].exit,null);assert.equal(e.rooms.some(r=>r.walkSupported),false);
 const g=await door(back,'Bell Tower');assert.deepEqual(g.rooms.map(r=>r.section),['6','216','83','78']);assert.equal(g.rooms[0].entry.key,'w2');
 f.sections['83'].markers.find(m=>m.key==='w1').target_warp=9;const stale=await go(trail,bell);assert.deepEqual(stale.rooms.map(r=>r.section),['86','78','83']);assert.equal(stale.rooms[2].exit,null);
});

test('Rocket password-to-Petrel route stops at ambiguous NW stairs, while post-Petrel uses three indexed repeat-floor stairs to Ariana',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),ref=R.read('Team Rocket HQ','Johto'),q=(kind,id)=>Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,kind,id]));
 const password=q('npcs','interaction:johto:team-rocket-hq:password-grunts'),petrel=q('trainers','npc:johto:team-rocket-hq:b3f-executive-petrel'),ariana=q('rooms','hq-ariana-scene');
 const opts={...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,roomMatcher:Q.guideRoomMatch,groupMatcher:Q.guideRegionalSceneGroupMarkers},go=(goal,prior)=>V.planGuidePortalConnection({...opts,targets:{goal,prior,hasPrior:true}});
 const a=await go(petrel,password);assert.deepEqual(a.rooms.map(r=>r.section),['249','248']);assert.equal(a.rooms[0].exit.key,'w0');assert.equal(a.rooms[1].exit,null);
 const b=await go(ariana,petrel);assert.deepEqual(b.rooms.map(r=>r.section),['249','248','249','248']);assert.deepEqual(b.rooms.slice(0,-1).map(r=>r.exit.key),['w2','w4','w0']);assert.equal(b.rooms.some(r=>r.walkSupported),false);
 for(let i=1;i<b.rooms.length;i++){const r=b.rooms[i],prev=b.rooms[i-1],source=f.sections[prev.section].markers.find(m=>m.key===prev.exit.key);assert.equal(V.guideJourneyRoom(b,r.section,{from:prev.section,marker:source},false,Q.guideWarpMarker),r)}
 f.sections['248'].markers.find(m=>m.key==='w4').target_warp=0;const stale=await go(ariana,petrel);assert.deepEqual(stale.rooms.map(r=>r.section),['249','248']);assert.equal(stale.rooms[1].exit,null);
});

test('southbound Route 46 to Route 29 gatehouse preserves original reciprocal doors without inventing ledge movement',{skip:!process.env.JOHTO_OPENING_METADATA},async()=>{
 const f=sourceFixture(process.env.JOHTO_OPENING_METADATA),R=require('./regional-room-appearance-fixtures.cjs'),ref=R.read('Route 46','Johto'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits','handoff:johto:route-29']));
 const opts={...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,targets:{goal,hasPrior:false,exitRelease:f.release}};
 const plan=await V.planGuideDoorwayApproach(opts);assert.deepEqual(plan.rooms.map(r=>r.section),['48','134','33']);assert.equal(plan.rooms[0].walkSupported,false);assert.equal(plan.rooms[1].walkSupported,true);assert.equal(plan.rooms[2].entry.key,'w0');
 f.sections['134'].markers.find(m=>m.key==='w1').target_warp=3;const stale=await V.planGuideDoorwayApproach(opts);assert.deepEqual(stale.rooms.map(r=>r.section),['48']);assert.equal(stale.rooms[0].exit,null);
});
