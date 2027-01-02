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
 assert.deepEqual(counts,{Unova:{cards:43,targets:43},Kanto:{cards:21,targets:21},Johto:{cards:30,targets:29},Hoenn:{cards:48,targets:48},Sinnoh:{cards:49,targets:48}});assert.equal(derived,317);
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
 assert.ok(Q.wikiMapRecord(ref,key,r.region,r.name));const group=Q.wikiMapDescriptor(ref,key,r.region,r.name);assert.equal(group.wikiSharedNpcSceneOnly,true);assert.equal(group.roomOnly,true);assert.equal(Q.guideObjectiveMarker(group,group.section,[]),null);
 const town=routes.find(r=>r.id==='unova:nuvema-town'),refs=index(town.name,town.region);
 for(const [id,kind] of [['looker','rooms'],['mother','rooms'],['juniper','npcs']]){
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
   if((ref.battleRewardLinks.some(x=>x.id===i.id)||require('../v5-map-story-reference-data.js').wikiRewardRooms.some(s=>s.routeId===r.id&&s.item.id===i.id)||require('../v5-map-story-reference-data.js').wikiSourceItemRooms.some(s=>s.routeId===r.id&&s.item.id===i.id))&&Q.wikiMapDescriptor(ref,key,r.region,r.name)){const d=Q.wikiMapDescriptor(ref,key,r.region,r.name);assert.equal(d.kind,'rooms');assert.equal(Q.guideObjectiveMarker(d,d.section,[]),null);}else assert.equal(Q.wikiMapDescriptor(ref,key,r.region,r.name),null,key);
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

test('two source-listed visible items open correct original floors and refuse ambiguous or stale context',()=>{
 const V=require('../v5-incremental-map-viewer.js');
 for(const [area,id,section,labels] of [['sinnoh:route-205','repel-n','349',{'347':'Route 205','349':'Route 205','348':'Route 205 · section 348'}],['kanto:silph-co','2f-tm-thunder-wave','1_48',{'1_48':'Silph Co. · 2F'}]]){
  const r=routes.find(x=>x.id===area),ref=index(r.name,r.region),key=JSON.stringify([area,'items',id]),d=Q.wikiMapDescriptor(ref,key,r.region,r.name);
  assert.equal(d.section,section);assert.equal(d.roomOnly,true);assert.equal(Q.guideObjectiveMarker(d,section,[]),null);
  const dir={names:labels,groups:{[r.name]:Object.keys(labels)}};assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),section);
  if(id==='repel-n'){assert.equal(V.guideRoomSection({...dir,names:{...dir.names,999:'Route 205'}},d,Q.guideRoomMatch),null);assert.equal(Q.wikiMapDescriptor({...ref,mapObjectiveItemLinks:ref.mapObjectiveItemLinks.filter(l=>l.id!=='guard')},key,r.region,r.name),null);}
  assert.equal(Q.wikiMapDescriptor({...ref,collectibles:ref.collectibles.map(x=>x.id===id?{...x,location:'changed'}:x)},key,r.region,r.name),null);
 }
});

test('approved original North Route 205 and Silph 2F directories retain room-only context',{skip:!process.env.SINNOH_SOURCE_METADATA||!process.env.KANTO_SOURCE_METADATA},()=>{
 const V=require('../v5-incremental-map-viewer.js');
 for(const [area,region,id,section,file,code] of [['Route 205','Sinnoh','repel-n','349',process.env.SINNOH_SOURCE_METADATA,'CPUE'],['Silph Co.','Kanto','2f-tm-thunder-wave','1_48',process.env.KANTO_SOURCE_METADATA,'BPRE']]){
  const ref=index(area,region),key=JSON.stringify([ref.routeId,'items',id]),d=Q.wikiMapDescriptor(ref,key,region,area),data=JSON.parse(fs.readFileSync(file,'utf8')).regions[code],s=data.sections[section];
  assert.equal(V.guideRoomSection(data,d,Q.guideRoomMatch),section);assert.equal(s.complete_terrain,true);assert.equal(Q.guideObjectiveMarker(d,section,s.markers),null);
 }
});

test('five source-linked story rewards select original battle rooms without crediting battles or pickup positions',()=>{
 const V=require('../v5-incremental-map-viewer.js'),D=require('../v5-map-story-reference-data.js'),A=require('../v5-route-tools.js');
 const specs=D.additionalRegionalCollectionRooms.filter(x=>x.battleReward);assert.equal(specs.length,5);
 for(const s of specs){
  const route=routes.find(x=>x.id===s.routeId),ref=index(route.name,route.region),key=JSON.stringify([s.routeId,'items',s.id]),d=Q.wikiMapDescriptor(ref,key,route.region,route.name),prereq=A.battleRewardPrerequisites(route,s.id)[0],link=ref.battleRewardLinks.find(x=>x.id===s.id);
  assert.equal(d.kind,'rooms');assert.equal(d.section,s.section);assert.equal(d.roomOnly,true);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  assert.equal(V.guideRoomSection({names:{[s.section]:s.label},groups:{[s.group]:[s.section]}},d,Q.guideRoomMatch),s.section);
  assert.equal(link.trainers.length,s.battleReward.trainers.length);assert.equal(prereq.marked,0);assert.ok(!Object.hasOwn(link,'marked'));assert.ok(link.trainers.every(t=>!Object.hasOwn(t,'marked')));
  const altered=(patch)=>({...ref,battleRewardLinks:ref.battleRewardLinks.map(x=>x.id===s.id?{...x,...patch}:x)});
  for(const patch of [{source:'https://example.invalid/stale'},{note:'changed'},{key:'wrong'},{trainers:link.trainers.slice(1)},{trainers:[...link.trainers,link.trainers[0]]}])assert.equal(Q.wikiMapDescriptor(altered(patch),key,route.region,route.name),null);
  assert.equal(Q.wikiMapDescriptor({...ref,battleRewardLinks:[...ref.battleRewardLinks,link]},key,route.region,route.name),null);
  assert.equal(Q.wikiMapDescriptor({...ref,trainers:ref.trainers.filter(t=>t.id!==link.trainers[0].id)},key,route.region,route.name),null);
  assert.equal(Q.wikiMapDescriptor({...ref,rewards:ref.rewards.map(x=>x.id===s.id?{...x,availabilityDisputed:true}:x)},key,route.region,route.name),null);
 }
});
test('approved regional original directories match all five source reward rooms',{skip:!process.env.HOENN_OPENING_METADATA||!process.env.SINNOH_SOURCE_METADATA||!process.env.KANTO_SOURCE_METADATA},()=>{
 const V=require('../v5-incremental-map-viewer.js'),D=require('../v5-map-story-reference-data.js'),files={Hoenn:process.env.HOENN_OPENING_METADATA,Sinnoh:process.env.SINNOH_SOURCE_METADATA,Kanto:process.env.KANTO_SOURCE_METADATA};
 for(const s of D.additionalRegionalCollectionRooms.filter(x=>x.battleReward)){
  const ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'items',s.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),data=JSON.parse(fs.readFileSync(files[s.region],'utf8')).regions[s.code],sec=data.sections[s.section];
  assert.equal(V.guideRoomSection(data,d,Q.guideRoomMatch),s.section);assert.equal(sec.complete_terrain,true);assert.equal(Q.guideObjectiveMarker(d,s.section,sec.markers),null);
  for(const t of s.battleReward.trainers)assert.equal(sec.markers.filter(m=>m.key===t.key&&m.script===t.script).length,1,t.id);
 }
});

test('160 already-reviewed original trainer references remain searchable while battle stage is unresolved',()=>{
 const L=require('../beta-map-content-links.cjs'),codes={Kanto:'BPRE',Johto:'IPKE',Hoenn:'BPEE',Sinnoh:'CPUE'},counts={};
 for(const r of routes){const ref=index(r.name,r.region);
  for(const t of r.trainers){
   const key=JSON.stringify([r.id,'trainers',t.id]),d=Q.wikiMapDescriptor(ref,key,r.region,r.name);
   if(!d?.wikiTrainerReferenceOnly)continue;
   counts[r.region]=(counts[r.region]||0)+1;
   assert.equal(t.stageUnresolved,true);assert.equal(Q.wikiMapRecord(ref,key,r.region,r.name).battleStageUnresolved,true);
   assert.equal(Q.guideObjectiveDescriptor(ref,key),null,'guide must not acquire unresolved trainer destination');
   const row=L.regionalActorRecords.find(x=>x.code===codes[r.region]&&x.section===d.section&&x.key===d.key);
   assert.ok(row);assert.equal(row.trainerId,t.id);
   const marker=L.regionalMarkerAnnotation(row.code,row.section,{...row,...(row.originalTrainerId!==undefined?{trainerId:row.originalTrainerId}:{})});
   assert.equal(Q.guideObjectiveMarker(d,d.section,[marker])?.referenceMapOnly,true);
   for(const changed of [{referenceLabel:'stale'},{referenceSource:'https://example.invalid/'},{referenceTrainer:false},{script:999999}])assert.equal(Q.guideObjectiveMarker(d,d.section,[{...marker,...changed}]),null);
   assert.equal(Q.guideObjectiveMarker(d,d.section,[marker,marker]),null);
   const stale={...ref,trainers:ref.trainers.map(x=>x.id===t.id?{...x,identityUnknown:true}:x)};
   assert.equal(Q.wikiMapDescriptor(stale,key,r.region,r.name),null);
   const address=d.section+':'+d.key,links=ref.mapInteractionLinks;
   assert.equal(Q.wikiMapDescriptor({...ref,mapInteractionLinks:{...links,[address]:{...links[address],name:'wrong trainer'}}},key,r.region,r.name),null);
   assert.equal(Q.wikiMapDescriptor({...ref,mapInteractionLinks:{...links,[d.section+':duplicate']:links[address]}},key,r.region,r.name),null);
  }
 }
 assert.deepEqual(counts,{Sinnoh:69,Johto:38,Hoenn:3,Kanto:50});
});
test('all 160 Wiki-only trainer targets match approved original native marker facts',{skip:!process.env.HOENN_OPENING_METADATA||!process.env.SINNOH_SOURCE_METADATA||!process.env.KANTO_SOURCE_METADATA||!process.env.JOHTO_SOURCE_METADATA},()=>{
 const L=require('../beta-map-content-links.cjs'),codes={Kanto:'BPRE',Johto:'IPKE',Hoenn:'BPEE',Sinnoh:'CPUE'},files={Kanto:process.env.KANTO_SOURCE_METADATA,Johto:process.env.JOHTO_SOURCE_METADATA,Hoenn:process.env.HOENN_OPENING_METADATA,Sinnoh:process.env.SINNOH_SOURCE_METADATA},data=Object.fromEntries(Object.entries(files).map(([r,f])=>[r,JSON.parse(fs.readFileSync(f,'utf8')).regions[codes[r]]]));let count=0;
 for(const r of routes){const ref=index(r.name,r.region);for(const t of r.trainers){const d=Q.wikiMapDescriptor(ref,JSON.stringify([r.id,'trainers',t.id]),r.region,r.name);if(!d?.wikiTrainerReferenceOnly)continue;
  const rows=data[r.region].sections[d.section].markers.filter(m=>m.key===d.key);assert.equal(rows.length,1,t.id);
  const marker=L.regionalMarkerAnnotation(codes[r.region],d.section,rows[0]);assert.equal(Q.guideObjectiveMarker(d,d.section,[marker])?.referenceMapOnly,true,t.id);count++;
 }}
 assert.equal(count,160);
});

test('nine reviewed pairs select their shared original room without choosing a primary sprite or allowing Guide progress',()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js');
 assert.equal(D.wikiTrainerGroupRooms.length,9);
 for(const s of D.wikiTrainerGroupRooms){
  const ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'trainers',s.trainerId]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);
  assert.equal(d.wikiTrainerGroupOnly,true);assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);
  assert.equal(V.guideRoomSection({names:{[s.section]:s.label},groups:{[s.group]:[s.section]}},d,Q.guideRoomMatch),s.section);
  assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  const link=s.markers[0].address,links=ref.mapInteractionLinks;
  assert.equal(Q.wikiMapDescriptor({...ref,mapInteractionLinks:Object.fromEntries(Object.entries(links).filter(([k])=>k!==link))},key,s.region,s.area),null);
  assert.equal(Q.wikiMapDescriptor({...ref,mapInteractionLinks:{...links,[link]:{...links[link],script:999999}}},key,s.region,s.area),null);
  assert.equal(Q.guideRoomMatch({...d,section:'999'}),null);
 }
 const h=index('Hearthome City','Sinnoh');for(const t of h.trainers.filter(t=>['School Kid Mackenzie','Ace Trainer Allen','School Kid Chance','Ace Trainer Catherine'].includes(t.name))){const d=Q.wikiMapDescriptor(h,JSON.stringify([h.routeId,'trainers',t.id]),h.region,h.area);assert.equal(d.wikiSourceTrainerRoomOnly,true);assert.equal(d.section,'88');assert.equal(Q.guideObjectiveMarker(d,'88',[]),null);}
});
test('both native markers for each Wiki-only pair exist in the exact approved original section',{skip:!process.env.SINNOH_SOURCE_METADATA||!process.env.KANTO_SOURCE_METADATA||!process.env.JOHTO_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),L=require('../beta-map-content-links.cjs'),codes={Kanto:'BPRE',Johto:'IPKE',Sinnoh:'CPUE'},files={Kanto:process.env.KANTO_SOURCE_METADATA,Johto:process.env.JOHTO_SOURCE_METADATA,Sinnoh:process.env.SINNOH_SOURCE_METADATA},data=Object.fromEntries(Object.entries(files).map(([r,f])=>[r,JSON.parse(fs.readFileSync(f,'utf8')).regions[codes[r]]]));
 for(const s of D.wikiTrainerGroupRooms){const ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'trainers',s.trainerId]),s.region,s.area),dir=data[s.region],section=dir.sections[s.section];
  assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(section.complete_terrain,true);
  for(const t of s.markers){const rows=section.markers.filter(m=>m.key===t.key&&m.script===t.script);assert.equal(rows.length,1);
   const m=L.regionalMarkerAnnotation(codes[s.region],s.section,rows[0]);assert.equal(m.referenceTrainer,true);assert.equal(m.referenceLabel,s.name);}
  assert.equal(Q.guideObjectiveMarker(d,s.section,section.markers),null);
 }
});

