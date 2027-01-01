'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{objectiveMapHref}=require('../v5-area-browser.js'),Q=require('../v5-map-npc-card.js');
const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),index=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
test('Wiki map links keep exact route, kind and record identity, including same-named items',()=>{
 const r=routes.find(r=>r.id==='sinnoh:oreburgh-gate'),id='rock-smash',href=objectiveMapHref(r,'items',id,'https:'),q=new URL(href,'https://fixture.invalid').searchParams,key=q.get('goal');
 assert.equal(q.get('locate'),'1');assert.equal(q.get('area'),r.name);assert.equal(q.get('region'),r.region);assert.deepEqual(JSON.parse(key),[r.id,'items',id]);
 assert.equal(Q.wikiMapRecord(r,key,r.region,r.name).name,'HM - Rock Smash');assert.match(Q.wikiMapRecord(r,key,r.region,r.name).location,/west entrance/);
 const ref=index(r.name,r.region);assert.deepEqual(Q.wikiMapRecord(ref,key,r.region,r.name),Q.wikiMapRecord(r,key,r.region,r.name));
 assert.equal(Q.guideObjectiveDescriptor(ref,key).section,'258');
 assert.equal(objectiveMapHref(r,'items','missing','https:'),null);assert.equal(objectiveMapHref(r,'items',id,'file:'),null);
 assert.equal(objectiveMapHref({...r,referenceOnly:true},'items',id,'https:'),null);
 assert.equal(objectiveMapHref({...r,items:[...r.items,r.items.find(i=>i.id===id)]},'items',id,'https:'),null);
 assert.equal(Q.wikiMapRecord(ref,key,'Johto',r.name),null);assert.equal(Q.wikiMapRecord(ref,key,r.region,'Oreburgh City'),null);
 assert.equal(Q.wikiMapRecord({...ref,gifts:[...ref.gifts,ref.gifts.find(i=>i.id===id)]},key,r.region,r.name),null);
 assert.equal(Q.wikiMapRecord({...ref,requestedArea:'Other area'},key,r.region,r.name),null);
 assert.equal(Q.wikiMapRecord(ref,'["sinnoh:oreburgh-gate","items","unknown"]',r.region,r.name),null);
});
test('same item names or unit/room aliases never substitute a different canonical record',()=>{
 for(const r of routes.filter(r=>['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(r.region))){
  for(const kind of ['items','trainers'])for(const entry of r[kind]||[]){
   const u=objectiveMapHref(r,kind,entry.id,'http:');if(!u)continue;
   const key=new URL(u,'http://fixture.invalid').searchParams.get('goal');
   assert.deepEqual(JSON.parse(key),[r.id,kind,entry.id]);
   const record=Q.wikiMapRecord(r,key,r.region,r.name);assert.equal(record?.name,entry.name);
  }
 }
});
test('all five regions expose only unique source-listed NPC cards; derived clues have no NPC lookup URL',()=>{
 const A=require('../v5-route-tools.js'),counts={};let derived=0;
 for(const r of routes)for(const n of A.npcInteractionCards(r)){
  const href=objectiveMapHref(r,'npcs',n.id,'https:');
  if(n.derived){assert.equal(href,null);derived++;continue}
  assert.ok(href,r.id+' '+n.id);
  const key=new URL(href,'https://fixture.invalid').searchParams.get('goal');
  assert.deepEqual(JSON.parse(key),[r.id,'npcs',n.id]);
  const ref=index(r.name,r.region),rec=Q.wikiMapRecord(ref,key,r.region,r.name);
  assert.ok(rec,r.id+' '+n.id);assert.equal(Q.wikiMapRecord(r,key,r.region,r.name).name,n.name);
  const d=Q.wikiMapDescriptor(ref,key,r.region,r.name);
  const c=counts[r.region]??={cards:0,targets:0};c.cards++;if(d){c.targets++;assert.equal(d.area,r.name);assert.equal(d.region,r.region);assert.ok(!d.sharedMembers&&!d.sharedGuideTarget);}
 }
 assert.deepEqual(counts,{Unova:{cards:43,targets:35},Kanto:{cards:21,targets:13},Johto:{cards:30,targets:19},Hoenn:{cards:48,targets:37},Sinnoh:{cards:49,targets:35}});assert.equal(derived,317);
});
test('NPC links and map records reject duplicates, collisions, invalid provenance and wrong area',()=>{
 const r=routes.find(r=>r.id==='sinnoh:oreburgh-gate'),n=r.npcs[0],ref=index(r.name,r.region),key=JSON.stringify([r.id,'npcs',n.id]);
 assert.equal(Q.wikiMapDescriptor(ref,key,r.region,r.name).key,'o10');
 for(const patch of [{derived:true},{identityUnknown:true},{stageUnresolved:true},{reportedUnavailable:true},{source:null},{source:'http://invalid'},{name:''}]){
  const copy={...n,...patch};
  assert.equal(objectiveMapHref({...r,npcs:[copy]},'npcs',n.id,'https:'),null);
  assert.equal(Q.wikiMapRecord({...ref,npcs:[copy]},key,r.region,r.name),null);
 }
 assert.equal(objectiveMapHref({...r,npcs:[n,n]},'npcs',n.id,'https:'),null);
 assert.equal(objectiveMapHref({...r,items:[{id:n.id}]},'npcs',n.id,'https:'),null);
 for(const changed of [{npcs:[n,n]},{trainers:[{id:n.id}]},{gifts:[{id:n.id}]},{requestedArea:'Other'},{routeId:'sinnoh:other'},{area:'Other'}]){
  assert.equal(Q.wikiMapRecord({...ref,...changed},key,r.region,r.name),null);
  assert.equal(Q.wikiMapDescriptor({...ref,...changed},key,r.region,r.name),null);
 }
 assert.equal(Q.wikiMapDescriptor(ref,key,'Kanto',r.name),null);
 assert.equal(Q.wikiMapDescriptor(ref,key,r.region,'Other'),null);
});
test('NPC shared group references do not select an arbitrary actor; exact rooms and source-only directions remain available',()=>{
 const r=routes.find(r=>r.id==='sinnoh:route-210'),n=r.npcs.find(n=>/psyduck-roadblock/.test(n.id)),ref=index(r.name,r.region),key=JSON.stringify([r.id,'npcs',n.id]);
 assert.ok(Q.guideObjectiveDescriptor(ref,key).sharedMembers);
 assert.ok(Q.wikiMapRecord(ref,key,r.region,r.name));assert.equal(Q.wikiMapDescriptor(ref,key,r.region,r.name),null);
 const town=routes.find(r=>r.id==='unova:nuvema-town'),refs=index(town.name,town.region);
 for(const [id,kind] of [['looker','rooms'],['mother',undefined],['juniper','npcs']]){
  const k=JSON.stringify([town.id,'npcs','interaction:unova:nuvema-town:'+id]);
  assert.ok(Q.wikiMapRecord(refs,k,town.region,town.name));assert.equal(Q.wikiMapDescriptor(refs,k,town.region,town.name)?.kind,kind);
 }
});

test('all five regions reject historical and unresolved item identities in both Wiki and native-map lookups',()=>{
 const totals={current:0,historical:0,unknown:0};
 for(const r of routes)for(const i of r.items||[]){
  const key=JSON.stringify([r.id,'items',i.id]),href=objectiveMapHref(r,'items',i.id,'https:');
  if(i.reportedUnavailable||i.identityUnknown){
   totals[i.reportedUnavailable?'historical':'unknown']++;
   assert.equal(href,null,key);assert.equal(Q.wikiMapRecord(r,key,r.region,r.name),null,key);
   const ref=index(r.name,r.region);if(ref){assert.equal(Q.wikiMapRecord(ref,key,r.region,r.name),null,key);assert.equal(Q.wikiMapDescriptor(ref,key,r.region,r.name),null,key)}
  }else{assert.ok(href,key);assert.equal(Q.wikiMapRecord(r,key,r.region,r.name)?.name,i.name);totals.current++}
 }
 assert.deepEqual(totals,{current:2297,historical:25,unknown:8});
 const r=routes.find(r=>r.id==='sinnoh:oreburgh-gate'),i=r.items.find(i=>i.id==='rock-smash'),key=JSON.stringify([r.id,'items',i.id]);
 for(const patch of [{reportedUnavailable:true},{identityUnknown:true},{stageUnresolved:true},{derived:true},{name:''}]){
  const copy={...i,...patch},area={...r,items:[copy]};assert.equal(objectiveMapHref(area,'items',i.id,'https:'),null);assert.equal(Q.wikiMapRecord(area,key,r.region,r.name),null);
 }
 const collision={...r,trainers:[{id:i.id,name:'Different actor'}]};
 assert.equal(objectiveMapHref(collision,'items',i.id,'https:'),null);assert.equal(Q.wikiMapRecord(collision,key,r.region,r.name),null);
});

test('unlinked story and battle rewards retain their canonical source details without becoming pickup or gift markers',()=>{
 let total=0,sourceOnly=0;
 for(const r of routes)for(const i of r.items.filter(i=>i.kind==='reward'&&!i.reportedUnavailable)){
  total++;
  const ref=index(r.name,r.region),key=JSON.stringify([r.id,'items',i.id]),expected=Q.wikiMapRecord(r,key,r.region,r.name);
  assert.ok(expected,key);assert.deepEqual(Q.wikiMapRecord(ref,key,r.region,r.name),expected,key);
  if(ref.rewards.some(x=>x.id===i.id)){
   sourceOnly++;assert.equal(ref.gifts.some(x=>x.id===i.id),false);assert.equal(ref.collectibles.some(x=>x.id===i.id),false);
   assert.equal(Q.wikiMapDescriptor(ref,key,r.region,r.name),null,key);
   assert.equal(Q.wikiMapRecord({...ref,rewards:[...ref.rewards,i]},key,r.region,r.name),null,key);
   assert.equal(Q.wikiMapRecord({...ref,rewards:ref.rewards.map(x=>x.id===i.id?{...x,identityUnknown:true}:x)},key,r.region,r.name),null,key);
  }
 }
 assert.equal(total,28);assert.equal(sourceOnly,27);
});

test('four hidden pickups with no exact marker open reviewed original area or floor only',()=>{
 const V=require('../v5-incremental-map-viewer.js'),D=require('../v5-map-story-reference-data.js');
 const cases=[['sinnoh:route-206','pp','350'],['sinnoh:mt-coronet','3f-super-repel-1','209'],['hoenn:safari-zone','nugget-hidden','26_13'],['johto:route-41','dust-ne','95']];
 for(const [area,id,section] of cases){
  const r=routes.find(x=>x.id===area),ref=index(r.name,r.region),key=JSON.stringify([area,'items',id]),d=Q.wikiMapDescriptor(ref,key,r.region,r.name);
  assert.equal(d.section,section);assert.equal(d.kind,'rooms');assert.equal(d.roomOnly,true);assert.ok(d.message);
  assert.equal(Q.guideObjectiveMarker(d,section,[]),null);
  const spec=D.additionalRegionalCollectionRooms.find(x=>x.routeId===area&&x.id===id);
  const directory={names:{[section]:spec.label},groups:{[spec.group]:[section]}};
  assert.equal(V.guideRoomSection(directory,d,Q.guideRoomMatch),section);
  assert.equal(V.guideRoomSection({...directory,names:{...directory.names,wrong:spec.label}},d,Q.guideRoomMatch),null);
  assert.equal(Q.wikiMapDescriptor({...ref,collectibles:ref.collectibles.map(x=>x.id===id?{...x,location:'changed'}:x)},key,r.region,r.name),null);
  assert.equal(Q.wikiMapDescriptor({...ref,source:{...ref.source,url:'https://example.invalid/changed'}},key,r.region,r.name),null);
  if(id==='dust-ne'){assert.equal(Q.wikiMapDescriptor({...ref,mapObjectiveItemLinks:ref.mapObjectiveItemLinks.filter(l=>l.key!=='b3')},key,r.region,r.name),null);assert.equal(Q.wikiMapDescriptor({...ref,source:{...ref.source,revision:'changed'}},key,r.region,r.name),null);}
 }
});

test('approved original directories match hidden-item room references without claiming current coordinates',{skip:!process.env.HOENN_OPENING_METADATA||!process.env.SINNOH_SOURCE_METADATA},()=>{
 const V=require('../v5-incremental-map-viewer.js'),files={Sinnoh:process.env.SINNOH_SOURCE_METADATA,Hoenn:process.env.HOENN_OPENING_METADATA};
 const cases=[['sinnoh:route-206','pp','350'],['sinnoh:mt-coronet','3f-super-repel-1','209'],['hoenn:safari-zone','nugget-hidden','26_13'],['johto:route-41','dust-ne','95']];
 for(const [area,id,section] of cases.filter(x=>!x[0].startsWith('johto:'))){
  const r=routes.find(x=>x.id===area),ref=index(r.name,r.region),key=JSON.stringify([area,'items',id]),d=Q.wikiMapDescriptor(ref,key,r.region,r.name);
  const data=JSON.parse(fs.readFileSync(files[r.region],'utf8')).regions[r.region==='Sinnoh'?'CPUE':'BPEE'],s=data.sections[section];
  assert.ok(s);assert.equal(V.guideRoomSection(data,d,Q.guideRoomMatch),section);
  assert.equal(s.complete_terrain,true);assert.equal(Q.guideObjectiveMarker(d,section,s.markers),null);
 }
});

test('Iron Plate retains source directions but no map descriptor until the missing southeast chunk is restored',()=>{const ref=index('Iron Island','Sinnoh'),key=JSON.stringify([ref.routeId,'items','hidden-iron-plate']);assert.match(Q.wikiMapRecord(ref,key,'Sinnoh','Iron Island').location,/southeast map chunk is missing/);assert.equal(Q.wikiMapDescriptor(ref,key,'Sinnoh','Iron Island'),null);});

test('approved original Route 41 directory retains both hidden item references',{skip:!process.env.JOHTO_SOURCE_METADATA},()=>{
 const V=require('../v5-incremental-map-viewer.js'),ref=index('Route 41','Johto'),key=JSON.stringify([ref.routeId,'items','dust-ne']),d=Q.wikiMapDescriptor(ref,key,'Johto','Route 41'),data=JSON.parse(fs.readFileSync(process.env.JOHTO_SOURCE_METADATA,'utf8')).regions.IPKE;
 assert.equal(V.guideRoomSection(data,d,Q.guideRoomMatch),'95');
 const markers=data.sections['95'].markers;
 for(const [key,script] of [['b3',8173],['b4',8172]])assert.equal(markers.filter(m=>m.key===key&&m.script===script&&m.type==='background'&&m.native_type===2).length,1);
 assert.equal(Q.guideObjectiveMarker(d,'95',markers),null);
});
