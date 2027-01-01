'use strict';
const L=require('../beta-map-content-links.cjs'),a=require('node:assert/strict'),test=require('node:test'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),C=require('../v5-challenge.js'),R=require('./regional-room-appearance-fixtures.cjs');
const release='d'.repeat(64),route=R.routes.get('kanto:route-6'),tunnel=R.routes.get('kanto:underground-route-5-6'),cityRoute=R.routes.get('kanto:vermilion-city'),shipRoute=R.routes.get('kanto:s-s-anne');
const portal=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,reciprocal:true});
function fixture(){
 const room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 const south=room(15,10,[portal('w1',6,8,'3_24',[19,13])]),outside=room(24,40,[portal('w0',19,13,'1_32',[6,8])]),city=room(48,40,Array.from({length:3},(_,i)=>portal('w'+i,22+i,34,'1_4',[32,5]))),ship=room(48,20,[portal('w1',32,5,'3_5',[23,34])]);
 const directory={unit:1,names:{'1_32':'Underground Path · South entrance','3_24':'Route 6','3_5':'Vermilion City','1_4':'S.S. Anne · Exterior'},groups:{'Underground Path':['1_32'],'Route 6':['3_24'],'Vermilion City':['3_5'],'S.S. Anne':['1_4']}},sections={'1_32':south,'3_24':outside,'3_5':city,'1_4':ship};
 const route6Prior=Q.guideObjectiveDescriptor(R.read(tunnel.name,'Kanto'),JSON.stringify([tunnel.id,'exits','handoff:'+route.id])),shipReturn=Q.guideObjectiveDescriptor(R.read(shipRoute.name,'Kanto'),JSON.stringify([shipRoute.id,'exits','handoff:'+cityRoute.id]));
 return {city,ship,outside,south,sections,matcher:Q.guideWarpMarker,region:'BPRE',release,directory,targets:{goal:{region:'Kanto',area:cityRoute.name,routeId:cityRoute.id,kind:'boundary-reference',id:'handoff:'+shipRoute.id,section:'3_5'},route6Prior,shipReturn,prior:null,hasPrior:false,kantoVermilionTicket:true},client:{async section(_,id){return{section:sections[id]}}}};
}
test('selected original Route 6 approach continues to a ticket-check tile, not onto the ship',async()=>{
 const f=fixture(),p=await V.planKantoVermilionTicket(f);a.ok(p?.door);a.equal(p.x,31);const tiles=V.kantoVermilionTicketProof(f.city,f.city.markers[1],f.directory),walk=V.kantoVermilionTicketWalk(f.city,p.x,tiles);a.deepEqual(walk[0],[31.5,.5]);a.ok([[22.5,33.5],[23.5,33.5]].some(t=>JSON.stringify(t)===JSON.stringify(walk.at(-1))));
});
test('incomplete, wrong, occupied, or blocked proof cannot draw a ticket path',async()=>{
 for(const change of [f=>f.city.markers.pop(),f=>f.ship.markers[0].arrival[0]=22,f=>f.city.markers.push({key:'object0',type:'object',x:22,z:33}),f=>f.city.markers[0].target='1_32']){const f=fixture();change(f);const p=await V.planKantoVermilionTicket(f);a.ok(p);a.equal(p.door,undefined)}
 const f=fixture();delete f.city.walkGrid;a.equal(await V.planKantoVermilionTicket(f),null);
 const blocked=fixture(),grid=Buffer.from(blocked.city.walkGrid,'base64');grid.fill(0,20*48,21*48);blocked.city.walkGrid=grid.toString('base64');const p=await V.planKantoVermilionTicket(blocked);a.ok(p.door);a.equal(V.kantoVermilionTicketWalk(blocked.city,p.x,V.kantoVermilionTicketProof(blocked.city,blocked.city.markers[1],blocked.directory)),null);
});
test('chained handoff requires selected tunnel exit and preserves boarding advisory',()=>{
 const run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),routes=[route,tunnel,cityRoute,shipRoute],key=JSON.stringify([route.id,'exits','handoff:'+cityRoute.id]),prior=C.guideMapArrivalHint(run,tunnel,route,JSON.stringify([tunnel.id,'exits','handoff:'+route.id]),200),hint=C.guideMapVermilionArrivalHint(run,route,cityRoute,routes,[],prior,key,300);
 a.ok(hint);const arrival=C.guideMapArrivalReference(run,cityRoute,routes,[],hint,310);a.ok(arrival?.vermilionArrival);const target={advisoryHandoff:true,handoff:shipRoute};a.equal(C.guideVermilionTicketKey(cityRoute,target,arrival),JSON.stringify([cityRoute.id,'exits','handoff:'+shipRoute.id]));a.equal(C.guideVermilionTicketKey(cityRoute,{...target,advisoryHandoff:false},arrival),null);a.equal(C.guideVermilionTicketKey(cityRoute,target,{...arrival,vermilionArrival:false}),null);a.equal(C.guideMapVermilionArrivalHint(run,route,cityRoute,routes,[],null,key,300),null);a.equal(C.guideMapArrivalReference(run,cityRoute,routes,[],{...hint,via:{...prior,runId:'wrong'}},310),null);
});

test('explicit ticket-map selection requests original ship exterior but never certifies boarding',()=>{
 const run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),routes=[route,tunnel,cityRoute,shipRoute],roadKey=JSON.stringify([route.id,'exits','handoff:'+cityRoute.id]),shipKey=JSON.stringify([cityRoute.id,'exits','handoff:'+shipRoute.id]),prior=C.guideMapArrivalHint(run,tunnel,route,JSON.stringify([tunnel.id,'exits','handoff:'+route.id]),200),history=[{runId:run.id,at:150,areaId:'kanto:route-25',objective:JSON.stringify(['kanto:route-25','items','ss-ticket']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Synthetic review'}],via=C.guideMapVermilionArrivalHint(run,route,cityRoute,routes,history,prior,roadKey,300),hint=C.guideMapShipBoardingHint(run,cityRoute,shipRoute,routes,history,via,shipKey,400);
 a.ok(hint?.shipBoarding);a.equal(C.guideMapShipBoardingHint(run,cityRoute,shipRoute,routes,[],via,shipKey,400),null);a.equal(C.guideMapShipBoardingHint(run,cityRoute,shipRoute,routes,history,null,shipKey,400),null);a.deepEqual(C.guideMapArrivalReference(run,shipRoute,routes,history,hint,410),{fromArea:'Vermilion City',key:shipKey,navigationOnly:true,shipBoarding:true});a.equal(C.guideMapArrivalReference(run,shipRoute,routes,history,{...hint,via:{...via,runId:'wrong'}},410),null);
});
function shipFixture(){
 const f=fixture(),room=(w,h,markers)=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 f.ship.markers.push(portal('w2',32,14,'1_5',[19,1]));f.sections['1_5']=room(32,24,[portal('w2',19,1,'1_4',[32,14]),portal('w0',3,8,'1_6',[2,2])]);f.sections['1_6']=room(34,20,[portal('w0',2,2,'1_5',[3,8]),L.regionalMarkerAnnotation('BPRE','1_6',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='1_6'&&r.trainerId==='npc:kanto:s-s-anne:rival-gary-17'))]);
 Object.assign(f.directory.names,{'1_5':'S.S. Anne · 1F corridor','1_6':'S.S. Anne · 2F corridor'});f.directory.groups['S.S. Anne']=['1_4','1_5','1_6'];
 const goal=Q.guideObjectiveDescriptor(R.read(shipRoute.name,'Kanto'),JSON.stringify([shipRoute.id,'trainers','npc:kanto:s-s-anne:rival-gary-17']));
 f.targets={goal,shipReturn:f.targets.shipReturn,kantoShipArrival:true,prior:null,hasPrior:false};f.matcher=Q.guideObjectiveMarker;f.warpMatcher=Q.guideWarpMarker;return f;
}
test('ship exterior continues through two original portals, not a guessed walk to Gary',async()=>{
 const f=shipFixture(),plan=await V.planGuideEntranceConnection(f);a.ok(plan?.shipBoardingReference);a.deepEqual(plan.rooms.map(r=>r.section),['1_4','1_5','1_6']);a.deepEqual(plan.rooms.map(r=>r.walkSupported),[true,true,false]);
 delete f.ship.walkGrid;const p=await V.planGuideEntranceConnection(f);a.deepEqual(p.rooms.map(r=>r.walkSupported),[false,true,false]);a.equal(p.rooms[0].storyPortalCue,true);
 const invalid=shipFixture();invalid.city.markers.pop();a.equal(await V.planGuideEntranceConnection(invalid),null);const missing=shipFixture();missing.targets.shipReturn=null;a.equal(await V.planGuideEntranceConnection(missing),null);
});

test('original rival trigger row is a distinct endpoint from conditional Gary at captain door',()=>{
 const f=shipFixture(),s=f.sections['1_6'],entry=s.markers[0],gary=s.markers[1],tiles=V.kantoShipRivalTriggerProof(s,f.targets.goal,entry,f.directory,gary);a.deepEqual(tiles,[[30,6],[31,6],[32,6]]);const walk=V.kantoShipRivalTriggerWalk(s,entry,tiles);a.ok(walk.length>1);a.equal(walk.at(-1)[1],6.5);a.ok(walk.at(-1)[0]>=30.5&&walk.at(-1)[0]<=32.5);
 s.markers.push({type:'object',key:'other',x:31,z:6});a.equal(V.kantoShipRivalTriggerProof(s,f.targets.goal,entry,f.directory,gary),null);a.equal(V.kantoShipRivalTriggerWalk(s,entry,null),null);
});

test('confirmed Cut retains captain room and explicit ship return corridor without guessed interaction start',async()=>{
 const f=shipFixture(),captain=L.regionalMarkerAnnotation('BPRE','1_11',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='1_11'&&r.giftIds?.includes('hm-cut-12')));f.sections['1_11']={bounds:[0,0,10,10],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(100,3).toString('base64'),cells:[{x:0,z:0,w:10,h:10}],markers:[portal('w0',3,7,'1_6',[30,2]),captain]};f.sections['1_6'].markers.push(portal('w2',30,2,'1_11',[3,7]));f.directory.names['1_11']='S.S. Anne · Captain’s office';f.directory.groups['S.S. Anne'].push('1_11');const ref=R.read('S.S. Anne','Kanto'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([shipRoute.id,'exits','handoff:'+cityRoute.id])),prior=Q.guideObjectiveDescriptor(ref,JSON.stringify([shipRoute.id,'items','hm-cut-12']));f.targets={goal,prior,hasPrior:true,exitRelease:release};
 const p=await V.planGuidePortalConnection(f);a.ok(p?.shipReturnJourney);a.deepEqual(p.rooms.map(r=>r.section),['1_11','1_6','1_5','1_4']);a.deepEqual(p.rooms.map(r=>r.walkSupported),[false,true,true,true]);a.equal(p.rooms[0].storySourceCue,true);
 delete f.sections['1_5'].walkGrid;const q=await V.planGuidePortalConnection(f);a.deepEqual(q.rooms.map(r=>r.walkSupported),[false,true,false,true]);f.sections['1_6'].markers.find(m=>m.key==='w2').arrival[1]=6;a.equal(await V.planGuidePortalConnection(f),null);
});

test('ship return hint preserves the Cut gate only after the latest exact confirmed gift',()=>{
 const run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),routes=[shipRoute,cityRoute],key=JSON.stringify([shipRoute.id,'exits','handoff:'+cityRoute.id]),hint=C.guideMapNavigationHint(run,shipRoute,cityRoute,key,300),history=[{runId:run.id,at:200,areaId:shipRoute.id,objective:JSON.stringify([shipRoute.id,'items','hm-cut-12']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Synthetic review'}];a.ok(hint?.shipGymArrival);a.equal(C.guideMapArrivalReference(run,cityRoute,routes,[],hint,310),null);a.deepEqual(C.guideMapArrivalReference(run,cityRoute,routes,history,hint,310),{fromArea:'S.S. Anne',key,navigationOnly:true,shipGymArrival:true});a.equal(C.guideMapArrivalReference(run,cityRoute,routes,[...history,{...history[0],at:250,objective:'unrelated'}],hint,310),null);
});
test('ship-to-Gym plan routes only to the Cut tree and does not infer puzzle access',async()=>{
 const f=fixture(),R0=R.routes.get(cityRoute.id),ref=R.read(cityRoute.name,'Kanto'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([R0.id,'trainers','npc:kanto:vermilion-city:gym-leader-lt-surge'])),actor=L.regionalMarkerAnnotation('BPRE','9_6',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='9_6'&&r.trainerId===goal.id));
 const tree={type:'object',key:'object6',x:19,z:24,graphics:95,role:'Cut tree',script:'unresolved'};f.city.markers.push(tree,portal('w9',14,25,'9_6',[5,19]));f.sections['9_6']={bounds:[0,0,12,20],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(240,3).toString('base64'),cells:[{x:0,z:0,w:12,h:20}],markers:[actor,...Array.from({length:3},(_,i)=>portal('w'+i,4+i,19,'3_5',[14,25]))]};f.directory.names['9_6']='Vermilion City · Gym';f.directory.groups['Vermilion City'].push('9_6');f.targets={goal,shipReturn:f.targets.shipReturn,kantoShipGym:true,hasPrior:false,prior:null};f.matcher=Q.guideObjectiveMarker;f.warpMatcher=Q.guideWarpMarker;
 const p=await V.planKantoShipGym(f);a.ok(p?.shipGymApproach);a.equal(p.sourceLeg,false);a.equal(p.destinationLeg,false);const matched=V.kantoShipGymTree(f.city,Q.fieldObstacleReference);a.equal(matched,tree);const walk=V.kantoShipGymTreeWalk(f.city,f.city.markers[1],matched);a.ok(walk.length>1);a.ok([[18.5,24.5],[20.5,24.5],[19.5,23.5],[19.5,25.5]].some(x=>JSON.stringify(x)===JSON.stringify(walk.at(-1))));
 f.city.markers=f.city.markers.filter(m=>m!==tree);a.equal(V.kantoShipGymTree(f.city,Q.fieldObstacleReference),null);a.ok(await V.planKantoShipGym(f));f.sections['9_6'].markers.pop();a.equal(await V.planKantoShipGym(f),null);
});

test('Surge completion preserves original Gym exit and compatible Route 6 boundary without a gate-crossing line',async()=>{
 const f=fixture(),prior=Q.guideObjectiveDescriptor(R.read(cityRoute.name,'Kanto'),JSON.stringify([cityRoute.id,'trainers','npc:kanto:vermilion-city:gym-leader-lt-surge'])),actor=L.regionalMarkerAnnotation('BPRE','9_6',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='9_6'&&r.trainerId===prior.id)),tree={type:'object',key:'object6',x:19,z:24,graphics:95,role:'Cut tree',script:'unresolved'};f.city.markers.push(tree,portal('w9',14,25,'9_6',[5,19]));f.sections['9_6']={bounds:[0,0,12,20],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(240,3).toString('base64'),cells:[{x:0,z:0,w:12,h:20}],markers:[actor,...Array.from({length:3},(_,i)=>portal('w'+i,4+i,19,'3_5',[14,25]))]};f.directory.names['9_6']='Vermilion City · Gym';f.directory.groups['Vermilion City'].push('9_6');f.targets={goal:{region:'Kanto',area:'Vermilion City',kind:'boundary-reference',id:'handoff:kanto:route-6',section:'3_5'},prior,hasPrior:true,kantoSurgeDeparture:true};f.matcher=Q.guideObjectiveMarker;
 const p=await V.planKantoSurgeDeparture(f);a.ok(p?.kantoSurgeDeparture);a.equal(p.sourceLeg,false);a.equal(p.destinationLeg,false);a.equal(p.aperture.length,3);a.equal(p.north.length,24);a.equal(p.north[0],12);a.equal(p.north.at(-1),35);a.ok(V.kantoSurgeTreeWalk(f.city,f.city.markers.find(m=>m.key==='w9'),tree)?.length>1);
 delete f.outside.walkGrid;const limited=await V.planKantoSurgeDeparture(f);a.ok(limited);a.deepEqual(limited.north,[]);f.sections['9_6'].markers.pop();a.equal(await V.planKantoSurgeDeparture(f),null);
});

test('northbound Route 6 selection carries only the last exact Surge victory',()=>{
 const run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),routes=[route,cityRoute],key=JSON.stringify([cityRoute.id,'exits','handoff:'+route.id]),hint=C.guideMapNavigationHint(run,cityRoute,route,key,300),history=[{runId:run.id,at:200,areaId:cityRoute.id,objective:JSON.stringify([cityRoute.id,'trainers','npc:kanto:vermilion-city:gym-leader-lt-surge']),kind:'trainer-victory',source:'manual-reviewed-observation',evidence:'Synthetic review'}];a.ok(hint?.vermilionNorth);a.equal(C.guideMapArrivalReference(run,route,routes,[],hint,310),null);a.deepEqual(C.guideMapArrivalReference(run,route,routes,history,hint,310),{fromArea:'Vermilion City',key,navigationOnly:true,vermilionNorth:true});
});
test('northbound Route 6 uses the exact same compatible departure boundary and south tunnel entrance',async()=>{
 const f=fixture(),prior=Q.guideObjectiveDescriptor(R.read(cityRoute.name,'Kanto'),JSON.stringify([cityRoute.id,'trainers','npc:kanto:vermilion-city:gym-leader-lt-surge'])),actor=L.regionalMarkerAnnotation('BPRE','9_6',L.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='9_6'&&r.trainerId===prior.id));f.city.markers.push(portal('w9',14,25,'9_6',[5,19]));f.sections['9_6']={bounds:[0,0,12,20],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(240,3).toString('base64'),cells:[{x:0,z:0,w:12,h:20}],markers:[actor,...Array.from({length:3},(_,i)=>portal('w'+i,4+i,19,'3_5',[14,25]))]};f.directory.names['9_6']='Vermilion City · Gym';f.directory.groups['Vermilion City'].push('9_6');f.targets={goal:{region:'Kanto',area:'Route 6',routeId:route.id,kind:'boundary-reference',id:'handoff:kanto:underground-route-5-6',section:'3_24'},surgePrior:prior,route6Prior:f.targets.route6Prior,hasPrior:false,prior:null,kantoRoute6North:true};f.matcher=Q.guideObjectiveMarker;f.warpMatcher=Q.guideWarpMarker;
 const p=await V.planKantoRoute6North(f);a.ok(p);a.equal(p.x,12);const walk=V.kantoRoute6NorthWalk(f.outside,p.x,f.outside.markers[0]);a.ok(walk.length>1);a.deepEqual(walk[0],[12.5,39.5]);
 f.outside.markers[0].arrival[0]=5;a.equal(await V.planKantoRoute6North(f),null);
});

test('reversed underground north exit retains Route 5 original door and compatible Cerulean boundary',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});f.sections['1_30']=room(15,10,[portal('w1',6,8,'3_23',[31,31])]);f.sections['3_23']=room(48,40,[portal('w0',31,31,'1_30',[6,8])]);f.sections['3_3']=room(48,40);Object.assign(f.directory.names,{'1_30':'Underground Path · North entrance','3_23':'Route 5','3_3':'Cerulean City'});f.directory.groups['Underground Path'].push('1_30');f.directory.groups['Route 5']=['3_23'];f.directory.groups['Cerulean City']=['3_3'];const route5Prior=Q.guideObjectiveDescriptor(R.read(tunnel.name,'Kanto'),JSON.stringify([tunnel.id,'exits','handoff:kanto:route-5']));f.targets={goal:{region:'Kanto',area:'Route 5',routeId:'kanto:route-5',kind:'boundary-reference',id:'handoff:kanto:cerulean-city',section:'3_23'},route5Prior,prior:null,hasPrior:false,kantoRoute5North:true};
 const p=await V.planKantoRoute5North(f);a.ok(p);a.equal(p.north.length,48);const walk=V.kantoRoute5NorthWalk(f.sections['3_23'],f.sections['3_23'].markers[0],p.north);a.ok(walk.walk.length>1);a.deepEqual(walk.walk.at(-1),[walk.x+.5,.5]);delete f.sections['3_3'].walkGrid;const q=await V.planKantoRoute5North(f);a.ok(q);a.deepEqual(q.north,[]);f.sections['1_30'].markers[0].arrival[0]=30;a.equal(await V.planKantoRoute5North(f),null);
});