test('five anonymous Weather Institute Grunts use exact first-visit floor context, not an invented battle order',()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),ref=index('Weather Institute','Hoenn'),specs=D.additionalRegionalTrainerRooms;
 assert.deepEqual(specs.map(s=>[s.section,s.trainers.length]),[['32_0',2],['32_1',3]]);
 for(const s of specs)for(const t of s.trainers){
  const key=JSON.stringify([s.routeId,'trainers',t.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);
  assert.equal(d.kind,'rooms');assert.equal(d.section,s.section);assert.equal(d.roomOnly,true);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  assert.equal(V.guideRoomSection({names:{[s.section]:s.label},groups:{[s.group]:[s.section]}},d,Q.guideRoomMatch),s.section);
  const stale={...ref,trainers:ref.trainers.map(x=>x.id===t.id?{...x,floor:'Other'}:x)};
  assert.equal(Q.guideObjectiveDescriptor(stale,key),null);
  const other=s.trainers.find(x=>x.id!==t.id);assert.equal(Q.guideObjectiveDescriptor({...ref,trainers:ref.trainers.filter(x=>x.id!==other.id)},key),null);
  assert.equal(Q.guideObjectiveDescriptor({...ref,trainers:ref.trainers.map(x=>x.id===t.id?{...x,rematchListed:true}:x)},key),null);
 }
});
test('approved original Weather Institute directory matches both exact room references',{skip:!process.env.HOENN_OPENING_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),ref=index('Weather Institute','Hoenn'),data=JSON.parse(fs.readFileSync(process.env.HOENN_OPENING_METADATA,'utf8')).regions.BPEE;
 for(const s of D.additionalRegionalTrainerRooms){const d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'trainers',s.trainers[0].id]),s.region,s.area),section=data.sections[s.section];assert.equal(V.guideRoomSection(data,d,Q.guideRoomMatch),s.section);assert.equal(section.complete_terrain,true);assert.equal(Q.guideObjectiveMarker(d,s.section,section.markers),null);}
});

test('nine Johto Victory Road source-listed items open exact original floors without inferring pickup positions',()=>{
 const V=require('../v5-incremental-map-viewer.js'),D=require('../v5-map-story-reference-data.js'),fixture=require('./johto-finale-scene-fixtures.cjs'),ref=index('Victory Road','Johto'),specs=D.additionalRegionalCollectionRooms.filter(s=>s.routeId==='johto:victory-road');
 assert.equal(specs.length,9);assert.deepEqual(specs.map(s=>s.section),['124','124','124','178','178','178','179','179','179']);
 for(const s of specs){const key=JSON.stringify([s.routeId,'items',s.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);
  assert.equal(d.kind,'rooms');assert.equal(d.johtoFinaleRoom,true);assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(V.guideRoomSection(fixture.directory,d,Q.guideRoomMatch),s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  assert.equal(V.guideRoomSection({...fixture.directory,groups:{...fixture.directory.groups,'Victory Road':['124','179']}},d,Q.guideRoomMatch),null);
  assert.equal(Q.wikiMapDescriptor({...ref,collectibles:ref.collectibles.map(x=>x.id===s.id?{...x,floor:'Wrong floor'}:x)},key,s.region,s.area),null);
 }
});

test('eight exact source-listed NPC gift roles locate the existing original interaction, never a separate pickup',()=>{
 const L=require('../beta-map-content-links.cjs'),codes={Kanto:'BPRE',Johto:'IPKE',Hoenn:'BPEE',Sinnoh:'CPUE'},cases=[
 ['hoenn:littleroot-town','rival','1_4','object2'],['sinnoh:sandgem-town','oak','422','o4'],['johto:route-29','catch-tutorial','33','o6'],['sinnoh:jubilife-city','looker','3','o31'],['sinnoh:jubilife-city','tv-employee','3','o30'],['sinnoh:route-202','catching-guide','343','o3'],['johto:route-31','gate-guide','97','o1'],['hoenn:rustboro-city','devon-employee','0_3','object8']
 ];
 for(const [area,suffix,section,markerKey] of cases){
  const r=routes.find(x=>x.id===area),id='interaction:'+area+':'+suffix,n=r.npcs.find(x=>x.id===id),ref=index(r.name,r.region),key=JSON.stringify([area,'npcs',id]),d=Q.wikiMapDescriptor(ref,key,r.region,r.name),marker=L.regionalActorRecords.find(x=>x.code===codes[r.region]&&x.section===section&&x.key===markerKey);
  assert.ok(n&&marker);assert.equal(d.giftNpcAlias,true);assert.equal(d.section,section);assert.equal(d.key,markerKey);assert.deepEqual(marker.giftIds,n.itemIds);assert.equal(marker.giftNpcAliasSource,n.source);
  const m=L.regionalMarkerAnnotation(marker.code,section,marker);assert.equal(Q.guideObjectiveMarker(d,section,[m])?.referenceMapOnly,true);
  assert.equal(Q.guideObjectiveMarker(d,section,[{...m,referenceGiftNpcAliasId:'wrong'}]),null);
  const stale={...r,npcs:r.npcs.map(x=>x.id===id?{...x,source:'https://example.invalid/stale'}:x)};
  assert.equal(L.regionalInteractionLinks(stale)[section+':'+markerKey]?.giftNpcAliasId,undefined);
  assert.equal(ref.mapInteractionLinks[section+':'+markerKey].giftNpcAliasId,id);
 }
});

test('all eight new gift-role aliases match their existing approved original marker facts',{skip:!process.env.HOENN_OPENING_METADATA||!process.env.SINNOH_SOURCE_METADATA||!process.env.JOHTO_SOURCE_METADATA},()=>{
 const L=require('../beta-map-content-links.cjs'),files={BPEE:process.env.HOENN_OPENING_METADATA,CPUE:process.env.SINNOH_SOURCE_METADATA,IPKE:process.env.JOHTO_SOURCE_METADATA},codes={Hoenn:'BPEE',Sinnoh:'CPUE',Johto:'IPKE'},data=Object.fromEntries(Object.entries(files).map(([code,f])=>[code,JSON.parse(fs.readFileSync(f,'utf8')).regions[code]]));
 const cases=[['hoenn:littleroot-town','rival'],['sinnoh:sandgem-town','oak'],['johto:route-29','catch-tutorial'],['sinnoh:jubilife-city','looker'],['sinnoh:jubilife-city','tv-employee'],['sinnoh:route-202','catching-guide'],['johto:route-31','gate-guide'],['hoenn:rustboro-city','devon-employee']];
 for(const [area,suffix] of cases){
  const r=routes.find(x=>x.id===area),ref=index(r.name,r.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([area,'npcs','interaction:'+area+':'+suffix]),r.region,r.name),code=codes[r.region],matches=data[code].sections[d.section].markers.filter(m=>m.key===d.key);
  assert.equal(matches.length,1);const m=L.regionalMarkerAnnotation(code,d.section,matches[0]);assert.equal(Q.guideObjectiveMarker(d,d.section,[m])?.referenceMapOnly,true);
 }
});

test('six Unova source gift roles bind the existing exact actor record without a separate pickup or path',()=>{
 const L=require('../beta-map-content-links.cjs'),cases=[
 ['unova:route-1','juniper','juniper-pokeball'],['unova:route-1','grass-npc','npc-potion'],['unova:striaton-city','gym-guide','gym-water'],['unova:castelia-city','battle-scientist','scope'],['unova:castelia-city','rest-hiker','rest'],['unova:castelia-city','eviolite-scientist','eviolite']
 ];
 for(const [area,suffix,item] of cases){
  const r=routes.find(x=>x.id===area),ref=index(r.name,r.region),id='interaction:'+area+':'+suffix,key=JSON.stringify([area,'npcs',id]),d=Q.wikiMapDescriptor(ref,key,r.region,r.name),record=L.records.find(x=>x.area===r.name&&x.id===item);
  assert.ok(record);assert.equal(d.giftNpcAlias,true);assert.equal(d.key,record.key);assert.equal(d.expected,'gift');
  const marker={key:record.key,type:record.type,script:record.script,...L.markerAnnotation(record.area,record.key,record.type,{kind:record.type,script:record.script,sprite:record.sprite,anchor:record.anchor})};
  assert.equal(Q.guideObjectiveMarker(d,d.section,[marker])?.referenceMapOnly,true);
  assert.equal(Q.guideObjectiveMarker(d,d.section,[{...marker,referenceGiftNpcAliasId:'wrong'}]),null);
  const stale={...ref,npcs:ref.npcs.map(x=>x.id===id?{...x,source:'https://example.invalid/stale'}:x)};
  assert.equal(Q.wikiMapDescriptor(stale,key,r.region,r.name),null);
  const g=Q.guideObjectiveDescriptor(ref,JSON.stringify([area,'items',item]));assert.equal(g.key,d.key);assert.equal(g.giftNpcAlias,undefined);
 }
});

test('three reviewed regional gift aliases retain distinct original actor labels and canonical NPC names',()=>{
 const L=require('../beta-map-content-links.cjs'),cases=[
  ['johto:new-bark-town','elm-assistant','61','o2','IPKE'],
  ['kanto:pewter-city','museum-scientist','6_0','object2','BPRE'],
  ['kanto:pewter-city','east-exit-npc','3_2','object6','BPRE']
 ];
 for(const [area,suffix,section,markerKey,code] of cases){
  const r=routes.find(x=>x.id===area),id='interaction:'+area+':'+suffix,n=r.npcs.find(x=>x.id===id),ref=index(r.name,r.region),key=JSON.stringify([area,'npcs',id]),d=Q.wikiMapDescriptor(ref,key,r.region,r.name),record=L.regionalActorRecords.find(x=>x.code===code&&x.section===section&&x.key===markerKey),link=ref.mapInteractionLinks[section+':'+markerKey];
  assert.equal(link.giftNpcAliasName,n.name);assert.notEqual(link.name,n.name);assert.equal(link.name,record.name);assert.equal(d.giftNpcAlias,true);assert.equal(d.section,section);assert.equal(d.key,markerKey);
  let m=L.regionalMarkerAnnotation(code,section,record);assert.equal(Q.guideObjectiveMarker(d,section,[m])?.referenceMapOnly,true);
  const stale={...r,npcs:r.npcs.map(x=>x.id===id?{...x,name:record.name}:x)};assert.equal(L.regionalInteractionLinks(stale)[section+':'+markerKey]?.giftNpcAliasId,undefined);
  const badLink={...ref,mapInteractionLinks:{...ref.mapInteractionLinks,[section+':'+markerKey]:{...link,giftNpcAliasName:'Not this NPC'}}};assert.equal(Q.wikiMapDescriptor(badLink,key,r.region,r.name),null);
  assert.deepEqual(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},badLink).gifts.map(g=>g.id),n.itemIds);
 }
});
test('three regional NPC alias markers match approved original source facts',{skip:!process.env.KANTO_SOURCE_METADATA||!process.env.JOHTO_SOURCE_METADATA},()=>{
 const L=require('../beta-map-content-links.cjs'),data={BPRE:JSON.parse(fs.readFileSync(process.env.KANTO_SOURCE_METADATA,'utf8')).regions.BPRE,IPKE:JSON.parse(fs.readFileSync(process.env.JOHTO_SOURCE_METADATA,'utf8')).regions.IPKE};
 for(const r of L.regionalActorRecords.filter(x=>['interaction:johto:new-bark-town:elm-assistant','interaction:kanto:pewter-city:museum-scientist','interaction:kanto:pewter-city:east-exit-npc'].includes(x.giftNpcAliasId))){
  const ref=index(r.area,r.code==='IPKE'?'Johto':'Kanto'),key=JSON.stringify([ref.routeId,'npcs',r.giftNpcAliasId]),d=Q.wikiMapDescriptor(ref,key,ref.region,ref.area),actual=data[r.code].sections[r.section].markers.filter(x=>x.key===r.key);
  assert.equal(actual.length,1);assert.equal(Q.guideObjectiveMarker(d,r.section,[L.regionalMarkerAnnotation(r.code,r.section,actual[0])])?.referenceMapOnly,true);
 }
});

test('seven source-listed gym TM rewards open original gym rooms, never new battles or pickup destinations',()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js');
 assert.equal(D.wikiRewardRooms.filter(s=>s.trainer).length,7);
 for(const s of D.wikiRewardRooms.filter(s=>s.trainer)){
  const ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);
  assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(d.kind,'rooms');assert.equal(d.section,s.section);assert.equal(d.roomOnly,true);assert.equal(d.wikiRewardRoomOnly,true);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);assert.equal(Q.guideRoomMatch({...d,section:'1'}),null);
  assert.equal(V.guideRoomSection({names:{[s.section]:s.label},groups:{[s.group]:[s.section]}},d,Q.guideRoomMatch),s.section);
  assert.equal(V.guideRoomSection({names:{[s.section]:s.label,'999':s.label},groups:{[s.group]:[s.section,'999']}},d,Q.guideRoomMatch),null);
  const stale={...ref,rewards:ref.rewards.map(x=>x.id===s.item.id?{...x,location:'Different location'}:x)};assert.equal(Q.wikiMapDescriptor(stale,key,s.region,s.area),null);
  const moved={...ref,trainers:ref.trainers.map(t=>t.id===s.trainer.id?{...t,source:'https://example.invalid/stale'}:t)};assert.equal(Q.wikiMapDescriptor(moved,key,s.region,s.area),null);
  const links={...ref.mapInteractionLinks};delete links[s.section+':'+s.trainer.key];assert.equal(Q.wikiMapDescriptor({...ref,mapInteractionLinks:links},key,s.region,s.area),null);
 }
 const soot=index('Sootopolis City','Hoenn'),key=JSON.stringify([soot.routeId,'items','water-pulse']),context=Q.wikiMapDescriptor(soot,key,'Hoenn','Sootopolis City');assert.equal(context.wikiSourceItemRoomOnly,true);assert.match(context.message,/disagrees on the leader/);assert.equal(context.section,'15_0');assert.equal(Q.guideObjectiveDescriptor(soot,key),null);assert.equal(Q.guideObjectiveMarker(context,context.section,[]),null);
});
test('seven gym reward room directories and original leader anchors are source-matched',{skip:!process.env.KANTO_SOURCE_METADATA||!process.env.HOENN_OPENING_METADATA||!process.env.SINNOH_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),L=require('../beta-map-content-links.cjs'),files={BPRE:process.env.KANTO_SOURCE_METADATA,BPEE:process.env.HOENN_OPENING_METADATA,CPUE:process.env.SINNOH_SOURCE_METADATA},data=Object.fromEntries(Object.entries(files).map(([code,f])=>[code,JSON.parse(fs.readFileSync(f,'utf8')).regions[code]]));
 for(const s of D.wikiRewardRooms.filter(s=>s.trainer)){
  const ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'items',s.item.id]),s.region,s.area),dir=data[s.code],room=dir.sections[s.section];
  assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(room.complete_terrain,true);
  const t=Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'trainers',s.trainer.id])),m=room.markers.filter(x=>x.key===s.trainer.key);assert.equal(m.length,1);assert.ok(Q.guideObjectiveMarker(t,t.section,[L.regionalMarkerAnnotation(s.code,t.section,m[0])]));
 }
});

