'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),R=require('../v5-guide-arrival-references.js'),V=require('../v5-incremental-map-viewer.js');
test('unique doorway chain retains all intermediate floors and rejects equal alternatives, loops and oversized search',()=>{
 const nodes=['home','street','house','alley'];
 const keys=new Set(['home/street','street/home','street/house','house/street']);
 const edge=(a,b)=>keys.has(a+'/'+b)?[a,b]:null;
 assert.deepEqual(R.uniqueDoorChain(nodes,'home','house',edge).map(x=>[x.from,x.to]),[['home','street'],['street','house']]);
 assert.equal(R.uniqueDoorChain(nodes,'house','alley',edge),null);
 keys.add('home/alley');keys.add('alley/house');assert.equal(R.uniqueDoorChain(nodes,'home','house',edge),null);
 assert.equal(R.uniqueDoorChain(Array.from({length:25},(_,i)=>i),0,24,()=>true),null);
});
const release='a'.repeat(64);
function fixture(){
 const a='1_1',b='1_2',c='1_3';
 const dir={unit:1,names:{[a]:'Synthetic Town · House',[b]:'Synthetic Town',[c]:'Synthetic Town · Lab'},groups:{'Synthetic Town':[a,b,c]}};
 const door=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,footprint:[1,1]});
 const prior={kind:'items',id:'prior',section:a,area:'Synthetic Town',region:'Kanto'},goal={kind:'items',id:'target',section:c,area:prior.area,region:prior.region};
 const marker=(key,x,z)=>({key,type:'object',x,z});
 const room=markers=>({complete_terrain:true,bounds:[0,0,12,12],walkGridUnit:1,walkGrid:Buffer.alloc(144,3).toString('base64'),cells:[{x:0,z:0,w:12,h:12}],markers});
 const sections={[a]:room([door('d1',5,9,b,[2,2]),marker('prior',4,4)]),[b]:room([door('r1',2,2,a,[5,9]),door('d2',9,5,c,[2,9])]),[c]:room([door('r2',2,9,b,[9,5]),marker('target',6,5)])};
 const args={client:{async section(_,id){return {section:sections[id]}}},region:'BPRE',release,directory:dir,targets:{prior,goal,hasPrior:true},matcher:(d,id,ms)=>d.section===id?ms.find(m=>m.key===d.id):null,areaResolver:(_,n)=>n};
 return {a,b,c,dir,sections,args,prior,goal};
}
test('same-area navigation starts at prior room and preserves intermediate doors even if no local mesh path',async()=>{
 const f=fixture(),p=await V.planGuideDoorwayApproach(f.args);assert(p);assert.equal(p.from,f.a);assert.equal(p.to,f.c);assert.deepEqual(p.rooms.map(r=>[r.section,r.exit?.key,r.entry?.key]),[[f.a,'d1',undefined],[f.b,'d2','r1'],[f.c,undefined,'r2']]);assert(p.rooms[1].walkSupported);
 f.sections[f.a].walkGrid='';assert.equal((await V.planGuideDoorwayApproach(f.args)).rooms[0].walkSupported,false);
 f.sections[f.b].markers[1].conditional=true;assert.equal(await V.planGuideDoorwayApproach(f.args),null);
 f.sections[f.b].markers[1].conditional=false;f.sections[f.c].markers[0].arrival=[8,5];assert.equal(await V.planGuideDoorwayApproach(f.args),null);
});
test('building entrance and separate named destination start on a unique exterior without inferring current tile',async()=>{
 const f=fixture(),{a,b,c,dir,sections,goal,args}=f;
 let p=await V.planGuideDoorwayApproach({...args,targets:{goal}});assert(p);assert.equal(p.from,b);assert.equal(p.sourceLeg,false);
 assert.equal(await V.planGuideDoorwayApproach({...args,targets:{goal,hasPrior:true}}),null);
 dir.groups={'Synthetic Town':[a,b],'Synthetic Lab':[c]};dir.names[c]='Synthetic Lab';goal.area='Synthetic Lab';
 p=await V.planGuideDoorwayApproach({...args,targets:{goal,originArea:'Synthetic Town',hasPrior:true,prior:f.prior}});assert(p);assert.equal(p.from,a);assert.equal(p.to,c);
 assert.equal(await V.planGuideDoorwayApproach({...args,targets:{goal,originArea:'Wrong place',prior:f.prior}}),null);
 sections[b].complete_terrain=false;assert.equal(await V.planGuideDoorwayApproach({...args,targets:{goal,originArea:'Synthetic Town',prior:f.prior}}),null);
});
test('leaving an area follows the prior room only for an independently verified exit',async()=>{
 const f=fixture(),{a,b,c,dir,sections,goal,args}=f;
 const other='1_4';dir.names[other]='Other town';goal.kind='exits';goal.id='exit';goal.directHandoff=true;
 sections[c].markers[1]={key:'exit',type:'warp',status:'linked',x:6,z:5,target:other,arrival:[2,4],footprint:[1,1]};
 const targets={prior:f.prior,goal,hasPrior:true,exitRelease:release};
 const p=await V.planGuideDoorwayApproach({...args,targets});assert(p);assert.equal(p.from,a);assert.equal(p.to,c);
 assert.equal(await V.planGuideDoorwayApproach({...args,targets:{...targets,exitRelease:'b'.repeat(64)}}),null);
 sections[c].markers[1].conditional=true;assert.equal(await V.planGuideDoorwayApproach({...args,targets}),null);
});
test('ordinary arrival requires a unique source path and real user-selected tab hint',()=>{
 const C=require('../v5-challenge.js'),source=require('../routes/unova-nuvema-town.json'),dest=require('../routes/unova-route-1.json'),run={id:'r',startedAt:1},key=JSON.stringify([source.id,'exits','handoff:'+dest.id]);
 const h=C.guideMapNavigationHint(run,source,dest,key,2);assert(h?.navigationOnly);assert.equal(h.key,key);
 assert.deepEqual(C.guideMapArrivalReference(run,dest,[source,dest],[],h,3),{fromArea:source.name,key,navigationOnly:true});
 assert.equal(C.guideMapArrivalReference(run,dest,[source,dest],[],{...h,navigationOnly:false},3),null);
 assert.equal(C.guideMapNavigationHint(run,source,{...dest,connections:[]},key,2),null);
 assert.equal(C.guideMapNavigationHint(run,{...source,connections:[{...source.connections[0],conditional:true}]},dest,key,2),null);
 assert.equal(C.guideMapNavigationHint(run,source,dest,key,0),null);
});
test('ordinary regional arrival starts on the destination side and follows its next interior door',async()=>{
 const f=fixture(),{a,b,c,dir,sections,goal,args}=f;
 dir.groups={'Source Town':[a],'Synthetic Town':[b,c]};dir.names[a]='Source Town';Object.assign(sections[c].markers[1],{referenceCandidate:true,referenceKind:'item',itemRefId:'target',nativeItemName:'Potion'});
 const targets={goal,navigationArrival:'Source Town'};
 const p=await V.planRegionalNavigationArrival({...args,targets});assert(p);assert.equal(p.from,b);assert.equal(p.to,c);assert.equal(p.arrivalFrom,'Source Town');
 assert.deepEqual(p.rooms.map(r=>[r.section,r.entry?.key,r.exit?.key]),[[b,'r1','d2'],[c,'r2',undefined]]);assert(p.rooms.every(r=>r.walkSupported));
 const saved=sections[b].markers[0];sections[b].markers[0]={...saved,conditional:true};assert.equal(await V.planRegionalNavigationArrival({...args,targets}),null);sections[b].markers[0]=saved;
 sections[a].markers.push({key:'second-crossing',type:'warp',status:'linked',x:1,z:1,target:c,arrival:[10,1]});sections[c].markers.push({key:'second-back',type:'warp',status:'linked',x:10,z:1,target:a,arrival:[1,1]});assert.equal(await V.planRegionalNavigationArrival({...args,targets}),null);
});
test('ordinary arrival hints extend to source-backed canonical relationships in four other regions',()=>{
 const C=require('../v5-challenge.js'),run={id:'r',startedAt:1};
 for(const [a,b] of [['kanto-pallet-town','kanto-route-1'],['johto-new-bark-town','johto-route-29'],['hoenn-littleroot-town','hoenn-route-101'],['sinnoh-sandgem-town','sinnoh-route-202']]){
  const source=require('../routes/'+a+'.json'),dest=require('../routes/'+b+'.json'),key=JSON.stringify([source.id,'exits','handoff:'+dest.id]);
  assert(C.guideMapNavigationHint(run,source,dest,key,2)?.navigationOnly,a);
  assert.equal(C.guideMapNavigationHint(run,source,{...dest,connections:dest.connections.map(e=>e.name===source.name?{...e,requires:['Surf']}:e)},key,2),null);
 }
});
test('same canonical town can navigate between distinct original building groups via the verified outdoor group',async()=>{
 const f=fixture(),{a,b,c,dir,sections,args,prior,goal}=f;
 dir.groups={'Synthetic Annex':[a],'Synthetic Town':[b],'Synthetic Lab':[c]};
 dir.names[a]='Synthetic Annex';dir.names[c]='Synthetic Lab';
 const resolver=(_,n)=>['Synthetic Annex','Synthetic Lab'].includes(n)?'Synthetic Town':n;
 Object.assign(sections[a].markers[1],{referenceCandidate:true,referenceKind:'item',itemRefId:'prior',nativeItemName:'Potion'});
 Object.assign(sections[c].markers[1],{referenceCandidate:true,referenceKind:'item',itemRefId:'target',nativeItemName:'Antidote'});
 const opts={...args,areaResolver:resolver,targets:{prior,goal,hasPrior:true}};
 const p=await V.planGuideDoorwayApproach(opts);assert(p);assert.equal(p.from,a);assert.equal(p.to,c);
 assert.deepEqual(p.rooms.map(r=>[r.section,r.entry?.key,r.exit?.key]),[[a,undefined,'d1'],[b,'r1','d2'],[c,'r2',undefined]]);assert(p.rooms.every(r=>r.walkSupported));
 const fromAlias={...opts,targets:{...opts.targets,originArea:'Synthetic Annex',originCanonicalArea:'Synthetic Town'}};
 assert.deepEqual((await V.planGuideDoorwayApproach(fromAlias)).rooms.map(r=>r.section),[a,b,c]);
 assert.equal(await V.planGuideDoorwayApproach({...fromAlias,targets:{...fromAlias.targets,originArea:'Synthetic Lab'}}),null,'wrong physical source alias');
 assert.equal(await V.planGuideDoorwayApproach({...opts,areaResolver:(_,n)=>n==='Synthetic Lab'?'Synthetic Town':n}),null,'source alias must independently match the canonical area');
 sections[b].markers[1].conditional=true;assert.equal(await V.planGuideDoorwayApproach(opts),null,'no guessed gated crossing');
 sections[b].markers[1].conditional=false;dir.groups['Other town']=[b];assert.equal(await V.planGuideDoorwayApproach(opts),null,'competing outdoor membership cannot create a route');
 delete dir.groups['Other town'];dir.groups['Synthetic Town']=[b,'bad-key'];assert.equal(await V.planGuideDoorwayApproach(opts),null,'invalid intermediate directory');
});
test('Eterna Bicycle uses exact prior entrance and independently scoped Cycle Shop actor, not a broad alias',async()=>{
 const Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs'),R=require('./regional-room-appearance-fixtures.cjs'),ref=R.read('Eterna City','Sinnoh'),alias=R.read('T.G. Eterna Building','Sinnoh');
 const prior=Q.guideObjectiveDescriptor(alias,JSON.stringify([ref.routeId,'trainers','npc:sinnoh:eterna-city:commander-jupiter'])),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','bike']));
 const dir={unit:32,names:{72:'T.G. Eterna Building · 1F',65:'Eterna City',71:'Cycle Shop · section 71'},groups:{'T.G. Eterna Building':['72'],'Eterna City':['65'],'Cycle Shop':['71']}};
 const d=(key,x,z,target,arrival)=>({key,x,z,target,arrival,type:'warp',status:'linked',footprint:[1,1]});
 const room=(bounds,markers)=>{const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h,image:'terrain'}],markers}};
 const bike=L.regionalMarkerAnnotation('CPUE','71',L.regionalActorRecords.find(r=>r.code==='CPUE'&&r.section==='71'&&r.key==='o0'));
 const sections={'72':room([0,0,1,1],[d('w0',7,15,65,[305,530])]),'65':room([9,16,10,17],[d('w0',305,530,72,[7,15]),d('w1',310,539,71,[5,9])]),'71':room([0,0,1,1],[d('w0',5,9,65,[310,539]),bike])};
 const args={client:{async section(_,id){return{section:sections[id]}}},region:'CPUE',release,directory:dir,targets:{prior,goal,hasPrior:true},matcher:Q.guideObjectiveMarker,areaResolver:Q.regionalAreaName,roomMatcher:Q.guideRoomMatch};
 const p=await V.planGuideDoorwayApproach(args);assert.deepEqual(p.rooms.map(r=>r.section),['72','65','71']);assert.equal(p.sourceLeg,false);assert.equal(p.rooms[1].walkSupported,true);
 for(const modified of [{...bike,x:4},{...bike,graphics:16},{...bike,referenceGift:false},{...bike,referenceLabel:'Different person'}]){
  sections['71'].markers[1]=modified;assert.equal(await V.planGuideDoorwayApproach(args),null);
 }
 sections['71'].markers[1]=bike;
 assert.equal(await V.planGuideDoorwayApproach({...args,targets:{...args.targets,prior:null}}),null);
 assert.equal(await V.planGuideDoorwayApproach({...args,targets:{...args.targets,goal:{...goal,id:'unrelated'}}}),null);
 dir.names['71']='Cycle Shop · Wrong room';assert.equal(await V.planGuideDoorwayApproach(args),null);
});
test('recorded cross-map prior reuses the same exact actionable scene, preserving canonical keys only',()=>{
 const C=require('../v5-challenge.js'),R=require('./regional-room-appearance-fixtures.cjs'),Q=require('../v5-map-npc-card.js');
 const cases=[
 ['sinnoh:eterna-city','trainers','npc:sinnoh:eterna-city:commander-jupiter','T.G. Eterna Building','72'],
 ['kanto:route-24','trainers','npc:kanto:route-24:rival-gary','Cerulean City','3_3'],
 ['unova:castelia-city','trainers','npc:unova:castelia-city:rival-bianca','Castelia Gate','51'],
 ['unova:nimbasa-city','items','prop','Musical Theater','77'],
 ['unova:nimbasa-city','items','echo','Musical Theater','77'],
 ['unova:mistralton-cave','items','revive','Guidance Chamber','335'],
 ['unova:mistralton-cave','items','dusk','Guidance Chamber','335'],
 ['unova:mistralton-cave','items','rare','Guidance Chamber','335'],
 ['unova:mistralton-cave','items','carbos','Guidance Chamber','335'],
 ['unova:mistralton-cave','items','great-guidance','Guidance Chamber','335'],
 ['sinnoh:hearthome-city','guide-action','sinnoh-hearthome-contest','Contest Hall','117'],
 ['sinnoh:sunyshore-city','guide-action','sunyshore-lighthouse-volkner','Vista Lighthouse','164'],
 ['johto:goldenrod-city','guide-action','radio-disguise','Goldenrod Tunnel','199'],
 ['johto:route-29','guide-action','johto-route29-rival','Cherrygrove City','67'],
 ['unova:route-6','guide-action','route6-clay-clearance','Chargestone Cave','194'],
 ['sinnoh:veilstone-city','guide-action','veilstone-hq-resolution','Galactic HQ','494'],
 ['sinnoh:veilstone-city','guide-action','sinnoh-warehouse-fly','Galactic Warehouse','143'],
 ['hoenn:mossdeep-space-center','guide-action','hoenn-space-center','Mossdeep City','14_10'],
 ['kanto:rocket-game-corner','guide-action','kanto-hideout-poster','Celadon City','10_14']
 ];
 for(const [route,kind,id,area,section] of cases){
  const r=R.routes.get(route),key=JSON.stringify([route,kind,id]),p=C.guideMapPriorLocation(r,key);
  assert(p,id);assert.equal(p.area,area);assert.equal(p.crossArea,true);
  const d=Q.guideObjectiveDescriptor(R.read(area,r.region),p.goal);assert.equal(d.section,section,id);
  assert.equal(C.guideMapPriorLocation(r,JSON.stringify([route,kind,id+'-unknown'])),null,id);
  assert.equal(C.guideMapPriorLocation(r,JSON.stringify(['wrong',kind,id])),null,id);
 }
 assert.equal(C.guideMapPriorLocation(R.routes.get('sinnoh:eterna-city'),JSON.stringify(['sinnoh:eterna-city','items','bike'])),null);
 assert.equal(C.guideMapPriorLocation(R.routes.get('sinnoh:eterna-city'),'invalid'),null);
});
test('ordinary Unova departure retains a prior alias only in the same canonical route',()=>{
 const C=require('../v5-challenge.js'),R=require('./regional-room-appearance-fixtures.cjs');
 for(const [route,kind,id,alias] of [['unova:castelia-city','trainers','npc:unova:castelia-city:rival-bianca','Castelia Gate'],['unova:nimbasa-city','items','prop','Musical Theater'],['unova:nimbasa-city','items','echo','Musical Theater'],...['revive','dusk','rare','carbos','great-guidance'].map(id=>['unova:mistralton-cave','items',id,'Guidance Chamber'])]){
  const r=R.routes.get(route),key=JSON.stringify([route,kind,id]);assert.deepEqual(C.guideMapDeparturePriorLocation(r,key),{area:alias,goal:key,crossArea:true},id);
 }
 const route='unova:route-6',r=R.routes.get(route),key=JSON.stringify([route,'guide-action','route6-clay-clearance']);assert(C.guideMapPriorLocation(r,key));assert.equal(C.guideMapDeparturePriorLocation(r,key),null,'do not route back from another canonical area');
 assert.equal(C.guideMapDeparturePriorLocation(R.routes.get('sinnoh:eterna-city'),JSON.stringify(['sinnoh:eterna-city','trainers','npc:sinnoh:eterna-city:commander-jupiter'])),null);
});