test('selected northbound tunnel return into Cerulean has exact Cut and Surge proof despite older town progress',()=>{
 const city=R.routes.get('kanto:cerulean-city'),route5=R.routes.get('kanto:route-5'),route9=R.routes.get('kanto:route-9'),run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),routes=[tunnel,route5,city,route9],key=JSON.stringify([route5.id,'exits','handoff:'+city.id]),via=C.guideMapNavigationHint(run,tunnel,route5,JSON.stringify([tunnel.id,'exits','handoff:'+route5.id]),300),mark=(area,kind,id,event,at)=>({runId:run.id,areaId:area,at,objective:JSON.stringify([area,kind,id]),kind:event,source:'manual-reviewed-observation',evidence:'Synthetic review'}),history=[mark(city.id,'trainers','npc:kanto:cerulean-city:gym-leader-misty','trainer-victory',120),mark(shipRoute.id,'items','hm-cut-12','item-collected',150),mark(cityRoute.id,'trainers','npc:kanto:vermilion-city:gym-leader-lt-surge','trainer-victory',200)];
 const hint=C.guideMapCeruleanEastHint(run,route5,city,routes,history,via,key,400);a.ok(hint?.ceruleanEastReturn);const arrival=C.guideMapArrivalReference(run,city,routes,history,hint,410);a.equal(C.guideCeruleanEastKey(city,{advisoryHandoff:true,handoff:route9},arrival),JSON.stringify([city.id,'exits','handoff:'+route9.id]));a.equal(C.guideMapCeruleanEastHint(run,route5,city,routes,history.slice(1).filter(x=>x.kind!=='item-collected'),via,key,400),null);a.equal(C.guideMapCeruleanEastHint(run,route5,city,routes,history,null,key,400),null);
});
test('Cerulean return uses the exact compatible south boundary and stops at east Route9 edge',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});f.sections['1_30']=room(15,10,[portal('w1',6,8,'3_23',[31,31])]);f.sections['3_23']=room(48,40,[portal('w0',31,31,'1_30',[6,8])]);f.sections['3_3']=room(48,40);f.sections['3_27']=room(72,20);Object.assign(f.directory.names,{'1_30':'Underground Path · North entrance','3_23':'Route 5','3_3':'Cerulean City','3_27':'Route 9'});f.directory.groups['Underground Path'].push('1_30');f.directory.groups['Route 5']=['3_23'];f.directory.groups['Cerulean City']=['3_3'];f.directory.groups['Route 9']=['3_27'];const route5Prior=Q.guideObjectiveDescriptor(R.read(tunnel.name,'Kanto'),JSON.stringify([tunnel.id,'exits','handoff:kanto:route-5']));f.targets={goal:{region:'Kanto',area:'Cerulean City',routeId:'kanto:cerulean-city',kind:'boundary-reference',id:'handoff:kanto:route-9',section:'3_3'},route5Prior,prior:null,hasPrior:true,kantoCeruleanEast:true};
 const p=await V.planKantoCeruleanEast(f);a.ok(p);a.equal(p.x,31);a.deepEqual(p.east,Array.from({length:20},(_,z)=>z+10));const walk=V.kantoCeruleanEastWalk(f.sections['3_3'],p.x,p.east);a.ok(walk.walk.length>1);a.deepEqual(walk.walk[0],[31.5,39.5]);a.deepEqual(walk.walk.at(-1),[47.5,walk.z+.5]);delete f.sections['3_27'].walkGrid;const q=await V.planKantoCeruleanEast(f);a.ok(q);a.deepEqual(q.east,[]);f.sections['1_30'].markers[0].arrival[0]=30;a.equal(await V.planKantoCeruleanEast(f),null);
});

test('selected gated Cerulean→Route9 request retains the validated chain without assuming Cut cleared',()=>{
 const city=R.routes.get('kanto:cerulean-city'),route5=R.routes.get('kanto:route-5'),route9=R.routes.get('kanto:route-9'),route10=R.routes.get('kanto:route-10'),run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),routes=[tunnel,route5,city,route9,route10],key=JSON.stringify([route5.id,'exits','handoff:'+city.id]),via=C.guideMapNavigationHint(run,tunnel,route5,JSON.stringify([tunnel.id,'exits','handoff:'+route5.id]),300),mark=(area,kind,id,event,at)=>({runId:run.id,areaId:area,at,objective:JSON.stringify([area,kind,id]),kind:event,source:'manual-reviewed-observation',evidence:'Synthetic review'}),history=[mark(shipRoute.id,'items','hm-cut-12','item-collected',150),mark(cityRoute.id,'trainers','npc:kanto:vermilion-city:gym-leader-lt-surge','trainer-victory',200)];
 const hint=C.guideMapCeruleanEastHint(run,route5,city,routes,history,via,key,400),nextKey=JSON.stringify([city.id,'exits','handoff:'+route9.id]),next=C.guideMapRoute9ArrivalHint(run,city,route9,routes,history,hint,nextKey,500);a.ok(next?.route9Arrival);const arrival=C.guideMapArrivalReference(run,route9,routes,history,next,510);a.equal(C.guideRoute9EastKey(route9,{advisoryHandoff:true,handoff:route10},arrival),JSON.stringify([route9.id,'exits','handoff:'+route10.id]));a.equal(C.guideMapRoute9ArrivalHint(run,city,route9,routes,history.slice(1),hint,nextKey,500),null);
});
test('Route9 selected original west arrival approaches actual tree, never the different city tree',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers}),tree={type:'object',key:'object9',x:2,z:8,graphics:95,role:'Cut tree',script:'unresolved'};f.sections['1_30']=room(15,10,[portal('w1',6,8,'3_23',[31,31])]);f.sections['3_23']=room(48,40,[portal('w0',31,31,'1_30',[6,8])]);f.sections['3_3']=room(48,40,[{...tree,key:'object10',x:26,z:32}]);f.sections['3_27']=room(72,20,[tree]);f.sections['3_28']=room(24,80);Object.assign(f.directory.names,{'1_30':'Underground Path · North entrance','3_23':'Route 5','3_3':'Cerulean City','3_27':'Route 9','3_28':'Route 10'});f.directory.groups['Underground Path'].push('1_30');f.directory.groups['Route 5']=['3_23'];f.directory.groups['Cerulean City']=['3_3'];f.directory.groups['Route 9']=['3_27'];f.directory.groups['Route 10']=['3_28'];const route5Prior=Q.guideObjectiveDescriptor(R.read(tunnel.name,'Kanto'),JSON.stringify([tunnel.id,'exits','handoff:kanto:route-5']));f.targets={goal:{region:'Kanto',area:'Route 9',routeId:'kanto:route-9',kind:'boundary-reference',id:'handoff:kanto:route-10',section:'3_27'},route5Prior,prior:null,hasPrior:false,kantoRoute9Cut:true};
 const p=await V.planKantoRoute9Cut(f);a.ok(p);a.equal(p.z,19);a.deepEqual(p.east,Array.from({length:20},(_,z)=>z));a.equal(V.kantoRoute9Tree(f.sections['3_27'],Q.fieldObstacleReference),tree);a.equal(V.kantoRoute9Tree(f.sections['3_3'],Q.fieldObstacleReference),null);const walk=V.kantoRoute9TreeWalk(f.sections['3_27'],p.z,tree);a.ok(walk.length>1);a.deepEqual(walk[0],[.5,p.z+.5]);a.deepEqual(walk.at(-1),[1.5,8.5]);f.sections['3_27'].markers.push({...tree});a.equal(V.kantoRoute9Tree(f.sections['3_27'],Q.fieldObstacleReference),null);
});

test('explicit Route10 advisory selection retains chained reference without certifying Cut or travel',()=>{
 const city=R.routes.get('kanto:cerulean-city'),route5=R.routes.get('kanto:route-5'),route9=R.routes.get('kanto:route-9'),route10=R.routes.get('kanto:route-10'),rock=R.routes.get('kanto:rock-tunnel'),run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),routes=[tunnel,route5,city,route9,route10,rock],key=JSON.stringify([route5.id,'exits','handoff:'+city.id]),via=C.guideMapNavigationHint(run,tunnel,route5,JSON.stringify([tunnel.id,'exits','handoff:'+route5.id]),300),mark=(area,kind,id,event,at)=>({runId:run.id,areaId:area,at,objective:JSON.stringify([area,kind,id]),kind:event,source:'manual-reviewed-observation',evidence:'Synthetic review'}),history=[mark(shipRoute.id,'items','hm-cut-12','item-collected',150),mark(cityRoute.id,'trainers','npc:kanto:vermilion-city:gym-leader-lt-surge','trainer-victory',200)];
 const e=C.guideMapCeruleanEastHint(run,route5,city,routes,history,via,key,400),n=C.guideMapRoute9ArrivalHint(run,city,route9,routes,history,e,JSON.stringify([city.id,'exits','handoff:'+route9.id]),500),next=C.guideMapRoute10ArrivalHint(run,route9,route10,routes,history,n,JSON.stringify([route9.id,'exits','handoff:'+route10.id]),600);a.ok(next?.route10Arrival);const arrival=C.guideMapArrivalReference(run,route10,routes,history,next,610);a.equal(C.guideRoute10RockKey(route10,{advisoryHandoff:true,handoff:rock},arrival),JSON.stringify([route10.id,'exits','handoff:'+rock.id]));a.equal(C.guideMapRoute10ArrivalHint(run,route9,route10,routes,history.slice(1),n,next.key,600),null);
});
test('Route10 selected west arrival approaches north Rock Tunnel mouth, never south mouth',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});f.sections['1_30']=room(15,10,[portal('w1',6,8,'3_23',[31,31])]);f.sections['3_23']=room(48,40,[portal('w0',31,31,'1_30',[6,8])]);f.sections['3_3']=room(48,40);f.sections['3_27']=room(72,20);f.sections['3_28']=room(24,80,[portal('w0',8,19,'1_81',[17,2]),portal('w1',8,57,'1_81',[18,37])]);f.sections['1_81']=room(48,40,[portal('w0',17,2,'3_28',[8,19]),portal('w5',18,37,'3_28',[8,57])]);Object.assign(f.directory.names,{'1_30':'Underground Path · North entrance','3_23':'Route 5','3_3':'Cerulean City','3_27':'Route 9','3_28':'Route 10','1_81':'Rock Tunnel · 1F'});f.directory.groups['Underground Path'].push('1_30');f.directory.groups['Route 5']=['3_23'];f.directory.groups['Cerulean City']=['3_3'];f.directory.groups['Route 9']=['3_27'];f.directory.groups['Route 10']=['3_28'];f.directory.groups['Rock Tunnel']=['1_81'];const route5Prior=Q.guideObjectiveDescriptor(R.read(tunnel.name,'Kanto'),JSON.stringify([tunnel.id,'exits','handoff:kanto:route-5']));f.targets={goal:{region:'Kanto',area:'Route 10',routeId:'kanto:route-10',kind:'boundary-reference',id:'handoff:kanto:rock-tunnel',section:'3_28'},route5Prior,prior:null,hasPrior:false,kantoRoute10North:true};
 const p=await V.planKantoRoute10North(f);a.ok(p);a.equal(p.z,10);a.equal(p.door.key,'w0');const walk=V.kantoRoute10NorthWalk(f.sections['3_28'],p.z,f.sections['3_28'].markers[0]);a.ok(walk.length>1);a.deepEqual(walk[0],[.5,10.5]);a.ok(walk.at(-1)[1]<21);a.equal(V.kantoRoute10NorthWalk(f.sections['3_28'],p.z,f.sections['3_28'].markers[1]),null);f.sections['1_81'].markers.pop();a.equal(await V.planKantoRoute10North(f),null);
});

test('Route10 southern exit is scoped to latest exact confirmed Rock Tunnel action',()=>{
 const route10=R.routes.get('kanto:route-10'),rock=R.routes.get('kanto:rock-tunnel'),lavender=R.routes.get('kanto:lavender-town'),run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),mark={runId:run.id,areaId:rock.id,at:200,objective:JSON.stringify([rock.id,'guide-action','kanto-rock-tunnel-cross']),kind:'story-action',source:'manual-reviewed-observation',evidence:'Synthetic review'},history=[mark],arrival=C.guideMapArrivalReference(run,route10,[rock,route10,lavender],history,null,300),target={advisoryHandoff:true,handoff:lavender};a.equal(C.guideRoute10SouthKey(run,route10,target,arrival,history,300),JSON.stringify([route10.id,'exits','handoff:'+lavender.id]));a.equal(C.guideRoute10SouthKey(run,route10,target,arrival,[{...mark,source:'other'}],300),null);a.equal(C.guideRoute10SouthKey(run,route10,target,arrival,[],300),null);
});
test('Route10 confirmed crossing retains exact south mouth and compatible Lavender boundary',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});f.sections['3_28']=room(24,80,[portal('w0',8,19,'1_81',[17,2]),portal('w1',8,57,'1_81',[18,37])]);f.sections['1_81']=room(48,40,[portal('w0',17,2,'3_28',[8,19]),portal('w5',18,37,'3_28',[8,57])]);f.sections['3_4']=room(24,20);Object.assign(f.directory.names,{'3_28':'Route 10','1_81':'Rock Tunnel · 1F','3_4':'Lavender Town'});f.directory.groups['Route 10']=['3_28'];f.directory.groups['Rock Tunnel']=['1_81'];f.directory.groups['Lavender Town']=['3_4'];const rock=R.read('Rock Tunnel','Kanto'),rockPrior=Q.guideObjectiveDescriptor(rock,JSON.stringify([rock.routeId,'exits','kanto-rock-tunnel-cross']));f.targets={goal:{region:'Kanto',area:'Route 10',routeId:'kanto:route-10',kind:'boundary-reference',id:'handoff:kanto:lavender-town',section:'3_28'},rockPrior,prior:null,hasPrior:false,kantoRoute10South:true};
 const p=await V.planKantoRoute10South(f);a.ok(p);a.equal(p.entry.key,'w1');a.equal(p.south.length,24);const walk=V.kantoRoute10SouthWalk(f.sections['3_28'],f.sections['3_28'].markers[1],p.south);a.ok(walk.walk.length>1);a.deepEqual(walk.walk.at(-1),[walk.x+.5,79.5]);a.equal(V.kantoRoute10SouthWalk(f.sections['3_28'],f.sections['3_28'].markers[0],p.south),null);delete f.sections['3_4'].walkGrid;const limited=await V.planKantoRoute10South(f);a.ok(limited);a.deepEqual(limited.south,[]);f.sections['1_81'].markers[1].arrival[1]=56;a.equal(await V.planKantoRoute10South(f),null);
});

test('explicit Lavender continuation retains verified original southern Rock Tunnel reference',()=>{
 const route10=R.routes.get('kanto:route-10'),rock=R.routes.get('kanto:rock-tunnel'),lavender=R.routes.get('kanto:lavender-town'),run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),mark={runId:run.id,areaId:rock.id,at:200,objective:JSON.stringify([rock.id,'guide-action','kanto-rock-tunnel-cross']),kind:'story-action',source:'manual-reviewed-observation',evidence:'Synthetic review'},history=[mark],routes=[rock,route10,lavender],key=JSON.stringify([route10.id,'exits','handoff:'+lavender.id]),hint=C.guideMapLavenderArrivalHint(run,route10,lavender,routes,history,null,key,300);a.ok(hint?.lavenderArrival);a.deepEqual(C.guideMapArrivalReference(run,lavender,routes,history,hint,310),{fromArea:'Route 10',key,navigationOnly:true,lavenderArrival:true});a.equal(C.guideMapLavenderArrivalHint(run,route10,lavender,routes,[],null,key,300),null);
});
test('Lavender north arrival retains original Route10 south boundary and Route8 west approach',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});f.sections['3_28']=room(24,80,[portal('w0',8,19,'1_81',[17,2]),portal('w1',8,57,'1_81',[18,37])]);f.sections['1_81']=room(48,40,[portal('w0',17,2,'3_28',[8,19]),portal('w5',18,37,'3_28',[8,57])]);f.sections['3_4']=room(24,20);f.sections['3_26']=room(72,20);Object.assign(f.directory.names,{'3_28':'Route 10','1_81':'Rock Tunnel · 1F','3_4':'Lavender Town','3_26':'Route 8'});f.directory.groups['Route 10']=['3_28'];f.directory.groups['Rock Tunnel']=['1_81'];f.directory.groups['Lavender Town']=['3_4'];f.directory.groups['Route 8']=['3_26'];const rock=R.read('Rock Tunnel','Kanto'),rockPrior=Q.guideObjectiveDescriptor(rock,JSON.stringify([rock.routeId,'exits','kanto-rock-tunnel-cross']));f.targets={goal:{region:'Kanto',area:'Lavender Town',routeId:'kanto:lavender-town',kind:'boundary-reference',id:'handoff:kanto:route-8',section:'3_4'},rockPrior,prior:null,hasPrior:false,kantoLavenderWest:true};
 const p=await V.planKantoLavenderWest(f);a.ok(p);a.equal(p.x,8);a.equal(p.west.length,20);const walk=V.kantoLavenderWestWalk(f.sections['3_4'],p.x,p.west);a.ok(walk.walk.length>1);a.deepEqual(walk.walk[0],[8.5,.5]);a.deepEqual(walk.walk.at(-1),[.5,walk.z+.5]);delete f.sections['3_26'].walkGrid;const limited=await V.planKantoLavenderWest(f);a.ok(limited);a.deepEqual(limited.west,[]);
});

test('selected Lavender west continuation retains the exact northern road reference',()=>{
 const route10=R.routes.get('kanto:route-10'),rock=R.routes.get('kanto:rock-tunnel'),lavender=R.routes.get('kanto:lavender-town'),route8=R.routes.get('kanto:route-8'),run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),mark={runId:run.id,areaId:rock.id,at:200,objective:JSON.stringify([rock.id,'guide-action','kanto-rock-tunnel-cross']),kind:'story-action',source:'manual-reviewed-observation',evidence:'Synthetic review'},history=[mark],routes=[rock,route10,lavender,route8],key=JSON.stringify([route10.id,'exits','handoff:'+lavender.id]),hint=C.guideMapLavenderArrivalHint(run,route10,lavender,routes,history,null,key,300),west=JSON.stringify([lavender.id,'exits','handoff:'+route8.id]),next=C.guideMapRoute8ArrivalHint(run,lavender,route8,routes,history,hint,west,400);a.ok(next?.route8Arrival);a.deepEqual(C.guideMapArrivalReference(run,route8,routes,history,next,410),{fromArea:'Lavender Town',key:west,navigationOnly:true,route8Arrival:true});a.equal(C.guideMapRoute8ArrivalHint(run,lavender,route8,routes,history,null,west,400),null);
});
test('Route8 east arrival approaches original northwest underground door, not Saffron gate',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});f.sections['3_28']=room(24,80,[portal('w0',8,19,'1_81',[17,2]),portal('w1',8,57,'1_81',[18,37])]);f.sections['1_81']=room(48,40,[portal('w0',17,2,'3_28',[8,19]),portal('w5',18,37,'3_28',[8,57])]);f.sections['3_4']=room(24,20);f.sections['3_26']=room(72,20,[portal('w0',13,4,'1_35',[6,8])]);f.sections['1_35']=room(15,10,[portal('w1',6,8,'3_26',[13,4])]);Object.assign(f.directory.names,{'3_28':'Route 10','1_81':'Rock Tunnel · 1F','3_4':'Lavender Town','3_26':'Route 8','1_35':'Underground Path · East entrance'});f.directory.groups['Route 10']=['3_28'];f.directory.groups['Rock Tunnel']=['1_81'];f.directory.groups['Lavender Town']=['3_4'];f.directory.groups['Route 8']=['3_26'];f.directory.groups['Underground Path'].push('1_35');const rock=R.read('Rock Tunnel','Kanto'),t=R.read('Underground Route 7-8','Kanto'),rockPrior=Q.guideObjectiveDescriptor(rock,JSON.stringify([rock.routeId,'exits','kanto-rock-tunnel-cross'])),tunnelExit=Q.guideObjectiveDescriptor(t,JSON.stringify([t.routeId,'exits','handoff:kanto:route-8']));f.targets={goal:{region:'Kanto',area:'Route 8',routeId:'kanto:route-8',kind:'boundary-reference',id:'handoff:kanto:underground-route-7-8',section:'3_26'},rockPrior,tunnelExit,prior:null,hasPrior:false,kantoRoute8West:true};
 const p=await V.planKantoRoute8West(f);a.ok(p);a.equal(p.z,0);a.equal(p.door.key,'w0');const walk=V.kantoRoute8WestWalk(f.sections['3_26'],p.z,f.sections['3_26'].markers[0]);a.ok(walk.length>1);a.deepEqual(walk[0],[71.5,.5]);f.sections['1_35'].markers[0].arrival[0]=14;a.equal(await V.planKantoRoute8West(f),null);
});