test('Bill, Mt. Pyre elder and red Gyarados story rewards open original rooms without automatic event progress',()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),specs=D.wikiRewardRooms.filter(s=>s.storyRoles);
 assert.equal(specs.length,3);assert.deepEqual(specs.map(s=>s.storyRoles.length),[3,1,1]);
 for(const s of specs){
  const ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);
  assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(d.section,s.section);assert.equal(d.wikiRewardRoomOnly,true);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  assert.equal(V.guideRoomSection({names:{[s.section]:s.label},groups:{[s.group]:[s.section]}},d,Q.guideRoomMatch),s.section);
  for(const t of s.storyRoles){assert.equal(Q.wikiMapDescriptor({...ref,npcs:ref.npcs.filter(n=>n.id!==t.id)},key,s.region,s.area),null);assert.equal(Q.wikiMapDescriptor({...ref,npcs:ref.npcs.map(n=>n.id===t.id?{...n,role:'Other dialogue'}:n)},key,s.region,s.area),null);}
 }
});
test('three story reward contexts match original room directories and all five original roles',{skip:!process.env.KANTO_SOURCE_METADATA||!process.env.HOENN_OPENING_METADATA||!process.env.JOHTO_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),L=require('../beta-map-content-links.cjs'),files={BPRE:process.env.KANTO_SOURCE_METADATA,BPEE:process.env.HOENN_OPENING_METADATA,IPKE:process.env.JOHTO_SOURCE_METADATA},data=Object.fromEntries(Object.entries(files).map(([code,f])=>[code,JSON.parse(fs.readFileSync(f,'utf8')).regions[code]]));
 for(const s of D.wikiRewardRooms.filter(s=>s.storyRoles)){
  const ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'items',s.item.id]),s.region,s.area),dir=data[s.code],room=dir.sections[s.section];assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(room.complete_terrain,true);
  for(const t of s.storyRoles){const n=Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'npcs',t.id])),m=room.markers.filter(x=>x.key===t.key);assert.equal(m.length,1);assert.ok(Q.guideObjectiveMarker(n,n.section,[L.regionalMarkerAnnotation(s.code,t.section??s.section,m[0])]))}
 }
});

test('Apricorn Box and exterior Strength gift NPCs link distinct reviewed original actors',()=>{
 const L=require('../beta-map-content-links.cjs');
 for(const [area,region,id,section,key,code,gift] of [['Route 30','Johto','interaction:johto:route-30:apricorn-man','127','o0','IPKE','apricorn-box'],['Iron Island','Sinnoh','interaction:sinnoh:iron-island:riley-strength','288','o1','CPUE','riley-hm-strength']]){
  const ref=index(area,region),goal=JSON.stringify([ref.routeId,'npcs',id]),d=Q.wikiMapDescriptor(ref,goal,region,area),record=L.regionalActorRecords.find(r=>r.code===code&&r.section===section&&r.key===key),marker=L.regionalMarkerAnnotation(code,section,record);
  assert.equal(d.section,section);assert.equal(d.key,key);assert.equal(d.giftNpcAlias,true);assert.equal(Q.guideObjectiveMarker(d,section,[marker])?.referenceMapOnly,true);assert.deepEqual(ref.mapInteractionLinks[section+':'+key].giftIds,[gift]);
  const stale={...ref,npcs:ref.npcs.map(n=>n.id===id?{...n,source:'https://example.invalid/stale'}:n)};assert.equal(Q.wikiMapDescriptor(stale,goal,region,area),null);
 }
 const iron=index('Iron Island','Sinnoh');assert.equal(Q.wikiMapDescriptor(iron,JSON.stringify([iron.routeId,'npcs','interaction:sinnoh:iron-island:riley']),'Sinnoh','Iron Island'),null);
});
test('Apricorn house and exterior Riley marker match approved complete original map facts',{skip:!process.env.SINNOH_SOURCE_METADATA||!process.env.JOHTO_SOURCE_METADATA},()=>{
 const L=require('../beta-map-content-links.cjs'),files={CPUE:process.env.SINNOH_SOURCE_METADATA,IPKE:process.env.JOHTO_SOURCE_METADATA};
 for(const [code,area,region,id,section,key] of [['IPKE','Route 30','Johto','interaction:johto:route-30:apricorn-man','127','o0'],['CPUE','Iron Island','Sinnoh','interaction:sinnoh:iron-island:riley-strength','288','o1']]){
  const dir=JSON.parse(fs.readFileSync(files[code],'utf8')).regions[code],room=dir.sections[section],ref=index(area,region),d=Q.wikiMapDescriptor(ref,JSON.stringify([ref.routeId,'npcs',id]),region,area),m=room.markers.filter(x=>x.key===key);assert.equal(room.complete_terrain,true);assert.equal(m.length,1);assert.equal(Q.guideObjectiveMarker(d,section,[L.regionalMarkerAnnotation(code,section,m[0])])?.referenceMapOnly,true);
 }
});

test('five NPC dialogue and reward references open the shared original trainer room, without a second battle or choice completion',()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js');
 assert.equal(D.wikiNpcSceneRooms.length,5);
 for(const s of D.wikiNpcSceneRooms){
  const ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'npcs',s.npc.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);
  assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(d.section,s.section);assert.equal(d.wikiNpcSceneOnly,true);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  assert.equal(V.guideRoomSection({names:{[s.section]:s.label},groups:{[s.group]:[s.section]}},d,Q.guideRoomMatch),s.section);
  assert.equal(Q.guideRoomMatch({...d,section:'1'}),null);
  const stale={...ref,npcs:ref.npcs.map(n=>n.id===s.npc.id?{...n,role:'Wrong dialogue'}:n)};assert.equal(Q.wikiMapDescriptor(stale,key,s.region,s.area),null);
  const links={...ref.mapInteractionLinks};delete links[s.section+':'+s.trainer.key];assert.equal(Q.wikiMapDescriptor({...ref,mapInteractionLinks:links},key,s.region,s.area),null);
  for(const id of s.npc.itemIds){assert.ok(Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'items',id])));assert.equal(Q.wikiMapDescriptor({...ref,gifts:ref.gifts.filter(g=>g.id!==id)},key,s.region,s.area),null)}
 }
});
test('five shared NPC scenes match complete original gym, tower and dojo room directories',{skip:!process.env.KANTO_SOURCE_METADATA||!process.env.HOENN_OPENING_METADATA||!process.env.JOHTO_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),L=require('../beta-map-content-links.cjs'),files={BPRE:process.env.KANTO_SOURCE_METADATA,BPEE:process.env.HOENN_OPENING_METADATA,IPKE:process.env.JOHTO_SOURCE_METADATA},data=Object.fromEntries(Object.entries(files).map(([code,f])=>[code,JSON.parse(fs.readFileSync(f,'utf8')).regions[code]]));
 for(const s of D.wikiNpcSceneRooms){
  const ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'npcs',s.npc.id]),s.region,s.area),dir=data[s.code],room=dir.sections[s.section];
  assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(room.complete_terrain,true);
  const t=Q.guideObjectiveDescriptor(ref,JSON.stringify([s.routeId,'trainers',s.trainer.id])),m=room.markers.filter(x=>x.key===s.trainer.key);assert.equal(m.length,1);assert.ok(Q.guideObjectiveMarker(t,t.section,[L.regionalMarkerAnnotation(s.code,t.section,m[0])]));
 }
});

test('five Victory Road exterior pickups show the complete original exterior without selecting a ledge or item tile; disputed TM remains context only',()=>{
 const D=require('../v5-map-story-reference-data.js'),ref=index('Victory Road','Unova'),specs=D.additionalUnovaCollectibleAreas.filter(s=>s.routeId==='unova:victory-road');assert.equal(specs.length,5);
 for(const s of specs){
  const key=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),v={...s.view,kind:'native',label:s.label,markers:[]};
  assert.equal(d.kind,'rooms');assert.equal(d.section,'214');assert.equal(d.roomOnly,true);assert.equal(Q.guideObjectiveMarker(d,d.section,[]),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[v,{...v}],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:v.cells.slice(1)}],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,matrix:'0'}],'v122'),null);
  const bad={...ref,collectibles:ref.collectibles.map(i=>i.id===s.item.id?{...i,location:'Wrong location'}:i)};assert.equal(Q.wikiMapDescriptor(bad,key,s.region,s.area),null);
  const disputed={...ref,collectibles:ref.collectibles.map(i=>i.id===s.item.id?{...i,availabilityDisputed:true}:i)};assert.equal(Q.wikiMapDescriptor(disputed,key,s.region,s.area),null);
 }
 const key=JSON.stringify([ref.routeId,'items','tm-taunt-2f-6']),taunt=Q.wikiMapDescriptor(ref,key,'Unova','Victory Road');assert.equal(taunt.wikiSourceItemRoomOnly,true);assert.match(taunt.message,/disagree/);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(Q.guideObjectiveMarker(taunt,'214',[]),null);
});

test('Unova exterior cell shape matches approved original factual map metadata',{skip:!process.env.UNOVA_VICTORY_EXTERIOR_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),original=JSON.parse(fs.readFileSync(process.env.UNOVA_VICTORY_EXTERIOR_METADATA,'utf8'));
 assert.equal(original.section,214);assert.equal(original.name,'Victory Road · 214');assert.equal(original.partial,false);assert.deepEqual(original.bounds,[0,0,64,64]);
 for(const s of D.additionalUnovaCollectibleAreas.filter(s=>s.routeId==='unova:victory-road')){assert.deepEqual(s.view.cells,original.cells);assert.equal(s.view.zone,original.section);}
});

test('five outer Pinwheel and Village Bridge source-listed pickups open only their original area map',()=>{
 const D=require('../v5-map-story-reference-data.js'),specs=D.additionalUnovaCollectibleAreas.filter(s=>s.routeId!=='unova:victory-road');assert.equal(specs.length,5);
 for(const s of specs){
  const ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),v={...s.view,kind:'native',label:s.label,markers:[]};
  assert.equal(d.kind,'rooms');assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:v.cells.slice(1)}],'v122'),null);
  const wrong={...ref,collectibles:ref.collectibles.map(i=>i.id===s.item.id?{...i,requires:['Invented requirement']}:i)};assert.equal(Q.wikiMapDescriptor(wrong,key,s.region,s.area),null);
 }
});

test('Pinwheel and Village Bridge area views match the approved original factual cell shapes',{skip:!process.env.UNOVA_PINWHEEL_VILLAGE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),original=JSON.parse(fs.readFileSync(process.env.UNOVA_PINWHEEL_VILLAGE_METADATA,'utf8'));
 assert.deepEqual(original.map(x=>[x.section,x.name,x.partial]),[[154,'Pinwheel Forest · 154',false],[255,'Village Bridge · 255',false]]);
 for(const s of D.additionalUnovaCollectibleAreas.filter(s=>s.routeId!=='unova:victory-road')){const o=original.find(x=>x.section===s.view.zone);assert.deepEqual(s.view.cells,o.cells);}
});

test('ten preexisting Unova script identities are Wiki-only and require one actual actor, never a Guide battle destination',()=>{
 const D=require('../v5-map-story-reference-data.js');assert.equal(D.wikiUnovaScriptTrainers.length,10);
 for(const s of D.wikiUnovaScriptTrainers){
  const ref=index(s.area,'Unova'),key=JSON.stringify([s.routeId,'trainers',s.id]),d=Q.wikiMapDescriptor(ref,key,'Unova',s.area);
  assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(d.wikiUnovaScriptOnly,true);assert.equal(d.script,s.script);assert.equal(d.section,null);
  const m={type:'actor',script:s.script,key:'343:actor:1',x:.5,y:.5};assert.equal(Q.guideObjectiveMarker(d,343,[m])?.referenceMapOnly,true);
  assert.equal(Q.guideObjectiveMarker(d,343,[m,{...m,key:'343:actor:2'}]),null);assert.equal(Q.guideObjectiveMarker(d,343,[{...m,key:'344:actor:1'}]),null);assert.equal(Q.guideObjectiveMarker(d,343,[{...m,type:'interactable'}]),null);
  assert.equal(Q.wikiMapDescriptor({...ref,scriptLinks:{...ref.scriptLinks,'9999':s.id}},key,'Unova',s.area),null);
  const stale={...ref,trainers:ref.trainers.map(t=>t.id===s.id?{...t,name:'Wrong name'}:t)};assert.equal(Q.wikiMapDescriptor(stale,key,'Unova',s.area),null);
 }
 const route=index('Route 9','Unova'),pair=Q.wikiMapDescriptor(route,JSON.stringify([route.routeId,'trainers','npc:unova:route-9:hooligans-jim-cas']),'Unova','Route 9');assert.equal(pair.wikiSourceTrainerRoomOnly,true);assert.equal(pair.seasonal,true);assert.equal(Q.guideObjectiveMarker(pair,348,[{type:'actor',script:1,key:'348:actor:1'}]),null);
});

test('derived NPC clues can directly open the same canonical reward map, never a new NPC marker',()=>{
 const A=require('../v5-route-tools.js'),B=require('../v5-area-browser.js');let links=0,targets=0;
 for(const r of routes)for(const n of A.npcInteractionCards(r).filter(n=>n.derived)){
  assert.equal(B.objectiveMapHref(r,'npcs',n.id,'https:'),null);
  for(const i of n.linked){
   const href=B.npcLinkedRewardMapHref(routes,r,n,i,'https:');if(!href)continue;
   links++;const goal=new URL(href,'https://fixture.invalid').searchParams.get('goal');assert.deepEqual(JSON.parse(goal),[r.id,'items',i.id]);
   const mapArea=new URL(href,'https://fixture.invalid').searchParams.get('area');assert.equal(Q.wikiMapRecord(r,goal,r.region,r.name)?.name,i.name);if(Q.wikiMapDescriptor(index(mapArea,r.region),goal,r.region,mapArea))targets++;
  }
 }
 assert.equal(links,351);assert.equal(targets,348);
 const r=routes.find(r=>r.id==='kanto:route-25'),n=A.npcInteractionCards(r).find(n=>n.id==='interaction-derived:kanto:route-25:bill'),i=n.linked[0];
 assert.ok(B.npcLinkedRewardMapHref(routes,r,n,i,'https:'));assert.equal(B.npcLinkedRewardMapHref(routes,r,{...n,derived:false},i,'https:'),null);
 assert.equal(B.npcLinkedRewardMapHref(routes,r,{...n,linked:[i,i]},i,'https:'),null);
 assert.equal(B.npcLinkedRewardMapHref(routes,r,n,{...i,key:JSON.stringify(['unova:route-25','items',i.id])},'https:'),null);
 assert.equal(B.npcLinkedRewardMapHref([...routes,r],r,n,i,'https:'),null);assert.equal(B.npcLinkedRewardMapHref(routes,r,n,i,'file:'),null);
});