test('west underground exit retains original Route7 doorway and compatible Celadon west boundary',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});f.sections['1_33']=room(15,10,[portal('w1',6,8,'3_25',[7,14])]);f.sections['3_25']=room(24,20,[portal('w0',7,14,'1_33',[6,8])]);f.sections['3_6']=room(60,40);Object.assign(f.directory.names,{'1_33':'Underground Path · West entrance','3_25':'Route 7','3_6':'Celadon City'});f.directory.groups['Underground Path'].push('1_33');f.directory.groups['Route 7']=['3_25'];f.directory.groups['Celadon City']=['3_6'];const t=R.read('Underground Route 7-8','Kanto'),route7Prior=Q.guideObjectiveDescriptor(t,JSON.stringify([t.routeId,'exits','handoff:kanto:route-7']));f.targets={goal:{region:'Kanto',area:'Route 7',routeId:'kanto:route-7',kind:'boundary-reference',id:'handoff:kanto:celadon-city',section:'3_25'},route7Prior,prior:null,hasPrior:false,kantoRoute7Departure:true};const p=await V.planKantoRoute7Departure(f);a.ok(p);a.equal(p.west.length,20);const walk=V.kantoRoute7WestWalk(f.sections['3_25'],f.sections['3_25'].markers[0],p.west);a.ok(walk.walk.length>1);a.deepEqual(walk.walk.at(-1),[.5,walk.z+.5]);delete f.sections['3_6'].walkGrid;const limited=await V.planKantoRoute7Departure(f);a.ok(limited);a.deepEqual(limited.west,[]);f.sections['1_33'].markers[0].arrival[0]=8;a.equal(await V.planKantoRoute7Departure(f),null);
});

test('Celadon return only carries selected original west tunnel exit and Route7 handoff',()=>{
 const t=R.routes.get('kanto:underground-route-7-8'),route7=R.routes.get('kanto:route-7'),city=R.routes.get('kanto:celadon-city'),run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),routes=[t,route7,city],from=JSON.stringify([t.id,'exits','handoff:'+route7.id]),via=C.guideMapArrivalHint(run,t,route7,from,200),key=JSON.stringify([route7.id,'exits','handoff:'+city.id]),hint=C.guideMapCeladonArrivalHint(run,route7,city,routes,[],via,key,300);a.ok(hint?.celadonArrival);a.deepEqual(C.guideMapArrivalReference(run,city,routes,[],hint,310),{fromArea:'Route 7',key,navigationOnly:true,celadonArrival:true});a.equal(C.guideMapCeladonArrivalHint(run,route7,city,routes,[],null,key,300),null);
});
test('Celadon east arrival continues toward exact street Game Corner door, not basement',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});f.sections['1_33']=room(15,10,[portal('w1',6,8,'3_25',[7,14])]);f.sections['3_25']=room(24,20,[portal('w0',7,14,'1_33',[6,8])]);f.sections['3_6']=room(60,40,[portal('w0',34,21,'10_14',[9,13])]);f.sections['10_14']=room(18,15,Array.from({length:3},(_,i)=>portal('w'+i,9+i,13,'3_6',[34,21])));Object.assign(f.directory.names,{'1_33':'Underground Path · West entrance','3_25':'Route 7','3_6':'Celadon City','10_14':'Celadon City · Game Corner'});f.directory.groups['Underground Path'].push('1_33');f.directory.groups['Route 7']=['3_25'];f.directory.groups['Celadon City']=['3_6','10_14'];const t=R.read('Underground Route 7-8','Kanto'),route7Prior=Q.guideObjectiveDescriptor(t,JSON.stringify([t.routeId,'exits','handoff:kanto:route-7']));f.targets={goal:{region:'Kanto',area:'Celadon City',routeId:'kanto:celadon-city',kind:'boundary-reference',id:'handoff:kanto:rocket-game-corner',section:'3_6'},route7Prior,prior:null,hasPrior:false,kantoCeladonCorner:true};const p=await V.planKantoCeladonCorner(f);a.ok(p?.door);a.equal(p.z,24);a.equal(p.door.key,'w0');const walk=V.kantoCeladonCornerWalk(f.sections['3_6'],p.z,f.sections['3_6'].markers[0]);a.ok(walk.length>1);a.deepEqual(walk[0],[59.5,24.5]);f.sections['10_14'].markers.pop();const limited=await V.planKantoCeladonCorner(f);a.ok(limited);a.equal(limited.door,undefined);
});

test('selected street Game Corner entrance gives a collision-supported walk to the original guard south approach',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 const actor=L.regionalMarkerAnnotation('BPRE','10_14',{...L.regionalActorRecords.find(r=>r.section==='10_14'&&r.trainerId==='npc:kanto:rocket-game-corner:team-rocket-grunt-1'),trainerId:357});
 f.sections['3_6']=room(60,40,[portal('w0',34,21,'10_14',[9,13])]);f.sections['10_14']=room(18,15,[...Array.from({length:3},(_,i)=>portal('w'+i,9+i,13,'3_6',[34,21])),actor]);
 Object.assign(f.directory.names,{'3_6':'Celadon City','10_14':'Celadon City · Game Corner'});f.directory.groups['Celadon City']=['3_6','10_14'];
 const r=R.read('Rocket Game Corner','Kanto'),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'trainers','npc:kanto:rocket-game-corner:team-rocket-grunt-1']));f.targets={goal,navigationArrival:'Celadon City',prior:null,hasPrior:false};f.matcher=Q.guideObjectiveMarker;
 const plan=await V.planKantoCornerGrunt(f);a.ok(plan?.walkSupported);a.equal(plan.rooms[0].entry.key,'w0');const walk=V.kantoCornerGruntWalk(f.sections['10_14'],f.sections['10_14'].markers[0],actor);a.deepEqual(walk.at(-1),[11.5,3.5]);f.sections['10_14'].markers.push({type:'object',key:'blocked',x:11,z:3});const limited=await V.planKantoCornerGrunt(f);a.ok(limited);a.equal(limited.walkSupported,false);f.targets.navigationArrival='Route 7';a.equal(await V.planKantoCornerGrunt(f),null);
});

test('Celadon Tea route retains front street entrance and returns to Game Corner instead of skipping the gift',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 const actor=L.regionalMarkerAnnotation('BPRE','10_7',L.regionalActorRecords.find(r=>r.section==='10_7'&&r.giftIds?.includes('tea')));
 f.sections['3_6']=room(60,40,[portal('w0',34,21,'10_14',[9,13]),portal('w3',30,11,'10_7',[12,18])]);f.sections['10_14']=room(18,15,Array.from({length:3},(_,i)=>portal('w'+i,9+i,13,'3_6',[34,21])));f.sections['10_7']=room(15,20,[...Array.from({length:3},(_,i)=>portal('w'+i,11+i,i===1?18:19,'3_6',[30,11])),actor]);
 Object.assign(f.directory.names,{'3_6':'Celadon City','10_14':'Celadon City · Game Corner','10_7':'Celadon City · Condominiums 1F'});f.directory.groups['Celadon City']=['3_6','10_14','10_7'];
 const r=R.read('Celadon City','Kanto'),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'items','tea'])),dest={region:'Kanto',area:'Celadon City',routeId:r.routeId,kind:'boundary-reference',id:'handoff:kanto:rocket-game-corner',section:'3_6'};
 f.targets={goal:dest,prior:goal,hasPrior:true,kantoCeladonTeaReturn:true};f.matcher=Q.guideObjectiveMarker;
 const plan=await V.planKantoCeladonTea(f);a.ok(plan?.walkSupported);a.equal(plan.rooms[0].exit.key,'w1');a.equal(plan.cornerDoor.key,'w0');const walk=V.celadonTeaWalk(f.sections['10_7'],f.sections['10_7'].markers[1],actor);a.deepEqual(walk.at(-1),[2.5,10.5]);f.sections['10_7'].markers[1].arrival[0]=31;a.equal(await V.planKantoCeladonTea(f),null);
 const handoff=C.guideMapStepLocation(R.routes.get(r.routeId),{handoff:R.routes.get('kanto:rocket-game-corner'),advisoryHandoff:true,keys:[]});a.equal(handoff.goal,JSON.stringify([r.routeId,'exits','handoff:kanto:rocket-game-corner']));
});
test('Celadon arrival and Erika-to-Tea transition retain front Gym entrance and never assume Cut clearance',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 const erika=L.regionalMarkerAnnotation('BPRE','10_16',L.regionalActorRecords.find(r=>r.section==='10_16'&&r.trainerId==='npc:kanto:celadon-city:gym-leader-erika')),tea=L.regionalMarkerAnnotation('BPRE','10_7',L.regionalActorRecords.find(r=>r.section==='10_7'&&r.giftIds?.includes('tea')));
 f.sections['3_6']=room(60,40,[portal('w6',11,30,'10_16',[6,18]),portal('w3',30,11,'10_7',[12,18])]);f.sections['10_16']=room(14,20,[...Array.from({length:3},(_,i)=>portal('w'+i,5+i,18,'3_6',[11,30])),erika,...[[8,6,8],[9,3,5],[10,9,6]].map(([i,x,z])=>({type:'object',key:'object'+i,graphics:95,x,z}))]);f.sections['10_7']=room(15,20,[...Array.from({length:3},(_,i)=>portal('w'+i,11+i,i===1?18:19,'3_6',[30,11])),tea]);
 Object.assign(f.directory.names,{'3_6':'Celadon City','10_16':'Celadon City · Gym','10_7':'Celadon City · Condominiums 1F'});f.directory.groups['Celadon City']=['3_6','10_16','10_7'];
 const r=R.read('Celadon City','Kanto'),prior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'trainers','npc:kanto:celadon-city:gym-leader-erika'])),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'items','tea']));
 f.targets={goal,prior,hasPrior:true,kantoCeladonTeaAfterGym:true};f.matcher=Q.guideObjectiveMarker;
 const plan=await V.planKantoCeladonGym(f);a.ok(plan?.walkSupported);a.ok(plan.teaWalkSupported);a.deepEqual(plan.rooms.map(x=>x.section),['10_16','3_6','10_7']);const walk=V.celadonGymLocalWalk(f.sections['10_16'],f.sections['10_16'].markers[1],erika);a.deepEqual(walk.at(-1),[6.5,5.5]);a.ok(!walk.some(([x,z])=>x===6.5&&z===8.5));f.sections['10_16'].markers.pop();const limited=await V.planKantoCeladonGym(f);a.ok(limited);a.equal(limited.walkSupported,false);
});

test('poster after exact prior guard uses conditional one-tile reference, not inferred live clearance',()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 const guard=L.regionalMarkerAnnotation('BPRE','10_14',{...L.regionalActorRecords.find(r=>r.section==='10_14'&&r.trainerId==='npc:kanto:rocket-game-corner:team-rocket-grunt-1'),trainerId:357}), poster=L.regionalMarkerAnnotation('BPRE','10_14',L.regionalActorRecords.find(r=>r.section==='10_14'&&r.npcId==='interaction:kanto:celadon-city:game-corner-poster'));
 const r=R.read('Rocket Game Corner','Kanto'),c=R.read('Celadon City','Kanto'),prior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'trainers','npc:kanto:rocket-game-corner:team-rocket-grunt-1'])),goal=Q.guideObjectiveDescriptor(c,JSON.stringify([c.routeId,'npcs','interaction:kanto:celadon-city:game-corner-poster']));
 Object.assign(f.directory.names,{'3_6':'Celadon City','10_14':'Celadon City · Game Corner'});f.directory.groups['Celadon City']=['3_6','10_14'];
 const map=room(18,15,[guard,poster]),targets={goal,prior,hasPrior:true,originArea:'Rocket Game Corner',originCanonicalArea:'Rocket Game Corner',kantoCornerPoster:true},proof=()=>V.kantoCornerPosterProof('BPRE',f.release,f.directory,targets,map,Q.guideObjectiveMarker);
 a.ok(proof());a.deepEqual(V.kantoCornerPosterWalk(map,proof()),[[11.5,3.5],[11.5,2.5]]);a.deepEqual(map.markers,[guard,poster]);
 map.markers.push({type:'object',key:'other',x:11,z:2});a.equal(V.kantoCornerPosterWalk(map,proof()),null);map.markers.pop();
 targets.hasPrior=false;a.equal(proof(),null);targets.hasPrior=true;targets.lookupOnly=true;a.equal(proof(),null);targets.lookupOnly=false;map.markers.push({...guard});a.equal(proof(),null);
});

test('completed poster retains Game Corner and exact four original Hideout stair pairs without spinner walking',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 const guard=L.regionalMarkerAnnotation('BPRE','10_14',{...L.regionalActorRecords.find(r=>r.section==='10_14'&&r.trainerId==='npc:kanto:rocket-game-corner:team-rocket-grunt-1'),trainerId:357}),poster=L.regionalMarkerAnnotation('BPRE','10_14',L.regionalActorRecords.find(r=>r.section==='10_14'&&r.npcId==='interaction:kanto:celadon-city:game-corner-poster'));
 Object.assign(f.directory.names,{'3_6':'Celadon City','10_14':'Celadon City · Game Corner'});f.directory.groups['Celadon City']=['3_6','10_14'];f.sections['10_14']=room(18,15,[guard,poster]);
 for(const [id,w,h,n] of [['1_42',28,34,1],['1_43',32,22,2],['1_44',22,27,3],['1_45',24,26,4]]){f.directory.names[id]='Rocket Hideout · B'+n+'F';f.sections[id]=room(w,h)}
 f.directory.groups['Rocket Hideout']=['1_42','1_43','1_44','1_45'];
 for(const [from,k,x,z,to,b,u,v] of [['10_14','w3',15,2,'1_42','w0',12,2],['1_42','w1',17,2,'1_43','w1',28,2],['1_43','w0',21,2,'1_44','w0',18,2],['1_44','w1',15,18,'1_45','w0',11,15]]){f.sections[from].markers.push(portal(k,x,z,to,[u,v]));f.sections[to].markers.push(portal(b,u,v,from,[x,z]))}
 const r=R.read('Rocket Game Corner','Kanto'),c=R.read('Celadon City','Kanto'),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'rooms','hideout-lift-key-scene'])),prior=Q.guideObjectiveDescriptor(c,JSON.stringify([c.routeId,'npcs','interaction:kanto:celadon-city:game-corner-poster']));
 f.targets={goal,prior,hasPrior:true,originArea:'Celadon City',originCanonicalArea:'Celadon City',kantoHideoutPosterDeparture:true};f.matcher=Q.guideObjectiveMarker;f.roomMatcher=Q.guideRoomMatch;
 const plan=await V.planKantoHideoutPoster(f);a.ok(plan?.initialWalk);a.deepEqual(plan.rooms.map(x=>[x.section,x.walkSupported]),[['10_14',false],['1_42',true],['1_43',true],['1_44',false],['1_45',false]]);
 f.sections['1_44'].markers[1].arrival[0]=10;const prefix=await V.planKantoHideoutPoster(f);a.ok(prefix.blockedNext);a.deepEqual(prefix.rooms.map(x=>x.section),['10_14','1_42','1_43','1_44']);a.equal(prefix.rooms.at(-1).exit,undefined);f.sections['1_44'].markers[1].arrival[0]=11;f.sections['1_42'].markers[0].arrival[0]=14;const first=await V.planKantoHideoutPoster(f);a.ok(first.blockedNext);a.equal(first.to,'10_14');a.equal(first.initialWalk,false);f.targets.hasPrior=false;a.equal(await V.planKantoHideoutPoster(f),null);
});

test('Lift Key return keeps original B4F northwest stair and reverse prefix separate from dynamic elevator',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 const boss=L.regionalMarkerAnnotation('BPRE','1_45',L.regionalActorRecords.find(r=>r.section==='1_45'&&r.trainerId==='npc:kanto:rocket-game-corner:boss-giovanni-14')),ball={type:'object',key:'object3',x:3,z:2,script:'unresolved',graphics:92};
 for(const [id,w,h,n] of [['1_43',32,22,2],['1_44',22,27,3],['1_45',24,26,4]]){f.directory.names[id]='Rocket Hideout · B'+n+'F';f.sections[id]=room(w,h)}
 f.directory.names['1_46']='Rocket Hideout · Elevator';f.directory.groups['Rocket Hideout']=['1_43','1_44','1_45','1_46'];f.sections['1_45'].markers.push(ball,boss);
 for(const [from,k,x,z,to,b,u,v] of [['1_43','w0',21,2,'1_44','w0',18,2],['1_44','w1',15,18,'1_45','w0',11,15]]){f.sections[from].markers.push(portal(k,x,z,to,[u,v]));f.sections[to].markers.push(portal(b,u,v,from,[x,z]))}
 f.sections['1_43'].markers.push(portal('w3',28,16,'1_46',[2,5]),portal('w4',29,16,'1_46',[2,5]));
 const r=R.read('Rocket Game Corner','Kanto'),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'trainers','npc:kanto:rocket-game-corner:boss-giovanni-14'])),prior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'rooms','hideout-lift-key-scene']));
 f.targets={goal,prior,hasPrior:true,kantoHideoutLiftReturn:true};f.matcher=Q.guideObjectiveMarker;f.roomMatcher=Q.guideRoomMatch;f.appearanceMatcher=Q.guideRoomAppearance;
 const plan=await V.planKantoHideoutLiftReturn(f);a.ok(plan?.initialWalk);a.deepEqual(plan.rooms.map(x=>[x.section,x.walkSupported]),[['1_45',false],['1_44',false],['1_43',false]]);a.deepEqual(plan.liftDoorKeys,['w3','w4']);a.equal(plan.rooms.at(-1).exit,undefined);
 const proof=V.kantoHideoutLiftReturnProof('BPRE',f.release,f.directory,f.targets,f.sections['1_45'],Q.guideObjectiveMarker,Q.guideRoomMatch,Q.guideRoomAppearance);a.deepEqual(V.kantoHideoutKeyReturnWalk(f.sections['1_45'],proof,f.sections['1_45'].markers[2])[0],[3.5,3.5]);
 f.sections['1_43'].markers[2].arrival[0]=1;a.deepEqual((await V.planKantoHideoutLiftReturn(f)).liftDoorKeys,[]);
 f.sections['1_43'].markers[0].arrival[0]=17;const prefix=await V.planKantoHideoutLiftReturn(f);a.ok(prefix.blockedNext);a.equal(prefix.to,'1_44');a.deepEqual(prefix.liftDoorKeys,[]);
 f.targets.hasPrior=false;a.equal(await V.planKantoHideoutLiftReturn(f),null);
});

test('Hideout elevator floor preview requires exact selected entry, controls and manual B4F choice',()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,cells:[{x:0,z:0,w,h}],markers});
 f.directory.names['1_45']='Rocket Hideout · B4F';f.directory.names['1_46']='Rocket Hideout · Elevator';f.directory.groups['Rocket Hideout']=['1_45','1_46'];
 const control={type:'background',key:'background0',x:0,z:2,kind:0,script:'unresolved',role:'Background interaction — role unverified'};
 const car=room(5,7,[control,{type:'warp',key:'w0',x:1,z:5,status:'unresolved'},{type:'warp',key:'w1',x:2,z:5,status:'unresolved'}]),landing=room(24,26,[portal('w1',20,23,'1_46',[2,5]),portal('w2',21,23,'1_46',[2,5])]);
 const journey={kantoHideoutLiftReturn:true,liftDoorKeys:['w3','w4']},entry={from:'1_43',marker:portal('w3',28,16,'1_46',[2,5])};
 a.equal(V.kantoHideoutLiftControl(car,f.directory,journey,entry,Q.nativeServiceReference),control);
 a.equal(V.kantoHideoutLiftControl(car,f.directory,journey,null,Q.nativeServiceReference),null);entry.marker.x=29;a.equal(V.kantoHideoutLiftControl(car,f.directory,journey,entry,Q.nativeServiceReference),null);
 car.markers[1].status='linked';entry.marker.x=28;a.equal(V.kantoHideoutLiftControl(car,f.directory,journey,entry,Q.nativeServiceReference),null);
 a.equal(V.kantoHideoutLiftLanding(landing,f.directory,journey,null),null);a.equal(V.kantoHideoutLiftLanding(landing,f.directory,journey,{from:'1_46',hideoutFloorSelection:'B2F'}),null);a.equal(V.kantoHideoutLiftLanding(landing,f.directory,journey,{from:'1_46',hideoutFloorSelection:'B4F'}),landing.markers[0]);
 landing.markers[1].arrival[0]=1;a.equal(V.kantoHideoutLiftLanding(landing,f.directory,journey,{from:'1_46',hideoutFloorSelection:'B4F'}),null);
});

test('Hideout door guard route stays south until explicit review; never modifies original barrier',()=>{
 const f=fixture(),r=R.read('Rocket Game Corner','Kanto'),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'trainers','npc:kanto:rocket-game-corner:boss-giovanni-14'])),targets={goal,kantoHideoutLiftReturn:true,hasPrior:true};
 const records=L.regionalActorRecords.filter(r=>r.section==='1_45'&&['object0','object4','object5'].includes(r.key)),markers=records.map(r=>L.regionalMarkerAnnotation('BPRE','1_45',r)),landing=portal('w1',20,23,'1_46',[2,5]);
 const section={bounds:[0,0,24,26],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(24*26,3).toString('base64'),cells:[{x:0,z:0,w:24,h:26}],markers:[...markers,landing,portal('w2',21,23,'1_46',[2,5])]};
 const proof=V.kantoHideoutGuardProof(section,targets,Q.guideObjectiveMarker);a.ok(proof);const approach=V.kantoHideoutGuardApproach(section,proof,landing);a.ok(approach);a.deepEqual(approach.walk[0],[20.5,22.5]);a.ok(approach.walk.every(p=>p[1]>=15.5));
 const before=section.walkGrid,after=V.kantoHideoutAfterGuardsWalk(section,proof);a.ok(after);a.deepEqual(after.walk.at(-1),[19.5,5.5]);a.ok(after.walk.some(p=>(p[0]===17.5||p[0]===18.5)&&p[1]===12.5));a.equal(section.walkGrid,before);
 const grid=Buffer.from(before,'base64');for(const x of [17,18])for(const z of [12,13])grid[z*24+x]=0;section.walkGrid=grid.toString('base64');a.equal(V.kantoHideoutAfterGuardsWalk(section,proof),null);a.ok(V.kantoHideoutGuardApproach(section,proof,landing));
 section.markers.push({...proof.guards[0]});a.equal(V.kantoHideoutGuardProof(section,targets,Q.guideObjectiveMarker),null);
});

test('Silph Scope distinct post-Giovanni mark retains original same adjacent turn only with clear tile',()=>{
 const f=fixture(),r=R.read('Rocket Game Corner','Kanto'),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'rooms','hideout-scope'])),prior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'trainers','npc:kanto:rocket-game-corner:boss-giovanni-14']));
 f.directory.names['1_45']='Rocket Hideout · B4F';f.directory.groups['Rocket Hideout']=['1_45'];
 const boss=L.regionalMarkerAnnotation('BPRE','1_45',L.regionalActorRecords.find(r=>r.section==='1_45'&&r.trainerId==='npc:kanto:rocket-game-corner:boss-giovanni-14')),scope={type:'object',key:'object1',x:20,z:5,graphics:92,script:'unresolved'};
 const section={bounds:[0,0,24,26],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(24*26,3).toString('base64'),cells:[{x:0,z:0,w:24,h:26}],markers:[boss,scope]};
 const targets={goal,prior,kantoHideoutScope:true,hasPrior:true},proof=()=>V.kantoHideoutScopeProof('BPRE',f.release,f.directory,targets,section,Q.guideObjectiveMarker,Q.guideRoomMatch,Q.guideRoomAppearance);
 a.equal(proof()?.scope,scope);a.equal(proof()?.turn,true);
 section.markers.push({type:'object',key:'other',x:19,z:5});a.equal(proof()?.turn,false);section.markers.pop();
 const grid=Buffer.from(section.walkGrid,'base64');grid[5*24+19]=0;section.walkGrid=grid.toString('base64');a.equal(proof()?.turn,false);
 targets.hasPrior=false;a.equal(proof(),null);targets.hasPrior=true;section.markers.push({...scope});a.equal(proof(),null);
});

test('Scope street handoff starts in original B4F and conditionally returns through barrier to elevator',async()=>{
 const f=fixture(),r=R.read('Rocket Game Corner','Kanto'),prior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'rooms','hideout-scope'])),goal={region:'Kanto',area:'Rocket Game Corner',routeId:r.routeId,kind:'boundary-reference',id:'handoff:kanto:celadon-city',section:'1_45'};
 f.directory.names['1_45']='Rocket Hideout · B4F';f.directory.names['1_46']='Rocket Hideout · Elevator';f.directory.groups['Rocket Hideout']=['1_45','1_46'];
 const boss=L.regionalMarkerAnnotation('BPRE','1_45',L.regionalActorRecords.find(r=>r.section==='1_45'&&r.trainerId==='npc:kanto:rocket-game-corner:boss-giovanni-14')),scope={type:'object',key:'object1',x:20,z:5,graphics:92,script:'unresolved'};
 const section={bounds:[0,0,24,26],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(24*26,3).toString('base64'),cells:[{x:0,z:0,w:24,h:26}],markers:[boss,scope,portal('w1',20,23,'1_46',[2,5]),portal('w2',21,23,'1_46',[2,5])]};
 f.sections['1_45']=section;f.targets={goal,prior,kantoHideoutScopeDeparture:true,hasPrior:true};f.roomMatcher=Q.guideRoomMatch;f.appearanceMatcher=Q.guideRoomAppearance;
 const plan=await V.planKantoHideoutScopeDeparture(f);a.ok(plan?.initialWalk);a.equal(plan.from,'1_45');a.deepEqual(plan.liftDoorKeys,['w1','w2']);a.equal(plan.rooms[0].exit,undefined);
 const proof=V.kantoHideoutScopeDepartureProof('BPRE',f.release,f.directory,f.targets,section,Q.guideRoomMatch,Q.guideRoomAppearance);const doors=V.kantoHideoutB4LiftDoors(section,f.directory),walk=V.kantoHideoutScopeReturnWalk(section,proof,doors);a.deepEqual(walk[0],[19.5,5.5]);a.deepEqual(walk.at(-1),[20.5,22.5]);
 const grid=Buffer.from(section.walkGrid,'base64');for(const x of [17,18])for(const z of [12,13])grid[z*24+x]=0;section.walkGrid=grid.toString('base64');a.equal((await V.planKantoHideoutScopeDeparture(f)).initialWalk,false);
 section.markers[3].arrival[0]=1;a.deepEqual((await V.planKantoHideoutScopeDeparture(f)).liftDoorKeys,[]);f.targets.hasPrior=false;a.equal(await V.planKantoHideoutScopeDeparture(f),null);
});

test('Scope return manual B1F arrival and reciprocal street route remain separate from dynamic lift',()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'1_42':'Rocket Hideout · B1F','1_45':'Rocket Hideout · B4F','1_46':'Rocket Hideout · Elevator','10_14':'Celadon City · Game Corner'});f.directory.groups['Rocket Hideout']=['1_42','1_45','1_46'];f.directory.groups['Celadon City']=['10_14'];
 const control={type:'background',key:'background0',x:0,z:2,kind:0,script:'unresolved',role:'Background interaction — role unverified'},car=room(5,7,[control,{type:'warp',key:'w0',x:1,z:5,status:'unresolved'},{type:'warp',key:'w1',x:2,z:5,status:'unresolved'}]);
 const b1=room(28,34,[portal('w0',12,2,'10_14',[15,2]),...Array.from({length:3},(_,i)=>portal('w'+(3+i),23+i,25,'1_46',[2,5]))]),corner=room(18,15,[portal('w3',15,2,'1_42',[12,2])]),journey={kantoHideoutScopeDeparture:true,liftDoorKeys:['w1','w2']};
 a.equal(V.kantoHideoutLiftControl(car,f.directory,journey,{from:'1_45',marker:portal('w1',20,23,'1_46',[2,5])},Q.nativeServiceReference),control);
 a.equal(V.kantoHideoutLiftControl(car,f.directory,journey,{from:'1_43',marker:portal('w3',28,16,'1_46',[2,5])},Q.nativeServiceReference),null);
 a.equal(V.kantoHideoutB1Landing(b1,f.directory,journey,null),null);const landing=V.kantoHideoutB1Landing(b1,f.directory,journey,{from:'1_46',hideoutFloorSelection:'B1F'});a.equal(landing,b1.markers[2]);
 const pair=V.kantoHideoutB1ExitPair(b1,corner,f.directory);a.ok(pair);const walk=V.kantoHideoutB1ExitWalk(b1,landing,pair[0]);a.deepEqual(walk[0],[24.5,24.5]);
 corner.markers[0].arrival[0]=11;a.equal(V.kantoHideoutB1ExitPair(b1,corner,f.directory),null);b1.markers[3].arrival[0]=1;a.equal(V.kantoHideoutB1Landing(b1,f.directory,journey,{from:'1_46',hideoutFloorSelection:'B1F'}),null);
});

test('selected post-Hideout Celadon return keeps original street entrance and compatible Route7 east boundary',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_6':'Celadon City','10_14':'Celadon City · Game Corner','3_25':'Route 7','1_45':'Rocket Hideout · B4F'});f.directory.groups['Celadon City']=['3_6','10_14'];f.directory.groups['Route 7']=['3_25'];f.directory.groups['Rocket Hideout']=['1_45'];
 f.sections['3_6']=room(60,40,[portal('w0',34,21,'10_14',[9,13])]);f.sections['10_14']=room(18,15,Array.from({length:3},(_,i)=>portal('w'+i,9+i,13,'3_6',[34,21])));f.sections['3_25']=room(24,20);
 const r=R.read('Rocket Game Corner','Kanto'),scopeRef=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'rooms','hideout-scope']));
 f.targets={goal:{region:'Kanto',area:'Celadon City',routeId:'kanto:celadon-city',kind:'boundary-reference',id:'handoff:kanto:route-7',section:'3_6'},prior:null,hasPrior:true,kantoCeladonEastReturn:true,scopeRef};f.roomMatcher=Q.guideRoomMatch;
 const plan=await V.planKantoCeladonEastReturn(f);a.equal(plan.entry.key,'w0');a.deepEqual(plan.east,Array.from({length:20},(_,i)=>i+10));const next=V.kantoCeladonEastReturnWalk(f.sections['3_6'],f.sections['3_6'].markers[0],plan.east);a.ok(next.walk.length>1);a.deepEqual(next.walk.at(-1),[59.5,next.z+.5]);
 f.sections['3_25'].walkGrid=Buffer.alloc(24*20,0).toString('base64');a.deepEqual((await V.planKantoCeladonEastReturn(f)).east,[]);f.sections['10_14'].markers[2].arrival[0]=35;a.equal(await V.planKantoCeladonEastReturn(f),null);f.targets.hasPrior=false;a.equal(await V.planKantoCeladonEastReturn(f),null);
});

test('post-Scope selected Route7 arrival carries original street and exact southern tunnel entrance',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_6':'Celadon City','10_14':'Celadon City · Game Corner','3_25':'Route 7','1_33':'Underground Path · West entrance','1_45':'Rocket Hideout · B4F'});f.directory.groups['Celadon City']=['3_6','10_14'];f.directory.groups['Route 7']=['3_25'];f.directory.groups['Rocket Hideout']=['1_45'];f.directory.groups['Underground Path'].push('1_33');
 f.sections['3_6']=room(60,40,[portal('w0',34,21,'10_14',[9,13])]);f.sections['10_14']=room(18,15,Array.from({length:3},(_,i)=>portal('w'+i,9+i,13,'3_6',[34,21])));f.sections['3_25']=room(24,20,[portal('w0',7,14,'1_33',[6,8])]);f.sections['1_33']=room(15,10,[portal('w1',6,8,'3_25',[7,14])]);
 const r=R.read('Rocket Game Corner','Kanto'),scopeRef=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'rooms','hideout-scope']));
 f.targets={goal:{region:'Kanto',area:'Route 7',routeId:'kanto:route-7',kind:'boundary-reference',id:'handoff:kanto:underground-route-7-8',section:'3_25'},prior:null,hasPrior:false,kantoRoute7EastArrival:true,scopeRef};f.roomMatcher=Q.guideRoomMatch;f.warpMatcher=Q.guideWarpMarker;
 const plan=await V.planKantoRoute7EastArrival(f);a.ok(plan?.door);a.equal(plan.door.key,'w0');const walk=V.kantoRoute7EastArrivalWalk(f.sections['3_25'],plan.z,f.sections['3_25'].markers[0]);a.deepEqual(walk[0],[.5,plan.z+.5]);f.sections['1_33'].markers[0].arrival[0]=8;const limited=await V.planKantoRoute7EastArrival(f);a.ok(limited);a.equal(limited.door,null);
 const hideout=R.routes.get('kanto:rocket-game-corner'),city=R.routes.get('kanto:celadon-city'),route7=R.routes.get('kanto:route-7'),run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),routes=[hideout,city,route7],mark={runId:run.id,areaId:hideout.id,objective:JSON.stringify([hideout.id,'items','silph-scope-18']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'manual',at:200},via=C.guideMapNavigationHint(run,hideout,city,JSON.stringify([hideout.id,'exits','handoff:'+city.id]),250),key=JSON.stringify([city.id,'exits','handoff:'+route7.id]);
 const hint=C.guideMapRoute7EastArrivalHint(run,city,route7,routes,[mark],via,key,300);a.ok(hint?.route7EastArrival);a.deepEqual(C.guideMapArrivalReference(run,route7,routes,[mark],hint,310),{fromArea:'Celadon City',key,navigationOnly:true,route7EastArrival:true});a.equal(C.guideMapRoute7EastArrivalHint(run,city,route7,routes,[],via,key,300),null);
});

test('selected east Underground exit retains exact Route8 doorway and compatible Lavender boundary',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_4':'Lavender Town','3_26':'Route 8','1_35':'Underground Path · East entrance'});f.directory.groups['Lavender Town']=['3_4'];f.directory.groups['Route 8']=['3_26'];f.directory.groups['Underground Path'].push('1_35');
 f.sections['3_4']=room(24,20);f.sections['3_26']=room(72,20,[portal('w0',13,4,'1_35',[6,8])]);f.sections['1_35']=room(15,10,[portal('w1',6,8,'3_26',[13,4])]);
 const r=R.read('Underground Route 7-8','Kanto'),tunnelExit=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'exits','handoff:kanto:route-8']));
 f.targets={goal:{region:'Kanto',area:'Route 8',routeId:'kanto:route-8',kind:'boundary-reference',id:'handoff:kanto:lavender-town',section:'3_26'},prior:null,hasPrior:false,kantoRoute8EastReturn:true,tunnelExit};
 const plan=await V.planKantoRoute8EastReturn(f);a.equal(plan.entry.key,'w0');a.equal(plan.east.length,20);const next=V.kantoRoute8EastReturnWalk(f.sections['3_26'],f.sections['3_26'].markers[0],plan.east);a.deepEqual(next.walk.at(-1),[71.5,next.z+.5]);f.sections['3_4'].walkGrid=Buffer.alloc(24*20,0).toString('base64');a.deepEqual((await V.planKantoRoute8EastReturn(f)).east,[]);f.sections['1_35'].markers[0].arrival[0]=14;a.equal(await V.planKantoRoute8EastReturn(f),null);
});

test('post-Scope selected Lavender return preserves east tunnel departure and original Tower doorway',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_4':'Lavender Town','3_26':'Route 8','1_35':'Underground Path · East entrance','1_88':'Pokémon Tower · 1F'});f.directory.groups['Lavender Town']=['3_4'];f.directory.groups['Route 8']=['3_26'];f.directory.groups['Underground Path'].push('1_35');f.directory.groups['Pokémon Tower']=['1_88'];
 f.sections['3_4']=room(24,20,[portal('w0',18,6,'1_88',[11,18])]);f.sections['1_88']=room(24,20,[portal('w0',10,19,'3_4',[18,6]),portal('w1',11,18,'3_4',[18,6]),portal('w2',12,19,'3_4',[18,6])]);f.sections['3_26']=room(72,20,[portal('w0',13,4,'1_35',[6,8])]);f.sections['1_35']=room(15,10,[portal('w1',6,8,'3_26',[13,4])]);
 const r=R.read('Underground Route 7-8','Kanto'),tunnelExit=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'exits','handoff:kanto:route-8']));
 f.targets={goal:{region:'Kanto',area:'Lavender Town',routeId:'kanto:lavender-town',kind:'boundary-reference',id:'handoff:kanto:pokemon-tower',section:'3_4'},prior:null,hasPrior:false,kantoLavenderTowerArrival:true,tunnelExit};
 const p=await V.planKantoLavenderTowerArrival(f);a.ok(p?.door);const walk=V.kantoLavenderTowerWalk(f.sections['3_4'],p.z,f.sections['3_4'].markers[0]);a.deepEqual(walk[0],[.5,p.z+.5]);f.sections['1_88'].markers[2].arrival[0]=19;const limited=await V.planKantoLavenderTowerArrival(f);a.ok(limited);a.equal(limited.door,null);
 const hideout=R.routes.get('kanto:rocket-game-corner'),tunnel=R.routes.get('kanto:underground-route-7-8'),route8=R.routes.get('kanto:route-8'),town=R.routes.get('kanto:lavender-town'),run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),routes=[hideout,tunnel,route8,town],mark={runId:run.id,areaId:hideout.id,objective:JSON.stringify([hideout.id,'items','silph-scope-18']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'manual',at:200},via=C.guideMapArrivalHint(run,tunnel,route8,JSON.stringify([tunnel.id,'exits','handoff:'+route8.id]),250),key=JSON.stringify([route8.id,'exits','handoff:'+town.id]);
 const hint=C.guideMapLavenderTowerArrivalHint(run,route8,town,routes,[mark],via,key,300);a.ok(hint?.lavenderTowerArrival);a.deepEqual(C.guideMapArrivalReference(run,town,routes,[mark],hint,310),{fromArea:'Route 8',key,navigationOnly:true,lavenderTowerArrival:true});a.equal(C.guideMapLavenderTowerArrivalHint(run,route8,town,routes,[],via,key,300),null);
});

test('selected Tower entry starts at 1F and uses exact original Gary encounter trigger references',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_4':'Lavender Town','1_88':'Pokémon Tower · 1F','1_89':'Pokémon Tower · 2F'});f.directory.groups['Lavender Town']=['3_4'];f.directory.groups['Pokémon Tower']=['1_88','1_89'];
 f.sections['3_4']=room(24,20,[portal('w0',18,6,'1_88',[11,18])]);f.sections['1_88']=room(24,20,[portal('w0',10,19,'3_4',[18,6]),portal('w1',11,18,'3_4',[18,6]),portal('w2',12,19,'3_4',[18,6]),portal('w3',18,9,'1_89',[18,10])]);const actor=L.regionalMarkerAnnotation('BPRE','1_89',L.regionalActorRecords.find(r=>r.section==='1_89'&&r.trainerId==='npc:kanto:pokemon-tower:rival-gary-area'));f.sections['1_89']=room(24,20,[portal('w1',18,10,'1_88',[18,9]),actor]);
 const r=R.read('Pokémon Tower','Kanto'),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'rooms','tower-gary-scene']));f.targets={goal,prior:null,hasPrior:false,kantoTowerGaryArrival:true,navigationArrival:'Lavender Town'};f.roomMatcher=Q.guideRoomMatch;
 const plan=await V.planKantoTowerGaryArrival(f);a.equal(plan.from,'1_88');a.equal(plan.to,'1_89');a.ok(plan.rooms[0].walkSupported);
 const tiles=V.kantoTowerGaryTriggerProof(f.sections['1_89'],goal,f.sections['1_89'].markers[0],f.directory,Q.guideRoomAppearance);a.deepEqual(tiles,[[17,5],[16,6]]);const walk=V.kantoTowerGaryTriggerWalk(f.sections['1_89'],f.sections['1_89'].markers[0],tiles);a.ok(walk?.length>1);a.ok(tiles.some(([x,z])=>JSON.stringify(walk.at(-1))===JSON.stringify([x+.5,z+.5])));
 f.sections['1_89'].markers.push({type:'object',key:'blocked',x:17,z:5});a.equal(V.kantoTowerGaryTriggerProof(f.sections['1_89'],goal,f.sections['1_89'].markers[0],f.directory,Q.guideRoomAppearance),null);
 f.sections['1_89'].markers[0].arrival[0]=17;const prefix=await V.planKantoTowerGaryArrival(f);a.ok(prefix.blockedNext);a.equal(prefix.to,'1_88');a.equal(prefix.rooms[0].exit,undefined);
});