test('separate native Theater and Castelia Gate maps preserve parent canonical item and trainer keys',()=>{
 const B=require('../v5-area-browser.js'),specs=[['unova:nimbasa-city','items','prop','Musical Theater','77'],['unova:nimbasa-city','items','echo','Musical Theater','77'],['unova:castelia-city','trainers','npc:unova:castelia-city:rival-bianca','Castelia Gate','51']];
 for(const [route,kind,id,area,section] of specs){
  const r=routes.find(x=>x.id===route),ref=index(area,'Unova'),key=JSON.stringify([route,kind,id]),href=new URL(B.objectiveMapHref(r,kind,id,'https:'),'https://fixture.invalid');
  assert.equal(href.searchParams.get('area'),area);assert.equal(href.searchParams.get('goal'),key);assert.equal(Q.wikiMapRecord(ref,key,'Unova',area)?.name,r[kind].find(x=>x.id===id).name);
  const d=Q.wikiMapDescriptor(ref,key,'Unova',area);assert.equal(d.kind,'rooms');assert.equal(d.section,section);assert.equal(Q.guideObjectiveMarker(d,section,[]),null);
  assert.equal(Q.wikiMapRecord({...ref,requestedArea:r.name},key,'Unova',area),null);
  assert.equal(Q.wikiMapRecord(ref,JSON.stringify([route,kind,'other']),'Unova',area),null);
 }
 const r=routes.find(x=>x.id==='unova:nimbasa-city'),wrong={...r,items:r.items.map(x=>x.id==='prop'?{...x,location:'Elsewhere'}:x)};assert.equal(B.objectiveMapAreaTarget(wrong,'items','prop'),null);
});

test('six gifts, two dialogue cards and one rival battle can open complete shared original rooms without selecting an arbitrary actor',()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js');assert.equal(D.wikiGroupedGiftRooms.length,4);
 for(const s of D.wikiGroupedGiftRooms){
  const ref=index(s.area,s.region),goals=[...s.gifts.map(g=>['items',g.id]),...s.npcs.map(n=>['npcs',n.id]),...(s.includeTrainer?[['trainers',s.trainer.id]]:[])];
  for(const [kind,id] of goals){const goal=JSON.stringify([s.routeId,kind,id]),d=Q.wikiMapDescriptor(ref,goal,s.region,s.area);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);assert.equal(d.wikiGroupedGiftOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveMarker(d,d.section,[]),null);
   assert.equal(V.guideRoomSection({names:{[s.section]:s.label},groups:{[s.group]:[s.section]}},d,Q.guideRoomMatch),s.section);
   const links={...ref.mapInteractionLinks};delete links[s.markers[0].address];assert.equal(Q.wikiMapDescriptor({...ref,mapInteractionLinks:links},goal,s.region,s.area),null);
   assert.equal(Q.wikiMapDescriptor({...ref,gifts:ref.gifts.map(x=>x.id===s.gifts[0].id?{...x,location:'Different location'}:x)},goal,s.region,s.area),null);
  }
 }
});
test('all four grouped gift room directories and ten original actor facts match approved complete map metadata',{skip:!process.env.HOENN_OPENING_METADATA||!process.env.JOHTO_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),L=require('../beta-map-content-links.cjs'),files={BPEE:process.env.HOENN_OPENING_METADATA,IPKE:process.env.JOHTO_SOURCE_METADATA},data=Object.fromEntries(Object.entries(files).map(([code,f])=>[code,JSON.parse(fs.readFileSync(f,'utf8')).regions[code]]));
 for(const s of D.wikiGroupedGiftRooms){const ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'items',s.gifts[0].id]),s.region,s.area),dir=data[s.code],room=dir.sections[s.section];
  assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(room.complete_terrain,true);
  for(const m of s.markers){const actual=room.markers.filter(x=>x.key===m.key);assert.equal(actual.length,1);const a=L.regionalMarkerAnnotation(s.code,s.section,actual[0]);assert.equal(a.referenceCandidate,true);assert.ok(a.referenceGift||a.referenceTrainer);assert.equal(a.script,m.script);}
 }
});

test('three captive lake Pokémon open the same original control room and never acquire a Guide target',()=>{
 const [s]=require('../v5-map-story-reference-data.js').wikiPairedNpcRooms,ref=index(s.area,s.region);
 assert.equal(s.pairs.length,3);
 for(const p of s.pairs){
  const goal=JSON.stringify([s.routeId,'npcs',p.npc.id]),d=Q.wikiMapDescriptor(ref,goal,s.region,s.area);
  assert.equal(d.kind,'rooms');assert.equal(d.roomOnly,true);assert.equal(d.section,'494');assert.equal(d.key,undefined);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);assert.ok(Q.guideRoomMatch(d));
  const bad=structuredClone(ref);delete bad.mapInteractionLinks[p.markers[0].address];
  assert.equal(Q.wikiMapDescriptor(bad,goal,s.region,s.area),null);assert.equal(Q.guideObjectiveDescriptor(bad,goal),null);
  const altered=structuredClone(ref);altered.mapInteractionLinks[p.markers[0].address].script=999;
  assert.equal(Q.wikiMapDescriptor(altered,goal,s.region,s.area),null);
  assert.equal(Q.guideRoomMatch({...d,section:'497'}),null);
  const duplicate=structuredClone(ref);duplicate.npcs.push(duplicate.npcs.find(x=>x.id===p.npc.id));
  assert.equal(Q.wikiMapDescriptor(duplicate,goal,s.region,s.area),null);
 }
});
test('approved original control room contains all three co-located actor and containment pairs',{skip:!process.env.SINNOH_SOURCE_METADATA},()=>{
 const [s]=require('../v5-map-story-reference-data.js').wikiPairedNpcRooms,V=require('../v5-incremental-map-viewer.js'),L=require('../beta-map-content-links.cjs'),dir=JSON.parse(fs.readFileSync(process.env.SINNOH_SOURCE_METADATA,'utf8')).regions.CPUE,ref=index(s.area,s.region),room=dir.sections[s.section];
 assert.equal(room.complete_terrain,true);
 for(const p of s.pairs){
  const d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'npcs',p.npc.id]),s.region,s.area);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);
  assert.deepEqual(p.markers.map(m=>m.type).sort(),['background','object']);
  assert.deepEqual([p.markers[0].x,p.markers[0].z],[p.markers[1].x,p.markers[1].z]);
  for(const m of p.markers){const hits=room.markers.filter(x=>x.key===m.key);assert.equal(hits.length,1);assert.deepEqual([hits[0].x,hits[0].z,hits[0].script,hits[0].type],[m.x,m.z,m.script,m.type]);const a=L.regionalMarkerAnnotation(s.code,s.section,hits[0]);assert.equal(a.referenceCandidate,true);assert.equal(a.referenceNpc,true);assert.equal(a.referenceLabel,p.npc.name);assert.equal(a.referenceSource,m.source);assert.equal(a.referenceMapOnly,true);}
 }
});

test('Littleroot post-badge and post-League gifts preserve two explicit player-home choices',()=>{
 const D=require('../v5-map-story-reference-data.js'),ref=index('Littleroot Town','Hoenn');
 for(const s of Object.values(D.wikiGiftVariantRefs)){
  const goal=JSON.stringify([ref.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,goal,ref.region,ref.area);
  assert.equal(d.wikiGiftVariantOnly,true);assert.equal(d.section,null);assert.equal(d.key,null);assert.deepEqual(d.variantMembers.map(m=>m.section),['1_0','1_2']);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);
  const missing=structuredClone(ref);delete missing.mapInteractionLinks[s.members[1][0]+':'+s.members[1][1]];assert.equal(Q.wikiMapDescriptor(missing,goal,ref.region,ref.area),null);assert.equal(Q.guideObjectiveDescriptor(missing,goal),null);
  const changed=structuredClone(ref);changed.gifts.find(x=>x.id===s.item.id).location='Other house';assert.equal(Q.wikiMapDescriptor(changed,goal,ref.region,ref.area),null);
 }
});
test('approved original mother and father gift variants retain actual sections and actor facts',{skip:!process.env.HOENN_OPENING_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),L=require('../beta-map-content-links.cjs'),dir=JSON.parse(fs.readFileSync(process.env.HOENN_OPENING_METADATA,'utf8')).regions.BPEE,ref=index('Littleroot Town','Hoenn');
 for(const s of Object.values(D.wikiGiftVariantRefs)){
  const d=Q.wikiMapDescriptor(ref,JSON.stringify([ref.routeId,'items',s.item.id]),ref.region,ref.area);
  assert.deepEqual(V.guideVariantSections(dir,d),['1_0','1_2']);
  for(const [section,key,script,kind,x,z,gfx] of s.members){
   const room=dir.sections[section],m=room.markers.find(v=>v.key===key);assert.equal(room.complete_terrain,true);assert.deepEqual([m.script,m.x,m.z,m.graphics],[script,x,z,gfx]);
   const a=L.regionalMarkerAnnotation('BPEE',section,m);assert.equal(a.referenceGift,true);assert.equal(a.referenceLabel,s.label);
   assert.equal(Q.guideObjectiveMarker(d,section,[a])?.guideVariantReference,true);
   assert.equal(Q.guideObjectiveMarker(d,section,[{...a,referenceSource:'https://invalid.example'}]),null);
   assert.equal(Q.guideObjectiveMarker(d,section,[a,a]),null);
  }
 }
});

test('source-listed Ariana partner and repeated interviewer pair open one original room and are never downgraded to a single Guide actor',()=>{
 const D=require('../v5-map-story-reference-data.js');
 assert.deepEqual(D.wikiReviewedTrainerScenes.filter(s=>s.region!=='Unova').map(s=>s.marks.length),[2,6]);
 for(const s of D.wikiReviewedTrainerScenes.filter(s=>s.region!=='Unova')){
  const ref=index(s.area,s.region),goal=JSON.stringify([s.routeId,'trainers',s.trainer.id]),d=Q.wikiMapDescriptor(ref,goal,s.region,s.area);
  assert.equal(d.wikiReviewedTrainerSceneOnly,true);assert.equal(d.section,s.section);assert.equal(d.roomOnly,true);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);
  const changed=structuredClone(ref);delete changed.mapInteractionLinks[s.marks[0].address];
  assert.equal(Q.wikiMapDescriptor(changed,goal,s.region,s.area),null);assert.equal(Q.guideObjectiveDescriptor(changed,goal),null);assert.equal(Q.guideRoomMatch({...d,section:'999'}),null);
 }
});
test('all eight Ariana and interviewer original actors match the complete approved room and source identity',{skip:!process.env.HOENN_OPENING_METADATA||!process.env.JOHTO_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),L=require('../beta-map-content-links.cjs');
 const files={IPKE:process.env.JOHTO_SOURCE_METADATA,BPEE:process.env.HOENN_OPENING_METADATA},data=Object.fromEntries(Object.entries(files).map(([code,f])=>[code,JSON.parse(fs.readFileSync(f,'utf8')).regions[code]]));
 for(const s of D.wikiReviewedTrainerScenes.filter(s=>s.region!=='Unova')){
  const ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'trainers',s.trainer.id]),s.region,s.area),dir=data[s.code],room=dir.sections[s.section];
  assert.equal(room.complete_terrain,true);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);
  for(const m of s.marks){const hits=room.markers.filter(x=>x.key===m.key);assert.equal(hits.length,1);const a=L.regionalMarkerAnnotation(s.code,s.section,hits[0]);assert.deepEqual([a.script,a.x,a.z,a.graphics],[m.script,m.x,m.z,m.graphics]);assert.equal(a.referenceTrainer,true);assert.equal(a.referenceLabel,m.name);assert.equal(a.referenceSource,m.source);}
 }
});

test('Unova grouped twins and version-dependent Elmer require an exact unique original view and both source actor identities',()=>{
 const D=require('../v5-map-story-reference-data.js');const specs=D.wikiReviewedTrainerScenes.filter(s=>s.region==='Unova');assert.equal(specs.length,2);
 for(const s of specs){
  const ref=index(s.area,s.region),goal=JSON.stringify([s.routeId,'trainers',s.trainer.id]),d=Q.wikiMapDescriptor(ref,goal,s.region,s.area);
  assert.equal(d.wikiReviewedTrainerSceneOnly,true);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);
  const v={...s.view,label:s.view.zoneOnly?'Outdoor map':s.label,matrix:'0',kind:'native',markers:s.view.anchors.map(m=>({...m}))};
  assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[v,{...v,matrix:'1'}],'v122'),s.view.zoneOnly?null:0);
  assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:v.markers.slice(1)}],'v122'),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[...v.markers,v.markers[0]]}],'v122'),null);
  assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:v.cells.slice(1)}],'v122'),null);
  const changed=structuredClone(ref);delete changed.mapInteractionLinks[s.marks[0].address];assert.equal(Q.wikiMapDescriptor(changed,goal,s.region,s.area),null);assert.equal(Q.guideObjectiveDescriptor(changed,goal),null);
 }
});
test('approved original Route 3 and Route 7 factual cell shapes match the two grouped trainer map views',{skip:!process.env.UNOVA_REVIEWED_TRAINER_GROUP_METADATA},()=>{
 const source=JSON.parse(fs.readFileSync(process.env.UNOVA_REVIEWED_TRAINER_GROUP_METADATA,'utf8')),D=require('../v5-map-story-reference-data.js');
 for(const s of D.wikiReviewedTrainerScenes.filter(s=>s.region==='Unova')){
  const o=source.find(x=>x.section===s.view.zone);assert.equal(o.partial,false);assert.deepEqual(s.view.cells,o.cells);assert.equal(s.view.w,o.bounds[2]/32);assert.equal(s.view.h,o.bounds[3]/32);
 }
});

test('source-listed NPCs directly link only their exact canonical rewards without inflating NPC map identities',()=>{
 const A=require('../v5-route-tools.js'),B=require('../v5-area-browser.js');let links=0,targets=0;
 for(const r of routes)for(const n of A.npcInteractionCards(r).filter(n=>!n.derived)){
  for(const i of n.linked){const href=B.npcLinkedRewardMapHref(routes,r,n,i,'https:');if(!href)continue;links++;
   const p=new URL(href,'https://fixture.invalid').searchParams;assert.deepEqual(JSON.parse(p.get('goal')),[r.id,'items',i.id]);
   const ref=index(p.get('area'),r.region);if(Q.wikiMapDescriptor(ref,i.key,r.region,p.get('area')))targets++;
  }
 }
 assert.equal(links,114);assert.equal(targets,113);
 const r=routes.find(x=>x.id==='hoenn:rustboro-city'),n=A.npcInteractionCards(r).find(x=>x.name==='Mr. Stone'),i=n.linked.find(x=>x.id==='stone-letter');
 assert.ok(B.npcLinkedRewardMapHref(routes,r,n,i,'https:'));
 assert.equal(B.npcLinkedRewardMapHref(routes,r,{...n,source:'https://invalid.example'},i,'https:'),null);
 assert.equal(B.npcLinkedRewardMapHref(routes,r,{...n,id:'fake-role'},i,'https:'),null);
 assert.equal(B.npcLinkedRewardMapHref(routes,r,{...n,linked:[...n.linked,{id:'devon-exp'}]},i,'https:'),null);
 const cloned={...r,npcs:[...r.npcs,r.npcs.find(x=>x.id===n.id)]},all=routes.map(x=>x.id===r.id?cloned:x);
 assert.equal(B.npcLinkedRewardMapHref(all,cloned,n,i,'https:'),null);
});

test('listed trainer prerequisites link to the canonical reward map without marking progress',()=>{
 const A=require('../v5-route-tools.js'),B=require('../v5-area-browser.js');let links=0,targets=0;
 for(const r of routes)for(const t of r.trainers)for(const q of B.compactTrainerRewards(routes,r,t,A)){
  const href=B.trainerRewardMapHref(routes,r,t,q,A,'https:');if(!href)continue;links++;
  const p=new URL(href,'https://fixture.invalid').searchParams;assert.equal(p.get('goal'),q.key);
  if(Q.wikiMapDescriptor(index(p.get('area'),r.region),q.key,r.region,p.get('area')))targets++;
 }
 assert.equal(links,49);assert.equal(targets,49);
 const r=routes.find(x=>x.id==='hoenn:route-119'),t=r.trainers.find(x=>x.id==='npc:hoenn:route-119:rival-brendan-may'),q=B.compactTrainerRewards(routes,r,t,A)[0];
 assert.ok(B.trainerRewardMapHref(routes,r,t,q,A,'https:'));assert.equal(B.trainerRewardMapHref(routes,r,t,{...q,source:'https://invalid.example'},A,'https:'),null);
 assert.equal(B.trainerRewardMapHref(routes,r,t,{...q,key:JSON.stringify([r.id,'items','not-an-item'])},A,'https:'),null);
 assert.equal(B.trainerRewardMapHref(routes,r,{...t,id:'fake-trainer'},q,A,'https:'),null);
 assert.equal(B.trainerRewardMapHref(routes,r,t,q,A,'file:'),null);
});

test('all eight original Wiki room registries share one exact own-field descriptor validator',()=>{
 const D=require('../v5-map-story-reference-data.js'),cases=[
  [D.wikiTrainerGroupRooms[0],'trainers',D.wikiTrainerGroupRooms[0].trainerId,'wikiTrainerGroupOnly'],
  [D.wikiRewardRooms[0],'items',D.wikiRewardRooms[0].item.id,'wikiRewardRoomOnly'],
  [D.wikiNpcSceneRooms[0],'npcs',D.wikiNpcSceneRooms[0].npc.id,'wikiNpcSceneOnly'],
  [D.wikiGroupedGiftRooms[0],'items',D.wikiGroupedGiftRooms[0].gifts[0].id,'wikiGroupedGiftOnly'],
  [D.wikiPairedNpcRooms[0],'npcs',D.wikiPairedNpcRooms[0].pairs[0].npc.id,'wikiPairedNpcOnly'],
  [D.wikiReviewedTrainerScenes[0],'trainers',D.wikiReviewedTrainerScenes[0].trainer.id,'wikiReviewedTrainerSceneOnly'],
  [D.wikiSourceItemRooms[0],'items',D.wikiSourceItemRooms[0].item.id,'wikiSourceItemRoomOnly'],
  [D.wikiSourceNpcRooms[0],'npcs',D.wikiSourceNpcRooms[0].npc.id,'wikiSourceNpcRoomOnly']
 ];
 for(const [s,kind,id,flag] of cases){
  const d=Q.wikiMapDescriptor(index(s.area,s.region),JSON.stringify([s.routeId,kind,id]),s.region,s.area);
  assert.equal(d[flag],true);assert.deepEqual(Q.guideRoomMatch(d),d);
  const inherited=Object.assign(Object.create({section:d.section}),d);delete inherited.section;inherited.unrelated=true;
  assert.equal(Q.guideRoomMatch(inherited),null);
  const extra=cases.find(x=>x[3]!==flag)[3];assert.equal(Q.guideRoomMatch({...d,[extra]:true}),null);
  const withoutOwnFlag=Object.create(d);assert.equal(Q.guideRoomMatch(withoutOwnFlag),null);
  assert.equal(Q.guideRoomMatch({...d,label:'Wrong original room'}),null);
 }
});

test('three Icirrus winter-only clues and the source-listed laboratory item open only the independently reviewed original room',()=>{
 const D=require('../v5-map-story-reference-data.js'),specs=D.wikiSourceItemRooms.filter(s=>s.region==='Unova'&&!s.contextOnly);assert.equal(specs.length,4);
 for(const s of specs){
  const ref=index(s.area,s.region),goal=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,goal,s.region,s.area);
  assert.equal(d.wikiSourceItemRoomOnly,true);assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);
  const markers=s.view.requiredPortal?[{key:'test-exit',type:'warp',x:s.view.requiredPortal.x,y:s.view.requiredPortal.y,destination:{name:s.view.requiredPortal.name,zone:s.view.requiredPortal.zone}}]:[];
  const v={...s.view,label:s.label,kind:'native',markers};
  assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:[]}],'v122'),null);
  if(s.view.requiredPortal){assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[]}],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[...markers,...markers]}],'v122'),null);}
  else{assert.match(d.message,/winter/i);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,zone:113,matrix:'0'}],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,matrix:'0'}],'v122'),null);}
  const stale=structuredClone(ref);stale.collectibles.find(r=>r.id===s.item.id).location='Wrong room';assert.equal(Q.wikiMapDescriptor(stale,goal,s.region,s.area),null);assert.equal(Q.guideObjectiveDescriptor(stale,goal),null);
  assert.equal(Q.guideObjectiveMarker(d,s.section,markers),null);
 }
});
test('approved factual winter map and the reciprocal laboratory doorway match the source room evidence',{skip:!process.env.UNOVA_WINTER_LAB_METADATA},()=>{
 const orig=JSON.parse(fs.readFileSync(process.env.UNOVA_WINTER_LAB_METADATA,'utf8')),D=require('../v5-map-story-reference-data.js');
 for(const s of D.wikiSourceItemRooms.filter(s=>s.region==='Unova'&&!s.contextOnly)){const o=orig.find(x=>x.section===s.view.zone);assert.equal(o.partial,false);assert.deepEqual(o.cells,s.view.cells);
  if(s.view.requiredPortal){const p=s.view.requiredPortal,l=o.links[0],outer=orig.find(x=>x.section===p.zone);assert.equal(outer.partial,true);assert.deepEqual([l[4],(l[0]+.5)/32,(l[1]+.5)/32],[p.zone,p.x,p.y]);assert.deepEqual(outer.links[0].slice(0,7),[l[5],l[6],3,1,o.section,l[0],l[1]]);}
  else{assert.equal(o.section,292);assert.equal(s.view.matrix,'175');}
 }
});

test('twenty-eight named original building and town contexts support source-only service or reward context without promising an actor or pickup',()=>{
 const D=require('../v5-map-story-reference-data.js'),specs=[...D.wikiSourceItemRooms.filter(s=>s.region!=='Unova'),...D.wikiSourceNpcRooms];assert.equal(specs.length,33);
 for(const s of specs){const ref=index(s.area,s.region),t=s.item||s.npc,kind=s.item?'items':'npcs',goal=JSON.stringify([s.routeId,kind,t.id]),d=Q.wikiMapDescriptor(ref,goal,s.region,s.area);
  assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);assert.ok(Q.guideRoomMatch(d));assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  const stale=structuredClone(ref),rows=s.item?(t.kind==='gift'?stale.gifts:t.kind==='reward'?stale.rewards:stale.collectibles):stale.npcs;rows.find(x=>x.id===t.id).location='Unverified other building';assert.equal(Q.wikiMapDescriptor(stale,goal,s.region,s.area),null);assert.equal(Q.guideObjectiveDescriptor(stale,goal),null);
 }
});
test('original eight public header identities and approved complete maps match the town-entry portals',{skip:!process.env.REGIONAL_SOURCE_BUILDINGS_METADATA||!process.env.HOENN_OPENING_METADATA||!process.env.KANTO_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),header=JSON.parse(fs.readFileSync(process.env.REGIONAL_SOURCE_BUILDINGS_METADATA,'utf8')),dirs={BPEE:JSON.parse(fs.readFileSync(process.env.HOENN_OPENING_METADATA,'utf8')).regions.BPEE,BPRE:JSON.parse(fs.readFileSync(process.env.KANTO_SOURCE_METADATA,'utf8')).regions.BPRE};
 for(const s of [...D.wikiSourceItemRooms.filter(s=>['BPEE','BPRE'].includes(s.code)&&s.headerName&&!s.contextOnly),...D.wikiSourceNpcRooms.filter(s=>s.headerName)]){
  assert.deepEqual(header.find(h=>h.name===s.headerName),{name:s.headerName,section:s.section,source:s.headerSource});
  const dir=dirs[s.code],room=dir.sections[s.section],ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,s.item?'items':'npcs',(s.item||s.npc).id]),s.region,s.area);
  assert.equal(room.complete_terrain,true);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);
  assert.deepEqual(room.markers.filter(m=>m.type==='warp'&&m.target===s.entrySection).map(m=>m.key),s.entryWarps);assert.ok(s.entryWarps.length>=1);
 }
});

test('nine source-listed area services and interactions have complete, uniquely named original context maps without a current actor pin',{skip:!process.env.HOENN_OPENING_METADATA||!process.env.KANTO_SOURCE_METADATA||!process.env.SINNOH_SOURCE_METADATA||!process.env.JOHTO_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js');
 const files={BPEE:process.env.HOENN_OPENING_METADATA,BPRE:process.env.KANTO_SOURCE_METADATA,CPUE:process.env.SINNOH_SOURCE_METADATA,IPKE:process.env.JOHTO_SOURCE_METADATA},dirs=Object.fromEntries(Object.entries(files).map(([k,f])=>[k,JSON.parse(fs.readFileSync(f,'utf8')).regions[k]]));
 const spec=D.wikiSourceNpcRooms.filter(s=>s.contextOnly&&s.region!=='Unova');assert.equal(spec.length,9);
 for(const s of spec){
  const dir=dirs[s.code],room=dir.sections[s.section],ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'npcs',s.npc.id]),s.region,s.area);
  assert.equal(room.complete_terrain,true);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,room.markers),null);
  if(s.entrySection){assert.deepEqual(room.markers.filter(m=>m.type==='warp'&&String(m.target)===s.entrySection).map(m=>m.key),s.entryWarps);assert.ok(s.entryWarps.length);assert.equal(dir.sections[s.entrySection].complete_terrain,true);}
  else{assert.equal(s.label,s.area);assert.match(s.message,/unverified|not a verified/);}
  const dup={...dir,names:{...dir.names,'bogus':s.label}};assert.equal(V.guideRoomSection(dup,d,Q.guideRoomMatch),null);
 }
});

test('Littleroot Mother and unspecified home reward have two explicit original house choices, without a Guide destination',()=>{
 const D=require('../v5-map-story-reference-data.js'),ref=index('Littleroot Town','Hoenn');
 for(const s of Object.values(D.wikiGiftNpcVariantRefs)){
  const goal=JSON.stringify([ref.routeId,'npcs',s.npc.id]),d=Q.wikiMapDescriptor(ref,goal,ref.region,ref.area);
  assert.equal(d.wikiGiftNpcVariantOnly,true);assert.equal(d.section,null);assert.deepEqual(d.variantMembers.map(m=>m.section),['1_0','1_2']);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);
  const stale=structuredClone(ref);stale.npcs.find(n=>n.id===s.npc.id).source='https://invalid.example';assert.equal(Q.wikiMapDescriptor(stale,goal,ref.region,ref.area),null);
  const missing=structuredClone(ref),g=D.wikiGiftVariantRefs[ref.routeId+'|'+s.giftId];delete missing.mapInteractionLinks[g.members[1][0]+':'+g.members[1][1]];assert.equal(Q.wikiMapDescriptor(missing,goal,ref.region,ref.area),null);
 }
});
test('approved original house variants select only the named Mother source actor, never an unspecified giver',{skip:!process.env.HOENN_OPENING_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),L=require('../beta-map-content-links.cjs'),dir=JSON.parse(fs.readFileSync(process.env.HOENN_OPENING_METADATA,'utf8')).regions.BPEE,ref=index('Littleroot Town','Hoenn');
 for(const s of Object.values(D.wikiGiftNpcVariantRefs)){
  const d=Q.wikiMapDescriptor(ref,JSON.stringify([ref.routeId,'npcs',s.npc.id]),ref.region,ref.area);
  assert.deepEqual(V.guideVariantSections(dir,d),['1_0','1_2']);
  for(const [section,key] of D.wikiGiftVariantRefs[ref.routeId+'|'+s.giftId].members){
   const m=dir.sections[section].markers.find(m=>m.key===key),a=L.regionalMarkerAnnotation('BPEE',section,m);
   assert.equal(!!Q.guideObjectiveMarker(d,section,[a]),s.originalActorReference);
   assert.equal(Q.guideObjectiveMarker({...d,id:'not-this-npc'},section,[a]),null);
   assert.equal(Q.guideObjectiveMarker({...d,variantMembers:[...d.variantMembers,d.variantMembers[0]]},section,[a]),null);
   assert.equal(Q.guideObjectiveMarker(d,section,[{...a,referenceSource:'https://invalid.example'}]),null);
  }
 }
});

test('Unova source-listed home and beach exchange contexts select a unique original native view, never an actor or Guide route',()=>{
 const D=require('../v5-map-story-reference-data.js'),spec=D.wikiSourceNpcRooms.filter(s=>s.region==='Unova');assert.equal(spec.length,2);
 for(const s of spec){
  const ref=index(s.area,s.region),goal=JSON.stringify([s.routeId,'npcs',s.npc.id]),d=Q.wikiMapDescriptor(ref,goal,s.region,s.area),v={...s.view,kind:'native',label:s.label,markers:s.view.anchors};
  assert.equal(d.roomOnly,true);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[]}],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:[]}],'v122'),null);assert.equal(Q.guideObjectiveMarker(d,s.section,v.markers),null);
  const stale=structuredClone(ref);stale.npcs.find(n=>n.id===s.npc.id).source='https://invalid.example';assert.equal(Q.wikiMapDescriptor(stale,goal,s.region,s.area),null);
 }
});
test('approved factual Unova home and beach city views retain exact cells and reciprocal original portal identities',{skip:!process.env.UNOVA_HOME_BEACH_METADATA},()=>{
 const rows=JSON.parse(fs.readFileSync(process.env.UNOVA_HOME_BEACH_METADATA,'utf8')),D=require('../v5-map-story-reference-data.js');
 for(const s of D.wikiSourceNpcRooms.filter(s=>s.region==='Unova')){
  const o=rows.find(r=>r.section===s.view.zone);assert.equal(o.partial,false);assert.deepEqual(s.view.cells,o.cells);
  const a=s.view.anchors[0],n=Number(a.key.split(':')[1]),l=o.links[n],other=rows.find(x=>x.section===l[4]),k=Number(a.arrivalKey.split(':')[1]),back=other.links[k];assert.equal(a.arrivalKey,l[4]+':'+k);assert.equal(back[4],o.section);assert.deepEqual(back.slice(5,7),l.slice(0,2));assert.ok(l[5]>=back[0]&&l[5]<back[0]+back[2]&&l[6]>=back[1]&&l[6]<back[1]+back[3]);
 }
});