test('Gary completion retains exact original ascent through 6F ghost triggers and never infers 7F access',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});f.directory.groups['Pokémon Tower']=[];
 for(let i=0;i<6;i++){const id='1_'+(89+i);f.directory.names[id]='Pokémon Tower · '+(i+2)+'F';f.directory.groups['Pokémon Tower'].push(id);f.sections[id]=room(24,20)}
 const actor=L.regionalMarkerAnnotation('BPRE','1_89',L.regionalActorRecords.find(r=>r.section==='1_89'&&r.trainerId==='npc:kanto:pokemon-tower:rival-gary-area'));f.sections['1_89'].markers.push(actor);
 for(let i=0;i<4;i++){const from='1_'+(89+i),to='1_'+(90+i),k='w'+(i%2),x=i%2?18:4;f.sections[from].markers.push(portal(k,x,10,to,[x,10]));f.sections[to].markers.push(portal(k,x,10,from,[x,10]))}f.sections['1_93'].markers.push(portal('w0',11,16,'1_94',[11,16]));f.sections['1_94'].markers.push(portal('w0',11,16,'1_93',[11,16]));
 const r=R.read('Pokémon Tower','Kanto'),prior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'rooms','tower-gary-scene'])),ghostExit=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'exits','tower-ghost']));
 f.targets={goal:{region:'Kanto',area:'Pokémon Tower',routeId:r.routeId,kind:'boundary-reference',id:'tower-ghost',section:'1_93'},prior,hasPrior:true,kantoTowerGhostAscent:true,ghostExit};f.roomMatcher=Q.guideRoomMatch;f.appearanceMatcher=Q.guideRoomAppearance;
 const plan=await V.planKantoTowerGhostAscent(f);a.ok(plan.initialWalk);a.equal(plan.to,'1_93');a.deepEqual(plan.rooms.map(r=>r.section),['1_89','1_90','1_91','1_92','1_93']);a.equal(plan.rooms.at(-1).exit,undefined);
 const entry=f.sections['1_93'].markers.find(m=>m.key==='w1'),tiles=V.kantoTowerGhostProof(f.sections['1_93'],f.targets,entry,f.directory,Q.guideWarpMarker),walk=V.kantoTowerGhostWalk(f.sections['1_93'],entry,tiles);a.deepEqual(tiles,[[11,15],[12,16]]);a.ok(walk?.length>1);a.ok(tiles.some(([x,z])=>JSON.stringify(walk.at(-1))===JSON.stringify([x+.5,z+.5])));
 f.sections['1_93'].markers.push({type:'object',key:'blocked',x:12,z:16});a.equal(V.kantoTowerGhostProof(f.sections['1_93'],f.targets,entry,f.directory,Q.guideWarpMarker),null);
 f.sections['1_92'].markers.find(m=>m.key==='w1').arrival[0]=17;const prefix=await V.planKantoTowerGhostAscent(f);a.ok(prefix.blockedNext);a.equal(prefix.to,'1_92');a.equal(prefix.rooms.at(-1).exit,undefined);
});


test('Explicit ghost completion retains 6F, opens exact reciprocal 7F stair then approaches original first guard sightline',async()=>{
 const f=fixture(),room=(markers=[])=>({bounds:[0,0,24,20],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(24*20,3).toString('base64'),cells:[{x:0,z:0,w:24,h:20}],markers});
 Object.assign(f.directory.names,{'1_93':'Pokémon Tower · 6F','1_94':'Pokémon Tower · 7F'});f.directory.groups['Pokémon Tower']=['1_93','1_94'];
 const first=L.regionalMarkerAnnotation('BPRE','1_94',L.regionalActorRecords.find(r=>r.section==='1_94'&&r.key==='object1'));
 f.sections['1_93']=room([portal('w0',11,16,'1_94',[11,16])]);f.sections['1_94']=room([portal('w0',11,16,'1_93',[11,16]),first]);
 const r=R.read('Pokémon Tower','Kanto'),prior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'exits','tower-ghost'])),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'trainers','npc:kanto:pokemon-tower:team-rocket-grunt-1-7f']));
 f.targets={goal,prior,hasPrior:true,kantoTowerGuardArrival:true};
 const plan=await V.planKantoTowerGuardArrival(f);a.equal(plan.from,'1_93');a.equal(plan.to,'1_94');a.equal(plan.rooms[0].walkSupported,false);a.equal(plan.rooms[0].next,'1_94');a.equal(plan.rooms[1].walkSupported,false);
 const seven=f.sections['1_94'],entry=seven.markers[0],tiles=V.kantoTowerFirstGuardProof(seven,goal,entry,f.directory,Q.guideObjectiveMarker);a.deepEqual(tiles,[[10,10],[11,10],[12,10],[13,10]]);const walk=V.kantoTowerFirstGuardWalk(seven,entry,tiles);a.ok(walk?.length>1);a.ok(tiles.some(([x,z])=>JSON.stringify(walk.at(-1))===JSON.stringify([x+.5,z+.5])));
 const noGrid={...seven};delete noGrid.walkGrid;a.equal(V.kantoTowerFirstGuardWalk(noGrid,entry,tiles),null);
 seven.markers.push({type:'object',key:'blocked',x:11,z:10});a.equal(V.kantoTowerFirstGuardProof(seven,goal,entry,f.directory,Q.guideObjectiveMarker),null);seven.markers.pop();first.x=8;a.equal(V.kantoTowerFirstGuardProof(seven,goal,entry,f.directory,Q.guideObjectiveMarker),null);first.x=9;
 a.equal(await V.planKantoTowerGuardArrival({...f,targets:{...f.targets,hasPrior:false}}),null);
 a.equal(await V.planKantoTowerGuardArrival({...f,targets:{...f.targets,goal:{...goal,id:'npc:kanto:pokemon-tower:team-rocket-grunt-2-7f'}}}),null);
 entry.arrival[0]=10;const prefix=await V.planKantoTowerGuardArrival(f);a.equal(prefix.from,'1_93');a.equal(prefix.to,'1_93');a.equal(prefix.blockedNext,true);a.equal(prefix.rooms[0].exit,undefined);
});


test('Second and third 7F guard reference starts at the preceding conditional Guide endpoint, not an assumed battle tile',async()=>{
 const f=fixture(),room=(markers=[])=>({bounds:[0,0,24,20],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(24*20,3).toString('base64'),cells:[{x:0,z:0,w:24,h:20}],markers});
 Object.assign(f.directory.names,{'1_93':'Pokémon Tower · 6F','1_94':'Pokémon Tower · 7F'});f.directory.groups['Pokémon Tower']=['1_93','1_94'];
 const actors=L.regionalActorRecords.filter(r=>r.section==='1_94').map(r=>L.regionalMarkerAnnotation('BPRE','1_94',r));f.sections['1_93']=room([portal('w0',11,16,'1_94',[11,16])]);f.sections['1_94']=room([portal('w0',11,16,'1_93',[11,16]),...actors]);
 const r=R.read('Pokémon Tower','Kanto'),towerGuards=[1,2,3].map(n=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'trainers','npc:kanto:pokemon-tower:team-rocket-grunt-'+n+'-7f'])));
 const seven=f.sections['1_94'],entry=seven.markers[0],first=V.kantoTowerFirstGuardProof(seven,towerGuards[0],entry,f.directory,Q.guideObjectiveMarker);let walk=V.kantoTowerFirstGuardWalk(seven,entry,first);
 for(let i=1;i<3;i++){
  f.targets={goal:towerGuards[i],prior:towerGuards[i-1],towerGuards,hasPrior:true,kantoTowerGuardContinuation:true};const plan=await V.planKantoTowerGuardContinuation(f);a.equal(plan.from,'1_94');a.equal(plan.to,'1_94');a.equal(plan.guardIndex,i);a.equal(plan.rooms.length,1);
  const proof=V.kantoTowerGuardContinuationProof(seven,f.targets,entry,f.directory,i,Q.guideObjectiveMarker);a.equal(proof.tiles.length,4);a.ok(proof.walk?.length>1);a.deepEqual(proof.walk[0],walk.at(-1));a.deepEqual(proof.start,walk.at(-1).map(x=>x-.5));walk=proof.walk;
  a.equal(V.kantoTowerGuardContinuationProof({...seven,walkGrid:undefined},f.targets,entry,f.directory,i,Q.guideObjectiveMarker).walk,null);a.equal(V.kantoTowerGuardContinuationProof(seven,f.targets,null,f.directory,i,Q.guideObjectiveMarker).walk,null);
  a.equal(await V.planKantoTowerGuardContinuation({...f,targets:{...f.targets,prior:f.targets.goal}}),null);
 }
 actors[0].x=8;const missingPrior=V.kantoTowerGuardContinuationProof(seven,f.targets,entry,f.directory,2,Q.guideObjectiveMarker);a.equal(missingPrior.walk,null);a.equal(missingPrior.tiles.length,4);
});


test('Fuji uses an explicit 7F dialogue reference and a separate original scripted house arrival, never a walking line between maps',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'1_93':'Pokémon Tower · 6F','1_94':'Pokémon Tower · 7F','3_4':'Lavender Town','8_2':'Lavender Town · Volunteer Pokémon house'});f.directory.groups['Pokémon Tower']=['1_93','1_94'];f.directory.groups['Lavender Town']=['3_4','8_2'];
 const guards=L.regionalActorRecords.filter(r=>r.section==='1_94').map(r=>L.regionalMarkerAnnotation('BPRE','1_94',r)),fuji={key:'object0',type:'object',script:'unresolved',graphics:78,x:11,z:4,role:'Native object — role unverified'};
 f.sections['1_93']=room(24,20,[portal('w0',11,16,'1_94',[11,16])]);f.sections['1_94']=room(24,20,[portal('w0',11,16,'1_93',[11,16]),...guards,fuji]);
 const r=R.read('Pokémon Tower','Kanto'),towerGuards=[1,2,3].map(n=>Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'trainers','npc:kanto:pokemon-tower:team-rocket-grunt-'+n+'-7f']))),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'rooms','tower-fuji-rescue-scene']));
 f.targets={goal,prior:towerGuards[2],towerGuards,hasPrior:true,kantoTowerFujiDeparture:true};
 const departure=await V.planKantoTowerFujiDeparture({...f,roomMatcher:Q.guideRoomMatch});a.equal(departure.from,'1_94');a.equal(departure.to,'1_94');a.equal(departure.rooms.length,1);
 const proof=V.kantoTowerFujiDepartureProof(f.sections['1_94'],f.targets,f.sections['1_94'].markers[0],f.directory,Q.guideObjectiveMarker,Q.guideRoomAppearance);a.ok(proof.walk?.length>1);a.deepEqual(proof.walk.at(-1),[11.5,5.5]);a.equal(V.kantoTowerFujiDepartureProof(f.sections['1_94'],f.targets,null,f.directory,Q.guideObjectiveMarker,Q.guideRoomAppearance).walk,null);
 f.sections['3_4']=room(24,20,[portal('w2',10,11,'8_2',[4,7])]);const house=room(12,9,[0,1,2].map(i=>portal('w'+i,i+3,7,'3_4',[10,11])));house.markers.push(L.regionalMarkerAnnotation('BPRE','8_2',L.regionalActorRecords.find(r=>r.section==='8_2'&&r.key==='object0')));f.sections['8_2']=house;
 const lavender=R.read('Lavender Town','Kanto'),reward=Q.guideObjectiveDescriptor(lavender,JSON.stringify([lavender.routeId,'items','poke-flute']));f.targets={goal:reward,prior:null,hasPrior:false,kantoTowerFujiHouse:true,fujiRoom:goal};
 const plan=await V.planKantoTowerFujiHouse({...f,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance});a.equal(plan.from,'8_2');a.equal(plan.to,'8_2');a.equal(plan.rooms.length,1);a.equal(plan.originalEntry.key,'w1');const walk=V.kantoTowerFujiHouseWalk(house,reward,house.markers[1],Q.guideObjectiveMarker);a.deepEqual(walk[0],[4.5,6.5]);a.deepEqual(walk.at(-1),[3.5,4.5]);a.equal(V.kantoTowerFujiHouseWalk({...house,walkGrid:undefined},reward,house.markers[1],Q.guideObjectiveMarker),null);
 fuji.x=10;const missing=await V.planKantoTowerFujiHouse({...f,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance});a.equal(missing.originalEntry,undefined);a.equal(missing.from,'8_2');
});

test('Only three unique chronological manually reviewed Tower guard victories retain selected Fuji house reference',()=>{
 const tower=R.routes.get('kanto:pokemon-tower'),lavender=R.routes.get('kanto:lavender-town'),routes=[tower,lavender],run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),key=JSON.stringify([tower.id,'exits','handoff:'+lavender.id]),hint=C.guideMapNavigationHint(run,tower,lavender,key,400),history=[1,2,3].map((n,i)=>({runId:run.id,areaId:tower.id,objective:JSON.stringify([tower.id,'trainers','npc:kanto:pokemon-tower:team-rocket-grunt-'+n+'-7f']),kind:'trainer-victory',source:'manual-reviewed-observation',evidence:'Synthetic reviewed victory',at:200+i}));
 a.ok(hint);a.deepEqual(C.guideMapArrivalReference(run,lavender,routes,history,hint,410),{fromArea:'Pokémon Tower',key,navigationOnly:true,towerFujiArrival:true});
 for(const bad of [history.slice(1),[...history,history[0]],[history[0],{...history[1],at:205},history[2]],[history[0],history[1],{...history[2],source:'unreviewed'}],[...history,{...history[0],objective:'other',at:300}]]){
  a.notEqual(C.guideMapArrivalReference(run,lavender,routes,bad,hint,410)?.towerFujiArrival,true);
 }
 a.equal(C.guideMapArrivalReference(run,lavender,routes,history,null,410),null);
});


test('Explicit Flute receipt preserves house exit and compatible zero-offset Route 12 south boundary',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_4':'Lavender Town','8_2':'Lavender Town · Volunteer Pokémon house','3_30':'Route 12'});f.directory.groups['Lavender Town']=['3_4','8_2'];f.directory.groups['Route 12']=['3_30'];
 f.sections['3_4']=room(24,20,[portal('w2',10,11,'8_2',[4,7])]);f.sections['3_30']=room(24,120);const house=f.sections['8_2']=room(12,9,[0,1,2].map(i=>portal('w'+i,i+3,7,'3_4',[10,11])));house.markers.push(L.regionalMarkerAnnotation('BPRE','8_2',L.regionalActorRecords.find(r=>r.section==='8_2'&&r.key==='object0')));
 const r=R.read('Lavender Town','Kanto'),prior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'items','poke-flute']));f.targets={goal:{region:'Kanto',area:'Lavender Town',routeId:r.routeId,kind:'boundary-reference',id:'handoff:kanto:route-12',section:'3_4'},prior,hasPrior:true,kantoFujiSouthDeparture:true};
 const plan=await V.planKantoFujiSouthDeparture(f);a.equal(plan.from,'8_2');a.equal(plan.to,'3_4');a.equal(plan.rooms[0].next,'3_4');a.equal(plan.candidates.length,24);
 const walk=V.kantoFujiHouseDepartureWalk(house,prior,house.markers[1],Q.guideObjectiveMarker);a.ok(walk?.length>1);a.deepEqual(walk[0],[3.5,4.5]);
 const next=V.kantoFujiSouthWalk(f.sections['3_4'],f.sections['3_4'].markers[0],plan.candidates);a.ok(next.points.length>1);a.deepEqual(next.points.at(-1),[next.x+.5,19.5]);
 delete f.sections['3_30'].walkGrid;const missing=await V.planKantoFujiSouthDeparture(f);a.equal(missing.to,'3_4');a.deepEqual(missing.candidates,[]);a.equal(V.kantoFujiSouthWalk(f.sections['3_4'],f.sections['3_4'].markers[0],missing.candidates),null);
 a.equal(await V.planKantoFujiSouthDeparture({...f,targets:{...f.targets,hasPrior:false}}),null);house.markers[1].arrival[0]=9;const partial=await V.planKantoFujiSouthDeparture(f);a.equal(partial.to,'8_2');a.equal(partial.rooms[0].exit,undefined);
});


test('Selected Route 12 arrival uses the reviewed north gate and distinct southern return, not a route-wide straight shortcut',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_4':'Lavender Town','8_2':'Lavender Town · Volunteer Pokémon house','3_30':'Route 12','23_0':'Route 12 · North entrance 1F'});f.directory.groups['Lavender Town']=['3_4','8_2'];f.directory.groups['Route 12']=['3_30','23_0'];
 f.sections['3_4']=room(24,20,[portal('w2',10,11,'8_2',[4,7])]);f.sections['8_2']=room(12,9,[0,1,2].map(i=>portal('w'+i,i+3,7,'3_4',[10,11])));
 const actor=L.regionalMarkerAnnotation('BPRE','3_30',L.regionalActorRecords.find(r=>r.section==='3_30'&&r.key==='object4')),route12=f.sections['3_30']=room(24,120,[portal('w1',14,15,'23_0',[5,1]),portal('w2',15,15,'23_0',[6,1]),portal('w3',14,21,'23_0',[5,11]),actor]),gate=f.sections['23_0']=room(12,14,[portal('w0',5,1,'3_30',[14,15]),portal('w1',6,1,'3_30',[15,15]),portal('w2',5,11,'3_30',[14,21]),portal('w3',6,11,'3_30',[14,21])]);
 const lav=R.read('Lavender Town','Kanto'),r=R.read('Route 12','Kanto'),fujiPrior=Q.guideObjectiveDescriptor(lav,JSON.stringify([lav.routeId,'items','poke-flute'])),goal=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'npcs','interaction:kanto:route-12:snorlax-roadblock']));
 f.targets={goal,prior:null,hasPrior:false,fujiPrior,kantoRoute12Approach:true};const plan=await V.planKantoRoute12Approach({...f,matcher:Q.guideWarpMarker});a.deepEqual(plan.rooms.map(x=>[x.section,x.phase]),[['3_30','north'],['23_0','gate'],['3_30','south']]);a.equal(plan.ordered,true);
 const door=route12.markers.find(x=>x.key===plan.rooms[0].exit.key),north=V.kantoRoute12NorthWalk(route12,plan.boundaryX,door);a.ok(north?.length>1);a.deepEqual(north[0],[plan.boundaryX+.5,.5]);
 const walk=V.kantoRoute12SnorlaxWalk(route12,goal,route12.markers[2],Q.guideObjectiveMarker);a.ok(walk?.length>1);a.deepEqual(walk.at(-1),[14.5,69.5]);
 a.equal(V.guideJourneyRoom(plan,'3_30',null,true,Q.guideWarpMarker).phase,'north');a.equal(V.guideJourneyRoom(plan,'3_30',{from:'23_0',marker:gate.markers[2]},false,Q.guideWarpMarker).phase,'south');a.equal(V.guideJourneyRoom(plan,'3_30',{from:'23_0',marker:gate.markers[0]},false,Q.guideWarpMarker),null);
 gate.markers[2].arrival[0]=13;const prefix=await V.planKantoRoute12Approach({...f,matcher:Q.guideWarpMarker});a.equal(prefix.rooms.length,2);a.equal(prefix.rooms[1].exit,undefined);a.equal(await V.planKantoRoute12Approach({...f,targets:{...f.targets,fujiPrior:null},matcher:Q.guideWarpMarker}),null);
 actor.x=13;a.equal(V.kantoRoute12SnorlaxWalk(route12,goal,route12.markers[2],Q.guideObjectiveMarker),null);
});