test('nineteen source-listed Sinnoh trainers open eleven original building entrances without selecting an active actor or changing battle stage',()=>{
 const D=require('../v5-map-story-reference-data.js'),spec=D.wikiSourceTrainerRooms.filter(s=>s.region==='Sinnoh'&&s.entrySection);assert.equal(spec.length,11);assert.equal(spec.reduce((n,s)=>n+s.trainers.length,0),19);
 for(const s of spec){
  const ref=index(s.area,s.region);
  for(const t of s.trainers){
   const goal=JSON.stringify([s.routeId,'trainers',t.id]),d=Q.wikiMapDescriptor(ref,goal,s.region,s.area);assert.equal(d.wikiSourceTrainerRoomOnly,true);assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
   const stale=structuredClone(ref);stale.trainers.find(r=>r.id===t.id).location='Wrong building';assert.equal(Q.wikiMapDescriptor(stale,goal,s.region,s.area),null);
   const duplicate=structuredClone(ref);duplicate.trainers.push(duplicate.trainers.find(r=>r.id===t.id));assert.equal(Q.wikiMapDescriptor(duplicate,goal,s.region,s.area),null);
  }
 }
});
test('eleven original complete Sinnoh trainer building entry floors have exact source labels and existing original doorway references',{skip:!process.env.SINNOH_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),dir=JSON.parse(fs.readFileSync(process.env.SINNOH_SOURCE_METADATA,'utf8')).regions.CPUE;
 for(const s of D.wikiSourceTrainerRooms.filter(s=>s.region==='Sinnoh'&&s.entrySection)){
  const ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'trainers',s.trainers[0].id]),s.region,s.area),room=dir.sections[s.section];
  assert.equal(room.complete_terrain,true);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.deepEqual(room.markers.filter(m=>m.type==='warp'&&String(m.target)===s.entrySection).map(m=>m.key),s.entryWarps);assert.ok(s.entryWarps.length);assert.equal(dir.sections[s.entrySection].complete_terrain,true);assert.equal(Q.guideObjectiveMarker(d,s.section,room.markers),null);
 }
});

test('outer Pinwheel and Route 10 source clues and the B4F Lift Key have original context only; no reward or battle mark',()=>{
 const D=require('../v5-map-story-reference-data.js'),spec=D.wikiSourceItemRooms.filter(s=>s.contextOnly&&s.region!=='Hoenn'&&!s.dynamicContext);assert.equal(spec.length,11);
 for(const s of spec){
  const ref=index(s.area,s.region),goal=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,goal,s.region,s.area);assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  if(s.view){const v={...s.view,kind:'native',label:s.label,markers:s.view.anchors};assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);}
 }
 const t=D.wikiSourceTrainerRooms.find(s=>s.region==='Unova'),ref=index(t.area,t.region),key=JSON.stringify([t.routeId,'trainers',t.trainers[0].id]),d=Q.wikiMapDescriptor(ref,key,t.region,t.area);
 assert.equal(d.wikiSourceTrainerRoomOnly,true);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...t.view,kind:'native',label:t.label,markers:[]}],'v122'),0);assert.equal(Q.guideObjectiveMarker(d,t.section,[]),null);
});
test('approved original Pinwheel, Route 10 and Rocket Hideout B4F map contexts remain complete and match source geometry',{skip:!process.env.UNOVA_PINWHEEL_ROUTE10_METADATA||!process.env.KANTO_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),orig=JSON.parse(fs.readFileSync(process.env.UNOVA_PINWHEEL_ROUTE10_METADATA,'utf8')),dir=JSON.parse(fs.readFileSync(process.env.KANTO_SOURCE_METADATA,'utf8')).regions.BPRE;
 for(const s of D.wikiSourceItemRooms.filter(s=>s.contextOnly&&['154','355','1_45'].includes(s.section))){
  if(s.view){const v=orig.find(v=>v.section===s.view.zone);assert.equal(v.partial,false);assert.deepEqual(v.cells,s.view.cells);assert.equal(s.view.w,v.bounds[2]/32);assert.equal(s.view.h,v.bounds[3]/32);}
  else{const ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'items',s.item.id]),s.region,s.area),room=dir.sections[s.section];assert.equal(room.complete_terrain,true);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.deepEqual(room.markers.filter(m=>m.type==='warp'&&m.target===s.entrySection).map(m=>m.key),s.entryWarps);}
 }
});

test('source-listed Hoenn dive rewards and low-tide Shoal Salt have original context only, not a pickup pin',()=>{
 const D=require('../v5-map-story-reference-data.js'),spec=D.wikiSourceItemRooms.filter(s=>s.contextOnly&&s.region==='Hoenn'&&!s.dynamicContext);
 assert.deepEqual(spec.map(s=>s.section),['0_50','0_51','24_46','26_13']);
 for(const s of spec){const r=index(s.area,s.region),key=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(r,key,s.region,s.area);assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);assert.equal(Q.guideObjectiveDescriptor(r,key),null);}
});
test('official original Emerald map headers and authorized factual directory verify both underwater routes and low tide entrance',{skip:!process.env.HOENN_DIVE_SHOAL_HEADER_METADATA||!process.env.HOENN_OPENING_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),headers=JSON.parse(fs.readFileSync(process.env.HOENN_DIVE_SHOAL_HEADER_METADATA,'utf8')),dir=JSON.parse(fs.readFileSync(process.env.HOENN_OPENING_METADATA,'utf8')).regions.BPEE;
 for(const h of headers.filter(h=>h.name.startsWith('Underwater_Route'))){const route=h.name.split('Route')[1];assert.equal(V.resolvePlace(dir.names,{name:'Underwater '+route},'test','Hoenn',dir.groups),h.section);}
 for(const s of D.wikiSourceItemRooms.filter(s=>s.contextOnly&&s.region==='Hoenn'&&!s.dynamicContext)){
  assert.deepEqual(headers.find(h=>h.section===s.section),{section:s.section,name:s.headerName,source:s.headerSource});const ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'items',s.item.id]),s.region,s.area),room=dir.sections[s.section];
  assert.equal(room.complete_terrain,true);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,room.markers),null);
  if(s.entrySection){assert.deepEqual(room.markers.filter(m=>m.type==='warp'&&m.target===s.entrySection).map(m=>m.key),s.entryWarps);assert.ok(s.entryWarps.length);}
 }
});

test('Shopping Mall canonical cards use the native short-name catalog alias, retaining exact reward and trainer identities',()=>{
 const r=routes.find(r=>r.id==='unova:shopping-mall-nine'),ref=index('Shopping Mall','Unova');assert.equal(ref.area,'Shopping Mall Nine');
 for(const [kind,id] of [['items','thunderstone'],['items','pp-up'],['trainers','npc:unova:shopping-mall-nine:waitress-flo']]){
  const q=new URL(objectiveMapHref(r,kind,id,'https:'),'https://fixture.invalid').searchParams,key=q.get('goal');assert.equal(q.get('area'),'Shopping Mall');assert.deepEqual(JSON.parse(key),[r.id,kind,id]);assert.ok(Q.wikiMapRecord(ref,key,'Unova','Shopping Mall'));
  const d=Q.wikiMapDescriptor(ref,key,'Unova','Shopping Mall');assert.ok(d);assert.equal(d.area,'Shopping Mall Nine');
  assert.equal(Q.wikiMapRecord({...ref,requestedArea:'Other'},key,'Unova','Shopping Mall'),null);
  assert.equal(Q.wikiMapRecord({...ref,area:'Undella Town'},key,'Unova','Shopping Mall'),null);
 }
 const worker=JSON.stringify([r.id,'npcs','interaction:unova:shopping-mall-nine:worker-thunderstone']);assert.equal(Q.wikiMapRecord(ref,worker,'Unova','Shopping Mall').name,'Worker (Thunderstone)');
 for(const [id,script] of [['waitress-flo',3098],['rich-boy-manuel',3108],['waiter-bert',3097],['lady-isabel',3107]]){
  const k=JSON.stringify([r.id,'trainers','npc:unova:shopping-mall-nine:'+id]),d=Q.wikiMapDescriptor(ref,k,'Unova','Shopping Mall');assert.equal(d.script,script);assert.equal(d.expected,'native-trainer');
  const m={key:'350:actor:0',script,type:'actor'};assert.equal(Q.guideObjectiveMarker(d,'350',[m]),m);assert.equal(Q.guideObjectiveMarker(d,'350',[m,{...m,key:'350:actor:1'}]),null);
 }
});
test('four original villa and regional floor trainer contexts are source-only, not a new battle phase',()=>{
 const D=require('../v5-map-story-reference-data.js'),spec=D.wikiSourceTrainerRooms.filter(s=>['414','417','224','308'].includes(s.section)),count=spec.reduce((n,s)=>n+s.trainers.length,0);assert.equal(count,4);
 for(const s of spec){const ref=index(s.area,s.region);for(const t of s.trainers){
  const key=JSON.stringify([s.routeId,'trainers',t.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);
  const changed=structuredClone(ref);changed.trainers.find(x=>x.id===t.id).name='Other trainer';assert.equal(Q.wikiMapDescriptor(changed,key,s.region,s.area),null);
  if(s.view){const v={...s.view,label:s.label,kind:'native',markers:s.view.anchors};assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[]}],'v122'),null);}
 }}
});
test('original villa and mall native view shapes and regional floors match approved facts',{skip:!process.env.UNOVA_MALL_VILLA_METADATA||!process.env.JOHTO_SOURCE_METADATA||!process.env.SINNOH_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),orig=JSON.parse(fs.readFileSync(process.env.UNOVA_MALL_VILLA_METADATA,'utf8')),dirs={IPKE:JSON.parse(fs.readFileSync(process.env.JOHTO_SOURCE_METADATA,'utf8')).regions.IPKE,CPUE:JSON.parse(fs.readFileSync(process.env.SINNOH_SOURCE_METADATA,'utf8')).regions.CPUE};
 for(const s of D.wikiSourceTrainerRooms.filter(s=>['414','417','224','308'].includes(s.section))){
  if(s.view){const v=orig.find(v=>v.section===s.view.zone);assert.equal(v.partial,false);assert.deepEqual(v.cells,s.view.cells);}
  else{const dir=dirs[s.code],room=dir.sections[s.section],ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'trainers',s.trainers[0].id]),s.region,s.area);assert.equal(room.complete_terrain,true);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.deepEqual(room.markers.filter(m=>m.type==='warp'&&String(m.target)===s.entrySection).map(m=>m.key),s.entryWarps);}
 }
});

test('Route 222 fisherman reward and three rotating-trainer center rooms match reciprocal original entrances',{skip:!process.env.SINNOH_SOURCE_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),dir=JSON.parse(fs.readFileSync(process.env.SINNOH_SOURCE_METADATA,'utf8')).regions.CPUE;
 const reward=D.wikiSourceItemRooms.find(s=>s.room==='wiki-source-building-397');assert.equal(reward.headerName,'MAP_HEADER_ROUTE_222_EAST_HOUSE');assert.match(reward.originalSource,/route_222_east_house\/scripts\.s$/);
 const specs=[reward,...D.wikiSourceTrainerRooms.filter(s=>['123','435','459'].includes(s.section))];assert.equal(specs.length,4);
 for(const s of specs){
  const ref=index(s.area,s.region),t=s.item||s.trainers[0],key=JSON.stringify([s.routeId,s.item?'items':'trainers',t.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),room=dir.sections[s.section],outside=dir.sections[s.entrySection];
  assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(Q.guideObjectiveMarker(d,s.section,room.markers),null);
  const doors=room.markers.filter(m=>m.type==='warp'&&String(m.target)===s.entrySection);assert.deepEqual(doors.map(m=>m.key),s.entryWarps);
  for(const door of doors){assert.equal(door.reciprocal,true);const reverse=outside.markers.find(m=>m.key==='w'+door.target_warp);assert.equal(String(reverse.target),s.section);assert.equal(reverse.reciprocal,true);}
 }
});

test('Opelucid upper house, Route 3 rescue return and Victory Road exterior retain exact original context geometry',{skip:!process.env.UNOVA_OPELUCID_ROUTE3_VICTORY_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),parts=JSON.parse(fs.readFileSync(process.env.UNOVA_OPELUCID_ROUTE3_VICTORY_METADATA,'utf8')),zone=n=>parts.find(x=>x.section===n);
 const specs=D.wikiSourceItemRooms.filter(s=>['130','321','214'].includes(s.section)&&s.contextOnly);assert.equal(specs.length,3);
 for(const s of specs){
  const o=zone(s.view.zone),ref=index(s.area,s.region),goal=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,goal,s.region,s.area),v={...s.view,kind:'native',label:s.label,markers:s.view.anchors};
  assert.equal(o.partial,false);assert.deepEqual(o.cells,s.view.cells);assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:v.cells.slice(1)}],'v122'),null);assert.equal(Q.guideObjectiveDescriptor(ref,goal),null);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  if(s.view.anchors.length)assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[]}],'v122'),null);
  for(const a of s.view.anchors){const link=o.links[Number(a.key.split(':')[1])],target=zone(link[4]),back=target.links[Number(a.arrivalKey.split(':')[1])];assert.equal(link[4],a.destination.zone);assert.equal(back[4],o.section);assert.deepEqual(back.slice(5,7),link.slice(0,2));}
 }
 const city=zone(120),drayden=city.links.find(x=>x[4]===123),center=city.links.find(x=>x[4]===122),house=city.links.find(x=>x[4]===129);assert.ok(house[0]>drayden[0]&&house[0]===center[0]&&house[1]<center[1]);assert.equal(zone(129).links[1][4],130);
 const taunt=specs.find(s=>s.section==='214');assert.match(taunt.item.note,/Sources disagree/);
});