test('Selected Lavender south handoff carries a reference only for latest exact manually reviewed Flute receipt',()=>{
 const lavender=R.routes.get('kanto:lavender-town'),route12=R.routes.get('kanto:route-12'),routes=[lavender,route12],run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),key=JSON.stringify([lavender.id,'exits','handoff:'+route12.id]),hint=C.guideMapNavigationHint(run,lavender,route12,key,400),mark={runId:run.id,areaId:lavender.id,objective:JSON.stringify([lavender.id,'items','poke-flute']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Synthetic item receipt',at:200};
 a.ok(hint);a.deepEqual(C.guideMapArrivalReference(run,route12,routes,[mark],hint,410),{fromArea:'Lavender Town',key,navigationOnly:true,fujiSouthArrival:true});
 for(const bad of [[],[mark,mark],[{...mark,source:'unreviewed'}],[{...mark,kind:'trainer-victory'}],[mark,{...mark,objective:'another',at:300}]]){
  a.notEqual(C.guideMapArrivalReference(run,route12,routes,bad,hint,410)?.fujiSouthArrival,true);
 }
 a.equal(C.guideMapArrivalReference(run,route12,routes,[mark],null,410),null);
});


test('Only the explicitly cleared Route 12 Snorlax supports a conditional south-border route; hidden Leftovers remains separate',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_30':'Route 12','3_31':'Route 13'});f.directory.groups['Route 12']=['3_30'];f.directory.groups['Route 13']=['3_31'];
 const actor=L.regionalMarkerAnnotation('BPRE','3_30',L.regionalActorRecords.find(r=>r.section==='3_30'&&r.key==='object4')),hidden=L.regionalMarkerAnnotation('BPRE','3_30',{...L.regionalRecords.find(r=>r.section==='3_30'&&r.key==='background3'),nativeItemName:'Leftovers'}),route12=f.sections['3_30']=room(24,120,[actor,hidden]),route13=f.sections['3_31']=room(72,20);
 const r=R.read('Route 12','Kanto'),prior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'npcs','interaction:kanto:route-12:snorlax-roadblock']));f.targets={goal:{region:'Kanto',area:'Route 12',routeId:r.routeId,kind:'boundary-reference',id:'handoff:kanto:route-13',section:'3_30'},prior,hasPrior:true,kantoRoute12SouthDeparture:true};
 const plan=await V.planKantoRoute12SouthDeparture(f);a.equal(plan.from,'3_30');a.equal(plan.to,'3_30');a.equal(plan.candidates.length,24);
 const proof=V.kantoRoute12ClearedProof(route12,prior,Q.guideObjectiveMarker);a.equal(proof.actor,actor);a.equal(proof.hidden,hidden);
 const next=V.kantoRoute12SouthWalk(route12,prior,plan.candidates,Q.guideObjectiveMarker);a.ok(next.points.length>1);a.deepEqual(next.points[0],[14.5,69.5]);a.deepEqual(next.points.at(-1),[next.x+.5,119.5]);a.equal(route12.markers.length,2);a.equal(route12.markers[1],hidden);
 delete route13.walkGrid;const missing=await V.planKantoRoute12SouthDeparture(f);a.deepEqual(missing.candidates,[]);a.equal(V.kantoRoute12SouthWalk(route12,prior,missing.candidates,Q.guideObjectiveMarker),null);
 a.equal(await V.planKantoRoute12SouthDeparture({...f,targets:{...f.targets,hasPrior:false}}),null);hidden.x=15;a.equal(V.kantoRoute12SouthWalk(route12,prior,plan.candidates,Q.guideObjectiveMarker),null);hidden.x=14;actor.graphics=108;a.equal(V.kantoRoute12SouthWalk(route12,prior,plan.candidates,Q.guideObjectiveMarker),null);
});


test('Route 13 uses the same selected original +48 north boundary and zero-offset west coast reference',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_30':'Route 12','3_31':'Route 13','3_32':'Route 14'});f.directory.groups['Route 12']=['3_30'];f.directory.groups['Route 13']=['3_31'];f.directory.groups['Route 14']=['3_32'];
 const actor=L.regionalMarkerAnnotation('BPRE','3_30',L.regionalActorRecords.find(r=>r.section==='3_30'&&r.key==='object4')),route12=f.sections['3_30']=room(24,120,[actor]),route13=f.sections['3_31']=room(72,20),route14=f.sections['3_32']=room(24,60);
 const r=R.read('Route 12','Kanto'),snorlaxPrior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'npcs','interaction:kanto:route-12:snorlax-roadblock'])),source=V.kantoRoute12SouthWalk(route12,snorlaxPrior,V.kantoRoute12SouthCandidates(route12,route13),Q.guideObjectiveMarker);
 f.targets={goal:{region:'Kanto',area:'Route 13',routeId:'kanto:route-13',kind:'boundary-reference',id:'handoff:kanto:route-14',section:'3_31'},prior:null,hasPrior:false,snorlaxPrior,kantoRoute13West:true};
 const plan=await V.planKantoRoute13West({...f,matcher:Q.guideObjectiveMarker});a.equal(plan.from,'3_31');a.equal(plan.boundaryX,source.x+48);a.equal(plan.candidates.length,20);const next=V.kantoRoute13WestWalk(route13,plan.boundaryX,plan.candidates);a.ok(next.points.length>1);a.deepEqual(next.points[0],[plan.boundaryX+.5,.5]);a.deepEqual(next.points.at(-1),[.5,next.z+.5]);
 a.equal(await V.planKantoRoute13West({...f,targets:{...f.targets,hasPrior:true},matcher:Q.guideObjectiveMarker}),null);delete route14.walkGrid;const missing=await V.planKantoRoute13West({...f,matcher:Q.guideObjectiveMarker});a.equal(missing.boundaryX,plan.boundaryX);a.deepEqual(missing.candidates,[]);a.equal(V.kantoRoute13WestWalk(route13,missing.boundaryX,missing.candidates),null);
 actor.graphics=108;const badPrior=await V.planKantoRoute13West({...f,matcher:Q.guideObjectiveMarker});a.equal(badPrior.boundaryX,undefined);
});

test('Route13 selected handoff reference requires exact latest Snorlax obstruction mark rather than a catch or arbitrary route visit',()=>{
 const source=R.routes.get('kanto:route-12'),dest=R.routes.get('kanto:route-13'),next=R.routes.get('kanto:route-14'),routes=[source,dest,next],run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),key=JSON.stringify([source.id,'exits','handoff:'+dest.id]),hint=C.guideMapNavigationHint(run,source,dest,key,400),mark={runId:run.id,areaId:source.id,objective:JSON.stringify([source.id,'guide-action','kanto-route12-snorlax']),kind:'story-action',source:'manual-reviewed-observation',evidence:'Synthetic completed obstruction',at:200};
 a.ok(hint);a.deepEqual(C.guideMapArrivalReference(run,dest,routes,[mark],hint,410),{fromArea:'Route 12',key,navigationOnly:true,route13SouthArrival:true});
 for(const bad of [[],[mark,mark],[{...mark,kind:'item-collected'}],[{...mark,objective:JSON.stringify([source.id,'guide-action','kanto-route16-snorlax'])}],[mark,{...mark,objective:'other',at:300}]])a.notEqual(C.guideMapArrivalReference(run,dest,routes,bad,hint,410)?.route13SouthArrival,true);
 a.equal(C.guideMapStepKey(dest,{handoff:next,advisoryHandoff:true}),JSON.stringify([dest.id,'exits','handoff:'+next.id]));
 a.equal(C.guideMapStepKey(dest,{handoff:source,advisoryHandoff:true}),null);
});


test('Route14 carries the exact selected Route13 coastal boundary into the lower west road at offset +40',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_30':'Route 12','3_31':'Route 13','3_32':'Route 14','3_33':'Route 15'});for(let i=12;i<=15;i++)f.directory.groups['Route '+i]=['3_'+(i+18)];
 const actor=L.regionalMarkerAnnotation('BPRE','3_30',L.regionalActorRecords.find(r=>r.section==='3_30'&&r.key==='object4')),route12=f.sections['3_30']=room(24,120,[actor]),route13=f.sections['3_31']=room(72,20),route14=f.sections['3_32']=room(24,60),route15=f.sections['3_33']=room(72,20);
 const r=R.read('Route 12','Kanto'),snorlaxPrior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'npcs','interaction:kanto:route-12:snorlax-roadblock'])),source=V.kantoRoute12SouthWalk(route12,snorlaxPrior,V.kantoRoute12SouthCandidates(route12,route13),Q.guideObjectiveMarker),west=V.kantoRoute13WestWalk(route13,source.x+48,V.kantoRoute13WestCandidates(route13,route14));
 f.targets={goal:{region:'Kanto',area:'Route 14',routeId:'kanto:route-14',kind:'boundary-reference',id:'handoff:kanto:route-15',section:'3_32'},prior:null,hasPrior:false,snorlaxPrior,kantoRoute14West:true};
 const plan=await V.planKantoRoute14West({...f,matcher:Q.guideObjectiveMarker});a.equal(plan.boundaryZ,west.z);a.deepEqual(plan.candidates,Array.from({length:20},(_,i)=>i+40));const next=V.kantoRoute14WestWalk(route14,plan.boundaryZ,plan.candidates);a.ok(next.points.length>1);a.deepEqual(next.points[0],[23.5,west.z+.5]);a.deepEqual(next.points.at(-1),[.5,next.z+.5]);
 delete route15.walkGrid;const missing=await V.planKantoRoute14West({...f,matcher:Q.guideObjectiveMarker});a.equal(missing.boundaryZ,west.z);a.deepEqual(missing.candidates,[]);a.equal(V.kantoRoute14WestWalk(route14,missing.boundaryZ,missing.candidates),null);
 a.equal(await V.planKantoRoute14West({...f,targets:{...f.targets,lookupOnly:true},matcher:Q.guideObjectiveMarker}),null);
});

test('Route14 hint needs the actual selected Route13 entry and still-latest exact obstruction observation',()=>{
 const source=R.routes.get('kanto:route-12'),coast=R.routes.get('kanto:route-13'),dest=R.routes.get('kanto:route-14'),routes=[source,coast,dest],run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),first=JSON.stringify([source.id,'exits','handoff:'+coast.id]),key=JSON.stringify([coast.id,'exits','handoff:'+dest.id]),via=C.guideMapNavigationHint(run,source,coast,first,400),mark={runId:run.id,areaId:source.id,objective:JSON.stringify([source.id,'guide-action','kanto-route12-snorlax']),kind:'story-action',source:'manual-reviewed-observation',evidence:'Synthetic completed obstruction',at:200};
 const hint=C.guideMapRoute14WestArrivalHint(run,coast,dest,routes,[mark],via,key,450);a.ok(hint?.route14WestArrival);a.deepEqual(C.guideMapArrivalReference(run,dest,routes,[mark],hint,470),{fromArea:'Route 13',key,navigationOnly:true,route14WestArrival:true});
 a.equal(C.guideMapRoute14WestArrivalHint(run,coast,dest,routes,[mark],null,key,450),null);a.equal(C.guideMapRoute14WestArrivalHint(run,coast,dest,routes,[],via,key,450),null);a.equal(C.guideMapArrivalReference(run,dest,routes,[mark,{...mark,objective:'other',at:460}],hint,470),null);
});


test('Route15 selected lower-road arrival crosses exact gate doors in order and keeps the two outdoor reference legs distinct',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_30':'Route 12','3_31':'Route 13','3_32':'Route 14','3_33':'Route 15','24_0':'Route 15 · West entrance 1F','3_7':'Fuchsia City'});for(let i=12;i<=15;i++)f.directory.groups['Route '+i]=['3_'+(i+18)];f.directory.groups['Route 15'].push('24_0');f.directory.groups['Fuchsia City']=['3_7'];
 const actor=L.regionalMarkerAnnotation('BPRE','3_30',L.regionalActorRecords.find(r=>r.section==='3_30'&&r.key==='object4')),route12=f.sections['3_30']=room(24,120,[actor]),route13=f.sections['3_31']=room(72,20),route14=f.sections['3_32']=room(24,60),route15=f.sections['3_33']=room(72,20,[portal('w0',9,11,'24_0',[1,6]),portal('w1',16,11,'24_0',[11,6])]),gate=f.sections['24_0']=room(14,14,[portal('w0',1,6,'3_33',[9,11]),portal('w1',1,7,'3_33',[9,11]),portal('w2',11,6,'3_33',[16,11]),portal('w3',11,7,'3_33',[16,11])]),town=f.sections['3_7']=room(48,40);
 const r=R.read('Route 12','Kanto'),snorlaxPrior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'npcs','interaction:kanto:route-12:snorlax-roadblock']));
 f.targets={goal:{region:'Kanto',area:'Route 15',routeId:'kanto:route-15',kind:'boundary-reference',id:'handoff:kanto:fuchsia-city',section:'3_33'},prior:null,hasPrior:false,snorlaxPrior,kantoRoute15Approach:true};
 const plan=await V.planKantoRoute15Approach({...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});a.deepEqual(plan.rooms.map(x=>[x.section,x.phase]),[['3_33','east'],['24_0','gate'],['3_33','west']]);a.equal(plan.ordered,true);a.equal(plan.rooms[0].exit.key,'w1');a.equal(plan.rooms[1].exit.key,'w0');a.equal(plan.rooms[2].entry.key,'w0');a.equal(plan.rooms[1].walkSupported,true);
 const east=V.kantoRoute15EastWalk(route15,plan.boundaryZ,route15.markers[1]);a.ok(east?.length>1);a.deepEqual(east[0],[71.5,plan.boundaryZ+.5]);const west=V.kantoRoute15WestWalk(route15,route15.markers[0],plan.candidates);a.ok(west?.points.length>1);a.deepEqual(west.points.at(-1),[.5,west.z+.5]);
 a.equal(V.guideJourneyRoom(plan,'3_33',null,true,Q.guideWarpMarker).phase,'east');a.equal(V.guideJourneyRoom(plan,'3_33',{from:'24_0',marker:gate.markers[0]},false,Q.guideWarpMarker).phase,'west');a.equal(V.guideJourneyRoom(plan,'3_33',{from:'24_0',marker:gate.markers[2]},false,Q.guideWarpMarker),null);
 gate.markers[0].arrival[0]=8;const prefix=await V.planKantoRoute15Approach({...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});a.equal(prefix.rooms.length,2);a.equal(prefix.rooms[1].exit,undefined);a.equal(await V.planKantoRoute15Approach({...f,targets:{...f.targets,snorlaxPrior:null},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker}),null);
});
test('Route15 selected chain rejects absent or stale Route14 continuation and unrelated obstruction marks',()=>{
 const r12=R.routes.get('kanto:route-12'),r13=R.routes.get('kanto:route-13'),r14=R.routes.get('kanto:route-14'),r15=R.routes.get('kanto:route-15'),routes=[r12,r13,r14,r15],run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),k1=JSON.stringify([r12.id,'exits','handoff:'+r13.id]),k2=JSON.stringify([r13.id,'exits','handoff:'+r14.id]),key=JSON.stringify([r14.id,'exits','handoff:'+r15.id]),first=C.guideMapNavigationHint(run,r12,r13,k1,400),mark={runId:run.id,areaId:r12.id,objective:JSON.stringify([r12.id,'guide-action','kanto-route12-snorlax']),kind:'story-action',source:'manual-reviewed-observation',evidence:'Synthetic obstruction',at:200};
 const via=C.guideMapRoute14WestArrivalHint(run,r13,r14,routes,[mark],first,k2,450),hint=C.guideMapRoute15WestArrivalHint(run,r14,r15,routes,[mark],via,key,500);a.ok(hint?.route15WestArrival);a.deepEqual(C.guideMapArrivalReference(run,r15,routes,[mark],hint,520),{fromArea:'Route 14',key,navigationOnly:true,route15WestArrival:true});a.equal(C.guideMapRoute15WestArrivalHint(run,r14,r15,routes,[mark],null,key,500),null);a.equal(C.guideMapRoute15WestArrivalHint(run,r14,r15,routes,[{...mark,kind:'item-collected'}],via,key,500),null);a.equal(C.guideMapArrivalReference(run,r15,routes,[mark,{...mark,objective:'other',at:510}],hint,520),null);
});


test('Fuchsia arrival retains the selected Route15 gate exit, city east approach and exact gym doorway, not a guessed Koga puzzle path',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_30':'Route 12','3_31':'Route 13','3_32':'Route 14','3_33':'Route 15','24_0':'Route 15 · West entrance 1F','3_7':'Fuchsia City','11_3':'Fuchsia City · Gym'});for(let i=12;i<=15;i++)f.directory.groups['Route '+i]=['3_'+(i+18)];f.directory.groups['Route 15'].push('24_0');f.directory.groups['Fuchsia City']=['3_7','11_3'];
 const actor=L.regionalMarkerAnnotation('BPRE','3_30',L.regionalActorRecords.find(r=>r.section==='3_30'&&r.key==='object4'));f.sections['3_30']=room(24,120,[actor]);f.sections['3_31']=room(72,20);f.sections['3_32']=room(24,60);const route15=f.sections['3_33']=room(72,20,[portal('w0',9,11,'24_0',[1,6]),portal('w1',16,11,'24_0',[11,6])]);f.sections['24_0']=room(14,14,[portal('w0',1,6,'3_33',[9,11]),portal('w1',1,7,'3_33',[9,11]),portal('w2',11,6,'3_33',[16,11]),portal('w3',11,7,'3_33',[16,11])]);const town=f.sections['3_7']=room(48,40,[portal('w4',9,32,'11_3',[7,21])]),gym=f.sections['11_3']=room(15,23,[0,1,2].map(i=>portal('w'+i,6+i,21,'3_7',[9,32])));gym.markers.push(L.regionalMarkerAnnotation('BPRE','11_3',L.regionalActorRecords.find(r=>r.section==='11_3'&&r.trainerId==='npc:kanto:fuchsia-city:gym-leader-koga')));
 const r=R.read('Route 12','Kanto'),ref=R.read('Fuchsia City','Kanto'),snorlaxPrior=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'npcs','interaction:kanto:route-12:snorlax-roadblock'])),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers','npc:kanto:fuchsia-city:gym-leader-koga']));
 f.targets={goal,prior:null,hasPrior:false,snorlaxPrior,kantoCoastFuchsiaGym:true};const plan=await V.planKantoCoastFuchsiaGym({...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});a.equal(plan.from,'3_7');a.equal(plan.to,'11_3');a.equal(plan.rooms[0].exit.key,'w4');a.equal(plan.rooms[1].walkSupported,false);
 const prev=V.kantoRoute15WestWalk(route15,route15.markers[0],V.kantoRoute15WestCandidates(route15,town));a.equal(plan.boundaryZ,prev.z+10);const walk=V.kantoCoastFuchsiaWalk(town,plan.boundaryZ,town.markers[0]);a.ok(walk?.length>1);a.deepEqual(walk[0],[47.5,plan.boundaryZ+.5]);
 gym.markers[1].arrival[0]=8;const partial=await V.planKantoCoastFuchsiaGym({...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});a.equal(partial.to,'3_7');a.equal(partial.rooms[0].exit,undefined);a.equal(await V.planKantoCoastFuchsiaGym({...f,targets:{...f.targets,snorlaxPrior:null},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker}),null);
});

test('Fuchsia arrival hint maintains all selected coastal handoffs and exact latest Snorlax obstruction evidence',()=>{
 const r12=R.routes.get('kanto:route-12'),r13=R.routes.get('kanto:route-13'),r14=R.routes.get('kanto:route-14'),r15=R.routes.get('kanto:route-15'),city=R.routes.get('kanto:fuchsia-city'),routes=[r12,r13,r14,r15,city],run=C.newRun({name:'Synthetic',id:'t',mode:'story',at:100}),k=(a,b)=>JSON.stringify([a.id,'exits','handoff:'+b.id]),first=C.guideMapNavigationHint(run,r12,r13,k(r12,r13),400),mark={runId:run.id,areaId:r12.id,objective:JSON.stringify([r12.id,'guide-action','kanto-route12-snorlax']),kind:'story-action',source:'manual-reviewed-observation',evidence:'Synthetic obstruction',at:200};
 const via14=C.guideMapRoute14WestArrivalHint(run,r13,r14,routes,[mark],first,k(r13,r14),450),via15=C.guideMapRoute15WestArrivalHint(run,r14,r15,routes,[mark],via14,k(r14,r15),500),hint=C.guideMapFuchsiaArrivalHint(run,r15,city,routes,[mark],via15,k(r15,city),550);a.ok(hint?.fuchsiaArrival);a.deepEqual(C.guideMapArrivalReference(run,city,routes,[mark],hint,570),{fromArea:'Route 15',key:k(r15,city),navigationOnly:true,fuchsiaArrival:true});
 a.equal(C.guideMapFuchsiaArrivalHint(run,r15,city,routes,[mark],null,k(r15,city),550),null);a.equal(C.guideMapFuchsiaArrivalHint(run,r15,city,routes,[],via15,k(r15,city),550),null);a.equal(C.guideMapArrivalReference(run,city,routes,[mark,{...mark,objective:'other',at:560}],hint,570),null);
});