test('Johto held mail, cave floor, paid sale and missing Game Corner interior remain original context only',{skip:!process.env.JOHTO_SOURCE_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),dir=JSON.parse(fs.readFileSync(process.env.JOHTO_SOURCE_METADATA,'utf8')).regions.IPKE;
 const specs=D.wikiSourceItemRooms.filter(s=>s.region==='Johto'&&['mail','lower-cave-north-iron-2','candy','coin'].includes(s.item.id));assert.equal(specs.length,4);
 for(const s of specs){
  const ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),room=dir.sections[s.section];
  assert.ok(room.complete_terrain);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(Q.guideObjectiveMarker(d,s.section,room.markers),null);
  if(s.entrySection){const outside=dir.sections[s.entrySection];for(const k of s.entryWarps){const m=room.markers.find(x=>x.key===k);assert.equal(String(m.target),s.entrySection);assert.equal(m.reciprocal,true);const reverse=outside.markers.find(x=>x.key==='w'+m.target_warp);assert.equal(String(reverse.target),s.section);assert.equal(reverse.reciprocal,true);}}
 }
 const coin=specs.find(s=>s.item.id==='coin'),door=dir.sections['76'].markers.find(m=>m.key==='w6'),center=dir.sections['76'].markers.find(m=>m.key==='w5');
 assert.equal(coin.section,'76');assert.equal(door.target,536);assert.equal(door.status,'destination-not-rendered');assert.equal(dir.sections['536'],undefined);assert.ok(door.z<center.z);assert.notEqual(coin.section,'183');
 assert.deepEqual(index('Route 35','Johto').mapInteractionLinks['101:o0'].giftIds,['hp-up']);
 const iron=specs.find(s=>s.item.id==='lower-cave-north-iron-2'),ref=index(iron.area,iron.region);assert.equal(Q.wikiMapDescriptor(ref,JSON.stringify([iron.routeId,'items','lower-cave-north-iron-ball-3']),iron.region,iron.area).section,iron.section);
 assert.match(specs.find(s=>s.item.id==='candy').item.note,/Paid story event/);
});

test('post-trade trainer house references are contextual only and reject changed records',()=>{
 const D=require('../v5-map-wiki-reference-data.js'),specs=D.wikiSourceTrainerRooms.filter(s=>s.region==='Unova'&&['21','101'].includes(s.section));assert.equal(specs.length,2);
 for(const s of specs){
  const ref=index(s.area,s.region),t=s.trainers[0],key=JSON.stringify([s.routeId,'trainers',t.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),v={...s.view,kind:'native',label:s.label,markers:s.view.anchors};
  assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(Q.guideObjectiveMarker(d,s.section,v.markers),null);assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[]}],'v122'),null);
  const duplicate=structuredClone(ref);duplicate.trainers.push(duplicate.trainers.find(x=>x.id===t.id));assert.equal(Q.wikiMapDescriptor(duplicate,key,s.region,s.area),null);
  const changed=structuredClone(ref);changed.trainers.find(x=>x.id===t.id)[t.notes?'notes':'note']='changed';assert.equal(Q.wikiMapDescriptor(changed,key,s.region,s.area),null);
 }
});
test('trade house view anchors match approved reciprocal original doorway geometry',{skip:!process.env.UNOVA_TRADE_HOUSE_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),parts=JSON.parse(fs.readFileSync(process.env.UNOVA_TRADE_HOUSE_METADATA,'utf8')),zone=n=>parts.find(x=>x.section===n);
 for(const s of D.wikiSourceTrainerRooms.filter(s=>s.region==='Unova'&&['21','101'].includes(s.section))){
  const o=zone(s.view.zone);assert.equal(o.partial,false);assert.deepEqual(o.cells,s.view.cells);
  for(const a of s.view.anchors){const link=o.links[Number(a.key.split(':')[1])],target=zone(link[4]),back=target.links[Number(a.arrivalKey.split(':')[1])];assert.equal(link[4],a.destination.zone);assert.equal(back[4],o.section);assert.deepEqual(back.slice(5,7),link.slice(0,2));assert.deepEqual(link.slice(5,7),back.slice(0,2));}
 }
});

test('Route 5, Village Bridge and Eterna original trainer contexts do not assert actor or battle availability',()=>{
 const D=require('../v5-map-wiki-reference-data.js'),specs=D.wikiSourceTrainerRooms.filter(s=>['329','255','69'].includes(s.section));assert.equal(specs.length,3);
 for(const s of specs){
  const ref=index(s.area,s.region),t=s.trainers[0],key=JSON.stringify([s.routeId,'trainers',t.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);
  assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  const changed=structuredClone(ref);changed.trainers.find(x=>x.id===t.id).name='Another trainer';assert.equal(Q.wikiMapDescriptor(changed,key,s.region,s.area),null);
  if(s.view){const v={...s.view,kind:'native',label:s.label,markers:s.view.anchors};assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[v,v],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,cells:v.cells.slice(1)}],'v122'),null);}
 }
});
test('original Route 5 and Village Bridge outdoor views and Eterna center entrance retain approved factual geometry',{skip:!process.env.UNOVA_ROUTE5_BRIDGE_METADATA||!process.env.SINNOH_SOURCE_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),parts=JSON.parse(fs.readFileSync(process.env.UNOVA_ROUTE5_BRIDGE_METADATA,'utf8')),dir=JSON.parse(fs.readFileSync(process.env.SINNOH_SOURCE_METADATA,'utf8')).regions.CPUE;
 for(const s of D.wikiSourceTrainerRooms.filter(s=>['329','255','69'].includes(s.section))){
  const ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'trainers',s.trainers[0].id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);
  if(s.view){const o=parts.find(x=>x.section===s.view.zone);assert.equal(o.partial,false);assert.deepEqual(o.cells,s.view.cells);assert.ok(o.links.length>=2);}
  else {const room=dir.sections[s.section],door=room.markers.find(x=>x.key==='w0');assert.equal(dir.names[s.section],s.label);assert.equal(room.complete_terrain,true);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(door.target,65);assert.equal(door.reciprocal,true);const back=dir.sections['65'].markers.find(x=>x.key==='w'+door.target_warp);assert.equal(back.target,69);assert.equal(back.reciprocal,true);}
 }
});

test('fourteen source-listed Johto route trainers use seven contextual outdoor maps without inventing actors or battles',()=>{
 const D=require('../v5-map-wiki-reference-data.js'),specs=D.wikiSourceTrainerRooms.filter(s=>s.region==='Johto'&&/^Route (32|36|37|38|40|41|42)$/.test(s.area));assert.equal(specs.length,7);assert.equal(specs.reduce((n,s)=>n+s.trainers.length,0),14);
 for(const s of specs){
  const ref=index(s.area,s.region);
  for(const t of s.trainers){const key=JSON.stringify([s.routeId,'trainers',t.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
   const changed=structuredClone(ref);changed.trainers.find(x=>x.id===t.id).name='Changed';assert.equal(Q.wikiMapDescriptor(changed,key,s.region,s.area),null);
   const duplicates=structuredClone(ref);duplicates.trainers.push(duplicates.trainers.find(x=>x.id===t.id));assert.equal(Q.wikiMapDescriptor(duplicates,key,s.region,s.area),null);
  }
 }
});
test('seven Johto outdoor trainer references select exact unique original areas, not interior sections',{skip:!process.env.JOHTO_SOURCE_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),dir=JSON.parse(fs.readFileSync(process.env.JOHTO_SOURCE_METADATA,'utf8')).regions.IPKE;
 for(const s of D.wikiSourceTrainerRooms.filter(s=>s.region==='Johto'&&/^Route (32|36|37|38|40|41|42)$/.test(s.area))){
  const ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'trainers',s.trainers[0].id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),room=dir.sections[s.section];
  assert.equal(dir.names[s.section],s.area);assert.equal(room.map_type,2);assert.equal(room.complete_terrain,true);assert.ok(room.cells.length);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,room.markers),null);
  const changed=structuredClone(dir);changed.names[s.section]='Wrong route';assert.equal(V.guideRoomSection(changed,d,Q.guideRoomMatch),null);
 }
});

test('Kanto rival and two distinct Rocket records plus paired Sinnoh story battle give original outdoor area context only',()=>{
 const D=require('../v5-map-wiki-reference-data.js'),specs=D.wikiSourceTrainerRooms.filter(s=>['3_43','3_56','188'].includes(s.section));assert.equal(specs.length,3);assert.equal(specs.reduce((n,s)=>n+s.trainers.length,0),5);
 for(const s of specs){const ref=index(s.area,s.region);for(const t of s.trainers){
  const key=JSON.stringify([s.routeId,'trainers',t.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  const changed=structuredClone(ref);changed.trainers.find(x=>x.id===t.id).stageUnresolved=!t.stageUnresolved;assert.equal(Q.wikiMapDescriptor(changed,key,s.region,s.area),null);
 }}
});
test('Kanto and Sinnoh outdoor context maps have exact original area labels and no native actor selected',{skip:!process.env.KANTO_SOURCE_METADATA||!process.env.SINNOH_SOURCE_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),dirs={BPRE:JSON.parse(fs.readFileSync(process.env.KANTO_SOURCE_METADATA,'utf8')).regions.BPRE,CPUE:JSON.parse(fs.readFileSync(process.env.SINNOH_SOURCE_METADATA,'utf8')).regions.CPUE};
 for(const s of D.wikiSourceTrainerRooms.filter(s=>['3_43','3_56','188'].includes(s.section))){
  const dir=dirs[s.code],ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'trainers',s.trainers[0].id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),room=dir.sections[s.section];assert.equal(dir.names[s.section],s.area);assert.equal(room.complete_terrain,true);assert.ok(room.cells.length);assert.equal(room.map_type,s.code==='CPUE'?1:2);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.equal(Q.guideObjectiveMarker(d,s.section,room.markers),null);
 }
});

test('Marvelous Bridge Glinda opens only the exact eastern original gate, never a current trainer pin or a broad gate alias',()=>{
 const D=require('../v5-map-wiki-reference-data.js'),s=D.wikiSourceTrainerRooms.find(x=>x.section==='380'),ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'trainers',s.trainers[0].id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);
 assert.equal(d.roomOnly,true);assert.equal(d.mapArea,'Bridge Gate');assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.deepEqual(Q.guideRoomMatch(d),d);
 const east={...s.view,kind:'native',label:s.label,markers:s.view.anchors},west={...east,zone:384,markers:[]},gates={name:'Bridge Gate',views:[west,east]},bridge={name:'Marvelous Bridge',views:[{...east,zone:263,markers:[]}]};
 assert.deepEqual(Q.wikiCrossAreaRoom(d,[bridge,gates],'v122','Marvelous Bridge'),{area:gates,index:1});
 assert.equal(Q.wikiCrossAreaRoom(d,[bridge,gates],'v122','Bridge Gate'),null);assert.equal(Q.wikiCrossAreaRoom(d,[bridge,gates,gates],'v122','Marvelous Bridge'),null);
 assert.equal(Q.wikiCrossAreaRoom(d,[bridge,{...gates,views:[west]}],'v122','Marvelous Bridge'),null);assert.equal(Q.wikiCrossAreaRoom(d,[bridge,{...gates,views:[east,east]}],'v122','Marvelous Bridge'),null);
 assert.equal(Q.wikiCrossAreaRoom(d,[bridge,{...gates,views:[{...east,markers:[]}]}],'v122','Marvelous Bridge'),null);
 assert.equal(Q.wikiCrossAreaRoom({...d,mapArea:'Route 15'},[bridge,gates],'v122','Marvelous Bridge'),null);
 assert.equal(Q.wikiCrossAreaRoom(d,[bridge,gates],'v121','Marvelous Bridge'),null);
 assert.equal(Q.guideObjectiveMarker(d,s.section,east.markers),null);
});
test('Marvelous Bridge eastern gate exact complete original view and reciprocal bridge/Route 15 links match approved factual metadata',{skip:!process.env.UNOVA_MARVELOUS_EAST_GATE_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),s=D.wikiSourceTrainerRooms.find(x=>x.section==='380'),parts=JSON.parse(fs.readFileSync(process.env.UNOVA_MARVELOUS_EAST_GATE_METADATA,'utf8')),zone=n=>parts.find(x=>x.section===n),gate=zone(380),bridge=zone(263),winter=zone(303);
 assert.equal(gate.partial,false);assert.deepEqual(gate.cells,s.view.cells);assert.ok(bridge.links[1][0]>bridge.links[0][0]);assert.equal(bridge.links[0][4],384);assert.equal(bridge.links[1][4],380);assert.ok(!winter.links.some(x=>x[4]===380));
 for(const a of s.view.anchors){const link=gate.links[Number(a.key.split(':')[1])],target=zone(link[4]),back=target.links[Number(a.arrivalKey.split(':')[1])];assert.equal(link[4],a.destination.zone);assert.equal(back[4],380);assert.deepEqual(back.slice(5,7),link.slice(0,2));assert.ok(link[5]>=back[0]&&link[5]<back[0]+back[2]&&link[6]>=back[1]&&link[6]<back[1]+back[3]);}
});

test('seasonal Tubeline and Route 9 trainer contexts select only the exact reviewed layout and no actor',()=>{
 const D=require('../v5-map-wiki-reference-data.js'),specs=D.wikiSourceTrainerRooms.filter(s=>s.seasonalViews);assert.equal(specs.length,2);assert.equal(specs.reduce((n,s)=>n+s.trainers.length,0),3);
 const v=s=>({...s,kind:'native',label:'Original reference layout',markers:s.anchors});
 for(const s of specs){
  const ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'trainers',s.trainers[0].id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),standard=v(s.view),winter=v(s.seasonalViews.winter);
  assert.equal(d.roomOnly,true);assert.equal(d.seasonal,true);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);
  for(const season of ['Spring','Summer','Autumn'])assert.equal(Q.wikiSeasonalRoomIndex(d,[winter,standard],'v122',season),1);
  assert.equal(Q.wikiSeasonalRoomIndex(d,[winter,standard],'v122','Winter'),0);assert.equal(Q.unovaGuideRoomIndex(d,[winter,standard],'v122'),null);
  assert.equal(Q.wikiSeasonalRoomIndex(d,[standard],'v122','Winter'),null);assert.equal(Q.wikiSeasonalRoomIndex(d,[winter],'v122','Spring'),null);
  assert.equal(Q.wikiSeasonalRoomIndex(d,[winter,winter,standard],'v122','Winter'),null);assert.equal(Q.wikiSeasonalRoomIndex(d,[standard,{...winter,markers:[]}],'v122','Winter'),null);
  assert.equal(Q.wikiSeasonalRoomIndex(d,[standard,{...winter,cells:winter.cells.slice(1)}],'v122','Winter'),null);
  assert.equal(Q.wikiSeasonalRoomIndex(d,[standard,winter],'v122','Unknown'),null);assert.equal(Q.wikiSeasonalRoomIndex({...d,seasonal:false},[standard,winter],'v122','Winter'),null);
  assert.equal(Q.guideObjectiveMarker(d,standard.zone,standard.markers),null);assert.equal(Q.guideObjectiveMarker(d,winter.zone,winter.markers),null);
 }
});
test('Tubeline and Route 9 both original seasonal views have exact approved cell shapes and reciprocal destination anchors',{skip:!process.env.UNOVA_LATE_ROAD_SEASON_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),parts=JSON.parse(fs.readFileSync(process.env.UNOVA_LATE_ROAD_SEASON_METADATA,'utf8')),zone=n=>parts.find(x=>x.section===n);
 for(const s of D.wikiSourceTrainerRooms.filter(s=>s.seasonalViews))for(const v of [s.view,s.seasonalViews.winter]){
  const o=zone(v.zone);assert.equal(o.partial,false);assert.deepEqual(o.cells,v.cells);
  for(const a of v.anchors){const link=o.links[Number(a.key.split(':')[1])],dest=zone(link[4]),back=dest.links[Number(a.arrivalKey.split(':')[1])];assert.equal(link[4],a.destination.zone);assert.equal(back[4],v.zone);assert.ok(back[5]>=link[0]&&back[5]<link[0]+link[2]&&back[6]>=link[1]&&back[6]<link[1]+link[3]);assert.ok(link[5]>=back[0]&&link[5]<back[0]+back[2]&&link[6]>=back[1]&&link[6]<back[1]+back[3]);}
 }
});