test('Safari departure query requires a latest exact manual Koga victory and unchanged fee-gated handoff',()=>{
 const city=R.routes.get('kanto:fuchsia-city'),dest=R.routes.get('kanto:safari-zone'),run=C.newRun({name:'Synthetic',id:'fee',mode:'story',at:100}),key=JSON.stringify([city.id,'trainers','npc:kanto:fuchsia-city:gym-leader-koga']),target={handoff:dest,advisoryHandoff:true},mark={runId:run.id,areaId:city.id,objective:key,kind:'trainer-victory',source:'manual-reviewed-observation',evidence:'Synthetic victory',at:200},done=new Set([key]);
 const query=C.guideKantoSafariDeparture(run,city,target,[mark],done,300);
 a.deepEqual(query,{goal:JSON.stringify([city.id,'exits','handoff:'+dest.id]),prior:key});
 a.equal(C.guideKantoSafariDeparture(run,city,target,[],done,300),null);
 a.equal(C.guideKantoSafariDeparture(run,city,target,[mark,{...mark,at:250,objective:'other'}],done,300),null);
 a.equal(C.guideKantoSafariDeparture(run,city,target,[mark,{...mark,at:250}],done,300),null);
 a.equal(C.guideKantoSafariDeparture(run,city,target,[{...mark,source:'imported'}],done,300),null);
 a.equal(C.guideKantoSafariDeparture(run,city,{...target,advisoryHandoff:false},[mark],done,300),null);
 a.equal(C.guideKantoSafariDeparture(run,city,target,[mark],new Set(),300),null);
});
test('Safari approach starts at the original gym exit, crosses street and stops before fee trigger',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_7':'Fuchsia City','11_3':'Fuchsia City · Gym','11_0':'Fuchsia City · Safari Zone entrance','1_63':'Safari Zone · Center'});f.directory.groups['Fuchsia City']=['3_7','11_3','11_0'];f.directory.groups['Safari Zone']=['1_63'];
 const gym=f.sections['11_3']=room(15,23,[0,1,2].map(i=>portal('w'+i,6+i,21,'3_7',[9,32])));gym.markers.push(L.regionalMarkerAnnotation('BPRE','11_3',L.regionalActorRecords.find(r=>r.section==='11_3'&&r.trainerId==='npc:kanto:fuchsia-city:gym-leader-koga')));
 f.sections['3_7']=room(48,40,[portal('w4',9,32,'11_3',[7,21]),portal('w0',24,5,'11_0',[4,7])]);
 const gate=f.sections['11_0']=room(9,9,[portal('w0',4,1,'1_63',[26,30]),portal('w1',5,7,'3_7',[24,5]),portal('w2',4,7,'3_7',[24,5]),portal('w3',3,7,'3_7',[24,5])]);
 const ref=R.read('Fuchsia City','Kanto'),prior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers','npc:kanto:fuchsia-city:gym-leader-koga']));
 f.targets={prior,hasPrior:true,kantoSafariDeparture:true,goal:{region:'Kanto',area:'Fuchsia City',routeId:ref.routeId,kind:'boundary-reference',id:'handoff:kanto:safari-zone',section:'3_7'}};
 const plan=await V.planKantoSafariDeparture({...f,matcher:Q.guideObjectiveMarker});
 a.deepEqual(plan.rooms.map(x=>[x.section,x.walkSupported]),[['11_3',false],['3_7',true],['11_0',false]]);
 a.equal(plan.to,'11_0');a.equal(plan.rooms.at(-1).exit,undefined);
 a.deepEqual(V.kantoSafariFeeProof(gate,f.directory),{x:4,z:3});const walk=V.kantoSafariFeeWalk(gate,gate.markers[2],f.directory);a.ok(walk?.length>1);a.deepEqual(walk.at(-1),[4.5,4.5]);a.ok(walk.every(p=>p[1]>=4.5));
 const grid=Buffer.from(gate.walkGrid,'base64');grid[4*9+4]=0;gate.walkGrid=grid.toString('base64');a.equal(V.kantoSafariFeeWalk(gate,gate.markers[2],f.directory),null);
 gate.markers[2].arrival[0]=1;const partial=await V.planKantoSafariDeparture({...f,matcher:Q.guideObjectiveMarker});a.equal(partial.to,'3_7');a.equal(partial.rooms[1].exit,undefined);
 a.equal(await V.planKantoSafariDeparture({...f,targets:{...f.targets,prior:null},matcher:Q.guideObjectiveMarker}),null);
});

test('selected Safari map reference is scoped to a recent Koga victory and not an admission record',()=>{
 const city=R.routes.get('kanto:fuchsia-city'),dest=R.routes.get('kanto:safari-zone'),run=C.newRun({name:'Synthetic',id:'safari',mode:'story',at:100}),key=JSON.stringify([city.id,'exits','handoff:'+dest.id]),mark={runId:run.id,areaId:city.id,objective:JSON.stringify([city.id,'trainers','npc:kanto:fuchsia-city:gym-leader-koga']),kind:'trainer-victory',source:'manual-reviewed-observation',evidence:'Synthetic victory',at:200};
 const hint=C.guideMapSafariArrivalHint(run,city,dest,[mark],key,300);a.ok(hint?.safariArrival);a.equal(hint.navigationOnly,true);
 a.deepEqual(C.guideMapArrivalReference(run,dest,[city,dest],[mark],hint,350),{fromArea:'Fuchsia City',key,navigationOnly:true,safariArrival:true});
 a.equal(C.guideMapSafariArrivalHint(run,city,dest,[mark],null,300),null);
 a.equal(C.guideMapSafariArrivalHint(run,city,dest,[],key,300),null);
 a.equal(C.guideMapArrivalReference(run,dest,[city,dest],[mark,{...mark,areaId:dest.id,at:325}],hint,350),null);
});
test('Safari Gold Teeth approach follows original Center East North West doors without admission or Surf shortcut',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'11_0':'Fuchsia City · Safari Zone entrance','1_63':'Safari Zone · Center','1_64':'Safari Zone · East','1_65':'Safari Zone · North','1_66':'Safari Zone · West'});f.directory.groups['Fuchsia City']=['11_0'];f.directory.groups['Safari Zone']=['1_63','1_64','1_65','1_66'];
 f.sections['11_0']=room(9,9,[portal('w0',4,1,'1_63',[26,30])]);const center=f.sections['1_63']=room(52,36,[portal('w1',26,30,'11_0',[4,1])]),east=f.sections['1_64']=room(48,36),north=f.sections['1_65']=room(56,40),west=f.sections['1_66']=room(48,36);
 for(let i=0;i<3;i++){
  center.markers.push(portal('w'+(9+i),43,15+i,'1_64',[8,26+i]));east.markers.push(portal('w'+(3+i),8,26+i,'1_63',[43,15+i]));
  east.markers.push(portal('w'+i,8,9+i,'1_65',[48,31+i]));north.markers.push(portal('w'+(6+i),48,31+i,'1_64',[8,9+i]));
  north.markers.push(portal('w'+i,10+i,34,'1_66',[30+i,5]));west.markers.push(portal('w'+i,30+i,5,'1_65',[10+i,34]));
 }
 west.markers.push(L.regionalMarkerAnnotation('BPRE','1_66',{...L.regionalRecords.find(r=>r.section==='1_66'&&r.key==='object0'),nativeItemName:'Gold Teeth'}));
 const ref=R.read('Safari Zone','Kanto'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','gold-teeth-10']));f.targets={goal,prior:null,hasPrior:false,kantoSafariGoldTeeth:true};
 const plan=await V.planKantoSafariGoldTeeth({...f,itemMatcher:Q.guideObjectiveMarker});a.deepEqual(plan.rooms.map(x=>x.section),['1_63','1_64','1_65','1_66']);a.ok(plan.rooms.slice(0,3).every(x=>x.walkSupported));a.ok(V.kantoSafariGoldMarker(west,goal,Q.guideObjectiveMarker));
 east.markers.filter(m=>m.target==='1_65').forEach(m=>m.arrival[0]=47);
 const partial=await V.planKantoSafariGoldTeeth({...f,itemMatcher:Q.guideObjectiveMarker});a.equal(partial.to,'1_64');a.equal(partial.rooms.at(-1).exit,undefined);
 a.equal(await V.planKantoSafariGoldTeeth({...f,targets:{...f.targets,hasPrior:true},itemMatcher:Q.guideObjectiveMarker}),null);
});

test('manual Gold Teeth to Surf, then Safari walking return retains exact original house and reversed sector sequence',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_7':'Fuchsia City','11_0':'Fuchsia City · Safari Zone entrance','1_63':'Safari Zone · Center','1_64':'Safari Zone · East','1_65':'Safari Zone · North','1_66':'Safari Zone · West','1_71':'Safari Zone · Secret House'});f.directory.groups['Fuchsia City']=['3_7','11_0'];f.directory.groups['Safari Zone']=['1_63','1_64','1_65','1_66','1_71'];
 f.sections['3_7']=room(48,40,[portal('w0',24,5,'11_0',[4,7])]);const gate=f.sections['11_0']=room(9,9,[portal('w0',4,1,'1_63',[26,30]),portal('w1',5,7,'3_7',[24,5]),portal('w2',4,7,'3_7',[24,5]),portal('w3',3,7,'3_7',[24,5])]);
 const center=f.sections['1_63']=room(52,36,[portal('w1',26,30,'11_0',[4,1])]),east=f.sections['1_64']=room(48,36),north=f.sections['1_65']=room(56,40),west=f.sections['1_66']=room(48,36,[portal('w9',12,7,'1_71',[4,9])]),house=f.sections['1_71']=room(12,11,[0,1,2].map(i=>portal('w'+i,3+i,9,'1_66',[12,7])));
 west.markers.push(L.regionalMarkerAnnotation('BPRE','1_66',{...L.regionalRecords.find(r=>r.section==='1_66'&&r.key==='object0'),nativeItemName:'Gold Teeth'}));
 house.markers.push(L.regionalMarkerAnnotation('BPRE','1_71',{...L.regionalActorRecords.find(r=>r.section==='1_71'&&r.key==='object0'),movement:8}));
 for(let i=0;i<3;i++){
  center.markers.push(portal('w'+(9+i),43,15+i,'1_64',[8,26+i]));east.markers.push(portal('w'+(3+i),8,26+i,'1_63',[43,15+i]));
  east.markers.push(portal('w'+i,8,9+i,'1_65',[48,31+i]));north.markers.push(portal('w'+(6+i),48,31+i,'1_64',[8,9+i]));
  north.markers.push(portal('w'+i,10+i,34,'1_66',[30+i,5]));west.markers.push(portal('w'+i,30+i,5,'1_65',[10+i,34]));
 }
 const ref=R.read('Safari Zone','Kanto'),key=id=>JSON.stringify([ref.routeId,'items',id]),gold=Q.guideObjectiveDescriptor(ref,key('gold-teeth-10')),surf=Q.guideObjectiveDescriptor(ref,key('hm-surf-12'));
 const journey=await V.planGuidePortalConnection({...f,targets:{goal:surf,prior:gold,hasPrior:true},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker,areaResolver:Q.regionalAreaName});a.ok(journey.sourceLeg&&journey.destinationLeg);a.equal(journey.door.key,'w9');
 f.targets={prior:surf,hasPrior:true,kantoSafariReturn:true,goal:{region:'Kanto',area:'Safari Zone',routeId:ref.routeId,kind:'boundary-reference',id:'handoff:kanto:fuchsia-city',section:'1_63'}};
 const plan=await V.planKantoSafariReturn({...f,itemMatcher:Q.guideObjectiveMarker});a.deepEqual(plan.rooms.map(x=>x.section),['1_71','1_66','1_65','1_64','1_63','11_0','3_7']);a.ok(plan.rooms.slice(1,5).every(x=>x.walkSupported));a.equal(plan.rooms[5].walkSupported,false);
 gate.markers[0].conditional=true;const partial=await V.planKantoSafariReturn({...f,itemMatcher:Q.guideObjectiveMarker});a.equal(partial.to,'1_63');a.equal(partial.rooms.at(-1).exit,undefined);
 a.equal(await V.planKantoSafariReturn({...f,targets:{...f.targets,prior:gold},itemMatcher:Q.guideObjectiveMarker}),null);
});