test('Survival Area Barry source context stays outdoors, with current Sunday/other rematch schedule unverified',{skip:!process.env.SINNOH_SOURCE_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),dir=JSON.parse(fs.readFileSync(process.env.SINNOH_SOURCE_METADATA,'utf8')).regions.CPUE,s=D.wikiSourceTrainerRooms.find(s=>s.section==='450'),ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'trainers',s.trainers[0].id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),room=dir.sections[s.section];
 assert.equal(d.roomOnly,true);assert.equal(d.section,'450');assert.equal(dir.names['450'],'Survival Area');assert.equal(room.map_type,1);assert.equal(room.complete_terrain,true);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),'450');assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(Q.guideObjectiveMarker(d,s.section,room.markers),null);assert.match(s.trainers[0].note,/one-time battle/);
 const stale=structuredClone(ref);stale.trainers.find(x=>x.id===s.trainers[0].id).note='Always available';assert.equal(Q.wikiMapDescriptor(stale,key,s.region,s.area),null);
});

test('Desert Resort Juniper gift selects only original outdoor context by the reciprocal Relic Castle doorway',()=>{
 const D=require('../v5-map-wiki-reference-data.js'),s=D.wikiSourceItemRooms.find(x=>x.item.id==='ragecandybar'),ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),v={...s.view,kind:'native',label:s.label,markers:s.view.anchors};
 assert.equal(d.section,'158');assert.equal(d.roomOnly,true);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.equal(Q.guideObjectiveMarker(d,s.section,v.markers),null);
 assert.equal(Q.unovaGuideRoomIndex(d,[v],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,zone:157}],'v122'),null);assert.equal(Q.unovaGuideRoomIndex(d,[{...v,markers:[]}],'v122'),null);
 assert.equal(Q.wikiMapDescriptor({...ref,gifts:ref.gifts.filter(g=>g.id!==s.item.id)},key,s.region,s.area),null);
});
test('Desert Resort exterior and Relic Castle reciprocal entrance match approved original geometry',{skip:!process.env.UNOVA_DESERT_RELIC_METADATA},()=>{
 const [outside,inside]=JSON.parse(fs.readFileSync(process.env.UNOVA_DESERT_RELIC_METADATA,'utf8')),s=require('../v5-map-wiki-reference-data.js').wikiSourceItemRooms.find(x=>x.item.id==='ragecandybar');
 assert.equal(outside.section,158);assert.equal(inside.section,160);assert.equal(outside.partial,false);assert.deepEqual(outside.cells,s.view.cells);
 const a=s.view.anchors[0],link=outside.links[Number(a.key.split(':')[1])],back=inside.links[Number(a.arrivalKey.split(':')[1])];assert.equal(link[4],inside.section);assert.equal(back[4],outside.section);assert.deepEqual(back.slice(5,7),link.slice(0,2));assert.deepEqual(link.slice(5,7),back.slice(0,2));
});

test('reviewed dynamic item contexts preserve exact repeat semantics and never mark a reward or Guide objective',()=>{
 const S=require('../v5-map-wiki-reference-data.js').wikiSourceItemRooms.filter(s=>s.dynamicContext);assert.equal(S.length,12);
 for(const s of S){
  const ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),kind=s.item.kind==='gift'?'gifts':s.item.kind==='reward'?'rewards':'collectibles';
  assert.equal(d.roomOnly,true);assert.equal(d.section,s.section);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.ok(Q.guideRoomMatch(d));
  assert.equal(Q.guideObjectiveMarker(d,s.section,[{key:'o0',type:'object'}]),null);
  for(const repeat of [null,'Unknown',s.item.repeat+' changed']){const stale=structuredClone(ref);stale[kind].find(x=>x.id===s.item.id).repeat=repeat;assert.equal(Q.wikiMapDescriptor(stale,key,s.region,s.area),null);}
  const stale=structuredClone(ref);stale[kind].push(stale[kind].find(x=>x.id===s.item.id));assert.equal(Q.wikiMapDescriptor(stale,key,s.region,s.area),null);
  if(s.view){const v=x=>({...x,kind:'native',label:s.label,markers:x.anchors}),standard=v(s.view);
   if(s.seasonalViews){const winter=v(s.seasonalViews.winter);assert.equal(Q.unovaGuideRoomIndex(d,[standard,winter],'v122'),null);
    assert.equal(Q.wikiSeasonalRoomIndex(d,[winter,standard],'v122','Spring'),1);assert.equal(Q.wikiSeasonalRoomIndex(d,[winter,standard],'v122','Winter'),0);
    assert.equal(Q.wikiSeasonalRoomIndex(d,[standard],'v122','Winter'),null);assert.equal(Q.wikiSeasonalRoomIndex(d,[winter,{...standard,markers:[]}],'v122','Summer'),null);assert.equal(Q.wikiSeasonalRoomIndex(d,[winter,winter,standard],'v122','Winter'),null);
    assert.equal(Q.guideObjectiveMarker(d,winter.zone,winter.markers),null);
   }else assert.equal(Q.unovaGuideRoomIndex(d,[standard],'v122'),0);
  }
 }
});
test('repeatable Route 221 house and Lilycove motel references match complete original entrances',{skip:!process.env.SINNOH_SOURCE_METADATA||!process.env.HOENN_OPENING_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),dirs={CPUE:JSON.parse(fs.readFileSync(process.env.SINNOH_SOURCE_METADATA,'utf8')).regions.CPUE,BPEE:JSON.parse(fs.readFileSync(process.env.HOENN_OPENING_METADATA,'utf8')).regions.BPEE};
 for(const s of D.wikiSourceItemRooms.filter(s=>s.dynamicContext&&s.code)){
  const dir=dirs[s.code],room=dir.sections[s.section],entry=dir.sections[s.entrySection],ref=index(s.area,s.region),d=Q.wikiMapDescriptor(ref,JSON.stringify([s.routeId,'items',s.item.id]),s.region,s.area);
  assert.equal(room.complete_terrain,true);assert.equal(entry.complete_terrain,true);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);assert.deepEqual(room.markers.filter(m=>m.type==='warp'&&String(m.target)===s.entrySection).map(m=>m.key),s.entryWarps);
  assert.ok(entry.markers.some(m=>m.type==='warp'&&String(m.target)===s.section));assert.equal(Q.guideObjectiveMarker(d,s.section,room.markers),null);
 }
});
test('both original Driftveil Drawbridge seasonal layouts preserve exact cells and reciprocal portals',{skip:!process.env.UNOVA_DYNAMIC_BRIDGE_METADATA},()=>{
 const rows=JSON.parse(fs.readFileSync(process.env.UNOVA_DYNAMIC_BRIDGE_METADATA,'utf8')),zone=n=>rows.find(x=>x.section===n),S=require('../v5-map-wiki-reference-data.js').wikiSourceItemRooms.filter(s=>s.dynamicContext&&s.seasonalViews);assert.equal(S.length,7);
 for(const s of S)for(const v of [s.view,s.seasonalViews.winter]){const o=zone(v.zone);assert.equal(o.partial,false);assert.deepEqual(o.cells,v.cells);
  for(const a of v.anchors){const link=o.links[Number(a.key.split(':')[1])],dest=zone(link[4]),back=dest.links[Number(a.arrivalKey.split(':')[1])];assert.equal(link[4],a.destination.zone);assert.equal(back[4],v.zone);assert.ok(back[5]>=link[0]&&back[5]<link[0]+link[2]&&back[6]>=link[1]&&back[6]<link[1]+link[3]);assert.ok(link[5]>=back[0]&&link[5]<back[0]+back[2]&&link[6]>=back[1]&&link[6]<back[1]+back[3]);}
 }
});

test('five exact shared story NPC groups open one original Wiki room without choosing an actor',()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js');
 assert.equal(D.wikiSharedNpcSceneRooms.length,5);
 for(const s of D.wikiSharedNpcSceneRooms){
  const ref=index(s.area,s.region),goal=JSON.stringify([s.routeId,'npcs',s.npc.id]),guide=Q.guideObjectiveDescriptor(ref,goal),d=Q.wikiMapDescriptor(ref,goal,s.region,s.area);
  assert.equal(guide.sharedMembers.length,s.members.length);assert.equal(guide.kind,'npcs');
  assert.equal(d.wikiSharedNpcSceneOnly,true);assert.equal(d.kind,'rooms');assert.equal(d.section,s.section);assert.equal(d.roomOnly,true);assert.equal(d.sharedMembers,undefined);
  assert.ok(Q.guideRoomMatch(d));assert.equal(Q.guideObjectiveMarker(d,s.section,[]),null);
  const names=Object.fromEntries((s.pairLabelSections||s.section).split('|').map(id=>[id,s.label])),directory={names,groups:{[s.group]:Object.keys(names)}};
  assert.equal(V.guideRoomSection(directory,d,Q.guideRoomMatch),s.section);
  assert.equal(V.guideRoomSection({...directory,names:{...names,other:s.label}},d,Q.guideRoomMatch),null);
  assert.equal(V.guideRoomSection({...directory,groups:{Other:Object.keys(names)}},d,Q.guideRoomMatch),null);
  for(const change of [
   ref=>{delete ref.mapInteractionLinks[s.members[0].address]},
   ref=>{ref.mapInteractionLinks[s.members[0].address].source='https://invalid.example'},
   ref=>{ref.mapInteractionLinks[s.members[0].address].script=999},
   ref=>{ref.mapInteractionLinks[s.members[0].address].giftIds=['not-an-item']},
   ref=>{ref.mapInteractionLinks[s.members[0].address].trainerId='other-trainer'},
   ref=>{ref.npcs.find(x=>x.id===s.npc.id).role='Changed role'},
   ref=>{ref.npcs.push(ref.npcs.find(x=>x.id===s.npc.id))},
   ref=>{ref.source={revision:'https://invalid.example'}},
  ]){const stale=structuredClone(ref);change(stale);assert.equal(Q.wikiMapDescriptor(stale,goal,s.region,s.area),null,s.npc.name)}
 }
});
test('authorized original directory confirms all shared story group room identities and native member keys',{skip:!process.env.HOENN_OPENING_METADATA||!process.env.SINNOH_SOURCE_METADATA||!process.env.JOHTO_SOURCE_METADATA},()=>{
 const D=require('../v5-map-story-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),files={BPEE:process.env.HOENN_OPENING_METADATA,CPUE:process.env.SINNOH_SOURCE_METADATA,IPKE:process.env.JOHTO_SOURCE_METADATA},dirs=Object.fromEntries(Object.entries(files).map(([k,f])=>[k,JSON.parse(fs.readFileSync(f,'utf8')).regions[k]]));
 for(const s of D.wikiSharedNpcSceneRooms){const dir=dirs[s.code],r=index(s.area,s.region),d=Q.wikiMapDescriptor(r,JSON.stringify([s.routeId,'npcs',s.npc.id]),s.region,s.area),room=dir.sections[s.section];
  assert.equal(room.complete_terrain,true);assert.equal(V.guideRoomSection(dir,d,Q.guideRoomMatch),s.section);
  for(const m of s.members)assert.equal(room.markers.filter(o=>o.key===m.key&&o.script===m.script).length,1);
  assert.equal(Q.guideObjectiveMarker(d,s.section,room.markers),null);
 }
});

test('historical Safari Figy Berry leads to the original waterfall area, never the original Big Pearl pin',{skip:!process.env.HOENN_OPENING_METADATA||!process.env.HOENN_DIVE_SHOAL_HEADER_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),V=require('../v5-incremental-map-viewer.js'),s=D.wikiSourceItemRooms.find(x=>x.item.id==='figy-berry'),ref=index(s.area,s.region),key=JSON.stringify([s.routeId,'items',s.item.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area),directory=JSON.parse(fs.readFileSync(process.env.HOENN_OPENING_METADATA,'utf8')).regions.BPEE,room=directory.sections[s.section];
 assert.equal(d.roomOnly,true);assert.equal(V.guideRoomSection(directory,d,Q.guideRoomMatch),'26_13');
 assert.equal(room.complete_terrain,true);assert.equal(room.markers.filter(m=>m.key==='object3'&&m.nativeItemName==='Big Pearl').length,1);assert.equal(Q.guideObjectiveMarker(d,s.section,room.markers),null);
 assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.match(d.message,/historical|Historical/);assert.match(d.message,/not a Figy Berry pin/);
 const stale=structuredClone(ref);stale.collectibles.find(x=>x.id===s.item.id).source='https://invalid.example';assert.equal(Q.wikiMapDescriptor(stale,key,s.region,s.area),null);
});

test('anonymous postgame Chargestone grunts open the original lower cave context, not an inferred current actor or battle',{skip:!process.env.UNOVA_CHARGESTONE_POSTGAME_METADATA},()=>{
 const D=require('../v5-map-wiki-reference-data.js'),L=require('../beta-map-content-links.cjs'),s=D.wikiSourceTrainerRooms.find(x=>x.section==='197'),ref=index(s.area,s.region),[upper,lower]=JSON.parse(fs.readFileSync(process.env.UNOVA_CHARGESTONE_POSTGAME_METADATA,'utf8'));
 assert.equal(s.trainers.length,2);assert.equal(lower.partial,false);assert.deepEqual(lower.cells,s.view.cells);assert.equal(lower.links.length,1);assert.equal(lower.links[0][4],196);assert.equal(upper.links.filter(x=>x[4]===197).length,1);
 assert.ok(L.records.some(r=>r.area===s.area&&r.key==='197:actor:0'&&r.script===7125&&r.floor==='B2F'&&r.id==='bright'));
 const view={...s.view,label:s.label,kind:'native',markers:s.view.anchors.map(a=>({...a}))};
 for(const t of s.trainers){const key=JSON.stringify([s.routeId,'trainers',t.id]),d=Q.wikiMapDescriptor(ref,key,s.region,s.area);
  assert.equal(d.roomOnly,true);assert.equal(d.section,'197');assert.equal(Q.unovaGuideRoomIndex(d,[view],'v122'),0);assert.equal(Q.unovaGuideRoomIndex(d,[{...view,markers:view.markers.slice(1)}],'v122'),null);
  assert.equal(Q.guideObjectiveMarker(d,'197',view.markers),null);assert.equal(Q.guideObjectiveDescriptor(ref,key),null);assert.match(d.message,/current PokeMMO floor.*unverified/);
  const stale=structuredClone(ref);stale.trainers.find(x=>x.id===t.id).note='Changed';assert.equal(Q.wikiMapDescriptor(stale,key,s.region,s.area),null);
 }
});