test('selected Safari return needs separate exact Gold Teeth and Surf receipts in the same run',()=>{
 const city=R.routes.get('kanto:fuchsia-city'),source=R.routes.get('kanto:safari-zone'),run=C.newRun({name:'Synthetic',id:'warden',mode:'story',at:100}),key=JSON.stringify([source.id,'exits','handoff:'+city.id]),mark=id=>({runId:run.id,areaId:source.id,objective:JSON.stringify([source.id,'items',id]),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Synthetic pickup',at:id==='gold-teeth-10'?200:250}),gold=mark('gold-teeth-10'),surf=mark('hm-surf-12');
 const hint=C.guideMapSafariReturnHint(run,source,city,[gold,surf],key,300);a.ok(hint?.safariReturn);a.equal(hint.navigationOnly,true);
 a.deepEqual(C.guideMapArrivalReference(run,city,[source,city],[gold,surf],hint,350),{fromArea:'Safari Zone',key,navigationOnly:true,safariReturn:true});
 a.equal(C.guideMapSafariReturnHint(run,source,city,[surf],key,300),null);a.equal(C.guideMapSafariReturnHint(run,source,city,[gold,{...surf,at:200}],key,300),null);
 a.equal(C.guideMapSafariReturnHint(run,source,city,[gold,surf],null,300),null);
 a.equal(C.guideMapSafariReturnHint(run,source,city,[gold,{...surf,source:'imported'}],key,300),null);
});
test('Warden approach uses original Safari gate and verified house door, without claiming fixed facing or Strength receipt',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_7':'Fuchsia City','11_0':'Fuchsia City · Safari Zone entrance','11_7':'Fuchsia City · Warden’s house'});f.directory.groups['Fuchsia City']=['3_7','11_0','11_7'];
 f.sections['3_7']=room(48,40,[portal('w0',24,5,'11_0',[4,7]),portal('w1',33,31,'11_7',[6,9])]);
 f.sections['11_0']=room(9,9,[portal('w1',5,7,'3_7',[24,5]),portal('w2',4,7,'3_7',[24,5]),portal('w3',3,7,'3_7',[24,5])]);
 const house=f.sections['11_7']=room(14,12,[portal('w0',5,10,'3_7',[33,31]),portal('w1',6,9,'3_7',[33,31]),portal('w2',7,10,'3_7',[33,31]),L.regionalMarkerAnnotation('BPRE','11_7',L.regionalActorRecords.find(r=>r.section==='11_7'&&r.key==='object0'))]);
 const ref=R.read('Fuchsia City','Kanto'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','strength']));f.targets={goal,prior:null,hasPrior:true,kantoSafariWarden:true};
 const plan=await V.planKantoSafariWarden({...f,matcher:Q.guideObjectiveMarker});a.deepEqual(plan.rooms.map(x=>[x.section,x.walkSupported]),[['3_7',true],['11_7',false]]);a.ok(V.kantoSafariWardenMarker(house,goal,Q.guideObjectiveMarker));a.equal(plan.rooms[0].entry.key,'w0');a.equal(plan.rooms[0].exit.key,'w1');
 house.markers[1].arrival[0]=32;a.equal(await V.planKantoSafariWarden({...f,matcher:Q.guideObjectiveMarker}),null);
});

test('Warden receipt departure uses exact house exit and compatible original east boundary',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_7':'Fuchsia City','11_7':'Fuchsia City · Warden’s house','3_33':'Route 15'});f.directory.groups['Fuchsia City']=['3_7','11_7'];f.directory.groups['Route 15']=['3_33'];
 const town=f.sections['3_7']=room(48,40,[portal('w1',33,31,'11_7',[6,9])]),road=f.sections['3_33']=room(72,20);
 const house=f.sections['11_7']=room(14,12,[portal('w0',5,10,'3_7',[33,31]),portal('w1',6,9,'3_7',[33,31]),portal('w2',7,10,'3_7',[33,31]),L.regionalMarkerAnnotation('BPRE','11_7',L.regionalActorRecords.find(r=>r.section==='11_7'&&r.key==='object0'))]);
 const ref=R.read('Fuchsia City','Kanto'),prior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','strength']));f.targets={prior,hasPrior:true,kantoWardenEastDeparture:true,goal:{region:'Kanto',area:'Fuchsia City',routeId:ref.routeId,kind:'boundary-reference',id:'handoff:kanto:route-15',section:'3_7'}};
 const plan=await V.planKantoWardenEastDeparture({...f,matcher:Q.guideObjectiveMarker});a.deepEqual(plan.rooms.map(x=>[x.section,x.walkSupported]),[['11_7',false],['3_7',false]]);
 const walk=V.kantoWardenEastWalk(town,town.markers[0],plan.candidates);a.ok(walk?.points.length>1);a.deepEqual(walk.points.at(-1),[47.5,walk.z+.5]);
 const grid=Buffer.from(road.walkGrid,'base64');for(let z=0;z<20;z++)grid[z*72]=0;road.walkGrid=grid.toString('base64');const missing=await V.planKantoWardenEastDeparture({...f,matcher:Q.guideObjectiveMarker});a.deepEqual(missing.candidates,[]);a.equal(V.kantoWardenEastWalk(town,town.markers[0],missing.candidates),null);
 house.markers[1].arrival[0]=32;a.equal(await V.planKantoWardenEastDeparture({...f,matcher:Q.guideObjectiveMarker}),null);
});

test('selected Warden departure retains latest exact Strength receipt into Route15 reverse approach',()=>{
 const city=R.routes.get('kanto:fuchsia-city'),dest=R.routes.get('kanto:route-15'),run=C.newRun({name:'Synthetic',id:'return',mode:'story',at:100}),key=JSON.stringify([city.id,'exits','handoff:'+dest.id]),mark={runId:run.id,areaId:city.id,objective:JSON.stringify([city.id,'items','strength']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Synthetic receipt',at:200};
 const hint=C.guideMapWardenEastArrivalHint(run,city,dest,[mark],key,300);a.ok(hint?.wardenEastArrival);a.deepEqual(C.guideMapArrivalReference(run,dest,[city,dest],[mark],hint,350),{fromArea:'Fuchsia City',key,navigationOnly:true,wardenEastArrival:true});
 a.equal(C.guideMapWardenEastArrivalHint(run,city,dest,[],key,300),null);a.equal(C.guideMapWardenEastArrivalHint(run,city,dest,[mark],null,300),null);
 a.equal(C.guideMapArrivalReference(run,dest,[city,dest],[mark,{...mark,objective:'other',at:325}],hint,350),null);
});
test('Route15 reverse walking reference retains distinct west and east outdoor gate legs',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_7':'Fuchsia City','11_7':'Fuchsia City · Warden’s house','3_33':'Route 15','24_0':'Route 15 · West entrance 1F','3_32':'Route 14'});f.directory.groups['Fuchsia City']=['3_7','11_7'];f.directory.groups['Route 15']=['3_33','24_0'];f.directory.groups['Route 14']=['3_32'];
 const town=f.sections['3_7']=room(48,40,[portal('w1',33,31,'11_7',[6,9])]),road=f.sections['3_33']=room(72,20,[portal('w0',9,11,'24_0',[1,6]),portal('w1',16,11,'24_0',[11,6])]);
 f.sections['3_32']=room(24,60);const gate=f.sections['24_0']=room(14,14,[portal('w0',1,6,'3_33',[9,11]),portal('w2',11,6,'3_33',[16,11])]);
 f.sections['11_7']=room(14,12,[portal('w0',5,10,'3_7',[33,31]),portal('w1',6,9,'3_7',[33,31]),portal('w2',7,10,'3_7',[33,31]),L.regionalMarkerAnnotation('BPRE','11_7',L.regionalActorRecords.find(r=>r.section==='11_7'&&r.key==='object0'))]);
 const ref=R.read('Fuchsia City','Kanto'),wardenPrior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','strength']));f.targets={wardenPrior,prior:null,hasPrior:false,kantoRoute15EastReturn:true,goal:{region:'Kanto',area:'Route 15',routeId:'kanto:route-15',kind:'boundary-reference',id:'handoff:kanto:route-14',section:'3_33'}};
 const plan=await V.planKantoRoute15EastReturn({...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});a.deepEqual(plan.rooms.map(x=>[x.section,x.phase]),[['3_33','west'],['24_0','gate'],['3_33','east']]);
 const first=V.kantoWardenEastWalk(town,town.markers[0],V.kantoRoute15WestCandidates(road,town));a.equal(plan.boundaryZ,first.z-10);a.ok(V.kantoRoute15WestEntryWalk(road,plan.boundaryZ,road.markers[0])?.length>1);
 a.ok(plan.rooms[1].walkSupported);const last=V.kantoRoute15EastBoundaryWalk(road,road.markers[1],plan.candidates);a.deepEqual(last.points.at(-1),[71.5,last.z+.5]);
 gate.markers[1].arrival[0]=17;const partial=await V.planKantoRoute15EastReturn({...f,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});a.equal(partial.to,'24_0');a.equal(partial.rooms.length,2);
});

test('Route14 reverse arrival preserves exact selected Route15 chain and original compatible east boundary',()=>{
 const city=R.routes.get('kanto:fuchsia-city'),source=R.routes.get('kanto:route-15'),dest=R.routes.get('kanto:route-14'),routes=[city,source,dest],run=C.newRun({name:'Synthetic',id:'east',mode:'story',at:100}),mark={runId:run.id,areaId:city.id,objective:JSON.stringify([city.id,'items','strength']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Synthetic receipt',at:200};
 const via=C.guideMapWardenEastArrivalHint(run,city,source,[mark],JSON.stringify([city.id,'exits','handoff:'+source.id]),300),key=JSON.stringify([source.id,'exits','handoff:'+dest.id]),hint=C.guideMapRoute14EastReturnHint(run,source,dest,routes,[mark],via,key,350);
 a.ok(hint?.route14EastReturn);a.deepEqual(C.guideMapArrivalReference(run,dest,routes,[mark],hint,400),{fromArea:'Route 15',key,navigationOnly:true,route14EastReturn:true});
 a.equal(C.guideMapRoute14EastReturnHint(run,source,dest,routes,[mark],null,key,350),null);a.equal(C.guideMapArrivalReference(run,dest,routes,[mark,{...mark,objective:'other',at:375}],hint,400),null);
});
test('Route14 reverse walk carries exact original gate boundary offset and fails closed',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_7':'Fuchsia City','11_7':'Fuchsia City · Warden’s house','3_33':'Route 15','24_0':'Route 15 · West entrance 1F','3_32':'Route 14'});f.directory.groups['Fuchsia City']=['3_7','11_7'];f.directory.groups['Route 15']=['3_33','24_0'];f.directory.groups['Route 14']=['3_32'];
 const town=f.sections['3_7']=room(48,40,[portal('w1',33,31,'11_7',[6,9])]),road=f.sections['3_33']=room(72,20,[portal('w0',9,11,'24_0',[1,6]),portal('w1',16,11,'24_0',[11,6])]);
 f.sections['3_32']=room(24,60);const gate=f.sections['24_0']=room(14,14,[portal('w0',1,6,'3_33',[9,11]),portal('w2',11,6,'3_33',[16,11])]);
 f.sections['11_7']=room(14,12,[portal('w0',5,10,'3_7',[33,31]),portal('w1',6,9,'3_7',[33,31]),portal('w2',7,10,'3_7',[33,31]),L.regionalMarkerAnnotation('BPRE','11_7',L.regionalActorRecords.find(r=>r.section==='11_7'&&r.key==='object0'))]);

 f.directory.names['3_31']='Route 13';f.directory.groups['Route 13']=['3_31'];const next=f.sections['3_31']=room(72,20),current=f.sections['3_32'];
 const ref=R.read('Fuchsia City','Kanto'),wardenPrior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','strength'])),targets={wardenPrior,prior:null,hasPrior:false,kantoRoute14EastReturn:true,goal:{region:'Kanto',area:'Route 14',routeId:'kanto:route-14',kind:'boundary-reference',id:'handoff:kanto:route-13',section:'3_32'}};
 const plan=await V.planKantoRoute14EastReturn({...f,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const prior=await V.planKantoRoute15EastReturn({...f,targets:{...targets,kantoRoute14EastReturn:false,kantoRoute15EastReturn:true,goal:{region:'Kanto',area:'Route 15',routeId:'kanto:route-15',kind:'boundary-reference',id:'handoff:kanto:route-14',section:'3_33'}},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const last=V.kantoRoute15EastBoundaryWalk(road,road.markers[1],prior.candidates);a.equal(plan.boundaryZ,last.z+40);
 const walk=V.kantoRoute14EastReturnWalk(current,plan.boundaryZ,plan.candidates);a.deepEqual(walk.points[0],[.5,plan.boundaryZ+.5]);a.deepEqual(walk.points.at(-1),[23.5,walk.z+.5]);a.equal(V.kantoRoute14EastReturnWalk(current,plan.boundaryZ,[]),null);
 gate.markers[1].arrival[0]=17;const partial=await V.planKantoRoute14EastReturn({...f,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});a.equal(partial.boundaryZ,undefined);
});

test('Route13 reverse advisory approach retains the selected Route14 chain',()=>{
 const city=R.routes.get('kanto:fuchsia-city'),r15=R.routes.get('kanto:route-15'),r14=R.routes.get('kanto:route-14'),r13=R.routes.get('kanto:route-13'),r12=R.routes.get('kanto:route-12'),routes=[city,r15,r14,r13,r12],run=C.newRun({name:'Synthetic',id:'north',mode:'story',at:100}),mark={runId:run.id,areaId:city.id,objective:JSON.stringify([city.id,'items','strength']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Synthetic receipt',at:200},key=(a,b)=>JSON.stringify([a.id,'exits','handoff:'+b.id]);
 const first=C.guideMapWardenEastArrivalHint(run,city,r15,[mark],key(city,r15),300),via=C.guideMapRoute14EastReturnHint(run,r15,r14,routes,[mark],first,key(r15,r14),350),hint=C.guideMapRoute13NorthReturnHint(run,r14,r13,routes,[mark],via,key(r14,r13),400);
 a.ok(hint?.route13NorthReturn);a.deepEqual(C.guideMapArrivalReference(run,r13,routes,[mark],hint,450),{fromArea:'Route 14',key:key(r14,r13),navigationOnly:true,route13NorthReturn:true});a.equal(C.guideMapStepKey(r13,{advisoryHandoff:true,handoff:r12}),null);a.equal(C.guideRoute13NorthReturnKey(r13,{advisoryHandoff:true,handoff:r12},C.guideMapArrivalReference(run,r13,routes,[mark],hint,450)),key(r13,r12));a.equal(C.guideRoute13NorthReturnKey(r13,{advisoryHandoff:true,handoff:r12},null),null);
 a.equal(C.guideMapRoute13NorthReturnHint(run,r14,r13,routes,[mark],{...via,via:null},key(r14,r13),400),null);a.equal(C.guideMapArrivalReference(run,r13,routes,[mark,{...mark,objective:'other',at:425}],hint,450),null);
});
test('Route13 reverse approach starts at exact Route14 boundary and uses compatible north exit',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_7':'Fuchsia City','11_7':'Fuchsia City · Warden’s house','3_33':'Route 15','24_0':'Route 15 · West entrance 1F','3_32':'Route 14'});f.directory.groups['Fuchsia City']=['3_7','11_7'];f.directory.groups['Route 15']=['3_33','24_0'];f.directory.groups['Route 14']=['3_32'];
 const town=f.sections['3_7']=room(48,40,[portal('w1',33,31,'11_7',[6,9])]),road=f.sections['3_33']=room(72,20,[portal('w0',9,11,'24_0',[1,6]),portal('w1',16,11,'24_0',[11,6])]);
 f.sections['3_32']=room(24,60);const gate=f.sections['24_0']=room(14,14,[portal('w0',1,6,'3_33',[9,11]),portal('w2',11,6,'3_33',[16,11])]);
 f.sections['11_7']=room(14,12,[portal('w0',5,10,'3_7',[33,31]),portal('w1',6,9,'3_7',[33,31]),portal('w2',7,10,'3_7',[33,31]),L.regionalMarkerAnnotation('BPRE','11_7',L.regionalActorRecords.find(r=>r.section==='11_7'&&r.key==='object0'))]);

 Object.assign(f.directory.names,{'3_31':'Route 13','3_30':'Route 12'});f.directory.groups['Route 13']=['3_31'];f.directory.groups['Route 12']=['3_30'];const current=f.sections['3_31']=room(72,20),next=f.sections['3_30']=room(24,120),priorRoad=f.sections['3_32'];
 const ref=R.read('Fuchsia City','Kanto'),wardenPrior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','strength'])),targets={wardenPrior,prior:null,hasPrior:false,kantoRoute13NorthReturn:true,goal:{region:'Kanto',area:'Route 13',routeId:'kanto:route-13',kind:'boundary-reference',id:'handoff:kanto:route-12',section:'3_31'}};
 const plan=await V.planKantoRoute13NorthReturn({...f,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker}),prior=await V.planKantoRoute14EastReturn({...f,targets:{...targets,kantoRoute13NorthReturn:false,kantoRoute14EastReturn:true,goal:{region:'Kanto',area:'Route 14',routeId:'kanto:route-14',kind:'boundary-reference',id:'handoff:kanto:route-13',section:'3_32'}},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const last=V.kantoRoute14EastReturnWalk(priorRoad,prior.boundaryZ,prior.candidates);a.equal(plan.boundaryZ,last.z);const walk=V.kantoRoute13NorthReturnWalk(current,plan.boundaryZ,plan.candidates);a.deepEqual(walk.points[0],[.5,plan.boundaryZ+.5]);a.deepEqual(walk.points.at(-1),[walk.x+.5,.5]);a.ok(walk.x>=48);a.equal(V.kantoRoute13NorthReturnWalk(current,plan.boundaryZ,[]),null);
 gate.markers[1].arrival[0]=17;const partial=await V.planKantoRoute13NorthReturn({...f,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});a.equal(partial.boundaryZ,undefined);
});

test('Route12 north return requires both the earlier exact Snorlax clearance and latest Strength chain',()=>{
 const city=R.routes.get('kanto:fuchsia-city'),r15=R.routes.get('kanto:route-15'),r14=R.routes.get('kanto:route-14'),r13=R.routes.get('kanto:route-13'),r12=R.routes.get('kanto:route-12'),routes=[city,r15,r14,r13,r12],run=C.newRun({name:'Synthetic',id:'north12',mode:'story',at:100}),mark={runId:run.id,areaId:city.id,objective:JSON.stringify([city.id,'items','strength']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Synthetic receipt',at:200},snorlax={runId:run.id,areaId:r12.id,objective:JSON.stringify([r12.id,'guide-action','kanto-route12-snorlax']),kind:'story-action',source:'manual-reviewed-observation',evidence:'Synthetic clearance',at:150},history=[snorlax,mark],key=(a,b)=>JSON.stringify([a.id,'exits','handoff:'+b.id]);
 const first=C.guideMapWardenEastArrivalHint(run,city,r15,history,key(city,r15),300),second=C.guideMapRoute14EastReturnHint(run,r15,r14,routes,history,first,key(r15,r14),350),third=C.guideMapRoute13NorthReturnHint(run,r14,r13,routes,history,second,key(r14,r13),400),hint=C.guideMapRoute12NorthReturnHint(run,r13,r12,routes,history,third,key(r13,r12),450);
 a.ok(hint?.route12NorthReturn);a.deepEqual(C.guideMapArrivalReference(run,r12,routes,history,hint,500),{fromArea:'Route 13',key:key(r13,r12),navigationOnly:true,route12NorthReturn:true});
 for(const bad of [[mark],[{...snorlax,kind:'item-collected'},mark],[snorlax,snorlax,mark]])a.equal(C.guideMapRoute12NorthReturnHint(run,r13,r12,routes,bad,third,key(r13,r12),450),null);
});
test('Route12 north reverse gate journey preserves separate south and north outdoor legs, conditional on exact clearance',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_7':'Fuchsia City','11_7':'Fuchsia City · Warden’s house','3_33':'Route 15','24_0':'Route 15 · West entrance 1F','3_32':'Route 14'});f.directory.groups['Fuchsia City']=['3_7','11_7'];f.directory.groups['Route 15']=['3_33','24_0'];f.directory.groups['Route 14']=['3_32'];
 const town=f.sections['3_7']=room(48,40,[portal('w1',33,31,'11_7',[6,9])]),road=f.sections['3_33']=room(72,20,[portal('w0',9,11,'24_0',[1,6]),portal('w1',16,11,'24_0',[11,6])]);
 f.sections['3_32']=room(24,60);const gate=f.sections['24_0']=room(14,14,[portal('w0',1,6,'3_33',[9,11]),portal('w2',11,6,'3_33',[16,11])]);
 f.sections['11_7']=room(14,12,[portal('w0',5,10,'3_7',[33,31]),portal('w1',6,9,'3_7',[33,31]),portal('w2',7,10,'3_7',[33,31]),L.regionalMarkerAnnotation('BPRE','11_7',L.regionalActorRecords.find(r=>r.section==='11_7'&&r.key==='object0'))]);

 Object.assign(f.directory.names,{'3_31':'Route 13','3_30':'Route 12','23_0':'Route 12 · North entrance 1F','3_4':'Lavender Town'});f.directory.groups['Route 13']=['3_31'];f.directory.groups['Route 12']=['3_30','23_0'];f.directory.groups['Lavender Town']=['3_4'];
 f.sections['3_31']=room(72,20);const coast=f.sections['3_30']=room(24,120,[portal('w1',14,15,'23_0',[5,1]),portal('w2',15,15,'23_0',[6,1]),portal('w3',14,21,'23_0',[5,11]),L.regionalMarkerAnnotation('BPRE','3_30',L.regionalActorRecords.find(r=>r.section==='3_30'&&r.key==='object4'))]);f.sections['23_0']=room(12,12,[portal('w0',5,1,'3_30',[14,15]),portal('w1',6,1,'3_30',[15,15]),portal('w2',5,11,'3_30',[14,21])]);f.sections['3_4']=room(24,20);
 const ref=R.read('Fuchsia City','Kanto'),wardenPrior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','strength'])),r12ref=R.read('Route 12','Kanto'),snorlaxPrior=Q.guideObjectiveDescriptor(r12ref,JSON.stringify([r12ref.routeId,'npcs','interaction:kanto:route-12:snorlax-roadblock'])),targets={wardenPrior,snorlaxPrior,prior:null,hasPrior:true,kantoRoute12NorthReturn:true,goal:{region:'Kanto',area:'Route 12',routeId:'kanto:route-12',kind:'boundary-reference',id:'handoff:kanto:lavender-town',section:'3_30'}};
 const plan=await V.planKantoRoute12NorthReturn({...f,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});a.deepEqual(plan.rooms.map(x=>[x.section,x.phase]),[['3_30','south'],['23_0','gate'],['3_30','north']]);a.ok(plan.rooms[1].walkSupported);
 const prior=await V.planKantoRoute13NorthReturn({...f,targets:{wardenPrior,prior:null,hasPrior:false,kantoRoute13NorthReturn:true,goal:{region:'Kanto',area:'Route 13',routeId:'kanto:route-13',kind:'boundary-reference',id:'handoff:kanto:route-12',section:'3_31'}},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker}),last=V.kantoRoute13NorthReturnWalk(f.sections['3_31'],prior.boundaryZ,prior.candidates);a.equal(plan.boundaryX,last.x-48);
 const walk=V.kantoRoute12SouthReturnWalk(coast,plan.boundaryX,coast.markers[2],snorlaxPrior,Q.guideObjectiveMarker);a.ok(walk?.length>1);a.deepEqual(walk[0],[plan.boundaryX+.5,119.5]);a.ok(coast.markers.some(m=>m.key==='object4'));
 const north=V.kantoRoute12NorthBoundaryWalk(coast,Q.guideWarpMarker(plan.rooms[2].entry,coast.markers),plan.candidates);a.deepEqual(north.points.at(-1),[north.x+.5,.5]);
 a.equal(await V.planKantoRoute12NorthReturn({...f,targets:{...targets,snorlaxPrior:null},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker}),null);
});

test('Lavender selected coast return retains the validated northbound Route12 chain',()=>{
 const city=R.routes.get('kanto:fuchsia-city'),r15=R.routes.get('kanto:route-15'),r14=R.routes.get('kanto:route-14'),r13=R.routes.get('kanto:route-13'),r12=R.routes.get('kanto:route-12'),town=R.routes.get('kanto:lavender-town'),routes=[city,r15,r14,r13,r12,town],run=C.newRun({name:'Synthetic',id:'town',mode:'story',at:100}),mark={runId:run.id,areaId:city.id,objective:JSON.stringify([city.id,'items','strength']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Synthetic receipt',at:200},snorlax={runId:run.id,areaId:r12.id,objective:JSON.stringify([r12.id,'guide-action','kanto-route12-snorlax']),kind:'story-action',source:'manual-reviewed-observation',evidence:'Synthetic clearance',at:150},history=[snorlax,mark],key=(a,b)=>JSON.stringify([a.id,'exits','handoff:'+b.id]);
 const a1=C.guideMapWardenEastArrivalHint(run,city,r15,history,key(city,r15),300),a2=C.guideMapRoute14EastReturnHint(run,r15,r14,routes,history,a1,key(r15,r14),350),a3=C.guideMapRoute13NorthReturnHint(run,r14,r13,routes,history,a2,key(r14,r13),400),a4=C.guideMapRoute12NorthReturnHint(run,r13,r12,routes,history,a3,key(r13,r12),450),hint=C.guideMapLavenderCoastReturnHint(run,r12,town,routes,history,a4,key(r12,town),500);
 a.ok(hint?.lavenderCoastReturn);a.deepEqual(C.guideMapArrivalReference(run,town,routes,history,hint,550),{fromArea:'Route 12',key:key(r12,town),navigationOnly:true,lavenderCoastReturn:true});a.equal(C.guideMapArrivalReference(run,town,routes,[mark],hint,550),null);
});
test('Lavender coastal return uses original south arrival not north and compatible west exit',async()=>{
 const f=fixture(),room=(w,h,markers=[])=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
 Object.assign(f.directory.names,{'3_7':'Fuchsia City','11_7':'Fuchsia City · Warden’s house','3_33':'Route 15','24_0':'Route 15 · West entrance 1F','3_32':'Route 14'});f.directory.groups['Fuchsia City']=['3_7','11_7'];f.directory.groups['Route 15']=['3_33','24_0'];f.directory.groups['Route 14']=['3_32'];
 const town=f.sections['3_7']=room(48,40,[portal('w1',33,31,'11_7',[6,9])]),road=f.sections['3_33']=room(72,20,[portal('w0',9,11,'24_0',[1,6]),portal('w1',16,11,'24_0',[11,6])]);
 f.sections['3_32']=room(24,60);const gate=f.sections['24_0']=room(14,14,[portal('w0',1,6,'3_33',[9,11]),portal('w2',11,6,'3_33',[16,11])]);
 f.sections['11_7']=room(14,12,[portal('w0',5,10,'3_7',[33,31]),portal('w1',6,9,'3_7',[33,31]),portal('w2',7,10,'3_7',[33,31]),L.regionalMarkerAnnotation('BPRE','11_7',L.regionalActorRecords.find(r=>r.section==='11_7'&&r.key==='object0'))]);

 Object.assign(f.directory.names,{'3_31':'Route 13','3_30':'Route 12','23_0':'Route 12 · North entrance 1F','3_4':'Lavender Town'});f.directory.groups['Route 13']=['3_31'];f.directory.groups['Route 12']=['3_30','23_0'];f.directory.groups['Lavender Town']=['3_4'];
 f.sections['3_31']=room(72,20);const coast=f.sections['3_30']=room(24,120,[portal('w1',14,15,'23_0',[5,1]),portal('w2',15,15,'23_0',[6,1]),portal('w3',14,21,'23_0',[5,11]),L.regionalMarkerAnnotation('BPRE','3_30',L.regionalActorRecords.find(r=>r.section==='3_30'&&r.key==='object4'))]);f.sections['23_0']=room(12,12,[portal('w0',5,1,'3_30',[14,15]),portal('w1',6,1,'3_30',[15,15]),portal('w2',5,11,'3_30',[14,21])]);f.sections['3_4']=room(24,20);

 f.directory.names['3_26']='Route 8';f.directory.groups['Route 8']=['3_26'];f.sections['3_26']=room(72,20);const lavender=f.sections['3_4'];
 const ref=R.read('Fuchsia City','Kanto'),wardenPrior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','strength'])),r12ref=R.read('Route 12','Kanto'),snorlaxPrior=Q.guideObjectiveDescriptor(r12ref,JSON.stringify([r12ref.routeId,'npcs','interaction:kanto:route-12:snorlax-roadblock'])),targets={wardenPrior,snorlaxPrior,prior:null,hasPrior:true,kantoLavenderCoastReturn:true,goal:{region:'Kanto',area:'Lavender Town',routeId:'kanto:lavender-town',kind:'boundary-reference',id:'handoff:kanto:route-8',section:'3_4'}};
 const plan=await V.planKantoLavenderCoastReturn({...f,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker}),prior=await V.planKantoRoute12NorthReturn({...f,targets:{...targets,kantoLavenderCoastReturn:false,kantoRoute12NorthReturn:true,goal:{region:'Kanto',area:'Route 12',routeId:'kanto:route-12',kind:'boundary-reference',id:'handoff:kanto:lavender-town',section:'3_30'}},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker});
 const last=V.kantoRoute12NorthBoundaryWalk(coast,Q.guideWarpMarker(prior.rooms[2].entry,coast.markers),prior.candidates);a.equal(plan.boundaryX,last.x);
 const walk=V.kantoLavenderCoastReturnWalk(lavender,plan.boundaryX,plan.candidates);a.deepEqual(walk.points[0],[plan.boundaryX+.5,19.5]);a.deepEqual(walk.points.at(-1),[.5,walk.z+.5]);a.equal(V.kantoLavenderCoastReturnWalk(lavender,plan.boundaryX,[]),null);
 a.equal(await V.planKantoLavenderCoastReturn({...f,targets:{...targets,snorlaxPrior:null},matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker}),null);
});
