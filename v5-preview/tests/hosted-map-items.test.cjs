'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {itemKind,regionalItemCandidate,createReferenceLoader}=require('../v5-map-npc-card.js');
const {createReferenceIndex}=require('../beta-npc-references.cjs');
const routes=['nuvema-town','route-1','accumula-town','route-2','striaton-city','dreamyard','route-3','wellspring-cave','nacrene-city','pinwheel-forest','skyarrow-bridge','castelia-city','route-4','desert-resort','relic-castle','nimbasa-city','route-5','route-16','anville-town','driftveil-drawbridge','driftveil-city','cold-storage','route-6','mistralton-cave','chargestone-cave','mistralton-city','route-7','celestial-tower','twist-mountain','icirrus-city','dragonspiral-tower','route-8','moor-of-icirrus','tubeline-bridge','route-9','opelucid-city','route-10','victory-road','n-s-castle','shopping-mall-nine','route-17','route-18','p2-laboratory','lostlorn-forest','route-15','route-11','village-bridge','route-12','lacunosa-town','giant-chasm','challenger-s-cave','route-13','route-14','abundant-shrine','undella-bay','undella-town','marvelous-bridge'].map(n=>require('../routes/unova-'+n+'.json'));
const ref=createReferenceIndex('const V5Routes='+JSON.stringify(routes)+';');
test('source items carry exact regional scope, kind and unverified requirements; gifts stay out of pickup matches',()=>{
 const r=ref('Route 1'),items=r.collectibles;
 assert.deepEqual(items.map(i=>[i.id,i.kind,i.requires]),[['west-max-ether','item',['Surf']],['south-tinymushroom','hidden',['Surf']],['south-pearl','item',['Surf']]]);
 assert.equal(regionalItemCandidate({type:'background',role:'Hidden item interaction',nativeItemName:'Tiny Mushroom',section:'Route 1'},r)?.id,'south-tinymushroom');
 assert.equal(regionalItemCandidate({type:'object',role:'Item pickup',nativeItemName:'Max Ether',section:'Route 1'},r)?.id,'west-max-ether');
 assert.equal(regionalItemCandidate({type:'object',role:'Item pickup',nativeItemName:'Potion',section:'Route 1'},r),null);
 assert.equal(regionalItemCandidate({type:'object',role:'Item pickup',nativeItemName:'Tiny Mushroom',section:'Route 1'},r),null);
 assert.equal(regionalItemCandidate({type:'background',role:'Hidden item interaction',nativeItemName:'Pearl',section:'Route 1'},r),null);
 assert.equal(ref('Route 1','Kanto'),null);
});
test('duplicates, uncertain identities, wrong floors, traps and missing names never auto-bind',()=>{
 const m={type:'object',nativeItemName:'Rare Candy',role:'Item pickup',section:'Cave · B1F'};
 const r={collectibles:[{id:'one',name:'Rare Candy',kind:'item',floor:'B1F'},{id:'two',name:'Rare Candy',kind:'item',floor:'2F'}]};
 assert.equal(regionalItemCandidate(m,r).id,'one');
 assert.equal(regionalItemCandidate({...m,section:'Cave'},r),null);
 assert.equal(regionalItemCandidate({...m,section:'Cave · 1F'},r),null);
 assert.equal(regionalItemCandidate(m,{collectibles:[...r.collectibles,{id:'three',name:'Rare Candy',kind:'item'}]}),null);
 assert.equal(regionalItemCandidate(m,{collectibles:[{...r.collectibles[0],identityUnknown:true}]}),null);
 assert.equal(regionalItemCandidate({...m,nativeTrainerName:'Lass Janice'},r),null);
 assert.equal(regionalItemCandidate({...m,type:'warp'},r),null);
 assert.equal(regionalItemCandidate({...m,nativeItemName:'Candy'},r),null);
 assert.equal(itemKind({type:'background',role:'Hidden item interaction'}),'hidden');
 assert.equal(regionalItemCandidate({type:'background',role:'Hidden item interaction'},r),null);
 assert.equal(itemKind({type:'object',role:'Gift NPC'}),null);
});
test('first Unova map slice links only the matching native actor/script; no Town Map misplacement and exact upstairs gift',()=>{
 const home=ref('Nuvema Town'),first=ref('Route 1'),town=ref('Accumula Town');
 assert.deepEqual(home.roleLinks,{});
 assert.deepEqual(Object.entries(home.mapInteractionLinks).filter(([key,r])=>!r.trainerId).map(([key,r])=>[key,r.script,r.id]),[['390:actor:0',2,'xtransceiver'],['396:actor:0',2,'interaction:unova:nuvema-town:juniper'],['392:actor:2',5,'interaction:unova:nuvema-town:bianca-house-dialogue'],['389:actor:4',3,'interaction:unova:nuvema-town:cheren-lab-dialogue'],['392:actor:0',1,'interaction:unova:nuvema-town:bianca-father'],['396:actor:3',4,'interaction:unova:nuvema-town:cedric'],['389:actor:5',2000,'town-map']]);
 assert.deepEqual(Object.entries(first.mapInteractionLinks).map(([key,r])=>[key,r.script,r.id]),[['317:actor:2',1,'juniper-pokeball'],['317:actor:4',6,'interaction:unova:route-1:bianca-encounter-dialogue'],['317:actor:0',2,'npc-potion']]);
 assert.deepEqual(Object.entries(town.mapInteractionLinks).filter(([key,r])=>!r.id.includes(':center-service-')&&!r.trainerId).map(([key,r])=>[key,r.script,r.id]),[['398:actor:2',9,'interaction:unova:accumula-town:juniper-center-intro'],['404:actor:1',1,'interaction:unova:accumula-town:gate-building-npc']]);
 assert.equal(home.npcs.find(n=>n.id.endsWith(':juniper')).itemIds.includes('town-map'),false);
 assert.equal(town.gifts.find(i=>i.id==='gate-pokeball').location.includes('Upstairs'),true);
 const missing=createReferenceIndex('const V5Routes='+JSON.stringify([{...routes[0],items:[],npcReferences:[]}])+';');
 assert.deepEqual(Object.entries(missing('Nuvema Town').mapInteractionLinks).filter(([key,r])=>!r.trainerId).map(([key])=>key),['392:actor:2','389:actor:4','392:actor:0']);
});
test('loader rejects malformed item list while retaining legacy response compatibility',async()=>{
 const base={region:'Kanto',area:'Route 1',requestedArea:'Route 1',trainers:[],npcs:[],gifts:[],shops:[],trades:[],randomRewards:[]};let calls=0;
 const load=createReferenceLoader(async()=>({status:200,ok:true,data:++calls===1?{...base,collectibles:{}}:base}),async x=>x.data,4,'Kanto');
 await assert.rejects(load('Route 1'),/Invalid item references/);assert.deepEqual(await load('Route 1'),base);assert.equal(calls,2);
});
test('provisional map links require exact native key, area, script, sprite and anchor; Surf return picks are not future story progress',()=>{
 const {records,markerAnnotation}=require('../beta-map-content-links.cjs');
 assert.equal(records.length,618);
 assert.equal(new Set(records.map(r=>r.key)).size,618);
 for(const row of records){
  const marker={kind:row.type,script:row.script,sprite:row.sprite,anchor:row.anchor};
  const valid=markerAnnotation(row.area,row.key,row.type,marker);
  assert.equal(valid.referenceCandidate,true);assert.equal(valid.referenceKind,row.kind);assert.equal(valid.label,row.name);
  assert.deepEqual(markerAnnotation(row.area,row.key,row.type,{...marker,script:row.script+1}),{});
  assert.deepEqual(markerAnnotation('Wrong area',row.key,row.type,marker),{});
  assert.deepEqual(markerAnnotation(row.area,row.key,row.type,{...marker,anchor:[row.anchor[0],row.anchor[1],row.anchor[2]+1,row.anchor[3]]}),{});
  if(row.kind==='item'||row.kind==='hidden'){
   const item=regionalItemCandidate({type:row.type,...valid},ref(row.area));
   assert.equal(item.id,row.id);if(row.area==='Route 1')assert.deepEqual(item.requires,['Surf']);
   assert.equal(regionalItemCandidate({type:row.type,...valid,itemRefId:'other'},ref(row.area)),null);
  }
 }
 assert.equal(regionalItemCandidate({type:'actor',nativeItemName:'Max Ether',role:'Item pickup'},ref('Route 1')),null);
});
test('hosted catalog annotates the existing native markers without creating new pins or changing tile coordinates',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs'),{records}=require('../beta-map-content-links.cjs'),{deflateRawSync}=require('node:zlib');
 const zoneDirectory=[],matrices={'0':[]},interiorArtwork={zones:{}},nativeEntities={records:{},zones:{},frames:{}},manifest={'fixture.png':0},assignedImages={'fixture':'fixture.png'};
 for(const row of records){
  const zone=Number(row.key.split(':')[0]),[x,y,tx,ty]=row.anchor;
  let z=zoneDirectory.find(z=>z.zone===zone);
  if(!z){z={zone,name:row.area,regional:[]};zoneDirectory.push(z)}
  if([317,319,6,321,16,154,326].includes(zone)){
   if(!z.regional.some(([,cx,cy])=>cx===x&&cy===y)){z.regional.push(['0',x,y]);matrices['0'].push({x,y,location:row.area,nativeImage:'fixture'});}
  }else (interiorArtwork.zones[zone]??={})[x+'_'+y]={path:'fixture.png'};
  nativeEntities.records[row.key]={kind:row.type,id:Number(row.key.split(':')[2]),sprite:row.sprite,script:row.script,anchor:row.anchor,conditional:true};
  (nativeEntities.zones[zone]??=[]).push(row.key);
 }
 // A different actor at a different coordinate cannot acquire a reference.
 nativeEntities.records['390:actor:9']={kind:'actor',id:9,sprite:147,script:2,anchor:[0,0,5,5],conditional:false};nativeEntities.zones[390].push('390:actor:9');
 const data={zoneDirectory,matrices,interiorArtwork,nativeEntities,assignedImages};
 const html='const D='+JSON.stringify(data)+';const $=id=>document.getElementById(id);',raw=Buffer.from(html);
 const catalog=await buildCatalog({viewer:{data:deflateRawSync(raw),plainBytes:raw.length},manifest});
 const all=catalog.areas.flatMap(a=>a.views.flatMap(v=>v.markers.map(m=>({a:a.name,v,m}))));
 assert.equal(all.filter(x=>['actor','interactable'].includes(x.m.type)).length,records.length+1);
 for(const row of records){
  const [{a,v,m}]=all.filter(x=>x.m.key===row.key);
  assert.equal(a,row.area);assert.equal(m.referenceCandidate,true);assert.equal(m.referenceKind,row.kind);
  const zone=Number(row.key.split(':')[0]), peers=records.filter(r=>Number(r.key.split(':')[0])===zone);
  assert.equal(m.x,row.anchor[0]-Math.min(...peers.map(r=>r.anchor[0]))+(row.anchor[2]+.5)/32);
  assert.equal(m.y,row.anchor[1]-Math.min(...peers.map(r=>r.anchor[1]))+(row.anchor[3]+.5)/32);
  assert.equal(m.conditional,true);
 }
 assert.equal(all.find(x=>x.m.key==='390:actor:9').m.referenceCandidate,undefined);
});

test('second Unova slice binds scoped interactions and pickup requirements, leaving disputed pairs unplaced',()=>{
 const {records}=require('../beta-map-content-links.cjs');
 const r=ref('Striaton City'),d=ref('Dreamyard'),route2=ref('Route 2'),route3=ref('Route 3');
 assert.equal(r.mapInteractionLinks['10:actor:0'].id,'interaction:unova:striaton-city:fennel');
 assert.equal(r.mapInteractionLinks['10:actor:1'].id,'interaction:unova:striaton-city:amanita');
 assert.equal(r.mapInteractionLinks['15:actor:5'].id,'interaction:unova:striaton-city:cheren');
 assert.equal(r.mapInteractionLinks['7:actor:0'].id,'gym-water');
 assert.equal(d.mapInteractionLinks['152:actor:0'].id,'interaction:unova:dreamyard:early-monkey-giver');
 assert.deepEqual(route2.collectibles.find(i=>i.id==='southwest-candy').requires,['Strength']);
 assert.deepEqual(d.collectibles.find(i=>i.id==='east-repel').requires,['Cut']);
 assert.equal(route3.collectibles.find(i=>i.id==='great-ball').kind,'hidden');
 for(const [id,key] of Object.entries({'east-potion':'319:actor:13','east-ball':'319:actor:7','northwest-potion':'319:actor:6','northwest-ball':'319:actor:12'}))assert.equal(records.find(r=>r.area==='Route 2'&&r.id===id).key,key);
 for(const id of ['mom-shoes','heal-ball']){
  assert.equal(records.some(row=>['Route 2','Striaton City','Dreamyard','Route 3'].includes(row.area)&&row.id===id),false,id);
 }
});
test('reviewed exact item IDs disambiguate duplicates without overriding the source floor',()=>{
 const marker={type:'object',nativeItemName:'Awakening',role:'Item pickup',referenceCandidate:true,itemRefId:'a',referenceFloor:'B1F'};
 const ref={collectibles:[{id:'a',name:'Awakening',floor:'B1F',kind:'item'},{id:'b',name:'Awakening',floor:'B1F',kind:'item'}]};
 assert.equal(regionalItemCandidate(marker,ref).id,'a');
 assert.equal(regionalItemCandidate({...marker,section:'Cave 2F'},ref),null);
 assert.equal(regionalItemCandidate({...marker,referenceFloor:'2F'},ref),null);
 assert.equal(regionalItemCandidate({...marker,referenceFloor:undefined},ref),null);
 assert.equal(regionalItemCandidate({...marker,nativeItemName:'Potion'},ref),null);
 assert.equal(regionalItemCandidate({...marker,referenceCandidate:false},ref),null);
 assert.equal(regionalItemCandidate({...marker,itemRefId:'b'}, {collectibles:[...ref.collectibles,{...ref.collectibles[1]}]}),null);
 assert.equal(regionalItemCandidate({...marker,itemRefId:'b'}, {collectibles:[ref.collectibles[0],{...ref.collectibles[1],identityUnknown:true}]}),null);
});

test('Wellspring and Nacrene candidates separate floors and first-visit versus return pickups',()=>{
 const r=ref('Wellspring Cave'),n=ref('Nacrene City');
 assert.deepEqual(r.collectibles.find(i=>i.id==='ether').requires,['Surf']);
 assert.equal(r.collectibles.find(i=>i.id==='tm-detect').floor,'1F');
 assert.equal(r.collectibles.find(i=>i.id==='tm-focus-blast').floor,'B1F');
 assert.equal(n.mapInteractionLinks['16:actor:12'].id,'interaction:unova:nacrene-city:bianca-dowsing');
 assert.equal(n.mapInteractionLinks['26:actor:0'].id,'interaction:unova:nacrene-city:cafe-waitress');
});

test('Pinwheel candidates preserve separate native exterior and inner landmarks without conflating gifts and same-name pickups',()=>{
 const r=ref('Pinwheel Forest');
 const {records}=require('../beta-map-content-links.cjs');
 assert.equal(r.mapInteractionLinks['154:actor:0'].id,'interaction:unova:pinwheel-forest:rock-smash-giver');
 assert.equal(records.find(x=>x.key==='154:actor:6').id,'potion1');
 assert.equal(records.find(x=>x.key==='155:actor:46').id,'potion2');
 assert.equal(records.find(x=>x.key==='155:interactable:10').id,'mushroom2');
 assert.equal(records.find(x=>x.key==='155:interactable:9').id,'mushroom3');
 assert.equal(records.find(x=>x.area==='Pinwheel Forest'&&x.id==='ball').key,'154:actor:7');
 assert.equal(records.some(x=>x.area==='Pinwheel Forest'&&x.id==='moon'),false);assert.equal(records.filter(x=>x.area==='Pinwheel Forest'&&x.id==='hard'&&x.kind==='gift'&&x.referenceObjectGroup==='pinwheel-challenge-rock').length,4);
});

test('forest-side bridge gate can point only to the scoped Skyarrow reference, not other Bridge Gate sections',()=>{
 const {markerAnnotation}=require('../beta-map-content-links.cjs');
 const native={kind:'actor',sprite:64,script:3,anchor:[0,0,3,2]};
 assert.equal(markerAnnotation('Bridge Gate','251:actor:1','actor',native).referenceArea,'Skyarrow Bridge');
 assert.deepEqual(markerAnnotation('Bridge Gate','252:actor:1','actor',native),{});
 assert.equal(ref('Bridge Gate'),null);
 assert.equal(ref('Skyarrow Bridge').mapInteractionLinks['251:actor:1'].id,'interaction:unova:skyarrow-bridge:quick-claw-hiker');
});

test('Castelia Battle Company floor identity and one-choice gifts never conflate the individual actors',()=>{
 const r=ref('Castelia City'),{records}=require('../beta-map-content-links.cjs');
 assert.equal(r.mapInteractionLinks['45:actor:5'].id,'scope');
 assert.equal(r.mapInteractionLinks['45:actor:6'].id,'interaction:unova:castelia-city:battle-clerk');
 assert.deepEqual(r.npcs.find(n=>n.id.endsWith('battle-clerk')).itemIds,['quick','timer']);
 assert.deepEqual(r.npcs.find(n=>n.id.endsWith('thumb-scientist')).itemIds,['stone-leaf','stone-fire','stone-water']);
 for(const id of ['quick','timer','stone-leaf','stone-fire','stone-water'])assert.equal(r.npcs.filter(n=>n.itemIds.includes(id)).length,1);
 assert.equal(r.mapInteractionLinks['46:actor:0'].id,'interaction:unova:castelia-city:president-geoff');
 const marker={type:'actor',referenceCandidate:true,itemRefId:'revive',referenceFloor:'47F',nativeItemName:'Revive',role:'Item pickup'};
 assert.equal(regionalItemCandidate(marker,r).id,'revive');
 assert.equal(regionalItemCandidate({...marker,section:'55F'},r),null);
 assert.equal(regionalItemCandidate({...marker,referenceFloor:'55F'},r),null);
 assert.equal(records.find(x=>x.key==='46:actor:5').floor,'55F');
});
test('desert and castle markers leave disputed or removed pickups out; preserve floor and fossil choice',()=>{
 const r=ref('Relic Castle'),d=ref('Desert Resort'),{records}=require('../beta-map-content-links.cjs');
 assert.equal(r.mapInteractionLinks['160:actor:3'].id,'interaction:unova:relic-castle:fossil-backpacker');
 assert.deepEqual(r.npcs.find(n=>n.id.endsWith('fossil-backpacker')).itemIds,['cover-fossil-1','plume-fossil-2']);
 assert.equal(r.mapInteractionLinks['181:actor:0'].id,'interaction:unova:relic-castle:ryoku');
 assert.equal(d.mapInteractionLinks['158:actor:1'].id,'interaction:unova:desert-resort:soft-sand-giver');
 assert.equal(records.find(x=>x.area==='Relic Castle'&&x.id==='elixir-5').key,'161:interactable:0');
 assert.equal(records.find(x=>x.area==='Relic Castle'&&x.id==='revive-8').key,'163:actor:1');
});

test('Nimbasa to Cold Storage markers distinguish hidden items, uncertain TMs, and random rewards',()=>{
 const {records,markerAnnotation}=require('../beta-map-content-links.cjs');
 assert.equal(ref('Nimbasa City').mapInteractionLinks['63:actor:1'].id,'interaction:unova:nimbasa-city:gym-guide-water');
 assert.equal(ref('Anville Town').roleLinks['421:actor:0'].id,'rare-candy');
 const unknown={kind:'interactable',script:7,anchor:[1,1,1,5]};
 assert.deepEqual(markerAnnotation('Anville Town','418:interactable:1','interactable',unknown),{});
 assert.equal(records.find(r=>r.key==='418:interactable:2').id,'ultra-ball');
 assert.ok(!records.some(r=>r.area==='Driftveil Drawbridge'));
 assert.equal(records.find(r=>r.area==='Route 16'&&r.id==='payback').key,'383:actor:9');
 assert.deepEqual(ref('Route 16').collectibles.find(i=>i.id==='payback').requires,['Strength']);
 assert.equal(records.find(r=>r.area==='Route 5'&&r.id==='ball').key,'329:actor:16');
 assert.equal(records.find(r=>r.area==='Route 5'&&r.id==='hyper').key,'329:actor:2');
 assert.deepEqual(ref('Route 16').collectibles.find(i=>i.id==='rare').requires,['Cut']);
 assert.deepEqual(ref('Driftveil City').collectibles.find(i=>i.id==='water').requires,['Surf']);
 assert.equal(records.find(r=>r.key==='191:interactable:1').id,'super-out');
 assert.equal(records.find(r=>r.key==='192:actor:4').id,'super-in');
 assert.equal(ref('Cold Storage').mapInteractionLinks['193:actor:2'].id,'interaction:unova:cold-storage:zinzolin');
});

test('Route 6 and caves preserve Foongus encounter markers and exact floor-specific pickups',()=>{
 const {records}=require('../beta-map-content-links.cjs');
 assert.equal(records.find(r=>r.key==='331:actor:10').id,'leaf-ground');
 assert.ok(!records.some(r=>r.area==='Route 6'&&['331:actor:15','331:actor:16'].includes(r.key)));
 assert.equal(ref('Mistralton Cave').collectibles.find(i=>i.id==='great-2').floor,'2F');
 assert.equal(records.find(r=>r.key==='196:interactable:1').floor,'B1F');
 assert.ok(!records.some(r=>r.key==='196:actor:2')); // Native anchor exists, but the corresponding terrain chunk is absent.
 assert.equal(records.find(r=>r.key==='197:interactable:1').floor,'B2F');
 assert.equal(ref('Chargestone Cave').mapInteractionLinks['197:actor:5'].id,'interaction:unova:chargestone-cave:bronius');
});

test('Twist Mountain and Icirrus preserve seasonal notes and distinct story scenes',()=>{
 const {records}=require('../beta-map-content-links.cjs');
 assert.equal(ref('Twist Mountain').collectibles.find(i=>i.id==='great').note,'Non-winter');
 assert.equal(ref('Twist Mountain').collectibles.find(i=>i.id==='iron').note,'Winter');
 assert.equal(ref('Icirrus City').collectibles.find(i=>i.id==='rare').note,'Winter source listing.');
 assert.equal(ref('Celestial Tower').mapInteractionLinks['342:actor:0'].id,'interaction:unova:celestial-tower:skyla-rooftop-bell');
 assert.equal(ref('Icirrus City').mapInteractionLinks['114:actor:11'].id,'interaction:unova:icirrus-city:brycen-frost-breath');
 assert.equal(ref('Icirrus City').mapInteractionLinks['113:actor:3'].id,'interaction:unova:icirrus-city:brycen-tower-handoff');
 assert.ok(!records.some(r=>r.area==='Twist Mountain'&&r.id==='super')); // contradictory access evidence
 assert.ok(!records.some(r=>r.area==='Celestial Tower'&&r.id==='hm-defog')); // MMO-only pickup, exact anchor unresolved
});

test('Dragonspiral and Route 10 markers keep player evidence and encounter traps distinct',()=>{
 const {records}=require('../beta-map-content-links.cjs');
 assert.equal(ref('Dragonspiral Tower').mapInteractionLinks['205:actor:0'].id,'interaction:unova:dragonspiral-tower:cedric-gateau');
 assert.equal(records.find(r=>r.key==='210:actor:13').floor,'4F');
 assert.ok(!records.some(r=>r.area==='Dragonspiral Tower'&&['stardust-5a','stardust-5b','shiny'].includes(r.id)));
 assert.equal(ref('Route 9').mapInteractionLinks['348:actor:8'].id,'interaction:unova:route-9:baseball-fling-gift');
 assert.equal(ref('Moor of Icirrus').collectibles.find(i=>i.id==='ether').note,'Non-winter only and requires Strength; return via Route 8 when both apply.');
 assert.equal(records.find(r=>r.key==='355:actor:17').id,'super-potion-east');
 assert.ok(!records.some(r=>r.area==='Route 10'&&['355:actor:9','355:actor:14','355:actor:15','355:actor:18'].includes(r.key)));
});

test('Victory Road and N castle keep separate floor pickups and distinct final interactions',()=>{
 const {records}=require('../beta-map-content-links.cjs');
 assert.equal(records.find(r=>r.key==='268:actor:2').floor,'2F');
 assert.equal(records.find(r=>r.key==='275:actor:1').floor,'4F');
 assert.equal(ref("N's Castle").mapInteractionLinks['272:actor:3'].id,'interaction:unova:n-s-castle:ultra-ball-grunt');
 assert.equal(ref("N's Castle").mapInteractionLinks['272:actor:2'].id,'interaction:unova:n-s-castle:grunt-return-to-league');
 assert.equal(ref("N's Castle").mapInteractionLinks['278:actor:0'].id,'interaction:unova:n-s-castle:n-zekrom-story');
 assert.equal(ref("N's Castle").mapInteractionLinks['278:actor:1'].id,'interaction:unova:n-s-castle:ghetsis-finale');
 assert.ok(!records.some(r=>r.area==='Victory Road'&&r.id==='tm-taunt-2f-6'));
});

test('post-story islands distinguish known sage reward and missing laboratory terrain',()=>{
 const {records}=require('../beta-map-content-links.cjs');
 assert.equal(ref('Route 18').mapInteractionLinks['387:actor:9'].id,'interaction:unova:route-18:rood');
 assert.ok(!records.some(r=>r.area==='P2 Laboratory'&&r.id==='dubious-disc-area-inside-laboratory'));
 assert.equal(records.find(r=>r.key==='238:actor:1').id,'tm-thunderbolt-area-sw-island-corner');
});

test('remaining Unova post-story references keep duplicate names and uncertain identities scoped',()=>{
 const {records}=require('../beta-map-content-links.cjs');
 assert.equal(records.find(r=>r.key==='232:actor:0').id,'forest-revive-3');
 assert.equal(records.find(r=>r.key==='232:actor:7').id,'forest-revive-7');
 assert.equal(records.find(r=>r.area==='Giant Chasm'&&r.id==='cave-star-piece-2').key,'231:actor:4');
 assert.equal(records.find(r=>r.area==='Giant Chasm'&&r.id==='cave-star-piece-3').key,'231:actor:5');
 assert.equal(ref('Route 14').mapInteractionLinks['374:actor:5'].id,'interaction:unova:route-14:giallo');
 assert.equal(ref('Undella Town').mapInteractionLinks['412:actor:1'].id,'interaction:unova:undella-town:dive-giver');
 assert.equal(ref('Marvelous Bridge').mapInteractionLinks['263:actor:6'].id,'interaction:unova:marvelous-bridge:patrat-shuffle');
 assert.deepEqual(records.filter(r=>r.area==='Village Bridge').map(r=>r.key),['258:actor:0']); // interior native map only; outdoor rail diagnostic still unaddressable
 assert.equal(records.find(r=>r.area==='Abundant Shrine'&&r.id==='tm-ally-switch-1').key,'376:actor:7'); // exact original position, source TM name conflict remains documented
});

test('regional pickup candidates bind only the exact immutable region, marker, script and position',()=>{
 const {regionalRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const regions={IPKE:'Johto',CPUE:'Sinnoh',BPEE:'Hoenn',BPRE:'Kanto'};
 const bundle=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8');
 // Use the same generated catalog as production rather than guessing filenames
 // from punctuation, accents or aliases (e.g. Silph Co. and Pokémon Mansion).
 const lookup=createReferenceIndex(bundle);
 assert.equal(regionalRecords.length,1439);
 const seen=new Set();
 for(const r of regionalRecords){
  const identity=JSON.stringify([r.code,r.section,r.key]);assert.ok(!seen.has(identity));seen.add(identity);
  const {key,type,role,script,x,z,graphics}=r;
  const m={key,type,role,script,x,z,graphics,...(r.originalName?{nativeItemName:r.originalName}:{})};
  const anno=regionalMarkerAnnotation(r.code,r.section,m);
  assert.notEqual(anno,m);assert.equal(m.nativeItemName,r.originalName);
  assert.equal(anno.referenceCandidate,true);assert.equal(anno.nativeItemName,r.name);
  assert.equal(regionalItemCandidate({...anno,section:r.floor||r.area},lookup(r.area,regions[r.code]))?.id,r.id);
  for(const broken of [{key:key+'x'},{type:'warp'},{role:'Other'},{script:script+1},{x:x+1},{z:z+1},{graphics:999},{nativeItemName:'Wrong item'},{nativeTrainerName:'Someone'}]){
   const wrong={...m,...broken};assert.equal(regionalMarkerAnnotation(r.code,r.section,wrong),wrong);
  }
  assert.equal(regionalMarkerAnnotation(r.code==='BPRE'?'IPKE':'BPRE',r.section,m),m);
  assert.equal(regionalMarkerAnnotation(r.code,'missing',m),m);
  assert.equal(regionalItemCandidate({...anno,referenceArea:'Wrong area'},lookup(r.area,regions[r.code])),null);
  if(r.floor)assert.equal(regionalItemCandidate({...anno,section:'99F'},lookup(r.area,regions[r.code])),null);
 }
});
test('regional map aliases resolve only explicitly reviewed same-region area pairs',()=>{
 const rows=['johto-glitter-lighthouse','johto-goldenrod-radio-tower','johto-dragon-s-den','kanto-rocket-game-corner','sinnoh-team-galactic-hq','sinnoh-maniac-tunnel'].map(n=>require('../routes/'+n+'.json'));
 const lookup=createReferenceIndex('const V5Routes='+JSON.stringify(rows)+';');
 for(const [region,name,canonical] of [['Johto','Lighthouse','Glitter Lighthouse'],['Johto','Radio Tower','Goldenrod Radio Tower'],['Johto','Dragon’s Den',"Dragon's Den"],['Kanto','Rocket Hideout','Rocket Game Corner'],['Sinnoh','Galactic HQ','Team Galactic HQ'],['Sinnoh','Ruin Maniac Cave','Maniac Tunnel']]){
  const result=lookup(name,region);assert.equal(result.area,canonical);assert.equal(result.requestedArea,name);assert.equal(result.mapReferenceAlias,true);
  assert.equal(lookup(name,'Hoenn'),null);assert.equal(lookup(canonical,region).mapReferenceAlias,undefined);
 }
});

test('regional gift actors require exact area, section, marker and script; gifts never leak across actors',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const regions={IPKE:'Johto',CPUE:'Sinnoh',BPEE:'Hoenn',BPRE:'Kanto'};
 const bundle=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8');
 const rows=JSON.parse(bundle.trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const lookup=createReferenceIndex(bundle);
 assert.equal(regionalActorRecords.length,2097);
 assert.equal(regionalActorRecords.filter(r=>r.trainerId).length,1505);
 assert.equal(new Set(regionalActorRecords.filter(r=>r.trainerId).map(r=>r.trainerId)).size,1449);

 for(const r of regionalActorRecords){
  const {key,type,role,script,x,z,graphics}=r;
  const native={key,type,role,script,x,z,graphics,...(r.johtoFinaleReference?{movement:r.movement,flag:r.flag}:{}),...(r.nativeTrainerName!==undefined?{nativeTrainerName:r.nativeTrainerName,nativeTrainerClass:r.nativeTrainerClass}:{}),...(r.originalTrainerId!==undefined?{trainerId:r.originalTrainerId}:{})};
  const anno=regionalMarkerAnnotation(r.code,r.section,native);
  const m={...anno,type:'regional',sectionId:r.section,...(r.johtoFinaleReference?{nativeMarkerType:type,johtoFinaleScope:true}:{})};
  const ref=lookup(r.area,regions[r.code]);
  assert.equal(anno.referenceLabel,r.name);
  assert.equal(anno.nativeItemName,undefined);
  assert.deepEqual(regionalInteractionCandidate(m,ref)?.gifts.map(g=>g.id),r.giftIds);
  assert.equal(regionalInteractionCandidate(m,ref)?.trainer?.id,r.trainerId);
  for(const mismatched of [{referenceArea:'Wrong place'},{sectionId:'wrong floor'},{script:script+1},{key:key+'x'},{referenceCandidate:false},{referenceKind:'item'}]){
   assert.equal(regionalInteractionCandidate({...m,...mismatched},ref),null);
  }
  for(const mismatched of [{x:x+1},{graphics:graphics+1},{script:script+1},{role:'Other'}]){
   const wrong={...native,...mismatched};assert.equal(regionalMarkerAnnotation(r.code,r.section,wrong),wrong);
  }
  if(r.giftIds.length){
   if(!r.trainerId&&script==='unresolved'){assert.equal(anno.referenceGift,true);assert.equal(regionalInteractionCandidate({...m,referenceGift:false},ref),null);assert.equal(regionalInteractionCandidate({...m,referenceGift:false,referenceTrainer:true},ref),null);}
   assert.equal(regionalInteractionCandidate(m,{...ref,gifts:ref.gifts.filter(g=>g.id!==r.giftIds[0])}),null);
   assert.equal(regionalInteractionCandidate(m,{...ref,gifts:[...ref.gifts,ref.gifts.find(g=>g.id===r.giftIds[0])]}),null);
  }
  if(r.trainerId){
   assert.equal(regionalInteractionCandidate(m,{...ref,trainers:ref.trainers.filter(t=>t.id!==r.trainerId)}),null);
   assert.equal(regionalInteractionCandidate(m,{...ref,trainers:[...ref.trainers,ref.trainers.find(t=>t.id===r.trainerId)]}),null);
   if(script==='unresolved')assert.equal(regionalInteractionCandidate({...m,referenceTrainer:false},ref),null);
   if(r.nativeTrainerName!==undefined){const wrong={...native,nativeTrainerName:'Wrong trainer'};assert.equal(regionalMarkerAnnotation(r.code,r.section,wrong),wrong);const wrongClass={...native,nativeTrainerClass:'WRONG'};assert.equal(regionalMarkerAnnotation(r.code,r.section,wrongClass),wrongClass)}

  }
 }
 const mom=regionalActorRecords.find(x=>x.name==='Mother');
 const route=rows.find(r=>r.name===mom.area);
 const incomplete=createReferenceIndex('const V5Routes='+JSON.stringify([{...route,items:route.items.filter(i=>i.id!=='mom-pokegear')}])+';');
 assert.equal(incomplete(mom.area,'Johto').mapInteractionLinks[mom.section+':'+mom.key],undefined);
});
test('regional item spelling equivalents are conservative and never convert legacy TMs or potion strengths',()=>{
 const r={collectibles:[{id:'p',name:'Parlyz Heal',kind:'item'},{id:'b',name:'Poké Ball',kind:'item'},{id:'s',name:'Guard Spec',kind:'item'},{id:'h',name:'Hyper Potion',kind:'item'},{id:'tm',name:'TM - Assurance',kind:'item'}]};
 for(const [name,id] of [['Paralyze Heal','p'],['Paralysis Heal','p'],['Poke Ball','b'],['Guard Spec.','s']])assert.equal(regionalItemCandidate({type:'object',nativeItemName:name},r)?.id,id);
 for(const name of ['Super Potion','Max Potion','TM46','TM09','constructor','__proto__'])assert.equal(regionalItemCandidate({type:'object',nativeItemName:name},r),null);
});

test('newly catalogued Sevii maps resolve exact trainer names and distinct room pickups',()=>{
 const {regionalRecords,regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalCandidate}=require('../v5-map-npc-card.js');
 const bundle=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(bundle);
 const cave=lookup('Lost Cave','Kanto'),bush=lookup('Pattern Bush','Kanto');
 assert.equal(cave.collectibles.length,5);assert.equal(cave.trainers.length,3);assert.equal(bush.trainers.length,12);
 assert.equal(regionalCandidate('RUIN_MANIAC LAWSON',cave)?.name,'Ruin Maniac Lawson');
 assert.equal(regionalCandidate('PKMN_BREEDER BETHANY',bush)?.name,'Pokémon Breeder Bethany');
 assert.equal(regionalCandidate('RUIN_MANIAC LAWSON',bush),null);
 const bindings=regionalRecords.filter(r=>r.area==='Lost Cave');
 assert.deepEqual(bindings.map(r=>[r.section,r.id]),[['2_23','lax-incense'],['2_24','sea-incense'],['2_25','revive'],['2_26','rare-candy'],['2_22','nugget']]);
 assert.match(cave.collectibles.find(i=>i.id==='nugget').note,/Second visit/);
 assert.equal(cave.collectibles.some(i=>i.name==='Silk Scarf'),false);
 const selphy=regionalActorRecords.find(r=>r.area==='Lost Cave');
 assert.deepEqual(selphy.giftIds,[]);assert.equal(selphy.trainerId,'npc:kanto:lost-cave:lady-selphy');
});
test('Canyon Entrance rematches remain scoped and generic Meadow Grunts never guess trainer identity',()=>{
 const {regionalCandidate}=require('../v5-map-npc-card.js'),bundle=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(bundle);
 const canyon=lookup('Canyon Entrance','Kanto'),meadow=lookup('Five Isle Meadow','Kanto');
 assert.equal(canyon.trainers.length,5);assert.equal(canyon.trainers.filter(t=>t.rematchStages?.length===1).length,5);
 assert.deepEqual(regionalCandidate('AROMA_LADY MIAH',canyon)?.rematchStages[0].team.map(p=>p.level),[59,59,59,59]);
 assert.equal(meadow.trainers.length,3);assert.equal(regionalCandidate('TEAM ROCKET GRUNT',meadow),null);
 assert.ok(meadow.trainers.every(t=>t.stageUnresolved));assert.equal(meadow.collectibles.length,2);
});

test('new Island references distinguish actual PokeMMO pickup names from original anchors and leave gift actor unresolved',()=>{
 const {regionalRecords}=require('../beta-map-content-links.cjs');
 const bundle=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),get=createReferenceIndex(bundle);
 const canyon=get('Sevault Canyon','Kanto'),tanoby=get('Tanoby Ruins','Kanto'),tower=get('Trainer Tower','Kanto');
 assert.equal(canyon.trainers.length,7);assert.ok(canyon.trainers.every(t=>t.stageUnresolved));
 assert.equal(regionalRecords.find(r=>r.area==='Sevault Canyon'&&r.key==='object16').name,'Elixir');
 assert.equal(regionalRecords.find(r=>r.area==='Sevault Canyon'&&r.key==='object16').originalName,'King’s Rock');
 assert.equal(regionalRecords.some(r=>r.area==='Sevault Canyon'&&r.name==='Lucky Punch'),false);
 assert.equal(tanoby.collectibles.filter(i=>i.name==='Heart Scale').length,2);
 assert.equal(tower.collectibles.length,3);assert.equal(tower.trainers.length,2);
});
test('Hoenn dive sections resolve only to the reviewed route, not the misleading original underwater label',()=>{
 const {regionalRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs'),fs=require('node:fs'),path=require('node:path');
 const lookup=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 for(const [section,key,area,id] of [['0_50','background4','Route 124','heart-east'],['0_51','background7','Route 126','blue-shard'],['0_52','background0','Route 127','pearl-underwater'],['0_53','background1','Route 128','pearl']]){
  const r=regionalRecords.find(r=>r.code==='BPEE'&&r.section===section&&r.key===key);
  const {type,role,script,x,z,graphics}=r;
  const marker=regionalMarkerAnnotation('BPEE',section,{key,type,role,script,x,z,graphics,nativeItemName:r.originalName});
  assert.equal(marker.referenceArea,area);
  assert.equal(regionalItemCandidate(marker,lookup(area,'Hoenn'))?.id,id);
  assert.equal(regionalItemCandidate(marker,lookup('Underwater','Hoenn')),null);
 }
});
test('cave floor reconciliation preserves saved IDs and distinguishes nearby duplicate pickups',()=>{
 const {regionalRecords}=require('../beta-map-content-links.cjs');
 const bundle=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(bundle);
 const moon=regionalRecords.filter(r=>r.code==='BPRE'&&r.section==='1_2');
 assert.equal(moon.length,6);assert.equal(new Set(moon.map(r=>r.id)).size,6);
 assert.equal(moon.find(r=>r.key==='background3').name,'TinyMushroom');
 const k=lookup('Victory Road','Kanto'),h=lookup('Victory Road','Hoenn');
 assert.equal(k.collectibles.find(i=>i.id==='max-revive-2f').floor,'3F');
 assert.equal(k.collectibles.find(i=>i.id==='tm-focus-blast-3f').floor,'2F');
 assert.equal(h.collectibles.find(i=>i.id==='pp-up-b1f-6').floor,'1F');
 assert.equal(h.collectibles.find(i=>i.id==='tm-psychic-b2f-8').floor,'B1F');
 assert.equal(regionalRecords.find(r=>r.code==='BPEE'&&r.section==='24_43'&&r.key==='background0').name,'Revive');
 assert.equal(regionalRecords.some(r=>r.code==='BPEE'&&r.section==='24_83'&&r.key==='object0'),false,'Hail/Snowscape source conflict remains unpinned');
 const cave=lookup('Shoal Cave','Hoenn'),tm=cave.collectibles.find(i=>i.id==='tm-snowscape');
 assert.equal(tm.identityUnknown,true);assert.equal(tm.availabilityDisputed,true);assert.match(tm.note,/Hail versus Snowscape/);
 assert.equal(cave.collectibles.filter(i=>/TM - (Hail|Snowscape)/.test(i.name)).length,1,'Do not duplicate the unresolved pickup');
 assert.match(cave.collectibles.find(i=>i.id==='never-melt-ice-room').location,/TM pickup ledge/);
});

test('Sinnoh exact source candidates preserve meadow sequence, separate ruins stairs, and scoped HQ bosses',()=>{
 const {regionalRecords,regionalActorRecords}=require('../beta-map-content-links.cjs');
 const rows=['sinnoh-floaroma-meadow','sinnoh-solaceon-ruins','sinnoh-team-galactic-hq','sinnoh-iron-island','sinnoh-fuego-ironworks','sinnoh-galactic-warehouse'].map(n=>require('../routes/'+n+'.json'));
 const lookup=createReferenceIndex('const V5Routes='+JSON.stringify(rows)+';');
 const items=(area)=>regionalRecords.filter(r=>r.code==='CPUE'&&r.area===area);
 const meadow=items('Floaroma Meadow');assert.equal(meadow.length,15);assert.equal(meadow.filter(x=>x.name==='Honey').length,6);
 assert.deepEqual(items('Solaceon Ruins').filter(x=>x.kind==='hidden').map(x=>[x.section,x.id]),[['228','fire-stone'],['236','water-stone'],['515','thunder-stone']]);
 const hq=lookup('Galactic HQ','Sinnoh');assert.equal(hq.area,'Team Galactic HQ');assert.equal(lookup('Galactic HQ','Kanto'),null);
 assert.equal(lookup('Galactic Warehouse','Sinnoh').collectibles.filter(i=>i.id==='galactic-key').length,1);assert.equal(hq.collectibles.some(i=>i.id==='galactic-key'),false);
 assert.deepEqual(hq.trainers.map(t=>[t.name,t.team,t.listedReward,t.stageUnresolved]),[['Cyrus',[],null,true],['Saturn',[],null,true]]);
 const hqActors=regionalActorRecords.filter(r=>r.area==='Team Galactic HQ'&&r.serviceKind!=='battle-role');assert.deepEqual(hqActors.map(r=>[r.name,r.giftIds]),[['Cyrus',['master-ball']],['Saturn',[]],['Lake Pokémon release switch',[]],['Looker (HQ scene)',[]],...['Azelf','Mesprit','Uxie'].flatMap(n=>[[n+' (containment machine)',[]],[n+' (containment machine)',[]]])]);
 assert.equal(items('Team Galactic HQ').some(r=>['tm-muddy-water','galactic-key'].includes(r.id)),false);const pp=items('Team Galactic HQ').filter(r=>r.id==='pp-up');assert.equal(pp.length,1);assert.equal(pp[0].floor,'1F');assert.ok(pp[0].originalItemSource.includes('pokeplatinum'));
 const iron=items('Iron Island').filter(r=>r.section==='587');assert.deepEqual(iron.map(r=>[r.id,r.kind]),[['metal-coat-cave','item'],['nugget','hidden']]);
 assert.ok(lookup('Iron Island','Sinnoh').gifts.some(i=>i.id==='metal-coat-house'));
});

test('Sinnoh cave variants share collection objectives and room-specific references never duplicate progress',()=>{
 const {regionalRecords}=require('../beta-map-content-links.cjs');
 const region=regionalRecords.filter(r=>r.code==='CPUE');
 const cave=region.filter(r=>r.area==='Maniac Tunnel');
 assert.deepEqual(cave.map(r=>[r.section,r.id,r.script]),[['286','tm-horn-drill',7116],['512','tm-horn-drill',7116],['513','tm-horn-drill',7116]]);
 const route=require('../routes/sinnoh-maniac-tunnel.json');assert.equal(route.items.filter(i=>i.id==='tm-horn-drill').length,1);
 for(const [area,id] of [['Lake Verity','tm-fire-blast-area'],['Lake Valor','tm-thunder'],['Lake Acuity','tm-blizzard']]){
  const candidates=region.filter(r=>r.area===area&&r.id===id);assert.equal(candidates.length,2);
  assert.equal(candidates[0].script,candidates[1].script);assert.equal(candidates[0].x,candidates[1].x);assert.equal(candidates[0].z,candidates[1].z);
 }
 const chateau=region.filter(r=>r.area==='Old Chateau');
 assert.deepEqual(chateau.filter(r=>r.floor==='1F dining room').map(r=>r.id),['rare-candy','big-pearl','honey']);
 assert.equal(chateau.some(r=>['300','302'].includes(r.section)),false);
 const gate=region.filter(r=>r.area==='Oreburgh Gate'&&r.section==='259');assert.equal(gate.length,5);
 assert.deepEqual(gate.map(r=>[r.key,r.id]),[['o14','flash'],['o16','big-pearl'],['o13','reversal'],['o12','earth-plate'],['o11','focus-punch']]);
});

test('Sinnoh Victory Road item candidates remain floor-specific and trainer-landmark scoped',()=>{
 const {regionalRecords}=require('../beta-map-content-links.cjs');
 const r=regionalRecords.filter(x=>x.code==='CPUE'&&x.area==='Victory Road');
 assert.equal(r.length,28);
 for(const [section,floor,count] of [['244','1F',8],['245','2F',6],['246','B1F',5],['247','1F Back 2',9]]){
  const items=r.filter(x=>x.section===section);assert.equal(items.length,count);assert.ok(items.every(x=>x.floor===floor));
 }
 assert.equal(new Set(r.map(x=>x.id)).size,28);
 const cave=regionalRecords.filter(x=>x.code==='CPUE'&&x.area==='Wayward Cave');assert.equal(cave.length,15);assert.equal(cave.find(x=>x.id==='tm-dragonbreath').key,'o0');
 assert.deepEqual(cave.filter(x=>x.section==='285'&&x.kind==='hidden').map(x=>x.id),['dusk-stone','stardust']);
 assert.deepEqual(cave.filter(x=>x.section==='285'&&x.kind==='item').map(x=>x.id),['grip-claw','max-ether','rare-candy']);
});

test('source-listed Sinnoh trainer cards preserve battle identity across paired sprites and gym room variants',()=>{
 const {regionalActorRecords}=require('../beta-map-content-links.cjs');
 const all=regionalActorRecords.filter(r=>r.source?.includes('189432-every-single-trainer-rebattle-payout-in-sinnoh'));
 assert.equal(all.length,314);
 assert.equal(new Set(all.map(r=>r.trainerId)).size,303);
 const rows=['sinnoh-route-209','sinnoh-lost-tower','sinnoh-hearthome-city','sinnoh-victory-road','sinnoh-iron-island'].map(n=>require('../routes/'+n+'.json'));
 const ref=createReferenceIndex('const V5Routes='+JSON.stringify(rows)+';');
 const cave=ref('Lost Tower','Sinnoh'),route=ref('Route 209','Sinnoh');
 assert.equal(cave.trainers.length,6);
 assert.equal(route.trainers.filter(t=>t.id.includes('rival-barry')).length,1);
 assert.equal(route.trainers.some(t=>t.name==='Youngster Oliver'),false);
 assert.equal(cave.mapInteractionLinks['360:o2'].trainerId,cave.mapInteractionLinks['360:o3'].trainerId);
 assert.equal(route.mapInteractionLinks['356:o6'].trainerId,route.mapInteractionLinks['356:o22'].trainerId);
 const gym=ref('Hearthome City','Sinnoh');assert.equal(gym.mapInteractionLinks['90:o0'].trainerId,gym.mapInteractionLinks['97:o0'].trainerId);
 const league=ref('Victory Road','Sinnoh');assert.equal(league.mapInteractionLinks['246:o1'].trainerId,'npc:sinnoh:victory-road:double-team-pat-jo-area');
 assert.equal(league.mapInteractionLinks['246:o1'].trainerId,league.mapInteractionLinks['246:o2'].trainerId);
 assert.equal(ref('Iron Island','Sinnoh').trainers.some(t=>/Jonas|Jonah/.test(t.name)),false); // conflicting names remain unresolved
 for(const t of [...cave.trainers,...route.trainers.filter(t=>t.stageUnresolved)]){assert.deepEqual(t.team,[]);assert.equal(t.listedReward,null);assert.equal(t.rematchListed,null);assert.match(t.rewardStatus,/not a current payout guarantee/);}
});

test('source identity correction retains progress IDs and never treats 2018 payouts as current',()=>{
 const rows=['sinnoh-route-210','sinnoh-route-212','sinnoh-route-213','sinnoh-route-214','kanto-route-9','hoenn-route-114','hoenn-route-118'].map(n=>require('../routes/'+n+'.json'));
 const lookup=createReferenceIndex('const V5Routes='+JSON.stringify(rows)+';');
 const route=lookup('Route 210','Sinnoh');
 assert.equal(route.trainers.find(t=>t.id==='npc:sinnoh:route-210:joel-north').name,'Ninja Boy Bruce');
 assert.equal(route.trainers.find(t=>t.id==='npc:sinnoh:route-210:joel-fog').name,'Ninja Boy Joel');
 assert.equal(route.mapInteractionLinks['362:o4'].trainerId,'npc:sinnoh:route-210:joel-north');
 assert.equal(route.mapInteractionLinks['363:o2'].trainerId,'npc:sinnoh:route-210:joel-fog');
 assert.equal(route.trainers.filter(t=>t.floor==='Café').length,2);
 assert.equal(lookup('Route 212','Sinnoh').trainers.find(t=>t.id==='npc:sinnoh:route-212:officer-danny').note.includes('Night only'),true);
 for(const [region,area,n] of [['Kanto','Route 9',9],['Hoenn','Route 118',2]]){
  const r=lookup(area,region),historical=r.trainers.filter(t=>t.source?.includes('78268-pokemmo-money-2018'));assert.equal(historical.length,n);
  for(const t of historical){assert.deepEqual(t.team,[]);assert.equal(t.rematchListed,null);assert.equal(t.listedReward,null);assert.match(t.rewardStatus,/not a base or guaranteed current payout/);}
 }
 const updated=lookup('Route 114','Hoenn').trainers.filter(t=>t.priorSource?.includes('78268-pokemmo-money-2018'));assert.equal(updated.length,2);
 for(const [name,id,payout] of [['Pokémaniac Steve','npc:hoenn:route-114:pokemaniac-steve',1064],['Kindler Bernie','npc:hoenn:route-114:kindler-bernie',576]]){
  const t=updated.find(x=>x.name===name);assert.equal(t.id,id);assert.equal(t.listedReward,payout);assert.match(t.priorRewardStatus,/not a base or guaranteed current payout/);assert.match(t.source,/oldid=69701$/);assert.match(t.rewardStatus,/current payout and eligibility may differ/);
 }
});

test('non-collectible NPC services require exact reviewed actor and scoped canonical role',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const bundle=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8');
 const rows=JSON.parse(bundle.trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const lookup=createReferenceIndex(bundle),regions={IPKE:'Johto',CPUE:'Sinnoh',BPEE:'Hoenn',BPRE:'Kanto'};
 const marsh=lookup('Great Marsh','Sinnoh');assert.equal(marsh.collectibles.length,14);
 assert.equal(marsh.gifts.length,0);
 const annotated=regionalActorRecords.filter(r=>r.npcId&&!r.serviceKind);assert.equal(annotated.length,95);
 for(const r of annotated){
  const {key,type,role,script,x,z,graphics}=r;const original={key,type,role,script,x,z,graphics,...(r.nativeTrainerName!==undefined?{nativeTrainerName:r.nativeTrainerName,nativeTrainerClass:r.nativeTrainerClass}:{})};
  const m={...regionalMarkerAnnotation(r.code,r.section,original),type:'regional',sectionId:r.section};
  const ref=lookup(r.area,regions[r.code]);assert.equal(m.referenceNpc,true);assert.equal(m.referenceGift,undefined);
  const match=regionalInteractionCandidate(m,ref);assert.equal(match.npc.id,r.npcId);assert.deepEqual(match.gifts,[]);assert.equal(match.trainer,undefined);
  for(const wrong of [{referenceArea:'Wrong area'},{referenceNpc:false},{key:key+'x'},{script:script+1},{sectionId:'wrong'}])assert.equal(regionalInteractionCandidate({...m,...wrong},ref),null);
  assert.equal(regionalMarkerAnnotation(r.code,r.section,{...original,x:x+1}).referenceNpc,undefined);
  assert.equal(regionalInteractionCandidate(m,{...ref,npcs:[]}),null);
  assert.equal(regionalInteractionCandidate(m,{...ref,npcs:[...ref.npcs,...ref.npcs]}),null);
  const changed=ref.npcs.map(n=>({...n,itemIds:['unrelated']}));
  assert.equal(regionalInteractionCandidate(m,{...ref,npcs:changed}),null);
  const route=rows.find(row=>row.name===r.area&&row.region===regions[r.code]);
  const dup={...route,npcs:[...route.npcs,...route.npcs]};
  assert.equal(createReferenceIndex('const V5Routes='+JSON.stringify([dup])+';')(r.area,regions[r.code]).mapInteractionLinks[r.section+':'+r.key],undefined);
 }
});

test('area-indexed actor links are identical to exact full-registry filtering, including unknown areas',()=>{
 const {regionalActorRecords,regionalInteractionLinks,regionalServiceReferences,sourceListedMartStock}=require('../beta-map-content-links.cjs');
 const bundle=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8');
 const routes=JSON.parse(bundle.trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const codes={Johto:'IPKE',Sinnoh:'CPUE',Hoenn:'BPEE',Kanto:'BPRE'};
 const {regionalTradeReferences}=require('../beta-npc-references.cjs');
 const reference=(route,trades=[])=>{
  const result=Object.create(null),code=codes[route?.region];
  const services=regionalServiceReferences(route),areaNpcs=[...(route?.npcs||[]),...require('../v5-route-npc-leads.js').sourceListedGiftNpcReferences(route),...services];
  for(const r of regionalActorRecords){
   if(r.serviceKind&&!services.some(n=>n.id===r.npcId))continue;
   if(r.code!==code||r.area!==route.name||(r.trainerId&&(route.trainers||[]).filter(t=>t.id===r.trainerId).length!==1)||!r.giftIds.every(id=>{const rows=(route.items||[]).filter(i=>i.id===id);if(rows.length!==1||rows[0].identityUnknown||rows[0].stageUnresolved||rows[0].reportedUnavailable===true)return false;const item=rows[0];return item.kind==='gift'||r.storyReward===true&&route.id==='kanto:lavender-town'&&id==='poke-flute'&&item.kind==='reward'&&item.name==='Poké Flute'&&item.location==='Mr. Fuji after completing Pokémon Tower';}))continue;
   if(r.johtoFinaleReference){
    const t=(route.trainers||[]).find(t=>t.id===r.trainerId);
    if(route.id!==(r.area==='Indigo Plateau'?'johto:indigo-plateau':'johto:victory-road')||route.source?.url!==r.source||t?.name!==r.name||t.rematchListed!==(r.area==='Indigo Plateau')||t.identityUnknown||t.stageUnresolved||t.reportedUnavailable)continue;
   }
   if(r.trainerSignature){const q=r.trainerSignature,ts=(route.trainers||[]).filter(t=>t.id.includes('grunt')&&(t.floor??null)===(q.floor??null)&&t.listedReward===q.reward&&JSON.stringify(t.team?.map(p=>p.level))===JSON.stringify(q.levels));if(ts.length!==1||ts[0].id!==r.trainerId||ts[0].name!==q.name)continue;}
   if(r.reviewedTrainerIdentity){const q=r.reviewedTrainerIdentity,ts=(route.trainers||[]).filter(t=>t.name===q.name&&(t.floor??null)===q.floor);if(ts.length!==1||ts[0].id!==r.trainerId||ts[0].identityUnknown||ts[0].stageUnresolved)continue;}
   if(r.npcId&&(r.trainerId||r.giftIds.length||r.shopName||areaNpcs.filter(n=>n.id===r.npcId&&n.name===r.name&&typeof n.role==='string'&&n.role.trim()&&typeof n.location==='string'&&n.location.trim()&&typeof n.source==='string'&&n.source===r.source&&Array.isArray(n.itemIds)&&n.itemIds.length===0).length!==1||areaNpcs.filter(n=>n.id===r.npcId).length!==1))continue;
   const matches=trades.filter(t=>t.id===r.tradeId),trade=r.tradeId&&matches.length===1&&matches[0].source===(r.tradeSource||r.source)&&typeof matches[0].name==='string'&&matches[0].name.trim()&&typeof matches[0].input==='string'&&matches[0].input.trim()?matches[0]:null;
   const shops=r.shopName?(route.shopReferences||[]).filter(t=>t.name===r.shopName&&(t.floor||null)===(r.shopFloor||null)):[];
   const shop=shops.length>0&&r.source===(route.source?.revision||route.source?.url)&&shops.every(t=>Array.isArray(t.items)&&t.items.length&&(!Object.hasOwn(t,'badges')||Number.isInteger(t.badges)))&&new Set(shops.map(t=>t.badges??null)).size===shops.length;
   if(!r.trainerId&&!r.giftIds.length&&!r.npcId&&!trade&&!shop)continue;
   const directStock=r.directMartStock===true?sourceListedMartStock(route.region,route.name,'mart'):null;
   const sameId=areaNpcs.filter(n=>r.giftNpcAliasId&&n.id===r.giftNpcAliasId),n=sameId[0];
   const alias=sameId.length===1&&!r.npcId&&!r.trainerId&&!r.shopName&&!r.tradeId&&r.giftIds.length&&n.name===(r.giftNpcAliasName??r.name)&&n.source===r.giftNpcAliasSource&&Array.isArray(n.itemIds)&&JSON.stringify([...n.itemIds].sort())===JSON.stringify([...r.giftIds].sort())?n:null;
   result[r.section+':'+r.key]={kind:r.kind,script:r.script,name:r.name,giftIds:r.giftIds,...(r.trainerId?{trainerId:r.trainerId,...(r.trainerSignature?{trainerSignature:r.trainerSignature}:{}),...(r.reviewedTrainerIdentity?{reviewedTrainerIdentity:r.reviewedTrainerIdentity}:{})}:{}),...(r.trainerSequenceId?{trainerSequenceId:r.trainerSequenceId}:{}),...(r.trainerPhaseId?{trainerPhaseId:r.trainerPhaseId}:{}),...(r.johtoFinaleReference?{johtoFinaleReference:true}:{}),...(r.npcId?{npcId:r.npcId}:{}),...(alias?{giftNpcAliasId:alias.id,giftNpcAliasSource:alias.source,...(r.giftNpcAliasName?{giftNpcAliasName:r.giftNpcAliasName}:{})}:{}),...(trade?{tradeId:trade.id,tradeSource:trade.source,tradeInput:trade.input,tradeName:trade.name}:{}),...(shop?{shopName:r.shopName,shopFloor:r.shopFloor||null}:{}),...(directStock?{sourceListedStock:directStock}:{}),source:r.source||'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/',evidence:r.evidence};
  }
  return result;
 };
 for(const r of routes){const trades=regionalTradeReferences(r);assert.deepEqual(regionalInteractionLinks(r,trades),reference(r,trades))}
 for(const r of [null,{}, {region:'Johto',name:'unknown'}, {region:'Kanto',name:'Route 30'}])assert.deepEqual(regionalInteractionLinks(r),reference(r));
});

test('story NPC identity evidence keeps gifts scoped and both home variants on one objective',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const routes=['kanto-pallet-town','hoenn-littleroot-town','hoenn-route-104'].map(n=>require('../routes/'+n+'.json'));
 const lookup=createReferenceIndex('const V5Routes='+JSON.stringify(routes)+';');
 const oak=regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='4_3'&&r.key==='object3');
 assert.deepEqual(oak.giftIds,['oak-balls','oak-dex']);
 const moms=regionalActorRecords.filter(r=>r.code==='BPEE'&&r.area==='Littleroot Town'&&r.name==='Mother');
 assert.deepEqual(moms.map(r=>r.section).sort(),['1_0','1_2']);assert.ok(moms.every(r=>r.giftIds.join(',')==='mom-amulet,mom-shoes'));
 const briney=regionalActorRecords.find(r=>r.code==='BPEE'&&r.npcId==='interaction:hoenn:route-104:briney-dewford-boat');
 const {key,type,script,role,x,z,graphics}=briney,marker={key,type,script,role,x,z,graphics};
 const actual={...regionalMarkerAnnotation(briney.code,briney.section,marker),type:'regional',sectionId:briney.section};
 const ref=lookup('Route 104','Hoenn');assert.equal(regionalInteractionCandidate(actual,ref).npc.id,briney.npcId);
 const peeko=regionalMarkerAnnotation(briney.code,briney.section,{...marker,key:'object1',x:6,z:3,graphics:211});
 assert.equal(peeko.referenceNpc,undefined);assert.equal(regionalInteractionCandidate({...peeko,type:'regional',sectionId:briney.section},ref),null);
 assert.ok(oak.originalRoleSource.includes('PalletTown_ProfessorOaksLab'));
});

test('original hidden script identity preserves Ilex mushrooms and Mt. Coronet exterior variants',()=>{
 const {regionalRecords}=require('../beta-map-content-links.cjs');
 const forest=regionalRecords.filter(r=>r.code==='IPKE'&&r.area==='Ilex Forest'&&r.kind==='hidden');
 assert.equal(forest.length,9);
 assert.equal(new Set(forest.map(r=>r.id)).size,9);
 assert.deepEqual(forest.filter(r=>r.name==='TinyMushroom').map(r=>[r.key,r.id]).sort(),[['b10','mushroom3'],['b6','mushroom2'],['b9','mushroom1']]);
 const exterior=regionalRecords.filter(r=>r.code==='CPUE'&&r.area==='Mt. Coronet'&&r.floor==='Snowy exterior'&&r.name==='Star Piece');
 assert.equal(exterior.length,4);
 for(const id of ['snowy-exterior-star-piece-1','snowy-exterior-star-piece-2']){
  const m=exterior.filter(x=>x.id===id);assert.equal(m.length,2);assert.equal(m[0].script,m[1].script);assert.notEqual(m[0].section,m[1].section);
 }
 const route=require('../routes/sinnoh-mt-coronet.json');
 for(const id of ['snowy-exterior-star-piece-1','snowy-exterior-star-piece-2'])assert.equal(route.items.filter(x=>x.id===id).length,1);
});

test('Ruins of Alph chamber item identities and Whirl Islands floor conflicts stay scoped',()=>{
 const {regionalRecords}=require('../beta-map-content-links.cjs');
 const chambers=regionalRecords.filter(r=>r.code==='IPKE'&&r.area==='Ruins of Alph'&&r.kind==='item'&&['Upper-right','Lower-right','Upper-left','Lower-left'].includes(r.floor));
 assert.equal(chambers.length,16);assert.equal(new Set(chambers.map(r=>r.id)).size,16);
 for(const floor of ['Upper-right','Lower-right','Upper-left','Lower-left']){
  const q=chambers.filter(r=>r.floor===floor);assert.equal(q.length,4);assert.equal(new Set(q.map(r=>r.section)).size,1);assert.ok(q.every(r=>r.originalItemSource.includes('pokeheartgold')));
 }
 const lower=regionalRecords.filter(r=>r.code==='IPKE'&&r.area==='Whirl Islands'&&['max-elixir-lower','full-restore-lower'].includes(r.id));
 assert.equal(lower.length,2);assert.ok(lower.every(r=>r.floor==='B2F'));assert.equal(lower[0].section,lower[1].section);
});

test('Goldenrod Tunnel items bind to the exact tunnel reference, not the containing city',()=>{
 const {regionalRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const rows=[require('../routes/johto-goldenrod-city.json'),require('../routes/johto-goldenrod-tunnel.json')];
 const lookup=createReferenceIndex('const V5Routes='+JSON.stringify(rows)+';');
 const tunnel=lookup('Goldenrod Tunnel','Johto'),city=lookup('Goldenrod City','Johto');
 const scoped=regionalRecords.filter(r=>r.code==='IPKE'&&r.area==='Goldenrod Tunnel');
 assert.equal(scoped.length,7);
 for(const r of scoped){
  const {key,type,script,role,x,z,graphics}=r;
  const anno=regionalMarkerAnnotation(r.code,r.section,{key,type,script,role,x,z,graphics});
  assert.equal(anno.referenceArea,tunnel.area);
  assert.equal(regionalItemCandidate({...anno,section:r.section==='201'?'Goldenrod City · section 201':'Goldenrod City · Tunnel warehouse'},tunnel).id,r.id);
  assert.equal(regionalItemCandidate(anno,city),null);
 }
});

test('gym and tunnel trainer cards link exact marker with sourced or unknown species',()=>{
 const {regionalActorRecords,regionalRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const rows=['hoenn-mossdeep-city','hoenn-petalburg-city','sinnoh-canalave-city','johto-goldenrod-tunnel','johto-goldenrod-city'].map(n=>require('../routes/'+n+'.json'));
 const lookup=createReferenceIndex('const V5Routes='+JSON.stringify(rows)+';');
 for(const [area,region,name,section,key,reward] of [
 ['Mossdeep City','Hoenn','Psychic Preston','14_0','object1',960],
 ['Petalburg City','Hoenn','Cooltrainer Randall','8_1','object2',1392],
 ['Canalave City','Sinnoh','Worker Jackson','35','o2',1360],
 ['Goldenrod Tunnel','Johto','Burglar Orson','201','o4',1960]]){
  const r=regionalActorRecords.find(r=>r.area===area&&r.section===section&&r.key===key);
  assert.equal(r.name,name);
  const {type,script,role,x,z,graphics,nativeTrainerName,nativeTrainerClass}=r;
  const anchor={key,type,script,role,x,z,graphics,nativeTrainerName,nativeTrainerClass};
  const annotated={...regionalMarkerAnnotation(r.code,section,anchor),type:'regional',sectionId:section};
  const ref=lookup(area,region),linked=regionalInteractionCandidate(annotated,ref);
  assert.equal(linked.trainer.id,r.trainerId);
  assert.equal(linked.trainer.listedReward,reward);
  if(area==='Goldenrod Tunnel'){assert.deepEqual(linked.trainer.team.map(p=>p.species),['Ponyta','Growlithe','Weezing']);assert.match(linked.trainer.teamStatus,/not independently verified/);}else assert.ok(linked.trainer.team.every(p=>p.species===null));
  assert.equal(regionalInteractionCandidate({...annotated,sectionId:'another-section'},ref),null);
  if(area==='Goldenrod Tunnel')assert.equal(regionalInteractionCandidate(annotated,lookup('Goldenrod City','Johto')),null);
 }
 const shadow=regionalRecords.find(r=>r.area==='Route 210'&&r.id==='shadow');assert.equal(shadow.name,'TM - Shadow Ball');
 const defog=regionalRecords.find(r=>r.area==='Solaceon Ruins'&&r.id==='hm-defog');assert.equal(defog.name,'HM - Defog');
});

test('dojo reward balls and Koichi share one exclusive objective group; source-linked city gifts remain actor-specific',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const rows=['kanto-saffron-city','kanto-pewter-city','hoenn-rustboro-city','hoenn-route-104'].map(n=>require('../routes/'+n+'.json'));
 const lookup=createReferenceIndex('const V5Routes='+JSON.stringify(rows)+';');
 const regional=(code,section,key,area,region)=>{
  const r=regionalActorRecords.find(x=>x.code===code&&x.section===section&&x.key===key);
  const {type,script,role,x,z,graphics,nativeTrainerName,nativeTrainerClass}=r;
  const marker={key,type,script,role,x,z,graphics,...(nativeTrainerName?{nativeTrainerName,nativeTrainerClass}:{})};
  return regionalInteractionCandidate({...regionalMarkerAnnotation(code,section,marker),type:'regional',sectionId:section},lookup(area,region));
 };
 const koichi=regional('BPRE','14_2','object4','Saffron City','Kanto'),lee=regional('BPRE','14_2','object5','Saffron City','Kanto'),chan=regional('BPRE','14_2','object6','Saffron City','Kanto');
 assert.equal(koichi.trainer.id,'npc:kanto:saffron-city:dojo-koichi');
 assert.deepEqual(koichi.gifts.map(g=>g.id),['dojo-hitmonlee','dojo-hitmonchan']);
 assert.deepEqual(lee.gifts.map(g=>g.id),['dojo-hitmonlee']);assert.deepEqual(chan.gifts.map(g=>g.id),['dojo-hitmonchan']);
 assert.ok([...koichi.gifts,...lee.gifts,...chan.gifts].every(g=>g.choiceGroup==='saffron-dojo-gift'));
 const amber=regional('BPRE','6_0','object2','Pewter City','Kanto');
 assert.deepEqual(amber.gifts.map(g=>g.id),['museum-amber']);
 assert.equal(regionalActorRecords.some(r=>r.code==='BPRE'&&r.section==='6_0'&&r.key==='object5'),false); // disputed TM/tutor not assigned
 for(const key of ['object0','object2'])assert.deepEqual(regional('BPEE','11_2',key,'Rustboro City','Hoenn').gifts.map(g=>g.id),['stone-letter','stone-pokenav','devon-exp']);
});

test('DS story role anchors select only the matching actor and exact source gift, including moved actors',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const rows=['johto-lake-of-rage','johto-mahogany-town','johto-ice-path','johto-glitter-lighthouse','johto-goldenrod-tunnel','johto-route-29','johto-route-31','johto-goldenrod-radio-tower','sinnoh-jubilife-city','sinnoh-oreburgh-gate','sinnoh-sandgem-town','sinnoh-iron-island','sinnoh-canalave-city','sinnoh-stark-mountain','sinnoh-wayward-cave'].map(n=>require('../routes/'+n+'.json'));
 const lookup=createReferenceIndex('const V5Routes='+JSON.stringify(rows)+';');
 const get=(code,sec,key,region,area)=>{
  const r=regionalActorRecords.find(x=>x.code===code&&x.section===sec&&x.key===key);
  const {type,script,role,x,z,graphics}=r;
  const original={key,type,script,role,x,z,graphics};
  const m={...regionalMarkerAnnotation(code,sec,original),type:'regional',sectionId:sec};
  assert.equal(regionalInteractionCandidate({...m,sectionId:'wrong'},lookup(area,region)),null);
  return regionalInteractionCandidate(m,lookup(area,region));
 };
 assert.match(get('IPKE','88','o8','Johto','Lake of Rage').npc.role,/Mahogany/);
 assert.match(get('IPKE','116','o7','Johto','Mahogany Town').npc.role,/hidden stairs/);
 assert.match(get('IPKE','120','o2','Johto','Ice Path').npc.role,/push her south/);
 assert.deepEqual(get('IPKE','33','o10','Johto','Route 29').gifts.map(x=>x.id),['tuscany-spoon']);
 assert.deepEqual(get('IPKE','97','o1','Johto','Route 31').gifts.map(x=>x.id),['gate-recorder']);
 assert.equal(get('IPKE','189','o2','Johto','Goldenrod Radio Tower').trainer.id,'npc:johto:goldenrod-radio-tower:executive-petrel-area');
 assert.equal(regionalActorRecords.some(x=>x.code==='IPKE'&&x.section==='189'&&x.key==='o0'&&x.trainerId?.includes('petrel')),false);
 assert.deepEqual(get('CPUE','3','o31','Sinnoh','Jubilife City').gifts.map(x=>x.id),['looker-recorder']);
 assert.deepEqual(get('CPUE','3','o30','Sinnoh','Jubilife City').gifts.map(x=>x.id),['tv-fashion']);
 assert.equal(get('CPUE','24','o3','Sinnoh','Jubilife City').gifts[0].id,'condo-claw');
 assert.deepEqual(get('CPUE','422','o4','Sinnoh','Sandgem Town').gifts.map(x=>x.id),['oak-national']);
 assert.equal(get('CPUE','258','o10','Sinnoh','Oreburgh Gate').gifts[0].floor,'1F');
 assert.deepEqual(get('CPUE','293','o4','Sinnoh','Iron Island').gifts.map(x=>x.id),['riley-riolu-egg']);
 assert.equal(get('CPUE','40','o2','Sinnoh','Canalave City').npc.name,'Professor Rowan');
 assert.equal(get('CPUE','40','o4','Sinnoh','Canalave City').npc.name,'Barry');
 assert.equal(get('CPUE','284','o4','Sinnoh','Wayward Cave').npc.name,'Mira');
 assert.match(get('CPUE','264','o14','Sinnoh','Stark Mountain').npc.role,/does not award Heatran/);
});

test('GBA quest gift sources bind exact recipient actors, preserve alternatives, and do not merge story states',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const rows=['kanto-viridian-city','kanto-mt-moon','kanto-silph-co','kanto-route-24','kanto-celadon-city','hoenn-route-110','hoenn-slateport-city','hoenn-mauville-city'].map(n=>require('../routes/'+n+'.json'));
 const lookup=createReferenceIndex('const V5Routes='+JSON.stringify(rows)+';');
 const get=(code,section,key,region,area)=>{
  const r=regionalActorRecords.find(x=>x.code===code&&x.section===section&&x.key===key);
  const {type,script,role,x,z,graphics,nativeTrainerName,nativeTrainerClass}=r;
  const marker={key,type,script,role,x,z,graphics,...(nativeTrainerName?{nativeTrainerName,nativeTrainerClass}:{})};
  return regionalInteractionCandidate({...regionalMarkerAnnotation(code,section,marker),type:'regional',sectionId:section},lookup(area,region));
 };
 assert.deepEqual(get('BPRE','5_3','object0','Kanto','Viridian City').gifts.map(x=>x.id),['oak-parcel']);
 const dome=get('BPRE','1_3','object0','Kanto','Mt. Moon'),helix=get('BPRE','1_3','object1','Kanto','Mt. Moon');
 assert.deepEqual(dome.gifts.map(x=>x.id),['dome']);assert.deepEqual(helix.gifts.map(x=>x.id),['helix']);assert.equal(dome.gifts[0].choiceGroup,helix.gifts[0].choiceGroup);
 assert.deepEqual(get('BPRE','1_53','object1','Kanto','Silph Co.').gifts.map(x=>x.id),['7f-lapras']);
 assert.deepEqual(get('BPRE','1_57','object0','Kanto','Silph Co.').gifts.map(x=>x.id),['11f-master-ball']);
 const grunt=get('BPRE','3_43','object0','Kanto','Route 24');assert.equal(grunt.trainer.id,'npc:kanto:route-24:team-rocket-grunt');assert.deepEqual(grunt.gifts.map(x=>x.id),['nugget']);
 assert.deepEqual(get('BPRE','10_5','object1','Kanto','Celadon City').gifts.map(x=>x.id),['light-screen','reflect','safeguard']);
 for(const k of ['object27','object28'])assert.deepEqual(get('BPEE','0_25',k,'Hoenn','Route 110').gifts.map(x=>x.id),['itemfinder']);
 const scanner=get('BPEE','9_9','object3','Hoenn','Slateport City');assert.deepEqual(scanner.gifts.map(x=>x.id),['scale','tooth']);assert.ok(scanner.gifts.every(x=>x.choiceGroup==='scanner-exchange'));
 const rydel=get('BPEE','10_1','object0','Hoenn','Mauville City');assert.deepEqual(rydel.gifts.map(x=>x.id),['acro','mach']);assert.ok(rydel.gifts.every(x=>!x.choiceGroup));
});

test('Johto and Sinnoh scripted rewards bind only to each original actor and preserve the exact gift list',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const source=require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8');
 const lookup=createReferenceIndex(source);
 const expected=[["IPKE","36","o0","Route 32",["roar"]],["IPKE","36","o1","Route 32",["seed"]],["IPKE","36","o14","Route 32",["barb"]],["IPKE","169","o4","Route 32",["rod"]],["IPKE","169","o6","Route 32",["lure"]],["IPKE","117","o4","Ilex Forest",["cut"]],["IPKE","40","o0","Route 36",["rock-smash"]],["IPKE","40","o6","Route 36",["hard"]],["IPKE","171","o1","Route 34",["taunt"]],["IPKE","38","o7","Route 34",["power"]],["IPKE","41","o3","Route 37",["magnet"]],["IPKE","195","o4","Goldenrod City",["return"]],["IPKE","214","o1","Route 39",["natural"]],["IPKE","215","o0","Route 39",["seal"]],["IPKE","86","o10","Ecruteak City",["bell"]],["IPKE","94","o4","Route 40",["sharp","ribbon"]],["IPKE","233","o0","Cianwood City",["secret"]],["IPKE","245","o2","Route 43",["sludge"]],["IPKE","156","o3","Sprout Tower",["flash"]],["IPKE","67","o0","Cherrygrove City",["shoes","map-card"]],["IPKE","157","o4","Violet City",["mart-egg"]],["IPKE","112","o2","Goldenrod City",["radio"]],["IPKE","184","o0","Goldenrod City",["squirt"]],["IPKE","86","o2","Ecruteak City",["surf"]],["IPKE","75","o0","Cianwood City",["fly"]],["IPKE","44","o10","Route 42",["strength"]],["IPKE","288","o0","Dragon's Den",["dratini"]],["IPKE","202","o3","Goldenrod Tunnel",["card-key-8"]],["IPKE","101","o0","Route 35",["hp-up"]],["IPKE","290","o1","Blackthorn City",["effort-ribbon"]],["CPUE","45","o16","Oreburgh City",["worker-super"]],["CPUE","62","o0","Oreburgh City",["se-great"]],["CPUE","51","o2","Oreburgh City",["nw-dusk"]],["CPUE","55","o2","Oreburgh City",["geodude-heal"]],["CPUE","346","o10","Route 204",["captivate"]],["CPUE","432","o1","Floaroma Town",["pluck"]],["CPUE","414","o0","Twinleaf Town",["journal","running-shoes"]],["CPUE","202","o10","Eterna Forest",["tree"]],["CPUE","80","o2","Route 206",["exp"]],["CPUE","351","o2","Route 206",["flag"]],["CPUE","65","o12","Eterna City",["togepi","cut"]],["CPUE","77","o0","Eterna City",["recycle"]],["CPUE","366","o17","Route 211",["psych-up"]],["CPUE","354","o22","Route 208",["keystone"]],["CPUE","104","o0","Hearthome City",["shell"]]];
 for(const [code,section,key,area,ids] of expected){
  const r=regionalActorRecords.find(x=>x.code===code&&x.section===section&&x.key===key);
  const {type,script,role,x,z,graphics,nativeTrainerName,nativeTrainerClass}=r;
  const anchor={key,type,script,role,x,z,graphics,...(nativeTrainerName?{nativeTrainerName,nativeTrainerClass}:{})};
  const ref=lookup(area,code==='IPKE'?'Johto':'Sinnoh');
  const marker={...regionalMarkerAnnotation(code,section,anchor),type:'regional',sectionId:section};
  const result=regionalInteractionCandidate(marker,ref);
  assert.deepEqual(result.gifts.map(g=>g.id),ids,area+' '+key);
  assert.equal(regionalInteractionCandidate({...marker,sectionId:'wrong'},ref),null);
  assert.deepEqual(regionalMarkerAnnotation(code,section,{...anchor,x:x+1}),{...anchor,x:x+1});
 }
});


test('source-backed story and item actors, including the memorial background, retain exact gift identities',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const source=require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8');
 const lookup=createReferenceIndex(source),regions={CPUE:'Sinnoh',BPRE:'Kanto',BPEE:'Hoenn'};
 const rows=[["CPUE","446","o2","Celestic Town",["choice-specs","blackglasses","wise-glasses"],null],["CPUE","443","o3","Celestic Town",["great-ball"],null],["CPUE","188","o6","Fight Area",["super-rod"],null],["CPUE","191","o1","Fight Area",["scope-lens"],null],["CPUE","205","o4","Fuego Ironworks",["star-piece-gift"],null],["CPUE","208","o5","Mt. Coronet",["2f-black-flute-6"],null],["CPUE","120","o23","Pastoria City",["turtwig-mask","chimchar-mask","piplup-mask"],null],["CPUE","382","o23","Route 215",["payback"],null],["CPUE","395","o25","Route 222",["tm-fling"],null],["CPUE","407","o2","Route 229",["nugget"],null],["CPUE","150","o9","Sunyshore City",["hm-waterfall"],null],["CPUE","132","o22","Veilstone City",["embargo"],null],["CPUE","145","o0","Veilstone City",["coin-case"],null],["CPUE","128","o1","Pastoria City",["macho-brace"],null],["CPUE","387","o0","Route 217",["spell-tag"],null],["CPUE","386","o0","Route 217",["icicle-plate"],null],["CPUE","498","o0","Route 225",["fresh-water"],null],["CPUE","449","o0","Celestic Town",["hm-surf"],null],["CPUE","336","o0","Valor Lakefront",["secret-potion"],null],["CPUE","336","o8","Valor Lakefront",["white-flute"],null],["CPUE","353","o18","Route 207",["dowsing","seeker"],null],["CPUE","362","o20","Route 210",["charm"],null],["CPUE","362","o21","Route 210",["roost"],null],["CPUE","71","o0","Eterna City",["bike"],null],["CPUE","430","o1","Floaroma Town",["sprayduck"],null],["CPUE","375","o0","Route 213",["footprint-ribbon"],null],["CPUE","378","o0","Route 213",["trick-room"],null],["CPUE","203","o0","Eterna Forest",["egg"],null],["BPRE","3_14","object0","Three Island",["full-restore"],null],["BPRE","25_2","object2","Route 16",["amulet-coin"],null],["BPRE","33_0","object0","Two Island",["moon-stone"],null],["BPRE","41_0","object0","Water Path",["nest-ball"],null],["BPEE","0_24","object14","Route 109",["soft-sand"],null],["BPEE","0_35","object30","Route 120",["scope"],null],["BPEE","0_38","object21","Route 123",["giga-drain"],null],["BPEE","3_4","object8","Dewford Town",["sludge-bomb"],null],["BPEE","13_13","object0","Lilycove City",["rest"],null],["BPEE","15_5","object0","Sootopolis City",["brick-break"],null],["BPEE","18_0","object2","Route 111",["macho-brace"],null],["BPEE","24_4","object5","Rusturf Tunnel",["goods"],"npc:hoenn:rusturf-tunnel:team-aqua-grunt"],["BPEE","24_15","object0","Mt. Pyre",["1f-cleanse-tag-1"],null],["BPEE","24_49","object1","Shoal Cave",["focus-band"],null],["BPEE","30_0","object0","Route 113",["soot-sack"],null],["BPRE","14_1","object3","Saffron City",["mimic"],null],["BPRE","35_3","object0","Four Island",["tm-body-slam-5"],null],["BPRE","1_40","object12","Victory Road",["tm-double-edge-3f"],null],["BPRE","1_97","object0","Mt. Ember",["tm-explosion-1"],null],["BPRE","3_57","background0","Memorial Pillar",["tm-baton-pass"],null],["BPEE","0_2","object9","Mauville City",["rollout"],null],["BPEE","6_4","object3","Verdanturf Town",["fury-cutter"],null],["BPEE","0_34","object15","Route 119",["fly"],"npc:hoenn:route-119:rival-brendan-may"],["BPEE","0_34","object24","Route 119",["fly"],"npc:hoenn:route-119:rival-brendan-may"],["BPEE","13_4","object0","Lilycove City",["case"],null],["BPEE","13_21","object3","Lilycove City",["substitute"],null],["BPEE","15_2","object3","Sootopolis City",["double-edge"],null],["BPEE","15_10","object0","Sootopolis City",["wailmer-doll"],null],["BPEE","7_0","object4","Pacifidlog Town",["explosion"],null],["BPEE","0_26","object32","Route 111",["tm-secret-power"],null],["BPEE","5_0","object4","Fallarbor Town",["tm-metronome"],null],["BPEE","4_3","object2","Lavaridge Town",["tm-mimic"],null],["BPEE","0_12","object8","Lavaridge Town",["wobbuffet-egg"],null],["BPEE","32_1","object4","Weather Institute",["castform"],null],["BPEE","1_0","object4","Littleroot Town",["home-ticket"],null],["BPEE","1_2","object4","Littleroot Town",["home-ticket"],null]];
 for(const [code,section,key,area,ids,trainerId] of rows){
  const r=regionalActorRecords.find(x=>x.code===code&&x.section===section&&x.key===key);
  const {type,script,role,x,z,graphics,nativeTrainerName,nativeTrainerClass}=r;
  const anchor={key,type,script,role,x,z,graphics,...(nativeTrainerName?{nativeTrainerName,nativeTrainerClass}:{})};
  const ref=lookup(area,regions[code]);
  const marker={...regionalMarkerAnnotation(code,section,anchor),type:'regional',sectionId:section};
  const result=regionalInteractionCandidate(marker,ref);
  assert.deepEqual(result.gifts.map(g=>g.id),ids,area+' '+key);
  assert.equal(result.trainer?.id,trainerId||undefined);
  assert.equal(regionalInteractionCandidate({...marker,sectionId:'wrong'},ref),null);
  assert.deepEqual(regionalMarkerAnnotation(code,section,{...anchor,x:x+1}),{...anchor,x:x+1});
 }
 const memorial=regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='3_57'&&r.key==='background0');
 assert.equal(memorial.type,'background');
 assert.equal(regionalActorRecords.some(r=>r.code==='BPRE'&&r.section==='3_57'&&r.key==='object0'),false);
 const egg=lookup('Lavaridge Town','Hoenn').gifts.find(g=>g.id==='wobbuffet-egg');
 assert.equal(egg.name,'Wobbuffet Egg');assert.match(egg.source,/123296-changelog-29072020/);assert.match(egg.note,/changed the original Wynaut/);
 const tutor=lookup('Victory Road','Kanto').gifts.find(g=>g.id==='tm-double-edge-3f');assert.equal(tutor.floor,'2F');
});


test('exact regional trade and shop markers expose only their selected inventory or exchange',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation,regionalInteractionLinks}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const {regionalTradeReferences}=require('../beta-npc-references.cjs');
 const source=require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8');
 const lookup=createReferenceIndex(source),regions={CPUE:'Sinnoh',IPKE:'Johto',BPRE:'Kanto',BPEE:'Hoenn'};
 const rows=[["BPRE","15_1","object1","Route 2","note:kanto:route-2",null,[]],["BPRE","9_4","object0","Vermilion City","note:kanto:vermilion-city",null,[]],["BPRE","26_1","object0","Route 18","note:kanto:route-18",null,[]],["IPKE","162","o1","Violet City","item:trade-persim",null,[]],["IPKE","228","o0","Olivine City","item:cheri",null,[]],["IPKE","290","o0","Blackthorn City","item:smoke-ball",null,[]],["BPEE","7_4","object1","Pacifidlog Town","note:hoenn:pacifidlog-town",null,[]],["BPEE","24_46","object1","Shoal Cave","shell-bell",null,[]],["CPUE","499","o0","Route 226","note:sinnoh:route-226",null,[]],["BPEE","26_60","object2","Trainer Hill",null,"Pokémon MART",[]],["IPKE","530","o0","Frontier Access",null,"Pokémon MART",[]],["IPKE","89","o8","Blackthorn City",null,null,["soft-sand","snooze-ribbon"]],["IPKE","40","o5","Route 36",null,null,["pots","oran","pecha"]],["IPKE","117","o1","Ilex Forest",null,null,["headbutt"]],["IPKE","248","o0","Team Rocket HQ",null,null,["b2f-hm-whirlpool"]],["IPKE","118","o2","Goldenrod City",null,null,["fashion"]],["IPKE","184","o1","Goldenrod City",null,null,["gracidea"]],["IPKE","291","o3","Blackthorn City",null,null,["draco-meteor"]],["IPKE","315","o3","Ruins of Alph",null,null,["unown-report"]],["IPKE","315","o4","Ruins of Alph",null,null,["unown-report"]],["IPKE","315","o5","Ruins of Alph",null,null,["unown-report"]],["IPKE","315","o6","Ruins of Alph",null,null,["unown-report"]],["BPEE","11_10","object0","Rustboro City","npc:interaction:hoenn:rustboro-city:trade-kid",null,[]],["CPUE","205","o4","Fuego Ironworks","four-shards",null,["star-piece-gift"]]];
 for(const [code,section,key,area,tradeId,shopName,gifts] of rows){
  const r=regionalActorRecords.find(x=>x.code===code&&x.section===section&&x.key===key);
  const {type,script,role,x,z,graphics}=r,anchor={key,type,script,role,x,z,graphics};
  const ref=lookup(area,regions[code]),marker={...regionalMarkerAnnotation(code,section,anchor),type:'regional',sectionId:section};
  const result=regionalInteractionCandidate(marker,ref);
  assert.deepEqual(result.gifts.map(g=>g.id),gifts);
  if(tradeId){
   assert.equal(result.trade.id,tradeId);assert.ok(result.trade.input);assert.ok(result.trade.name);
   assert.equal(regionalInteractionCandidate({...marker,referenceTrade:false},ref),null);
   assert.equal(regionalInteractionCandidate(marker,{...ref,trades:[...ref.trades,result.trade]}),null);
   assert.equal(regionalInteractionCandidate(marker,{...ref,trades:ref.trades.map(t=>t.id===tradeId?{...t,input:'Unrelated trade'}:t)}),null);
   assert.equal(result.gifts.some(g=>g.name===result.trade.held),false);
  }else assert.equal(result.trade,undefined);
  if(shopName){
   assert.ok(result.shops.every(s=>s.name===shopName&&(s.floor||null)===(r.shopFloor||null)));
   assert.equal(regionalInteractionCandidate({...marker,referenceShop:false},ref),null);
   assert.equal(regionalInteractionCandidate(marker,{...ref,shops:[...ref.shops,result.shops[0]]}),null);
  }else assert.equal(result.shops,undefined);
  assert.equal(regionalInteractionCandidate({...marker,sectionId:'wrong'},ref),null);
 }
 const violet=lookup('Violet City','Johto');
 assert.equal(violet.trades.find(t=>t.id==='item:trade-persim').held,'Persim Berry');
 const frontier=lookup('Frontier Access','Johto');
 const shopLink=frontier.mapInteractionLinks['530:o0'];
 assert.equal(shopLink.shopName,'Pokémon MART');assert.deepEqual(frontier.shops.map(s=>s.badges??null),[null,3,5,7,8]);
 const fuego=require('../routes/sinnoh-fuego-ironworks.json');
 assert.equal(regionalInteractionLinks(fuego,[])['205:o4'].tradeId,undefined);
 assert.deepEqual(regionalInteractionLinks(fuego,[])['205:o4'].giftIds,['star-piece-gift']);
 // Changed source or a duplicate explicit trade must never leak another exchange.
 const v=require('../routes/johto-violet-city.json'),tr=regionalTradeReferences(v);
 assert.equal(regionalInteractionLinks(v,[...tr,...tr])['162:o1'],undefined);
 assert.equal(regionalInteractionLinks(v,[{...tr[0],source:'https://example.com/other'}])['162:o1'],undefined);
});


test('named storyline battle markers match their exact reviewed actors without asserting the live battle phase',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const lookup=createReferenceIndex(require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const regions={CPUE:'Sinnoh',IPKE:'Johto',BPRE:'Kanto',BPEE:'Hoenn'};
 const expected=[["BPRE","4_3","object7","Pallet Town","npc:kanto:pallet-gary-first",[]],["BPRE","1_3","object2","Mt. Moon","npc:kanto:mt-moon:super-nerd-miguel",[]],["BPRE","3_3","object1","Cerulean City","npc:kanto:cerulean-city:team-rocket-grunt",["dig"]],["BPRE","1_6","object0","S.S. Anne","npc:kanto:s-s-anne:rival-gary-17",[]],["BPRE","1_45","object0","Rocket Game Corner","npc:kanto:rocket-game-corner:boss-giovanni-14",[]],["BPRE","1_53","object0","Silph Co.","npc:kanto:silph-co:7f-rival-gary",[]],["BPRE","1_57","object2","Silph Co.","npc:kanto:silph-co:11f-boss-giovanni",[]],["BPRE","1_75","object0","Indigo Plateau","npc:kanto:indigo-plateau:elite-four-lorelei-area",[]],["BPRE","1_76","object0","Indigo Plateau","npc:kanto:indigo-plateau:elite-four-bruno-area",[]],["BPRE","1_77","object0","Indigo Plateau","npc:kanto:indigo-plateau:elite-four-agatha-area",[]],["BPRE","1_78","object0","Indigo Plateau","npc:kanto:indigo-plateau:elite-four-lance-area",[]],["BPRE","1_79","object0","Indigo Plateau","npc:kanto:indigo-plateau:champion-gary-area",[]],["BPEE","24_11","object2","Petalburg Woods","npc:hoenn:petalburg-woods:aqua",[]],["BPEE","0_18","object1","Route 103","npc:hoenn:route-103:rival",[]],["BPEE","0_2","object5","Mauville City","npc:hoenn:mauville-city:wally-first",[]],["BPEE","0_5","object16","Lilycove City","npc:hoenn:lilycove-city:rival-brendan-may",[]],["BPEE","0_26","object0","Route 111","npc:hoenn:route-111:winstrate-victor",[]],["BPEE","32_1","object2","Weather Institute","npc:hoenn:weather-institute:aqua-admin-shelly",[]],["BPEE","24_12","object1","Mt. Chimney","npc:hoenn:mt-chimney:maxie",[]],["BPEE","24_12","object2","Mt. Chimney","npc:hoenn:mt-chimney:magma-admin-tabitha",[]],["BPEE","24_91","object4","Magma Hideout","npc:hoenn:magma-hideout:magma-admin-tabitha-17",[]],["BPEE","24_91","object5","Magma Hideout","npc:hoenn:magma-hideout:maxie-18",[]],["BPEE","24_25","object0","Aqua Hideout","npc:hoenn:aqua-hideout:aqua-admin-matt-9",[]],["BPEE","16_0","object0","Ever Grande City","npc:hoenn:ever-grande-city:elite-four-sidney",[]],["BPEE","16_1","object0","Ever Grande City","npc:hoenn:ever-grande-city:elite-four-phoebe",[]],["BPEE","16_2","object0","Ever Grande City","npc:hoenn:ever-grande-city:elite-four-glacia",[]],["BPEE","16_3","object0","Ever Grande City","npc:hoenn:ever-grande-city:elite-four-drake",[]],["BPEE","16_4","object0","Ever Grande City","npc:hoenn:ever-grande-city:champion-wallace",[]],["IPKE","177","o4","Slowpoke Well","npc:johto:slowpoke-well:proton",[]],["IPKE","74","o9","Azalea Town","npc:johto:azalea-town:silver",[]],["IPKE","86","o10","Ecruteak City","npc:johto:ecruteak-city:kimono-girl-zuki",["bell"]],["IPKE","86","o4","Ecruteak City","npc:johto:ecruteak-city:kimono-girl-naoko",[]],["IPKE","86","o8","Ecruteak City","npc:johto:ecruteak-city:kimono-girl-miki",[]],["IPKE","86","o5","Ecruteak City","npc:johto:ecruteak-city:kimono-girl-sayo",[]],["IPKE","86","o7","Ecruteak City","npc:johto:ecruteak-city:kimono-girl-kuni",[]],["IPKE","249","o8","Team Rocket HQ","npc:johto:team-rocket-hq:b3f-executive-petrel",[]],["IPKE","190","o0","Goldenrod Radio Tower","npc:johto:goldenrod-radio-tower:executive-archer-area",[]],["IPKE","201","o28","Goldenrod Tunnel","npc:johto:goldenrod-tunnel:rival-silver-14",[]],["CPUE","344","o5","Route 203","npc:sinnoh:route-203:barry",[]],["CPUE","201","o1","Valley Windworks","npc:sinnoh:valley-windworks:commander-mars",[]],["CPUE","316","o1","Lake Valor","npc:sinnoh:lake-valor:commander-saturn",[]],["CPUE","312","o7","Lake Verity","npc:sinnoh:lake-verity:commander-mars-area",[]],["CPUE","220","o2","Spear Pillar","npc:sinnoh:spear-pillar:commander-mars",[]],["CPUE","220","o4","Spear Pillar","npc:sinnoh:spear-pillar:commander-jupiter",[]],["CPUE","449","o1","Celestic Town","npc:sinnoh:celestic-town:galactic-boss-cyrus",[]],["CPUE","120","o26","Pastoria City","npc:sinnoh:pastoria-city:rival-barry",[]],["CPUE","177","o0","Pokémon League","npc:sinnoh:pokemon-league:elite-four-aaron",[]],["CPUE","179","o0","Pokémon League","npc:sinnoh:pokemon-league:elite-four-bertha",[]],["CPUE","181","o0","Pokémon League","npc:sinnoh:pokemon-league:elite-four-flint",[]],["CPUE","183","o0","Pokémon League","npc:sinnoh:pokemon-league:elite-four-lucian",[]],["CPUE","185","o0","Pokémon League","npc:sinnoh:pokemon-league:champion-cynthia",[]]];
 for(const [code,section,key,area,id,giftIds] of expected){
  const r=regionalActorRecords.find(r=>r.code===code&&r.section===section&&r.key===key);
  const {type,script,role,x,z,graphics}=r;
  const anchor={key,type,script,role,x,z,graphics,...(r.nativeTrainerName?{nativeTrainerName:r.nativeTrainerName,nativeTrainerClass:r.nativeTrainerClass}:{})};
  const marker={...regionalMarkerAnnotation(code,section,anchor),type:'regional',sectionId:section};
  const ref=lookup(area,regions[code]),card=regionalInteractionCandidate(marker,ref);
  assert.ok(card,code+" "+section+" "+key);assert.equal(card.trainer.id,id);
  assert.deepEqual(card.gifts.map(g=>g.id),giftIds);
  assert.match(card.evidence,/exact live position, phase, walking route and roster remain unverified/);
  assert.equal(regionalInteractionCandidate({...marker,sectionId:'wrong'},ref),null);
  assert.equal(regionalMarkerAnnotation(code,section,{...anchor,x:x+1}).referenceCandidate,undefined);
 }
 const wally=regionalActorRecords.find(r=>r.trainerId==='npc:hoenn:mauville-city:wally-first');
 assert.match(wally.evidence,/before Wattson/);
 const victoria=regionalActorRecords.find(r=>r.code==='BPEE'&&r.section==='18_0'&&r.key==='object2');
 assert.equal(victoria.trainerId,undefined);assert.deepEqual(victoria.giftIds,['macho-brace']);
 assert.equal(regionalActorRecords.some(r=>r.code==='BPEE'&&r.section==='0_26'&&['object1','object2','object3'].includes(r.key)),false);
 assert.equal(regionalActorRecords.find(r=>r.code==='CPUE'&&r.section==='342'&&r.key==='o2').trainerId,'npc:sinnoh:route-201:rival-barry');
});


test('source-backed healing and Mart actor roles are exactly scoped, without guessed inventory or collectible goals',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation,regionalServiceReferences,regionalInteractionLinks}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const source=require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8');
 const routes=JSON.parse(source.trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const lookup=createReferenceIndex(source),regions={CPUE:'Sinnoh',IPKE:'Johto',BPRE:'Kanto',BPEE:'Hoenn'};
 const expected=[["BPRE","5_4","object0","Viridian City","heal","Pokémon Center · 1F"],["BPRE","6_3","object2","Pewter City","mart","Poké Mart"],["BPRE","6_5","object2","Pewter City","heal","Pokémon Center · 1F"],["BPRE","7_3","object0","Cerulean City","heal","Pokémon Center · 1F"],["BPRE","7_7","object0","Cerulean City","mart","Poké Mart"],["BPRE","8_0","object0","Lavender Town","heal","Pokémon Center · 1F"],["BPRE","8_5","object0","Lavender Town","mart","Poké Mart"],["BPRE","9_1","object0","Vermilion City","heal","Pokémon Center · 1F"],["BPRE","9_5","object0","Vermilion City","mart","Poké Mart"],["BPRE","10_12","object0","Celadon City","heal","Pokémon Center · 1F"],["BPRE","11_1","object0","Fuchsia City","mart","Poké Mart"],["BPRE","11_5","object0","Fuchsia City","heal","Pokémon Center · 1F"],["BPRE","12_5","object0","Cinnabar Island","heal","Pokémon Center · 1F"],["BPRE","12_7","object0","Cinnabar Island","mart","Poké Mart"],["BPRE","13_0","object1","Indigo Plateau","heal","Pokémon Center · 1F"],["BPRE","14_5","object0","Saffron City","mart","Poké Mart"],["BPRE","14_6","object0","Saffron City","heal","Pokémon Center · 1F"],["BPRE","16_0","object0","Route 4","heal","Pokémon Center · 1F"],["BPRE","21_0","object0","Route 10","heal","Pokémon Center · 1F"],["BPRE","31_2","object0","Seven Island","mart","Poké Mart"],["BPRE","31_3","object0","Seven Island","heal","Pokémon Center · 1F"],["BPRE","33_2","object0","Two Island","heal","Pokémon Center · 1F"],["BPRE","34_1","object0","Three Island","heal","Pokémon Center · 1F"],["BPRE","34_3","object0","Three Island","mart","Poké Mart"],["BPRE","35_1","object0","Four Island","heal","Pokémon Center · 1F"],["BPRE","35_7","object0","Four Island","mart","Poké Mart"],["BPRE","36_0","object0","Five Island","heal","Pokémon Center · 1F"],["BPRE","37_0","object0","Six Island","heal","Pokémon Center · 1F"],["BPRE","37_4","object0","Six Island","mart","Poké Mart"],["BPEE","2_2","object0","Oldale Town","heal","Pokémon Center · 1F"],["BPEE","2_4","object0","Oldale Town","mart","Poké Mart"],["BPEE","3_1","object0","Dewford Town","heal","Pokémon Center · 1F"],["BPEE","4_4","object0","Lavaridge Town","mart","Poké Mart"],["BPEE","4_5","object0","Lavaridge Town","heal","Pokémon Center · 1F"],["BPEE","5_0","object0","Fallarbor Town","mart","Poké Mart"],["BPEE","5_4","object0","Fallarbor Town","heal","Pokémon Center · 1F"],["BPEE","6_3","object0","Verdanturf Town","mart","Poké Mart"],["BPEE","6_4","object0","Verdanturf Town","heal","Pokémon Center · 1F"],["BPEE","7_0","object0","Pacifidlog Town","heal","Pokémon Center · 1F"],["BPEE","8_4","object0","Petalburg City","heal","Pokémon Center · 1F"],["BPEE","8_6","object0","Petalburg City","mart","Poké Mart"],["BPEE","9_11","object0","Slateport City","heal","Pokémon Center · 1F"],["BPEE","9_13","object0","Slateport City","mart","Poké Mart"],["BPEE","10_5","object0","Mauville City","heal","Pokémon Center · 1F"],["BPEE","10_7","object0","Mauville City","mart","Poké Mart"],["BPEE","11_5","object0","Rustboro City","heal","Pokémon Center · 1F"],["BPEE","12_2","object0","Fortree City","heal","Pokémon Center · 1F"],["BPEE","12_4","object0","Fortree City","mart","Poké Mart"],["BPEE","13_6","object0","Lilycove City","heal","Pokémon Center · 1F"],["BPEE","14_3","object0","Mossdeep City","heal","Pokémon Center · 1F"],["BPEE","14_5","object0","Mossdeep City","mart","Poké Mart"],["BPEE","15_2","object0","Sootopolis City","heal","Pokémon Center · 1F"],["BPEE","15_4","object0","Sootopolis City","mart","Poké Mart"],["BPEE","16_12","object0","Ever Grande City","heal","Pokémon Center · 1F"],["BPEE","26_53","object0","Battle Frontier","heal","Pokémon Center · 1F"],["BPEE","26_55","object0","Battle Frontier","mart","Poké Mart"],["IPKE","68","o0","Cherrygrove City","mart","Poké Mart"],["IPKE","68","o3","Cherrygrove City","special-mart","Poké Mart"],["IPKE","69","o0","Cherrygrove City","heal","Pokémon Center · 1F"],["IPKE","79","o0","Ecruteak City","mart","Poké Mart"],["IPKE","79","o1","Ecruteak City","special-mart","Poké Mart"],["IPKE","81","o0","Ecruteak City","heal","Pokémon Center · 1F"],["IPKE","157","o2","Violet City","mart","Poké Mart"],["IPKE","157","o3","Violet City","special-mart","Poké Mart"],["IPKE","158","o3","Violet City","heal","Pokémon Center · 1F"],["IPKE","165","o0","Azalea Town","mart","Poké Mart"],["IPKE","165","o3","Azalea Town","special-mart","Poké Mart"],["IPKE","166","o6","Azalea Town","heal","Pokémon Center · 1F"],["IPKE","169","o3","Route 32","heal","Pokémon Center · 1F"],["IPKE","185","o0","Goldenrod City","heal","Pokémon Center · 1F"],["IPKE","226","o0","Olivine City","heal","Pokémon Center · 1F"],["IPKE","227","o0","Olivine City","mart","Poké Mart"],["IPKE","227","o5","Olivine City","special-mart","Poké Mart"],["IPKE","236","o3","Cianwood City","heal","Pokémon Center · 1F"],["IPKE","246","o2","Mahogany Town","heal","Pokémon Center · 1F"],["IPKE","292","o0","Blackthorn City","mart","Poké Mart"],["IPKE","292","o1","Blackthorn City","special-mart","Poké Mart"],["IPKE","293","o3","Blackthorn City","heal","Pokémon Center · 1F"],["IPKE","514","o0","Mt. Silver","heal","Pokémon Center · 1F"],["IPKE","528","o0","Frontier Access","heal","Pokémon Center · 1F"],["IPKE","530","o1","Frontier Access","special-mart","Poké Mart"],["IPKE","534","o0","Safari Zone Gate","heal","Pokémon Center · 1F"],["CPUE","34","o2","Canalave City","mart","Poké Mart"],["CPUE","34","o4","Canalave City","special-mart","Poké Mart"],["CPUE","36","o1","Canalave City","heal","Pokémon Center · 1F"],["CPUE","443","o0","Celestic Town","heal","Pokémon Center · 1F"],["CPUE","66","o2","Eterna City","mart","Poké Mart"],["CPUE","66","o3","Eterna City","special-mart","Poké Mart"],["CPUE","69","o3","Eterna City","heal","Pokémon Center · 1F"],["CPUE","191","o2","Fight Area","mart","Poké Mart"],["CPUE","189","o0","Fight Area","heal","Pokémon Center · 1F"],["CPUE","427","o2","Floaroma Town","mart","Poké Mart"],["CPUE","427","o3","Floaroma Town","special-mart","Poké Mart"],["CPUE","428","o2","Floaroma Town","heal","Pokémon Center · 1F"],["CPUE","87","o0","Hearthome City","mart","Poké Mart"],["CPUE","87","o3","Hearthome City","special-mart","Poké Mart"],["CPUE","101","o0","Hearthome City","heal","Pokémon Center · 1F"],["CPUE","4","o2","Jubilife City","mart","Poké Mart"],["CPUE","4","o3","Jubilife City","special-mart","Poké Mart"],["CPUE","6","o3","Jubilife City","heal","Pokémon Center · 1F"],["CPUE","46","o2","Oreburgh City","mart","Poké Mart"],["CPUE","46","o3","Oreburgh City","special-mart","Poké Mart"],["CPUE","48","o3","Oreburgh City","heal","Pokémon Center · 1F"],["CPUE","121","o0","Pastoria City","mart","Poké Mart"],["CPUE","121","o3","Pastoria City","special-mart","Poké Mart"],["CPUE","123","o0","Pastoria City","heal","Pokémon Center · 1F"],["CPUE","175","o3","Pokémon League","heal","Pokémon League · north Pokémon Center"],["CPUE","173","o0","Pokémon League","heal","Pokémon League · south Pokémon Center"],["CPUE","459","o0","Resort Area","heal","Pokémon Center · 1F"],["CPUE","419","o0","Sandgem Town","mart","Poké Mart"],["CPUE","420","o3","Sandgem Town","heal","Pokémon Center · 1F"],["CPUE","166","o0","Snowpoint City","mart","Poké Mart"],["CPUE","166","o4","Snowpoint City","special-mart","Poké Mart"],["CPUE","168","o0","Snowpoint City","heal","Pokémon Center · 1F"],["CPUE","434","o0","Solaceon Town","mart","Poké Mart"],["CPUE","434","o3","Solaceon Town","special-mart","Poké Mart"],["CPUE","435","o0","Solaceon Town","heal","Pokémon Center · 1F"],["CPUE","153","o0","Sunyshore City","mart","Poké Mart"],["CPUE","153","o4","Sunyshore City","special-mart","Poké Mart"],["CPUE","151","o0","Sunyshore City","heal","Pokémon Center · 1F"],["CPUE","451","o2","Survival Area","mart","Poké Mart"],["CPUE","452","o0","Survival Area","heal","Pokémon Center · 1F"],["CPUE","134","o0","Veilstone City","heal","Pokémon Center · 1F"]];
 for(const [code,section,key,area,kind,location] of expected){
  const r=regionalActorRecords.find(r=>r.code===code&&r.section===section&&r.key===key);
  const {type,script,role,x,z,graphics}=r,anchor={key,type,script,role,x,z,graphics};
  const marker={...regionalMarkerAnnotation(code,section,anchor),type:'regional',sectionId:section};
  const ref=lookup(area,regions[code]),card=regionalInteractionCandidate(marker,ref);
  assert.ok(card,code+' '+section+' '+key);assert.equal(card.npc.id,r.npcId);
  assert.equal(card.npc.location,location);assert.deepEqual(card.npc.itemIds,[]);assert.deepEqual(card.gifts,[]);
  assert.equal(card.trainer,undefined);assert.equal(card.shops,undefined);assert.equal(card.trade,undefined);
  assert.match(card.npc.role,kind==='heal'?/restore your party/:/stock, prices and badge requirements/);
  assert.equal(regionalInteractionCandidate({...marker,referenceNpc:false},ref),null);
  assert.equal(regionalInteractionCandidate(marker,{...ref,npcs:[...ref.npcs,card.npc]}),null);
  assert.equal(regionalInteractionCandidate({...marker,sectionId:'wrong'},ref),null);
  assert.equal(regionalMarkerAnnotation(code,section,{...anchor,x:x+1}).referenceNpc,undefined);
  const route=routes.find(q=>q.name===area&&q.region===regions[code]);
  assert.ok(regionalServiceReferences(route).some(n=>n.id===r.npcId));
  const duplicate={...route,npcs:[...(route.npcs||[]),card.npc]};
  assert.equal(regionalInteractionLinks(duplicate)[section+':'+key],undefined);
  assert.ok(!regionalServiceReferences({...route,id:null}).length);
 }
 const league=lookup('Pokémon League','Sinnoh').npcs.filter(n=>n.id.startsWith('map-service:'));
 assert.deepEqual(league.map(n=>n.location).sort(),['Pokémon League · north Pokémon Center','Pokémon League · south Pokémon Center']);
 assert.equal(lookup('Frontier Access','Johto').mapInteractionLinks['530:o0'].shopName,'Pokémon MART');
});


test('Unova center desk candidates retain exact original sprite and script; only the selected service shows reviewed stock',()=>{
 const {records,markerAnnotation,sourceListedMartStock,unovaServiceReferences}=require('../beta-map-content-links.cjs');
 const {serviceStockData}=require('../v5-map-npc-card.js');
 const source=require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8');
 const routes=JSON.parse(source.trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const lookup=createReferenceIndex(source),all=records.filter(r=>r.serviceKind);
 assert.equal(all.length,36);
 for(const r of all){
  const route=routes.find(q=>q.region==='Unova'&&q.name===r.area),ref=lookup(r.area);
  const anchor={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor};
  const m=markerAnnotation(r.area,r.key,r.type,anchor),link=ref.mapInteractionLinks[r.key];
  assert.equal(m.referenceCandidate,true);assert.equal(link.id,r.id);
  const npc=ref.npcs.find(n=>n.id===r.id);assert.ok(npc);assert.deepEqual(npc.itemIds,[]);
  assert.equal(markerAnnotation(r.area,r.key,r.type,{...anchor,sprite:r.sprite+1}).referenceCandidate,undefined);
  if(r.serviceKind==='mart')assert.deepEqual(serviceStockData(npc),sourceListedMartStock('Unova',r.area,'mart'));
  else assert.equal(serviceStockData(npc),null);
  const duplicate={...route,npcs:[...(route.npcs||[]),npc]};
  assert.ok(!unovaServiceReferences(duplicate).some(n=>n.id===r.id));
  assert.equal(createReferenceIndex('const V5Routes='+JSON.stringify([duplicate])+';')(r.area).mapInteractionLinks[r.key],undefined);
 }
 assert.equal(sourceListedMartStock('Unova','Black City','mart'),null);
 assert.equal(sourceListedMartStock('Kanto','Four Island','mart'),null);
 assert.equal(sourceListedMartStock('Hoenn','Battle Frontier','mart'),null);
 const viridian=sourceListedMartStock('Kanto','Viridian City','mart');assert.deepEqual(viridian.tiers,[{badges:0,items:['Poké Ball','Potion','Antidote','Parlyz Heal','Burn Heal']}]);
 const johto=sourceListedMartStock('Johto','Violet City','mart');assert.deepEqual(johto.tiers.map(t=>t.badges),[0,3,5,7,8]);
 assert.deepEqual(serviceStockData({sourceListedStock:johto}),johto);
 const copy=sourceListedMartStock('Johto','Violet City','mart');copy.tiers[0].items.push('Unrelated');assert.ok(!sourceListedMartStock('Johto','Ecruteak City','mart').tiers[0].items.includes('Unrelated'));
 assert.equal(serviceStockData({sourceListedStock:{...johto,source:'https://example.com/no'}}),null);
 assert.equal(serviceStockData({sourceListedStock:{...johto,tiers:[...johto.tiers,johto.tiers[0]]}}),null);
 assert.equal(sourceListedMartStock('Johto','Violet City','special-mart').category,'TM');
 assert.equal(sourceListedMartStock('Sinnoh','Jubilife City','special-mart'),null);
});


test('source-listed regional Mart stock is scoped to the original selected vendor, not every actor or gift',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate,serviceStockData}=require('../v5-map-npc-card.js');
 const lookup=createReferenceIndex(require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const regions={CPUE:'Sinnoh',IPKE:'Johto',BPRE:'Kanto',BPEE:'Hoenn'};
 const expected=[{"code":"BPRE","section":"6_3","key":"object2","area":"Pewter City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Escape Rope","Repel","Lure"]}]},{"code":"BPRE","section":"7_7","key":"object0","area":"Cerulean City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Potion","Super Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Escape Rope","Repel","Lure"]}]},{"code":"BPRE","section":"8_5","key":"object0","area":"Lavender Town","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Potion","Super Potion","Revive","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel","Super Repel","Lure","Super Lure"]}]},{"code":"BPRE","section":"9_5","key":"object0","area":"Vermilion City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Potion","Super Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel","Lure"]}]},{"code":"BPRE","section":"11_1","key":"object0","area":"Fuchsia City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Ultra Ball","Potion","Super Potion","Hyper Potion","Revive","X Attack","X Special","Dire Hit","X Defend","X Sp. Def","Guard Spec","X Speed","X Accuracy","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel","Super Repel","Max Repel","Lure","Super Lure","Expert Lure"]}]},{"code":"BPRE","section":"12_7","key":"object0","area":"Cinnabar Island","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Ultra Ball","Potion","Super Potion","Hyper Potion","Revive","X Attack","X Special","Dire Hit","X Defend","X Sp. Def","Guard Spec","X Speed","X Accuracy","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel","Super Repel","Max Repel","Lure","Super Lure","Expert Lure"]}]},{"code":"BPRE","section":"14_5","key":"object0","area":"Saffron City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Potion","Super Potion","Hyper Potion","Revive","X Attack","X Special","Dire Hit","X Defend","X Sp. Def","Guard Spec.","X Speed","X Accuracy","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel","Super Repel","Max Repel","Lure","Super Lure","Expert Lure"]}]},{"code":"BPRE","section":"34_3","key":"object0","area":"Three Island","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Ultra Ball","Potion","Super Potion","Hyper Potion","Revive","X Attack","X Special","Dire Hit","X Defend","X Sp. Def","Guard Spec.","X Speed","X Accuracy","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel","Super Repel","Max Repel","Lure","Super Lure","Expert Lure"]}]},{"code":"BPEE","section":"2_4","key":"object0","area":"Oldale Town","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Potion","Antidote","Parlyz Heal","Awakening"]}]},{"code":"BPEE","section":"4_4","key":"object0","area":"Lavaridge Town","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Potion","Super Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Revive","Repel","Super Repel","Lure","Super Lure"]}]},{"code":"BPEE","section":"5_0","key":"object0","area":"Fallarbor Town","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Potion","Super Potion","Antidote","Parlyz Heal","Escape Rope","Repel","Super Repel","Lure","Super Lure","X Attack","X Special","Dire Hit","X Defend","X Sp. Def","Guard Spec.","X Speed","X Accuracy"]}]},{"code":"BPEE","section":"6_3","key":"object0","area":"Verdanturf Town","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Nest Ball","Luxury Ball","Potion","Super Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Repel","Lure","Fluffy Tail"]}]},{"code":"BPEE","section":"8_6","key":"object0","area":"Petalburg City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Potion","Antidote","Parlyz Heal","Awakening","Escape Rope","Repel","Lure","Orange Mail"]}]},{"code":"BPEE","section":"9_13","key":"object0","area":"Slateport City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Potion","Super Potion","Antidote","Parlyz Heal","Escape Rope","Repel","Lure","Harbor Mail"]}]},{"code":"BPEE","section":"10_7","key":"object0","area":"Mauville City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Super Potion","Antidote","Parlyz Heal","Awakening","X Attack","X Special","Dire Hit","X Defend","X Sp. Def","Guard Spec.","X Speed","X Accuracy"]}]},{"code":"BPEE","section":"12_4","key":"object0","area":"Fortree City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Ultra Ball","Potion","Super Potion","Hyper Potion","Antidote","Parlyz Heal","Awakening","Revive","Repel","Super Repel","Lure","Super Lure","Wood Mail"]}]},{"code":"BPEE","section":"14_5","key":"object0","area":"Mossdeep City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Ultra Ball","Net Ball","Dive Ball","Super Potion","Hyper Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Revive","Repel","Super Repel","Max Repel"]}]},{"code":"BPEE","section":"15_4","key":"object0","area":"Sootopolis City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Ultra Ball","Potion","Super Potion","Hyper Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Revive","Repel","Super Repel","Max Repel","Shadow Mail"]}]},{"code":"IPKE","section":"68","key":"o0","area":"Cherrygrove City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Potion","Super Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel"]},{"badges":3,"items":["Hyper Potion","Revive","Super Repel"]},{"badges":5,"items":["Ultra Ball","Max Repel","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec."]},{"badges":7,"items":["Max Potion"]},{"badges":8,"items":["Full Restore"]}]},{"code":"IPKE","section":"68","key":"o3","area":"Cherrygrove City","type":"secondary-category","category":"Vanity"},{"code":"IPKE","section":"79","key":"o0","area":"Ecruteak City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Potion","Super Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel"]},{"badges":3,"items":["Hyper Potion","Revive","Super Repel"]},{"badges":5,"items":["Ultra Ball","Max Repel","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec."]},{"badges":7,"items":["Max Potion"]},{"badges":8,"items":["Full Restore"]}]},{"code":"IPKE","section":"79","key":"o1","area":"Ecruteak City","type":"secondary-category","category":"Crafting"},{"code":"IPKE","section":"157","key":"o2","area":"Violet City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Potion","Super Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel"]},{"badges":3,"items":["Hyper Potion","Revive","Super Repel"]},{"badges":5,"items":["Ultra Ball","Max Repel","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec."]},{"badges":7,"items":["Max Potion"]},{"badges":8,"items":["Full Restore"]}]},{"code":"IPKE","section":"157","key":"o3","area":"Violet City","type":"secondary-category","category":"TM"},{"code":"IPKE","section":"165","key":"o0","area":"Azalea Town","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Potion","Super Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel"]},{"badges":3,"items":["Hyper Potion","Revive","Super Repel"]},{"badges":5,"items":["Ultra Ball","Max Repel","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec."]},{"badges":7,"items":["Max Potion"]},{"badges":8,"items":["Full Restore"]}]},{"code":"IPKE","section":"165","key":"o3","area":"Azalea Town","type":"secondary-category","category":"Crafting"},{"code":"IPKE","section":"227","key":"o0","area":"Olivine City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Potion","Super Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel"]},{"badges":3,"items":["Hyper Potion","Revive","Super Repel"]},{"badges":5,"items":["Ultra Ball","Max Repel","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec."]},{"badges":7,"items":["Max Potion"]},{"badges":8,"items":["Full Restore"]}]},{"code":"IPKE","section":"227","key":"o5","area":"Olivine City","type":"secondary-category","category":"Vanity"},{"code":"IPKE","section":"292","key":"o0","area":"Blackthorn City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Great Ball","Potion","Super Potion","Antidote","Parlyz Heal","Awakening","Burn Heal","Ice Heal","Escape Rope","Repel"]},{"badges":3,"items":["Hyper Potion","Revive","Super Repel"]},{"badges":5,"items":["Ultra Ball","Max Repel","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec."]},{"badges":7,"items":["Max Potion"]},{"badges":8,"items":["Full Restore"]}]},{"code":"IPKE","section":"292","key":"o1","area":"Blackthorn City","type":"secondary-category","category":"TM"},{"code":"CPUE","section":"34","key":"o2","area":"Canalave City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Heal Ball","Potion","Antidote","Parlyz Heal","Air Mail","Tunnel Mail"]},{"badges":1,"items":["Net Ball","Nest Ball","Super Potion","Repel","Lure","Awakening","Burn Heal","Ice Heal","Escape Rope","Bloom Mail"]},{"badges":2,"items":["Dusk Ball","Heart Mail","Quick Ball","Revive"]},{"badges":3,"items":["Poké Doll","Super Repel","Super Lure","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec"]},{"badges":4,"items":["Timer Ball"]},{"badges":5,"items":["Ultra Ball","Repeat Ball","Hyper Potion"]},{"badges":6,"items":["Snow Mail"]},{"badges":7,"items":["Luxury Ball","Max Repel","Expert Lure","Steel Mail"]}]},{"code":"CPUE","section":"66","key":"o2","area":"Eterna City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Heal Ball","Potion","Antidote","Parlyz Heal","Air Mail","Tunnel Mail"]},{"badges":1,"items":["Net Ball","Nest Ball","Super Potion","Repel","Lure","Awakening","Burn Heal","Ice Heal","Escape Rope","Bloom Mail"]},{"badges":2,"items":["Dusk Ball","Heart Mail","Quick Ball","Revive"]},{"badges":3,"items":["Poké Doll","Super Repel","Super Lure","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec"]},{"badges":4,"items":["Timer Ball"]},{"badges":5,"items":["Ultra Ball","Repeat Ball","Hyper Potion"]},{"badges":6,"items":["Snow Mail"]},{"badges":7,"items":["Luxury Ball","Max Repel","Expert Lure","Steel Mail"]}]},{"code":"CPUE","section":"427","key":"o2","area":"Floaroma Town","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Heal Ball","Potion","Antidote","Parlyz Heal","Air Mail","Tunnel Mail"]},{"badges":1,"items":["Net Ball","Nest Ball","Super Potion","Repel","Lure","Awakening","Burn Heal","Ice Heal","Escape Rope","Bloom Mail"]},{"badges":2,"items":["Dusk Ball","Heart Mail","Quick Ball","Revive"]},{"badges":3,"items":["Poké Doll","Super Repel","Super Lure","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec"]},{"badges":4,"items":["Timer Ball"]},{"badges":5,"items":["Ultra Ball","Repeat Ball","Hyper Potion"]},{"badges":6,"items":["Snow Mail"]},{"badges":7,"items":["Luxury Ball","Max Repel","Expert Lure","Steel Mail"]}]},{"code":"CPUE","section":"87","key":"o0","area":"Hearthome City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Heal Ball","Potion","Antidote","Parlyz Heal","Air Mail","Tunnel Mail"]},{"badges":1,"items":["Net Ball","Nest Ball","Super Potion","Repel","Lure","Awakening","Burn Heal","Ice Heal","Escape Rope","Bloom Mail"]},{"badges":2,"items":["Dusk Ball","Heart Mail","Quick Ball","Revive"]},{"badges":3,"items":["Poké Doll","Super Repel","Super Lure","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec"]},{"badges":4,"items":["Timer Ball"]},{"badges":5,"items":["Ultra Ball","Repeat Ball","Hyper Potion"]},{"badges":6,"items":["Snow Mail"]},{"badges":7,"items":["Luxury Ball","Max Repel","Expert Lure","Steel Mail"]}]},{"code":"CPUE","section":"4","key":"o2","area":"Jubilife City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Heal Ball","Potion","Antidote","Parlyz Heal","Air Mail","Tunnel Mail"]},{"badges":1,"items":["Net Ball","Nest Ball","Super Potion","Repel","Lure","Awakening","Burn Heal","Ice Heal","Escape Rope","Bloom Mail"]},{"badges":2,"items":["Dusk Ball","Heart Mail","Quick Ball","Revive"]},{"badges":3,"items":["Poké Doll","Super Repel","Super Lure","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec"]},{"badges":4,"items":["Timer Ball"]},{"badges":5,"items":["Ultra Ball","Repeat Ball","Hyper Potion"]},{"badges":6,"items":["Snow Mail"]},{"badges":7,"items":["Luxury Ball","Max Repel","Expert Lure","Steel Mail"]}]},{"code":"CPUE","section":"46","key":"o2","area":"Oreburgh City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Heal Ball","Potion","Antidote","Parlyz Heal","Air Mail","Tunnel Mail"]},{"badges":1,"items":["Net Ball","Nest Ball","Super Potion","Repel","Lure","Awakening","Burn Heal","Ice Heal","Escape Rope","Bloom Mail"]},{"badges":2,"items":["Dusk Ball","Heart Mail","Quick Ball","Revive"]},{"badges":3,"items":["Poké Doll","Super Repel","Super Lure","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec"]},{"badges":4,"items":["Timer Ball"]},{"badges":5,"items":["Ultra Ball","Repeat Ball","Hyper Potion"]},{"badges":6,"items":["Snow Mail"]},{"badges":7,"items":["Luxury Ball","Max Repel","Expert Lure","Steel Mail"]}]},{"code":"CPUE","section":"121","key":"o0","area":"Pastoria City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Heal Ball","Potion","Antidote","Parlyz Heal","Air Mail","Tunnel Mail"]},{"badges":1,"items":["Net Ball","Nest Ball","Super Potion","Repel","Lure","Awakening","Burn Heal","Ice Heal","Escape Rope","Bloom Mail"]},{"badges":2,"items":["Dusk Ball","Heart Mail","Quick Ball","Revive"]},{"badges":3,"items":["Poké Doll","Super Repel","Super Lure","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec"]},{"badges":4,"items":["Timer Ball"]},{"badges":5,"items":["Ultra Ball","Repeat Ball","Hyper Potion"]},{"badges":6,"items":["Snow Mail"]},{"badges":7,"items":["Luxury Ball","Max Repel","Expert Lure","Steel Mail"]}]},{"code":"CPUE","section":"419","key":"o0","area":"Sandgem Town","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Heal Ball","Potion","Antidote","Parlyz Heal","Air Mail","Tunnel Mail"]},{"badges":1,"items":["Net Ball","Nest Ball","Super Potion","Repel","Lure","Awakening","Burn Heal","Ice Heal","Escape Rope","Bloom Mail"]},{"badges":2,"items":["Dusk Ball","Heart Mail","Quick Ball","Revive"]},{"badges":3,"items":["Poké Doll","Super Repel","Super Lure","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec"]},{"badges":4,"items":["Timer Ball"]},{"badges":5,"items":["Ultra Ball","Repeat Ball","Hyper Potion"]},{"badges":6,"items":["Snow Mail"]},{"badges":7,"items":["Luxury Ball","Max Repel","Expert Lure","Steel Mail"]}]},{"code":"CPUE","section":"166","key":"o0","area":"Snowpoint City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Heal Ball","Potion","Antidote","Parlyz Heal","Air Mail","Tunnel Mail"]},{"badges":1,"items":["Net Ball","Nest Ball","Super Potion","Repel","Lure","Awakening","Burn Heal","Ice Heal","Escape Rope","Bloom Mail"]},{"badges":2,"items":["Dusk Ball","Heart Mail","Quick Ball","Revive"]},{"badges":3,"items":["Poké Doll","Super Repel","Super Lure","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec"]},{"badges":4,"items":["Timer Ball"]},{"badges":5,"items":["Ultra Ball","Repeat Ball","Hyper Potion"]},{"badges":6,"items":["Snow Mail"]},{"badges":7,"items":["Luxury Ball","Max Repel","Expert Lure","Steel Mail"]}]},{"code":"CPUE","section":"434","key":"o0","area":"Solaceon Town","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Heal Ball","Potion","Antidote","Parlyz Heal","Air Mail","Tunnel Mail"]},{"badges":1,"items":["Net Ball","Nest Ball","Super Potion","Repel","Lure","Awakening","Burn Heal","Ice Heal","Escape Rope","Bloom Mail"]},{"badges":2,"items":["Dusk Ball","Heart Mail","Quick Ball","Revive"]},{"badges":3,"items":["Poké Doll","Super Repel","Super Lure","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec"]},{"badges":4,"items":["Timer Ball"]},{"badges":5,"items":["Ultra Ball","Repeat Ball","Hyper Potion"]},{"badges":6,"items":["Snow Mail"]},{"badges":7,"items":["Luxury Ball","Max Repel","Expert Lure","Steel Mail"]}]},{"code":"CPUE","section":"153","key":"o0","area":"Sunyshore City","type":"stock","tiers":[{"badges":0,"items":["Poké Ball","Heal Ball","Potion","Antidote","Parlyz Heal","Air Mail","Tunnel Mail"]},{"badges":1,"items":["Net Ball","Nest Ball","Super Potion","Repel","Lure","Awakening","Burn Heal","Ice Heal","Escape Rope","Bloom Mail"]},{"badges":2,"items":["Dusk Ball","Heart Mail","Quick Ball","Revive"]},{"badges":3,"items":["Poké Doll","Super Repel","Super Lure","X Attack","X Special","X Defend","X Sp. Def","X Speed","X Accuracy","Dire Hit","Guard Spec"]},{"badges":4,"items":["Timer Ball"]},{"badges":5,"items":["Ultra Ball","Repeat Ball","Hyper Potion"]},{"badges":6,"items":["Snow Mail"]},{"badges":7,"items":["Luxury Ball","Max Repel","Expert Lure","Steel Mail"]}]}];
 for(const r of expected){
  const a=regionalActorRecords.find(x=>x.code===r.code&&x.section===r.section&&x.key===r.key);
  const {type,script,role,x,z,graphics}=a;
  const marker={...regionalMarkerAnnotation(r.code,r.section,{key:r.key,type,script,role,x,z,graphics}),type:'regional',sectionId:r.section};
  const ref=lookup(r.area,regions[r.code]);const card=regionalInteractionCandidate(marker,ref),stock=serviceStockData(card.npc);
  assert.ok(stock,r.area+' '+r.key);
  if(r.type==='stock')assert.deepEqual(stock.tiers,r.tiers);else assert.equal(stock.category,r.category);
  assert.equal(card.sourceListedStock,undefined);
  assert.deepEqual(card.gifts,[]);
 }
 const ref=lookup('Viridian City','Kanto'),r=regionalActorRecords.find(x=>x.code==='BPRE'&&x.section==='5_3'&&x.key==='object0');
 const {type,script,role,x,z,graphics,key}=r,marker={...regionalMarkerAnnotation(r.code,r.section,{key,type,script,role,x,z,graphics}),type:'regional',sectionId:r.section};
 const card=regionalInteractionCandidate(marker,ref);
 assert.deepEqual(card.gifts.map(g=>g.id),['oak-parcel']);
 assert.deepEqual(serviceStockData(card).tiers[0].items,['Poké Ball','Potion','Antidote','Parlyz Heal','Burn Heal']);
 const stale=regionalInteractionCandidate({...marker,referenceStock:false},ref);
 assert.deepEqual(stale.gifts.map(g=>g.id),['oak-parcel']);assert.equal(serviceStockData(stale),null);
 assert.equal(serviceStockData(regionalInteractionCandidate(marker,{...ref,mapInteractionLinks:{...ref.mapInteractionLinks,'5_3:object0':{...ref.mapInteractionLinks['5_3:object0'],sourceListedStock:{source:'https://example.com/false'}}}})),null);
});


test('45 more same-area item identities and floor aliases resolve without mixing original names or progress keys',()=>{
 const {regionalRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const lookup=createReferenceIndex(require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const regions={CPUE:'Sinnoh',IPKE:'Johto',BPRE:'Kanto',BPEE:'Hoenn'};
 const expected=[["BPEE","0_36","background8","Route 121","heal","Full Heal","hidden"],["BPRE","3_28","background6","Route 10","persim","Persim Berry","hidden"],["BPRE","3_28","background5","Route 10","cheri","Cheri Berry","hidden"],["BPRE","3_28","background3","Route 10","super","Super Potion","hidden"],["BPRE","3_28","background7","Route 10","nanab","Nanab Berry","hidden"],["BPEE","0_39","object6","Route 124","blue","Blue Shard","item"],["BPEE","0_39","object5","Route 124","red-surface","Red Shard","item"],["BPEE","0_39","object7","Route 124","yellow","Yellow Shard","item"],["BPRE","3_30","background3","Route 12","leftovers","Leftovers","hidden"],["BPRE","3_34","background2","Route 16","leftovers","Leftovers","hidden"],["BPEE","0_41","object4","Route 126","green-shard-2","Green Shard","item"],["BPEE","0_38","background9","Route 123","pp-up-east","PP Up","hidden"],["BPEE","0_38","object39","Route 123","pp-up-ledge","PP Up","item"],["BPEE","0_38","background10","Route 123","rare-candy","Rare Candy","hidden"],["BPEE","0_38","object42","Route 123","revival-herb","Revival Herb","item"],["BPEE","0_38","background7","Route 123","revive","Revive","hidden"],["BPEE","0_38","background4","Route 123","super-repel","Super Repel","hidden"],["BPRE","1_50","object6","Silph Co.","4f-full-heal","Full Heal","item"],["BPRE","1_50","object5","Silph Co.","4f-escape-rope","Escape Rope","item"],["BPRE","1_50","object4","Silph Co.","4f-max-revive","Max Revive","item"],["BPRE","1_51","object5","Silph Co.","5f-protein","Protein","item"],["BPRE","1_51","background0","Silph Co.","5f-elixir","Elixir","hidden"],["BPRE","1_52","object7","Silph Co.","6f-hp-up","HP Up","item"],["BPRE","1_52","object8","Silph Co.","6f-x-special","X Special","item"],["BPRE","1_53","background12","Silph Co.","7f-zinc","Zinc","hidden"],["BPRE","1_55","background17","Silph Co.","9f-calcium","Calcium","hidden"],["BPRE","1_56","object3","Silph Co.","10f-carbos","Carbos","item"],["BPRE","1_56","object5","Silph Co.","10f-rare-candy","Rare Candy","item"],["BPEE","24_53","object1","New Mauville","escape-rope-switch-puzzle-near-center-blue-switch","Escape Rope","item"],["BPEE","24_53","object3","New Mauville","full-heal-switch-puzzle-west-and-south-of-generator-green-switch","Full Heal","item"],["BPEE","24_53","object4","New Mauville","parlyz-heal-switch-puzzle-nw-corner-green-switch","Parlyz Heal","item"],["BPEE","24_53","object2","New Mauville","thunderstone-switch-puzzle-east-of-generator","Thunderstone","item"],["BPRE","1_42","object5","Rocket Game Corner","escape-rope-1","Escape Rope","item"],["BPRE","1_42","background0","Rocket Game Corner","pp-up-2","PP Up","hidden"],["BPRE","1_42","object6","Rocket Game Corner","hyper-potion-3","Hyper Potion","item"],["BPRE","1_43","object2","Rocket Game Corner","moon-stone-4","Moon Stone","item"],["BPRE","1_43","object4","Rocket Game Corner","super-potion-7","Super Potion","item"],["BPRE","1_44","background0","Rocket Game Corner","nugget-9","Nugget","hidden"],["BPRE","1_44","object2","Rocket Game Corner","rare-candy-10","Rare Candy","item"],["BPRE","1_45","object8","Rocket Game Corner","calcium-15","Calcium","item"],["BPRE","1_45","background1","Rocket Game Corner","net-ball-16","Net Ball","hidden"],["BPRE","1_45","background0","Rocket Game Corner","nest-ball-17","Nest Ball","hidden"],["BPEE","24_86","object1","Magma Hideout","rare-candy-6","Rare Candy","item"],["BPEE","24_25","object2","Aqua Hideout","nest-ball-3","Nest Ball","item"],["BPRE","1_97","background0","Mt. Ember","fire-stone-5","Fire Stone","hidden"]];
 for(const [code,section,key,area,id,name,kind] of expected){
  const r=regionalRecords.find(r=>r.code===code&&r.section===section&&r.key===key);
  const {type,role,script,x,z,graphics,originalName}=r,anchor={key,type,role,script,x,z,graphics,nativeItemName:originalName};
  const anno=regionalMarkerAnnotation(code,section,anchor),ref=lookup(area,regions[code]);
  const resolved=regionalItemCandidate({...anno,section:r.floor||area},ref);
  assert.equal(resolved.id,id);assert.equal(resolved.name,name);assert.equal(resolved.kind,kind);
  assert.equal(regionalItemCandidate({...anno,itemRefId:'other'},ref),null);
  assert.equal(regionalMarkerAnnotation(code,section,{...anchor,x:x+1}).referenceCandidate,undefined);
 }
 const shoal=regionalRecords.find(r=>r.code==='BPEE'&&r.section==='24_47'&&r.key==='object0');assert.equal(shoal,undefined);
});
test('generic Grunt markers expose only a unique scoped trainer or a roster-free role reference',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate}=require('../v5-map-npc-card.js');
 const lookup=createReferenceIndex(require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const regions={CPUE:'Sinnoh',IPKE:'Johto',BPRE:'Kanto',BPEE:'Hoenn'};
 const expected=[["IPKE","186","o4","Goldenrod Radio Tower","Team Rocket Grunt 2","npc:johto:goldenrod-radio-tower:team-rocket-grunt-2-2f"],["IPKE","186","o5","Goldenrod Radio Tower","Team Rocket Grunt (original battle reference)",null],["IPKE","186","o6","Goldenrod Radio Tower","Team Rocket Grunt 1","npc:johto:goldenrod-radio-tower:team-rocket-grunt-1-2f"],["IPKE","186","o7","Goldenrod Radio Tower","Team Rocket Grunt (original battle reference)",null],["IPKE","187","o0","Goldenrod Radio Tower","Team Rocket Grunt 1","npc:johto:goldenrod-radio-tower:team-rocket-grunt-1-3f"],["IPKE","187","o1","Goldenrod Radio Tower","Team Rocket Grunt (original battle reference)",null],["IPKE","187","o6","Goldenrod Radio Tower","Team Rocket Grunt 3","npc:johto:goldenrod-radio-tower:team-rocket-grunt-3-3f"],["IPKE","188","o1","Goldenrod Radio Tower","Team Rocket Grunt (original battle reference)",null],["CPUE","209","o0","Mt. Coronet","Galactic Grunt (original battle reference)",null],["CPUE","209","o1","Mt. Coronet","Galactic Grunt (original battle reference)",null],["CPUE","212","o6","Mt. Coronet","Galactic Grunt 4F B","npc:sinnoh:mt-coronet:galactic-grunt-4f-b"],["CPUE","212","o7","Mt. Coronet","Galactic Grunt 4F A","npc:sinnoh:mt-coronet:galactic-grunt-4f-a"],["CPUE","214","o0","Mt. Coronet","Galactic Grunt 5F A","npc:sinnoh:mt-coronet:galactic-grunt-5f-a"],["CPUE","214","o1","Mt. Coronet","Galactic Grunt 5F B","npc:sinnoh:mt-coronet:galactic-grunt-5f-b"],["CPUE","215","o0","Mt. Coronet","Galactic Grunt 6F A","npc:sinnoh:mt-coronet:galactic-grunt-6f-a"],["CPUE","312","o0","Lake Verity","Galactic Grunt 2","npc:sinnoh:lake-verity:galactic-grunt-2-area"],["CPUE","312","o1","Lake Verity","Galactic Grunt 3","npc:sinnoh:lake-verity:galactic-grunt-3-area"],["CPUE","312","o2","Lake Verity","Galactic Grunt (original battle reference)",null],["CPUE","312","o3","Lake Verity","Galactic Grunt (original battle reference)",null],["CPUE","314","o4","Lake Valor","Galactic Grunt B","npc:sinnoh:lake-valor:galactic-grunt-b"],["CPUE","314","o5","Lake Valor","Galactic Grunt A","npc:sinnoh:lake-valor:galactic-grunt-a"],["CPUE","314","o6","Lake Valor","Galactic Grunt C","npc:sinnoh:lake-valor:galactic-grunt-c"],["BPEE","24_24","object0","Aqua Hideout","Team Aqua Grunt (original battle reference)",null],["BPEE","24_24","object1","Aqua Hideout","Team Aqua Grunt (original battle reference)",null],["BPEE","24_24","object3","Aqua Hideout","Team Aqua Grunt (original battle reference)",null],["BPEE","24_24","object8","Aqua Hideout","Team Aqua Grunt (original battle reference)",null],["BPEE","24_86","object0","Magma Hideout","Team Magma Grunt (original battle reference)",null],["BPEE","24_86","object2","Magma Hideout","Team Magma Grunt (original battle reference)",null],["BPRE","1_3","object3","Mt. Moon","Team Rocket Grunt (original battle reference)",null],["BPRE","1_3","object4","Mt. Moon","Team Rocket Grunt (original battle reference)",null],["BPRE","1_3","object5","Mt. Moon","Team Rocket Grunt","npc:kanto:mt-moon:grunt-1"],["BPRE","1_3","object6","Mt. Moon","Team Rocket Grunt","npc:kanto:mt-moon:grunt-2"],["BPRE","1_42","object0","Rocket Game Corner","Team Rocket Grunt (original battle reference)",null],["BPRE","1_42","object1","Rocket Game Corner","Team Rocket Grunt (original battle reference)",null],["BPRE","1_42","object2","Rocket Game Corner","Team Rocket Grunt","npc:kanto:rocket-game-corner:team-rocket-grunt-4"],["BPRE","1_42","object3","Rocket Game Corner","Team Rocket Grunt","npc:kanto:rocket-game-corner:team-rocket-grunt-5"],["BPRE","1_42","object4","Rocket Game Corner","Team Rocket Grunt","npc:kanto:rocket-game-corner:team-rocket-grunt-6"],["BPRE","1_43","object0","Rocket Game Corner","Team Rocket Grunt","npc:kanto:rocket-game-corner:team-rocket-grunt-7"],["BPRE","1_44","object0","Rocket Game Corner","Team Rocket Grunt","npc:kanto:rocket-game-corner:team-rocket-grunt-9"],["BPRE","1_44","object1","Rocket Game Corner","Team Rocket Grunt","npc:kanto:rocket-game-corner:team-rocket-grunt-10"],["BPRE","1_45","object2","Rocket Game Corner","Team Rocket Grunt","npc:kanto:rocket-game-corner:team-rocket-grunt-11"],["BPRE","1_45","object4","Rocket Game Corner","Team Rocket Grunt (original battle reference)",null],["BPRE","1_45","object5","Rocket Game Corner","Team Rocket Grunt (original battle reference)",null],["BPRE","1_48","object0","Silph Co.","Team Rocket Grunt A","npc:kanto:silph-co:2f-team-rocket-grunt-a"],["BPRE","1_48","object2","Silph Co.","Team Rocket Grunt B","npc:kanto:silph-co:2f-team-rocket-grunt-b"],["BPRE","1_49","object0","Silph Co.","Team Rocket Grunt A","npc:kanto:silph-co:3f-team-rocket-grunt-a"],["BPRE","1_50","object0","Silph Co.","Team Rocket Grunt A","npc:kanto:silph-co:4f-team-rocket-grunt-a"],["BPRE","1_50","object1","Silph Co.","Team Rocket Grunt B","npc:kanto:silph-co:4f-team-rocket-grunt-b"],["BPRE","1_51","object0","Silph Co.","Team Rocket Grunt (original battle reference)",null],["BPRE","1_51","object4","Silph Co.","Team Rocket Grunt (original battle reference)",null],["BPRE","1_52","object0","Silph Co.","Team Rocket Grunt A","npc:kanto:silph-co:6f-team-rocket-grunt-a"],["BPRE","1_52","object9","Silph Co.","Team Rocket Grunt B","npc:kanto:silph-co:6f-team-rocket-grunt-b"],["BPRE","1_53","object2","Silph Co.","Team Rocket Grunt (original battle reference)",null],["BPRE","1_53","object3","Silph Co.","Team Rocket Grunt (original battle reference)",null],["BPRE","1_53","object4","Silph Co.","Team Rocket Grunt B","npc:kanto:silph-co:7f-team-rocket-grunt-b"],["BPRE","1_54","object0","Silph Co.","Team Rocket Grunt B","npc:kanto:silph-co:8f-team-rocket-grunt-b"],["BPRE","1_54","object1","Silph Co.","Team Rocket Grunt A","npc:kanto:silph-co:8f-team-rocket-grunt-a"],["BPRE","1_55","object1","Silph Co.","Team Rocket Grunt (original battle reference)",null],["BPRE","1_55","object3","Silph Co.","Team Rocket Grunt (original battle reference)",null],["BPRE","1_56","object2","Silph Co.","Team Rocket Grunt A","npc:kanto:silph-co:10f-team-rocket-grunt-a"],["BPRE","1_57","object3","Silph Co.","Team Rocket Grunt A","npc:kanto:silph-co:11f-team-rocket-grunt-a"],["BPRE","1_57","object5","Silph Co.","Team Rocket Grunt B","npc:kanto:silph-co:11f-team-rocket-grunt-b"],["BPRE","1_94","object1","Pokémon Tower","Team Rocket Grunt 1","npc:kanto:pokemon-tower:team-rocket-grunt-1-7f"],["BPRE","1_94","object2","Pokémon Tower","Team Rocket Grunt 2","npc:kanto:pokemon-tower:team-rocket-grunt-2-7f"],["BPRE","1_94","object3","Pokémon Tower","Team Rocket Grunt 3","npc:kanto:pokemon-tower:team-rocket-grunt-3-7f"],["BPRE","1_114","object0","Rocket Warehouse","Team Rocket Grunt","npc:kanto:rocket-warehouse:team-rocket-grunt-2"],["BPRE","1_114","object1","Rocket Warehouse","Team Rocket Grunt (original battle reference)",null],["BPRE","1_114","object4","Rocket Warehouse","Team Rocket Grunt (original battle reference)",null],["BPRE","3_56","object0","Five Isle Meadow","Team Rocket Grunt (original battle reference)",null],["BPRE","3_56","object1","Five Isle Meadow","Team Rocket Grunt (original battle reference)",null],["BPRE","3_56","object2","Five Isle Meadow","Team Rocket Grunt","npc:kanto:five-isle-meadow:grunt-3"]];
 for(const [code,section,key,area,name,id] of expected){
  const r=regionalActorRecords.find(r=>r.code===code&&r.section===section&&r.key===key);
  const {type,role,script,x,z,graphics,nativeTrainerName,nativeTrainerClass}=r;
  const anchor={key,type,role,script,x,z,graphics,nativeTrainerName,nativeTrainerClass,...(r.originalTrainerId!==undefined?{trainerId:r.originalTrainerId}:{})};
  const marker={...regionalMarkerAnnotation(code,section,anchor),type:'regional',sectionId:section};
  const ref=lookup(area,regions[code]),card=regionalInteractionCandidate(marker,ref);
  assert.ok(card);assert.equal(card.name,name);assert.deepEqual(card.gifts,[]);
  if(id){assert.equal(card.trainer.id,id);assert.equal(card.npc,undefined);}
  else{assert.equal(card.trainer,undefined);assert.equal(card.npc.kind,'Battle reference');assert.match(card.npc.role,/individual PokeMMO trainer card, roster and exact current location have not been matched/);assert.deepEqual(card.npc.itemIds,[]);assert.equal(card.npc.sourceListedStock,undefined);}
  assert.equal(regionalMarkerAnnotation(code,section,{...anchor,nativeTrainerName:'Wrong trainer'}).referenceCandidate,undefined);
  assert.equal(regionalInteractionCandidate({...marker,sectionId:'wrong'},ref),null);
 }
});

test('Guide canonical objective resolution uses unique scoped map records, never an unrelated or duplicate trainer',()=>{
 const {regionalRecords,regionalActorRecords,regionalMarkerAnnotation,records,markerAnnotation}=require('../beta-map-content-links.cjs');
 const {guideObjectiveDescriptor,guideObjectiveMarker,parseGuideObjective}=require('../v5-map-npc-card.js');
 const lookup=createReferenceIndex(require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const ref=lookup('Silph Co.','Kanto'),id='4f-full-heal',goal=JSON.stringify([ref.routeId,'items',id]);
 const d=guideObjectiveDescriptor(ref,goal);assert.ok(d);assert.equal(d.section,'1_50');assert.equal(d.key,'object6');
 const rec=regionalRecords.find(r=>r.code==='BPRE'&&r.section===d.section&&r.key===d.key);
 const {key,type,role,script,x,z,graphics,originalName}=rec;
 const m=regionalMarkerAnnotation('BPRE',d.section,{key,type,role,script,x,z,graphics,nativeItemName:originalName});
 assert.equal(guideObjectiveMarker(d,d.section,[m]),m);
 assert.equal(guideObjectiveMarker(d,'1_51',[m]),null);
 assert.equal(guideObjectiveMarker(d,d.section,[m,m]),null);
 assert.equal(guideObjectiveMarker(d,d.section,[m,{...m,script:9999}]),null);
 assert.equal(guideObjectiveDescriptor({...ref,collectibles:[...ref.collectibles,{id,identityUnknown:true}]},goal),null);
 assert.equal(guideObjectiveMarker(d,d.section,[{...m,referenceArea:'Wrong area'}]),null);
 assert.equal(guideObjectiveMarker(d,d.section,[{...m,itemRefId:'different'}]),null);
 assert.equal(guideObjectiveDescriptor(ref,JSON.stringify(['other','items',id])),null);
 assert.equal(guideObjectiveDescriptor({...ref,mapObjectiveItemLinks:[...ref.mapObjectiveItemLinks,...ref.mapObjectiveItemLinks]},goal),null);
 assert.equal(parseGuideObjective('not JSON'),null);assert.equal(parseGuideObjective(JSON.stringify([ref.routeId,'story','unknown'])),null);
 const trainer=regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='1_49'&&r.key==='object0');
 const td=guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',trainer.trainerId]));
 assert.equal(td.key,'object0');assert.equal(td.expected,'interaction');
 const ambiguous=regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='1_51'&&r.key==='object0');
 assert.ok(ambiguous.serviceKind==='battle-role');
 assert.equal(guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',ambiguous.npcId])),null);
 const u=lookup('Route 1'),i=records.find(r=>r.area==='Route 1'&&r.kind==='item');
 const ud=guideObjectiveDescriptor(u,JSON.stringify([u.routeId,'items',i.id]));
 assert.ok(ud);const um={key:i.key,type:i.type,script:i.script,...markerAnnotation(i.area,i.key,i.type,{kind:i.type,script:i.script,sprite:i.sprite,anchor:i.anchor})};
 assert.equal(guideObjectiveMarker(ud,ud.section,[um]),um);
 const momRef=lookup('Nuvema Town'),mom=records.find(r=>r.area==='Nuvema Town'&&r.id==='xtransceiver');
 const md=guideObjectiveDescriptor(momRef,JSON.stringify([momRef.routeId,'items','xtransceiver']));
 assert.equal(md.expected,'gift');
 const mm={key:mom.key,type:mom.type,script:mom.script,...markerAnnotation(mom.area,mom.key,mom.type,{kind:mom.type,script:mom.script,sprite:mom.sprite,anchor:mom.anchor})};
 assert.equal(guideObjectiveMarker(md,md.section,[mm]),mm);

 const gift=lookup('Viridian City','Kanto'),gd=guideObjectiveDescriptor(gift,JSON.stringify([gift.routeId,'items','oak-parcel']));assert.equal(gd.section,'5_3');
});


test('Unova named story battles bind to exact native actor keys while preserving existing story receipt roles',()=>{
 const {records,markerAnnotation}=require('../beta-map-content-links.cjs');
 const {guideObjectiveDescriptor,guideObjectiveMarker}=require('../v5-map-npc-card.js');
 const lookup=createReferenceIndex(require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const expected=[["Nuvema Town","391:actor:0","npc:unova:nuvema-town:cheren-first"],["Nuvema Town","391:actor:1","npc:unova:nuvema-town:bianca-first"],["Striaton City","15:actor:5","npc:unova:striaton-cheren"],["Route 10","355:actor:0","npc:unova:route-10:rival-cheren"],["Route 4","326:actor:11","npc:unova:route-4:rival-cheren"],["Accumula Town","397:actor:11","npc:unova:accumula-n"],["Nimbasa City","64:actor:4","npc:unova:nimbasa-city:n"],["Chargestone Cave","195:actor:4","npc:unova:chargestone-cave:n-fourth"],["Mistralton City","108:actor:1","npc:unova:mistralton-city:gym-leader-skyla"],["N's Castle","278:actor:0","npc:unova:n-s-castle:n"],["N's Castle","278:actor:1","npc:unova:n-s-castle:team-plasma-leader-ghetsis"]];
 for(const [area,key,id] of expected){
  const r=records.find(r=>r.area===area&&r.key===key),ref=lookup(area);assert.equal(r.trainerId,id);assert.equal(ref.mapInteractionLinks[key].trainerId,id);
  const desc=guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',id]));assert.equal(desc.key,key);
  const m={key,type:r.type,script:r.script,...markerAnnotation(area,key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})};
  assert.equal(m.referenceTrainer,true);assert.equal(guideObjectiveMarker(desc,desc.section,[m]),area==='Chargestone Cave'?null:m);
  assert.equal(markerAnnotation(area,key,r.type,{kind:r.type,script:r.script,sprite:r.sprite+1,anchor:r.anchor}).referenceTrainer,undefined);
 }
 const league=lookup('Pokémon League');
 for(const [zone,id] of [["140","npc:unova:pokemon-league:elite-four-shauntal-1"],["141","npc:unova:pokemon-league:elite-four-grimsley-3"],["143","npc:unova:pokemon-league:elite-four-caitlin"],["142","npc:unova:pokemon-league:elite-four-marshal-2"]]){const d=guideObjectiveDescriptor(league,JSON.stringify([league.routeId,'trainers',id]));assert.equal(d.section,zone);}
 assert.equal(guideObjectiveDescriptor(league,JSON.stringify([league.routeId,'trainers','npc:unova:pokemon-league:champion-alder'])),null);
 const castle=lookup("N's Castle");assert.equal(castle.mapInteractionLinks['278:actor:0'].id,'interaction:unova:n-s-castle:n-zekrom-story');assert.equal(castle.mapInteractionLinks['278:actor:1'].id,'interaction:unova:n-s-castle:ghetsis-finale');
});

test('browser-global map NPC card exposes exact Guide objective helpers',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const sandbox=vm.createContext({});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../v5-native-map-landmark-data.js'),'utf8'),sandbox);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../v5-map-wiki-reference-data.js'),'utf8'),sandbox);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../v5-map-wiki-resolver.js'),'utf8'),sandbox);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../v5-map-story-reference-data.js'),'utf8'),sandbox);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../v5-map-crossing-reference-data.js'),'utf8'),sandbox);
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../v5-map-npc-card.js'),'utf8'),sandbox);
 for(const name of ['parseGuideObjective','guideObjectiveDescriptor','guideObjectiveMarker'])assert.equal(typeof sandbox.V5MapNpcCard[name],'function');
});

test('badge observation aliases select only exact same-area trainer marker and never modify route state',()=>{
 const {guideMapObjectiveKey}=require('../v5-challenge.js');
 const {guideObjectiveDescriptor}=require('../v5-map-npc-card.js');
 const {records}=require('../beta-map-content-links.cjs'),raw=require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8');
 const lookup=createReferenceIndex(raw),routes=JSON.parse(raw.slice(raw.indexOf('const V5Routes=[')+'const V5Routes='.length,raw.lastIndexOf('];')+1));
 const expected=[['Nacrene City','nacrene-basic-badge','19:actor:0'],['Castelia City','castelia-insect-badge','29:actor:9'],['Nimbasa City','nimbasa-bolt-badge','63:actor:5'],['Driftveil City','driftveil-quake-badge','97:actor:0'],['Mistralton City','mistralton-jet-badge','108:actor:1'],['Icirrus City','icirrus-freeze-badge','114:actor:11'],['Opelucid City','opelucid-legend-badge','121:actor:4']];
 for(const [area,event,native] of expected){
  const ref=lookup(area),r=routes.find(x=>x.id===ref.routeId),before=JSON.stringify(r),source=records.find(x=>x.area===area&&x.key===native);
  const key=JSON.stringify([r.id,'guide-action',event]),goal=guideMapObjectiveKey(r,key);
  assert.equal(goal,JSON.stringify([r.id,'trainers',source.trainerId]));
  assert.equal(guideObjectiveDescriptor(ref,goal).key,native);
  assert.equal(guideMapObjectiveKey({...r,id:'other'},key),null);
  assert.equal(guideMapObjectiveKey({...r,trainers:[]},key),null);
  assert.equal(JSON.stringify(r),before);
 }
 const johto=lookup('Goldenrod City','Johto'),r=routes.find(x=>x.id===johto.routeId);
 const goal=guideMapObjectiveKey(r,JSON.stringify([r.id,'guide-action','johto-whitney-badge']));
 assert.equal(guideObjectiveDescriptor(johto,goal).section,'137');
 assert.equal(lookup('Icirrus City').mapInteractionLinks['114:actor:11'].id,'interaction:unova:icirrus-city:brycen-frost-breath');
});

test('conditional Striaton guide target requires all three exact original actors on one tile without selecting a sprite',()=>{
 const {guideObjectiveDescriptor,guideObjectiveMarker}=require('../v5-map-npc-card.js');
 const {records,markerAnnotation}=require('../beta-map-content-links.cjs'),raw=require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8');
 const lookup=createReferenceIndex(raw),ref=lookup('Striaton City'),routes=JSON.parse(raw.slice(raw.indexOf('const V5Routes=[')+'const V5Routes='.length,raw.lastIndexOf('];')+1)),r=routes.find(x=>x.id===ref.routeId);
 const {guideMapObjectiveKey}=require('../v5-challenge.js'),key=guideMapObjectiveKey(r,null,'after-gym'),desc=guideObjectiveDescriptor(ref,key);
 assert.ok(desc);assert.equal(desc.section,'7');assert.equal(desc.sharedMembers.length,3);
 const markers=records.filter(x=>x.area==='Striaton City'&&x.sharedGuideTarget).map(r=>({key:r.key,type:r.type,script:r.script,x:12.5/32,y:3.5/32,...markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})}));
 const location=guideObjectiveMarker(desc,7,markers);
 assert.deepEqual(location,{x:12.5/32,y:3.5/32,sharedGuideTarget:'striaton-one-corresponding-leader'});
 assert.equal(guideObjectiveMarker(desc,7,markers.slice(1)),null);
 assert.equal(guideObjectiveMarker(desc,7,[...markers,{...markers[0]}]),null);
 assert.equal(guideObjectiveMarker(desc,7,[{...markers[0],x:.5},...markers.slice(1)]),null);
 assert.equal(guideObjectiveMarker(desc,7,[{...markers[0],script:999},...markers.slice(1)]),null);
 assert.equal(guideObjectiveMarker(desc,8,markers),null);
 assert.equal(guideMapObjectiveKey(r,null,'initial'),null);
});

test('source-reviewed story actions point to their exact mapped NPC or destination, without changing objective evidence',()=>{
 const fs=require('node:fs'),path=require('node:path'),raw=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8');
 const routes=JSON.parse(raw.slice(raw.indexOf('const V5Routes=[')+'const V5Routes='.length,raw.lastIndexOf('];')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js');
 const {guideObjectiveDescriptor,guideObjectiveMarker,parseGuideObjective}=require('../v5-map-npc-card.js');
 const {records,regionalActorRecords,markerAnnotation,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const cases=[
 ['unova:accumula-town','accumula-center','npcs','398','398:actor:2'],
 ['unova:nacrene-city','nacrene-dark-stone','npcs','16','16:actor:13'],
 ['johto:dragon-s-den','dragon-den-trial','items','288','o0'],
 ['unova:celestial-tower','celestial-bell','npcs','342','342:actor:0'],
 ['hoenn:route-104','briney-transport','npcs','17_0','object0'],
 ['hoenn:dewford-town','hoenn-slateport-boat','npcs','0_11','object1'],
 ['hoenn:slateport-city','hoenn-shipyard','npcs','9_0','object0'],
 ['hoenn:slateport-city','slateport-goods','npcs','9_8','object0'],
 ['johto:glitter-lighthouse','lighthouse-jasmine','npcs','225','o1'],
 ['johto:glitter-lighthouse','lighthouse-medicine-delivery','npcs','225','o1'],
 ['sinnoh:canalave-city','canalave-library-meeting','npcs','40','o2'],
 ['hoenn:lilycove-city','hoenn-lilycove-center','npcs','13_6','object0'],
 ['hoenn:pacifidlog-town','hoenn-pacifidlog-center','npcs','7_0','object0'],
 ['johto:new-bark-town','elm-egg-delivery','npcs','61','o0'],
 ['johto:azalea-town','azalea-kurt','npcs','164','o0'],
 ['hoenn:granite-cave','granite-letter','items','24_10','object0'],
 ['sinnoh:sandgem-town','sinnoh-rowan-return','items','422','o0'],
 ['johto:cherrygrove-city','cherrygrove-tour','items','67','o0'],
 ['sinnoh:team-galactic-hq','sinnoh-hq-cyrus','items','308','o0'],
 ['hoenn:magma-hideout','hoenn-magma-approach','trainers','24_91','object5'],
 ['hoenn:aqua-hideout','hoenn-aqua-approach','trainers','24_25','object0'],
 ['johto:goldenrod-radio-tower','johto-basement-key','trainers','189','o2'],
 ['hoenn:petalburg-city','hoenn-petalburg-father','trainers','8_1','object0']
 ];
 for(const [area,event,kind,section,key] of cases){
  const route=routes.find(r=>r.id===area),ref=lookup(route.name,route.region),original=JSON.stringify(route);
  const step=JSON.stringify([area,'guide-action',event]),goal=C.guideMapObjectiveKey(route,step),parsed=parseGuideObjective(goal);
  assert.equal(parsed[1],kind,event);
  const d=guideObjectiveDescriptor(ref,goal);assert.equal(d.section,section,event);assert.equal(d.key,key,event);
  const code={Kanto:'BPRE',Hoenn:'BPEE',Johto:'IPKE',Sinnoh:'CPUE'}[route.region];
  let m;
  if(route.region==='Unova'){
   const r=records.find(x=>x.area===route.name&&x.key===key);
   m={key:r.key,type:r.type,script:r.script,...markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})};
  }else{
   const r=regionalActorRecords.find(x=>x.code===code&&String(x.section)===section&&x.area===route.name&&x.key===key);
   m=regionalMarkerAnnotation(code,section,{key:r.key,type:r.type,role:r.role,script:r.script,x:r.x,z:r.z,graphics:r.graphics,nativeTrainerName:r.nativeTrainerName,nativeTrainerClass:r.nativeTrainerClass,nativeItemName:r.originalName});
  }
  if(event==='elm-egg-delivery'||event==='azalea-kurt'){
   assert.equal(parsed[2],event==='elm-egg-delivery'?'interaction:johto:new-bark-town:elm':'interaction:johto:azalea-town:kurt');
   assert.equal(d.giftNpcAlias,true);
   assert.deepEqual(guideObjectiveMarker(d,section,[m]),{...m,referenceMapOnly:true},event);
   const reward=event==='elm-egg-delivery'?'elm-everstone':'fast-ball';assert.equal(guideObjectiveDescriptor(ref,JSON.stringify([area,'items',reward])).id,reward);
  }else assert.equal(guideObjectiveMarker(d,section,[m]),m,event);
  assert.equal(guideObjectiveMarker(d,section,[m,m]),null);
  assert.equal(guideObjectiveMarker(d,section,[{...m,referenceCandidate:false}]),null);
  assert.equal(C.guideMapObjectiveKey({...route,id:'wrong-area'},step),null);
  assert.equal(JSON.stringify(route),original);
  if(kind==='npcs'){
   assert.equal(guideObjectiveDescriptor({...ref,npcs:[]},goal),null);
   const np=ref.npcs.find(n=>n.id===parsed[2]);assert.equal(guideObjectiveDescriptor({...ref,npcs:[...ref.npcs,np]},goal),null);
  }
 }
 // Those story actions refer to different locations or unresolved state:
 // never substitute an actor's unrelated battle, building or item.
 for(const [area,id] of [['johto:goldenrod-city','radio-disguise']]){
  const route=routes.find(r=>r.id===area);assert.equal(C.guideMapObjectiveKey(route,JSON.stringify([area,'guide-action',id])),null);
 }
});

test('ten reviewed crossing objectives bind exact original destination doors, not other same-area portals',()=>{
 const fs=require('node:fs'),path=require('node:path'),raw=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8');
 const routes=JSON.parse(raw.slice(raw.indexOf('const V5Routes=[')+'const V5Routes='.length,raw.lastIndexOf('];')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js');
 const {guideObjectiveDescriptor,guideObjectiveMarker,guideWarpMarker}=require('../v5-map-npc-card.js');
 const rows=[
 ['kanto:viridian-forest','kanto-forest-north','1_0','w2','15_3'],
 ['kanto:rock-tunnel','kanto-rock-tunnel-cross','1_81','w5','3_28'],
 ['kanto:seafoam-islands','kanto-seafoam-cross','1_83','w3','3_38'],
 ['kanto:victory-road','kanto-victory-road-cross','1_40','w6','3_42'],
 ['hoenn:fiery-path','hoenn-fiery-cross','24_14','w1','0_27'],
 ['hoenn:victory-road','hoenn-victory-cross','24_43','w1','0_8'],
 ['sinnoh:ravaged-path','sinnoh-ravaged-cross','254','w1','346'],
 ['sinnoh:eterna-forest','sinnoh-forest-cross','203','w2','349'],
 ['sinnoh:mt-coronet','sinnoh-north-coronet-cross','217','w1','383'],
 ['sinnoh:victory-road','sinnoh-victory-cross','244','w8','172']
 ];
 for(const [area,id,section,key,target] of rows){
  const r=routes.find(x=>x.id===area),ref=lookup(r.name,r.region),goal=C.guideMapObjectiveKey(r,JSON.stringify([area,'guide-action',id]));
  assert.equal(goal,JSON.stringify([area,'exits',id]));
  const d=guideObjectiveDescriptor(ref,goal);assert.equal(d.section,section);assert.equal(d.key,key);assert.equal(d.target,target);
  assert.deepEqual(d.reciprocal.arrival,[d.goal.x,d.goal.z]);assert.deepEqual(d.goal.arrival,[d.reciprocal.x,d.reciprocal.z]);
  assert.equal(String(d.reciprocal.target),section);
  assert.equal(guideObjectiveMarker(d,section,[d.goal]),d.goal);
  assert.equal(guideWarpMarker(d.reciprocal,[d.reciprocal]),d.reciprocal);
  for(const mutated of [{...d.goal,x:d.goal.x+1},{...d.goal,target:'other'},{...d.goal,status:'unresolved'},{...d.goal,arrival:[0,0]}])assert.equal(guideObjectiveMarker(d,section,[mutated]),null);
  assert.equal(guideObjectiveMarker(d,section,[d.goal,d.goal]),null);
  assert.equal(guideObjectiveMarker(d,'wrong-floor',[d.goal]),null);
  assert.equal(guideObjectiveDescriptor({...ref,area:'Wrong'},goal),null);
 }
 // Conditional summit destinations and unsupported maps remain unpinned.
 const mt=routes.find(r=>r.id==='sinnoh:mt-coronet');
 assert.equal(C.guideMapObjectiveKey(mt,JSON.stringify([mt.id,'guide-action','sinnoh-coronet-summit'])),JSON.stringify([mt.id,'rooms','sinnoh-coronet-summit']));
});

test('opening and later Unova dialogue targets distinguish separate scenes and exact native actor records',()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8');
 const routes=JSON.parse(raw.slice(raw.indexOf('const V5Routes=[')+'const V5Routes='.length,raw.lastIndexOf('];')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js');
 const {guideObjectiveDescriptor,guideObjectiveMarker}=require('../v5-map-npc-card.js'),{records,markerAnnotation}=require('../beta-map-content-links.cjs');
 const cases=[['Nuvema Town','nuvema-bianca-house','392:actor:2'],['Nuvema Town','nuvema-cheren-lab','389:actor:4'],['Route 1','route1-bianca-check','317:actor:4'],['Wellspring Cave','wellspring-rescue','324:actor:0'],['Opelucid City','opelucid-dialogue','123:actor:0'],['Dragonspiral Tower','dragonspiral-n','213:actor:2']];
 for(const [area,event,key] of cases){
  const ref=lookup(area),r=routes.find(x=>x.id===ref.routeId),n=records.find(x=>x.area===area&&x.key===key);
  const goal=C.guideMapObjectiveKey(r,JSON.stringify([r.id,'guide-action',event]));
  assert.equal(goal,JSON.stringify([r.id,'npcs',n.id]));const desc=guideObjectiveDescriptor(ref,goal);assert.equal(desc.key,key);
  const marker={key:n.key,type:n.type,script:n.script,...markerAnnotation(n.area,n.key,n.type,{kind:n.type,script:n.script,sprite:n.sprite,anchor:n.anchor})};
  assert.equal(guideObjectiveMarker(desc,desc.section,[marker]),marker);
  assert.equal(guideObjectiveMarker(desc,desc.section,[{...marker,key:'unrelated-scene'}]),null);
  assert.equal(ref.npcs.find(x=>x.id===n.id).itemIds.length,0);
 }
 const iris=lookup('Opelucid City');assert.equal(iris.mapInteractionLinks['123:actor:1'].id,'interaction:unova:opelucid-city:iris-house-dialogue');
 const home=routes.find(r=>r.id==='unova:nuvema-town');
 assert.equal(C.guideMapObjectiveKey(home,JSON.stringify([home.id,'guide-action','nuvema-starter'])),null);
});

test('Guide map shows only the next real League attempt opponent, not a win or a reset',()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8');
 const routes=JSON.parse(raw.slice(raw.indexOf('const V5Routes=[')+'const V5Routes='.length,raw.lastIndexOf('];')+1)),C=require('../v5-challenge.js'),lookup=createReferenceIndex(raw);
 const {guideObjectiveDescriptor}=require('../v5-map-npc-card.js'),route=routes.find(r=>r.id==='unova:pokemon-league');
 for(const [id,section] of [['npc:unova:pokemon-league:elite-four-shauntal-1','140'],['npc:unova:pokemon-league:elite-four-grimsley-3','141'],['npc:unova:pokemon-league:elite-four-marshal-2','142'],['npc:unova:pokemon-league:elite-four-caitlin','143']]){
  const key=JSON.stringify([route.id,'trainers',id]),target={keys:[key],done:false,leagueEvent:{kind:'victory',opponent:id}};
  assert.equal(C.guideMapStepKey(route,target),key);assert.equal(guideObjectiveDescriptor(lookup(route.name),key).section,section);
  assert.equal(C.guideMapStepKey(route,{...target,done:true}),null);
  assert.equal(C.guideMapStepKey(route,{...target,leagueEvent:{kind:'start',opponent:null}}),null);
  assert.equal(C.guideMapStepKey(route,{...target,leagueEvent:{kind:'victory',opponent:'other'}}),null);
 }
});

test('additional original Unova pickups retain their exact source item scope and field requirements',()=>{
 const {records,markerAnnotation}=require('../beta-map-content-links.cjs'),{guideObjectiveDescriptor,guideObjectiveMarker}=require('../v5-map-npc-card.js');
 const cases=[['Route 11','protector','365:actor:6',['Surf','Waterfall']],['Route 15','venoshock','378:actor:8',['Strength']],['Route 16','payback','383:actor:9',['Strength']],['Dragonspiral Tower','heart','206:interactable:0',['Surf']],['Dragonspiral Tower','embargo','206:actor:7',['Surf']],['Relic Castle','elixir-5','161:interactable:0',null],['Nacrene City','revive','16:interactable:0',[]]];
 for(const [area,id,key,requires] of cases){
  const r=ref(area),row=records.find(x=>x.area===area&&x.key===key);assert.equal(row.id,id);
  const item=r.collectibles.find(i=>i.id===id);if(requires!==null)assert.deepEqual(item.requires,requires);
  const m={type:row.type,key:row.key,script:row.script,...markerAnnotation(row.area,row.key,row.type,{kind:row.type,script:row.script,sprite:row.sprite,anchor:row.anchor})};
  const d=guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'items',id]));assert.equal(d.key,key);assert.equal(guideObjectiveMarker(d,d.section,[m]),m);
 }
 // Source-listed but no reviewed renderable interior: leave P2 unpinned.
 assert.ok(!records.some(r=>r.area==='P2 Laboratory'&&r.id==='dubious-disc-area-inside-laboratory'));
});

test('remaining named trainer aliases and two adjacent paired actors keep one canonical battle card',()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(raw);
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs'),{regionalInteractionCandidate,guideObjectiveDescriptor}=require('../v5-map-npc-card.js');
 const cases=[['IPKE','Johto','Team Rocket HQ','249','o1','npc:johto:team-rocket-hq:b3f-scientist-ross'],['CPUE','Sinnoh','Fuego Ironworks','205','o7','npc:sinnoh:fuego-ironworks:worker-conrad'],['BPRE','Kanto','S.S. Anne','1_9','object0','npc:kanto:s-s-anne:sailor-trevor-15'],['BPEE','Hoenn','Abandoned Ship','24_55','object1','npc:hoenn:abandoned-ship:tuber-charlie']];
 for(const [code,region,area,section,key,id] of cases){
  const r=regionalActorRecords.find(x=>x.code===code&&x.section===section&&x.key===key),ref=lookup(area,region);
  assert.equal(r.trainerId,id);assert.equal(guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',id])).key,key);
 }
 for(const [region,area,id] of [['Hoenn','Route 107','npc:hoenn:route-107:sis-and-bro-lisa-and-ray'],['Hoenn','Route 131','npc:hoenn:route-131:sis-and-bro-reli-ian'],['Kanto','Route 19','npc:kanto:route-19:sis-and-bro-lia-luc'],['Kanto','Route 21','npc:kanto:route-21:sis-and-bro-lil-ian']]){
  const ref=lookup(area,region),rows=regionalActorRecords.filter(x=>x.area===area&&x.trainerId===id);
  assert.equal(rows.length,2);assert.equal(Math.abs(rows[0].x-rows[1].x)+Math.abs(rows[0].z-rows[1].z),1);
  for(const r of rows){
   const m=regionalMarkerAnnotation(r.code,r.section,{type:r.type,key:r.key,script:r.script,role:r.role,x:r.x,z:r.z,graphics:r.graphics,nativeTrainerName:r.nativeTrainerName,nativeTrainerClass:r.nativeTrainerClass});
   assert.equal(regionalInteractionCandidate({...m,type:'regional',sectionId:r.section},ref).trainer.id,id);
  }
  assert.equal(ref.trainers.filter(t=>t.id===id).length,1);
  const scene=guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',id]));assert.equal(scene.kind,'rooms');assert.equal(scene.pairTrainerId,id);assert.equal(require('../v5-map-npc-card.js').guideObjectiveMarker(scene,scene.section,[]),null);
 }
 const interviewers=regionalActorRecords.filter(x=>x.trainerId==='npc:hoenn:route-111:interviewer-gabby-and-ty');
 assert.equal(interviewers.length,6);assert.equal(new Set(interviewers.map(x=>x.x+','+x.z)).size,2);
 assert.equal(guideObjectiveDescriptor(lookup('Route 111','Hoenn'),JSON.stringify(['hoenn:route-111','trainers','npc:hoenn:route-111:interviewer-gabby-and-ty'])),null);
});

test('native Clyde roles and story gym battle rewards remain attached only to their exact selected marker',()=>{
 const {records}=require('../beta-map-content-links.cjs');
 for(const [area,key] of [['Nacrene City','18:actor:1'],['Mistralton City','108:actor:0'],['Driftveil City','98:actor:1'],['Castelia City','29:actor:10']]){
  const r=ref(area),x=records.find(y=>y.key===key);assert.equal(x.sprite,187);assert.equal(r.mapInteractionLinks[key].id,'interaction:'+r.routeId+':gym-guide-water');
  assert.match(r.npcs.find(n=>n.id===x.id).role,/Fresh Water/);assert.equal(r.mapInteractionLinks[key].trainerId,undefined);
 }
 for(const [area,key,ending,reward] of [['Nacrene City','19:actor:0','lenora-retaliate','Retaliate'],['Castelia City','29:actor:9','burgh-struggle-bug','Struggle Bug'],['Nimbasa City','63:actor:5','elesa-volt-switch','Volt Switch'],['Mistralton City','108:actor:1','skyla-acrobatics','Acrobatics'],['Opelucid City','121:actor:4','iris-dragon-tail','Dragon Tail']]){
  const r=ref(area),m=r.mapInteractionLinks[key],actor=records.find(x=>x.key===key);assert.equal(m.id,'interaction:'+r.routeId+':'+ending);assert.equal(m.trainerId,actor.trainerId);
  assert.match(r.npcs.find(n=>n.id===m.id).role,new RegExp(reward));
 }
 const striaton=ref('Striaton City');for(const k of ['7:actor:1','7:actor:2','7:actor:3'])assert.equal(striaton.mapInteractionLinks[k].id,'interaction:unova:striaton-city:first-gym-work-up');
 const dragon=ref('Dragonspiral Tower');assert.equal(dragon.mapInteractionLinks['213:actor:2'].id,'interaction:unova:dragonspiral-tower:n-roof-dialogue');assert.equal(dragon.npcs.filter(x=>x.id.endsWith('n-summit-scene')).length,0);
});

test('hosted Nuvema catalog retains actual reciprocal stair keys so both reference paths render',async()=>{
 const {buildCatalog}=require('../beta-map-catalog.cjs'),{deflateRawSync}=require('node:zlib');
 const fs=require('node:fs'),html=fs.readFileSync(require('node:path').join(__dirname,'../unova-local-review.html'),'utf8');
 const code=html.slice(html.indexOf(' function homeReference('),html.indexOf(' function guideEntryIndex('));
 const home=new Function(code+';return homeReference')();
 const zones=[390,391].map(zone=>({zone,name:'Nuvema Town',regional:[]}));
 const makeWarp=(zone,id,target_zone,target_warp,anchor)=>({zone,id,target_zone,target_warp,anchor,width:1,height:1,reciprocal:true});
 const a=makeWarp(390,1,391,0,[0,0,2,2]),b=makeWarp(391,0,390,1,[0,0,9,2]);
 const mom={kind:'actor',id:0,script:2,sprite:147,anchor:[0,0,6,5],conditional:false};
 const data={zoneDirectory:zones,matrices:{},interiorArtwork:{zones:{390:{'0_0':{path:'floor.png'}},391:{'0_0':{path:'floor.png'}}}},nativeEntities:{zones:{390:['390:actor:0']},records:{'390:actor:0':mom}},nativeWarps:{records:{'390:1':a,'391:0':b}}};
 async function build(){const raw=Buffer.from('const D='+JSON.stringify(data)+';const $=id=>document.getElementById(id);');return buildCatalog({viewer:{data:deflateRawSync(raw),plainBytes:raw.length},manifest:{'floor.png':0}})}
 const catalog=await build(),views=catalog.areas[0].views,ground=views.find(v=>v.zone===390),bed=views.find(v=>v.zone===391);
 assert.equal(ground.markers.find(m=>m.key==='390:1').arrivalKey,'391:0');
 assert.equal(bed.markers.find(m=>m.key==='391:0').arrivalKey,'390:1');
 assert.equal(home(catalog.version,'Nuvema Town','mom',bed,views).points,'6.5,5.5 8.5,5.5 8.5,3.5 9.5,3.5 9.5,2.5');
 assert.equal(home(catalog.version,'Nuvema Town','mom',ground,views).points,'2.5,2.5 2.5,4.5 5.5,4.5 5.5,5.5');
 b.target_warp=3;
 const wrong=await build(),wrongViews=wrong.areas[0].views,wrongBed=wrongViews.find(v=>v.zone===391);
 assert.equal(wrongBed.markers.find(m=>m.key==='391:0').arrivalKey,undefined);
 assert.equal(home(wrong.version,'Nuvema Town','mom',wrongBed,wrongViews),null);
});

test('Unova mesh references require exact adjacent edges and source-linked native endpoints',()=>{
 const {referenceWalks}=require('../beta-map-catalog.cjs');
 const a={key:'a',type:'actor',referenceCandidate:true,referenceKind:'item',itemRefId:'a',nativeItemName:'Potion',x:.5/32,y:1.5/32};
 const b={key:'b',type:'interactable',referenceCandidate:true,referenceKind:'hidden',itemRefId:'b',nativeItemName:'Ether',x:4.5/32,y:2.5/32};
 const v={kind:'native',zone:1,w:1,h:1,origin:[0,0],cells:[{x:0,y:0,size:1}],markers:[a,b]};
 const d={interiorNavigation:{zones:{1:{cells:{'0_0':5}}},models:{5:{points:{33:0,34:0,66:0,67:0},edges:[[33,34],[34,66],[66,67]]}}}};
 const expected=[{from:'a',to:'b',points:[[1.5,1.5],[2.5,1.5],[2.5,2.5],[3.5,2.5]]}];
 assert.deepEqual(referenceWalks(d,v),expected);
 assert.deepEqual(referenceWalks(d,{...v,markers:[a,b,{type:'actor',key:'blocking',x:2.5/32,y:1.5/32}]}),[]);
 // Unknown occupied tiles must not be dropped by mesh production and then
 // treated as clear by the Guide. Neither layer may fabricate this corridor.
 const R=require('../v5-guide-arrival-references.js');
 for(const marker of [null,{type:'actor',key:'invalid',x:'unknown',y:1.5/32},
  {type:'actor',key:'invalid',x:2/32,y:1.5/32},
  {type:'warp',key:'invalid',x:4.5/32,y:1.5/32,footprint:null},
  {type:'warp',key:'invalid',x:4.5/32,y:1.5/32,footprint:[0,2]},
  {type:'warp',key:'invalid',x:4.5/32,y:1.5/32,footprint:[1,33]}]){
  const stale={...v,markers:[a,b,marker],referenceWalks:expected};
  assert.deepEqual(referenceWalks(d,stale),[]);
  assert.equal(R.meshSegment(stale,a,b),null);
 }
 assert.deepEqual(R.meshSegment({...v,referenceWalks:expected},a,b)?.points,'1.5,1.5 2.5,1.5 2.5,2.5 3.5,2.5');

 assert.deepEqual(referenceWalks(d,{...v,markers:[{...a,referenceCandidate:false},b]}),[]);
 assert.deepEqual(referenceWalks(d,{...v,markers:[a,{...b,x:.5/32,y:1.5/32}]}),[]);
 assert.deepEqual(referenceWalks(d,{...v,kind:'diagnostic'}),[]);
 d.interiorNavigation.models[5].points[66]=1;assert.deepEqual(referenceWalks(d,v),[]);
 d.interiorNavigation.models[5].points[66]=0;d.interiorNavigation.models[5].edges=[[33,66],[66,67]];assert.deepEqual(referenceWalks(d,v),[]);
});
test('Unova mesh reference crosses chunks only on explicit same-elevation source seams',()=>{
 const {referenceWalks}=require('../beta-map-catalog.cjs');
 const a={key:'a',type:'actor',referenceCandidate:true,referenceKind:'item',itemRefId:'a',nativeItemName:'Potion',x:29.5/32,y:1.5/32};
 const b={...a,key:'b',itemRefId:'b',x:34.5/32};
 const v={kind:'native',zone:4,matrix:'0',w:2,h:1,origin:[4,5],cells:[{x:0,y:0,size:1},{x:1,y:0,size:1}],markers:[a,b]};
 const d={candidateNavigation:{cells:{'0_4_5':{zone:4,model:1,status:'mesh-supported candidate'},'0_5_5':{zone:4,model:2,status:'mesh-supported candidate'}},models:{1:{points:{62:0,63:0},edges:[[62,63]]},2:{points:{32:0,33:0},edges:[[32,33]]}},seams:[['0_4_5',63,'0_5_5',32]]}};
 assert.deepEqual(referenceWalks(d,v),[{from:'a',to:'b',points:[[30.5,1.5],[31.5,1.5],[32.5,1.5],[33.5,1.5]]}]);
 d.candidateNavigation.seams=[];assert.deepEqual(referenceWalks(d,v),[]);
 d.candidateNavigation.seams=[['0_4_5',63,'0_5_5',32]];d.candidateNavigation.models[2].points[32]=1;assert.deepEqual(referenceWalks(d,v),[]);
 d.candidateNavigation.models[2].points[32]=0;d.candidateNavigation.cells['0_5_5'].zone=8;assert.deepEqual(referenceWalks(d,v),[]);
});
test('Unova mesh portal segments accept only catalog-authorized door keys, never door-to-door guesses',()=>{
 const {referenceWalks}=require('../beta-map-catalog.cjs');
 const item={key:'pickup',type:'actor',referenceCandidate:true,referenceKind:'item',itemRefId:'item',nativeItemName:'Potion',x:.5/32,y:1.5/32};
 const door={key:'door',type:'warp',x:4.5/32,y:2.5/32};
 const v={kind:'native',zone:1,w:1,h:1,origin:[0,0],cells:[{x:0,y:0,size:1}],markers:[item,door]};
 const d={interiorNavigation:{zones:{1:{cells:{'0_0':5}}},models:{5:{points:{33:0,34:0,66:0,67:0},edges:[[33,34],[34,66],[66,67]]}}}};
 assert.deepEqual(referenceWalks(d,v),[]);
 assert.deepEqual(referenceWalks(d,v,new Set(['wrong'])),[]);
 assert.deepEqual(referenceWalks(d,v,new Set(['door'])),[{from:'pickup',to:'door',points:[[1.5,1.5],[2.5,1.5],[2.5,2.5],[3.5,2.5]]}]);
 assert.deepEqual(referenceWalks(d,{...v,markers:[{...item,type:'warp'},door]},new Set(['pickup','door'])),[]);
 assert.deepEqual(referenceWalks(d,{...v,markers:[{...item,referenceMapOnly:true},door]},new Set(['door'])),[]);
});
test('PokeMMO source register exposes only scoped area references, not fabricated tile markers',async()=>{
 const {buildCatalog,areaFeatureReferences}=require('../beta-map-catalog.cjs'),{deflateRawSync}=require('node:zlib');
 const record={id:'meloetta',area:'Anville Town',feature:'Meloetta legendary raid',kind:'Raid den',note:'Exact interaction tile not verified.',placement:'area only',historical:false,zoneCandidates:[418],sources:['https://forums.pokemmo.com/index.php?/topic/194932-changelog-xmas-2025/'],tile:[3,4],model:12};
 const past={...record,id:'old',feature:'Past event',historical:true};
 const other={...record,id:'other',area:'Other Town'};
 const shared={...record,id:'center-tutor',area:'Unova Pokémon Centers',feature:'Move tutor',kind:'Service',zoneCandidates:[1]};
 const d={pokemmoOverlayReview:{schema:'pokemmo-overlay-review-v1',records:[record,past,other,shared,{...record,id:'unsafe',sources:['javascript:alert(1)']},{...record,id:'duplicate'},{...record,id:'duplicate'}]},zoneDirectory:[{zone:418,name:'Anville Town',anville:true,regional:[]}],matrices:{},pokemmoOverlay:{areas:{anville:{image:'town.png'}}},overlayChunkRecovery:{review:{zones:{418:{cells:{'0_0':{chunk:[0,0],markers:[{id:'anville-den-stair-bottom',kind:'footage-registration',label:'Raid den staircase bottom',tile:[44,16],note:'Registered approach; actual interaction tile unverified.'}]}}}}}}};
 const raw=Buffer.from('const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);'),cat=await buildCatalog({viewer:{data:deflateRawSync(raw),plainBytes:raw.length},manifest:{'town.png':0}}),area=cat.areas[0];
 assert.deepEqual(area.features.map(f=>f.id),['meloetta','old']);
 assert.equal(area.features[1].historical,true);assert.equal(area.features[0].tile,undefined);assert.equal(area.features[0].model,undefined);
 assert.equal(area.views[0].markers.length,1);assert.equal(area.views[0].markers[0].featureId,'meloetta');assert.match(area.views[0].markers[0].featureNote,/interaction tile unverified/);
 assert.deepEqual(areaFeatureReferences(d,{name:'Black City',views:[{zone:1}]}).map(f=>f.id),['center-tutor']);
 assert.deepEqual(areaFeatureReferences(d,{name:'Anville Town',views:[{zone:1}]}).map(f=>f.id),['center-tutor']); // regional service only, no unrelated raid
 assert.deepEqual(areaFeatureReferences(d,{name:'Other Town',views:[{zone:99}]}),[]);
});
test('remaining source-supported Safari and Granite Cave pickups stay distinct without changing legacy completion IDs',()=>{
 const {regionalRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs'),{regionalItemCandidate,guideObjectiveDescriptor}=require('../v5-map-npc-card.js');
 const fullRef=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const check=(code,section,key,area,region,id)=>{
  const r=regionalRecords.find(r=>r.code===code&&r.section===section&&r.key===key),m=regionalMarkerAnnotation(code,section,{key,type:r.type,script:r.script,role:r.role,x:r.x,z:r.z,graphics:r.graphics,nativeItemName:r.originalName});
  const a=fullRef(area,region),item=regionalItemCandidate(m,a);assert.equal(item.id,id);assert.equal(guideObjectiveDescriptor(a,JSON.stringify([a.routeId,'items',id])).key,key);return item;
 };
 assert.equal(check('BPEE','24_9','background0','Granite Cave','Hoenn','everstone-b2f').location,'Rock near Rare Candy');
 const central=check('BPEE','24_9','background1','Granite Cave','Hoenn','everstone-b1f');
 assert.equal(central.floor,'B2F');assert.match(central.note,/wiki labels it B1F/);
 assert.equal(check('BPRE','1_64','object0','Safari Zone','Kanto','max-potion-4').location,'East sector, left side');
 assert.equal(regionalRecords.some(r=>r.code==='BPRE'&&r.section==='1_66'&&r.id==='max-potion-4'),false);
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),actual=JSON.parse(source.slice(source.indexOf('['),source.lastIndexOf(']')+1)).find(r=>r.id==='hoenn:granite-cave');
 assert.deepEqual(actual,require('../routes/hoenn-granite-cave.json'));
});
test('six Unova maps expose twenty added item associations, correct Timer Ball, and omit reported absent originals',()=>{
 const {records,markerAnnotation}=require('../beta-map-content-links.cjs'),{guideObjectiveDescriptor,guideObjectiveMarker}=require('../v5-map-npc-card.js');
 const expected={'Route 3':['full-heal','awakening','hp-up','ether'],'Wellspring Cave':['full-heal'],'Dreamyard':['east-defend','stairs-heal','south-potion'],'Pinwheel Forest':['net','ether1','antidote1','mushroom1','seed','silver','super3','pin'],'Chargestone Cave':['parlyz-1','hyper-1','iron','timer'],'Twist Mountain':['metal']};
 for(const [area,ids] of Object.entries(expected)){
  const r=ref(area);
  for(const id of ids){
   const row=records.find(x=>x.area===area&&x.id===id);assert(row,area+' '+id);
   const key=JSON.stringify([r.routeId,'items',id]),desc=guideObjectiveDescriptor(r,key);assert(desc,area+' '+id);
   assert.equal(desc.key,row.key);
   const marker={key:row.key,type:row.type,kind:row.type,script:row.script,sprite:row.sprite,anchor:row.anchor};
   Object.assign(marker,markerAnnotation(area,row.key,row.type,marker));
   assert.equal(guideObjectiveMarker(desc,desc.section,[marker])?.key,row.key);
   assert(row.originalItemSource.startsWith('https://theroutepedia.com/pokemon-'));
  }
 }
 const old={'Pinwheel Forest':['ether2','candy'],'Twist Mountain':['stardust-main','rare']};
 for(const [area,ids] of Object.entries(old)){
  const r=ref(area);
  for(const id of ids){
   const key=JSON.stringify([r.routeId,'items',id]);
   assert(![...r.collectibles,...r.gifts].some(x=>x.id===id),key);
   assert(!r.mapObjectiveItemLinks.some(x=>x.id===id),key);
   assert.equal(guideObjectiveDescriptor(r,key),null,key);
  }
 }
 const disputed={'Pinwheel Forest':['pecha-irene','pecha-miguel'],'Route 3':['oran-berry'],'Nacrene City':['cheri'],'Driftveil City':['sitrus']};
 for(const [area,ids] of Object.entries(disputed)){
  const raw=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1)),r=routes.find(r=>r.region==='Unova'&&r.name===area);for(const id of ids){const item=r.items.find(x=>x.id===id);assert(item,area+' '+id);assert.equal(item.reportedUnavailable,undefined);assert.equal(item.availabilityDisputed,true);assert.match(item.availabilityNote,/April 2026 PokeMMO player review/);}
 }
 assert.equal(ref('Pinwheel Forest').collectibles.some(x=>x.id==='ether1'),true);
 assert.equal(ref('Dreamyard').collectibles.find(x=>x.id==='south-potion').name,'Dream Ball');
 assert.equal(ref('Twist Mountain').collectibles.find(x=>x.id==='metal').name,'Super Repel');
 assert.equal(records.find(r=>r.area==='Chargestone Cave'&&r.id==='timer').key,'196:actor:9');
 assert.equal(records.some(r=>r.area==='Chargestone Cave'&&r.id==='thunder'),false,'Original Thunder Stone anchor is outside rendered artwork; do not mark it on Timer Ball');
 assert.equal(records.some(r=>r.area==='Twist Mountain'&&['revive','ether'].includes(r.id)),false,'Original anchors not in rendered artwork');
 assert.equal(ref.collectibles('Pinwheel Forest').items.filter(x=>x.name==='Ether').length,1);
});
test('seventeen newly reviewed Unova pickups resolve exact distinct source associations while preserving old objective IDs',()=>{
 const {records,markerAnnotation}=require('../beta-map-content-links.cjs'),{guideObjectiveDescriptor,guideObjectiveMarker}=require('../v5-map-npc-card.js');
 const expected={'Route 2':{'east-potion':'319:actor:13','east-ball':'319:actor:7','northwest-ball':'319:actor:12','northwest-potion':'319:actor:6'},'Cold Storage':{'dive':'191:interactable:0'},'Relic Castle':{'revive-8':'163:actor:1'},'Icirrus City':{'great':'113:interactable:9','timer':'113:interactable:10'},'Mistralton City':{'parlyz':'107:interactable:3','repel':'107:interactable:4'},'Route 12':{'big-mushroom':'368:interactable:5'},'Route 5':{'hyper':'329:actor:2','ball':'329:actor:16'},'Undella Bay':{'stardust':'240:interactable:0'},'Abundant Shrine':{'tm-ally-switch-1':'376:actor:7'},'Giant Chasm':{'cave-star-piece-2':'231:actor:4','cave-star-piece-3':'231:actor:5'}};
 const seen=new Set();
 for(const [area,ids] of Object.entries(expected)){
  const r=ref(area);assert(r,area);
  for(const [id,key] of Object.entries(ids)){
   const rows=records.filter(x=>x.area===area&&x.id===id);
   assert.equal(rows.length,1,area+' '+id);const row=rows[0];assert.equal(row.key,key);
   assert(!seen.has(key));seen.add(key);
   const desc=guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'items',id]));
   assert(desc,area+' '+id);assert.equal(desc.key,key);
   const marker={key,type:row.type,kind:row.type,script:row.script,sprite:row.sprite,anchor:row.anchor};
   Object.assign(marker,markerAnnotation(area,key,row.type,marker));
   assert.equal(guideObjectiveMarker(desc,desc.section,[marker])?.key,key);
   assert(row.evidence&&row.originalItemSource&&row.originalName&&row.source,key);
  }
 }
 assert.equal(seen.size,17);
 const c=ref('Cold Storage').collectibles.find(v=>v.id==='dive');assert.match(c.location,/East dark grass/);
 const r5=ref('Route 5').collectibles;
 assert.equal(r5.find(v=>v.id==='hyper').name,'Super Potion');
 assert.equal(r5.find(v=>v.id==='ball').kind,'item');
 const g=ref('Giant Chasm').collectibles;
 assert.equal(g.find(v=>v.id==='cave-star-piece-2').name,'Stardust');assert.equal(g.find(v=>v.id==='cave-star-piece-3').name,'Stardust');
 assert.equal(g.find(v=>v.id==='cave-star-piece-5').name,'Star Piece');
 for(const [area,ids] of [['Village Bridge',['calcium','great-ball','hp-up','full-restore']],['P2 Laboratory',['dubious-disc-area-inside-laboratory']]]){
  for(const id of ids){assert(!records.some(x=>x.area===area&&x.id===id),area+' '+id)}
 }
 const raw=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8');
 const routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1));
 for(const area of ['cold-storage','route-5','giant-chasm'])assert.deepEqual(routes.find(x=>x.id==='unova:'+area),require('../routes/unova-'+area+'.json'));
});
test('Johto Apricorn trees use separate native interaction anchors and repeatable harvests without invented Route 26 pin',()=>{
 const {regionalRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs'),{regionalItemCandidate,guideObjectiveDescriptor}=require('../v5-map-npc-card.js');
 const fs=require('node:fs'),path=require('node:path'),bundle=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(bundle),routes=JSON.parse(bundle.slice(bundle.indexOf('['),bundle.lastIndexOf(']')+1));
 const expected={'Route 29':{'green-apricorn':'o9'},'Route 30':{'green-apricorn':'o11','pink-apricorn':'o12'},'Route 31':{'black-apricorn':'o8'},'Violet City':{'yellow-apricorn':'o8'},'Route 33':{'black':'o2','pink':'o1'},'Azalea Town':{'white-apricorn':'o10'},'Route 36':{'blu':'o7'},'Route 35':{'apricorn':'o11'},'Route 37':{'red':'o4','blue':'o5','black':'o6'},'Route 39':{'apricorn':'o9'},'Route 38':{'white':'o5'},'Route 46':{'green':'o3','yellow':'o4'}};
 for(const [area,ids] of Object.entries(expected))for(const [id,key] of Object.entries(ids)){
  const rows=regionalRecords.filter(r=>r.code==='IPKE'&&r.area===area&&r.id===id);assert.equal(rows.length,1);
  const r=rows[0];assert.equal(r.key,key);assert.equal(r.role,'Apricorn tree interaction');
  const {type,script,x,z,role,graphics}=r,m={key,type,script,x,z,role,graphics};
  const ref=lookup(area,'Johto'),anno=regionalMarkerAnnotation('IPKE',r.section,m);
  const item=regionalItemCandidate(anno,ref);
  assert.equal(item.id,id);assert.equal(item.repeat,'Daily');assert.match(item.note,/healing-center visit/);
  assert.equal(guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id])).key,key);
  assert.equal(regionalMarkerAnnotation('IPKE',r.section,{...m,x:x+1}).referenceCandidate,undefined);
 }
 const allTrees=routes.filter(r=>r.region==='Johto').flatMap(r=>r.items.filter(i=>/^(Grn|Pnk|Red|Blu|Wht|Ylw|Blk) Apricorn$/.test(i.name)));
 assert.equal(allTrees.length,24);assert.equal(allTrees.filter(i=>i.repeat==='Daily').length,23);assert.equal(allTrees.filter(i=>i.repeat==='Source-listed repeatable').length,1);
 assert.equal(regionalRecords.filter(r=>r.code==='IPKE'&&r.role==='Apricorn tree interaction').length,23);
 assert.equal(regionalRecords.some(r=>r.code==='IPKE'&&r.area==='Route 26'&&r.id==='blu-apricorn'),false);
 assert.deepEqual(lookup('Route 35','Johto').collectibles.find(x=>x.id==='apricorn').requires,['Surf']);
 assert.equal(lookup('Route 30','Johto').collectibles.find(x=>x.id==='pink-apricorn').requirementsUnknown,true);
 for(const r of routes.filter(r=>r.region==='Johto'&&r.items.some(i=>/^(Grn|Pnk|Red|Blu|Wht|Ylw|Blk) Apricorn$/.test(i.name))))assert.deepEqual(r,require('../routes/'+r.id.replace(':','-')+'.json'));
});

test('reviewed regional ordinary handoffs resolve forty exact source and destination warp pairs without inventing travel or gate access',()=>{
 const fs=require('node:fs'),path=require('node:path'),raw=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js');
 const expected=[["johto:route-29","johto:route-46","134","w1","48","w0"],["sinnoh:route-203","sinnoh:oreburgh-gate","344","w0","258","w0"],["sinnoh:oreburgh-gate","sinnoh:route-203","258","w0","344","w0"],["sinnoh:oreburgh-gate","sinnoh:oreburgh-city","258","w1","45","w10"],["johto:route-31","johto:violet-city","97","w0","73","w0"],["johto:route-31","johto:dark-cave","35","w2","176","w0"],["sinnoh:oreburgh-city","sinnoh:oreburgh-gate","45","w10","258","w1"],["johto:violet-city","johto:route-31","73","w0","97","w0"],["johto:violet-city","johto:route-36","73","w3","149","w0"],["hoenn:rusturf-tunnel","hoenn:verdanturf-town","24_4","w1","0_14","w4"],["johto:union-cave","johto:route-32","99","w0","36","w2"],["johto:union-cave","johto:route-33","99","w2","37","w0"],["johto:route-33","johto:union-cave","37","w0","99","w2"],["johto:azalea-town","johto:ilex-forest","100","w1","117","w0"],["johto:azalea-town","johto:slowpoke-well","74","w7","114","w0"],["johto:route-32","johto:ruins-of-alph","98","w1","113","w2"],["johto:route-32","johto:union-cave","36","w2","99","w0"],["johto:slowpoke-well","johto:azalea-town","114","w0","74","w7"],["johto:ilex-forest","johto:azalea-town","117","w0","100","w1"],["johto:ilex-forest","johto:route-34","117","w2","171","w1"],["sinnoh:route-208","sinnoh:mt-coronet","354","w3","207","w1"],["johto:sprout-tower","johto:violet-city","110","w0","73","w5"],["johto:burned-tower","johto:ecruteak-city","7","w0","78","w0"],["kanto:cinnabar-island","kanto:pokemon-mansion","3_8","w0","1_59","w1"],["kanto:lavender-town","kanto:pokemon-tower","3_4","w0","1_88","w1"],["hoenn:granite-cave","hoenn:route-106","24_7","w0","0_21","w0"],["sinnoh:snowpoint-temple","sinnoh:snowpoint-city","278","w0","165","w2"],["hoenn:route-111","hoenn:trainer-hill","0_26","w4","26_60","w0"],["johto:ruins-of-alph","johto:route-36","113","w0","103","w1"],["johto:ruins-of-alph","johto:route-32","113","w2","98","w1"],["johto:pokeathlon-dome","johto:route-35","280","w0","102","w2"],["hoenn:trainer-hill","hoenn:route-111","26_60","w0","0_26","w4"],["johto:frontier-access","johto:route-40","411","w0","366","w1"],["sinnoh:mt-coronet","sinnoh:route-208","207","w1","354","w3"],["kanto:silph-co","kanto:saffron-city","1_47","w1","3_10","w0"],["johto:team-rocket-hq","johto:mahogany-town","247","w0","116","w1"],["kanto:pokemon-mansion","kanto:cinnabar-island","1_59","w1","3_8","w0"],["kanto:s-s-anne","kanto:vermilion-city","1_4","w1","3_5","w1"],["kanto:pokemon-tower","kanto:lavender-town","1_88","w1","3_4","w0"],["kanto:safari-zone","kanto:fuchsia-city","1_63","w1","11_0","w0"]];
 assert.equal(expected.length,40);
 for(const [rid,did,section,warp,backSection,back] of expected){
  const r=routes.find(r=>r.id===rid),dest=routes.find(r=>r.id===did),target={done:false,handoff:dest,keys:[]},key=C.guideMapStepKey(r,target);
  assert.equal(key,JSON.stringify([rid,'exits','handoff:'+did]));
  const ref=lookup(r.name,r.region),d=Q.guideObjectiveDescriptor(ref,key);assert(d,rid+' '+did);
  assert.equal(d.section,section);assert.equal(d.goal.key,warp);assert.equal(d.target,backSection);assert.equal(d.reciprocal.key,back);assert.equal(d.directHandoff,true);
  assert.equal(Q.guideObjectiveMarker(d,section,[d.goal]),d.goal);
  for(const bad of [{conditional:true},{oneWay:true},{reciprocal:false},{footprint:[2,1]},{arrival:[-1,-1]}])assert.equal(Q.guideObjectiveMarker(d,section,[{...d.goal,...bad}]),null);
  for(const patch of [{done:true},{advisoryHandoff:true},{travelHandoff:true}])assert.equal(C.guideMapStepKey(r,{...target,...patch}),((rid==='johto:ilex-forest'&&did==='johto:route-34')||(rid==='johto:team-rocket-hq'&&did==='johto:mahogany-town'))&&patch.advisoryHandoff===true?key:null);
  assert.equal(C.guideMapStepKey({...r,connections:[...r.connections,{name:dest.name,requires:[]}]},target),null);
  assert.equal(C.guideMapStepKey({...r,connections:r.connections.map(c=>c.name===dest.name?{...c,requires:['Surf']}:c)},target),null);
  assert.equal(Q.guideObjectiveDescriptor(ref,JSON.stringify([rid,'exits','handoff:unknown'])),null);
 }
});
test('Ice Path Kimono Girl and Lake of Rage Lance are exact map-only action aliases, not battle completion',()=>{
 const fs=require('node:fs'),path=require('node:path'),raw=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js');
 for(const [rid,id,npc,section,key] of [['johto:ice-path','johto-ice-kimono','interaction:johto:ice-path:kimono-girl','120','o2'],['johto:lake-of-rage','rage-lance','interaction:johto:lake-of-rage:lance-to-mahogany','88','o8']]){
  const r=routes.find(r=>r.id===rid),before=JSON.stringify(r),goal=C.guideMapObjectiveKey(r,JSON.stringify([rid,'guide-action',id]));
  assert.equal(goal,JSON.stringify([rid,'npcs',npc]));
  const d=Q.guideObjectiveDescriptor(lookup(r.name,r.region),goal);assert.equal(d.section,section);assert.equal(d.key,key);assert.equal(JSON.stringify(r),before);
 }
});
test('reusable farm sites are separate area references; native berry actors never become current fixed items or inferred plots',()=>{
 const {berryPlotReference,berryMarkerReference}=require('../v5-map-npc-card.js'),{regionalFeatureReferences}=require('../v5-incremental-map-viewer.js');
 const source=berryPlotReference('Hoenn','Route 104');assert.match(source.note,/11.*9/);assert.match(source.note,/disputed/);
 assert.match(berryPlotReference('Unova','Mistralton City').note,/72.*77/);
 assert.match(berryPlotReference('Unova','Abundant Shrine').note,/84.*36/);
 assert.match(berryPlotReference('Sinnoh','Resort Area').note,/unreachable/);
 assert.equal(berryPlotReference('Unova','Lentimas Town'),null);
 assert.equal(berryPlotReference('Kanto','Route 104'),null);
 assert.equal(berryPlotReference('Sinnoh','Route 205 · other'),null);
 assert.equal(berryPlotReference('__proto__','Route 205'),null);
 const html=require('node:fs').readFileSync(require('node:path').join(__dirname,'../unova-local-review.html'),'utf8'),start=html.indexOf(' function scopedFeatures('),end=html.indexOf(' function renderFeature(',start);
 const scoped=new Function('globalThis',html.slice(start,end)+';return scopedFeatures;')({V5MapNpcCard:{berryPlotReference}});
 const city={name:'Mistralton City',features:[]},farm=berryPlotReference('Unova',city.name);
 assert.deepEqual(scoped(city),[farm]);assert.deepEqual(city.features,[]);
 assert.deepEqual(scoped({...city,features:[farm]}),[farm]);
 assert.deepEqual(scoped({name:'Route 1',features:[]}),[]);

 const refs=regionalFeatureReferences('Sinnoh','Fuego Ironworks');assert.equal(refs.filter(r=>r.kind==='Farming reference').length,1);
 assert.match(refs.find(r=>r.kind==='Farming reference').note,/4 plots/);
 const native={type:'regional',key:'o14',sectionId:'347',role:'Berry interaction',script:2800},ref={area:'Route 205',region:'Sinnoh'};
 assert.equal(berryMarkerReference('Sinnoh',native,ref).siteListed,true);
 assert.equal(berryMarkerReference('Sinnoh',native,{...ref,area:'Route 224'}).siteListed,false);
 assert.equal(berryMarkerReference('Sinnoh',{...native,script:2801},ref),null);
 assert.equal(berryMarkerReference('Sinnoh',{...native,referenceCandidate:true},ref),null);
 assert.equal(berryMarkerReference('Hoenn',native,ref),null);
 assert.equal(berryMarkerReference('Johto',{...native,role:'Apricorn tree interaction'},{region:'Johto',area:'Route 29'}),null);
 for(const key of ['plotId','coordinate','x','z','available','currentCrop','placement'])assert.equal(Object.hasOwn(source,key),false);
});

test('move services are exact center-area references, not fabricated NPC markers or Johto shard tutors',()=>{
 const {centerMoveServiceReference,regionalFeatureReferences}=require('../v5-incremental-map-viewer.js');
 const {regionalActorRecords}=require('../beta-map-content-links.cjs');
 const codes={Kanto:'BPRE',Johto:'IPKE',Hoenn:'BPEE',Sinnoh:'CPUE'};
 let count=0;
 for(const [region,code] of Object.entries(codes)){
  const areas=[...new Set(regionalActorRecords.filter(r=>r.code===code&&r.serviceKind==='heal'&&r.serviceLocation.startsWith('Pokémon Center')).map(r=>r.area))];
  for(const area of areas){
   const ref=centerMoveServiceReference(region,area);assert(ref,region+'/'+area);count++;
   assert.match(ref.note,/Move Maniac/);assert.match(ref.note,/Exact NPC position is not verified/);
   assert.equal(ref.note.includes('Regional Move Master:'),region!=='Johto');
   assert.equal(regionalFeatureReferences(region,area).filter(r=>r.id===ref.id).length,1);
   for(const key of ['x','y','z','key','section','marker','npcId','available'])assert.equal(Object.hasOwn(ref,key),false);
   assert.equal(centerMoveServiceReference(region,area+' · unrelated'),null);
  }
 }
 assert.equal(count,63);
 assert.equal(centerMoveServiceReference('Johto','Route 29'),null);
 assert.equal(centerMoveServiceReference('Kanto','Pallet Town'),null);
 assert.equal(centerMoveServiceReference('Unova','Nacrene City'),null); // existing hosted center reference
 assert.equal(centerMoveServiceReference('__proto__','Route 4'),null);
 assert.equal(centerMoveServiceReference('Kanto','Azalea Town'),null);
});

test('Abandoned Ship Revive cabin is separate from the Dive-only Room 3 Water Stone, preserving both saved IDs',()=>{
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8');
 const actual=JSON.parse(source.slice(source.indexOf('['),source.lastIndexOf(']')+1)).find(r=>r.id==='hoenn:abandoned-ship');
 assert.deepEqual(actual,require('../routes/hoenn-abandoned-ship.json'));
 const lookup=createReferenceIndex(source),ref=lookup('Abandoned Ship','Hoenn'),{regionalRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs'),{guideObjectiveDescriptor}=require('../v5-map-npc-card.js');
 for(const [id,section,key,floor,requires] of [['dive-area-revive-1','24_62','object2','1F',['Surf']],['lower-deck-water-stone-1','24_66','object3','B1F',['Surf','Dive']]]){
  const r=regionalRecords.find(r=>r.code==='BPEE'&&r.section===section&&r.key===key);
  const marker={key,type:r.type,script:r.script,role:r.role,x:r.x,z:r.z,graphics:r.graphics,nativeItemName:r.originalName};
  const annotated=regionalMarkerAnnotation('BPEE',section,marker),item=regionalItemCandidate(annotated,ref);
  assert.equal(item.id,id);assert.equal(item.floor,floor);assert.deepEqual(item.requires,requires);
  assert.equal(guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id])).key,key);
  assert.equal(regionalMarkerAnnotation('BPEE',section,{...marker,z:marker.z+1}).referenceCandidate,undefined);
 }
});

test('reviewed same-script alternate heights collapse only exact hidden item pairs and never invent a route',()=>{
 const {hiddenHeightAlias}=require('../beta-map-catalog.cjs'),{records,markerAnnotation}=require('../beta-map-content-links.cjs'),{guideObjectiveDescriptor}=require('../v5-map-npc-card.js');
 const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(source);
 for(const [area,id,primary,alt,zone,script,anchor,x,z,map,ay,by] of [
 ['Route 18','pearl-se','387:interactable:2','387:interactable:3',387,8120,[20,22,12,25],652,729,26,-16,-20],
 ['Opelucid City','repel','120:interactable:6','120:interactable:9',120,8083,[13,5,12,19],428,179,77,0,-16],
 ['Opelucid City','ultra','120:interactable:7','120:interactable:8',120,8084,[13,4,3,20],419,148,76,0,-16]]){
  const base={kind:'interactable',script,condition:2,rail:0,x,z,zone,matrix:0,map,conditional:true,anchor};
  const a={...base,key:primary,y:ay},b={...base,key:alt,y:by},native={[primary]:a,[alt]:b},keys=[primary,alt];
  assert.equal(hiddenHeightAlias(alt,zone,native,keys),true);
  for(const bad of [{y:by+1},{script:script+1},{condition:0},{rail:1},{anchor:[...anchor.slice(0,3),anchor[3]+1]},{map:map+1},{x:x+1},{zone:zone+1},{kind:'actor'}])assert.equal(hiddenHeightAlias(alt,zone,{...native,[alt]:{...b,...bad}},keys),false);
  assert.equal(hiddenHeightAlias(alt,zone,native,[alt]),false);
  assert.equal(hiddenHeightAlias(alt,zone,native,[primary,primary,alt]),false);
  const annotation=markerAnnotation(area,primary,'interactable',a),ref=lookup(area,'Unova');
  assert.equal(annotation.itemRefId,id);assert.equal(annotation.referenceMapOnly,true);
  assert.equal(guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id])).key,primary);
  assert.deepEqual(markerAnnotation(area,alt,'interactable',b),{});
 }
 const item=records.find(r=>r.key==='387:interactable:1'),mushroom=records.find(r=>r.key==='331:interactable:4');
 assert.equal(item.id,'pearl-e');assert.equal(mushroom.id,'mushroom-lab');
 for(const r of [item,mushroom]){
  const ref=lookup(r.area,'Unova'),m=markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,anchor:r.anchor});
  assert.equal(m.itemRefId,r.id);assert.equal(guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',r.id])).key,r.key);
 }
 const lenora=records.find(r=>r.key==='16:actor:13');
 const data={kind:'actor',script:14,sprite:86,anchor:lenora.anchor};
 assert.equal(markerAnnotation('Nacrene City',lenora.key,'actor',data).referenceMapOnly,true);
 assert.deepEqual(markerAnnotation('Nacrene City','16:actor:8','actor',{...data,sprite:134,script:2000}),{});
 assert(!records.some(r=>r.key==='199:actor:6'||r.key==='199:actor:2')); // unrendered
});

test('all three remaining early Route 3 pickups bind the exact original sprite and current source identity',()=>{
 const {records,markerAnnotation}=require('../beta-map-content-links.cjs'),{guideObjectiveDescriptor}=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')),ref=lookup('Route 3','Unova');
 for(const [key,id,name,sprite] of [['321:actor:29','potion','Potion',210],['321:actor:30','antidote','Antidote',210],['321:actor:19','pok-ball','Poké Ball',110]]){
  const r=records.find(r=>r.key===key),native={kind:'actor',script:r.script,sprite,anchor:r.anchor};
  const m=markerAnnotation('Route 3',key,'actor',native);
  assert.equal(m.itemRefId,id);assert.equal(m.nativeItemName,name);
  assert.equal(guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id])).key,key);
  assert.deepEqual(markerAnnotation('Route 3',key,'actor',{...native,sprite:sprite===110?210:110}),{});
 }
});

test('late Unova shore, Dreamyard and Route 9 source pickups are distinct and exact; no original-only Max Ether is invented',()=>{
 const {records,markerAnnotation}=require('../beta-map-content-links.cjs'),{guideObjectiveDescriptor}=require('../v5-map-npc-card.js'),{hiddenHeightAlias}=require('../beta-map-catalog.cjs'),source=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(source);
 const cases=[['Striaton City','route3-zinc','6:interactable:4'],['Dreamyard','west-ball','152:actor:15'],['Dreamyard','crate-awake-w','153:interactable:2'],['Route 9','mall-lemonade','348:interactable:5'],['Route 9','hp-up','348:actor:6'],['Route 9','full-restore','348:actor:7'],['Undella Bay','pearl','240:interactable:1'],['Abundant Shrine','tinymushroom-4','376:interactable:4'],['Route 13','pearl','370:interactable:3']];
 for(const [area,id,key] of cases){
  const r=records.find(r=>r.key===key),native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor},ref=lookup(area,'Unova'),m=markerAnnotation(area,key,r.type,native);
  assert.equal(m.itemRefId,id);assert.equal(guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id])).key,key);
  assert.deepEqual(markerAnnotation(area,key,r.type,{...native,script:r.script+1}),{});
 }
 const route=JSON.parse(source.slice(source.indexOf('['),source.lastIndexOf(']')+1)).find(r=>r.id==='unova:route-9');
 assert.deepEqual(route,require('../routes/unova-route-9.json'));
 const ref=lookup('Route 9','Unova');
 assert.equal(ref.collectibles.length,3);
 assert(ref.collectibles.filter(i=>['hp-up','full-restore'].includes(i.id)).every(i=>i.requirementsUnknown===true));
 assert(!ref.collectibles.some(i=>i.name==='Max Ether'));
 // Both shoreline alternate elevations must match the exact reviewed source.
 for(const [primary,alt,zone,script,anchor,x,z,map,ay,by] of [['240:interactable:1','240:interactable:3',240,8110,[24,9,5,11],773,299,247,-80,-84],['370:interactable:3','370:interactable:10',370,8103,[23,8,5,7],741,263,92,-80,-84]]){
  const base={kind:'interactable',script,condition:2,rail:0,x,z,zone,matrix:0,map,conditional:true,anchor};
  const a={...base,key:primary,y:ay},b={...base,key:alt,y:by},native={[primary]:a,[alt]:b},keys=[primary,alt];
  assert.equal(hiddenHeightAlias(alt,zone,native,keys),true);assert.equal(hiddenHeightAlias(alt,zone,{...native,[alt]:{...b,y:by-1}},keys),false);
 }
});

test('Route 110 rival variants share only the exact original Itemfinder scene pin',()=>{
 const fs=require('node:fs'),path=require('node:path'),source=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8');
 const route=JSON.parse(source.slice(source.indexOf('['),source.lastIndexOf(']')+1)).find(r=>r.id==='hoenn:route-110'),ref=createReferenceIndex(source)('Route 110','Hoenn');
 const C=require('../v5-challenge.js'),M=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs');
 const key=JSON.stringify([route.id,'items','itemfinder']),action=JSON.stringify([route.id,'guide-action','hoenn-route110-rival']);
 assert.equal(C.guideMapObjectiveKey(route,action),key);
 const descriptor=M.guideObjectiveDescriptor(ref,key);assert.equal(descriptor.section,'0_25');assert.equal(descriptor.regionalScene,'hoenn-route110-rival');
 const rows=R.regionalActorRecords.filter(x=>x.code==='BPEE'&&x.section==='0_25'&&['object27','object28'].includes(x.key)),markers=rows.map(r=>R.regionalMarkerAnnotation(r.code,r.section,r));
 const pin=M.guideObjectiveMarker(descriptor,'0_25',markers);
 assert.deepEqual(pin,{x:34,z:54,referenceMapOnly:true,sharedGuideTarget:'hoenn-route110-rival'});
 assert.equal(M.guideObjectiveMarker(descriptor,'0_24',markers),null);
 assert.equal(M.guideObjectiveMarker(descriptor,'0_25',markers.slice(0,1)),null);
 assert.equal(M.guideObjectiveMarker(descriptor,'0_25',[...markers,markers[0]]),null);
 for(const change of [{z:55},{graphics:240},{role:'Trainer encounter'},{referenceGift:false},{script:1},{referenceArea:'Route 109'}])
  assert.equal(M.guideObjectiveMarker(descriptor,'0_25',[markers[0],{...markers[1],...change}]),null,JSON.stringify(change));
 const stale={...ref,mapInteractionLinks:{...ref.mapInteractionLinks}};delete stale.mapInteractionLinks['0_25:object28'];
 assert.equal(M.guideObjectiveDescriptor(stale,key),null);
 const grid={bounds:[0,0,40,100],complete_terrain:true,walkGrid:Buffer.alloc(4000,3).toString('base64'),markers};
 assert.equal(V.guideReferenceWalk(grid,1,{key:'start',type:'object',x:33,z:54,referenceCandidate:true},pin),null);
 assert.equal(V.guideReferenceWalk(grid,1,pin,{key:'end',type:'object',x:35,z:54,referenceCandidate:true}),null);
});

test('reviewed alternate original pickup views retain one canonical objective without assuming map state',()=>{
 const fs=require('node:fs'),path=require('node:path'),raw=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(raw);
 const M=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs');
 const groups=[
  ['Johto','IPKE','National Park','dig',['96','487']],['Johto','IPKE','National Park','soothe-bell',['96','487']],['Johto','IPKE','National Park','shiny-stone',['96','487']],
  ['Johto','IPKE','National Park','full-heal-fountain',['96','487']],['Johto','IPKE','National Park','full-heal-flowers',['96','487']],
  ['Sinnoh','CPUE','Lake Verity','tm-fire-blast-area',['311','312']],['Sinnoh','CPUE','Lake Valor','tm-thunder',['314','315']],['Sinnoh','CPUE','Lake Acuity','tm-blizzard',['317','318']],
  ['Sinnoh','CPUE','Maniac Tunnel','tm-horn-drill',['286','512','513']],['Sinnoh','CPUE','Mt. Coronet','snowy-exterior-star-piece-1',['210','211']],['Sinnoh','CPUE','Mt. Coronet','snowy-exterior-star-piece-2',['210','211']]
 ];
 let count=0;
 for(const [region,code,area,id,sections] of groups){
  const ref=lookup(area,region),key=JSON.stringify([ref.routeId,'items',id]),d=M.guideObjectiveDescriptor(ref,key);
  assert.equal(d.section,null);assert.deepEqual(d.variantMembers.map(m=>m.section),sections);assert(d.variantRef);
  const rows=R.regionalRecords.filter(r=>r.code===code&&r.area===area&&r.id===id);assert.equal(rows.length,sections.length);
  const dir={names:{},groups:{}};
  for(const r of rows){
   const group=area==='Maniac Tunnel'&&r.section!=='513'?'Ruin Maniac Cave':area;
   dir.names[r.section]=group+' · reference '+r.section;(dir.groups[group]??=[]).push(r.section);
   const marker=R.regionalMarkerAnnotation(code,r.section,r),pin=M.guideObjectiveMarker(d,r.section,[marker]);
   assert(pin?.guideVariantReference);assert.equal(pin.itemRefId,id);assert.equal(pin.referenceMapOnly,true);
   assert.equal(M.guideObjectiveMarker(d,r.section,[{...marker,x:marker.x+1}]),null);
   assert.equal(M.guideObjectiveMarker(d,r.section,[marker,marker]),null);
   assert.equal(M.guideObjectiveMarker(d,r.section,[]),null);
   assert.equal(V.guideReferenceWalk({complete_terrain:true},32,{key:'prior',x:0,z:0},pin),null);
   count++;
  }
  assert.deepEqual(V.guideVariantSections(dir,d,M.regionalAreaName),sections);
  const invalid={...dir,names:{...dir.names}};delete invalid.names[sections[0]];assert.equal(V.guideVariantSections(invalid,d,M.regionalAreaName),null);
  const wrong={...dir,groups:{...dir.groups,Unrelated:[sections[0]]}};assert.equal(V.guideVariantSections(wrong,d,M.regionalAreaName),null);
  const stale={...ref,mapObjectiveItemLinks:ref.mapObjectiveItemLinks.filter(x=>x.id!==id||x.section!==sections[0])};assert.equal(M.guideObjectiveDescriptor(stale,key),null);
 }
 assert.equal(count,23);
 // Two distinct same-section hidden pickups are not a scene variant.
 const route41=lookup('Route 41','Johto');
 const dustKey=JSON.stringify([route41.routeId,'items','dust-ne']),dust=M.guideObjectiveDescriptor(route41,dustKey);
 assert.equal(dust.kind,'rooms');assert.equal(dust.section,'95');assert.equal(dust.roomOnly,true);assert.equal(M.guideObjectiveMarker(dust,'95',[]),null);assert.equal(dust.variantRef,undefined);
 assert.equal(M.guideObjectiveDescriptor({...route41,mapObjectiveItemLinks:route41.mapObjectiveItemLinks.filter(x=>x.key!=='b4')},dustKey),null);
});

test('four source-reviewed Unova NPC roles use exact native actors and no unrelated room inventory',()=>{
 const fs=require('node:fs'),path=require('node:path'),lookup=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const R=require('../beta-map-content-links.cjs'),M=require('../v5-map-npc-card.js');
 const cases=[
  ['Nacrene City','16:actor:7','interaction:unova:nacrene-city:cheren-chesto',7,2000,[19,18,26,11],['chesto']],
  ['Nacrene City','17:actor:10','interaction:unova:nacrene-city:fossil-restorer',76,10280,[0,0,15,25],[]],
  ["N's Castle",'267:actor:0','interaction:unova:n-s-castle:anthemia-healing',102,1,[0,0,8,16],[]],
  ["N's Castle",'267:actor:1','interaction:unova:n-s-castle:concordia',193,2,[0,0,10,16],[]]
 ];
 for(const [area,key,id,sprite,script,anchor,gifts] of cases){
  const marker=R.markerAnnotation(area,key,'actor',{kind:'actor',sprite,script,anchor}),ref=lookup(area,'Unova'),d=M.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',id]));
  assert.equal(marker.referenceCandidate,true);assert.equal(marker.referenceKind,'interaction');assert.equal(ref.mapInteractionLinks[key].id,id);assert.equal(d.key,key);
  assert.deepEqual(ref.npcs.find(n=>n.id===id).itemIds,gifts);
  assert.deepEqual(R.markerAnnotation(area,key,'actor',{kind:'actor',sprite,script:script+1,anchor}),{});
  assert.deepEqual(R.markerAnnotation(area,key,'actor',{kind:'actor',sprite:sprite+1,script,anchor}),{});
  assert.deepEqual(R.markerAnnotation(area,key,'actor',{kind:'actor',sprite,script,anchor:[...anchor.slice(0,3),anchor[3]+1]}),{});
  if(key==='16:actor:7'){assert.equal(marker.referenceMapOnly,true);assert.equal(M.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','chesto'])).key,key);}
 }
});

test('Nurse and doctor cards preserve the exact original trainer link while adding the selected healing role',()=>{
 const fs=require('node:fs'),path=require('node:path'),lookup=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const R=require('../beta-map-content-links.cjs'),M=require('../v5-map-npc-card.js');
 const cases=[
 ['Pinwheel Forest','154:actor:12','interaction:unova:pinwheel-forest:nurse-healer','npc:unova:pinwheel-forest:shery',51,3546,[18,18,12,16]],
 ['Chargestone Cave','196:actor:8','interaction:unova:chargestone-cave:doctor-wayne-service','npc:unova:chargestone-cave:doctor-wayne',50,3150,[1,1,28,10]],
 ['Celestial Tower','340:actor:4','interaction:unova:celestial-tower:nurse-sachiko-service',null,51,3152,[0,0,17,21]]
 ];
 for(const [area,key,id,trainer,sprite,script,anchor] of cases){
  const ref=lookup(area,'Unova'),record={kind:'actor',sprite,script,anchor},annotation=R.markerAnnotation(area,key,'actor',record);
  assert.equal(annotation.referenceCandidate,true);assert.equal(annotation.referenceMapOnly,true);assert.equal(ref.mapInteractionLinks[key].id,id);
  const marker={type:'actor',key,script,...annotation};
  const npc=M.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',id]));assert.equal(npc.key,key);assert.equal(M.guideObjectiveMarker(npc,npc.section,[marker]),marker);
  assert.deepEqual(R.markerAnnotation(area,key,'actor',{...record,sprite:sprite+1}),{});
  if(trainer){
   const raw=JSON.stringify([ref.routeId,'trainers',trainer]),link=ref.mapInteractionLinks[key];
   assert.equal(ref.scriptLinks[String(script)],trainer);assert.equal(link.trainerId,trainer);
   const d=M.guideObjectiveDescriptor(ref,raw);assert.equal(d.key,key);assert.equal(M.guideObjectiveMarker(d,d.section,[marker]),marker);
   const wrong={...ref,mapInteractionLinks:{...ref.mapInteractionLinks,[key]:{...link,nativeScriptAlias:false}}};assert.equal(M.guideObjectiveDescriptor(wrong,raw),null);
   const stale={...ref,mapInteractionLinks:{...ref.mapInteractionLinks}};delete stale.mapInteractionLinks[key];const previous=M.guideObjectiveDescriptor(stale,raw);assert.equal(previous.expected,'native-trainer');assert.equal(previous.script,script);
   assert.equal(M.guideObjectiveMarker(d,d.section,[{...marker,script:script+1}]),null);
  }else assert.equal(ref.mapInteractionLinks[key].trainerId,undefined);
 }
});


test('five Sinnoh story scenes resolve only the named original actors and never invent a walking path',()=>{
 const fs=require('node:fs'),path=require('node:path'),raw=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),V=require('../v5-incremental-map-viewer.js');
 const cases=[["sinnoh:twinleaf-town","sinnoh-barry-home","barry-home","413","o0"],["sinnoh:jubilife-city","sinnoh-school-parcel","barry-school-parcel","29","o1"],["sinnoh:oreburgh-mine","oreburgh-mine-roark","roark-mine-dialogue","199","o0"],["sinnoh:route-205","sinnoh-little-girl","windworks-little-girl","347","o18"],["sinnoh:eterna-city","sinnoh-eterna-statue","barry-statue-scene","65","o33"]];
 for(const [rid,event,id,section,key] of cases){
  const route=routes.find(r=>r.id===rid),before=JSON.stringify(route),ref=lookup(route.name,'Sinnoh'),npc='interaction:'+rid+':'+id,action=JSON.stringify([rid,'guide-action',event]),goal=C.guideMapObjectiveKey(route,action);
  assert.equal(goal,JSON.stringify([rid,'npcs',npc]));const d=Q.guideObjectiveDescriptor(ref,goal);assert.equal(d.section,section);assert.equal(d.key,key);
  const r=R.regionalActorRecords.find(r=>r.code==='CPUE'&&r.section===section&&r.key===key&&r.npcId===npc);assert(r);
  const m=R.regionalMarkerAnnotation('CPUE',section,r);assert.equal(m.referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(d,section,[m]),m);
  const card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},ref);
  assert.equal(card?.npc?.id,npc);assert.deepEqual(card.gifts,[]);assert.equal(card.trainer,undefined);
  assert.equal(Q.guideObjectiveMarker(d,section,[m,m]),null);
  for(const patch of [{x:r.x+1},{script:r.script+1},{graphics:r.graphics+1}]){
   const stale=R.regionalMarkerAnnotation('CPUE',section,{...r,...patch});assert.equal(stale.referenceCandidate,undefined);assert.equal(Q.guideObjectiveMarker(d,section,[stale]),null);
  }
  assert.equal(Q.guideObjectiveDescriptor({...ref,npcs:[]},goal),null);
  assert.equal(V.guideReferenceWalk({complete_terrain:true,bounds:[0,0,32,32],walkGrid:Buffer.alloc(1024,3).toString('base64'),markers:[]},1,{key:'other',x:1,z:1,type:'warp'},m,{portalEndpoints:true}),null);
  assert.equal(JSON.stringify(route),before);
 }
 const school=lookup('Trainers’ School','Sinnoh');
 assert.equal(school.area,'Jubilife City');assert.equal(school.requestedArea,'Trainers’ School');assert.equal(school.mapReferenceAlias,true);assert.equal(lookup('Trainers’ School','Hoenn'),null);
});

test('six story obstacles bind exact phase-scoped map references, separate from items, battles and progress',()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 for(const [rid,event,id,code,section,key] of [["kanto:route-12","kanto-route12-snorlax","snorlax-roadblock","BPRE","3_30","object4"],["kanto:route-16","route16-snorlax-clearance","snorlax-roadblock","BPRE","3_34","object9"],["kanto:route-8","kanto-route8-tea","saffron-tea-guard","BPRE","20_0","object0"],["kanto:celadon-city",null,"game-corner-poster","BPRE","10_14","background34"],["johto:route-36","route-36-sudowoodo","sudowoodo-roadblock","IPKE","40","o4"],["johto:lake-of-rage","johto-rage-boss","red-gyarados-story","IPKE","88","o3"]]){
  const route=routes.find(r=>r.id===rid),before=JSON.stringify(route),ref=lookup(route.name,route.region),npc='interaction:'+rid+':'+id,goal=JSON.stringify([rid,'npcs',npc]);
  if(event){const action=JSON.stringify([rid,'guide-action',event]);assert.equal(C.guideMapObjectiveKey(route,action),goal)}
  const d=Q.guideObjectiveDescriptor(ref,goal),r=R.regionalActorRecords.find(x=>x.code===code&&x.section===section&&x.key===key&&x.npcId===npc);assert.equal(d.section,section);assert.equal(d.key,key);assert(r);
  const m=R.regionalMarkerAnnotation(code,section,r);assert.equal(m.referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(d,section,[m]),m);
  const card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},ref);assert.equal(card.npc.id,npc);assert.deepEqual(card.gifts,[]);assert.equal(card.trainer,undefined);
  if(id==='snorlax-roadblock'){
   const item=R.regionalRecords.find(x=>x.code===code&&x.section===section&&x.id==='leftovers');assert(item);assert.equal(item.x,r.x);assert.equal(item.z,r.z);
   assert.equal(m.referenceSharedTilePhase,true);assert.equal(Q.guideObjectiveMarker(d,section,[R.regionalMarkerAnnotation(code,section,item),m]),m);
  }
  assert.equal(Q.guideObjectiveMarker(d,section,[m,m]),null);assert.equal(Q.guideObjectiveMarker(d,section,[R.regionalMarkerAnnotation(code,section,{...r,x:r.x+1})]),null);assert.equal(JSON.stringify(route),before);
 }
 for(const [rid,event,area,goal] of [
  ['kanto:rocket-game-corner','kanto-hideout-poster','Celadon City',['kanto:celadon-city','npcs','interaction:kanto:celadon-city:game-corner-poster']],
  ['johto:goldenrod-city','radio-disguise','Goldenrod Tunnel',['johto:goldenrod-tunnel','npcs','interaction:johto:goldenrod-tunnel:rocket-uniform-grunt']]
 ]){
  const route=routes.find(r=>r.id===rid),key=JSON.stringify([rid,'guide-action',event]),target={keys:[key],action:{key,kind:'guide'},done:false};const before=JSON.stringify(route);
  assert.equal(C.guideMapStepKey(route,target),null);
  const location=C.guideMapStepLocation(route,target);assert.deepEqual(location,{area,goal:JSON.stringify(goal),crossArea:true});
  const ref=lookup(area,route.region),d=Q.guideObjectiveDescriptor(ref,location.goal),r=R.regionalActorRecords.find(x=>x.npcId===goal[2]);
  assert(d&&r);assert.equal(Q.guideObjectiveMarker(d,r.section,[R.regionalMarkerAnnotation(r.code,r.section,r)]).referenceMapOnly,true);
  for(const patch of [{done:true},{action:null},{keys:[key,key]}])assert.equal(C.guideMapStepLocation(route,{...target,...patch}),null);
  assert.equal(C.guideMapStepLocation({...route,region:'Sinnoh'},target),null);assert.equal(JSON.stringify(route),before);
 }
});


test('Hoenn storyline references and Sinnoh Psyduck group resolve only their exact map markers',()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 for(const [rid,event,id,section,key] of [['hoenn:fortree-city','fortree-gym-blocker','kecleon-gym-blocker','0_4','object6'],['hoenn:sootopolis-city','hoenn-sootopolis-steven','steven-origin','0_7','object6'],['hoenn:cave-of-origin','origin-wallace','wallace-sky-pillar','24_42','object0'],['hoenn:sky-pillar','sky-pillar-rayquaza','rayquaza-scene','24_85','object1'],['hoenn:sootopolis-city',null,'maxie-resolution','0_7','object15'],['hoenn:sootopolis-city',null,'archie-resolution','0_7','object16']]){
  const route=routes.find(r=>r.id===rid),ref=lookup(route.name,route.region),npc='interaction:'+rid+':'+id,goal=JSON.stringify([rid,'npcs',npc]),before=JSON.stringify(route);
  if(event)assert.equal(C.guideMapObjectiveKey(route,JSON.stringify([rid,'guide-action',event])),goal);
  const d=Q.guideObjectiveDescriptor(ref,goal),r=R.regionalActorRecords.find(x=>x.code==='BPEE'&&x.section===section&&x.key===key&&x.npcId===npc);assert(r&&d);assert.equal(d.key,key);assert.equal(d.section,section);
  const m=R.regionalMarkerAnnotation('BPEE',section,r);assert.equal(m.referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(d,section,[m]),m);
  assert.equal(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},ref).npc.id,npc);
  assert.equal(Q.guideObjectiveMarker(d,section,[m,m]),null);assert.equal(Q.guideObjectiveMarker(d,section,[R.regionalMarkerAnnotation('BPEE',section,{...r,z:r.z+1})]),null);assert.equal(JSON.stringify(route),before);
 }
 const route=routes.find(r=>r.id==='sinnoh:route-210'),ref=lookup(route.name,route.region),npc='interaction:sinnoh:route-210:psyduck-roadblock',goal=JSON.stringify([route.id,'npcs',npc]);
 assert.equal(C.guideMapObjectiveKey(route,JSON.stringify([route.id,'guide-action','sinnoh-psyduck-clear'])),goal);
 const d=Q.guideObjectiveDescriptor(ref,goal),rows=R.regionalActorRecords.filter(x=>x.npcId===npc);assert.equal(rows.length,4);assert.equal(d.sharedMembers.length,4);
 const markers=rows.map(r=>R.regionalMarkerAnnotation(r.code,r.section,r));for(const m of markers){assert.equal(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'362'},ref).npc.id,npc);assert.equal(m.referenceMapOnly,true);}
 assert.equal(Q.guideObjectiveMarker(d,'362',markers).key,'o19');
 assert.equal(Q.guideObjectiveMarker(d,'362',markers.slice(1)),null);
 assert.equal(Q.guideObjectiveMarker(d,'362',[...markers,markers[0]]),null);
 assert.equal(Q.guideObjectiveMarker(d,'362',[{...markers[0],x:562},...markers.slice(1)]),null);
 assert.equal(Q.guideObjectiveMarker(d,'362',[{...markers[0],referenceMapOnly:false},...markers.slice(1)]),null);
 assert.equal(Q.guideObjectiveMarker(d,'363',markers),null);
 const links={...ref.mapInteractionLinks};delete links['362:o28'];assert.equal(Q.guideObjectiveDescriptor({...ref,mapInteractionLinks:links},goal),null);
 assert.equal(Q.guideObjectiveDescriptor({...ref,npcs:[]},goal),null);
});


test('Sinnoh story-scene markers use specific source room or outdoor reference without altering progress',()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 for(const [rid,event,id,section,key,area,cross] of [
 ['sinnoh:hearthome-city','sinnoh-hearthome-contest','fantina-contest','117','o10','Contest Hall',true],
 ['sinnoh:sunyshore-city','sunyshore-lighthouse-volkner','volkner-lighthouse','164','o2','Vista Lighthouse',true],
 ['sinnoh:lake-acuity','acuity-barry','barry-lake-scene','317','o0','Lake Acuity',false],
 ['sinnoh:veilstone-city','sinnoh-hq-storage-key','storage-key-grunt','132','o23','Veilstone City',false],
 ['sinnoh:sunyshore-city',null,'flint-arrival','150','o18','Sunyshore City',false]
 ]){
 const route=routes.find(r=>r.id===rid),ref=lookup(area,'Sinnoh'),npc='interaction:'+rid+':'+id,goal=JSON.stringify([rid,'npcs',npc]),before=JSON.stringify(route);
 if(event){const key=JSON.stringify([rid,'guide-action',event]),target={keys:[key],action:{key,kind:'guide'},done:false};
 assert.deepEqual(C.guideMapStepLocation(route,target),{area,goal,crossArea:cross});
 assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);
 if(cross){assert.equal(ref.requestedArea,area);assert.equal(ref.area,route.name);assert.equal(ref.mapReferenceAlias,true);assert.equal(lookup(area,'Kanto'),null);}
 }
 const d=Q.guideObjectiveDescriptor(ref,goal),r=R.regionalActorRecords.find(x=>x.code==='CPUE'&&x.section===section&&x.key===key&&x.npcId===npc);assert(r&&d);assert.equal(d.key,key);assert.equal(d.section,section);
 const m=R.regionalMarkerAnnotation('CPUE',section,r);assert.equal(m.referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(d,section,[m]),m);
 const match=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},ref);assert.equal(match.npc.id,npc);assert.deepEqual(match.gifts,[]);assert.equal(match.trainer,undefined);
 assert.equal(Q.guideObjectiveMarker(d,section,[m,m]),null);assert.equal(Q.guideObjectiveMarker(d,section,[R.regionalMarkerAnnotation('CPUE',section,{...r,x:r.x+1})]),null);assert.equal(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},{...ref,npcs:[]}),null);assert.equal(JSON.stringify(route),before);
 }
});


test('Hoenn starter and remaining story scenes resolve unique anchors and the Space Center shares Mossdeep’s map',()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 for(const [rid,event,id,section,key] of [
 ['hoenn:slateport-city','hoenn-slateport-theft','stern-submarine','0_1','object10'],
 ['hoenn:meteor-falls','hoenn-meteor-falls-scene','cozmo-rescue','24_0','object9'],
 ['hoenn:mossdeep-city',null,'steven-space-center','14_10','object3'],
 ['hoenn:mossdeep-city',null,'tabitha-space-center','14_10','object7'],
 ['hoenn:mossdeep-city',null,'maxie-space-center','14_10','object8'],
 ['hoenn:route-101','birch-starter','birch-starter-bag','0_16','object2']
 ]){
 const route=routes.find(r=>r.id===rid),ref=lookup(route.name,'Hoenn'),npc='interaction:'+rid+':'+id,goal=JSON.stringify([rid,'npcs',npc]),before=JSON.stringify(route);
 if(event)assert.equal(C.guideMapObjectiveKey(route,JSON.stringify([rid,'guide-action',event])),goal);
 const d=Q.guideObjectiveDescriptor(ref,goal),r=R.regionalActorRecords.find(x=>x.code==='BPEE'&&x.section===section&&x.key===key&&x.npcId===npc);assert(r&&d);assert.equal(d.key,key);assert.equal(d.section,section);
 const m=R.regionalMarkerAnnotation('BPEE',section,r);assert.equal(m.referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(d,section,[m]),m);
 const match=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},ref);assert.equal(match.npc.id,npc);assert.deepEqual(match.gifts,[]);assert.equal(match.trainer,undefined);
 assert.equal(Q.guideObjectiveMarker(d,section,[m,m]),null);assert.equal(Q.guideObjectiveMarker(d,section,[R.regionalMarkerAnnotation('BPEE',section,{...r,x:r.x+1})]),null);assert.equal(JSON.stringify(route),before);
 }
 const route=routes.find(r=>r.id==='hoenn:mossdeep-space-center'),key=JSON.stringify([route.id,'guide-action','hoenn-space-center']),target={keys:[key],action:{key,kind:'guide'},done:false},before=JSON.stringify(route);
 const goal=JSON.stringify(['hoenn:mossdeep-city','npcs','interaction:hoenn:mossdeep-city:steven-space-center']);
 assert.deepEqual(C.guideMapStepLocation(route,target),{area:'Mossdeep City',goal,crossArea:true});
 assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);assert.equal(JSON.stringify(route),before);
});


test('opening story references and Johto groups use exact markers, alternate rooms, and no invented task progress',()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 for(const [rid,event,id,kind,count,selected,alternate] of [
 ['kanto:pallet-town','pallet-starter','interaction:kanto:pallet-town:oak-starter-approach','npcs',1,'object2',false],
 ['sinnoh:route-201','sinnoh-starter','interaction:sinnoh:route-201:rowan-starter-briefcase','npcs',1,'o12',false],
 ['sinnoh:route-201',null,'npc:sinnoh:route-201:rival-barry','trainers',1,'o2',false],
 ['hoenn:littleroot-town','hoenn-home-clock','interaction:hoenn:littleroot-town:opening-wall-clock','npcs',2,'background2',true],
 ['hoenn:littleroot-town','hoenn-neighbor','interaction:hoenn:littleroot-town:opening-rival-ball','npcs',2,'object14',true],
 ['johto:burned-tower','burned-tower-beasts','interaction:johto:burned-tower:beasts-scene','npcs',3,'o0',false],
 ['johto:burned-tower',null,'npc:johto:burned-tower:rival-silver','trainers',1,'o0',false],
 ['johto:team-rocket-hq','hq-signal','interaction:johto:team-rocket-hq:electrode-signal','npcs',3,'o11',false],
 ['johto:team-rocket-hq','hq-passwords','interaction:johto:team-rocket-hq:password-grunts','npcs',2,'o4',false]
 ]){
 const route=routes.find(r=>r.id===rid),ref=lookup(route.name,route.region),goal=JSON.stringify([rid,kind,id]),before=JSON.stringify(route);
 if(event){const step=JSON.stringify([rid,'guide-action',event]);assert.equal(C.guideMapObjectiveKey(route,step),goal,event);}else if(kind==='trainers')assert.equal(C.guideMapObjectiveKey(route,goal),goal);
 const d=Q.guideObjectiveDescriptor(ref,goal),rows=R.regionalActorRecords.filter(x=>x.npcId===id||x.trainerId===id);assert.equal(rows.length,count,id);assert(d,id);
 const markers=rows.map(r=>R.regionalMarkerAnnotation(r.code,r.section,r));for(let i=0;i<markers.length;i++){const m=markers[i],r=rows[i];assert.equal(m.referenceMapOnly,true);const card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:r.section},ref);assert.equal(kind==='npcs'?card.npc.id:card.trainer.id,id);assert.deepEqual(card.gifts,[]);}
 if(alternate){assert.equal(d.section,null);assert.equal(d.variantMembers.length,count);assert.equal(Q.guideObjectiveMarker(d,'1_1',[markers[0]]).key,selected);for(let i=0;i<count;i++){const r=rows[i],m=markers[i],g=Q.guideObjectiveMarker(d,r.section,[m]);assert.equal(g.key,r.key);assert.equal(g.guideVariantReference,true);assert.equal(g.referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(d,r.section,[{...m,x:m.x+1}]),null);assert.equal(Q.guideObjectiveMarker(d,r.section,[{...m,referenceMapOnly:false}]),null);}assert.equal(Q.guideObjectiveMarker(d,'1_0',markers),null);}
 else{const section=rows[0].section;assert.equal(Q.guideObjectiveMarker(d,section,markers).key,selected);if(count>1){assert.equal(d.sharedMembers.length,count);assert.equal(Q.guideObjectiveMarker(d,section,markers.slice(1)),null);assert.equal(Q.guideObjectiveMarker(d,section,[...markers,markers[0]]),null);assert.equal(Q.guideObjectiveMarker(d,section,[{...markers[0],z:markers[0].z+1},...markers.slice(1)]),null);assert.equal(Q.guideObjectiveMarker(d,section,[{...markers[0],referenceMapOnly:false},...markers.slice(1)]),null);}}
 if(count>1){const links={...ref.mapInteractionLinks};delete links[rows[0].section+':'+rows[0].key];assert.equal(Q.guideObjectiveDescriptor({...ref,mapInteractionLinks:links},goal),null);}
 assert.equal(JSON.stringify(route),before);
 }
});


test('101 exact reviewed room markers open the correct canonical area rather than the physical directory group',()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(raw),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs'),regions={CPUE:'Sinnoh',IPKE:'Johto',BPRE:'Kanto',BPEE:'Hoenn'};
 const sections=[["CPUE","358","Route 209","Lost Tower","Route 209 · Lost Tower 2F",3],["CPUE","359","Route 209","Lost Tower","Route 209 · Lost Tower 3F",3],["CPUE","360","Route 209","Lost Tower","Route 209 · Lost Tower 4F",7],["BPRE","1_31","Underground Path","Underground Route 5-6","Underground Path · North–south tunnel",7],["BPRE","1_34","Underground Path","Underground Route 7-8","Underground Path · East–west tunnel",7],["BPEE","0_50","Underwater 124","Route 124","Underwater 124",6],["BPEE","0_51","Underwater 125","Route 126","Underwater 125",7],["BPEE","0_52","Underwater 126","Route 127","Underwater 126",4],["BPEE","0_53","Underwater 127","Route 128","Underwater 127",2],["CPUE","143","Veilstone City","Galactic Warehouse","Veilstone City · Galactic warehouse",2],["CPUE","310","Galactic HQ","Galactic Warehouse","Galactic HQ · B2F",5],["IPKE","201","Goldenrod City","Goldenrod Tunnel","Goldenrod City · section 201",9],["IPKE","202","Goldenrod City","Goldenrod Tunnel","Goldenrod City · Tunnel warehouse",9],["IPKE","182","Goldenrod City","Goldenrod City","Bike Shop",1],["CPUE","361","Route 209","Lost Tower","Route 209 · Lost Tower 5F",2],["CPUE","492","Café","Route 210","Café · section 492",2],["CPUE","24","Jubilife City","Jubilife City","Condominiums 1F",1],["CPUE","389","Route 218","Jubilife City","Route 218 gate",1],["CPUE","40","Canalave Library","Canalave City","Canalave Library · 3F",3],["IPKE","112","Radio Tower","Goldenrod City","Radio Tower · 1F",1],["IPKE","184","Goldenrod City","Goldenrod City","Flower Shop",2],["IPKE","101","Route 35","Route 35","Route 35 gatehouse",1],["CPUE","71","Cycle Shop","Eterna City","Cycle Shop · section 71",1],["CPUE","430","Flower Shop","Floaroma Town","Flower Shop · section 430",1],["CPUE","375","Footstep House","Route 213","Footstep House · Footstep House",1],["CPUE","378","Grand Lake","Route 213","Grand Lake · section 378",1],["BPEE","32_1","Route 119","Weather Institute","Route 119 · Weather Institute 2F",5],["IPKE","118","Goldenrod Tunnel","Goldenrod City","Goldenrod Tunnel 1F",1],["BPRE","1_75","Pokémon League","Indigo Plateau","Pokémon League · Lorelei’s room",1],["BPRE","1_76","Pokémon League","Indigo Plateau","Pokémon League · Bruno’s room",1],["BPRE","1_77","Pokémon League","Indigo Plateau","Pokémon League · Agatha’s room",1],["BPRE","1_78","Pokémon League","Indigo Plateau","Pokémon League · Lance’s room",1],["BPRE","1_79","Pokémon League","Indigo Plateau","Pokémon League · Champion’s room",1],["CPUE","316","Valor Cavern","Lake Valor","Valor Cavern · section 316",1]];
 let count=0;
 for(const [code,sec,group,area,label,n] of sections){
  const rows=[...R.regionalRecords,...R.regionalActorRecords].filter(r=>r.code===code&&r.section===sec&&r.area===area),region=regions[code],directory={names:{[sec]:label},groups:{[group]:[sec]}},g=V.referenceGroup(directory,sec),ref=lookup(area,region),fallback=g?.name||label;
  assert.equal(rows.length,n,sec);assert(ref,area);
  for(const r of rows){
   const m=R.regionalMarkerAnnotation(code,sec,{...r,...(r.originalName?{nativeItemName:r.originalName}:{}),...(r.originalTrainerId!==undefined?{trainerId:r.originalTrainerId}:{})});
   assert.equal(m.referenceCandidate,true,r.key);
   assert.equal(V.markerReferenceArea(region,sec,g,label,m,directory),area);
   assert.equal(V.markerReferenceArea(region,sec,g,label,{...m,x:m.x+1},directory),fallback);
   assert.equal(V.markerReferenceArea(region,sec,g,label,{...m,referenceArea:'wrong'},directory),fallback);
   assert.equal(V.markerReferenceArea(region,sec,g,label,{...m,referenceCandidate:false},directory),fallback);
   assert.equal(V.markerReferenceArea(region,sec,g,label+' changed',m,directory),g?.name||label+' changed');
   assert.equal(V.markerReferenceArea(region,'9999',g,label,m,directory),fallback);
   assert.equal(V.markerReferenceArea(region,sec,{name:group,ids:[]},label,m,directory),group);
   assert.equal(V.markerReferenceArea('Unova',sec,g,label,m,directory),fallback);
   const candidate=r.kind==='interaction'?Q.regionalInteractionCandidate({...m,type:'regional',sectionId:sec},ref):Q.regionalItemCandidate({...m,section:label},ref);
   assert(candidate,sec+' '+r.key);
   count++;
  }
 } assert.equal(count,101);
});
test('new Sinnoh chase, bridge and partner, Johto starter machine and story-handoff references preserve canonical actions',()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1)),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs');
 for(const [rid,event,id,sec,key,kind] of [
 ['sinnoh:pastoria-city','sinnoh-marsh-incident','interaction:sinnoh:pastoria-city:marsh-incident-grunt','120','o21','npcs'],
 ['sinnoh:route-213','sinnoh-grunt-chase','interaction:sinnoh:route-213:fleeing-grunt','373','o30','npcs'],
 ['sinnoh:canalave-city','sinnoh-canalave-barry','interaction:sinnoh:canalave-city:barry-bridge','33','o11','npcs'],
 ['sinnoh:valor-lakefront',null,'npc:sinnoh:valor-lakefront:galactic-grunt','336','o5','trainers'],
 ['sinnoh:spear-pillar',null,'interaction:sinnoh:spear-pillar:barry-commanders-partner','220','o5','npcs'],
 ['johto:new-bark-town','elm-starter','interaction:johto:new-bark-town:elm-starter-machine','61','b9','npcs'],
 ['hoenn:sootopolis-city','sootopolis-resolution','interaction:hoenn:sootopolis-city:maxie-resolution','0_7','object15','npcs']
 ]){
 const route=routes.find(r=>r.id===rid),ref=lookup(route.name,route.region),goal=JSON.stringify([rid,kind,id]),before=JSON.stringify(route);
 if(event)assert.equal(C.guideMapObjectiveKey(route,JSON.stringify([rid,'guide-action',event])),goal);
 const d=Q.guideObjectiveDescriptor(ref,goal),r=R.regionalActorRecords.find(x=>x.section===sec&&x.key===key&&(x.npcId===id||x.trainerId===id));assert(r&&d);const m=R.regionalMarkerAnnotation(r.code,sec,r);assert.equal(m.referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(d,sec,[m]),m);const card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:sec},ref);assert.equal(kind==='npcs'?card.npc.id:card.trainer.id,id);assert.equal(JSON.stringify(route),before);
 }
 const route=routes.find(r=>r.id==='sinnoh:veilstone-city'),key=JSON.stringify([route.id,'guide-action','sinnoh-warehouse-fly']),target={keys:[key],action:{key,kind:'guide'},done:false},goal=JSON.stringify(['sinnoh:galactic-warehouse','items','hm-fly']);
 assert.deepEqual(C.guideMapStepLocation(route,target),{area:'Galactic Warehouse',goal,crossArea:true});assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);
 const d=Q.guideObjectiveDescriptor(lookup('Galactic Warehouse','Sinnoh'),goal);assert.equal(d.section,'143');assert.equal(d.key,'o1');
 const wind=routes.find(r=>r.id==='sinnoh:valley-windworks'),exit=JSON.stringify([wind.id,'exits','sinnoh-windworks-door']);assert.equal(C.guideMapObjectiveKey(wind,JSON.stringify([wind.id,'guide-action','sinnoh-windworks-door'])),exit);
 const w=Q.guideObjectiveDescriptor(lookup(wind.name,wind.region),exit);assert.equal(w.section,'200');assert.equal(w.target,'201');
 const m={...w.goal};assert.equal(Q.guideObjectiveMarker(w,'200',[m]).referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(w,'200',[{...m,z:m.z+1}]),null);assert.equal(Q.guideObjectiveMarker(w,'200',[m,m]),null);
});

test('Unova four scene targets and exact original actors keep progress and unverified paths separate',()=>{
 const fs=require('node:fs'),path=require('node:path'),raw=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(raw),routes=JSON.parse(raw.slice(raw.indexOf('['),raw.lastIndexOf(']')+1));
 const C=require('../v5-challenge.js'),R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js');
 for(const [routeId,event,area,key,npc] of [
 ['unova:route-5','route5-drawbridge-open','Route 5','329:actor:14','interaction:unova:route-5:elesa-drawbridge'],
 ['unova:route-6','route6-clay-clearance','Chargestone Cave','194:actor:1','interaction:unova:chargestone-cave:clay-web-clearance'],
 ['unova:cold-storage','cold-storage-plasma','Cold Storage','193:actor:3','interaction:unova:cold-storage:cheren-container'],
 ['unova:relic-castle','relic-castle-confrontation','Relic Castle','165:actor:0','interaction:unova:relic-castle:ghetsis-story-clue']]){
  const route=routes.find(r=>r.id===routeId),before=JSON.stringify(route),a=C.guideActionOptions(route).find(x=>x.id===event);assert(a);
  const loc=C.guideMapStepLocation(route,{keys:[a.key],action:{key:a.key,kind:'guide'},done:false});
  assert.equal(loc.area,area);assert.equal(loc.crossArea,routeId==='unova:route-6');
  const ref=lookup(area,'Unova'),d=Q.guideObjectiveDescriptor(ref,loc.goal);assert.equal(d.key,key);assert.equal(d.id,npc);
  const r=R.records.find(r=>r.key===key);assert(r&&r.referenceMapOnly);
  const marker={type:'actor',key,script:r.script,...R.markerAnnotation(area,key,'actor',{kind:'actor',sprite:r.sprite,script:r.script,anchor:r.anchor})};
  assert.equal(marker.referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(d,d.section,[marker]),marker);
  assert.equal(Q.guideObjectiveMarker(d,d.section,[{...marker,script:marker.script+1}]),null);
  assert.equal(Q.guideObjectiveMarker(d,d.section,[marker,marker]),null);
  assert.equal(Q.guideObjectiveMarker(d,'0',[marker]),null);assert.equal(JSON.stringify(route),before);
 }
 const ref=lookup('Cold Storage','Unova'),id='interaction:unova:cold-storage:plasma-container-clear';
 const group=R.records.filter(r=>r.id===id);assert.equal(group.length,8);assert.equal(new Set(group.map(r=>r.key)).size,8);
 for(const r of group){assert.equal(ref.mapInteractionLinks[r.key].id,id);assert.equal(r.referenceMapOnly,true);assert.equal(ref.npcs.find(n=>n.id===id).itemIds.length,0);}
 assert.equal(Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',id])).section,'193');
 assert.equal(ref.mapInteractionLinks['193:actor:2'].id,'interaction:unova:cold-storage:zinzolin');
 assert.deepEqual(ref.npcs.find(n=>n.id==='interaction:unova:cold-storage:zinzolin').itemIds,['hone']);
});


test('Mt. Pyre group and Galactic HQ switch resolve exact objective references without marking battles',()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),all=JSON.parse(raw.trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs');
 const pyre=all.find(r=>r.id==='hoenn:mt-pyre'),itemKey=JSON.stringify([pyre.id,'items','summit-magma-emblem-3']),elderGoal=C.guideMapObjectiveKey(pyre,itemKey),elderRef=lookup(pyre.name,pyre.region),elder=Q.guideObjectiveDescriptor(elderRef,elderGoal);assert.deepEqual(JSON.parse(elderGoal),[pyre.id,'npcs','interaction:hoenn:mt-pyre:summit-elder']);assert.equal(elder.key,'object2');assert.equal(elder.section,'24_22');assert.equal(C.guideMapObjectiveKey({...pyre,items:[...pyre.items,pyre.items.find(i=>i.id==='summit-magma-emblem-3')]},itemKey),null);assert.equal(pyre.items.find(i=>i.id==='summit-magma-emblem-3').kind,'reward');
 for(const [rid,event,code,section,keys,kind] of [['hoenn:mt-pyre','hoenn-pyre-aqua','BPEE','24_22',['object4','object3','object5','object6'],'object'],['sinnoh:team-galactic-hq','sinnoh-hq-saturn','CPUE','494',['b3'],'background']]){
  const route=all.find(r=>r.id===rid),before=JSON.stringify(route),ref=lookup(route.name,route.region),rawGoal=C.guideMapObjectiveKey(route,JSON.stringify([rid,'guide-action',event])),d=Q.guideObjectiveDescriptor(ref,rawGoal);
  assert(d);assert.equal(d.section,section);const records=R.regionalActorRecords.filter(r=>r.code===code&&r.section===section&&keys.includes(r.key)),markers=records.map(r=>R.regionalMarkerAnnotation(code,section,{...r}));assert.equal(markers.length,keys.length);const m=Q.guideObjectiveMarker(d,section,markers);assert(m);assert.equal(m.type,kind);assert.equal(m.key,keys[0]);assert.equal(m.referenceMapOnly,true);assert.equal(V.guideReferenceWalk({},code==='BPEE'?1:32,m,m),null);assert.equal(Q.guideObjectiveMarker(d,section,markers.slice(1)),null);assert.equal(Q.guideObjectiveMarker(d,'wrong',markers),null);assert.equal(Q.guideObjectiveMarker(d,section,[...markers,markers[0]]),null);assert.equal(Q.guideObjectiveMarker(d,section,markers.map(m=>({...m,referenceCandidate:false}))),null);assert.equal(JSON.stringify(route),before);
 }
});


test('source-reviewed approach gate references, theater opener, cable car and HQ scene resolve without guessed traversal',async()=>{
 const fs=require('node:fs'),raw=fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),all=JSON.parse(raw.trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),lookup=createReferenceIndex(raw),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs');
 for(const [rid,event,sec,key,id,kind] of [['hoenn:route-112','hoenn-cable-car','19_0','object0','interaction:hoenn:route-112:cable-car-attendant','npcs'],['sinnoh:team-galactic-hq','sinnoh-hq-looker','569','o3','interaction:sinnoh:team-galactic-hq:looker-hall','npcs'],['johto:ecruteak-city','johto-kimono-sequence','86','o10','npc:johto:ecruteak-city:kimono-girl-zuki','trainers']]){
  const route=all.find(x=>x.id===rid),ref=lookup(route.name,route.region),before=JSON.stringify(route),goal=C.guideMapObjectiveKey(route,JSON.stringify([rid,'guide-action',event]));assert.equal(goal,JSON.stringify([rid,kind,id]));const d=Q.guideObjectiveDescriptor(ref,goal),r=R.regionalActorRecords.find(x=>x.section===sec&&x.key===key&&(x.npcId===id||x.trainerId===id));assert(d&&r);const m=R.regionalMarkerAnnotation(r.code,sec,r);assert.equal(Q.guideObjectiveMarker(d,sec,[m]),m);assert.equal(m.referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(d,sec,[m,m]),null);assert.equal(Q.guideObjectiveMarker(d,sec,[{...m,referenceCandidate:false}]),null);assert.equal(JSON.stringify(route),before);
 }
 for(const [rid,event,section,target] of [['kanto:pokemon-tower','tower-ghost','1_93','1_94'],['hoenn:seafloor-cavern','hoenn-seafloor-approach','24_35','24_36']]){
  const route=all.find(x=>x.id===rid),ref=lookup(route.name,route.region),goal=C.guideMapObjectiveKey(route,JSON.stringify([rid,'guide-action',event]));assert.equal(goal,JSON.stringify([rid,'exits',event]));const d=Q.guideObjectiveDescriptor(ref,goal);assert.equal(d.section,section);assert.equal(d.target,target);assert.equal(d.referenceMapOnly,true);assert.deepEqual(d.goal.arrival,[d.reciprocal.x,d.reciprocal.z]);assert.deepEqual(d.reciprocal.arrival,[d.goal.x,d.goal.z]);const m=Q.guideObjectiveMarker(d,section,[d.goal]);assert.equal(m.referenceMapOnly,true);assert.equal(V.guideReferenceWalk({},1,{type:'object',key:'a',x:2,z:2},m,{portalEndpoints:true}),null);assert.equal(Q.guideObjectiveMarker(d,section,[d.goal,d.goal]),null);
  let inverse=d.reciprocal;const args={client:{section:async(code,id)=>({section:{bounds:[0,0,30,40],cells:[{x:0,z:0,w:30,h:40}],markers:[id===section?d.goal:inverse]}})},region:route.region==='Kanto'?'BPRE':'BPEE',release:'test',directory:{unit:1,names:{[section]:d.sourceName||route.name,[target]:d.exitName},groups:{[route.name]:[section,target]}},targets:{goal:d},matcher:Q.guideWarpMarker};assert((await V.verifyGuideExitTargets(args))?.exitRelease==='test');inverse={...inverse,x:inverse.x+1};assert.equal(await V.verifyGuideExitTargets(args),null);
 }
 const ref=lookup('Team Galactic HQ','Sinnoh');for(const [name,actor,bg] of [['Azelf','o1','b2'],['Mesprit','o2','b1'],['Uxie','o3','b0']]){
  const npc='interaction:sinnoh:team-galactic-hq:captive-'+name.toLowerCase(),records=R.regionalActorRecords.filter(r=>r.npcId===npc);assert.deepEqual(records.map(x=>x.key),[actor,bg]);assert.equal(records[0].x,records[1].x);assert.equal(records[0].z,records[1].z);for(const r of records){const m={...R.regionalMarkerAnnotation(r.code,r.section,r),type:'regional',sectionId:r.section};const card=Q.regionalInteractionCandidate(m,ref);assert.equal(card.npc.id,npc);assert.deepEqual(card.gifts,[]);assert.equal(card.trainer,undefined);assert.equal(Q.regionalInteractionCandidate({...m,script:r.script+1},ref),null);}assert.equal(Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',npc])),null);
 }
});

test('moving story scenes open only reviewed rooms and never yield a pin or walking plan',async()=>{
 const fs=require('node:fs'),path=require('node:path'),lookup=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const M=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js');
 for(const [region,area,id,section,group,label] of [
  ['Johto','Goldenrod Radio Tower','johto-rainbow-wing','190','Radio Tower','Radio Tower · observation deck'],
  ['Johto',"Dragon's Den",'johto-rising-badge','288','Dragon’s Den','Dragon’s Den · Shrine'],
  ['Sinnoh','Lake Verity','sinnoh-lake-intro','311','Lake Verity','Lake Verity · section 311']
 ]){
  const ref=lookup(area,region),key=JSON.stringify([ref.routeId,'rooms',id]),goal=M.guideObjectiveDescriptor(ref,key);
  assert(goal, id);assert.equal(goal.section,section);assert.deepEqual(M.guideRoomMatch(goal),goal);
  const dir={names:{[section]:label},groups:{[group]:[section]}};
  assert.equal(V.guideRoomSection(dir,goal,M.guideRoomMatch),section);
  assert.equal(V.guideRoomSection({...dir,names:{[section]:label+' changed'}},goal,M.guideRoomMatch),null);
  assert.equal(V.guideRoomSection({...dir,groups:{...dir.groups,Other:[section]}},goal,M.guideRoomMatch),null);
  for(const change of [{section:'900'},{region:'Kanto'},{group:'Wrong'},{label:'Wrong'},{x:1},{message:'Fake route'}])
   assert.equal(V.guideRoomSection(dir,{...goal,...change},M.guideRoomMatch),null);
  assert.equal(M.guideObjectiveDescriptor({...ref,area:'Wrong'},key),null);
  assert.equal(M.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'rooms','unknown'])),null);
  const actor={key:goal.appearanceKey,type:'object',script:goal.appearanceScript,graphics:goal.appearanceGraphics,x:goal.appearanceX,z:goal.appearanceZ};
  assert.deepEqual(M.guideRoomAppearance(goal,section,[actor]),actor);
  assert.equal(M.guideRoomAppearance(goal,section,[actor,actor]),null);
  assert.equal(M.guideRoomAppearance(goal,section,[{...actor,graphics:-1}]),null);
  assert.equal(M.guideRoomAppearance(goal,'999',[actor]),null);
  assert.equal(M.guideObjectiveMarker(goal,section,[actor]),null);
  let calls=0;const opts={client:{async section(){calls++;throw Error('must not request terrain for a room-only scene');}},region:V.codes[region],directory:dir,release:'a'.repeat(64),matcher:M.guideObjectiveMarker};
  assert.equal(await V.planGuideEntranceConnection({...opts,targets:{goal}}),null);
  assert.equal(await V.planGuidePortalConnection({...opts,targets:{goal,prior:{...goal,section:'999',kind:'npcs'}}}),null);
  assert.equal(await V.planGuidePortalConnection({...opts,targets:{prior:goal,goal:{...goal,section:'999',kind:'npcs'}}}),null);
  assert.equal(calls,0);
 }
});

test('Unova gift and Plasma scene references retain their exact actors and no extra completion',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js');
 const groups=[
  ['Striaton City','6:actor:12','roughneck','alley-dusk-ball',false],
  ['Striaton City','15:actor:2','schoolboy','school-full-heal',true],
  ['Nacrene City','25:actor:2','starter-item-choice','seed',true],
  ['Route 7','337:actor:6','charge-beam-giver','charge-beam',true],
  ['Icirrus City','119:actor:0','fan-club-chairman','exp',true],
  ['Mistralton City','111:actor:5','cargo-service-greeter','sharp-beak',true],
  ['Nimbasa City','88:actor:0','strength-giver','strength',true],
  ['Nimbasa City','89:actor:2','soothe-bell-giver','soothe',true],
  ['Nimbasa City','95:actor:0','sun-stone-giver','sun',true],
  ['Shopping Mall','350:actor:7','worker-thunderstone','thunderstone',true],
  ['Twist Mountain','198:actor:1','alder','surf',true]
 ];
 for(const [area,key,npc,gift,mapOnly] of groups){
  const a=ref(area),r=R.records.find(r=>r.key===key),m=R.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor});
  const d=Q.guideObjectiveDescriptor(a,JSON.stringify([a.routeId,'items',gift]));
  assert.equal(d.key,key);assert.equal(a.mapInteractionLinks[key].id,'interaction:'+a.routeId+':'+npc);
  assert.equal(!!m.referenceMapOnly,mapOnly);assert(Q.guideObjectiveMarker(d,key.split(':')[0],[{...m,type:'actor',key,script:r.script}]));
  assert.equal(Q.guideObjectiveMarker(d,key.split(':')[0],[{...m,type:'actor',key,script:r.script+1}]),null);
 }
 const mall=ref('Shopping Mall Nine'),pp=Q.guideObjectiveDescriptor(mall,JSON.stringify([mall.routeId,'items','pp-up']));
 assert.equal(pp.key,'351:actor:1');assert.equal(mall.mapInteractionLinks['350:actor:7'].id,'interaction:unova:shopping-mall-nine:worker-thunderstone');
 const anville=ref('Anville Town');assert.equal(Q.guideObjectiveDescriptor(anville,JSON.stringify([anville.routeId,'items','rare-candy'])).key,'421:actor:0');
 const cave=ref('Chargestone Cave'),nuggetKey=JSON.stringify([cave.routeId,'items','nugget']),nuggets=Q.guideObjectiveDescriptor(cave,nuggetKey); // grouped brothers never pick a member
 assert(nuggets?.roomOnly);assert.equal(nuggets.section,'196');assert.equal(nuggets.key,undefined);
 const brothers=['196:actor:0','196:actor:1'].map(key=>{const r=R.records.find(x=>x.key===key);return {...R.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor}),type:'actor',key,script:r.script}});
 assert.equal(Q.guideObjectiveMarker(nuggets,'196',brothers),null);
 const missing=structuredClone(cave);delete missing.mapInteractionLinks['196:actor:1'];assert.equal(Q.guideObjectiveDescriptor(missing,nuggetKey),null);
 for(const [area,id,keys] of [
 ['Wellspring Cave','plasma-rescue',[2,3,4,5].map(i=>'324:actor:'+i)],
 ['Dreamyard','plasma-munna-rescue',['152:actor:11','152:actor:3']],
 ['Pinwheel Forest','plasma-chase',[5,24,25].map(i=>'155:actor:'+i)],
 ['Chargestone Cave','plasma-b1f-story',[3,4,5,6,7,10,11].map(i=>'196:actor:'+i)],
 ['Chargestone Cave','plasma-b2f-return',[6,7].map(i=>'197:actor:'+i)]
 ]){
  const a=ref(area),n=a.npcs.find(n=>n.id==='interaction:'+a.routeId+':'+id);
  assert(n);assert.deepEqual(n.itemIds,[]);
  for(const key of keys){const r=R.records.find(r=>r.key===key);assert(r.referenceMapOnly);assert.equal(a.mapInteractionLinks[key].id,n.id);assert.equal(a.mapInteractionLinks[key].trainerId,undefined);}
  if(keys.length>1){
   const d=Q.guideObjectiveDescriptor(a,JSON.stringify([a.routeId,'npcs',n.id])),section=area==='Wellspring Cave'?'324':area==='Pinwheel Forest'?'155':null;
   if(section){assert.equal(d?.kind,'rooms');assert.equal(d.section,section);assert.equal(d.roomOnly,true);assert.equal(Q.guideObjectiveMarker(d,section,[]),null);}
   else assert.equal(d,null);
  }
 }
});

test('49 reviewed gift NPC aliases resolve existing markers without duplicate gifts or false walking evidence',()=>{
 const fs=require('node:fs'),R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),bundle=fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(bundle),regions={IPKE:'Johto',CPUE:'Sinnoh',BPEE:'Hoenn',BPRE:'Kanto'};
 const records=R.regionalActorRecords.filter(r=>r.giftNpcAliasId);
 assert.equal(records.length,49);assert.equal(new Set(records.map(r=>r.giftNpcAliasId)).size,49);
 for(const r of records){
  const ref=lookup(r.area,regions[r.code]),key=r.section+':'+r.key,link=ref.mapInteractionLinks[key],goal=JSON.stringify([ref.routeId,'npcs',r.giftNpcAliasId]),m=R.regionalMarkerAnnotation(r.code,r.section,r);
  assert.equal(link.giftNpcAliasId,r.giftNpcAliasId);assert.equal(m.referenceGift,true);assert.equal(m.referenceNpc,undefined);
  const d=Q.guideObjectiveDescriptor(ref,goal);assert(d?.giftNpcAlias);assert.equal(d.section,r.section);assert.equal(d.key,r.key);
  assert.equal(Q.guideObjectiveMarker(d,r.section,[m]).referenceMapOnly,true);
  assert.equal(Q.guideObjectiveMarker(d,r.section,[{...m,referenceGiftNpcAliasId:'wrong'}]),null);
  assert.equal(Q.guideObjectiveMarker(d,r.section,[{...m,referenceGift:false}]),null);
  assert.equal(Q.guideObjectiveMarker(d,r.section,[m,m]),null);
  const asCard={...m,type:'regional',sectionId:r.section};
  assert.deepEqual(Q.regionalInteractionCandidate(asCard,ref).gifts.map(g=>g.id),r.giftIds);
  const stale={...ref,mapInteractionLinks:{...ref.mapInteractionLinks,[key]:{...link,giftNpcAliasSource:'wrong'}}};
  assert.equal(Q.guideObjectiveDescriptor(stale,goal),null);
  assert.deepEqual(Q.regionalInteractionCandidate(asCard,stale).gifts.map(g=>g.id),r.giftIds);
  const npc=ref.npcs.find(x=>x.id===r.giftNpcAliasId);
  assert.equal(Q.guideObjectiveDescriptor({...ref,npcs:[...ref.npcs,npc]},goal),null);
  const wrongRewards={...ref,npcs:ref.npcs.map(n=>n===npc?{...n,itemIds:['not-this-gift']}:n)};
  assert.equal(Q.guideObjectiveDescriptor(wrongRewards,goal),null);
  assert.equal(Q.guideObjectiveDescriptor({...ref,gifts:ref.gifts.filter(g=>g.id!==r.giftIds[0])},goal),null);
  for(const id of r.giftIds){const item=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',id]));assert(item);assert.equal(item.key,r.key);assert.equal(item.giftNpcAlias,undefined);}
 }
 const hoenn=lookup('Littleroot Town','Hoenn');
 assert.equal(Q.guideObjectiveDescriptor(hoenn,JSON.stringify([hoenn.routeId,'npcs','interaction:hoenn:littleroot-town:mother'])),null);
});

test('Shoal Cave high-tide Rare Candy cannot bind to the original low-tide room',()=>{
 const shoal=require('../routes/hoenn-shoal-cave.json'),lookup=createReferenceIndex('const V5Routes='+JSON.stringify([shoal])+';'),r=lookup('Shoal Cave','Hoenn');
 const marker={type:'object',key:'object0',x:26,z:14,script:'unresolved',role:'Item ball appearance',nativeItemName:'Rare Candy',section:'Shoal Cave · Low tide inner room'};
 assert.equal(regionalItemCandidate(marker,r),null);
 assert.equal(regionalItemCandidate({...marker,referenceCandidate:true,itemRefId:'rare-candy'},r),null);
 assert.equal(regionalItemCandidate({...marker,section:'Shoal Cave · High tide upper room'},r)?.id,'rare-candy');
 assert.equal(regionalItemCandidate({...marker,section:'Shoal Cave'},r)?.id,'rare-candy');
 assert.equal(regionalItemCandidate({...marker,section:'Shoal Cave · High tide upper room'}, {...r,collectibles:r.collectibles.map(i=>i.id==='rare-candy'?{...i,reportedUnavailable:true}:i)}),null);
});


test('Bill’s two original scene actors and computer have distinct context-only cards',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),C=require('../v5-challenge.js');
 const route=require('../routes/kanto-route-25.json'),lookup=createReferenceIndex('const V5Routes='+JSON.stringify([route])+';'),ref=lookup('Route 25','Kanto'),key=JSON.stringify([route.id,'items','ss-ticket']);
 const mapKey=C.guideMapObjectiveKey(route,key),goal=Q.guideObjectiveDescriptor(ref,mapKey);
 assert.equal(mapKey,JSON.stringify([route.id,'rooms','bill-ticket']));assert.equal(goal.section,'30_0');
 assert.equal(C.guideMapObjectiveKey({...route,items:[...route.items,route.items.find(x=>x.id==='ss-ticket')]},key),null);
 assert.equal(route.items.filter(i=>i.id==='ss-ticket'&&i.kind==='reward').length,1);
 assert.equal(ref.gifts.some(x=>x.id==='ss-ticket'),false);
 const rows=R.regionalActorRecords.filter(r=>r.code==='BPRE'&&r.section==='30_0');
 assert.equal(rows.length,3);
 const markers=rows.map(r=>R.regionalMarkerAnnotation(r.code,r.section,r));
 for(const m of markers){
  assert.equal(m.referenceMapOnly,true);const card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'30_0'},ref);
  assert.ok(card?.npc);assert.deepEqual(card.gifts,[]);assert.equal(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'30_1'},ref),null);
  assert.equal(Q.guideObjectiveMarker(goal,'30_0',[m]),null);
 }
 const primary=Q.guideRoomAppearance(goal,'30_0',markers),alternate=Q.guideRoomAlternateAppearance(goal,'30_0',markers);
 assert.equal(primary.key,'object1');assert.equal(alternate.key,'object0');
 assert.equal(Q.guideRoomAlternateAppearance(goal,'30_0',[...markers,alternate]),null);
 assert.equal(Q.guideRoomAlternateAppearance({...goal,alternateX:1},'30_0',markers),null);
 assert.equal(Q.guideRoomAlternateAppearance(goal,'30_0',[{...alternate,x:0}]),null);
 const dir={names:{'30_0':goal.label},groups:{'Route 25':['30_0']}};
 assert.equal(V.guideRoomSection(dir,goal,Q.guideRoomMatch),'30_0');
 assert.equal(V.guideRoomSection({...dir,groups:{Other:['30_0']}},goal,Q.guideRoomMatch),null);
});


test('exact Johto rival appearance and four Sinnoh reference rooms keep current location and progress separate',async()=>{
 const fs=require('node:fs'),path=require('node:path'),lookup=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const M=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),C=require('../v5-challenge.js'),R=require('../beta-map-content-links.cjs');
 const cases=[
 ['johto-route-29','johto-route29-rival','Johto','Cherrygrove City','67','Cherrygrove City','Cherrygrove City',true],
 ['sinnoh-mt-coronet','sinnoh-coronet-summit','Sinnoh','Mt. Coronet','207','Mt. Coronet','Mt. Coronet · 1F south',false],
 ['sinnoh-distortion-world','sinnoh-distortion-puzzle','Sinnoh','Distortion World','580','Distortion World','Distortion World · B6F',false],
 ['sinnoh-distortion-world','distortion-cyrus','Sinnoh','Distortion World','581','Distortion World','Distortion World · B7F',false],
 ['sinnoh-distortion-world','distortion-giratina','Sinnoh','Distortion World','582','Distortion World','Distortion World · Giratina room',false]
 ];
 for(const [file,id,region,area,section,group,label,crossArea] of cases){
  const route=require('../routes/'+file+'.json'),key=JSON.stringify([route.id,'guide-action',id]),before=JSON.stringify(route),target={keys:[key],action:{kind:'guide',key},done:false};
  assert.ok(C.guideActionTarget(route,key),id);
  const ref=lookup(area,region),mapKey=JSON.stringify([ref.routeId,'rooms',id]);
  assert.deepEqual(C.guideMapStepLocation(route,target),{area,goal:mapKey,crossArea});
  assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);
  assert.equal(C.guideMapStepLocation(route,{...target,keys:[key,key]}),null);
  assert.equal(JSON.stringify(route),before);
  const goal=M.guideObjectiveDescriptor(ref,mapKey),directory={names:{[section]:label},groups:{[group]:[section]}};
  assert.ok(goal);assert.equal(V.guideRoomSection(directory,goal,M.guideRoomMatch),section);
  for(const dir of [{...directory,names:{[section]:label+' stale'}},{...directory,names:{...directory.names,wrong:label}},{...directory,groups:{[group]:[section,section]}},{...directory,groups:{...directory.groups,Other:[section]}}])assert.equal(V.guideRoomSection(dir,goal,M.guideRoomMatch),null);
  assert.equal(V.guideRoomSection(directory,{...goal,section:'999'},M.guideRoomMatch),null);
  assert.equal(M.guideObjectiveMarker(goal,section,[]),null);
  let calls=0;const opts={client:{async section(){calls++;throw Error('must not plan room-only scene');}},region:V.codes[region],directory,release:'a'.repeat(64),matcher:M.guideObjectiveMarker};
  assert.equal(await V.planGuideEntranceConnection({...opts,targets:{goal}}),null);
  assert.equal(await V.planGuidePortalConnection({...opts,targets:{goal,prior:{...goal,section:'999',kind:'npcs'}}}),null);
  assert.equal(calls,0);
  if(crossArea){
   const rows=R.regionalActorRecords.filter(r=>r.npcId==='interaction:johto:cherrygrove-city:silver-first-battle');
   assert.equal(rows.length,1);const m=R.regionalMarkerAnnotation('IPKE','67',rows[0]);
   assert.equal(m.referenceMapOnly,true);assert.deepEqual(M.guideRoomAppearance(goal,section,[m]),m);
   assert.equal(M.guideRoomAppearance(goal,section,[m,m]),null);
   assert.equal(M.guideRoomAppearance(goal,section,[{...m,x:m.x+1}]),null);
   const trigger={type:'coordinate',key:'c1',script:4,variable:16499,value:3,x:575,z:398,width:1,length:4};
   assert.deepEqual(M.guideRoomTrigger(goal,section,[trigger]),trigger);
   for(const bad of [{...trigger,type:'object'},{...trigger,width:2},{...trigger,script:3},{...trigger,value:0},{...trigger,variable:0},{...trigger,z:399}])assert.equal(M.guideRoomTrigger(goal,section,[bad]),null);
   assert.equal(M.guideRoomTrigger(goal,section,[trigger,trigger]),null);
   assert.equal(M.guideRoomTrigger({...goal,triggerX:576},section,[trigger]),null);
   assert.equal(M.guideRoomTrigger(goal,'33',[trigger]),null);

   const card=M.regionalInteractionCandidate({...m,type:'regional',sectionId:'67'},ref);
   assert.ok(card.npc);assert.deepEqual(card.gifts,[]);
  }else{
   assert.equal(goal.roomOnly,true);assert.equal(M.guideRoomAppearance(goal,section,[{type:'object'}]),null);
  }
 }
});


test('three source-reviewed Unova roles map only their exact native actors and use existing rewards',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),fs=require('node:fs'),path=require('node:path'),lookup=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 for(const [area,key,id,kind,item] of [
  ['Route 1','317:actor:0','npc-potion','gift','npc-potion'],
  ['Route 8','345:actor:12','interaction:unova:route-8:weather-parasol-lady','interaction',null],
  ['Driftveil City','106:actor:0','interaction:unova:driftveil-city:move-lover','interaction','heart-daily']
 ]){
  const rows=R.records.filter(r=>r.key===key&&r.area===area);assert.equal(rows.length,1);
  const row=rows[0],record={kind:row.type,script:row.script,sprite:row.sprite,anchor:row.anchor},m=R.markerAnnotation(area,key,'actor',record);
  assert.equal(m.referenceCandidate,true);assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceKind,kind);
  const ref=lookup(area,'Unova'),link=ref.mapInteractionLinks[key];assert.equal(link.id,id);assert.equal(link.kind,kind);
  if(kind==='interaction'){const npc=ref.npcs.find(n=>n.id===id);assert.ok(npc);assert.deepEqual(npc.itemIds,item?[item]:[]);}
  if(item){assert.equal(ref.gifts.filter(g=>g.id===item).length,1);const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',item]));assert.equal(goal.key,key);}
  assert.deepEqual(R.markerAnnotation(area,key,'actor',{...record,sprite:row.sprite+1}),{});
  assert.deepEqual(R.markerAnnotation(area,key,'actor',{...record,script:row.script+1}),{});
  assert.deepEqual(R.markerAnnotation(area,key,'actor',{...record,anchor:[...row.anchor.slice(0,3),row.anchor[3]+1]}),{});
 }
 const route8=lookup('Route 8','Unova');assert.notEqual(route8.mapInteractionLinks['345:actor:0'].id,route8.mapInteractionLinks['345:actor:12'].id);
});

test('Twinleaf Parcel opens the player’s house scene with Barry’s mother, not a doorway route',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),C=require('../v5-challenge.js');
 const route=require('../routes/sinnoh-twinleaf-town.json'),lookup=createReferenceIndex('const V5Routes='+JSON.stringify([route])+';'),ref=lookup('Twinleaf Town','Sinnoh'),key=JSON.stringify([route.id,'items','parcel']);
 const mapKey=C.guideMapObjectiveKey(route,key),goal=Q.guideObjectiveDescriptor(ref,mapKey);
 assert.equal(mapKey,JSON.stringify([route.id,'rooms','sinnoh-parcel']));assert.equal(goal.section,'414');
 assert.equal(C.guideMapObjectiveKey({...route,items:[...route.items,route.items.find(x=>x.id==='parcel')]},key),null);
 const rows=R.regionalActorRecords.filter(r=>r.code==='CPUE'&&r.section==='414');
 const mom=rows.find(r=>r.key==='o0'),rivalMom=rows.find(r=>r.key==='o1');
 assert.deepEqual(mom.giftIds,['journal','running-shoes']);assert.deepEqual(rivalMom.giftIds,['parcel']);
 const markers=rows.map(r=>R.regionalMarkerAnnotation(r.code,r.section,r));
 const a=markers.find(m=>m.key==='o1');assert.equal(a.referenceMapOnly,true);
 const card=Q.regionalInteractionCandidate({...a,type:'regional',sectionId:'414'},ref);
 assert.deepEqual(card.gifts.map(i=>i.id),['parcel']);assert.equal(card.name,'Barry’s mother');assert.equal(card.giftNpcAliasId,'interaction:sinnoh:twinleaf-town:barrys-mother');
 assert.equal(Q.guideObjectiveMarker(goal,'414',markers),null);
 assert.equal(Q.guideRoomAppearance(goal,'414',markers).key,'o1');
 assert.equal(Q.guideRoomAppearance(goal,'414',[...markers,a]),null);
 assert.equal(Q.guideRoomAppearance(goal,'414',[{...a,x:7}]),null);
 assert.equal(V.guideRoomSection({names:{414:goal.label},groups:{'Twinleaf Town':[414]}},goal,Q.guideRoomMatch),'414');
});


test("ten mandatory original trainer actors bind the exact existing trainer, without a certified walk",()=>{
 const R=require("../beta-map-content-links.cjs"),Q=require("../v5-map-npc-card.js"),lookup=createReferenceIndex(require("fs").readFileSync(require("path").join(__dirname,"../v5-route-data.js"),"utf8"));
 const specs=[["BPRE", "1_94", "object1", "Pokémon Tower", "npc:kanto:pokemon-tower:team-rocket-grunt-1-7f"], ["BPRE", "1_94", "object2", "Pokémon Tower", "npc:kanto:pokemon-tower:team-rocket-grunt-2-7f"], ["BPRE", "1_94", "object3", "Pokémon Tower", "npc:kanto:pokemon-tower:team-rocket-grunt-3-7f"], ["CPUE", "256", "o0", "Floaroma Meadow", "npc:sinnoh:floaroma-meadow:galactic-grunt-a"], ["CPUE", "256", "o1", "Floaroma Meadow", "npc:sinnoh:floaroma-meadow:galactic-grunt-b"], ["CPUE", "442", "o2", "Celestic Town", "npc:sinnoh:celestic-town:galactic-grunt"], ["IPKE", "86", "o9", "Ecruteak City", "npc:johto:ecruteak-city:rocket-grunt"], ["BPEE", "9_8", "object3", "Slateport City", "npc:hoenn:slateport-city:grunt-1"], ["BPEE", "9_8", "object2", "Slateport City", "npc:hoenn:slateport-city:grunt-2"], ["BPEE", "24_36", "object1", "Seafloor Cavern", "npc:hoenn:seafloor-cavern:aqua-admin-archie-deepest-room"]];
 const names={BPRE:"Kanto",BPEE:"Hoenn",IPKE:"Johto",CPUE:"Sinnoh"};
 for(const [code,section,key,area,id] of specs){const hits=R.regionalActorRecords.filter(r=>r.code===code&&r.section===section&&r.key===key);assert.equal(hits.length,1);const r=hits[0],ref=lookup(area,names[code]),m=R.regionalMarkerAnnotation(code,section,r),d=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,"trainers",id]));
 assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceTrainer,true);assert.equal(Q.regionalInteractionCandidate({...m,type:"regional",sectionId:section},ref).trainer.id,id);assert.deepEqual(Q.guideObjectiveMarker(d,section,[m]),m);assert.equal(Q.guideObjectiveMarker(d,section,[m,m]),null);assert.equal(Q.guideObjectiveMarker(d,section,[{...m,referenceArea:"Wrong area"}]),null);assert.equal(R.regionalMarkerAnnotation(code,section,{...r,x:r.x+1}).referenceCandidate,undefined);
 }
});


test("eight mandatory scenes open exact reference room and leave completion keys untouched",async()=>{
 const M=require("../v5-map-npc-card.js"),V=require("../v5-incremental-map-viewer.js"),C=require("../v5-challenge.js"),lookup=createReferenceIndex(require("fs").readFileSync(require("path").join(__dirname,"../v5-route-data.js"),"utf8"));
 const cases=[["kanto:rocket-game-corner", "items", "silph-scope-18", "1_45", "Rocket Hideout", "Rocket Hideout · B4F", "hideout-scope"], ["sinnoh:floaroma-meadow", "items", "works-key", "256", "Floaroma Meadow", "Floaroma Meadow · section 256", "meadow-works-key"], ["sinnoh:floaroma-meadow", "trainers", "npc:sinnoh:floaroma-meadow:galactic-grunt-a", "256", "Floaroma Meadow", "Floaroma Meadow · section 256", "meadow-grunt-first"], ["sinnoh:floaroma-meadow", "trainers", "npc:sinnoh:floaroma-meadow:galactic-grunt-b", "256", "Floaroma Meadow", "Floaroma Meadow · section 256", "meadow-grunt-second"], ["johto:ecruteak-city", "trainers", "npc:johto:ecruteak-city:rocket-grunt", "86", "Ecruteak City", "Ecruteak City · section 86", "ecruteak-rocket-scene"], ["hoenn:slateport-city", "trainers", "npc:hoenn:slateport-city:grunt-1", "9_8", "Slateport City", "Slateport City · Oceanic Museum 2F", "slateport-aqua-first"], ["hoenn:slateport-city", "trainers", "npc:hoenn:slateport-city:grunt-2", "9_8", "Slateport City", "Slateport City · Oceanic Museum 2F", "slateport-aqua-second"], ["hoenn:seafloor-cavern", "trainers", "npc:hoenn:seafloor-cavern:aqua-admin-archie-deepest-room", "24_36", "Seafloor Cavern", "Seafloor Cavern · Room 9", "seafloor-archie-scene"]];
 for(const [rid,kind,id,section,group,label,room] of cases){
 const route=require("../routes/"+rid.replace(":","-")+".json"),key=JSON.stringify([rid,kind,id]),target={keys:[key],action:{kind,key},done:false},ref=lookup(route.name,route.region),mapKey=JSON.stringify([rid,"rooms",room]),before=JSON.stringify(route);
 assert.deepEqual(C.guideMapStepLocation(route,target),{area:route.name,goal:mapKey,crossArea:false});assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);assert.equal(C.guideMapStepLocation(route,{...target,keys:[key,key]}),null);assert.equal(C.guideMapStepLocation({...route,[kind]:route[kind].map(x=>x.id===id?{...x,name:"Changed identity"}:x)},target),null);
 const goal=M.guideObjectiveDescriptor(ref,mapKey),dir={names:{[section]:label},groups:{[group]:[section]}};assert.equal(V.guideRoomSection(dir,goal,M.guideRoomMatch),section);assert.equal(V.guideRoomSection({...dir,names:{[section]:"Wrong room"}},goal,M.guideRoomMatch),null);assert.equal(V.guideRoomSection({...dir,groups:{[group]:[section,section]}},goal,M.guideRoomMatch),null);
 const actor={key:goal.appearanceKey,type:"object",script:goal.appearanceScript,graphics:goal.appearanceGraphics,x:goal.appearanceX,z:goal.appearanceZ};assert.equal(M.guideRoomAppearance(goal,section,[actor]),actor);assert.equal(M.guideRoomAppearance(goal,section,[actor,actor]),null);assert.equal(M.guideRoomAppearance(goal,section,[{...actor,x:actor.x+1}]),null);assert.equal(M.guideObjectiveMarker(goal,section,[actor]),null);if(goal.triggerKey){const trigger={key:"c0",type:"coordinate",script:2,variable:16617,value:0,x:12,z:48,width:2,length:1};assert.equal(M.guideRoomTrigger(goal,section,[trigger]),trigger);assert.equal(M.guideRoomTrigger(goal,section,[{...trigger,variable:0}]),null);}
 let calls=0;const opts={client:{async section(){calls++;throw Error("No walking plan for a scene");}},region:V.codes[route.region],directory:dir,release:"a".repeat(64),matcher:M.guideObjectiveMarker};assert.equal(await V.planGuideEntranceConnection({...opts,targets:{goal}}),null);assert.equal(await V.planGuidePortalConnection({...opts,targets:{goal,prior:{...goal,kind:"npcs",section:"999"}}}),null);assert.equal(calls,0);assert.equal(JSON.stringify(route),before);
 }
});


test("five Unova mandatory scene landmarks validate exact paired doors or both original grunts",()=>{
 const Q=require("../v5-map-npc-card.js"),lookup=createReferenceIndex(require("fs").readFileSync(require("path").join(__dirname,"../v5-route-data.js"),"utf8"));
 const specs={"unova:nacrene-city|npc:unova:nacrene-city:n":{"routeId":"unova:nacrene-city","area":"Nacrene City","name":"N","type":"door","view":{"zone":16,"matrix":"0","w":2,"h":1,"kind":"native"},"reverseView":{"zone":17,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"16:11","x":1.140625,"y":0.171875,"arrivalKey":"17:0","destination":{"name":"Nacrene City","zone":17,"arrival":[0.359375,0.890625]},"footprint":[1,1]},"back":{"key":"17:0","x":0.359375,"y":0.890625,"arrivalKey":"16:11","destination":{"name":"Nacrene City","zone":16,"matrix":"0","arrival":[1.140625,0.171875]},"footprint":[3,1]},"note":"N approaches outside the Museum/Gym entrance. The dot marks the original doorway, not N’s exact battle tile. Defeat N before entering."},"unova:castelia-city|npc:unova:castelia-city:team-plasma-grunt":{"routeId":"unova:castelia-city","area":"Castelia City","name":"Team Plasma Grunt","type":"door","view":{"zone":31,"matrix":null,"w":1,"h":2,"kind":"native"},"reverseView":{"zone":56,"matrix":null,"w":1,"h":1,"kind":"native"},"door":{"key":"31:3","x":0.203125,"y":1.015625,"arrivalKey":"56:0","destination":{"name":"Castelia City","zone":56,"arrival":[0.203125,0.390625]},"footprint":[1,3]},"back":{"key":"56:0","x":0.203125,"y":0.390625,"arrivalKey":"31:3","destination":{"name":"Castelia City","zone":31,"arrival":[0.203125,1.015625]},"footprint":[3,1]},"note":"Approach the building opposite Castelia Gym and battle the Plasma Grunt outside. The dot marks the original doorway, not the grunt’s exact battle tile."},"unova:dreamyard|npc:unova:dreamyard:grunt-1":{"routeId":"unova:dreamyard","area":"Dreamyard","name":"Team Plasma Grunt","type":"group","view":{"zone":152,"matrix":null,"w":2,"h":2,"kind":"native"},"actors":[["152:actor:11",0.671875,0.203125,2000],["152:actor:3",0.703125,0.203125,2000]],"note":"After clearing the Cut tree, approach the two Grunts near Munna. This marks the original rescue scene, not the individual battle tile or battle order."},"unova:dreamyard|npc:unova:dreamyard:grunt-2":{"routeId":"unova:dreamyard","area":"Dreamyard","name":"Team Plasma Grunt","type":"group","view":{"zone":152,"matrix":null,"w":2,"h":2,"kind":"native"},"actors":[["152:actor:11",0.671875,0.203125,2000],["152:actor:3",0.703125,0.203125,2000]],"note":"Defeat the second Plasma Grunt in the same Munna rescue scene. The dot marks the original scene, not a separate walking destination."},"unova:nimbasa-city|npc:unova:nimbasa-city:team-plasma-grunt":{"routeId":"unova:nimbasa-city","area":"Nimbasa City","name":"Team Plasma Grunt","type":"group","view":{"zone":62,"matrix":"0","w":2,"h":2,"kind":"native"},"actors":[["62:actor:8",1.484375,1.546875,2000],["62:actor:9",1.515625,1.578125,2000]],"note":"Rescue the Day-Care Man at the southern entrance. The dot marks the two original Plasma scene actors, not the precise current battle tile. Battle the required Grunt, then speak to the man for the Bicycle."}};
 for(const [k,r] of Object.entries(specs)){const id=k.split("|")[1],ref=lookup(r.area,"Unova"),g=JSON.stringify([r.routeId,"trainers",id]),d=Q.guideObjectiveDescriptor(ref,g);assert.equal(d.expected,"unova-story-landmark");assert.equal(Q.guideObjectiveDescriptor({...ref,trainers:ref.trainers.filter(t=>t.id!==id)},g),null);assert.equal(Q.guideObjectiveDescriptor({...ref,trainers:ref.trainers.map(t=>t.id===id?{...t,name:"Wrong trainer"}:t)},g),null);assert.equal(Q.guideStoryLandmarkView(d,r.view),true);assert.equal(Q.guideStoryLandmarkView(d,{...r.view,w:r.view.w+1}),false);
 if(r.type==="door"){const marker={...r.door,type:"warp",conditional:false},back={...r.back,type:"warp",conditional:false};assert.equal(Q.guideObjectiveMarker(d,d.section,[marker]).guideStoryLandmarkDoor,true);assert.equal(Q.guideObjectiveMarker(d,d.section,[marker]).referenceMapOnly,true);assert.equal(Q.guideStoryLandmarkView(d,r.reverseView,true),true);assert.equal(Q.guideStoryLandmarkBack(d,r.reverseView.zone,[back]),back);for(const bad of [{...marker,conditional:true},{...marker,x:0},{...marker,arrivalKey:"wrong"},{...marker,footprint:[9,9]},{...marker,destination:{...marker.destination,arrival:[0,0]}}])assert.equal(Q.guideObjectiveMarker(d,d.section,[bad]),null);assert.equal(Q.guideObjectiveMarker(d,d.section,[marker,marker]),null);assert.equal(Q.guideStoryLandmarkBack(d,r.reverseView.zone,[{...back,arrivalKey:"wrong"}]),null);assert.equal(Q.guideStoryLandmarkBack(d,r.reverseView.zone,[back,back]),null);}
 else {const actors=r.actors.map(([key,x,y,script])=>({key,x,y,script,type:"actor",conditional:true,referenceCandidate:true,referenceKind:"interaction",referenceMapOnly:true}));const m=Q.guideObjectiveMarker(d,d.section,actors);assert.equal(m.referenceMapOnly,true);assert.equal(m.x,(r.actors[0][1]+r.actors[1][1])/2);assert.equal(m.y,(r.actors[0][2]+r.actors[1][2])/2);assert.equal(Q.guideObjectiveMarker(d,d.section,actors.slice(1)),null);assert.equal(Q.guideObjectiveMarker(d,d.section,[...actors,{...actors[0]}]),null);assert.equal(Q.guideObjectiveMarker(d,d.section,[{...actors[0],x:0},actors[1]]),null);}
 }
 const R=require("../beta-map-content-links.cjs"),r=R.records.find(x=>x.key==="155:actor:26"),ref=lookup("Pinwheel Forest","Unova"),d=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,"items","skull"]));assert.equal(r.kind,"gift");assert.equal(ref.gifts.filter(g=>g.id==="skull").length,1);assert.equal(d.key,r.key);const m={key:r.key,type:r.type,script:r.script,...R.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})};assert.equal(Q.guideObjectiveMarker(d,d.section,[m]).referenceMapOnly,true);
});

test('Route 119 source-reviewed original trigger strip needs exact dynamic foot and bicycle actor records',()=>{
 const C=require('../v5-challenge.js'),M=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),route=require('../routes/hoenn-route-119.json'),key=JSON.stringify([route.id,'trainers','npc:hoenn:route-119:rival-brendan-may']);
 const lookup=createReferenceIndex(require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8')),ref=lookup('Route 119','Hoenn'),goal=M.guideObjectiveDescriptor(ref,C.guideMapObjectiveKey(route,key));
 assert.equal(V.guideRoomSection({names:{'0_34':'Route 119'},groups:{'Route 119':['0_34']}},goal,M.guideRoomMatch),'0_34');
 const markers=[{key:'object15',type:'object',role:'Dynamic native object',script:'unresolved',graphics:240,x:25,z:32},{key:'object24',type:'object',role:'Dynamic native object',script:'unresolved',graphics:243,x:17,z:33}];
 assert.deepEqual(M.guideRoomTrigger(goal,'0_34',markers),{type:'coordinate',x:25,z:31,width:2,length:1,sourceReviewedOnly:true});
 assert.equal(M.guideRoomTrigger(goal,'0_34',markers.slice(1)),null);assert.equal(M.guideRoomTrigger(goal,'0_34',[...markers,markers[0]]),null);assert.equal(M.guideRoomTrigger(goal,'0_34',[{...markers[0],graphics:241},markers[1]]),null);assert.equal(M.guideObjectiveMarker(goal,'0_34',markers),null);
});
test('all 50 source-reviewed mandatory item/trainer objectives now have a map descriptor, not necessarily a walking path',()=>{
 const fs=require('fs'),path=require('path'),C=require('../v5-challenge.js'),M=require('../v5-map-npc-card.js'),refs=require('../v5-challenge-reference.js'),bundle=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(bundle.trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),idx=new Map(routes.map(r=>[r.id,r])),lookup=createReferenceIndex(bundle);
 let count=0;
 for(const ref of refs.objectives.filter(r=>r.classification==='mandatory')){
  const route=idx.get(ref.areaId);
  for(const [kind,id] of ref.targets){const key=JSON.stringify([route.id,kind,id]),loc=C.guideMapStepLocation(route,{action:{kind,key},keys:[key]}),r=loc&&lookup(loc.area,route.region),goal=r&&M.guideObjectiveDescriptor(r,loc.goal);assert.ok(goal,ref.id+' / '+id);count++}
 }
 assert.equal(count,50);
 // Iron Plate is optional and its southeast chunk is not complete.
 const iron=lookup('Iron Island','Sinnoh');assert.equal(M.guideObjectiveDescriptor(iron,JSON.stringify([iron.routeId,'items','hidden-iron-plate'])),null);
});

test('39 additional original Rocket and Galactic references require unique exact source roster signatures',()=>{
 const fs=require('node:fs'),R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),bundle=fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(bundle),routes=JSON.parse(bundle.trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
 const records=R.regionalActorRecords.filter(r=>r.trainerSignature);assert.equal(records.length,39);assert.equal(new Set(records.map(r=>r.trainerId)).size,39);
 for(const r of records){const ref=lookup(r.area,{BPRE:'Kanto',IPKE:'Johto',CPUE:'Sinnoh'}[r.code]),route=routes.find(x=>x.id===ref.routeId),m=R.regionalMarkerAnnotation(r.code,r.section,{...r,...(r.originalTrainerId!==undefined?{trainerId:r.originalTrainerId}:{})}),marker={...m,type:'regional',sectionId:r.section},key=r.section+':'+r.key,t=ref.trainers.find(t=>t.id===r.trainerId);
  assert.equal(m.referenceMapOnly,true);assert.equal(Q.regionalInteractionCandidate(marker,ref).trainer.id,r.trainerId);assert.equal(Q.trainerSignatureMatch(ref.trainers,r.trainerId,r.trainerSignature),true);
  if(r.originalTrainerId!==undefined){assert.equal(R.regionalMarkerAnnotation(r.code,r.section,{...r,trainerId:r.originalTrainerId+1}).referenceCandidate,undefined);assert.equal(R.regionalMarkerAnnotation(r.code,r.section,{...r,trainerId:undefined}).referenceCandidate,undefined);}
  const bad={...t,team:t.team.map((x,i)=>i===0?{...x,level:x.level+1}:x)};
  for(const trainers of [ref.trainers.map(x=>x===t?bad:x),[...ref.trainers,{...t,id:'another-grunt'}],ref.trainers.map(x=>x===t?{...x,listedReward:x.listedReward+1}:x)]){
   assert.equal(Q.trainerSignatureMatch(trainers,r.trainerId,r.trainerSignature),false);
   assert.equal(Q.regionalInteractionCandidate(marker,{...ref,trainers}),null);
   assert.equal(Q.guideObjectiveDescriptor({...ref,trainers},JSON.stringify([ref.routeId,'trainers',r.trainerId])),null);
   assert.equal(R.regionalInteractionLinks({...route,trainers})[key],undefined);
  }
 }
});
test('Dojo choices open the shared room and individual reward balls without double-counting either alternative',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs'),tools=require('../v5-route-tools.js'),route=require('../routes/kanto-saffron-city.json'),ref=createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'))('Saffron City','Kanto');
 const ids=['dojo-hitmonlee','dojo-hitmonchan'],keys=ids.map(id=>JSON.stringify([route.id,'items',id])),choiceActions=keys.map((key,i)=>({key,label:ids[i]})),target={keys,choiceActions,done:false};
 const loc=C.guideMapStepLocation(route,target);assert.deepEqual(loc,{area:'Saffron City',goal:JSON.stringify([route.id,'rooms','dojo-choice']),crossArea:false});
 const room=Q.guideObjectiveDescriptor(ref,loc.goal);assert.equal(V.guideRoomSection({names:{'14_2':room.label},groups:{'Saffron City':['14_2']}},room,Q.guideRoomMatch),'14_2');
 assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);assert.equal(C.guideMapStepLocation(route,{...target,keys:[keys[0],keys[0]]}),null);
 for(let i=0;i<2;i++){const d=Q.guideObjectiveDescriptor(ref,keys[i]),r=R.regionalActorRecords.find(x=>x.code==='BPRE'&&x.section==='14_2'&&x.key==='object'+(5+i)),m=R.regionalMarkerAnnotation('BPRE','14_2',r);assert.equal(d.key,r.key);assert.equal(m.referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(d,'14_2',[m]),m);assert.equal(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'14_2'},ref).gifts[0].id,ids[i]);assert.equal(Q.guideObjectiveDescriptor({...ref,mapInteractionLinks:{...ref.mapInteractionLinks,'14_2:object4':{...ref.mapInteractionLinks['14_2:object4'],giftIds:[ids[i]]}}},keys[i]),null);}
 const checks=tools.setCompletion(route,'items',ids[0],{},true);assert.equal(tools.completion(route,'items',route.items.find(i=>i.id===ids[1]),checks).excluded,true);
});


test('isolated publisher reader can load the exact deployed Unova module set without regional card code',async()=>{
 const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'unova-reader-module-set-'));
 try{
  for(const name of ['beta-unova-map-active.cjs','beta-map-archive.cjs','beta-map-catalog.cjs','beta-map-content-links.cjs','beta-region-access.cjs','v5-guide-arrival-references.js'])fs.copyFileSync(path.join(__dirname,'..',name),path.join(dir,name));
  assert.equal(fs.existsSync(path.join(dir,'v5-map-npc-card.js')),false);
  assert(require(path.join(dir,'beta-unova-map-active.cjs')));
  assert.equal(typeof require(path.join(dir,'beta-map-content-links.cjs')).markerAnnotation,'function');
  const dockerfile=fs.readFileSync(path.join(__dirname,'../../tools/private-map-publisher/Dockerfile'),'utf8');
  assert.match(dockerfile,/v5-preview\/v5-guide-arrival-references\.js \/app\/reader\//);
  // Exercise the isolated reader's catalog builder, not just module import.
  // The synthetic fixture has no real game data/artwork or decoded ROM.
  const {rawFixture}=require('./unova-direct-cave-fixtures.cjs'),{deflateRawSync}=require('node:zlib');
  const raw=Buffer.from('const D='+JSON.stringify(rawFixture())+';const $=id=>document.getElementById(id);');
  const catalog=await require(path.join(dir,'beta-map-catalog.cjs')).buildCatalog({viewer:{data:deflateRawSync(raw),plainBytes:raw.length},manifest:{'synthetic.png':0}});
  assert(require(path.join(dir,'v5-guide-arrival-references.js')).reviewedGuideDirect(catalog,'Route 3','Wellspring Cave'));
 }finally{fs.rmSync(dir,{recursive:true,force:true});}
});


test('nine repeated story interactions retain exactly one original marker and no invented walking line',()=>{
 const fs=require('node:fs'),path=require('node:path'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),V=require('../v5-incremental-map-viewer.js');
 const all=fs.readdirSync(path.join(__dirname,'../routes')).filter(x=>x.endsWith('.json')).map(x=>require('../routes/'+x)),lookup=createReferenceIndex('const V5Routes='+JSON.stringify(all)+';');
 const cases=[["Johto", "Cherrygrove City", "67", "o0", ["items", "shoes"], ["items", "shoes"]], ["Johto", "Cherrygrove City", "67", "o0", ["items", "shoes"], ["items", "map-card"]], ["Johto", "Sprout Tower", "156", "o3", ["trainers", "npc:johto:sprout-tower:elder-li"], ["items", "flash"]], ["Johto", "Goldenrod City", "137", "o0", ["trainers", "npc:johto:goldenrod-city:gym-leader-whitney"], ["trainers", "npc:johto:goldenrod-city:gym-leader-whitney"]], ["Johto", "Goldenrod Radio Tower", "189", "o2", ["trainers", "npc:johto:goldenrod-radio-tower:executive-petrel-area"], ["trainers", "npc:johto:goldenrod-radio-tower:executive-petrel-area"]], ["Hoenn", "Rusturf Tunnel", "24_4", "object5", ["trainers", "npc:hoenn:rusturf-tunnel:team-aqua-grunt"], ["items", "goods"]], ["Hoenn", "Petalburg City", "8_1", "object0", ["trainers", "npc:hoenn:petalburg-city:gym-leader-norman"], ["items", "norman-facade"]], ["Hoenn", "Magma Hideout", "24_91", "object5", ["trainers", "npc:hoenn:magma-hideout:maxie-18"], ["trainers", "npc:hoenn:magma-hideout:maxie-18"]], ["Hoenn", "Aqua Hideout", "24_25", "object0", ["trainers", "npc:hoenn:aqua-hideout:aqua-admin-matt-9"], ["trainers", "npc:hoenn:aqua-hideout:aqua-admin-matt-9"]]];
 for(const [region,area,section,key,priorKey,goalKey] of cases){
  const ref=lookup(area,region),prior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,...priorKey])),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,...goalKey]));
  const record=R.regionalActorRecords.find(r=>r.code===V.codes[region]&&r.section===section&&r.key===key);
  assert(prior&&goal&&record);
  const marker=R.regionalMarkerAnnotation(record.code,section,record);
  assert.equal(Q.guideSameInteraction(prior,goal,section,[marker]),true,area);
  assert.equal(Q.guideSameInteraction(prior,goal,section,[marker,marker]),false);
  assert.equal(Q.guideSameInteraction(prior,goal,'999',[marker]),false);
  assert.equal(Q.guideSameInteraction({...prior,script:'stale'},goal,section,[marker]),false);
  assert.equal(Q.guideSameInteraction(prior,goal,section,[{...marker,referenceMapOnly:true}]),false);
  assert.equal(Q.guideSameInteraction(prior,goal,section,[{...marker,referenceSharedTilePhase:true}]),false);
  assert.equal(Q.guideSameInteraction(prior,goal,section,[{...marker,referenceCandidate:false}]),false);
  assert.equal(V.guideReferenceWalk({},32,marker,marker),null);
 }
 // A pickup is not a repeat conversation even when the URL repeats it.
 const item={section:'one',key:'item',script:1,expected:'item',kind:'items',id:'potion',area:'Room',region:'Johto'};
 assert.equal(Q.guideSameInteraction(item,item,'one',[{type:'object',key:'item',script:1,referenceCandidate:true,referenceKind:'item',itemRefId:'potion'}]),false);
});

test('story scene gaps use eleven exact scene-only targets and two alternate home views',()=>{
 const fs=require('node:fs'),path=require('node:path'),Q=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs');
 const all=fs.readdirSync(path.join(__dirname,'../routes')).filter(x=>x.endsWith('.json')).map(x=>require('../routes/'+x)),lookup=createReferenceIndex('const V5Routes='+JSON.stringify(all)+';');
 const cases=[["kanto:pokemon-tower","trainers","npc:kanto:pokemon-tower:rival-gary-area","Kanto","tower-gary-scene","1_89","Pokémon Tower","Pokémon Tower · 2F",["object0","unresolved",72,16,5],null],["kanto:rocket-game-corner","items","lift-key-14","Kanto","hideout-lift-key-scene","1_45","Rocket Hideout","Rocket Hideout · B4F",["object3","unresolved",92,3,2],null],["hoenn:rustboro-city","items","stone-letter","Hoenn","devon-stone-rewards","11_2","Rustboro City","Rustboro City · Devon Corporation 3F",["object0","unresolved",48,17,5],["object2","unresolved",48,15,5]],["hoenn:rustboro-city","items","stone-pokenav","Hoenn","devon-stone-rewards","11_2","Rustboro City","Rustboro City · Devon Corporation 3F",["object0","unresolved",48,17,5],["object2","unresolved",48,15,5]],["hoenn:route-119","items","fly","Hoenn","route119-fly-reward","0_34","Route 119","Route 119",["object15","unresolved",240,25,32],["object24","unresolved",243,17,33]],["hoenn:lavaridge-town","items","go-goggles","Hoenn","lavaridge-go-goggles","0_12","Lavaridge Town","Lavaridge Town",["object7","unresolved",240,12,15],["object6","unresolved",243,6,16]],["hoenn:sootopolis-city","items","waterfall","Hoenn","wallace-waterfall","0_7","Sootopolis City","Sootopolis City",["object17","unresolved",133,31,18],null],["hoenn:mt-chimney","items","meteorite","Hoenn","chimney-meteorite","24_12","Mt. Chimney","Mt. Chimney · section 24_12",null,null],["hoenn:mt-chimney","trainers","npc:hoenn:mt-chimney:team-magma-grunt-a","Hoenn","chimney-grunts-scene","24_12","Mt. Chimney","Mt. Chimney · section 24_12",["object21","unresolved",119,9,16],["object28","unresolved",120,13,16]],["hoenn:mt-chimney","trainers","npc:hoenn:mt-chimney:team-magma-grunt-b","Hoenn","chimney-grunts-scene","24_12","Mt. Chimney","Mt. Chimney · section 24_12",["object21","unresolved",119,9,16],["object28","unresolved",120,13,16]],["johto:team-rocket-hq","trainers","npc:johto:team-rocket-hq:b1f-executive-ariana","Johto","hq-ariana-scene","248","Team Rocket HQ","Team Rocket HQ · section 248",["o8",0,223,32,30],["o7",0,222,30,30]]];
 for(const [rid,kind,id,region,room,section,group,label,actor,alternate] of cases){
  const route=all.find(r=>r.id===rid),ref=lookup(route.name,region),key=JSON.stringify([rid,kind,id]),goal=JSON.stringify([rid,'rooms',room]),target={action:{kind,key},keys:[key]},loc=C.guideMapStepLocation(route,target);
  assert.equal(loc.goal,goal,id);assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);
  const g=Q.guideObjectiveDescriptor(ref,goal),directory={names:{[section]:label},groups:{[group]:[section]}};
  assert.equal(V.guideRoomSection(directory,g,Q.guideRoomMatch),section,id);
  assert.equal(V.guideRoomSection({...directory,names:{[section]:'Stale room'}},g,Q.guideRoomMatch),null);
  assert.equal(V.guideRoomSection({...directory,names:{...directory.names,other:label}},g,Q.guideRoomMatch),null);
  const marker=a=>({key:a[0],type:'object',script:a[1],graphics:a[2],x:a[3],z:a[4]});
  const markers=[actor,alternate].filter(Boolean).map(marker);
  if(actor){assert.equal(Q.guideRoomAppearance(g,section,markers),markers[0]);assert.equal(Q.guideRoomAppearance(g,section,[{...markers[0],x:markers[0].x+1}]),null);assert.equal(Q.guideRoomAppearance(g,section,[...markers,markers[0]]),null);}
  if(alternate)assert.equal(Q.guideRoomAlternateAppearance(g,section,markers),markers[1]);
  assert.equal(Q.guideObjectiveMarker(g,section,markers),null,id);assert.equal(Q.guideRoomTrigger(g,section,markers),null,id);
  const mutated={...route,[kind]:route[kind].map(x=>x.id===id?{...x,identityUnknown:true}:x)};
  assert.equal(C.guideMapStepLocation(mutated,target),null,id);
 }
 const home=lookup('Littleroot Town','Hoenn'),homeKey=JSON.stringify([home.routeId,'items','mom-shoes']),goal=Q.guideObjectiveDescriptor(home,homeKey);
 const names={'1_0':'Littleroot Town · Brendan’s house 1F','1_2':'Littleroot Town · May’s house 1F'},directory={names,groups:{'Littleroot Town':['1_0','1_2']}};
 assert.deepEqual(V.guideVariantSections(directory,goal,Q.regionalAreaName),['1_0','1_2']);
 for(const [section,x] of [['1_0',2],['1_2',8]]){
  const r=R.regionalActorRecords.find(r=>r.code==='BPEE'&&r.section===section&&r.key==='object0'),m=R.regionalMarkerAnnotation('BPEE',section,r);
  assert.equal(m.x,x);const hit=Q.guideObjectiveMarker(goal,section,[m]);assert.equal(hit.referenceMapOnly,true);assert.equal(hit.guideVariantReference,true);
  for(const bad of [{...m,graphics:214},{...m,referenceGift:false},{...m,referenceLabel:'Other'},{...m,x:x+1}])assert.equal(Q.guideObjectiveMarker(goal,section,[bad]),null);
  assert.equal(Q.guideObjectiveMarker(goal,section,[m,m]),null);
 }
 const missing={...home,mapInteractionLinks:{...home.mapInteractionLinks}};delete missing.mapInteractionLinks['1_2:object0'];assert.equal(Q.guideObjectiveDescriptor(missing,homeKey),null);
 const guard=R.regionalActorRecords.find(r=>r.trainerId==='npc:kanto:rocket-game-corner:team-rocket-grunt-1'),marker=R.regionalMarkerAnnotation('BPRE',guard.section,{...guard,trainerId:357}),guardDir={names:{'10_14':'Celadon City · Game Corner'},groups:{'Celadon City':['10_14']}};
 assert.equal(V.markerReferenceArea('Kanto','10_14',V.referenceGroup(guardDir,'10_14'),guardDir.names['10_14'],marker,guardDir),'Rocket Game Corner');
 assert.equal(V.markerReferenceArea('Kanto','10_14',V.referenceGroup(guardDir,'10_14'),guardDir.names['10_14'],{...marker,x:12},guardDir),'Celadon City');
});

test('source-reviewed rival and paired Galactic scene references open exact original areas without paths',()=>{
 const fs=require('node:fs'),path=require('node:path'),Q=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),V=require('../v5-incremental-map-viewer.js');
 const all=fs.readdirSync(path.join(__dirname,'../routes')).filter(x=>x.endsWith('.json')).map(x=>require('../routes/'+x)),lookup=createReferenceIndex('const V5Routes='+JSON.stringify(all)+';');
 const rows=[
  ['kanto:route-24','rival-gary','Cerulean City','kanto:cerulean-city','route24-rival-scene','3_3','Cerulean City','Cerulean City',['object7','unresolved',72,22,0],null],
  ['sinnoh:pokemon-league','rival-barry','Pokémon League','sinnoh:pokemon-league','league-barry-scene','175','Pokémon League','Pokémon League · North Pokémon Center 1F',['o5',0,148,11,11],null],
  ...['galactic-grunt-1','galactic-grunt-2'].map(id=>['sinnoh:spear-pillar',id,'Spear Pillar','sinnoh:spear-pillar','spear-grunts-scene','220','Spear Pillar','Spear Pillar · section 220',['o0',6,125,30,48],['o3',6,124,32,48]]),
  ...['commander-mars','commander-jupiter'].map(id=>['sinnoh:spear-pillar',id,'Spear Pillar','sinnoh:spear-pillar','spear-commanders-scene','220','Spear Pillar','Spear Pillar · section 220',['o2',8,121,33,32],['o4',7,123,29,32]]),
  ...['galactic-grunt-1','galactic-grunt-2'].map(id=>['sinnoh:veilstone-city',id,'Veilstone City','sinnoh:veilstone-city','veilstone-dex-grunts-scene','132','Veilstone City','Veilstone City',['o7',11,124,697,595],['o20',12,124,697,597]])
 ];
 for(const [rid,short,area,dest,room,section,group,label,actor,alt] of rows){
  const route=all.find(r=>r.id===rid),id='npc:'+rid+':'+short,key=JSON.stringify([rid,'trainers',id]),goal=JSON.stringify([dest,'rooms',room]),target={action:{kind:'trainers',key},keys:[key]};
  assert.deepEqual(C.guideMapStepLocation(route,target),{area,goal,crossArea:rid!==dest});
  assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);
  assert.equal(C.guideMapStepLocation(route,{...target,keys:[key,key]}),null);
  for(const changed of [{name:'wrong'},{identityUnknown:true},{stageUnresolved:true}])assert.equal(C.guideMapStepLocation({...route,trainers:route.trainers.map(t=>t.id===id?{...t,...changed}:t)},target),null);
  const d=Q.guideObjectiveDescriptor(lookup(area,route.region),goal),directory={names:{[section]:label},groups:{[group]:[section]}};
  assert.equal(V.guideRoomSection(directory,d,Q.guideRoomMatch),section);assert.equal(V.guideRoomSection({...directory,names:{[section]:'Wrong room'}},d,Q.guideRoomMatch),null);
  const markers=[actor,alt].filter(Boolean).map(([key,script,graphics,x,z])=>({type:'object',key,script,graphics,x,z}));
  assert.equal(Q.guideRoomAppearance(d,section,markers),markers[0]);assert.equal(Q.guideRoomAppearance(d,section,[{...markers[0],graphics:999}]),null);assert.equal(Q.guideRoomAppearance(d,section,[...markers,markers[0]]),null);
  if(alt){assert.equal(Q.guideRoomAlternateAppearance(d,section,markers),markers[1]);assert.equal(Q.guideRoomAlternateAppearance(d,section,[markers[0],{...markers[1],z:999}]),null);}
  assert.equal(Q.guideRoomTrigger(d,section,markers),null);assert.equal(Q.guideObjectiveMarker(d,section,markers),null);
 }
});

test('native field obstacle cards require exact regional role, graphics and script, not area-level assumptions',()=>{
 const Q=require('../v5-map-npc-card.js');
 const rows=[['Kanto','Cut tree',95,'unresolved','Cut'],['Kanto','Rock Smash rock',96,'unresolved','Rock Smash'],['Kanto','Strength boulder',97,'unresolved','Strength'],['Hoenn','Cut tree',82,'unresolved','Cut'],['Hoenn','Rock Smash rock',86,'unresolved','Rock Smash'],['Hoenn','Strength boulder',87,'unresolved','Strength'],['Johto','Cut interaction',86,10000,'Cut'],['Johto','Rock Smash interaction',85,10001,'Rock Smash'],['Johto','Strength interaction',84,10002,'Strength'],['Sinnoh','Field move interaction',86,10000,'Cut'],['Sinnoh','Field move interaction',85,10001,'Rock Smash'],['Sinnoh','Field move interaction',84,10002,'Strength']];
 for(const [region,role,graphics,script,move] of rows){
  const raw={type:'object',key:'object2',role,graphics,script,x:5,z:6};
  const card={...raw,type:'regional',nativeMarkerType:'object'};
  for(const marker of [raw,card]){
   const info=Q.fieldObstacleReference(region,marker);assert.equal(info.move,move);assert.ok(info.action.includes(move));
   for(const delta of [{graphics:255},{script:'stale'},{role:'Unverified'},{type:'warp'},{key:''},{x:NaN},{referenceCandidate:true},{referenceGift:true},{nativeItemName:'Potion'},{nativeTrainerName:'NPC'}])assert.equal(Q.fieldObstacleReference(region,{...marker,...delta}),null);
   assert.equal(Q.fieldObstacleReference('Unova',marker),null);
  }
  assert.equal(Q.fieldObstacleReference(region,{...card,nativeMarkerType:'background'}),null);
 }
 assert.equal(Q.fieldObstacleReference('Sinnoh',{type:'object',key:'o2',role:'Field move interaction',graphics:86,script:10001,x:3,z:4}),null);
});

test('Day Care and breeder cards keep distinct roles on nine scoped original actors',()=>{
 const {regionalActorRecords,regionalMarkerAnnotation}=require('../beta-map-content-links.cjs');
 const {regionalInteractionCandidate,serviceStockData}=require('../v5-map-npc-card.js');
 const lookup=createReferenceIndex(require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const cases=[['BPRE','3_15','object0','Four Island','Kanto','breeder'],['BPRE','35_0','object0','Four Island','Kanto','daycare'],['BPRE','17_0','object0','Route 5','Kanto','daycare'],['BPEE','0_32','object2','Route 117','Hoenn','breeder'],['BPEE','22_0','object0','Route 117','Hoenn','daycare'],['IPKE','38','o10','Route 34','Johto','breeder'],['IPKE','331','o0','Route 34','Johto','daycare'],['CPUE','433','o3','Solaceon Town','Sinnoh','breeder'],['CPUE','437','o0','Solaceon Town','Sinnoh','daycare']];
 assert.equal(regionalActorRecords.filter(r=>['breeder','daycare'].includes(r.serviceKind)).length,cases.length);
 for(const [code,section,key,area,region,kind] of cases){
  const r=regionalActorRecords.find(x=>x.code===code&&x.section===section&&x.key===key);
  assert.ok(r);assert.equal(r.serviceKind,kind);assert.equal(r.mapOnly,true);
  const {type,role,script,x,z,graphics}=r;
  const source={key,type,role,script,x,z,graphics};
  const marker={...regionalMarkerAnnotation(code,section,source),type:'regional',sectionId:section};
  const ref=lookup(area,region),card=regionalInteractionCandidate(marker,ref);
  assert.ok(card,region+'/'+section+'/'+key);
  assert.equal(card.npc.kind,kind==='breeder'?'Breeding service':'Leveling service');
  assert.match(card.npc.role,kind==='breeder'?/consumes the parents/:/separate from breeding/);
  assert.equal(card.npc.location,kind==='breeder'?'Outside the Pokémon Day Care':'Inside the Pokémon Day Care');
  assert.equal(serviceStockData(card.npc),null);assert.deepEqual(card.gifts,[]);
  if(code==='IPKE'&&section==='38'&&key==='o10'){
   assert.match(card.npc.serviceNote,/open the PC.*refills the Sweet Scent Ocarina/);
   assert.match(card.npc.serviceNote,/not a full-party healing service/);
   assert.deepEqual(card.npc.serviceNoteSources,[
    'https://forums.pokemmo.com/index.php?/topic/189893-changelog-shiny-wars-2025/',
    'https://forums.pokemmo.com/index.php?/topic/192933-changelog-halloween-2025/',
    'https://forums.pokemmo.com/index.php?/topic/200049-ditto-daycare-fix-at-rt-34/'
   ]);
   assert.equal(card.npc.kind,'Breeding service');assert.equal(card.npc.healer,undefined);
  }else{assert.equal(card.npc.serviceNote,undefined);assert.equal(card.npc.serviceNoteSources,undefined);}

  assert.equal(regionalMarkerAnnotation(code,section,{...source,x:x+1}).referenceCandidate,undefined);
  assert.equal(regionalInteractionCandidate({...marker,referenceArea:'Other area'},ref),null);
  assert.equal(regionalInteractionCandidate({...marker,referenceNpc:false},ref),null);
 }
});

test('reviewed Sinnoh sign cards identify only the exact original sign, not an exit or a resident',()=>{
 const {nativeSignReference}=require('../v5-map-npc-card.js');
 const fixtures=[
  ['342','o4',7,94,151,843,'Directional signpost · native object','Sign to Sandgem Town','route_201'],
  ['3','o13',24,93,141,755,'Signboard · native object','Pokétch Company sign','jubilife_city'],
  ['3','o8',22,91,176,744,'Map signpost · native object','Map signpost','jubilife_city'],
  ['45','o6',16,95,278,756,'Gym signpost · native object','Oreburgh City Gym sign','oreburgh_city'],
  ['342','o10',8,96,136,851,'Trainer tips signpost · native object','Trainer tips sign','route_201'],
  ['504','o2',1,93,61,46,'Signboard · native object','Area 1 sign','great_marsh_1']
 ];
 for(const [section,key,script,graphics,x,z,role,name,folder] of fixtures){
  const m={key,script,graphics,x,z,role,type:'object'};
  const sign=nativeSignReference('Sinnoh',section,m);
  assert.equal(sign.name,name);assert.match(sign.source,new RegExp('/'+folder+'/events.json$'));
  assert.deepEqual(nativeSignReference('Sinnoh',section,{...m,type:'regional',nativeMarkerType:'object'}),sign);
  for(const drift of [{script:script+1},{graphics:graphics+1},{x:x+1},{z:z+1},{role:'Native object — role unverified'},{key:'o999'},{referenceCandidate:true},{referenceNpc:true},{nativeItemName:'Potion'},{type:'warp'}])assert.equal(nativeSignReference('Sinnoh',section,{...m,...drift}),null);
  assert.equal(nativeSignReference('Johto',section,m),null);
  assert.equal(nativeSignReference('Sinnoh','9999',m),null);
  assert.equal(Object.hasOwn(sign,'target'),false);
 }
 assert.match(nativeSignReference('Sinnoh','342',{key:'o4',script:7,graphics:94,x:151,z:843,role:'Directional signpost · native object',type:'object'}).action,/not a verified exit/);
 assert.equal(nativeSignReference('Sinnoh','322',{key:'o1',script:1,graphics:93,x:22,z:35,role:'Signboard · native object',type:'object'}),null);
});

test('GBA source sign backgrounds are identifiable without guessing their current text or exits',()=>{
 const {nativeSignReference}=require('../v5-map-npc-card.js');
 const rows=[
  ['Kanto','1_0','background0',0,39,59,'Trainer tips sign','ViridianForest'],
  ['Kanto','1_0','background3',0,6,12,'Exit sign','ViridianForest'],
  ['Kanto','1_47','background0',0,30,1,'Floor sign','SilphCo_1F'],
  ['Hoenn','0_0','background0',0,17,10,'Petalburg City Gym sign','PetalburgCity'],
  ['Hoenn','0_0','background1',1,26,12,'Poké Mart sign','PetalburgCity'],
  ['Hoenn','0_0','background2',1,21,16,'Pokémon Center sign','PetalburgCity'],
  ['Hoenn','0_0','background6',0,8,9,'Wally’s house sign','PetalburgCity']
 ];
 for(const [region,section,key,kind,x,z,name,folder] of rows){
  const m={type:'background',key,kind,x,z,script:'unresolved',role:'Background interaction — role unverified'};
  const sign=nativeSignReference(region,section,m);
  assert.equal(sign.name,name);assert.match(sign.source,new RegExp('/'+folder+'/map.json$'));
  assert.equal(Object.hasOwn(sign,'target'),false);
  assert.deepEqual(nativeSignReference(region,section,{...m,type:'regional',nativeMarkerType:'background'}),sign);
  for(const drift of [{x:x+1},{z:z+1},{kind:kind+1},{script:0},{role:'Hidden item'},{type:'object'},{key:'background999'},{referenceCandidate:true},{referenceNpc:true},{nativeItemName:'Potion'}])assert.equal(nativeSignReference(region,section,{...m,...drift}),null);
  assert.equal(nativeSignReference('Johto',section,m),null);
  assert.equal(nativeSignReference(region,'999_999',m),null);
 }
 assert.match(nativeSignReference('Kanto','1_0',{type:'background',key:'background3',kind:0,x:6,z:12,script:'unresolved',role:'Background interaction — role unverified'}).action,/not a verified exit/);
});

test('Johto background signs require a matched original signpost opcode and exact native identity',()=>{
 const {nativeSignReference}=require('../v5-map-npc-card.js');
 const fixtures=[
  ['33','b0',5,581,397,'Directional signpost','030_R29','0225_R29'],
  ['34','b2',8,549,319,'Trainer tips sign','031_R30','0227_R30'],
  ['34','b3',9,566,294,'Landmark signboard','031_R30','0227_R30'],
  ['60','b2',15,685,400,'Map signpost','057_T20','0842_T20']
 ];
 for(const [section,key,script,x,z,name,eventFile,scriptFile] of fixtures){
  const m={type:'background',key,script,native_type:1,x,z,role:'Background interaction — role unverified'};
  const sign=nativeSignReference('Johto',section,m);
  assert.equal(sign.name,name);
  assert.ok(sign.source.endsWith('/'+eventFile+'.json'));
  assert.ok(sign.scriptSource.endsWith('/scr_seq_'+scriptFile+'.s'));
  assert.equal(Object.hasOwn(sign,'target'),false);
  assert.deepEqual(nativeSignReference('Johto',section,{...m,type:'regional',nativeMarkerType:'background'}),sign);
  for(const drift of [{script:script+1},{native_type:0},{x:x+1},{z:z+1},{role:'Hidden item interaction'},{key:'b999'},{referenceCandidate:true},{referenceNpc:true},{nativeItemName:'Potion'},{type:'object'}])assert.equal(nativeSignReference('Johto',section,{...m,...drift}),null);
  assert.equal(nativeSignReference('Sinnoh',section,m),null);
  assert.equal(nativeSignReference('Johto','9999',m),null);
 }
 assert.match(nativeSignReference('Johto','33',{type:'background',key:'b0',script:5,native_type:1,x:581,z:397,role:'Background interaction — role unverified'}).action,/not a verified exit/);
});


test('GBA service controls match nine exact original background events without claiming current menus or routes',()=>{
 const {nativeServiceReference,nativeSignReference}=require('../v5-map-npc-card.js');
 const rows=[["Kanto", "1_46", "background0", 0, 2, "RocketHideout_Elevator_EventScript_FloorSelect"], ["Kanto", "1_58", "background0", 0, 2, "SilphCo_Elevator_EventScript_FloorSelect"], ["Kanto", "10_5", "background1", 10, 3, "CeladonCity_DepartmentStore_Roof_EventScript_VendingMachine"], ["Kanto", "10_5", "background2", 11, 3, "CeladonCity_DepartmentStore_Roof_EventScript_VendingMachine"], ["Kanto", "10_5", "background3", 12, 3, "CeladonCity_DepartmentStore_Roof_EventScript_VendingMachine"], ["Kanto", "10_6", "background0", 0, 2, "CeladonCity_DepartmentStore_Elevator_EventScript_FloorSelect"], ["Kanto", "10_6", "background1", 4, 1, "CeladonCity_DepartmentStore_Elevator_EventScript_FloorSelect"], ["Hoenn", "13_21", "background0", 9, 1, "LilycoveCity_DepartmentStoreRooftop_EventScript_VendingMachine"], ["Hoenn", "13_21", "background1", 10, 1, "LilycoveCity_DepartmentStoreRooftop_EventScript_VendingMachine"]];
 for(const [region,section,key,x,z,script] of rows){
  const m={type:'background',key,x,z,kind:0,script:'unresolved',role:'Background interaction — role unverified'};
  const service=nativeServiceReference(region,section,m);
  assert.equal(service.name,script.endsWith('VendingMachine')?'Vending machine':'Elevator controls');
  assert.equal(Object.hasOwn(service,'target'),false);assert.match(service.source,/map\.json$/);assert.match(service.gameSource,/forums\.pokemmo\.com/);
  assert.deepEqual(nativeServiceReference(region,section,{...m,type:'regional',nativeMarkerType:'background'}),service);
  assert.equal(nativeSignReference(region,section,m),null);
  for(const drift of [{x:x+1},{z:z+1},{kind:1},{script:0},{role:'Hidden item'},{type:'object'},{key:'background999'},{referenceCandidate:true},{referenceNpc:true},{nativeItemName:'Potion'}])assert.equal(nativeServiceReference(region,section,{...m,...drift}),null);
  assert.equal(nativeServiceReference('Johto',section,m),null);assert.equal(nativeServiceReference(region,'999_999',m),null);
 }
 assert.match(nativeServiceReference('Kanto','1_46',{type:'background',key:'background0',x:0,z:2,kind:0,script:'unresolved',role:'Background interaction — role unverified'}).action,/Lift Key/);
});

test('Jubilife coupon and Pokétch steps show exact appearance references without changing gifts or progression',()=>{
 const fs=require('node:fs'),path=require('node:path'),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),V=require('../v5-incremental-map-viewer.js');
 const route=require('../routes/sinnoh-jubilife-city.json'),ref=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'))('Jubilife City','Sinnoh'),before=JSON.stringify(route);
 const rows=[
  ['coupon-1','jubilife-coupon-1','o24',14,43,183,769,3,501,'clown-1'],
  ['coupon-2','jubilife-coupon-2','o25',15,43,143,754,3,501,'clown-2'],
  ['coupon-3','jubilife-coupon-3','o27',16,43,164,752,9,568,'clown-3'],
  ['president-poketch','jubilife-poketch-president','o23',18,82,174,771,13,502,'president']
 ];
 const directory={names:{3:'Jubilife City'},groups:{'Jubilife City':[3]}};
 for(const [id,room,key,script,graphics,x,z,movement,flag,npc] of rows){
  const raw=JSON.stringify([route.id,'items',id]),goal=JSON.stringify([route.id,'rooms',room]),target={action:{kind:'items',key:raw},keys:[raw]};
  assert.equal(C.guideMapObjectiveKey(route,raw),goal);
  assert.deepEqual(C.guideMapStepLocation(route,target),{area:'Jubilife City',goal,crossArea:false});
  assert.equal(C.guideMapStepLocation(route,{...target,done:true}),null);
  assert.equal(C.guideMapStepLocation(route,{...target,keys:[raw,raw]}),null);
  assert.equal(C.guideMapObjectiveKey({...route,region:'Kanto'},raw),null);
  for(const changed of [{name:'Other'},{kind:'item'},{identityUnknown:true},{stageUnresolved:true}])assert.equal(C.guideMapObjectiveKey({...route,items:route.items.map(g=>g.id===id?{...g,...changed}:g)},raw),null);
  const desc=Q.guideObjectiveDescriptor(ref,goal),npcId='interaction:'+route.id+':'+npc,actor={key,type:'object',script,graphics,x,z,movement,flag};
  assert.equal(desc.appearanceNpcId,npcId);assert.equal(desc.appearanceGiftId,id);assert.equal(desc.roomOnly,true);
  assert.equal(V.guideRoomSection(directory,desc,Q.guideRoomMatch),'3');
  assert.equal(V.guideRoomSection({...directory,names:{3:'Other'}},desc,Q.guideRoomMatch),null);
  assert.equal(Q.guideRoomAppearance(desc,'3',[actor]),actor);
  assert.equal(Q.guideRoomAppearance(desc,'3',[actor,actor]),null);
  assert.equal(Q.guideRoomAppearance(desc,'4',[actor]),null);
  for(const changed of [{x:x+1},{z:z+1},{script:script+1},{graphics:graphics+1},{movement:movement+1},{flag:flag+1}])assert.equal(Q.guideRoomAppearance(desc,'3',[{...actor,...changed}]),null);
  assert.equal(Q.guideRoomAppearance({...desc,appearanceMovement:0},'3',[actor]),null);
  assert.equal(Q.guideRoomTrigger(desc,'3',[actor]),null);
  assert.equal(Q.guideObjectiveMarker(desc,'3',[actor]),null);
  for(const changed of [
   {gifts:ref.gifts.filter(g=>g.id!==id)},
   {gifts:[...ref.gifts,ref.gifts.find(g=>g.id===id)]},
   {npcs:ref.npcs.filter(n=>n.id!==npcId)},
   {npcs:[...ref.npcs,ref.npcs.find(n=>n.id===npcId)]},
   {mapInteractionLinks:{...ref.mapInteractionLinks,['3:'+key]:{...ref.mapInteractionLinks['3:'+key],script:script+1}}}
  ])assert.equal(Q.guideObjectiveDescriptor({...ref,...changed},goal),null);
  // The ordinary map retains the exact gift role and card; only Guide's
  // display changes, so no new pickup or completion record is introduced.
  const rec=R.regionalActorRecords.find(r=>r.code==='CPUE'&&r.section==='3'&&r.key===key&&r.giftIds?.includes(id));
  assert(rec);const marker=R.regionalMarkerAnnotation('CPUE','3',{...actor,role:rec.role});
  const card=Q.regionalInteractionCandidate({...marker,sectionId:'3',type:'regional'},ref);
  assert.equal(card?.giftNpcAliasId,npcId);assert.deepEqual(card.gifts.map(g=>g.id),[id]);
 }
 assert.equal(JSON.stringify(route),before);
});


test('Route 13 links six source-listed roles to their own original actor, without claiming the disputed TM or a new reward',()=>{
 const {records,markerAnnotation}=require('../beta-map-content-links.cjs'),r=ref('Route 13'),Q=require('../v5-map-npc-card.js');
 const expected=[["370:actor:27",8,28,[21,6,20,14],"interaction:unova:route-13:gram-one-giver"],["370:actor:26",7,84,[21,7,27,21],"interaction:unova:route-13:gram-three-giver"],["370:actor:23",5,15,[21,6,11,20],"interaction:unova:route-13:wingull-letter-quest"],["370:actor:16",1,83,[21,7,12,15],"interaction:unova:route-13:treasure-hunter"],["371:actor:0",1,32,[0,0,4,4],"interaction:unova:route-13:plate-giver"],["373:actor:0",2281,28,[0,0,3,3],"interaction:unova:route-13:starter-finisher-tutor"]];
 assert.equal(expected.length,6);assert.equal(new Set(expected.map(q=>q[4])).size,6);
 for(const [key,script,sprite,anchor,id] of expected){
  const raw={kind:'actor',script,sprite,anchor},a=markerAnnotation('Route 13',key,'actor',raw),link=r.mapInteractionLinks[key];
  assert.equal(a.referenceMapOnly,true);assert.equal(a.referenceKind,'interaction');
  assert.equal(link?.id,id);assert.equal(link?.script,script);
  assert.equal(r.npcs.filter(n=>n.id===id).length,1);
  assert.deepEqual(r.npcs.find(n=>n.id===id).itemIds,[]);
  assert.deepEqual(markerAnnotation('Route 13',key,'actor',{...raw,sprite:sprite+1}),{});
  assert.deepEqual(markerAnnotation('Route 13',key,'actor',{...raw,anchor:[anchor[0],anchor[1],anchor[2]+1,anchor[3]]}),{});
  assert.deepEqual(markerAnnotation('Route 13',key,'actor',{...raw,script:script+1}),{});
  const desc=Q.guideObjectiveDescriptor(r,JSON.stringify([r.routeId,'npcs',id]));
  assert(desc);assert.equal(Q.guideObjectiveMarker(desc,key.split(':')[0],[{...a,key,type:'actor',script,x:1,y:2}])?.referenceMapOnly,true);
 }
 assert.match(r.npcs.find(n=>n.id.endsWith(':wingull-letter-quest')).role,/disagree on the TM reward/);
 for(const key of ['370:actor:24','370:actor:25','373:actor:1','370:actor:6'])assert.equal(r.mapInteractionLinks[key],undefined);
 assert.equal(r.gifts.length,0);
});


test('original-coordinate pickups use canonical PokeMMO identities, with exact Guidance Chamber alias and seasonal safeguards',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js');
 const expected=[{"area":"Lostlorn Forest","key":"385:actor:2","type":"actor","script":7050,"sprite":210,"anchor":[0,1,12,9],"kind":"item","id":"big-mushroom","name":"Big Mushroom","originalName":"Big Mushroom","source":"https://pokemmo.shoutwiki.com/wiki/Lostlorn_Forest","originalItemSource":"https://theroutepedia.com/pokemon-white/lostlorn-forest","evidence":"Unique lower-height stump pickup; PokeMMO wiki confirms item. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed."},{"area":"Lostlorn Forest","key":"385:actor:3","type":"actor","script":7049,"sprite":216,"anchor":[0,1,27,16],"kind":"item","id":"rare-candy","name":"Rare Candy","originalName":"Rare Candy","source":"https://pokemmo.shoutwiki.com/wiki/Lostlorn_Forest","originalItemSource":"https://theroutepedia.com/pokemon-white/lostlorn-forest","evidence":"Upper-height pickup at 80; require Waterfall/Surf from canonical item. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed."},{"area":"Guidance Chamber","refArea":"Mistralton Cave","key":"335:actor:3","type":"actor","script":7102,"sprite":110,"anchor":[0,0,6,27],"kind":"item","id":"revive","name":"Revive","floor":"Guidance Chamber","originalName":"Revive","source":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331","originalItemSource":"https://theroutepedia.com/pokemon-white/guidance-chamber","evidence":"PokeMMO guide confirms west of stair. Dedicated named room currently has no canonical card lookup. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed.","referenceMapOnly":true,"guideItemExcluded":true},{"area":"Guidance Chamber","refArea":"Mistralton Cave","key":"335:actor:4","type":"actor","script":7101,"sprite":110,"anchor":[0,0,23,3],"kind":"item","id":"dusk","name":"Dusk Stone","floor":"Guidance Chamber","originalName":"Dusk Stone","source":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331","originalItemSource":"https://theroutepedia.com/pokemon-white/guidance-chamber","evidence":"PokeMMO source confirms northeast chamber. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed.","referenceMapOnly":true,"guideItemExcluded":true},{"area":"Guidance Chamber","refArea":"Mistralton Cave","key":"335:actor:5","type":"actor","script":7103,"sprite":110,"anchor":[0,0,8,9],"kind":"item","id":"rare","name":"Rare Candy","floor":"Guidance Chamber","originalName":"Rare Candy","source":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331","originalItemSource":"https://theroutepedia.com/pokemon-white/guidance-chamber","evidence":"PokeMMO guide confirms beyond boulders. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed.","referenceMapOnly":true,"guideItemExcluded":true},{"area":"Guidance Chamber","refArea":"Mistralton Cave","key":"335:interactable:0","type":"interactable","script":8155,"anchor":[0,0,7,9],"kind":"hidden","id":"carbos","name":"Carbos","floor":"Guidance Chamber","originalName":"Carbos","source":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331","originalItemSource":"https://theroutepedia.com/pokemon-white/guidance-chamber","evidence":"PokeMMO guide confirms directly behind Rare Candy. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed.","referenceMapOnly":true,"guideItemExcluded":true},{"area":"Guidance Chamber","refArea":"Mistralton Cave","key":"335:interactable:1","type":"interactable","script":8059,"anchor":[0,0,28,7],"kind":"hidden","id":"great-guidance","name":"Great Ball","floor":"Guidance Chamber","originalName":"Ultra Ball","source":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331","originalItemSource":"https://theroutepedia.com/pokemon-white/guidance-chamber","evidence":"PokeMMO guide specifies Great Ball, original Ultra Ball. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed.","referenceMapOnly":true,"guideItemExcluded":true},{"area":"Cold Storage","key":"191:actor:6","type":"actor","script":7002,"sprite":216,"anchor":[6,14,14,16],"kind":"item","id":"protein","name":"Protein","floor":"Exterior","originalName":"Protein","source":"https://pokemmo.shoutwiki.com/wiki/Cold_Storage","originalItemSource":"https://theroutepedia.com/pokemon-white/cold-storage","evidence":"PokeMMO wiki explicitly lists northeast dark grass. Original source coordinate matches offset. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed."},{"area":"Route 10","key":"355:actor:10","type":"actor","script":7302,"sprite":216,"anchor":[14,3,6,3],"kind":"item","id":"dawn-stone","name":"Dawn Stone","originalName":"Dawn Stone","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_10","originalItemSource":"https://theroutepedia.com/pokemon-white/route-10","evidence":"Canonical source user PDF; original coordinate identifies correct one of northern pair. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed."},{"area":"Route 10","key":"355:actor:16","type":"actor","script":7305,"sprite":216,"anchor":[14,3,9,4],"kind":"item","id":"super-potion-north","name":"Super Potion","originalName":"Hyper Potion","source":"https://pokemmo.shoutwiki.com/wiki/Unova_Route_10","originalItemSource":"https://theroutepedia.com/pokemon-white/route-10","evidence":"Canonical owner PDF confirms Super Potion beside Dawn Stone on northern step; original item is Hyper Potion. Mark source-based, not verified. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed."},{"area":"Icirrus City","key":"113:interactable:7","type":"interactable","script":8078,"anchor":[5,5,13,30],"kind":"hidden","id":"max","name":"Max Potion","originalName":"Max Potion","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Icirrus_City&oldid=65860","originalItemSource":"https://theroutepedia.com/pokemon-white/icirrus-city","evidence":"Canonical note is Winter source listing; must preserve uncertainty and no blanket year-round claim. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed.","referenceMapOnly":true,"guideItemExcluded":true},{"area":"Pinwheel Forest","key":"154:actor:7","type":"actor","script":7039,"sprite":110,"anchor":[18,18,27,22],"kind":"item","id":"ball","name":"Great Ball","floor":"Outer","originalName":"Great Ball","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Pinwheel_Forest&oldid=65863","originalItemSource":"https://theroutepedia.com/pokemon-white/pinwheel-forest","evidence":"Original source confirms unique Great Ball; PokeMMO canonical broken railway location; exact native anchor on outer map. Original source coordinate checked against native metadata; current PokeMMO tile and availability are not confirmed."}];
 const chamber=ref('Guidance Chamber'),cave=ref('Mistralton Cave');
 assert.equal(chamber.area,'Mistralton Cave');assert.equal(chamber.routeId,cave.routeId);
 assert.deepEqual(chamber.scriptLinks,{});assert.equal(ref('Guidance Chamber','Kanto'),null);assert.equal(ref('Guidance Chambers'),null);
 for(const row of expected){
  const marker={key:row.key,type:row.type,kind:row.type,script:row.script,sprite:row.sprite,anchor:row.anchor};
  const ann=R.markerAnnotation(row.area,row.key,row.type,marker),r=ref(row.area);
  assert.equal(Q.regionalItemCandidate({...marker,...ann},r)?.id,row.id,row.key);
  assert.equal(Q.regionalItemCandidate({...marker,...ann},ref('Route 1')),null);
  assert.equal(ann.referenceMapOnly,row.referenceMapOnly);
  assert.deepEqual(R.markerAnnotation(row.area,row.key,row.type,{...marker,script:row.script+1}),{});
  const goal=JSON.stringify([r.routeId,'items',row.id]);
  if(row.area==='Guidance Chamber'){
   const d=Q.guideObjectiveDescriptor(r,goal);assert.equal(d?.key,row.key);assert.equal(d.section,'335');assert.equal(Q.guideObjectiveDescriptor(cave,goal),null);
  }else if(row.guideItemExcluded)assert.equal(Q.guideObjectiveDescriptor(r,goal),null);
  else assert.equal(Q.guideObjectiveDescriptor(r,goal)?.key,row.key);
  if(row.refArea)assert.equal(Q.regionalItemCandidate({...marker,...ann,referenceArea:row.area},r),null);
 }
 assert.match(ref('Icirrus City').collectibles.find(i=>i.id==='max').note,/Winter/);
 for(const key of ['255:actor:10','255:actor:11','255:interactable:3','255:interactable:4','239:actor:1','196:actor:2','199:actor:6','199:actor:2'])assert(!R.records.some(r=>r.key===key));
 const lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')),forest=lookup('Viridian Forest','Kanto');
 for(const [key,id,name] of [['object7','moss-potion','Potion'],['object10','se-super','Super Potion']]){
  const r=R.regionalRecords.find(r=>r.code==='BPRE'&&r.section==='1_0'&&r.key===key);
  const m={...r,nativeItemName:'Potion'},anno=R.regionalMarkerAnnotation('BPRE','1_0',m);
  assert.equal(anno.nativeItemName,name);assert.equal(Q.regionalItemCandidate(anno,forest)?.id,id);
  const bad={...m,nativeItemName:'Super Potion'};assert.equal(R.regionalMarkerAnnotation('BPRE','1_0',bad),bad);
 }
});


test('Sinnoh original-event review corrects two earlier provisional marker swaps and links nine previously unmapped items',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const expected=[{"code":"CPUE","section":"345","area":"Route 204","key":"o7","type":"object","script":7009,"x":162,"z":732,"role":"Visible item interaction","graphics":87,"id":"sea-incense","name":"Sea Incense","kind":"item","source":"https://pokemmo.shoutwiki.com/w/index.php?oldid=64044&title=Sinnoh_Route_204","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/route_204_south/events.json","originalEvent":"LOCALID_ITEM_SEA_INCENSE","originalEventBlob":"e03a01b54e2b183edabaaeb99d364ec982254eb7","evidence":"Correct original item identity for prior provisional Parlyz Heal misassignment; PokeMMO reference lists southwest Surf pickup. Original marker association only; current PokeMMO location and access are not independently verified."},{"code":"CPUE","section":"345","area":"Route 204","key":"o9","type":"object","script":7082,"x":177,"z":722,"role":"Visible item interaction","graphics":87,"id":"parlyz","name":"Parlyz Heal","kind":"item","source":"https://pokemmo.shoutwiki.com/w/index.php?oldid=64044&title=Sinnoh_Route_204","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/route_204_south/events.json","originalEvent":"LOCALID_ITEM_PARLYZ_HEAL","originalEventBlob":"e03a01b54e2b183edabaaeb99d364ec982254eb7","evidence":"Original Parlyz Heal event, distinct from Surf item; source lists fence pickup north of Jubilife. Original marker association only; current PokeMMO location and access are not independently verified."},{"code":"CPUE","section":"353","area":"Route 207","key":"b0","type":"background","script":8012,"x":313,"z":719,"role":"Hidden item interaction","id":"candy","name":"Rare Candy","kind":"hidden","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/route_207/events.json","originalEvent":"FLAG_OBTAINED_HIDDEN_ROUTE_207_RARE_CANDY","originalEventBlob":"50f7b5464d0997bd8691174305a6315e2dd91932","evidence":"Original Rare Candy immediately west of Hiker Kevin; PokeMMO walkthrough confirms candy near first hiker. Original marker association only; current PokeMMO location and access are not independently verified."},{"code":"CPUE","section":"353","area":"Route 207","key":"b2","type":"background","script":8091,"x":299,"z":711,"role":"Hidden item interaction","id":"ne-ball","name":"Poké Ball","kind":"hidden","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/route_207/events.json","originalEvent":"FLAG_OBTAINED_HIDDEN_ROUTE_207_POKE_BALL","originalEventBlob":"50f7b5464d0997bd8691174305a6315e2dd91932","evidence":"Original hidden Poké Ball adjacent northwest visible ball; current PokeMMO walkthrough describes both together; canonical northeast grass refers to local grass corner, not an absolute route coordinate. Original marker association only; current PokeMMO location and access are not independently verified."},{"code":"CPUE","section":"367","area":"Route 212","key":"o12","type":"object","script":7055,"x":456,"z":791,"role":"Visible item interaction","graphics":87,"id":"rose-incense","name":"Rose Incense","kind":"item","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Sinnoh_Route_212&oldid=67482","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/route_212_north/events.json","originalEvent":"LOCALID_ITEM_ROSE_INCENSE","originalEventBlob":"3ec159c337e16b007748fd71ae4c981cf9e587c5","evidence":"Original Rose Incense source and PokeMMO table both identify west of mansion, Surf return. Original marker association only; current PokeMMO location and access are not independently verified."},{"code":"CPUE","section":"253","area":"Amity Square","key":"o2","type":"object","script":7051,"x":37,"z":20,"role":"Visible item interaction","graphics":87,"id":"tm-round","name":"TM - Round","kind":"item","source":"https://forums.pokemmo.com/index.php?/topic/56005-updated-all-tm-and-hm-locations-for-all-regions/","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/amity_square/events.json","originalEvent":"LOCALID_ITEM_TM45","originalEventBlob":"4a3df824262d041023ac7c4baaa0cc22437fadad","evidence":"Original northeastern TM45 spot; PokeMMO user reference and TM guide list Round on northeast step. Original marker association only; current PokeMMO location and access are not independently verified."},{"code":"CPUE","section":"253","area":"Amity Square","key":"o3","type":"object","script":7052,"x":27,"z":36,"role":"Visible item interaction","graphics":87,"id":"tm-tail-slap","name":"TM - Tail Slap","kind":"item","source":"https://forums.pokemmo.com/index.php?/topic/56005-updated-all-tm-and-hm-locations-for-all-regions/","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/amity_square/events.json","originalEvent":"LOCALID_ITEM_TM43","originalEventBlob":"4a3df824262d041023ac7c4baaa0cc22437fadad","evidence":"Original TM43 on central island near bridge; PokeMMO user reference and TM guide list Tail Slap at bridge. Original marker association only; current PokeMMO location and access are not independently verified."},{"code":"CPUE","section":"373","area":"Route 213","key":"b4","type":"background","script":8164,"x":678,"z":834,"role":"Hidden item interaction","id":"pearl-south","name":"Pearl","kind":"hidden","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Sinnoh_Route_213&oldid=60874","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/route_213/events.json","originalEvent":"FLAG_OBTAINED_HIDDEN_ROUTE_213_PEARL_2","originalEventBlob":"b3bcb37dc2a69c7b5d8030e59a91c76abf6cccc8","evidence":"Original Pearl at x678 z834, south of original Aerial Ace (PokeMMO Skull Bash) anchor; canonical source confirms this relative location. Original marker association only; current PokeMMO location and access are not independently verified."},{"code":"CPUE","section":"373","area":"Route 213","key":"o26","type":"object","script":7075,"x":689,"z":826,"role":"Visible item interaction","graphics":87,"id":"roar","name":"TM - Roar","kind":"item","source":"https://pokemmo.shoutwiki.com/w/index.php?title=Sinnoh_Route_213&oldid=60874","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/route_213/events.json","originalEvent":"LOCALID_ITEM_TM05","originalEventBlob":"b3bcb37dc2a69c7b5d8030e59a91c76abf6cccc8","evidence":"Original Roar event on high seaside cliff; PokeMMO canonical Rock Climb item. Original marker association only; current PokeMMO location and access are not independently verified."},{"code":"CPUE","section":"336","area":"Valor Lakefront","key":"o3","type":"object","script":7083,"x":712,"z":783,"role":"Visible item interaction","graphics":87,"id":"dream-eater","name":"TM - Dream Eater","kind":"item","source":"https://pokemmo.shoutwiki.com/wiki/Valor_Lakefront","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/valor_lakefront/events.json","originalEvent":"LOCALID_ITEM_TM85","originalEventBlob":"74bd94c9e74359139b0918be626e03d0f54665d5","evidence":"Original Dream Eater immediately south of Iron; PokeMMO supplied source lists same area and Rock Climb requirement. Original marker association only; current PokeMMO location and access are not independently verified."},{"code":"CPUE","section":"284","area":"Wayward Cave","key":"o0","type":"object","script":7038,"x":56,"z":55,"role":"Visible item interaction","graphics":87,"id":"tm-dragonbreath","name":"TM - DragonBreath","kind":"item","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/wayward_cave_1f/events.json","originalEvent":"LOCALID_ITEM_TM26","originalEventBlob":"6803517727c0502660dad2baaf1d86d438fe135a","evidence":"Original Earthquake pickup next to upper return stair w3 (55,54); PokeMMO walkthrough explicitly lists DragonBreath after ascending stairs. Original marker association only; current PokeMMO location and access are not independently verified."}];
 assert.equal(expected.length,11);
 for(const r of expected){
  const row=R.regionalRecords.filter(q=>q.code===r.code&&q.section===r.section&&q.key===r.key);assert.deepEqual(row,[r]);
  const marker={key:r.key,type:r.type,script:r.script,role:r.role,x:r.x,z:r.z,graphics:r.graphics};
  const anno=R.regionalMarkerAnnotation(r.code,r.section,marker),ref=lookup(r.area,'Sinnoh'),desc=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',r.id]));
  assert.equal(Q.regionalItemCandidate(anno,ref)?.id,r.id);
  assert.equal(desc?.key,r.key);assert.equal(desc?.section,r.section);
  assert.equal(Q.guideObjectiveMarker(desc,r.section,[anno])?.key,r.key);
  assert.equal(ref.mapObjectiveItemLinks.filter(q=>q.id===r.id).length,1);
  assert.equal(R.regionalMarkerAnnotation(r.code,r.section,{...marker,x:r.x+1}).referenceCandidate,undefined);
  assert.equal(R.regionalMarkerAnnotation(r.code,r.section,{...marker,script:r.script+1}).referenceCandidate,undefined);
 }
 const r204=lookup('Route 204','Sinnoh'),r207=lookup('Route 207','Sinnoh');
 assert.deepEqual(r204.collectibles.find(i=>i.id==='sea-incense').requires,['Surf']);
 assert.equal(r207.collectibles.find(i=>i.id==='ne-ball').kind,'hidden');
 assert.equal(R.regionalRecords.find(r=>r.code==='CPUE'&&r.section==='345'&&r.key==='o7').id,'sea-incense');
 assert.equal(R.regionalRecords.find(r=>r.code==='CPUE'&&r.section==='353'&&r.key==='b2').id,'ne-ball');
});


test('original Sinnoh HQ and Coronet events restore seven exact floor references including two corrected associations',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const expected=[{"code":"CPUE","section":"212","area":"Mt. Coronet","key":"b2","type":"background","script":8095,"x":29,"z":12,"role":"Hidden item interaction","id":"4f-1-max-revive-7","name":"Max Revive","kind":"hidden","floor":"4F","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Coronet","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/mt_coronet_4f_rooms_1_and_2/events.json","originalEvent":"FLAG_OBTAINED_HIDDEN_MT_CORONET_4F_ROOMS_1_AND_2_MAX_REVIVE","originalEventBlob":"e7e81b9677f9d333e97ebfa8975eec32c3746504","evidence":"Explicit original Max Revive event matches the source-reviewed ledge above the waterfall; supersedes the earlier Stardust association. Original marker association only; current PokeMMO placement and access unverified."},{"code":"CPUE","section":"212","area":"Mt. Coronet","key":"b5","type":"background","script":8096,"x":38,"z":14,"role":"Hidden item interaction","id":"4f-1-stardust-3","name":"Stardust","kind":"hidden","floor":"4F","source":"https://pokemmo.shoutwiki.com/wiki/Mt._Coronet","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/mt_coronet_4f_rooms_1_and_2/events.json","originalEvent":"FLAG_OBTAINED_HIDDEN_MT_CORONET_4F_ROOMS_1_AND_2_STARDUST","originalEventBlob":"e7e81b9677f9d333e97ebfa8975eec32c3746504","evidence":"Explicit original Stardust event matches the source-reviewed north-of-eastern-entrance ledge. Original marker association only; current PokeMMO placement and access unverified."},{"code":"CPUE","section":"307","area":"Team Galactic HQ","key":"o9","type":"object","script":7295,"x":38,"z":20,"role":"Visible item interaction","graphics":87,"id":"protein","name":"Protein","kind":"item","floor":"3F","source":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-sinnoh.html","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/galactic_hq_3f/events.json","originalEvent":"LOCALID_ITEM_PROTEIN","originalEventBlob":"52592f25ff1f27cbc1915206d96a3c35c6a2b359","evidence":"Original Protein event and player walkthrough identify the separate side room off the three-pad corridor; corrects earlier Max Elixir association. Original marker association only; current PokeMMO placement and access unverified."},{"code":"CPUE","section":"307","area":"Team Galactic HQ","key":"o8","type":"object","script":7168,"x":50,"z":21,"role":"Visible item interaction","graphics":87,"id":"max-elixir","name":"Max Elixir","kind":"item","floor":"3F","source":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-sinnoh.html","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/galactic_hq_3f/events.json","originalEvent":"LOCALID_ITEM_MAX_ELIXIR","originalEventBlob":"52592f25ff1f27cbc1915206d96a3c35c6a2b359","evidence":"Original Max Elixir event and player walkthrough distinguish the room via the middle teleport pad. Original marker association only; current PokeMMO placement and access unverified."},{"code":"CPUE","section":"307","area":"Team Galactic HQ","key":"o1","type":"object","script":7166,"x":36,"z":12,"role":"Visible item interaction","graphics":87,"id":"tm-quash","name":"TM - Quash","kind":"item","floor":"3F","source":"https://forums.pokemmo.com/index.php?/topic/56005-updated-all-tm-and-hm-locations-for-all-regions/","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/galactic_hq_3f/events.json","originalEvent":"LOCALID_ITEM_TM21","originalEventBlob":"52592f25ff1f27cbc1915206d96a3c35c6a2b359","evidence":"Original TM21 marker on warehouse-side branch; canonical PokeMMO Quash reference and published TM guide agree on HQ location. Original marker association only; current PokeMMO placement and access unverified."},{"code":"CPUE","section":"310","area":"Galactic Warehouse","key":"o2","type":"object","script":7164,"x":29,"z":11,"role":"Visible item interaction","graphics":87,"id":"tm-muddy-water","name":"TM - Muddy Water","kind":"item","floor":"B2F","source":"https://forums.pokemmo.com/index.php?/topic/56005-updated-all-tm-and-hm-locations-for-all-regions/","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/galactic_hq_b2f/events.json","originalEvent":"LOCALID_ITEM_TM36","originalEventBlob":"3fdef023179f9f022a098bf67c06e24434a19740","evidence":"Original TM36 marker and PokeMMO TM replacement guide identify the warehouse basement pickup; walkthrough places it on the west branch. Original marker association only; current PokeMMO placement and access unverified."},{"code":"CPUE","section":"310","area":"Galactic Warehouse","key":"o5","type":"object","script":7237,"x":20,"z":5,"role":"Visible item interaction","graphics":87,"id":"galactic-key","name":"Galactic Key","kind":"item","floor":"B2F","source":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-sinnoh.html","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/galactic_hq_b2f/events.json","originalEvent":"LOCALID_ITEM_GALACTIC_KEY","originalEventBlob":"3fdef023179f9f022a098bf67c06e24434a19740","evidence":"Original Galactic Key event matches the warehouse basement branch after the scientist; PokeMMO walkthrough confirms pickup after Muddy Water. Original marker association only; current PokeMMO placement and access unverified."}];
 assert.equal(expected.length,7);
 for(const r of expected){
  assert.deepEqual(R.regionalRecords.filter(q=>q.code===r.code&&q.section===r.section&&q.key===r.key),[r]);
  const marker={key:r.key,type:r.type,script:r.script,role:r.role,x:r.x,z:r.z,graphics:r.graphics};
  const anno=R.regionalMarkerAnnotation(r.code,r.section,marker),ref=lookup(r.area,'Sinnoh');
  assert.equal(Q.regionalItemCandidate(anno,ref)?.id,r.id);
  assert.equal(ref.mapObjectiveItemLinks.filter(q=>q.id===r.id).length,1);
  const desc=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',r.id]));
  assert.equal(desc?.key,r.key);assert.equal(desc?.section,r.section);
  assert.equal(Q.guideObjectiveMarker(desc,r.section,[anno])?.key,r.key);
  for(const bad of [{...marker,x:r.x+1},{...marker,script:r.script+1}])assert.equal(R.regionalMarkerAnnotation(r.code,r.section,bad).referenceCandidate,undefined);
 }
 const w=lookup('Galactic Warehouse','Sinnoh');const h=lookup('Team Galactic HQ','Sinnoh');
 assert.deepEqual(w.collectibles.find(i=>i.id==='galactic-key').requires,['Storage Key']);
 assert.equal(h.collectibles.some(i=>i.id==='galactic-key'),false);
 assert.equal(R.regionalRecords.find(r=>r.code==='CPUE'&&r.section==='212'&&r.key==='b2').id,'4f-1-max-revive-7');
 assert.equal(R.regionalRecords.find(r=>r.code==='CPUE'&&r.section==='307'&&r.key==='o9').id,'protein');
});


test('five reviewed GBA pickups preserve special-object identity, choice exclusivity and actual reward reference',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const expected=[{"code":"BPRE","section":"1_66","area":"Safari Zone","key":"object2","type":"object","script":"unresolved","x":16,"z":27,"role":"Item ball appearance","graphics":92,"originalName":"Max Potion","id":"super-potion-9","name":"Super Potion","kind":"item","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","originalItemSource":"https://github.com/pret/pokefirered/blob/master/data/maps/SafariZone_West/map.json","originalEvent":"SafariZone_West_EventScript_ItemMaxPotion","originalEventBlob":"0933c13fb1a42e21a7d5cfb5c8dadf9e744be99d","evidence":"West-sector grass south of the pond, next to the Max Revive. The PokeMMO walkthrough identifies a Super Potion at the corresponding original Max Potion pickup. Original marker association only; current PokeMMO placement, access and choice state remain unverified."},{"code":"BPRE","section":"1_102","area":"Mt. Ember","key":"object0","type":"object","script":"unresolved","x":7,"z":7,"role":"Native object — role unverified","graphics":99,"id":"ruby-6","name":"Ruby","kind":"item","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","originalItemSource":"https://github.com/pret/pokefirered/blob/master/data/maps/MtEmber_RubyPath_B5F/map.json","originalEvent":"MtEmber_RubyPath_B5F_EventScript_Ruby","originalEventBlob":"c8878d71b6bf756d0ae862d4146ea3dec6c5c0b4","evidence":"Exact named original Ruby object and the PokeMMO quest walkthrough identify the red stone in the bottom room after Strength puzzles. Not a generic item ball. Original marker association only; current PokeMMO placement, access and choice state remain unverified."},{"code":"BPEE","section":"24_97","area":"Mirage Tower","key":"object0","type":"object","script":"unresolved","x":5,"z":4,"role":"Native object — role unverified","graphics":199,"floor":"4F","id":"4f-root-fossil","name":"Root Fossil","kind":"item","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","originalItemSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/MirageTower_4F/map.json","originalEvent":"MirageTower_4F_EventScript_RootFossil","originalEventBlob":"a1873a9c5477126a4c81ce406f2010a9d2599932","evidence":"Exact original left-hand Root Fossil object. Choose only one fossil at the summit; the unchosen fossil is a separate later Desert Underpass acquisition. Original marker association only; current PokeMMO placement, access and choice state remain unverified."},{"code":"BPEE","section":"24_97","area":"Mirage Tower","key":"object1","type":"object","script":"unresolved","x":7,"z":4,"role":"Native object — role unverified","graphics":199,"floor":"4F","id":"4f-claw-fossil","name":"Claw Fossil","kind":"item","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","originalItemSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/MirageTower_4F/map.json","originalEvent":"MirageTower_4F_EventScript_ClawFossil","originalEventBlob":"a1873a9c5477126a4c81ce406f2010a9d2599932","evidence":"Exact original right-hand Claw Fossil object. Choose only one fossil at the summit; the unchosen fossil is a separate later Desert Underpass acquisition. Original marker association only; current PokeMMO placement, access and choice state remain unverified."},{"code":"BPEE","section":"24_53","area":"New Mauville","key":"object0","type":"object","script":"unresolved","x":32,"z":25,"role":"Item ball appearance","graphics":59,"originalName":"Ultra Ball","id":"repel-switch-puzzle-room-north-of-entrance","name":"Repel","kind":"item","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","originalItemSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/NewMauville_Inside/map.json","originalEvent":"NewMauville_Inside_EventScript_ItemUltraBall","originalEventBlob":"8524c25ec093bd7c419ab332c57d22797fc866a6","evidence":"PokeMMO walkthrough identifies Repel beyond the entry switch puzzle, at the original Ultra Ball in the north-of-entrance room; other three item-ball appearances are Voltorb encounters, not pickups. Original marker association only; current PokeMMO placement, access and choice state remain unverified."}];
 for(const r of expected){
  assert.deepEqual(R.regionalRecords.filter(q=>q.code===r.code&&q.section===r.section&&q.key===r.key),[r]);
  const anno=R.regionalMarkerAnnotation(r.code,r.section,{...r,nativeItemName:r.originalName}),ref=lookup(r.area,r.code==='BPRE'?'Kanto':'Hoenn');
  assert.equal(Q.regionalItemCandidate(anno,ref)?.id,r.id);
  const desc=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',r.id]));
  assert.equal(desc?.key,r.key);assert.equal(desc?.section,r.section);assert.equal(Q.guideObjectiveMarker(desc,r.section,[anno])?.key,r.key);
  assert.equal(R.regionalMarkerAnnotation(r.code,r.section,{...r,nativeItemName:r.originalName,x:r.x+1}).referenceCandidate,undefined);
 }
 const mirage=lookup('Mirage Tower','Hoenn'),fossils=mirage.collectibles.filter(i=>i.choiceGroup==='summit-fossil');
 assert.deepEqual(fossils.map(i=>i.name).sort(),['Claw Fossil','Root Fossil']);
 assert.ok(fossils.every(i=>i.location.includes('select one')));
 const w=lookup('Mt. Ember','Kanto');assert.deepEqual(w.collectibles.find(i=>i.id==='ruby-6').requires,['Strength']);
 const r=R.regionalActorRecords.find(r=>r.trainerId==='npc:kanto:cerulean-city:team-rocket-grunt'),ref=lookup('Cerulean City','Kanto');
 const m=R.regionalMarkerAnnotation(r.code,r.section,r);
 const card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:r.section},ref);
 assert.match(card.evidence,/TM - Dig as the post-battle reward/);assert.ok(card.trainer);assert.deepEqual(card.gifts.map(g=>g.id),['dig']);
 assert.equal(R.regionalRecords.some(r=>r.area==='Cerulean City'&&r.id==='dig'),false);
 assert.ok(!R.regionalRecords.some(r=>r.area==='New Mauville'&&['object5','object6','object7'].includes(r.key)));
});

test('Trainers School links the exact loose X Attack and separately named school battles, without double-counting a reward',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const ref=lookup('Trainers’ School','Sinnoh');
 assert.equal(ref.area,'Jubilife City');
 for(const [key,id,name] of [['o8','school-x-attack','X Attack'],['o6','npc:sinnoh:jubilife:harrison','School Kid Harrison'],['o7','npc:sinnoh:jubilife:christine','School Kid Christine']]){
  const r=[...R.regionalRecords,...R.regionalActorRecords].find(x=>x.code==='CPUE'&&x.section==='29'&&x.key===key);
  assert.equal(r.name,name);
  const m=R.regionalMarkerAnnotation('CPUE','29',r);
  assert.equal(m.referenceCandidate,true);
  const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,key==='o8'?'items':'trainers',id]));
  assert.equal(goal?.key,key);assert.equal(goal?.section,'29');
  assert.equal(Q.guideObjectiveMarker(goal,'29',[m])?.key,key);
  if(key==='o8')assert.equal(Q.regionalItemCandidate(m,ref)?.id,id);
  else {const card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'29'},ref);assert.equal(card.trainer.id,id);assert.deepEqual(card.gifts,[]);if(key==='o6')assert.match(card.evidence,/Potion reward after both/);}
  assert.equal(R.regionalMarkerAnnotation('CPUE','29',{...r,x:r.x+1}).referenceCandidate,undefined);
 }
 assert.equal(R.regionalRecords.filter(x=>x.section==='29'&&x.code==='CPUE').length,1);
});

test('28 original faction markers expose only individual roster-free battle roles, not invented PokeMMO identities',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')),regions={IPKE:'Johto',BPEE:'Hoenn',BPRE:'Kanto'};
 const expected=[["IPKE","177","o1","Slowpoke Well","Team Rocket Grunt (original battle reference)","map-battle-role:ipke:177:o1"],["IPKE","177","o2","Slowpoke Well","Team Rocket Grunt (original battle reference)","map-battle-role:ipke:177:o2"],["IPKE","177","o3","Slowpoke Well","Team Rocket Grunt (original battle reference)","map-battle-role:ipke:177:o3"],["BPEE","24_28","object3","Seafloor Cavern","Team Aqua Grunt (original battle reference)","map-battle-role:bpee:24_28:object3"],["BPEE","24_28","object4","Seafloor Cavern","Team Aqua Grunt (original battle reference)","map-battle-role:bpee:24_28:object4"],["BPEE","24_30","object8","Seafloor Cavern","Team Aqua Grunt (original battle reference)","map-battle-role:bpee:24_30:object8"],["BPEE","24_31","object0","Seafloor Cavern","Team Aqua Grunt (original battle reference)","map-battle-role:bpee:24_31:object0"],["BPEE","24_31","object1","Seafloor Cavern","Team Aqua Grunt (original battle reference)","map-battle-role:bpee:24_31:object1"],["BPEE","24_87","object0","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_87:object0"],["BPEE","24_87","object1","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_87:object1"],["BPEE","24_87","object2","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_87:object2"],["BPEE","24_87","object3","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_87:object3"],["BPEE","24_88","object0","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_88:object0"],["BPEE","24_88","object1","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_88:object1"],["BPEE","24_88","object3","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_88:object3"],["BPEE","24_88","object4","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_88:object4"],["BPEE","24_89","object0","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_89:object0"],["BPEE","24_89","object1","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_89:object1"],["BPEE","24_90","object0","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_90:object0"],["BPEE","24_91","object1","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_91:object1"],["BPEE","24_91","object2","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_91:object2"],["BPEE","24_91","object3","Magma Hideout","Team Magma Grunt (original battle reference)","map-battle-role:bpee:24_91:object3"],["BPEE","24_23","object2","Aqua Hideout","Team Aqua Grunt (original battle reference)","map-battle-role:bpee:24_23:object2"],["BPEE","24_25","object1","Aqua Hideout","Team Aqua Grunt (original battle reference)","map-battle-role:bpee:24_25:object1"],["BPEE","24_25","object4","Aqua Hideout","Team Aqua Grunt (original battle reference)","map-battle-role:bpee:24_25:object4"],["BPEE","24_25","object5","Aqua Hideout","Team Aqua Grunt (original battle reference)","map-battle-role:bpee:24_25:object5"],["BPRE","1_114","object2","Rocket Warehouse","Team Rocket Admin (original battle reference)","map-battle-role:bpre:1_114:object2"],["BPRE","1_114","object3","Rocket Warehouse","Team Rocket Admin (original battle reference)","map-battle-role:bpre:1_114:object3"]];
 assert.equal(expected.length,28);
 for(const [code,section,key,area,name,id] of expected){
  const r=R.regionalActorRecords.find(q=>q.code===code&&q.section===section&&q.key===key);
  const native={...r,...(r.originalTrainerId!==undefined?{trainerId:r.originalTrainerId}:{})},m=R.regionalMarkerAnnotation(code,section,native),ref=lookup(area,regions[code]),card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},ref);
  assert.equal(m.referenceMapOnly,true);assert.equal(card.name,name);assert.equal(card.npc.id,id);assert.equal(card.npc.kind,'Battle reference');assert.match(card.npc.role,/individual PokeMMO trainer card, roster and exact current location have not been matched/);assert.equal(card.trainer,undefined);assert.deepEqual(card.gifts,[]);assert.deepEqual(card.npc.itemIds,[]);
  assert.equal(r.trainerId,undefined);
  assert.equal(R.regionalMarkerAnnotation(code,section,{...native,nativeTrainerClass:'Wrong'}).referenceCandidate,undefined);
  assert.equal(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'wrong'},ref),null);
 }
});

test('restored screenshot candidates preserve separate winter picks and uncertain lake duplicate',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const expected=[{"area":"Route 13","key":"370:interactable:5","script":8105,"anchor":[23,8,1,9],"type":"interactable","kind":"hidden","id":"stardust","name":"Stardust","source":"https://gyazo.com/4d339236834dd28be70e16ea6b5c4172","evidence":"Paired PokeMMO gameplay images show Stardust by the large rock on the upper shore and Pearl at the bend west of Benjamin. Compared with the existing Pearl anchor at (741,263), the photographed player positions differ by about six tiles west and two rows south; facing directions support the western original hidden marker at (737,265), not the nearer southeastern marker. Source-backed provisional association, not verified current placement or recurrence.","referenceMapOnly":true},{"area":"Icirrus City","key":"113:interactable:4","script":8124,"anchor":[6,6,2,31],"type":"interactable","kind":"hidden","id":"tiny","name":"TinyMushroom","source":"https://gyazo.com/bc4320c8003175bb63a6574f4583303f","evidence":"The restored winter gameplay image shows a TinyMushroom just east of the windmill cliff along the southern tree line. The paired second screenshot shows the other TinyMushroom about three tile columns farther east. Of the three original tree-line interactions, the western two match that spacing. Original coordinate and current seasonal pickup evidence are provisional; do not infer the third item or year-round access.","referenceMapOnly":true,"guideItemExcluded":true},{"area":"Icirrus City","key":"113:interactable:5","script":8125,"anchor":[6,6,5,31],"type":"interactable","kind":"hidden","id":"tiny-east","name":"TinyMushroom","source":"https://gyazo.com/38c0859ee1895b01ec92517903dd6f10","evidence":"Separate winter gameplay screenshot shows the second TinyMushroom along the same southern tree line, about three tile columns east of the first. Original event spacing matches the western two interactions. No year-round access, third item or exact current interaction claim.","referenceMapOnly":true,"guideItemExcluded":true}];
 for(const r of expected){
  const a=R.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,anchor:r.anchor}),ref=lookup(r.area,'Unova');
  assert.equal(a.itemRefId,r.id);assert.equal(a.referenceMapOnly,true);assert.equal(a.nativeItemName,r.name);
  assert.equal(ref.collectibles.filter(x=>x.id===r.id).length,1);
  const desc=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',r.id]));
  if(r.guideItemExcluded)assert.equal(desc,null);else assert.equal(desc?.key,r.key);
  assert.deepEqual(R.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,anchor:[...r.anchor.slice(0,3),r.anchor[3]+1]}),{});
 }
 const ice=lookup('Icirrus City','Unova');assert.deepEqual(ice.collectibles.filter(x=>x.name==='TinyMushroom').map(x=>x.id),['tiny','tiny-east']);assert.ok(ice.collectibles.filter(x=>x.name==='TinyMushroom').every(x=>x.requirementsUnknown===true&&/winter/i.test(x.note)));
 const lake=lookup('Lake Verity','Sinnoh'),front=lookup('Verity Lakefront','Sinnoh');
 assert.equal(lake.collectibles.find(x=>x.id==='tinymushroom-area')?.identityUnknown,true);
 assert.equal(Q.guideObjectiveDescriptor(lake,JSON.stringify([lake.routeId,'items','tinymushroom-area'])),null);
 assert.equal(Q.guideObjectiveDescriptor(front,JSON.stringify([front.routeId,'items','tinymushroom-1']))?.key,'b0');
 const tools=require('../v5-route-tools.js'),lakeRoute=require('../routes/sinnoh-lake-verity.json'),frontRoute=require('../routes/sinnoh-verity-lakefront.json'),key=JSON.stringify([lakeRoute.id,'items','tinymushroom-area']);
 assert.deepEqual(tools.acquisition([lakeRoute,frontRoute],'TinyMushroom').map(x=>x.route.id),[frontRoute.id]);
 assert.equal(tools.completion(lakeRoute,'items',lakeRoute.items.find(x=>x.id==='tinymushroom-area'),{[key]:true}).done,true);

 assert.equal(R.records.some(r=>r.key==='113:interactable:6'||r.key==='370:interactable:4'),false);
});

test('three scoped pickup references preserve separate map rooms and canonical item identities',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const expected=[{"code":"CPUE","section":"379","area":"Route 213","key":"b0","type":"background","script":8174,"x":9,"z":6,"role":"Hidden item interaction","floor":"Hotel Grand Lake","id":"max-revive-bin","name":"Max Revive","kind":"hidden","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/grand_lake_route_213_northeast_house/events.json","originalEvent":"FLAG_OBTAINED_HIDDEN_GRAND_LAKE_ROUTE_213_NORTHEAST_HOUSE_MAX_REVIVE","originalEventBlob":"1957e14d1a09ad170270be1c3d04849ecb5fa0e6","evidence":"Exact original bungalow bin hidden item (9,6), with reciprocal door to Route 213. PokeMMO walkthrough explicitly describes this trash-can pickup; distinct from pool umbrella and offshore Max Revive. Rock Climb requirement preserved. Original-map reference only; current placement and access are not independently verified."},{"code":"CPUE","section":"240","area":"Solaceon Ruins","key":"o1","type":"object","script":7096,"x":6,"z":9,"role":"Visible item interaction","graphics":87,"floor":"Deep Room","id":"potion","name":"Potion","kind":"item","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/solaceon_ruins_room_7/events.json","originalEvent":"LOCALID_ITEM_ODD_INCENSE","originalEventBlob":"f9bfeb25564e6542ce03e4e9f8d71d94e9d229cd","evidence":"The restored PokeMMO walkthrough explicitly enumerates all four final-room pickups: Defog, Nugget, Potion and Mind Plate. Original exact events match the three other already-linked markers; the remaining southeast original Odd Incense object is the provisional replacement Potion. Original-map reference only; current placement and access are not independently verified."},{"code":"CPUE","section":"433","area":"Solaceon Ruins","key":"o20","type":"object","script":7276,"x":594,"z":653,"role":"Visible item interaction","graphics":87,"id":"rare-candy","name":"Rare Candy","kind":"item","source":"https://pokemmo.shoutwiki.com/wiki/Solaceon_Ruins","originalItemSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/solaceon_town/events.json","originalEvent":"LOCALID_ITEM_RARE_CANDY","originalEventBlob":"b3175e4776ccdd5334e17b994687b8b7e4a0a271","evidence":"The canonical PokeMMO reference lists a Rare Candy accessed through Maniac Tunnel. Exact original exterior Rare Candy is three tiles west of the separate tunnel-room exit at (597,652). Current gate requirements are unknown; no direct stair shortcut or access promise. Original-map reference only; current placement and access are not independently verified."}];
 for(const r of expected){
  const m=R.regionalMarkerAnnotation('CPUE',r.section,r),ref=lookup(r.area,'Sinnoh'),desc=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',r.id]));
  assert.equal(m.referenceCandidate,true);assert.equal(Q.regionalItemCandidate(m,ref)?.id,r.id);
  assert.equal(desc?.key,r.key);assert.equal(desc?.section,r.section);
  assert.equal(R.regionalMarkerAnnotation('CPUE',r.section,{...r,x:r.x+1}).referenceCandidate,undefined);
 }
 const bin=R.regionalRecords.find(r=>r.code==='CPUE'&&r.section==='379'&&r.key==='b0'),candy=R.regionalRecords.find(r=>r.code==='CPUE'&&r.section==='433'&&r.key==='o20');
 for(const [r,group,label] of [[bin,'Grand Lake','Grand Lake · section 379'],[candy,'Solaceon Town','Solaceon Town']]){
  const m=R.regionalMarkerAnnotation('CPUE',r.section,r),g={name:group,ids:[r.section]};
  assert.equal(V.markerReferenceArea('Sinnoh',r.section,g,label,m),r.area);
  assert.equal(V.markerReferenceArea('Sinnoh',r.section,g,label,{...m,x:m.x+1}),group);
  assert.equal(V.markerReferenceArea('Sinnoh',r.section,g,label,{...m,script:m.script+1}),group);
 }
 const route=lookup('Route 213','Sinnoh');assert.deepEqual(route.collectibles.find(x=>x.id==='max-revive-bin').requires,['Rock Climb']);
 const ruin=lookup('Solaceon Ruins','Sinnoh');assert.equal(ruin.collectibles.find(x=>x.id==='rare-candy').requirementsUnknown,true);
 assert.equal(R.regionalRecords.some(x=>x.section==='379'&&x.key==='o0'&&x.name==='Coin Toss'),false);
});


test('reconciled original pickups and gifts keep canonical IDs and isolate original identity',()=>{
 const L=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const rows=[{"code":"IPKE","section":"39","area":"Route 35","key":"b2","type":"background","role":"Hidden item interaction","script":8010,"x":357,"z":278,"id":"nugget","name":"Nugget","kind":"hidden","source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","originalItemSource":"https://github.com/pret/pokeheartgold/blob/master/files/fielddata/eventdata/zone_event/036_R35.json","originalEvent":"std_hiddenitem_r35_nugget","originalEventBlob":"8a5657196b6137d9c0ed6532a8e74f35737feaea","evidence":"Unique exact original Nugget interaction northwest of Green Apricorn at (358,293). PokeMMO walkthrough explicitly identifies hidden Nugget north of the same tree. Current tile is not independently verified; preserve Surf requirement."},{"code":"BPRE","section":"1_81","area":"Rock Tunnel","key":"object9","type":"object","role":"Item ball appearance","script":"unresolved","x":22,"z":22,"graphics":92,"id":"hard","name":"Hard Stone","kind":"item","floor":"1F","originalName":"Escape Rope","source":"https://www.pikammo.fr/Pokemmo/en/items/hard-stone","originalItemSource":"https://github.com/pret/pokefirered/blob/master/data/maps/RockTunnel_1F/map.json","originalEvent":"RockTunnel_1F_EventScript_ItemEscapeRope","originalEventBlob":"02fa844fb6799bf2fb84afc1ecdad944918e64e3","evidence":"Only remaining original first-floor item ball (Escape Rope) is southeast of Hiker Lucas (20,17), at the southeast corner of the northwest section. PokeMMO source lists Hard Stone there and walkthrough describes this pickup before the hiker. Provisional replacement, not a verified current tile."},{"code":"BPRE","section":"1_109","area":"Berry Forest","key":"object0","type":"object","role":"Native object — role unverified","script":"unresolved","x":4,"z":8,"graphics":17,"kind":"interaction","name":"Lostelle","giftIds":["iapapa-berry"],"source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","originalRoleSource":"https://github.com/pret/pokefirered/blob/master/data/maps/ThreeIsland_BerryForest/map.json","originalScriptSource":"https://github.com/pret/pokefirered/blob/master/data/maps/ThreeIsland_BerryForest/scripts.inc","originalEvent":"ThreeIsland_BerryForest_EventScript_Lostelle","originalEventBlob":"f037061a09f43aae1c636e1ec81fae584fe5ff7e","originalScriptBlob":"9aefd0fc1f6e8e3d902177df495a66f48c6c5a0d","evidence":"Original named Lostelle event and script grant Iapapa Berry following rescue; PokeMMO walkthrough explicitly describes talking, defeating Hypno and receiving Iapapa Berry. Current state, availability and exact position unverified."},{"code":"CPUE","section":"448","area":"Celestic Town","key":"o1","type":"object","role":"Native object — role unverified","script":1,"x":7,"z":6,"graphics":51,"kind":"interaction","name":"Black Belt (Analog Watch)","giftIds":["analog-watch"],"source":"https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/","originalRoleSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/celestic_town_southwest_house/events.json","originalScriptSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/celestic_town_southwest_house/scripts.s","originalEvent":"LOCALID_BLACK_BELT","originalEventBlob":"8d0ce696da20dabbe0b880da4cedebe0a356b1fe","originalScriptBlob":"23382d0955e06b65a4c57fb8bcd7d8de3b8acf6d","evidence":"Exact southwest-house Black Belt and companion Happiny original events; original script registers Analog Watch Pokétch application. PokeMMO walkthrough identifies same giver and house. Moving actor; current position and app availability unverified."}];
 for(const r of rows){
  const native={...r,...(r.originalName?{nativeItemName:r.originalName}:{})},ref=lookup(r.area,({IPKE:'Johto',BPRE:'Kanto',CPUE:'Sinnoh'})[r.code]);
  const anno=L.regionalMarkerAnnotation(r.code,r.section,native);assert.equal(anno.referenceCandidate,true);
  assert.notEqual(anno,L.regionalMarkerAnnotation(r.code,r.section,{...native,x:r.x+1}));
  if(r.kind==='interaction'){
   const selected=Q.regionalInteractionCandidate({...anno,type:'regional',sectionId:r.section},ref);
   assert.deepEqual(selected.gifts.map(x=>x.id),r.giftIds);
   assert.equal(ref.collectibles.some(x=>r.giftIds.includes(x.id)),false);
   assert.equal(ref.gifts.filter(x=>r.giftIds.includes(x.id)).length,1);
   assert.equal(Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',r.giftIds[0]])).key,r.key);
  }else{
   const selected=Q.regionalItemCandidate({...anno,section:r.floor||r.area},ref);
   assert.equal(selected.id,r.id);assert.equal(Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items',r.id])).key,r.key);
  }
 }
 assert.deepEqual(lookup('Route 35','Johto').collectibles.find(x=>x.id==='nugget').requires,['Surf']);
 const old=L.regionalRecords.find(r=>r.id==='hard'&&r.area==='Rock Tunnel');assert.equal(L.regionalMarkerAnnotation('BPRE','1_81',{...old,nativeItemName:'Hard Stone'}).referenceCandidate,undefined);
 const lost=lookup('Berry Forest','Kanto');assert.equal(lost.gifts.find(x=>x.id==='iapapa-berry').kind,'gift');
 const checks={ '[\"kanto:berry-forest\",\"items\",\"iapapa-berry\"]':true, '[\"johto:route-35\",\"items\",\"nugget\"]':true };
 const tools=require('../v5-route-tools.js');
 for(const [f,id] of [['kanto-berry-forest','iapapa-berry'],['johto-route-35','nugget']])assert.equal(tools.completion(require('../routes/'+f+'.json'),'items',require('../routes/'+f+'.json').items.find(x=>x.id===id),checks).done,true);
});


test('eight explicit name/class variants bind only the exact source trainer and remain map-only',()=>{
 const L=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),bundle=require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),lookup=createReferenceIndex(bundle);
 const expected=[{"code":"BPEE","section":"0_23","area":"Route 108","key":"object4","type":"object","script":"unresolved","role":"Trainer encounter","x":41,"z":5,"graphics":34,"nativeTrainerName":"CAROLINA","nativeTrainerClass":"COOLTRAINER","originalTrainerId":741,"kind":"interaction","name":"Swimmer Carolina","giftIds":[],"trainerId":"npc:hoenn:route-108:swimmer-carolina","reviewedTrainerIdentity":{"name":"Swimmer Carolina","floor":null},"mapOnly":true,"source":"https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_108","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route108/map.json","originalEvent":"Route108_EventScript_Carolina","originalEventBlob":"405ae340149ad9689dcf0e54b8db57607051611e","evidence":"The source calls Carolina a Swimmer in the trainer table, but its item table calls her Cooltrainer Carolina alongside Sailor Cory by the Stardust east of the ship. Exact original East-of-ship Carolina event identifies the provisional candidate. Original/source-listed reference only; current live placement, activation and walking path unverified."},{"code":"BPEE","section":"0_44","area":"Route 129","key":"object2","type":"object","script":"unresolved","role":"Trainer encounter","x":13,"z":22,"graphics":43,"nativeTrainerName":"TISHA","nativeTrainerClass":"SWIMMER_F","originalTrainerId":676,"kind":"interaction","name":"Triathlete Tisha","giftIds":[],"trainerId":"npc:hoenn:route-129:triathlete-tisha","reviewedTrainerIdentity":{"name":"Triathlete Tisha","floor":null},"mapOnly":true,"source":"https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_129","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route129/map.json","originalEvent":"Route129_EventScript_Tisha","originalEventBlob":"427b70bd1c44b38869158403386962a797f83063","evidence":"The PokeMMO trainer table names Tisha on Route 129 as Triathlete; original named female Swimmer event is unique on this route. Class discrepancy retained; no current exact sprite or roster claim. Original/source-listed reference only; current live placement, activation and walking path unverified."},{"code":"BPEE","section":"0_44","area":"Route 129","key":"object4","type":"object","script":"unresolved","role":"Trainer encounter","x":13,"z":27,"graphics":42,"nativeTrainerName":"CLARENCE","nativeTrainerClass":"SWIMMER_M","originalTrainerId":580,"kind":"interaction","name":"Triathlete Clarence","giftIds":[],"trainerId":"npc:hoenn:route-129:triathlete-clarence","reviewedTrainerIdentity":{"name":"Triathlete Clarence","floor":null},"mapOnly":true,"source":"https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_129","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route129/map.json","originalEvent":"Route129_EventScript_Clarence","originalEventBlob":"427b70bd1c44b38869158403386962a797f83063","evidence":"The PokeMMO trainer table names Clarence on Route 129 as Triathlete; original named male Swimmer event is unique on the same route. Class discrepancy retained; no current exact sprite or roster claim. Original/source-listed reference only; current live placement, activation and walking path unverified."},{"code":"BPEE","section":"0_48","area":"Route 133","key":"object0","type":"object","script":"unresolved","role":"Trainer encounter","x":68,"z":27,"graphics":42,"nativeTrainerName":"FRANKLIN","nativeTrainerClass":"SWIMMER_M","originalTrainerId":170,"kind":"interaction","name":"Cooltrainer Franklin","giftIds":[],"trainerId":"npc:hoenn:route-133:cooltrainer-franklin","reviewedTrainerIdentity":{"name":"Cooltrainer Franklin","floor":null},"mapOnly":true,"source":"https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_133","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route133/map.json","originalEvent":"Route133_EventScript_Franklin","originalEventBlob":"106546ef582e31454613d31cbdc3e0cbb5d1f600","evidence":"Source item table names Swimmers Debra and Franklin on the southern current route toward Max Revive, matching neighboring original events. Trainer table calls Franklin Cooltrainer; class discrepancy retained. Original/source-listed reference only; current live placement, activation and walking path unverified."},{"code":"BPEE","section":"0_48","area":"Route 133","key":"object2","type":"object","script":"unresolved","role":"Trainer encounter","x":68,"z":28,"graphics":43,"nativeTrainerName":"DEBRA","nativeTrainerClass":"SWIMMER_F","originalTrainerId":460,"kind":"interaction","name":"Cooltrainer Debra","giftIds":[],"trainerId":"npc:hoenn:route-133:cooltrainer-debra","reviewedTrainerIdentity":{"name":"Cooltrainer Debra","floor":null},"mapOnly":true,"source":"https://pokemmo.shoutwiki.com/wiki/Hoenn_Route_133","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route133/map.json","originalEvent":"Route133_EventScript_Debra","originalEventBlob":"106546ef582e31454613d31cbdc3e0cbb5d1f600","evidence":"Source item table names Swimmers Debra and Franklin on the southern current route toward Max Revive, matching neighboring original events. Trainer table calls Debra Cooltrainer; class discrepancy retained. Original/source-listed reference only; current live placement, activation and walking path unverified."},{"code":"BPEE","section":"24_12","area":"Mt. Chimney","key":"object26","type":"object","script":"unresolved","role":"Trainer encounter","x":29,"z":7,"graphics":45,"nativeTrainerName":"SHEILA","nativeTrainerClass":"BEAUTY","originalTrainerId":125,"kind":"interaction","name":"Beauty Shelia","giftIds":[],"trainerId":"npc:hoenn:mt-chimney:beauty-shelia","reviewedTrainerIdentity":{"name":"Beauty Shelia","floor":"Second visit"},"mapOnly":true,"source":"https://pokemmo.shoutwiki.com/wiki/Mt._Chimney","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/MtChimney/map.json","originalEvent":"MtChimney_EventScript_Sheila","originalEventBlob":"e4cf247d0e705668f251d7b2414cc5a601da68f0","evidence":"Unique original Beauty Sheila event is hidden until the later trainer phase. PokeMMO table spells the second-visit Beauty Shelia; no spelling substitution elsewhere and no first-visit claim. Original/source-listed reference only; current live placement, activation and walking path unverified."},{"code":"IPKE","section":"247","area":"Team Rocket HQ","key":"o7","type":"object","script":3469,"role":"Trainer encounter","x":36,"z":22,"graphics":29,"nativeTrainerName":"Gregg","nativeTrainerClass":"Scientist","originalTrainerId":470,"kind":"interaction","name":"Scientist Greg","giftIds":[],"trainerId":"npc:johto:team-rocket-hq:b1f-scientist-greg","reviewedTrainerIdentity":{"name":"Scientist Greg","floor":"B1F"},"mapOnly":true,"source":"https://pokemmo.shoutwiki.com/wiki/Team_Rocket_HQ","originalRoleSource":"https://github.com/pret/pokeheartgold/blob/master/files/fielddata/eventdata/zone_event/233_D35R0102.json","originalEvent":"std_trainer(TRAINER_SCIENTIST_GS_GREGG)","originalEventBlob":"f17d289288a39944d357a4abc6761394393d8b38","evidence":"Source lists Scientist Greg on B1F and Up-Grade next to him; exact original Gregg event is four tiles west of the already linked Up-Grade. Same unique floor, explicit spelling discrepancy, no other scientist inference. Original/source-listed reference only; current live placement, activation and walking path unverified."},{"code":"CPUE","section":"395","area":"Route 222","key":"o8","type":"object","script":3332,"role":"Trainer encounter","x":794,"z":778,"graphics":34,"nativeTrainerName":"Thomas","nativeTrainerClass":"Policeman","originalTrainerId":333,"kind":"interaction","name":"Officer Thomas (Night)","giftIds":[],"trainerId":"npc:sinnoh:route-222:officer-thomas-night","reviewedTrainerIdentity":{"name":"Officer Thomas (Night)","floor":null},"mapOnly":true,"source":"https://pokemmo.shoutwiki.com/wiki/Sinnoh_Route_222","originalRoleSource":"https://github.com/pret/pokeplatinum/blob/main/res/field/maps/route_222/events.json","originalEvent":"LOCALID_POLICEMAN_THOMAS","originalEventBlob":"1e69d5d048d8457ea87eadcfdad07c0735bad78a","evidence":"Source lists Officer Thomas as a night-only battle. Original named Policeman Thomas battle object shares its starting tile with a separate nonbattle object; retain only the battle marker and do not imply daytime eligibility. Original movement range eight tiles east-west. Original/source-listed reference only; current live placement, activation and walking path unverified."}];
 for(const r of expected){
  const regions={BPEE:'Hoenn',IPKE:'Johto',CPUE:'Sinnoh'},ref=lookup(r.area,regions[r.code]),m={...L.regionalMarkerAnnotation(r.code,r.section,{...r,trainerId:r.originalTrainerId}),type:'regional',sectionId:r.section};
  assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceTrainer,true);
  assert.equal(Q.regionalInteractionCandidate(m,ref).trainer.id,r.trainerId);
  const goal=JSON.stringify([ref.routeId,'trainers',r.trainerId]);
  assert.equal(Q.guideObjectiveDescriptor(ref,goal).key,r.key);
  for(const change of [{name:r.name+'? '},{floor:'Different floor'},{identityUnknown:true},{stageUnresolved:true}]){
   const bad={...ref,trainers:ref.trainers.map(t=>t.id===r.trainerId?{...t,...change}:t)};
   assert.equal(Q.regionalInteractionCandidate(m,bad),null);assert.equal(Q.guideObjectiveDescriptor(bad,goal),null);
  }
  const duplicate={...ref,trainers:[...ref.trainers,{...ref.trainers.find(t=>t.id===r.trainerId),id:'other-id'}]};
  assert.equal(Q.regionalInteractionCandidate(m,duplicate),null);assert.equal(Q.guideObjectiveDescriptor(duplicate,goal),null);
 }
 const th=expected.find(r=>r.name==='Officer Thomas (Night)');assert.equal(L.regionalActorRecords.some(r=>r.section==='395'&&r.name==='Officer Thomas (Night)'&&r.key!==th.key),false);
});


test('seven Route 127 source-listed trainers have exact markers and source-documented rosters',()=>{
 const L=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')),ref=lookup('Route 127','Hoenn');
 const rows=[{"code":"BPEE","section":"0_42","area":"Route 127","key":"object0","type":"object","role":"Trainer encounter","script":"unresolved","x":45,"z":42,"graphics":42,"nativeTrainerName":"CAMDEN","nativeTrainerClass":"TRIATHLETE","originalTrainerId":374,"name":"Triathlete Camden","kind":"interaction","giftIds":[],"trainerId":"npc:hoenn:route-127:triathlete-camden","mapOnly":true,"source":"https://pokemmo.shoutwiki.com/w/index.php?title=Hoenn_Route_127&oldid=69805","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route127/map.json","originalEvent":"Route127_EventScript_Camden","originalEventBlob":"30652264e3b6d10536bf78b36197ccb35012182a","evidence":"Exact original named actor and PokeMMO community trainer table in Route 127. Original placement and current encounter availability unverified; source lists levels but not verified species."},{"code":"BPEE","section":"0_42","area":"Route 127","key":"object1","type":"object","role":"Trainer encounter","script":"unresolved","x":18,"z":68,"graphics":43,"nativeTrainerName":"DONNY","nativeTrainerClass":"TRIATHLETE","originalTrainerId":384,"name":"Triathlete Donny","kind":"interaction","giftIds":[],"trainerId":"npc:hoenn:route-127:triathlete-donny","mapOnly":true,"source":"https://pokemmo.shoutwiki.com/w/index.php?title=Hoenn_Route_127&oldid=69805","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route127/map.json","originalEvent":"Route127_EventScript_Donny","originalEventBlob":"30652264e3b6d10536bf78b36197ccb35012182a","evidence":"Exact original named actor and PokeMMO community trainer table in Route 127. Original placement and current encounter availability unverified; source lists levels but not verified species."},{"code":"BPEE","section":"0_42","area":"Route 127","key":"object4","type":"object","role":"Trainer encounter","script":"unresolved","x":42,"z":21,"graphics":50,"nativeTrainerName":"JONAH","nativeTrainerClass":"FISHERMAN","originalTrainerId":667,"name":"Fisherman Jonah","kind":"interaction","giftIds":[],"trainerId":"npc:hoenn:route-127:fisherman-jonah","mapOnly":true,"source":"https://pokemmo.shoutwiki.com/w/index.php?title=Hoenn_Route_127&oldid=69805","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route127/map.json","originalEvent":"Route127_EventScript_Jonah","originalEventBlob":"30652264e3b6d10536bf78b36197ccb35012182a","evidence":"Exact original named actor and PokeMMO community trainer table in Route 127. Original placement and current encounter availability unverified; source lists levels but not verified species."},{"code":"BPEE","section":"0_42","area":"Route 127","key":"object5","type":"object","role":"Trainer encounter","script":"unresolved","x":64,"z":19,"graphics":50,"nativeTrainerName":"ROGER","nativeTrainerClass":"FISHERMAN","originalTrainerId":669,"name":"Fisherman Roger","kind":"interaction","giftIds":[],"trainerId":"npc:hoenn:route-127:fisherman-roger","mapOnly":true,"source":"https://pokemmo.shoutwiki.com/w/index.php?title=Hoenn_Route_127&oldid=69805","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route127/map.json","originalEvent":"Route127_EventScript_Roger","originalEventBlob":"30652264e3b6d10536bf78b36197ccb35012182a","evidence":"Exact original named actor and PokeMMO community trainer table in Route 127. Original placement and current encounter availability unverified; source lists levels but not verified species."},{"code":"BPEE","section":"0_42","area":"Route 127","key":"object6","type":"object","role":"Trainer encounter","script":"unresolved","x":54,"z":14,"graphics":50,"nativeTrainerName":"HENRY","nativeTrainerClass":"FISHERMAN","originalTrainerId":668,"name":"Fisherman Henry","kind":"interaction","giftIds":[],"trainerId":"npc:hoenn:route-127:fisherman-henry","mapOnly":true,"source":"https://pokemmo.shoutwiki.com/w/index.php?title=Hoenn_Route_127&oldid=69805","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route127/map.json","originalEvent":"Route127_EventScript_Henry","originalEventBlob":"30652264e3b6d10536bf78b36197ccb35012182a","evidence":"Exact original named actor and PokeMMO community trainer table in Route 127. Original placement and current encounter availability unverified; source lists levels but not verified species."},{"code":"BPEE","section":"0_42","area":"Route 127","key":"object7","type":"object","role":"Trainer encounter","script":"unresolved","x":15,"z":23,"graphics":66,"nativeTrainerName":"AIDAN","nativeTrainerClass":"BIRD_KEEPER","originalTrainerId":674,"name":"Bird Keeper Aidan","kind":"interaction","giftIds":[],"trainerId":"npc:hoenn:route-127:bird-keeper-aidan","mapOnly":true,"source":"https://pokemmo.shoutwiki.com/w/index.php?title=Hoenn_Route_127&oldid=69805","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route127/map.json","originalEvent":"Route127_EventScript_Aidan","originalEventBlob":"30652264e3b6d10536bf78b36197ccb35012182a","evidence":"Exact original named actor and PokeMMO community trainer table in Route 127. The same source reports the shared Rare Candy landmark guarded by Athena and Aidan. Original placement and current encounter availability unverified; source lists levels but not verified species."},{"code":"BPEE","section":"0_42","area":"Route 127","key":"object9","type":"object","role":"Trainer encounter","script":"unresolved","x":12,"z":23,"graphics":34,"nativeTrainerName":"ATHENA","nativeTrainerClass":"COOLTRAINER","originalTrainerId":577,"name":"Cooltrainer Athena","kind":"interaction","giftIds":[],"trainerId":"npc:hoenn:route-127:cooltrainer-athena","mapOnly":true,"source":"https://pokemmo.shoutwiki.com/w/index.php?title=Hoenn_Route_127&oldid=69805","originalRoleSource":"https://github.com/pret/pokeemerald/blob/master/data/maps/Route127/map.json","originalEvent":"Route127_EventScript_Athena","originalEventBlob":"30652264e3b6d10536bf78b36197ccb35012182a","evidence":"Exact original named actor and PokeMMO community trainer table in Route 127. The same source reports the shared Rare Candy landmark guarded by Athena and Aidan. Original placement and current encounter availability unverified; source lists levels but not verified species."}];assert.equal(ref.trainers.length,8);
 for(const r of rows){
  const m={...L.regionalMarkerAnnotation(r.code,r.section,{...r,trainerId:r.originalTrainerId}),type:'regional',sectionId:r.section};assert.equal(m.referenceMapOnly,true);
  const selected=Q.regionalInteractionCandidate(m,ref);assert.equal(selected.trainer.name,r.name);assert.ok(selected.trainer.team.length>0&&selected.trainer.team.every(m=>typeof m.species==='string'&&Number.isInteger(m.level)));assert.notEqual(selected.trainer.stageUnresolved,true);assert.ok(Number.isInteger(selected.trainer.listedReward));assert.match(selected.trainer.teamStatus,/source-listed species and levels/);assert.equal(selected.trainer.source,r.source);
  const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',r.trainerId]));assert.equal(goal.key,r.key);assert.equal(Q.guideObjectiveMarker(goal,r.section,[L.regionalMarkerAnnotation(r.code,r.section,{...r,trainerId:r.originalTrainerId})]).referenceMapOnly,true);
  assert.equal(L.regionalMarkerAnnotation(r.code,r.section,{...r,trainerId:r.originalTrainerId+1}).referenceCandidate,undefined);
 }
 const koji=ref.trainers.find(t=>t.name==='Black Belt Koji');assert.equal(koji.listedReward,1088);assert.equal(koji.stageUnresolved,true);assert.equal(Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',koji.id])),null);
});


test('source-listed species and levels remain exact across reviewed trainer cards and rematch stages',()=>{
 const L=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const expected=[["hoenn-route-127","Cooltrainer Athena",null,1536,true,"69805",[["Linoone",32],["Manectric",32]]],["hoenn-route-127","Bird Keeper Aidan",null,1024,true,"69805",[["Swellow",32],["Skarmory",32]]],["hoenn-route-127","Fisherman Jonah",null,1280,true,"69805",[["Tentacool",31],["Sharpedo",32],["Wailmer",30]]],["hoenn-route-127","Fisherman Henry",null,1360,true,"69805",[["Carvanha",31],["Tentacruel",34]]],["hoenn-route-127","Fisherman Roger",null,1400,true,"69805",[["Gyarados",35],["Magikarp",15],["Magikarp",25]]],["hoenn-route-127","Triathlete Camden",null,1320,true,"69805",[["Staryu",33],["Staryu",33]]],["hoenn-route-127","Triathlete Donny",null,1360,true,"69805",[["Staryu",34],["Wingull",26]]],["hoenn-route-127","Black Belt Koji",null,1088,true,"69805",[["Machoke",34]]],["hoenn-route-127","Black Belt Koji","Unspecified rematch",1152,true,"69805",[["Machamp",35],["Machamp",36]]],["hoenn-route-127","Black Belt Koji","Eight badges",1376,true,"69805",[["Machamp",42],["Machamp",43],["Hariyama",42]]],["hoenn-route-127","Black Belt Koji","Postgame",1632,true,"69805",[["Combusken",50],["Breloom",51],["Machamp",51],["Machamp",51],["Hariyama",50]]],["hoenn-route-108","Swimmer Missy",null,208,true,"69814",[["Goldeen",26]]],["hoenn-route-108","Swimmer Matthew",null,208,true,"69814",[["Carvanha",26]]],["hoenn-route-108","Swimmer Tara",null,200,true,"69814",[["Marill",25],["Horsea",25]]],["hoenn-route-108","Swimmer Carolina",null,208,true,"69814",[["Manectric",24],["Swellow",24],["Manectric",24]]],["hoenn-route-108","Sailor Cory",null,768,true,"69814",[["Wingull",24],["Tentacool",24],["Machop",24]]],["hoenn-route-108","Swimmer Jerome",null,208,true,"69814",[["Tentacruel",26]]],["hoenn-route-108","Sailor Cory","Unspecified rematch",960,true,"69814",[["Machoke",29],["Wingull",28],["Gyarados",29],["Tentacruel",30]]],["hoenn-route-108","Sailor Cory","Eight badges",1216,true,"69814",[["Machoke",38],["Pelipper",38],["Gyarados",38],["Tentacruel",38]]],["hoenn-route-108","Sailor Cory","Postgame",1504,true,"69814",[["Machoke",47],["Tentacruel",47],["Lanturn",47],["Pelipper",47],["Gyarados",47]]],["hoenn-route-129","Swimmer Reed",null,264,true,"69807",[["Spheal",33],["Sharpedo",33]]],["hoenn-route-129","Triathlete Chase",null,1360,true,"69807",[["Staryu",34],["Wingull",26]]],["hoenn-route-129","Triathlete Allison",null,1320,true,"69807",[["Wingull",27],["Staryu",33]]],["hoenn-route-129","Triathlete Clarence",null,272,true,"69807",[["Sharpedo",34]]],["hoenn-route-129","Triathlete Tisha",null,272,true,"69807",[["Chinchou",34]]],["hoenn-route-132","Swimmer Gilbert",null,272,true,"69808",[["Sharpedo",34]]],["hoenn-route-132","Swimmer Dana",null,272,true,"69808",[["Azumarill",34]]],["hoenn-route-132","Fisherman Ronald",null,1400,true,"69808",[["Magikarp",19],["Gyarados",21],["Gyarados",23],["Gyarados",26],["Gyarados",30],["Gyarados",35]]],["hoenn-route-132","Black Belt Kiyo",null,1088,true,"69808",[["Hariyama",34]]],["hoenn-route-132","Expert Paxton",null,1320,true,"69808",[["Breloom",33],["Swellow",33]]],["hoenn-route-132","Cooltrainer Darcy",null,1584,true,"69808",[["Pelipper",33],["Camerupt",33]]],["hoenn-route-132","Expert Makayla",null,1320,true,"69808",[["Medicham",33],["Roselia",33]]],["hoenn-route-132","Expert Jonathan",null,1584,true,"69808",[["Kecleon",33],["Loudred",33]]],["hoenn-route-133","Swimmer Linda",null,264,true,"66172",[["Horsea",33],["Seadra",33]]],["hoenn-route-133","Bird Keeper Beck",null,1088,true,"66172",[["Tropius",34]]],["hoenn-route-133","Expert Conor",null,1320,true,"66172",[["Chinchou",33],["Hariyama",33]]],["hoenn-route-133","Expert Mollie",null,1320,true,"66172",[["Whiscash",33],["Meditite",33]]],["hoenn-route-133","Cooltrainer Warren",null,1584,true,"66172",[["Graveler",33],["Ludicolo",33]]],["hoenn-route-133","Cooltrainer Debra",null,272,true,"66172",[["Seaking",33]]],["hoenn-route-133","Cooltrainer Franklin",null,272,true,"66172",[["Sealeo",34]]],["hoenn-mt-chimney","Expert Shelby",null,860,true,"69817",[["Makuhita",21],["Meditite",21]]],["hoenn-mt-chimney","Beauty Shirley",null,1176,false,"69817",[["Numel",21]]],["hoenn-mt-chimney","Hiker Sawyer",null,840,true,"69817",[["Geodude",21]]],["hoenn-mt-chimney","Beauty Melissa",null,1176,false,"69817",[["Marill",21]]],["hoenn-mt-chimney","Beauty Shelia",null,1176,false,"69817",[["Shroomish",21]]],["hoenn-mt-chimney","Expert Shelby","Eight badges",1480,true,"69817",[["Heracross",36],["Hariyama",36],["Machoke",35],["Medicham",37],["Blaziken",36]]],["hoenn-mt-chimney","Hiker Sawyer","Eight badges",1440,true,"69817",[["Golem",36],["Lairon",36],["Machoke",36],["Camerupt",36]]],["hoenn-mt-chimney","Expert Shelby","Postgame",1800,true,"69817",[["Lucario",45],["Medicham",45],["Blaziken",45],["Machamp",45],["Hariyama",45],["Heracross",45]]],["hoenn-mt-chimney","Hiker Sawyer","Postgame",1800,true,"69817",[["Torkoal",45],["Camerupt",45],["Lairon",45],["Golem",45],["Machoke",45]]],["johto-team-rocket-hq","Scientist Greg",null,1554,false,"65900",[["Magnemite",32],["Porygon",32],["Magnemite",32]]],["johto-team-rocket-hq","Scientist Mitch",null,1680,false,"65900",[["Ditto",35]]],["johto-team-rocket-hq","Scientist Ross",null,1554,false,"65900",[["Koffing",33],["Koffing",33]]],["sinnoh-route-222","Rich Boy Trey",null,3600,true,"65893",[["Luxray",45]]],["sinnoh-route-222","Beauty Nicola",null,2408,true,"65893",[["Lopunny",45]]],["sinnoh-route-222","Officer Thomas (Night)",null,1680,false,"65893",[["Noctowl",42],["Machoke",42]]],["sinnoh-route-222","Sailor Marc",null,1440,true,"65893",[["Mantyke",45]]],["sinnoh-route-222","Tuber Conner",null,176,true,"65893",[["Remoraid",44]]],["sinnoh-route-222","Sailor Luther",null,1376,false,"65893",[["Wingull",41],["Machoke",42],["Gastrodon",43]]],["sinnoh-route-222","Fisherman Alec",null,1344,true,"65893",[["Magikarp",40],["Gyarados",40]]],["sinnoh-route-222","Fisherman George",null,1344,false,"65893",[["Magikarp",38],["Remoraid",40],["Finneon",40],["Gyarados",42]]],["sinnoh-route-222","Fisherman Brett",null,1248,false,"65893",[["Magikarp",39],["Feebas",39],["Finneon",42]]],["sinnoh-route-222","Fisherman Cole",null,1312,false,"65893",[["Remoraid",38],["Gyarados",41],["Gyarados",41]]],["sinnoh-route-222","Tuber Holly",null,172,false,"65893",[["Remoraid",43]]],["sinnoh-route-222","Poké Kid Janet",null,328,false,"65893",[["Pikachu",41],["Pikachu",41]]],["hoenn-route-114","Fisherman Nolan",null,760,false,"69701",[["Barboach",19]]],["hoenn-route-114","Picnicker Charlotte",null,304,false,"69701",[["Nuzleaf",19]]],["hoenn-route-114","Fisherman Kai",null,760,false,"69701",[["Barboach",19]]],["hoenn-route-114","Fisherman Claude",null,720,false,"69701",[["Magikarp",16],["Barboach",18],["Goldeen",17]]],["hoenn-route-114","Picnicker Nancy",null,288,false,"69701",[["Marill",18],["Lombre",18]]],["hoenn-route-114","Sr and Jr Tyra & Ivy",null,320,false,"69701",[["Graveler",20],["Roselia",18]]],["hoenn-route-114","Camper Shane",null,288,false,"69701",[["Sandshrew",18],["Nuzleaf",18]]],["hoenn-route-114","Pokémaniac Steve",null,1064,true,"69701",[["Aron",19]]],["hoenn-route-114","Kindler Bernie",null,576,true,"69701",[["Slugma",18],["Wingull",18]]],["hoenn-route-114","Hiker Lucas",null,720,false,"69701",[["Geodude",18],["Numel",18]]],["hoenn-route-114","Picnicker Angelina",null,288,false,"69701",[["Marill",18],["Lombre",18]]],["hoenn-route-114","Hiker Lenny",null,720,false,"69701",[["Geodude",18],["Machop",18]]],["hoenn-route-114","Pokémaniac Steve","Unspecified rematch",1512,true,"69701",[["Grovyle",27],["Rhyhorn",27],["Aron",27]]],["hoenn-route-114","Kindler Bernie","Unspecified rematch",864,true,"69701",[["Slugma",27],["Wingull",27],["Torkoal",27]]],["hoenn-route-114","Pokémaniac Steve","Eight badges",1960,true,"69701",[["Grovyle",35],["Rhyhorn",34],["Lairon",35],["Flaaffy",34],["Flaaffy",35]]],["hoenn-route-114","Kindler Bernie","Eight badges",1152,true,"69701",[["Slugma",35],["Pelipper",36],["Torkoal",36],["Castform",35]]],["hoenn-route-114","Pokémaniac Steve","Postgame",2464,true,"69701",[["Aggron",44],["Flaaffy",43],["Rhyperior",44],["Slowbro",43],["Ampharos",44],["Grovyle",43]]],["hoenn-route-114","Kindler Bernie","Postgame",1472,true,"69701",[["Castform",45],["Pelipper",46],["Torkoal",46],["Magcargo",45]]],["hoenn-route-124","Swimmer Grace",null,272,false,"69800",[["Marill",34]]],["hoenn-route-124","Swimmer Declan",null,272,false,"69800",[["Gyarados",34]]],["hoenn-route-124","Sis and Bro Lila & Roy",null,408,true,"69800",[["Carvanha",33],["Chinchou",34]]],["hoenn-route-124","Swimmer Spencer",null,264,false,"69800",[["Wingull",33],["Tentacool",33]]],["hoenn-route-124","Swimmer Jenny",null,272,true,"69800",[["Wailmer",34]]],["hoenn-route-124","Swimmer Chad",null,264,false,"69800",[["Wailmer",33],["Tentacool",33]]],["hoenn-route-124","Triathlete Isabella",null,1360,false,"69800",[["Staryu",34]]],["hoenn-route-124","Swimmer Roland",null,272,false,"69800",[["Carvanha",34]]],["hoenn-route-124","Sis and Bro Lila & Roy","Unspecified rematch",432,true,"69800",[["Sharpedo",34],["Lanturn",36]]],["hoenn-route-124","Swimmer Jenny","Unspecified rematch",272,true,"69800",[["Starmie",34],["Wailmer",34],["Luvdisc",34]]],["hoenn-route-124","Sis and Bro Lila & Roy","Eight badges",504,true,"69800",[["Barboach",40],["Pelipper",42],["Sharpedo",40],["Lanturn",42]]],["hoenn-route-124","Swimmer Jenny","Eight badges",344,true,"69800",[["Wailord",43],["Starmie",42],["Luvdisc",41]]],["hoenn-route-124","Sis and Bro Lila & Roy","Postgame",624,true,"69800",[["Pelipper",52],["Sharpedo",50],["Whiscash",50],["Lanturn",52]]],["hoenn-route-124","Swimmer Jenny","Postgame",408,true,"69800",[["Alomomola",51],["Luvdisc",51],["Starmie",51],["Wailord",51]]],["hoenn-route-110","Pokéfan Isabel",null,784,true,"69696",[["Plusle",14],["Minun",14]]],["hoenn-route-110","Pokéfan Caleb",null,784,false,"69696",[["Plusle",14],["Minun",14]]],["hoenn-route-110","Youngster Timmy",null,240,true,"69696",[["Aron",15],["Electrike",13]]],["hoenn-route-110","Guitarist Joseph",null,448,true,"69696",[["Voltorb",14],["Electrike",14]]],["hoenn-route-110","Collector Edwin",null,784,true,"69696",[["Lombre",14],["Nuzleaf",14]]],["hoenn-route-110","Triathlete Alyssa",null,600,true,"69696",[["Magnemite",15]]],["hoenn-route-110","Psychic Edward",null,360,true,"69696",[["Abra",15]]],["hoenn-route-110","Fisherman Dale",null,560,true,"69696",[["Tentacool",11],["Wailmer",14],["Tentacool",11],["Wailmer",14]]],["hoenn-route-110","Psychic Jaclyn",null,360,true,"69696",[["Abra",16]]],["hoenn-route-110","Triathlete Abigail",null,640,true,"69696",[["Magnemite",16]]],["hoenn-route-110","Triathlete Anthony",null,560,true,"69696",[["Magnemite",14],["Magnemite",14]]],["hoenn-route-110","Triathlete Benjamin",null,640,true,"69696",[["Magnemite",16]]],["hoenn-route-110","Triathlete Jasmine",null,520,true,"69696",[["Magnemite",13],["Voltorb",13],["Magnemite",13]]],["hoenn-route-110","Triathlete Jacob",null,560,true,"69696",[["Magnemite",14],["Voltorb",13],["Voltorb",12]]],["hoenn-route-110","Pokéfan Isabel","Unspecified rematch",1400,true,"69696",[["Plusle",25],["Minun",25],["Plusle",25]]],["hoenn-route-110","Collector Edwin","Unspecified rematch",1344,true,"69696",[["Lombre",24],["Nuzleaf",24],["Mawile",24],["Sableye",24]]],["hoenn-route-110","Triathlete Benjamin","Unspecified rematch",1080,true,"69696",[["Magnemite",27],["Voltorb",26]]],["hoenn-route-110","Triathlete Abigail","Unspecified rematch",1080,true,"69696",[["Magnemite",26],["Plusle",27]]],["hoenn-route-110","Pokéfan Isabel","Eight badges",1904,true,"69696",[["Plusle",34],["Minun",34],["Plusle",33],["Minun",33]]],["hoenn-route-110","Collector Edwin","Eight badges",1792,true,"69696",[["Lombre",31],["Nuzleaf",32],["Mawile",32],["Sableye",32],["Teddiursa",31],["Phanpy",31]]],["hoenn-route-110","Triathlete Benjamin","Eight badges",1080,true,"69696",[["Magneton",35],["Electrode",34],["Electrode",36]]],["hoenn-route-110","Triathlete Abigail","Eight badges",1400,true,"69696",[["Magnezone",35],["Plusle",35],["Manectric",35]]],["hoenn-route-110","Pokéfan Isabel","Postgame",2464,true,"69696",[["Plusle",43],["Plusle",44],["Minun",44],["Minun",43]]],["hoenn-route-110","Collector Edwin","Postgame",2352,true,"69696",[["Donphan",42],["Ursaring",42],["Nuzleaf",41],["Sableye",42],["Mawile",41],["Lombre",41]]],["hoenn-route-110","Triathlete Benjamin","Postgame",1760,true,"69696",[["Klinklang",44],["Electrode",44],["Electrode",44],["Magneton",44]]],["hoenn-route-110","Triathlete Abigail","Postgame",1760,true,"69696",[["Plusle",44],["Magnezone",44],["Electrode",44],["Manectric",44]]]];
 for(const [file,name,stage,reward,rematch,revision,party] of expected){
  const route=require('../routes/'+file+'.json'),ref=lookup(route.name,route.region),matches=ref.trainers.filter(t=>t.name===name);
  assert.equal(matches.length,1,file+' '+name);const t=matches[0],r=stage?t.rematchStages?.find(s=>s.stage===stage):t;
  assert.ok(r,file+' '+name+' '+stage);
  assert.deepEqual(r.team.map(m=>[m.species,m.level]),party,file+' '+name+' '+stage);
  assert.equal(r.listedReward,reward);assert.match(r.source,new RegExp('oldid='+revision+'$'));
  if(!stage)assert.equal(t.rematchListed,rematch);
 }
 for(const [area,id] of [['Route 114','npc:hoenn:route-114:sr-and-jr-tyra-and-ivy'],['Route 124','npc:hoenn:route-124:sis-and-bro-lila-and-roy']]){
  const ref=lookup(area,'Hoenn'),actors=L.regionalActorRecords.filter(r=>r.area===area&&r.trainerId===id);
  assert.equal(actors.length,2);assert.equal(actors[0].originalTrainerId,actors[1].originalTrainerId);
  assert.equal(ref.trainers.filter(t=>t.id===id).length,1);
  for(const r of actors){const m={...L.regionalMarkerAnnotation(r.code,r.section,{...r,trainerId:r.originalTrainerId}),type:'regional',sectionId:r.section};assert.equal(m.referenceMapOnly,true);assert.equal(Q.regionalInteractionCandidate(m,ref).trainer.id,id);}
  const scene=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',id]));assert.equal(scene.kind,'rooms');assert.equal(scene.pairTrainerId,id);assert.equal(Q.guideObjectiveMarker(scene,scene.section,[]),null);
 }
 // Anonymous same-level faction actors were not assigned species using table order.
 const hq=lookup('Team Rocket HQ','Johto');assert.ok(hq.trainers.filter(t=>t.name.startsWith('Team Rocket Grunt')).some(t=>t.team.some(m=>!m.species)));
});

test('eight exact original interior actors open only their scoped role and remain map-only',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js');
 const rows=[
 ['Route 7','343:actor:0','emolga-trade','Pokémon trade'],
 ['Nacrene City','21:actor:0','dye','Pokémon trade'],
 ['Route 15','382:actor:0','trailer-trade','Pokémon trade reference'],
 ['Route 18','388:actor:0','larvesta-egg-giver','Pokémon gift'],
 ['Route 18','388:actor:2','house-party-healer','Party healing'],
 ['Mistralton City','109:actor:2','hidden-power-check','Pokémon appraisal'],
 ['Route 5','330:actor:0','gourmet-maid','Exchange'],
 ['Route 6','336:actor:1','shiny-stone-giver','Gift']
 ];
 for(const [area,key,suffix,kind] of rows){
  const a=ref(area),id='interaction:'+a.routeId+':'+suffix,r=R.records.find(r=>r.area===area&&r.key===key);
  assert(r);assert.equal(r.id,id);assert.equal(r.referenceMapOnly,true);assert.equal(a.npcs.filter(n=>n.id===id&&n.kind===kind).length,1);
  const native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor},m=R.markerAnnotation(area,key,r.type,native);
  assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceKind,'interaction');assert.equal(a.mapInteractionLinks[key].id,id);
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,sprite:r.sprite+1}),{});
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,script:r.script+1}),{});
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,anchor:[0,0,r.anchor[2]+1,r.anchor[3]]}),{});
 }
 const river=ref('Route 18');assert.notEqual(river.mapInteractionLinks['388:actor:0'].id,river.mapInteractionLinks['388:actor:2'].id);
 assert.equal(ref('Route 6').npcs.find(n=>n.id.endsWith(':shiny-stone-giver')).itemIds.includes('shiny'),true);
});

test('six supervised original storyline actors carry exact map-only role links, not new gifts or live routes',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js');
 const rows=[
 ['Nuvema Town','392:actor:0','bianca-father',null],
 ['Nuvema Town','396:actor:3','cedric','national-dex'],
 ['Mistralton City','107:actor:7','cedric-skyla-introduction',null],
 ['Chargestone Cave','195:actor:1','juniper','lucky-egg'],
 ['Pinwheel Forest','155:actor:4','lenora-moon-stone','moon'],
 ['Nimbasa Gate','90:actor:2','juniper','ultra','Route 4']
 ];
 for(const [area,key,suffix,gift,alias] of rows){
  const a=ref(alias||area),id='interaction:'+a.routeId+':'+suffix,r=R.records.find(r=>r.area===area&&r.key===key);
  assert(r);assert.equal(r.id,id);assert.equal(r.referenceMapOnly,true);assert.equal(a.npcs.filter(n=>n.id===id).length,1);
  const native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor},m=R.markerAnnotation(area,key,r.type,native);
  assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceKind,'interaction');assert.equal(a.mapInteractionLinks[key].id,id);
  if(alias)assert.equal(m.referenceArea,alias);
  if(gift){assert.equal(a.gifts.filter(i=>i.id===gift).length,1);assert(a.npcs.find(n=>n.id===id).itemIds.includes(gift));}
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,sprite:r.sprite+1}),{});
 }
});

test('twelve exact original Unova services, gifts and story actors retain source-only scope',()=>{
 const R=require('../beta-map-content-links.cjs');
 const rows=[
 ['Accumula Town','404:actor:1','gate-building-npc','Gift','gate-pokeball'],
 ['Route 4','327:actor:0','rest-house-healer','Party healing'],
 ['Route 6','336:actor:2','house-healer','Party healing'],
 ['Route 4','326:actor:8','badge-worker','Story access'],
 ['Twist Mountain','198:actor:3','badge-worker','Story gate'],
 ['Twist Mountain','202:actor:9','fossil-worker','Gift'],
 ['Twist Mountain','200:actor:4','clay-entrance-dialogue','Story dialogue'],
 ['Undella Town','413:actor:7','prism-scale-giver','Gift'],
 ['Undella Town','414:actor:0','relic-item-buyer','Sells to NPC'],
 ['Opelucid City','124:actor:1','drayden-house-linebacker','Gift','float'],
 ['Opelucid City','124:actor:2','drayden-house-ring-target-giver','Gift','ring'],
 ['Victory Road','228:actor:0','cheren-postgame-battle','Optional post-story battle']
 ];
 for(const [area,key,suffix,kind,gift] of rows){
  const a=ref(area),id='interaction:'+a.routeId+':'+suffix,r=R.records.find(r=>r.area===area&&r.key===key);
  assert(r);assert.equal(r.id,id);assert.equal(r.referenceMapOnly,true);
  assert.equal(a.npcs.filter(n=>n.id===id&&n.kind===kind).length,1);
  const native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor},m=R.markerAnnotation(area,key,r.type,native);
  assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceKind,'interaction');assert.equal(a.mapInteractionLinks[key].id,id);
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,sprite:r.sprite+1}),{});
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,script:r.script+1}),{});
  assert.deepEqual(R.markerAnnotation('Other',key,r.type,native),{});
  if(gift){assert.equal(a.gifts.filter(i=>i.id===gift).length,1);assert(a.npcs.find(n=>n.id===id).itemIds.includes(gift));}
 }
 assert.notEqual(ref('Route 6').mapInteractionLinks['336:actor:1'].id,ref('Route 6').mapInteractionLinks['336:actor:2'].id);
 assert(!Object.values(ref('Route 4').mapInteractionLinks).some(r=>r.id.endsWith(':dig-giver')),'Ambiguous Dig placement remains unpinned');
 assert(!Object.values(ref('Twist Mountain').mapInteractionLinks).some(r=>r.id.endsWith(':doctor-hank-seasonal-fork')),'Missing terrain cannot certify a map role');
});

test('seven further original-map roles preserve distinct gifts, gate and trade service',()=>{
 const R=require('../beta-map-content-links.cjs');
 const rows=[
 ['Nimbasa Gate','92:actor:2','macho-brace-giver','Gift','macho','Nimbasa City'],
 ['Nimbasa City','62:actor:10','day-care-man-bike','Story gift','bike'],
 ['Driftveil City','101:actor:0','shell-bell-npc','Collection reward','shell'],
 ['Driftveil City','101:actor:1','basculin-trader','Pokémon trade','sitrus'],
 ['Driftveil City','102:actor:0','pledge-tutor','Move tutor'],
 ['Icirrus City','118:actor:0','rage-candy-bar-giver','Seasonal gift','rage'],
 ['Abundant Shrine','377:actor:0','harvesting-tool-seller','Shop']
 ];
 for(const [area,key,suffix,kind,gift,alias] of rows){
  const a=ref(alias||area),id='interaction:'+a.routeId+':'+suffix,r=R.records.find(r=>r.area===area&&r.key===key);
  assert(r);assert.equal(r.id,id);assert.equal(r.referenceMapOnly,true);
  assert.equal(a.npcs.filter(n=>n.id===id&&n.kind===kind).length,1);
  const native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor},m=R.markerAnnotation(area,key,r.type,native);
  assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceKind,'interaction');assert.equal(a.mapInteractionLinks[key].id,id);
  if(alias)assert.equal(m.referenceArea,alias);
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,sprite:r.sprite+1}),{});
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,script:r.script+1}),{});
  if(gift){assert.equal(a.gifts.filter(i=>i.id===gift).length,1);assert(a.npcs.find(n=>n.id===id).itemIds.includes(gift));}
 }
 assert.notEqual(ref('Driftveil City').mapInteractionLinks['101:actor:0'].id,ref('Driftveil City').mapInteractionLinks['101:actor:1'].id);
 assert.match(ref('Driftveil City').npcs.find(n=>n.id.endsWith(':pledge-tutor')).role,/later Move Master guide/);
 assert.match(ref('Icirrus City').npcs.find(n=>n.id.endsWith(':rage-candy-bar-giver')).role,/winter/);
});

test('four original Unova role markers preserve dialogue, minigame and gift scope',()=>{
 const R=require('../beta-map-content-links.cjs');
 const rows=[
 ['Mistralton City','110:actor:1','aerial-ace-youngster','Treasure hint',[]],
 ['Village Bridge','258:actor:0','fish-request','Show a Pokémon',['dive-ball']],
 ['Castelia City','56:actor:7','iris','Story gift',['yache']],
 ['Castelia City','43:actor:2','studio-npc','Repeatable gift',['studio-cheri','studio-chesto','studio-pecha','studio-rawst','studio-aspear']]
 ];
 for(const [area,key,suffix,kind,gifts,trainer] of rows){
  const a=ref(area),id='interaction:'+a.routeId+':'+suffix,r=R.records.find(r=>r.area===area&&r.key===key);
  assert(r);assert.equal(r.id,id);assert.equal(r.referenceMapOnly,true);
  const npc=a.npcs.filter(n=>n.id===id&&n.kind===kind);assert.equal(npc.length,1);assert.deepEqual(npc[0].itemIds,gifts);
  const native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor},m=R.markerAnnotation(area,key,r.type,native);
  assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceKind,'interaction');assert.equal(a.mapInteractionLinks[key].id,id);
  if(trainer){assert.equal(a.mapInteractionLinks[key].trainerId,trainer);assert(m.referenceTrainer);assert.equal(a.trainers.filter(t=>t.id===trainer).length,1);}
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,sprite:r.sprite+1}),{});
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,script:r.script+1}),{});
  for(const gift of gifts)assert.equal(a.gifts.filter(i=>i.id===gift).length,1);
 }
 assert.match(ref('Village Bridge').npcs.find(n=>n.id.endsWith(':fish-request')).role,/two Dive Balls/);
});

test('Undella villa two-phase reference is one interaction and Gracidea is a separate Center role',()=>{
 const R=require('../beta-map-content-links.cjs'),rows=[
 ['Undella Town','412:actor:0','draco-villa-first-battle','Optional battle'],
 ['Undella Town','414:actor:1','draco-villa-first-battle','Optional battle'],
 ['Lacunosa Town','407:actor:7','shaymin-request','Show a Pokémon']
 ];
 for(const [area,key,suffix,kind] of rows){
  const a=ref(area),id='interaction:'+a.routeId+':'+suffix,r=R.records.find(r=>r.area===area&&r.key===key);
  assert(r);assert.equal(r.id,id);assert.equal(r.referenceMapOnly,true);
  assert.equal(a.npcs.filter(n=>n.id===id&&n.kind===kind).length,1);
  const native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor},m=R.markerAnnotation(area,key,r.type,native);
  assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceKind,'interaction');assert.equal(a.mapInteractionLinks[key].id,id);
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,sprite:r.sprite+1}),{});
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,script:r.script+1}),{});
 }
 const a=ref('Undella Town');assert.equal(a.mapInteractionLinks['412:actor:0'].id,a.mapInteractionLinks['414:actor:1'].id);
 assert.notEqual(a.mapInteractionLinks['414:actor:0'].id,a.mapInteractionLinks['414:actor:1'].id);
 assert.match(ref('Lacunosa Town').npcs.find(n=>n.id.endsWith(':shaymin-request')).role,/does not by itself unlock Sky Forme/);
});

test('school, house, western researcher and three Castelia services retain distinct reference identities',()=>{
 const R=require('../beta-map-content-links.cjs'),rows=[
 ['Route 3','322:actor:0','nursery-healer','Party healing'],
 ['Route 6','332:actor:2','deerling-researcher','Show a Pokémon'],
 ['Route 7','344:actor:3','house-healer','Party healing'],
 ['Castelia City','35:actor:2','flash-npc','Gift'],
 ['Castelia City','53:actor:1','cafe-sonata-manager','Gift'],
 ['Castelia City','41:actor:9','outsider-rewards','Pokédex / collection rewards']
 ];
 for(const [area,key,suffix,kind] of rows){
  const a=ref(area),id='interaction:'+a.routeId+':'+suffix,r=R.records.find(r=>r.area===area&&r.key===key);
  assert(r);assert.equal(r.id,id);assert.equal(r.referenceMapOnly,true);
  assert.equal(a.npcs.filter(n=>n.id===id&&n.kind===kind).length,1);
  const native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor},m=R.markerAnnotation(area,key,r.type,native);
  assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceKind,'interaction');assert.equal(a.mapInteractionLinks[key].id,id);
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,sprite:r.sprite+1}),{});
  assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,script:r.script+1}),{});
 }
 assert.match(ref('Route 6').npcs.find(n=>n.id.endsWith(':deerling-researcher')).role,/Leaf Stone or a Moon Stone/);
 assert.equal(ref('Route 6').gifts.find(g=>g.id==='leaf-reward').identityUnknown,true);
 assert.equal(ref('Route 15').gifts.find(g=>g.id==='max-elixir').identityUnknown,true);
 assert(!Object.values(ref('Route 3').mapInteractionLinks).some(r=>r.id.endsWith(':breeder')));
});

test('five original lower-counter cards show scoped specialty-shop source notes, not current stock or an extra marker',()=>{
 const rows=[
 ['Nacrene City','20:actor:7','20:actor:0',/Heal Balls and Net Balls/],
 ['Opelucid City','122:actor:5','122:actor:4',/Dusk Balls, Quick Balls and Timer Balls/],
 ['Undella Town','413:actor:5','413:actor:6',/Dive Balls, Quick Balls and Timer Balls/],
 ['Mistralton City','109:actor:7','109:actor:1',/Sunny Day and Rain Dance/],
 ['Pokémon League','146:actor:3','146:actor:1',/Luxury Balls and Repeat Balls/]
 ];
 for(const [area,lower,upper,stock] of rows){
  const a=createReferenceIndex(require('node:fs').readFileSync(require.resolve('../v5-route-data.js'),'utf8'))(area,'Unova'),l=a.mapInteractionLinks[lower],u=a.mapInteractionLinks[upper];
  assert(l);assert(u);assert(l.id.endsWith(':center-service-mart-lower'));assert(u.id.endsWith(':center-service-mart-upper'));
  const n=a.npcs.find(n=>n.id===l.id);assert.match(n.serviceNote,stock);assert.match(n.serviceNote,/not independently confirmed as the current clerk/);assert.equal(n.serviceNoteSources.length,2);assert.equal(n.sourceListedStock,undefined);assert.equal(a.npcs.find(n=>n.id===u.id).serviceNote,undefined);
 }
});

test('Route 34 Surf sisters use unique original script actors and keep Kate gift separately',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),route=require('../routes/johto-route-34.json');
 const a=createReferenceIndex('const V5Routes='+JSON.stringify([route])+';')('Route 34','Johto');
 for(const [key,name,team] of [['o5','Ace Trainer Irene',['Goldeen','Seaking']],['o6','Ace Trainer Jenn',['Staryu','Starmie']]]){
  const r=R.regionalActorRecords.find(r=>r.code==='IPKE'&&r.section==='38'&&r.key===key);
  const native=Object.fromEntries(['key','type','role','script','x','z','graphics'].map(k=>[k,r[k]]));
  const anno=R.regionalMarkerAnnotation('IPKE','38',native);
  assert.equal(anno.referenceMapOnly,true);assert.equal(anno.referenceLabel,name);
  const m={...anno,type:'regional',sectionId:'38'},card=Q.regionalInteractionCandidate(m,a);
  assert.equal(card.trainer.name,name);assert.deepEqual(card.trainer.team.map(x=>x.species),team);assert.deepEqual(card.gifts,[]);
  assert.equal(Q.regionalInteractionCandidate({...m,script:m.script+1},a),null);
  const goal=Q.guideObjectiveDescriptor(a,JSON.stringify([a.routeId,'trainers',card.trainer.id]));assert.equal(goal.key,key);assert.equal(Q.guideObjectiveMarker(goal,'38',[anno]),anno);assert.equal(require('../v5-incremental-map-viewer.js').guideReferenceWalk({},32,anno,anno),null);
 }
 assert.deepEqual(a.mapInteractionLinks['38:o7'].giftIds,['power']);
});

test('Cianwood and Olivine scripted battle markers retain unknown source teams, not inferred original game rosters',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js');
 for(const [sec,key,area,file,name] of [['75','o6','Cianwood City','johto-cianwood-city','Eusine'],['226','o7','Olivine City','johto-olivine-city','Beauty Charlotte']]){
  const a=createReferenceIndex('const V5Routes='+JSON.stringify([require('../routes/'+file+'.json')])+';')(area,'Johto');
  const r=R.regionalActorRecords.find(r=>r.code==='IPKE'&&r.section===sec&&r.key===key);
  const native=Object.fromEntries(['key','type','role','script','x','z','graphics'].map(k=>[k,r[k]]));
  const anno=R.regionalMarkerAnnotation('IPKE',sec,native),card=Q.regionalInteractionCandidate({...anno,type:'regional',sectionId:sec},a);
  assert.equal(anno.referenceMapOnly,true);assert.equal(card.trainer.name,name);assert.ok(card.trainer.team.every(p=>p.species==null));assert.deepEqual(card.gifts,[]);
  assert.equal(require('../v5-incremental-map-viewer.js').guideReferenceWalk({},32,anno,anno),null);
 }
});

test('two original Sinnoh Barry battle markers preserve three distinct starter variants without implying a certified path',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js');
 for(const [sec,key,area,file] of [['110','o1','Route 209','sinnoh-route-209'],['175','o5','Pokémon League','sinnoh-pokemon-league']]){
  const a=createReferenceIndex('const V5Routes='+JSON.stringify([require('../routes/'+file+'.json')])+';')(area,'Sinnoh');
  const r=R.regionalActorRecords.find(r=>r.code==='CPUE'&&r.section===sec&&r.key===key);
  const native=Object.fromEntries(['key','type','role','script','x','z','graphics'].map(k=>[k,r[k]]));
  const anno=R.regionalMarkerAnnotation('CPUE',sec,native),card=Q.regionalInteractionCandidate({...anno,type:'regional',sectionId:sec},a);
  assert.equal(anno.referenceMapOnly,true);assert.equal(card.trainer.id,r.trainerId);assert.equal(card.trainer.teamVariants.length,3);assert.deepEqual(card.trainer.teamVariants.map(v=>v.starter),['Piplup','Turtwig','Chimchar']);assert.deepEqual(card.gifts,[]);
  assert.equal(require('../v5-incremental-map-viewer.js').guideReferenceWalk({},32,anno,anno),null);
 }
});

test('Pokémon Tower 2F rival card preserves source-listed starter variants and an original scene-only marker',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),r=R.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='1_89'&&r.key==='object0');
 const a=createReferenceIndex('const V5Routes='+JSON.stringify([require('../routes/kanto-pokemon-tower.json')])+';')('Pokémon Tower','Kanto');
 const native=Object.fromEntries(['key','type','role','script','x','z','graphics'].map(k=>[k,r[k]]));
 const anno=R.regionalMarkerAnnotation('BPRE','1_89',native),card=Q.regionalInteractionCandidate({...anno,type:'regional',sectionId:'1_89'},a);
 assert.equal(anno.referenceMapOnly,true);assert.equal(card.trainer.id,r.trainerId);assert.equal(card.trainer.teamVariants.length,3);assert.deepEqual(card.gifts,[]);
 assert.equal(require('../v5-incremental-map-viewer.js').guideReferenceWalk({},32,anno,anno),null);
});

test('Winstrate Victor opens the four consecutive source-listed battles without inventing three additional map positions',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),route=require('../routes/hoenn-route-111.json');
 const rec=R.regionalActorRecords.find(r=>r.code==='BPEE'&&r.section==='0_26'&&r.key==='object0');
 const m={...R.regionalMarkerAnnotation('BPEE','0_26',rec),type:'regional',sectionId:'0_26'};
 const ref=createReferenceIndex('const V5Routes='+JSON.stringify([route])+';')('Route 111','Hoenn'),card=Q.regionalInteractionCandidate(m,ref);
 assert.equal(card.trainer.name,'Winstrate Victor');
 assert.deepEqual(card.trainerSequence.map(t=>t.name),['Winstrate Victor','Winstrate Victoria','Winstrate Vivi','Winstrate Vicky']);
 assert.deepEqual(card.trainerSequence.map(t=>t.team.map(p=>p.species)),[['Taillow','Zigzagoon'],['Roselia'],['Numel','Marill','Shroomish'],['Meditite']]);
 assert.deepEqual(card.gifts,[]);
 assert.equal(R.regionalActorRecords.filter(r=>r.area==='Route 111'&&r.trainerSequenceId==='hoenn-winstrate-family').length,1);
 assert.equal(Q.regionalInteractionCandidate({...m,key:'object99'},ref),null);
 for(const trainers of [ref.trainers.filter(t=>t.name!=='Winstrate Vivi'),[...ref.trainers,ref.trainers.find(t=>t.name==='Winstrate Vicky')],ref.trainers.map(t=>t.name==='Winstrate Victoria'?{...t,source:'https://example.invalid'}:t),ref.trainers.map(t=>t.name==='Winstrate Vicky'?{...t,floor:'Different floor'}:t)]){
  const c=Q.regionalInteractionCandidate(m,{...ref,trainers});
  assert.equal(c.trainer.name,'Winstrate Victor');assert.equal(c.trainerSequence,undefined);
 }
 const giftRec=R.regionalActorRecords.find(r=>r.code==='BPEE'&&r.section==='18_0'&&r.key==='object2');
 const gift=Q.regionalInteractionCandidate({...R.regionalMarkerAnnotation('BPEE','18_0',giftRec),type:'regional',sectionId:'18_0'},ref);
 assert.equal(gift.trainerSequence,undefined);assert.equal(gift.trainer,undefined);assert.equal(gift.gifts[0].name,'Macho Brace');
});

test('Route 22 rival opens two independent story phases on the one conditional actor, preserving starter variants',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),route=require('../routes/kanto-route-22.json');
 const rec=R.regionalActorRecords.find(r=>r.code==='BPRE'&&r.section==='3_41'&&r.key==='object0');
 const m={...R.regionalMarkerAnnotation('BPRE','3_41',rec),type:'regional',sectionId:'3_41'};
 const ref=createReferenceIndex('const V5Routes='+JSON.stringify([route])+';')('Route 22','Kanto'),card=Q.regionalInteractionCandidate(m,ref);
 assert.equal(m.referenceMapOnly,true);assert.equal(card.trainer.name,'Rival Gary (optional)');
 assert.deepEqual(card.trainerPhases.map(t=>t.name),['Rival Gary (optional)','Rival Gary (required)']);
 assert.ok(card.trainerPhases.every(t=>t.teamVariants.length===3));assert.equal(card.trainerPhases[0].teamVariants[0].team.length,2);assert.equal(card.trainerPhases[1].teamVariants[0].team.length,6);assert.equal(card.trainerSequence,undefined);assert.deepEqual(card.gifts,[]);
 assert.equal(require('../v5-incremental-map-viewer.js').guideReferenceWalk({},32,m,m),null);
 assert.equal(Q.regionalInteractionCandidate({...m,sectionId:'28_0'},ref),null);
 for(const trainers of [ref.trainers.filter(t=>!t.id.endsWith('gary-late')),[...ref.trainers,ref.trainers.find(t=>t.id.endsWith('gary-late'))],ref.trainers.map(t=>t.id.endsWith('gary-late')?{...t,variantSource:'https://example.invalid'}:t)]){
  const c=Q.regionalInteractionCandidate(m,{...ref,trainers});
  assert.equal(c.trainer.name,'Rival Gary (optional)');assert.equal(c.trainerPhases,undefined);
 }
});

test('Hoenn scripted battle references retain conditional roster variants and collapse only exact interviewer aliases',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js');
 const find=createReferenceIndex(require('node:fs').readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const specs=[['24_13','object4','Jagged Pass','Team Magma Grunt'],['0_3','object13','Rustboro City','Rival Brendan / May'],...['object12','object13','object20','object21','object22','object23'].map(key=>['0_26',key,'Route 111','Interviewer Gabby and Ty'])];
 const tiles=new Set();
 for(const [section,key,area,name] of specs){
  const r=R.regionalActorRecords.find(r=>r.code==='BPEE'&&r.section===section&&r.key===key);
  const native={...r,trainerId:r.originalTrainerId},m=R.regionalMarkerAnnotation('BPEE',section,native),a=find(area,'Hoenn');
  const card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},a);
  assert.equal(card.trainer.name,name);assert.equal(m.referenceMapOnly,true);assert.deepEqual(card.gifts,[]);
  assert.equal(R.regionalMarkerAnnotation('BPEE',section,{...native,x:native.x+1}).referenceCandidate,undefined);
  if(area==='Rustboro City')assert.deepEqual(card.trainer.teamVariants.map(v=>v.starter),['Treecko','Torchic','Mudkip']);
  if(area==='Jagged Pass')assert.deepEqual(card.trainer.team.map(t=>t.species),['Numel','Poochyena']);
  if(area==='Route 111'){assert.equal(m.referenceActorAliasGroup,'hoenn-route-111-interviewers');tiles.add(m.x+','+m.z);assert.deepEqual(card.trainer.team.map(t=>t.species),['Magnemite','Whismur']);}
  else assert.equal(m.referenceActorAliasGroup,undefined);
  assert.equal(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},{...a,trainers:[...a.trainers,card.trainer]}),null);
  assert.equal(require('../v5-incremental-map-viewer.js').guideReferenceWalk({},1,m,m),null);
 }
 assert.equal(tiles.size,2);
});

test('Castelia dancer cards distinguish local battles and the fountain reward, and Draco phases share one trainer',()=>{
 const R=require('../beta-map-content-links.cjs');
 for(const [key,name,floor,species] of [['30:actor:0','Dancer Mickey','Central Plaza','Pansage'],['35:actor:3','Dancer Edmond','Narrow Street','Panpour'],['37:actor:1','Dancer Raymond','Unity Pier','Pansear'],['412:actor:0','The Riches Draco','Riches villa','Buizel'],['414:actor:1','The Riches Draco','Riches villa','Buizel']]){
  const r=R.records.find(r=>r.key===key);assert(r);
  const a=ref(r.area),link=a.mapInteractionLinks[key];
  const t=a.trainers.filter(t=>t.id===link.trainerId);assert.equal(t.length,1);assert.equal(t[0].name,name);assert.equal(t[0].floor,floor);assert.deepEqual(t[0].team.map(t=>t.species),[species]);
  const native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor};const m=R.markerAnnotation(r.area,key,r.type,native);
  assert.equal(m.referenceTrainer,true);assert.equal(m.referenceMapOnly,true);
  assert.deepEqual(R.markerAnnotation(r.area,key,r.type,{...native,sprite:r.sprite+1}),{});
  if(key==='30:actor:0')assert.deepEqual(a.npcs.find(n=>n.id===link.id).itemIds,['amulet']);
  else if(r.area==='Castelia City')assert.equal(a.npcs.find(n=>n.id===link.id),undefined);
 }
 const a=ref('Castelia City');assert.equal(a.mapInteractionLinks['30:actor:1'],undefined);assert.equal(a.mapInteractionLinks['30:actor:2'],undefined);
 const u=ref('Undella Town');assert.equal(u.mapInteractionLinks['412:actor:0'].trainerId,u.mapInteractionLinks['414:actor:1'].trainerId);
});

test('southeastern building gift, Driftveil market roles and Undella Cynthia remain exactly scoped',()=>{
 const R=require('../beta-map-content-links.cjs');
 for(const [area,key,suffix,gifts] of [['Striaton City','11:actor:1','southeast-npc',['great-ball']],['Driftveil City','105:actor:2','expert-belt-npc',['expert']],['Driftveil City','105:actor:1','milk-seller',[]],['Undella Town','417:actor:0','cynthia-seasonal-battle',[]]]){
  const a=ref(area),r=R.records.find(r=>r.key===key),id='interaction:'+a.routeId+':'+suffix;assert(r);assert.equal(r.id,id);
  const m=R.markerAnnotation(area,key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor});
  assert.equal(m.referenceMapOnly,true);assert.equal(a.mapInteractionLinks[key].id,id);
  assert.deepEqual(a.npcs.find(n=>n.id===id).itemIds,gifts);
  if(key==='417:actor:0'){const t=a.trainers.find(t=>t.id===a.mapInteractionLinks[key].trainerId);assert.equal(t.name,'Champion Cynthia');assert.equal(t.stageUnresolved,true);assert.equal(t.floor,"Caitlin's villa");assert.equal(m.referenceTrainer,true);}
  else assert.equal(m.referenceTrainer,undefined);
 }
 const a=ref('Driftveil City');assert.notEqual(a.mapInteractionLinks['105:actor:1'].id,a.mapInteractionLinks['105:actor:2'].id);assert.equal(a.mapInteractionLinks['105:actor:3'],undefined);
});

test('Ariana and Rocket partner exact original scene share a single paired opponent card with floor conflict noted',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),a=createReferenceIndex(require('node:fs').readFileSync(require.resolve('../v5-route-data.js'),'utf8'))('Team Rocket HQ','Johto');
 const rows=R.regionalActorRecords.filter(r=>r.code==='IPKE'&&r.section==='248'&&r.trainerId==='npc:johto:team-rocket-hq:b1f-executive-ariana');assert.equal(rows.length,2);
 for(const r of rows){
  const m=R.regionalMarkerAnnotation('IPKE','248',r);assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceTrainer,true);
  assert.deepEqual(R.regionalMarkerAnnotation('IPKE','248',{...r,x:r.x+1}).referenceCandidate,undefined);
  const c=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'248'},a);assert.equal(c.trainer.name,'Executive Ariana');assert.equal(c.trainer.floor,'B1F');
  assert.deepEqual(c.trainer.team.map(x=>x.species),['Murkrow','Vileplume','Arbok']);assert.deepEqual(c.trainer.partnerTeam.map(x=>x.species),['Grimer','Drowzee']);assert.match(c.evidence,/B1F; original map room is B2F/);
  assert.equal(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'248'},{...a,trainers:[...a.trainers,c.trainer]}),null);
 }
 const guide=Q.guideObjectiveDescriptor(a,JSON.stringify([a.routeId,'rooms','hq-ariana-scene']));assert(guide);assert.equal(Q.guideObjectiveMarker(guide,'248',rows),null);
});

test('grouped Tubeline and castle scenes and the rescued child resolve only their exact native roles',()=>{
 const R=require('../beta-map-content-links.cjs');
 for(const [area,keys,id] of [['Tubeline Bridge',[6,7,8,9].map(i=>'254:actor:'+i),'ghetsis-shadow-triad'],["N's Castle",[0,1,2,3,4,5].map(i=>'264:actor:'+i),'gym-leaders-sages'],["N's Castle",['270:actor:0','270:actor:1'],'plasma-scientists-pc'],['Route 3',['321:actor:4'],'heal-ball-giver']]){
  const a=ref(area),full='interaction:'+a.routeId+':'+id;
  for(const key of keys){const r=R.records.find(x=>x.key===key);assert(r);assert.equal(r.id,full);const m=R.markerAnnotation(area,key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor});assert.equal(m.referenceMapOnly,true);assert.equal(a.mapInteractionLinks[key].id,full);assert.equal(m.referenceTrainer,undefined);}
 }
 assert.equal(ref('Route 3').mapInteractionLinks['321:actor:1'].trainerId,'npc:unova:preschooler-kumi-amy');
 assert.equal(ref('Route 3').mapInteractionLinks['321:actor:2'].trainerId,'npc:unova:preschooler-kumi-amy');
 assert.notEqual(ref('Route 3').mapInteractionLinks['321:actor:4'].id,ref('Route 3').mapInteractionLinks['321:actor:1'].id);
 assert.equal(ref("N's Castle").mapInteractionLinks['264:actor:7'],undefined);
});

test('first-clear handoff, castle return and three Orbs retain exact original roles',()=>{
 const R=require('../beta-map-content-links.cjs'),lookup=createReferenceIndex(require('node:fs').readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 for(const [area,keys,suffix] of [['Marvelous Bridge',[0,1,2].map(i=>'263:actor:'+i),'shadow-triad'],['Pokémon League',['144:actor:0'],'n-first-clear-handoff'],['Pokémon League',['146:actor:0'],'castle-return-grunt']]){
  const a=lookup(area,'Unova'),id='interaction:'+a.routeId+':'+suffix;
  for(const key of keys){const r=R.records.find(x=>x.key===key);assert(r);assert.equal(r.id,id);const m=R.markerAnnotation(area,key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor});assert.equal(m.referenceMapOnly,true);assert.equal(a.mapInteractionLinks[key].id,id);assert.equal(m.referenceTrainer,undefined);}
 }
 const bridge=lookup('Marvelous Bridge','Unova');assert.deepEqual(bridge.npcs.find(n=>n.id.endsWith(':shadow-triad')).itemIds,['adamant-orb','lustrous-orb','griseous-orb']);
 const league=lookup('Pokémon League','Unova');assert(!league.mapInteractionLinks['144:actor:1']);assert(!league.mapInteractionLinks['145:actor:0']);
 // Village Bridge outdoor rail diagnostic is not a registered native grid.
 assert(!lookup('Village Bridge','Unova').mapInteractionLinks['255:actor:14']);
});

test('regional gift roles and source correction preserve exact cards and the historical wrong-area ID',()=>{
 const R=require('../beta-map-content-links.cjs'),A=require('../v5-route-tools.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 for(const [code,region,area,section,key,gift] of [['BPEE','Hoenn','Verdanturf Town','6_0','object1','charm'],['CPUE','Sinnoh','Route 213','379','o0','coin-toss'],['BPRE','Kanto','Celadon City','3_6','object6','softboiled'],['BPRE','Kanto','Cerulean City','3_3','object1','dig']]){
  const r=R.regionalActorRecords.find(x=>x.code===code&&x.section===section&&x.key===key);assert(r);const m=R.regionalMarkerAnnotation(code,section,r);assert.equal(m.referenceCandidate,true);const a=lookup(area,region);assert(a.mapInteractionLinks[section+':'+key].giftIds.includes(gift));assert(a.gifts.some(g=>g.id===gift));if(gift==='dig')assert.equal(a.mapInteractionLinks[section+':'+key].trainerId,'npc:kanto:cerulean-city:team-rocket-grunt');
 }
 const old=require('../routes/kanto-cerulean-city.json'),current=require('../routes/kanto-celadon-city.json');const bad=old.items.find(i=>i.id==='softboiled');assert.equal(bad.reportedUnavailable,true);assert.match(bad.location,/Celadon City/);assert.deepEqual(A.acquisition([old,current],'TM - Softboiled').map(x=>x.route.id),['kanto:celadon-city']);assert.equal(old.items.find(i=>i.id==='dig').kind,'gift');assert(!lookup('Cerulean City','Kanto').gifts.some(i=>i.id==='softboiled'));
});

test('Castelia moving Schoolgirl gift and Burgh pier scene use exact native records',()=>{
 const R=require('../beta-map-content-links.cjs'),a=ref('Castelia City');
 for(const [key,suffix] of [['61:actor:4','attract-giver'],['38:actor:4','burgh-pier-handoff']]){
  const id='interaction:unova:castelia-city:'+suffix,r=R.records.find(x=>x.key===key);
  assert(r);assert.equal(r.id,id);assert.equal(a.mapInteractionLinks[key].id,id);
  assert.equal(R.markerAnnotation('Castelia City',key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor}).referenceMapOnly,true);
  assert.deepEqual(R.markerAnnotation('Castelia City',key,r.type,{kind:r.type,script:r.script,sprite:r.sprite+1,anchor:r.anchor}),{});
 }
 assert.deepEqual(a.npcs.find(n=>n.id.endsWith(':attract-giver')).itemIds,['attract']);
});

test('Route 5 Cheren story and post-story dialogue are separate, and Clay arrival is not a Gym battle',()=>{
 const R=require('../beta-map-content-links.cjs');
 for(const [area,key,suffix,trainer] of [['Route 5','329:actor:10','cheren-drawbridge-road','npc:unova:route-5:rival-cheren'],['Route 5','329:actor:17','cheren-postgame-dialogue',undefined],['Driftveil City','96:actor:12','clay-cold-storage-lead',undefined]]){
  const a=ref(area),r=R.records.find(x=>x.key===key),id='interaction:'+a.routeId+':'+suffix;
  assert(r);assert.equal(r.id,id);assert.equal(a.mapInteractionLinks[key].id,id);assert.equal(a.mapInteractionLinks[key].trainerId,trainer);
  const m=R.markerAnnotation(area,key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor});assert.equal(m.referenceMapOnly,true);
  if(trainer)assert(m.referenceTrainer);else assert.equal(m.referenceTrainer,undefined);
 }
});

test('Geoff retains the Exp. Share role and exact listed roster; Rocky Helmet belongs to the alley Worker',()=>{
 const R=require('../beta-map-content-links.cjs'),castelia=ref('Castelia City'),g=castelia.mapInteractionLinks['46:actor:0'];
 assert.equal(g.id,'interaction:unova:castelia-city:president-geoff');assert.equal(g.trainerId,'npc:unova:castelia-city:janitor-geoff');
 assert.deepEqual(castelia.npcs.find(n=>n.id===g.id).itemIds,['exp']);
 const r=R.records.find(x=>x.key==='46:actor:0');assert(R.markerAnnotation('Castelia City',r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor}).referenceTrainer);
 const cold=ref('Cold Storage'),h=cold.mapInteractionLinks['191:actor:7'];
 assert.equal(h.id,'interaction:unova:cold-storage:helmet-worker');assert.deepEqual(cold.npcs.find(n=>n.id===h.id).itemIds,['helmet']);
 assert.equal(cold.mapInteractionLinks['191:actor:2'],undefined);assert.equal(cold.mapInteractionLinks['191:actor:1'],undefined);
});

test('Solaceon History gift links only the original wandering Ruin Maniac',()=>{
 const R=require('../beta-map-content-links.cjs'),lookup=createReferenceIndex(require('node:fs').readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const a=lookup('Solaceon Town','Sinnoh'),r=R.regionalActorRecords.find(x=>x.code==='CPUE'&&x.section==='433'&&x.key==='o8');
 assert(r);assert.equal(R.regionalMarkerAnnotation('CPUE','433',r).referenceCandidate,true);
 assert.deepEqual(a.mapInteractionLinks['433:o8'].giftIds,['history']);assert.equal(a.mapInteractionLinks['433:o8'].trainerId,undefined);
 assert(a.gifts.some(g=>g.id==='history'));
});

test('Source-reviewed early dialogue actors never add a second battle or gift',()=>{
 const R=require('../beta-map-content-links.cjs');
 for(const [area,key,suffix] of [['Route 3','321:actor:22','cheren-cave-entrance'],['Nimbasa City','62:actor:11','bianca-theater-entrance'],['Nimbasa City','62:actor:12','bianca-father-theater'],['Castelia City','38:actor:3','bianca-prime-pier']]){
  const a=ref(area),r=R.records.find(x=>x.key===key),id='interaction:'+a.routeId+':'+suffix;
  assert(r);assert.equal(r.id,id);assert.equal(a.mapInteractionLinks[key].id,id);assert.equal(a.mapInteractionLinks[key].trainerId,undefined);
  assert.deepEqual(a.npcs.find(n=>n.id===id).itemIds,[]);
  const m=R.markerAnnotation(area,key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor});assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceTrainer,undefined);
 }
});

// Source-linked paired actors share one guide target; same-area ambiguity is not relaxed.
test('35 exact paired trainer scenes open one reference room and two appearances without a walking pin',()=>{
 const Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),C=require('../v5-challenge.js'),fs=require('node:fs'),path=require('node:path');
 const routes=fs.readdirSync(path.join(__dirname,'../routes')).filter(x=>x.endsWith('.json')).map(x=>require('../routes/'+x)),lookup=createReferenceIndex('const V5Routes='+JSON.stringify(routes)+';');
 const cases=[["hoenn:mossdeep-city","Hoenn","Mossdeep City","14_0","Mossdeep City","Mossdeep City · Gym","npc:hoenn:mossdeep-city:gym-leader-tate-and-liza","Gym Leader Tate and Liza",[["object0","unresolved",132,23,7,"TATE&LIZA","LEADER"],["object8","unresolved",131,24,7,"TATE&LIZA","LEADER"]]],["johto:route-37","Johto","Route 37","41","Route 37","Route 37","npc:johto:route-37:twins-tori-til","Twins Tori & Til",[["o0",3080,316,390,211,"Tori & Til","Twins"],["o1",5080,316,391,211,"Tori & Til","Twins"]]],["johto:route-47","Johto","Route 47","151","Route 47","Route 47","npc:johto:route-47:double-team-thom-kae","Double Team Thom & Kae",[["o6",3729,324,131,384,"Thom & Kae","Double Team"],["o7",5729,327,131,383,"Thom & Kae","Double Team"]]],["johto:route-47","Johto","Route 47","151","Route 47","Route 47","npc:johto:route-47:young-couple-duff-eda","Young Couple Duff & Eda",[["o9",3728,323,100,364,"Duff & Eda","Young Couple"],["o10",5728,326,101,364,"Duff & Eda","Young Couple"]]],["johto:dragon-s-den","Johto","Dragon's Den","253","Dragon’s Den","Dragon’s Den · section 253","npc:johto:dragon-s-den:twins-clea-gil","Twins Clea & Gil",[["o3",3501,316,6,30,"Clea & Gil","Twins"],["o4",5501,316,6,31,"Clea & Gil","Twins"]]],["sinnoh:route-210","Sinnoh","Route 210","363","Route 210","Route 210","npc:sinnoh:route-210:double-team-zac-jen","Double Team Zac & Jen",[["o7",3074,11,537,528,"Zac & Jen","Double Team"],["o8",5074,14,537,529,"Zac & Jen","Double Team"]]],["sinnoh:route-210","Sinnoh","Route 210","362","Route 210","Route 210","npc:sinnoh:route-210:belle-pa-ava-matt","Belle & Pa Ava & Matt",[["o8",5289,42,563,616,"Ava & Matt","Belle & Pa"],["o9",3289,41,563,615,"Ava & Matt","Belle & Pa"]]],["hoenn:meteor-falls","Hoenn","Meteor Falls","24_1","Meteor Falls","Meteor Falls · 1F room 2","npc:hoenn:meteor-falls:old-couple-john-and-jay","Old Couple John and Jay",[["object1","unresolved",21,6,12,"JOHN & JAY","OLD_COUPLE"],["object2","unresolved",22,7,12,"JOHN & JAY","OLD_COUPLE"]]],["kanto:route-8","Kanto","Route 8","3_26","Route 8","Route 8","npc:kanto:route-8:twins-eli-anne","Twins Eli & Anne",[["object11","unresolved",17,40,3,"ELI & ANNE","TWINS"],["object12","unresolved",17,41,3,"ELI & ANNE","TWINS"]]],["kanto:route-12","Kanto","Route 12","3_30","Route 12","Route 12","npc:kanto:route-12:young-couple-gia-jes","Young Couple Gia & Jes",[["object11","unresolved",29,19,64,"GIA & JES","YOUNG_COUPLE"],["object12","unresolved",25,19,63,"GIA & JES","YOUNG_COUPLE"]]],["kanto:victory-road","Kanto","Victory Road","1_41","Victory Road","Victory Road · 3F","npc:kanto:victory-road:cool-couple-ray-tyra-3f","Cool Couple Ray & Tyra",[["object10","unresolved",41,38,13,"RAY & TYRA","COOL_COUPLE"],["object11","unresolved",42,39,13,"RAY & TYRA","COOL_COUPLE"]]],["kanto:canyon-entrance","Kanto","Canyon Entrance","3_63","Canyon Entrance","Canyon Entrance","npc:kanto:canyon-entrance:young-couple-eve-jon","Young Couple Eve & Jon",[["object1","unresolved",29,3,34,"EVE & JON","YOUNG_COUPLE"],["object2","unresolved",25,4,34,"EVE & JON","YOUNG_COUPLE"]]],["hoenn:abandoned-ship","Hoenn","Abandoned Ship","24_62","Abandoned Ship","Abandoned Ship · 1F rooms 2","npc:hoenn:abandoned-ship:young-couple-kira-dan","Young Couple Kira & Dan",[["object0","unresolved",65,7,13,"KIRA & DAN","YOUNG_COUPLE"],["object1","unresolved",26,6,13,"KIRA & DAN","YOUNG_COUPLE"]]],["hoenn:route-103","Hoenn","Route 103","0_18","Route 103","Route 103","npc:hoenn:route-103:twins","Twins Amy & Liv",[["object3","unresolved",6,65,12,"AMY & LIV","TWINS"],["object4","unresolved",6,64,12,"AMY & LIV","TWINS"]]],["hoenn:route-117","Hoenn","Route 117","0_32","Route 117","Route 117","npc:hoenn:route-117:sr-and-jr-anna-meg","Sr and Jr Anna & Meg",[["object18","unresolved",47,43,6,"ANNA & MEG","SR_AND_JR"],["object19","unresolved",47,42,6,"ANNA & MEG","SR_AND_JR"]]],["kanto:route-16","Kanto","Route 16","3_34","Route 16","Route 16","npc:kanto:route-16:young-couple-lea-jed","Young Couple Lea & Jed",[["object7","unresolved",29,30,5,"LEA & JED","YOUNG_COUPLE"],["object8","unresolved",25,31,5,"LEA & JED","YOUNG_COUPLE"]]],["kanto:route-14","Kanto","Route 14","3_32","Route 14","Route 14","npc:kanto:route-14:twins-kiri-jan","Twins Kiri & Jan",[["object13","unresolved",17,13,51,"KIRI & JAN","TWINS"],["object14","unresolved",17,12,51,"KIRI & JAN","TWINS"]]],["kanto:route-15","Kanto","Route 15","3_33","Route 15","Route 15","npc:kanto:route-15:crush-kin-ron-mya","Crush Kin Ron & Mya",[["object11","unresolved",54,39,7,"RON & MYA","CRUSH_KIN"],["object12","unresolved",24,40,7,"RON & MYA","CRUSH_KIN"]]],["sinnoh:route-204","Sinnoh","Route 204","346","Route 204","Route 204","npc:sinnoh:route-204:liv-liz","Twins Liv & Liz",[["o2",3014,2,175,679,"Liv & Liz","Twins"],["o3",5014,2,176,679,"Liv & Liz","Twins"]]],["sinnoh:victory-road","Sinnoh","Victory Road","245","Victory Road","Victory Road · 2F","npc:sinnoh:victory-road:double-team-al-kay-area","Double Team Al & Kay",[["o7",3236,11,57,20,"Al & Kay","Double Team"],["o8",5236,14,57,19,"Al & Kay","Double Team"]]],["hoenn:route-104","Hoenn","Route 104","0_19","Route 104","Route 104","npc:hoenn:route-104:twins","Twins Gina and Mia",[["object22","unresolved",6,27,15,"GINA & MIA","TWINS"],["object23","unresolved",6,28,15,"GINA & MIA","TWINS"]]],["hoenn:route-109","Hoenn","Route 109","0_24","Route 109","Route 109","npc:hoenn:route-109:young-couple-mel-paul","Young Couple Mel & Paul",[["object16","unresolved",26,8,41,"MEL & PAUL","YOUNG_COUPLE"],["object17","unresolved",65,9,41,"MEL & PAUL","YOUNG_COUPLE"]]],["hoenn:route-113","Hoenn","Route 113","0_28","Route 113","Route 113","npc:hoenn:route-113:twins-tori-tia","Twins Tori & Tia",[["object9","unresolved",6,45,6,"TORI & TIA","TWINS"],["object10","unresolved",6,46,6,"TORI & TIA","TWINS"]]],["hoenn:route-121","Hoenn","Route 121","0_36","Route 121","Route 121","npc:hoenn:route-121:sr-and-jr-kate-joy","Sr. and Jr. Kate & Joy",[["object9","unresolved",47,39,9,"KATE & JOY","SR_AND_JR"],["object10","unresolved",47,40,9,"KATE & JOY","SR_AND_JR"]]],["hoenn:route-123","Hoenn","Route 123","0_38","Route 123","Route 123","npc:hoenn:route-123:twins-miu-yuki","Twins Miu & Yuki",[["object26","unresolved",6,38,13,"MIU & YUKI","TWINS"],["object27","unresolved",6,37,13,"MIU & YUKI","TWINS"]]],["hoenn:route-125","Hoenn","Route 125","0_40","Route 125","Route 125","npc:hoenn:route-125:sr-and-jr-kim-iris","Sr. and Jr. Kim & Iris",[["object5","unresolved",47,17,19,"KIM & IRIS","SR_AND_JR"],["object6","unresolved",47,18,19,"KIM & IRIS","SR_AND_JR"]]],["hoenn:mt-pyre","Hoenn","Mt. Pyre","24_16","Mt. Pyre","Mt. Pyre · 2F","npc:hoenn:mt-pyre:young-couple-dez-and-luke","Young Couple Dez and Luke",[["object4","unresolved",26,2,9,"DEZ & LUKE","YOUNG_COUPLE"],["object5","unresolved",65,3,9,"DEZ & LUKE","YOUNG_COUPLE"]]],["sinnoh:route-210","Sinnoh","Route 210","362","Route 210","Route 210","npc:sinnoh:route-210:twins-teri-tia","Twins Teri & Tia",[["o2",5064,2,558,609,"Teri & Tia","Twins"],["o3",3064,2,557,609,"Teri & Tia","Twins"]]],["kanto:outcast-island","Kanto","Outcast Island","3_58","Outcast Island","Outcast Island","npc:kanto:outcast-island:sis-and-bro-ava-geb-source","Sis and Bro Ava & Geb",[["object4","unresolved",44,10,44,"AVA & GEB","SIS_AND_BRO"],["object5","unresolved",36,11,44,"AVA & GEB","SIS_AND_BRO"]]],["hoenn:route-107","Hoenn","Route 107","0_22","Route 107","Route 107","npc:hoenn:route-107:sis-and-bro-lisa-and-ray","Sis and Bro Lisa and Ray",[["object4","unresolved",43,33,4,"LISA & RAY","SIS_AND_BRO"],["object5","unresolved",213,32,4,"LISA & RAY","SIS_AND_BRO"]]],["hoenn:route-131","Hoenn","Route 131","0_46","Route 131","Route 131","npc:hoenn:route-131:sis-and-bro-reli-ian","Sis and Bro Reli & Ian",[["object4","unresolved",43,9,16,"RELI & IAN","SIS_AND_BRO"],["object5","unresolved",213,8,16,"RELI & IAN","SIS_AND_BRO"]]],["kanto:route-19","Kanto","Route 19","3_37","Route 19","Route 19","npc:kanto:route-19:sis-and-bro-lia-luc","Sis and Bro Lia & Luc",[["object10","unresolved",44,8,41,"LIA & LUC","SIS_AND_BRO"],["object11","unresolved",36,9,41,"LIA & LUC","SIS_AND_BRO"]]],["kanto:route-21","Kanto","Route 21","3_39","Route 21","Route 21","npc:kanto:route-21:sis-and-bro-lil-ian","Sis and Bro Lil & Ian",[["object3","unresolved",44,14,35,"LIL & IAN","SIS_AND_BRO"],["object4","unresolved",36,15,35,"LIL & IAN","SIS_AND_BRO"]]],["hoenn:route-114","Hoenn","Route 114","0_29","Route 114","Route 114","npc:hoenn:route-114:sr-and-jr-tyra-and-ivy","Sr and Jr Tyra & Ivy",[["object21","unresolved",47,24,44,"TYRA & IVY","SR_AND_JR"],["object22","unresolved",47,23,44,"TYRA & IVY","SR_AND_JR"]]],["hoenn:route-124","Hoenn","Route 124","0_39","Route 124","Route 124","npc:hoenn:route-124:sis-and-bro-lila-and-roy","Sis and Bro Lila & Roy",[["object8","unresolved",43,18,44,"LILA & ROY","SIS_AND_BRO"],["object9","unresolved",213,17,44,"LILA & ROY","SIS_AND_BRO"]]]];

 assert.equal(cases.length,35);
 for(const [rid,region,area,section,group,label,id,name,actors] of cases){
  const route=routes.find(r=>r.id===rid),ref=lookup(area,region),key=JSON.stringify([rid,'trainers',id]),loc=C.guideMapStepLocation(route,{action:{kind:'trainers',key},keys:[key]});
  assert.equal(loc.goal,key,id);const goal=Q.guideObjectiveDescriptor(ref,key);assert(goal,id);assert.equal(goal.kind,'rooms');assert.equal(goal.id,id);assert.equal(goal.pairTrainerName,name);
  assert.deepEqual(Q.guideObjectiveDescriptor(ref,JSON.stringify([rid,'rooms',id])),goal);
  const labelIds=goal.pairLabelSections?goal.pairLabelSections.split('|'):[section],dir={names:Object.fromEntries(labelIds.map(i=>[i,label])),groups:{[group]:labelIds}};
  assert.equal(V.guideRoomSection(dir,goal,Q.guideRoomMatch),section);
  assert.equal(V.guideRoomSection({...dir,names:{...dir.names,unreviewed:label}},goal,Q.guideRoomMatch),null);
  if(labelIds.length>1)assert.equal(V.guideRoomSection({...dir,names:{[section]:label}},goal,Q.guideRoomMatch),null);assert.equal(V.guideRoomSection({...dir,names:{[section]:'Wrong room'}},goal,Q.guideRoomMatch),null);
  const ms=actors.map(a=>({key:a[0],type:'object',script:a[1],graphics:a[2],x:a[3],z:a[4],nativeTrainerName:a[5],nativeTrainerClass:a[6]}));
  assert.equal(Q.guideRoomAppearance(goal,section,ms),ms[0]);assert.equal(Q.guideRoomAlternateAppearance(goal,section,ms),ms[1]);assert.equal(Q.guideObjectiveMarker(goal,section,ms),null);
  assert.equal(Q.guideRoomAppearance(goal,section,[{...ms[0],nativeTrainerName:'Wrong'},ms[1]]),null);
  assert.equal(Q.guideRoomAlternateAppearance(goal,section,[ms[0],{...ms[1],nativeTrainerClass:'Wrong'}]),null);
  const missing={...ref,mapInteractionLinks:{...ref.mapInteractionLinks}};delete missing.mapInteractionLinks[section+':'+actors[0][0]];
  assert.equal(Q.guideObjectiveDescriptor(missing,key),null,id);assert.equal(Q.guideObjectiveDescriptor(missing,JSON.stringify([rid,'rooms',id])),null,id);
  const stale={...ref,trainers:ref.trainers.map(t=>t.id===id?{...t,identityUnknown:true}:t)};assert.equal(Q.guideObjectiveDescriptor(stale,key),null,id);
 }
});

test('Fuji preserves the exact existing story reward and guide target without creating a duplicate gift objective',()=>{
 const fs=require('node:fs'),R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),route=require('../routes/kanto-lavender-town.json'),ref=createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'))('Lavender Town','Kanto');
 const item=route.items.find(x=>x.id==='poke-flute'),r=R.regionalActorRecords.find(x=>x.storyReward);assert.equal(item.kind,'reward');
 assert.equal(route.items.filter(x=>x.id===item.id).length,1);assert.equal(ref.gifts.filter(x=>x.id===item.id).length,1);assert.equal(ref.collectibles.some(x=>x.id===item.id),false);
 const m=R.regionalMarkerAnnotation(r.code,r.section,r),card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:r.section},ref),d=Q.guideObjectiveDescriptor(ref,JSON.stringify([route.id,'items',item.id]));
 assert.equal(card.gifts[0].kind,'reward');assert.equal(d.key,'object0');assert.equal(d.section,'8_2');assert.equal(Q.guideObjectiveMarker(d,r.section,[m]).referenceMapOnly,true);
 for(const items of [[],[item,item],[{...item,location:'Unknown'}],[{...item,reportedUnavailable:true}],[{...item,kind:'item'}]])assert.equal(R.regionalInteractionLinks({...route,items})['8_2:object0'],undefined);
});
test('Ho-Oh story opens the roof and shows the Kimono Girl appearance rather than pointing at the boss as the trigger',()=>{
 const fs=require('node:fs'),R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),ref=createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'))('Bell Tower','Johto');
 const id='npc:johto:bell-tower:roof-ho-oh-boss-encounter',r=R.regionalActorRecords.find(x=>x.trainerId===id),g=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',id])),m=R.regionalMarkerAnnotation(r.code,r.section,r);
 assert.equal(g.kind,'rooms');assert.equal(g.section,'340');assert.equal(V.guideRoomSection({names:{340:'Bell Tower · Roof'},groups:{'Bell Tower':['340']}},g,Q.guideRoomMatch),'340');assert.equal(Q.guideObjectiveMarker(g,'340',[m]),null);
 const actor={key:'o0',type:'object',script:2,graphics:232,x:15,z:18,movement:0,flag:580};
 assert.equal(Q.guideRoomAppearance(g,'340',[actor]),actor);assert.equal(Q.guideRoomAppearance(g,'340',[{...actor,flag:0}]),null);assert.equal(Q.guideRoomAppearance(g,'340',[actor,actor]),null);
 assert.equal(Q.guideObjectiveDescriptor({...ref,trainers:[]},JSON.stringify([ref.routeId,'trainers',id])),null);
 const card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:r.section},ref);assert.equal(card.trainer.battlePhases.length,2);assert.equal(card.gifts.length,0);
});

test('late Route 22 and Jubilife story references resolve exact conditional and grouped actors as scene previews only',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const k=lookup('Route 22','Kanto'),key=JSON.stringify([k.routeId,'trainers','npc:kanto:route-22:gary-late']),g=Q.guideObjectiveDescriptor(k,key);
 assert.equal(g.kind,'rooms');assert.equal(g.section,'3_41');const rival={key:'object0',type:'object',script:'unresolved',graphics:72,x:25,z:4,movement:10,flag:79};
 assert.equal(Q.guideRoomAppearance(g,'3_41',[rival]),rival);assert.equal(Q.guideObjectiveMarker(g,'3_41',[rival]),null);
 assert.equal(Q.guideObjectiveDescriptor({...k,mapInteractionLinks:{}},key),null);assert.equal(Q.guideObjectiveDescriptor({...k,trainers:k.trainers.slice(0,1)},key),null);
 const s=lookup('Jubilife City','Sinnoh'),ids=['npc:sinnoh:jubilife:grunt-1','npc:sinnoh:jubilife:grunt-2'],keys=ids.map(id=>JSON.stringify([s.routeId,'trainers',id])),scene=Q.guideObjectiveDescriptor(s,keys[0]);assert.deepEqual(scene,Q.guideObjectiveDescriptor(s,keys[1]));
 assert.equal(scene.section,'3');const a={key:'o17',type:'object',script:0,graphics:124,x:174,z:739,movement:17,flag:412},b={...a,key:'o18',z:740};
 assert.equal(Q.guideRoomAppearance(scene,'3',[a,b]),a);assert.equal(Q.guideRoomAlternateAppearance(scene,'3',[a,b]),b);assert.equal(Q.guideObjectiveMarker(scene,'3',[a,b]),null);
 assert.equal(Q.guideObjectiveDescriptor({...s,trainers:s.trainers.filter(t=>t.id!==ids[1])},keys[0]),null);
});

test('conditional runway treasure, seasonal clerk and multi-tile rocks remain exact source-linked references without duplicate reward credit',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),forest=ref('Pinwheel Forest'),lake=ref('Lacunosa Town'),city=ref('Mistralton City');
 const clerk=R.records.find(r=>r.key==='411:actor:6');assert.equal(lake.mapInteractionLinks[clerk.key].id,'interaction:unova:lacunosa-town:sunday-night-berry-giver');assert.equal(clerk.referenceMapOnly,true);
 const ace=R.records.find(r=>r.key==='107:actor:8'),am={type:ace.type,key:ace.key,script:ace.script,...R.markerAnnotation(ace.area,ace.key,ace.type,{kind:ace.type,sprite:ace.sprite,script:ace.script,anchor:ace.anchor})};
 assert.equal(Q.regionalItemCandidate(am,city).id,'aerial-ace');assert.equal(Q.itemKind(am),'item');assert.equal(am.referenceMapOnly,true);assert.equal(city.collectibles.filter(g=>g.id==='aerial-ace').length,1);
 assert.equal(forest.gifts.filter(g=>g.id==='hard').length,1);assert.equal(forest.npcs.filter(n=>n.id==='interaction:unova:pinwheel-forest:moss-rock').length,1);
 for(const [group,count,kind,id] of [['pinwheel-challenge-rock',4,'gift','hard'],['pinwheel-moss-rock',7,'interaction','interaction:unova:pinwheel-forest:moss-rock']]){
  const rows=R.records.filter(r=>r.referenceObjectGroup===group);assert.equal(rows.length,count);
  const keys=rows.map(r=>{const m={type:r.type,key:r.key,script:r.script,...R.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,anchor:r.anchor})};assert.equal(forest.mapInteractionLinks[r.key].kind,kind);assert.equal(forest.mapInteractionLinks[r.key].id,id);assert.equal(m.referenceMapOnly,true);assert.equal(Q.referenceObjectGroupKey({...m,referenceCandidate:false}),null);assert.equal(Q.referenceObjectGroupKey({...m,type:'actor'}),null);return Q.referenceObjectGroupKey(m)});
  assert(keys.every(Boolean));assert.equal(new Set(keys).size,1);
 }
 assert.equal(Q.guideObjectiveDescriptor(forest,JSON.stringify([forest.routeId,'items','hard'])),null);
 assert.equal(Q.guideObjectiveDescriptor(forest,JSON.stringify([forest.routeId,'npcs','interaction:unova:pinwheel-forest:moss-rock'])),null);
 const maid=ref('Route 5');assert.equal(maid.npcs.filter(n=>n.id==='interaction:unova:route-5:gourmet-maid').length,1);assert.equal(maid.npcs.some(n=>n.id==='interaction:unova:route-5:hungry-maid-buyer'),false);
});


test('Kirk card explains the source-listed held Berry Juice without claiming a direct item gift',()=>{
 const lookup=createReferenceIndex('const V5Routes='+JSON.stringify([require('../routes/johto-cianwood-city.json')])+';'),ref=lookup('Cianwood City','Johto');
 const npc=ref.npcs.find(n=>n.id.endsWith(':kirk-shuckie'));assert.match(npc.role,/Berry Juice held by Shuckie, not a separate gift/);
 assert.deepEqual(npc.itemIds,[]);assert.deepEqual(ref.mapInteractionLinks['232:o0'].giftIds,[]);
});

test('Unova trainer references preserve precise rooms, moving actors and paired/version identities',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js');
 const groups=[['Opelucid City',['125:actor:2'],'npc:unova:opelucid-city:ace-trainer-lou'],['Opelucid City',['126:actor:1'],'npc:unova:opelucid-city:ace-trainer-eileen'],['Driftveil City',['96:actor:28'],'npc:unova:driftveil-city:motorcyclist-charles'],['Route 7',['337:actor:14','337:actor:15'],'npc:unova:route-7:ace-trainer-elmer'],['Route 3',['321:actor:1','321:actor:2'],'npc:unova:preschooler-kumi-amy']];
 for(const [area,keys,id] of groups){
  const a=ref(area);assert.equal(a.trainers.filter(t=>t.id===id).length,1);
  const markers=keys.map(key=>{
   const r=R.records.find(r=>r.key===key);assert(r);
   const native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor};
   const marker={type:r.type,key,script:r.script,sprite:r.sprite,x:r.anchor[0]+(r.anchor[2]+.5)/32,y:r.anchor[1]+(r.anchor[3]+.5)/32,...R.markerAnnotation(area,key,r.type,native)};
   assert.equal(marker.referenceTrainer,true);assert.equal(marker.referenceMapOnly,true);assert.equal(a.mapInteractionLinks[key].trainerId,id);
   assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,script:r.script+1}),{});
   assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,sprite:r.sprite+1}),{});
   assert.deepEqual(R.markerAnnotation(area,key,r.type,{...native,anchor:[...r.anchor.slice(0,3),r.anchor[3]+1]}),{});
   return marker;
  });
  if(area==='Route 7'){
   const [a,b]=markers,k=Q.referenceObjectGroupKey(a);assert(k);assert.equal(Q.referenceObjectGroupKey(b),k);
   for(const patch of [{x:a.x+.01},{y:a.y+.01},{sprite:a.sprite+1},{label:'Other'},{referenceSource:'https://example.com'}])assert.notEqual(Q.referenceObjectGroupKey({...a,...patch}),k);
   for(const patch of [{referenceTrainer:false},{referenceMapOnly:false},{referenceCandidate:false},{type:'interactable'},{referenceActorAliasGroup:undefined}])assert.equal(Q.referenceObjectGroupKey({...a,...patch}),null);
  }else assert(markers.every(m=>Q.referenceObjectGroupKey(m)===null));
 }
 assert(!R.records.some(r=>['125:actor:1','126:actor:0'].includes(r.key)));
});

test('36 additional original faction actors keep battle roles separate from individual identities and completion',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')),regions={IPKE:'Johto',BPEE:'Hoenn',CPUE:'Sinnoh'};
 const expected=[["IPKE","201","o0","Goldenrod Tunnel","map-battle-role:ipke:201:o0"],["IPKE","201","o1","Goldenrod Tunnel","map-battle-role:ipke:201:o1"],["IPKE","201","o2","Goldenrod Tunnel","map-battle-role:ipke:201:o2"],["IPKE","201","o3","Goldenrod Tunnel","map-battle-role:ipke:201:o3"],["IPKE","202","o0","Goldenrod Tunnel","map-battle-role:ipke:202:o0"],["IPKE","202","o1","Goldenrod Tunnel","map-battle-role:ipke:202:o1"],["IPKE","202","o2","Goldenrod Tunnel","map-battle-role:ipke:202:o2"],["IPKE","247","o6","Team Rocket HQ","map-battle-role:ipke:247:o6"],["IPKE","248","o2","Team Rocket HQ","map-battle-role:ipke:248:o2"],["IPKE","248","o3","Team Rocket HQ","map-battle-role:ipke:248:o3"],["IPKE","248","o4","Team Rocket HQ","map-battle-role:ipke:248:o4"],["CPUE","72","o2","Eterna City","map-battle-role:cpue:72:o2"],["CPUE","72","o3","Eterna City","map-battle-role:cpue:72:o3"],["CPUE","216","o13","Mt. Coronet","map-battle-role:cpue:216:o13"],["CPUE","216","o14","Mt. Coronet","map-battle-role:cpue:216:o14"],["CPUE","216","o15","Mt. Coronet","map-battle-role:cpue:216:o15"],["CPUE","305","o3","Team Galactic HQ","map-battle-role:cpue:305:o3"],["CPUE","306","o1","Team Galactic HQ","map-battle-role:cpue:306:o1"],["CPUE","306","o2","Team Galactic HQ","map-battle-role:cpue:306:o2"],["CPUE","306","o3","Team Galactic HQ","map-battle-role:cpue:306:o3"],["CPUE","307","o2","Team Galactic HQ","map-battle-role:cpue:307:o2"],["CPUE","307","o3","Team Galactic HQ","map-battle-role:cpue:307:o3"],["CPUE","307","o4","Team Galactic HQ","map-battle-role:cpue:307:o4"],["CPUE","307","o7","Team Galactic HQ","map-battle-role:cpue:307:o7"],["CPUE","310","o3","Galactic Warehouse","map-battle-role:cpue:310:o3"],["CPUE","310","o4","Galactic Warehouse","map-battle-role:cpue:310:o4"],["BPEE","14_9","object5","Mossdeep Space Center","map-battle-role:bpee:14_9:object5"],["BPEE","14_9","object6","Mossdeep Space Center","map-battle-role:bpee:14_9:object6"],["BPEE","14_9","object7","Mossdeep Space Center","map-battle-role:bpee:14_9:object7"],["BPEE","32_0","object0","Weather Institute","map-battle-role:bpee:32_0:object0"],["BPEE","32_0","object1","Weather Institute","map-battle-role:bpee:32_0:object1"],["BPEE","32_1","object0","Weather Institute","map-battle-role:bpee:32_1:object0"],["BPEE","32_1","object1","Weather Institute","map-battle-role:bpee:32_1:object1"],["BPEE","32_1","object7","Weather Institute","map-battle-role:bpee:32_1:object7"],["BPEE","24_12","object21","Mt. Chimney","map-battle-role:bpee:24_12:object21"],["BPEE","24_12","object28","Mt. Chimney","map-battle-role:bpee:24_12:object28"]];
 assert.equal(expected.length,36);
 for(const [code,section,key,area,id] of expected){
  const r=R.regionalActorRecords.find(x=>x.code===code&&x.section===section&&x.key===key);
  assert.equal(r.npcId,id);assert.equal(r.trainerId,undefined);assert.equal(r.mapOnly,true);
  const native={...r,trainerId:r.originalTrainerId},m=R.regionalMarkerAnnotation(code,section,native),ref=lookup(area,regions[code]),card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},ref);
  assert.equal(m.referenceMapOnly,true);assert.equal(card.npc.id,id);assert.equal(card.npc.kind,'Battle reference');assert.match(card.npc.role,/individual PokeMMO trainer card, roster and exact current location have not been matched/);assert.equal(card.trainer,undefined);assert.deepEqual(card.gifts,[]);
  const descriptor=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',id]));assert(descriptor);assert.equal(Q.guideObjectiveMarker(descriptor,section,[m])?.referenceMapOnly,true);
  assert.equal(R.regionalMarkerAnnotation(code,section,{...native,trainerId:r.originalTrainerId+1}).referenceCandidate,undefined);
  assert.equal(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'wrong'},ref),null);
 }
 const scopes=[["Johto","201","Goldenrod City","Goldenrod City · section 201","Goldenrod Tunnel",[["o0",3192,17,4],["o1",3227,3,4],["o2",3194,19,9],["o3",3198,24,15]]],["Johto","202","Goldenrod City","Goldenrod City · Tunnel warehouse","Goldenrod Tunnel",[["o0",3195,16,20],["o1",3196,24,11],["o2",3226,17,5]]],["Sinnoh","72","T.G. Eterna Building","T.G. Eterna Building · 1F","Eterna City",[["o2",3409,16,8],["o3",3420,12,8]]],["Sinnoh","310","Galactic HQ","Galactic HQ · B2F","Galactic Warehouse",[["o3",3506,40,15],["o4",3507,71,10]]],["Hoenn","14_9","Mossdeep City","Mossdeep City · Space Center 1F","Mossdeep Space Center",[["object5","unresolved",12,9],["object6","unresolved",11,6],["object7","unresolved",10,2]]],["Hoenn","32_0","Route 119","Route 119 · Weather Institute 1F","Weather Institute",[["object0","unresolved",15,3],["object1","unresolved",10,5]]],["Hoenn","32_1","Route 119","Route 119 · Weather Institute 2F","Weather Institute",[["object0","unresolved",15,6],["object1","unresolved",10,8],["object7","unresolved",19,6]]]];
 for(const [region,section,group,label,area,markers] of scopes)for(const [key,script,x,z] of markers){
  const m={key,script,x,z,referenceCandidate:true,referenceArea:area},g={name:group,ids:[section]};
  assert.equal(V.markerReferenceArea(region,section,g,label,m),area);
  assert.equal(V.markerReferenceArea(region,section,g,label,{...m,x:x+1}),group);
  assert.equal(V.markerReferenceArea(region,section,g,label+' wrong',m),group);
 }
});

test('Mt. Mortar upper Rock Climb Ultra Ball is a distinct hidden pickup, not the visible ball',()=>{
 const Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),fs=require('node:fs'),path=require('node:path');
 const ref=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'))('Mt. Mortar','Johto');
 const row=ref.collectibles.find(x=>x.id==='lower-cave-south-ultra-ball-7');assert.equal(row.kind,'hidden');assert.deepEqual(row.requires,['Strength','Rock Climb']);
 const native={type:'background',key:'b3',role:'Hidden item interaction',script:8141,x:60,z:37};
 const m=R.regionalMarkerAnnotation('IPKE','250',native);
 assert.equal(m.itemRefId,row.id);assert.equal(m.referenceKind,'hidden');
 const visible=R.regionalMarkerAnnotation('IPKE','250',{type:'object',key:'o7',role:'Visible item interaction',script:7119,x:37,z:52,graphics:87});
 assert.equal(visible.itemRefId,'lower-cave-south-ultra-ball-2');
 for(const changed of [{...native,script:8140},{...native,x:61},{...native,type:'object'}])assert.equal(R.regionalMarkerAnnotation('IPKE','250',changed).itemRefId,undefined);
});

test('November 2026 Defog gameplay references select only known rooms, not invented pickup pins',()=>{
 const fs=require('node:fs'),M=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),A=require('../v5-route-tools.js');
 const bundle=fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'),read=createReferenceIndex(bundle),rows=JSON.parse(bundle.trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
 for(const [region,area,section,label,seconds] of [['Kanto','Pokémon Tower','1_88','Pokémon Tower · 1F',57],['Hoenn','Rusturf Tunnel','24_4','Rusturf Tunnel · section 24_4',86]]){
  const r=read(area,region),key=JSON.stringify([r.routeId,'items','hm-defog']),d=M.guideObjectiveDescriptor(r,key),directory={names:{[section]:label},groups:{[area]:[section]}};
  assert.equal(d.kind,'rooms');assert.equal(d.roomOnly,true);assert.equal(V.guideRoomSection(directory,d,M.guideRoomMatch),section);assert.equal(M.guideObjectiveMarker(d,section,[]),null);
  assert.equal(V.guideRoomSection({...directory,names:{...directory.names,duplicate:label}},d,M.guideRoomMatch),null);
  assert.equal(V.guideRoomSection({...directory,groups:{[area]:[]}},d,M.guideRoomMatch),null);
  for(const update of [{source:'https://example.com'},{floor:'2F'},{videoSource:'https://example.com'},{identityUnknown:true},{quantity:2}]){
   const changed={...r,collectibles:r.collectibles.map(i=>i.id==='hm-defog'?{...i,...update}:i)};
   assert.equal(M.guideObjectiveDescriptor(changed,key),null);
  }
  assert.equal(r.collectibles.find(i=>i.id==='hm-defog').videoSource,'https://www.youtube.com/watch?v=vIynwLNIUoo&t='+seconds+'s');
 }
 for(const [region,area,seconds] of [['Johto','Route 28',19],['Unova','Celestial Tower',135],['Sinnoh','Solaceon Ruins',212]]){
  const r=read(area,region),i=r.collectibles.find(i=>i.id==='hm-defog');assert.equal(i.videoSource,'https://www.youtube.com/watch?v=vIynwLNIUoo&t='+seconds+'s');
  if(region==='Johto'||region==='Unova')assert(i.requirementsUnknown);
 }
 const sinnoh=rows.find(x=>x.id==='sinnoh:solaceon-ruins'),green=sinnoh.items.find(i=>i.id==='green-shard');assert(green.requirementsUnknown);
 assert.equal(green.videoSource,'https://www.youtube.com/watch?v=vIynwLNIUoo&t=304s');
 assert(A.npcInteractionCards(sinnoh).some(n=>n.linked.some(x=>x.id==='green-shard')));
 const ui=fs.readFileSync(require('node:path').join(__dirname,'../v5-route-library-ui.js'),'utf8');
 assert(ui.includes("pickupVideoLink(i)+z.missing.map"));assert(ui.includes("L(url,'Gameplay reference')"));
});

test('Viridian Gym and Galactic HQ fighters have exact original role cards but no invented current trainer',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const expected=[["BPRE","5_1","object0","Viridian City","Gym trainer (original battle reference)","map-battle-role:bpre:5_1:object0"],["BPRE","5_1","object1","Viridian City","Gym trainer (original battle reference)","map-battle-role:bpre:5_1:object1"],["BPRE","5_1","object2","Viridian City","Gym trainer (original battle reference)","map-battle-role:bpre:5_1:object2"],["BPRE","5_1","object3","Viridian City","Gym trainer (original battle reference)","map-battle-role:bpre:5_1:object3"],["BPRE","5_1","object4","Viridian City","Gym trainer (original battle reference)","map-battle-role:bpre:5_1:object4"],["BPRE","5_1","object5","Viridian City","Gym trainer (original battle reference)","map-battle-role:bpre:5_1:object5"],["BPRE","5_1","object6","Viridian City","Gym trainer (original battle reference)","map-battle-role:bpre:5_1:object6"],["BPRE","5_1","object8","Viridian City","Gym trainer (original battle reference)","map-battle-role:bpre:5_1:object8"],["CPUE","305","o4","Team Galactic HQ","Scientist (original battle reference)","map-battle-role:cpue:305:o4"],["CPUE","306","o4","Team Galactic HQ","Scientist (original battle reference)","map-battle-role:cpue:306:o4"]];
 assert.equal(expected.length,10);
 for(const [code,section,key,area,name,id] of expected){
  const r=R.regionalActorRecords.find(q=>q.code===code&&q.section===section&&q.key===key),native={...r,trainerId:r.originalTrainerId};
  assert.equal(r.trainerId,undefined);assert.equal(r.mapOnly,true);
  const m=R.regionalMarkerAnnotation(code,section,native),ref=lookup(area,code==='BPRE'?'Kanto':'Sinnoh'),card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:section},ref);
  assert.equal(m.referenceMapOnly,true);assert.equal(card.name,name);assert.equal(card.npc.id,id);assert.equal(card.npc.kind,'Battle reference');assert.match(card.npc.role,/individual PokeMMO trainer card, roster and exact current location have not been matched/);assert.equal(card.trainer,undefined);assert.deepEqual(card.gifts,[]);
  const descriptor=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',id]));assert(descriptor);assert.equal(Q.guideObjectiveMarker(descriptor,section,[m])?.referenceMapOnly,true);
  for(const changed of [{...native,trainerId:r.originalTrainerId+1},{...native,x:r.x+1},{...native,nativeTrainerClass:'different'}])assert.equal(R.regionalMarkerAnnotation(code,section,changed).referenceCandidate,undefined);
  assert.equal(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'wrong'},ref),null);
 }
});


test('Unova Defog opens only the unique approved native rooftop, not a fake pickup marker',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')),ref=lookup('Celestial Tower','Unova'),goal=JSON.stringify([ref.routeId,'items','hm-defog']);
 const desc=Q.guideObjectiveDescriptor(ref,goal);assert.equal(desc.kind,'rooms');assert.equal(desc.section,'342');assert.equal(desc.roomOnly,true);assert.equal(Q.guideRoomMatch(desc).id,'official-defog-room');
 const roof={kind:'native',zone:342,label:'Section 342',w:1,h:1,cells:[{x:0,y:0,id:5,size:1}],markers:[]},base={...roof,zone:339,label:'Section 339'};
 assert.equal(Q.unovaGuideRoomIndex(desc,[base,roof],'v122'),1);assert.equal(Q.unovaGuideRoomIndex(desc,[roof,base],'v122'),0);
 assert.equal(Q.guideObjectiveMarker(desc,'342',[]),null);
 for(const views of [[roof,roof],[base],[{...roof,matrix:'0'}],[{...roof,w:2}],[{...roof,kind:'diagnostic'}],[{...roof,cells:[]}],[{...roof,label:'wrong'}]])assert.equal(Q.unovaGuideRoomIndex(desc,views,'v122'),null);
 assert.equal(Q.unovaGuideRoomIndex(desc,[roof],'v121'),null);assert.equal(Q.unovaGuideRoomIndex({...desc,section:'341'},[roof],'v122'),null);
 const old={...ref,collectibles:ref.collectibles.map(i=>i.id==='hm-defog'?{...i,videoSource:''}:i)};
 for(const k of ['items','rooms'])assert.equal(Q.guideObjectiveDescriptor(old,JSON.stringify([ref.routeId,k,k==='items'?'hm-defog':'official-defog-room'])),null);
});


test('Nuvema Town Map is linked only to the distinct original outdoor Mom scene',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const ref=lookup('Nuvema Town'),r=R.records.find(x=>x.key==='389:actor:5'),indoor=R.records.find(x=>x.key==='390:actor:0');
 assert.equal(r.id,'town-map');assert.equal(r.referenceMapOnly,true);assert.equal(r.sprite,indoor.sprite);assert.equal(indoor.id,'xtransceiver');
 const native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor};
 const m={key:r.key,script:r.script,type:r.type,...R.markerAnnotation(r.area,r.key,r.type,native)};
 const d=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','town-map']));
 assert.equal(d.section,'389');assert.equal(d.key,r.key);assert.equal(d.expected,'gift');assert.equal(Q.guideObjectiveMarker(d,'389',[m]),m);
 assert.equal(Q.guideObjectiveMarker(d,'390',[m]),null);
 assert.equal(Q.guideObjectiveMarker(d,'389',[{...m,referenceCandidate:false}]),null);
 assert.equal(Q.guideObjectiveMarker(d,'389',[m,m]),null);
 for(const stale of [{...native,script:2},{...native,sprite:134},{...native,anchor:indoor.anchor}])assert.equal(R.candidate(r.area,r.key,r.type,stale),null);
 assert.equal(Q.guideObjectiveDescriptor({...ref,gifts:ref.gifts.concat(ref.gifts.find(x=>x.id==='town-map'))},JSON.stringify([ref.routeId,'items','town-map'])),null);
 const j=lookup('Route 28','Johto');assert(j.collectibles.find(x=>x.id==='hm-defog').videoSource.includes('t=19s'));
});


test('Looker finale selects the exact downstairs room without implying an interaction tile',()=>{
 const Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')),ref=lookup('Nuvema Town'),goal=JSON.stringify([ref.routeId,'items','super-rod']),d=Q.guideObjectiveDescriptor(ref,goal);
 assert.equal(d.kind,'rooms');assert.equal(d.roomOnly,true);assert.equal(d.section,'390');assert.match(d.message,/automatically/);
 const room={kind:'native',zone:390,label:'Section 390',w:1,h:1,cells:[{x:0,y:0,id:5,size:1}],markers:[]},bed={...room,zone:391,label:'Section 391'};
 assert.equal(Q.unovaGuideRoomIndex(d,[bed,room],'v122'),1);assert.equal(Q.guideObjectiveMarker(d,'390',[]),null);
 for(const views of [[room,room],[bed],[{...room,matrix:'0'}],[{...room,kind:'diagnostic'}],[{...room,label:'wrong'}]])assert.equal(Q.unovaGuideRoomIndex(d,views,'v122'),null);
 const bad={...ref,npcs:ref.npcs.map(n=>n.name==='Looker'?{...n,source:'https://example.com'}:n)};
 assert.equal(Q.guideObjectiveDescriptor(bad,goal),null);
 assert.equal(Q.guideObjectiveDescriptor(bad,JSON.stringify([ref.routeId,'rooms','looker-downstairs-room'])),null);
});

test('Solaceon Green Shard retains one moving actor reference and current-game video link',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),ref=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'))('Solaceon Ruins','Sinnoh');
 const records=R.regionalActorRecords.filter(x=>x.code==='CPUE'&&x.section==='229'&&x.key==='o0');assert.equal(records.length,1);
 const r=records[0],m=R.regionalMarkerAnnotation('CPUE','229',r);assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceGift,true);
 const card=Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'229'},ref);assert.equal(card.gifts.length,1);assert.equal(card.gifts[0].id,'green-shard');assert.match(card.gifts[0].location,/first chamber beyond the entrance/);assert.equal(card.gifts[0].videoSource,'https://www.youtube.com/watch?v=vIynwLNIUoo&t=304s');
 const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'items','green-shard']));assert.equal(goal.key,'o0');assert.equal(Q.guideObjectiveMarker(goal,'229',[m]),m);
 assert.equal(R.regionalMarkerAnnotation('CPUE','229',{...r,graphics:21}).referenceCandidate,undefined);
 assert.equal(Q.regionalInteractionCandidate({...m,type:'regional',sectionId:'226'},ref),null);
});

test('Nimbasa rescue is one grouped story landmark and Twist Mountain Cheren is distinct from exit dialogue and Alder',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const ref=lookup('Nimbasa City','Unova'),rows=R.records.filter(r=>['62:actor:8','62:actor:9'].includes(r.key)),role='interaction:unova:nimbasa-city:plasma-day-care-rescue';
 assert.equal(rows.length,2);assert(rows.every(r=>r.id===role&&!r.trainerId&&r.referenceMapOnly));
 assert.equal(ref.npcs.filter(n=>n.id===role).length,1);assert.equal(ref.npcs.find(n=>n.id===role).itemIds.length,0);
 assert.equal(ref.trainers.filter(t=>t.id==='npc:unova:nimbasa-city:team-plasma-grunt').length,1);assert.equal(ref.gifts.filter(g=>g.id==='bike').length,1);
 const d=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers','npc:unova:nimbasa-city:team-plasma-grunt']));
 assert.equal(d.expected,'unova-story-landmark');assert.equal(d.section,'62');
 const annotate=r=>({key:r.key,type:r.type,script:r.script,conditional:true,...R.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})});
 const markers=rows.map((r,i)=>({...annotate(r),x:(32+r.anchor[2]+.5)/32,y:(32+r.anchor[3]+.5)/32}));
 assert.equal(Q.guideObjectiveMarker(d,'62',markers).referenceMapOnly,true);assert.equal(Q.guideObjectiveMarker(d,'62',markers.slice(1)),null);
 for(const r of rows){const link=ref.mapInteractionLinks[r.key];assert.equal(link.id,role);assert(!link.trainerId);}
 const twist=lookup('Twist Mountain','Unova'),cheren=R.records.find(r=>r.key==='198:actor:2'),goal=Q.guideObjectiveDescriptor(twist,JSON.stringify([twist.routeId,'trainers',cheren.trainerId]));
 assert.equal(goal.key,'198:actor:2');assert.equal(goal.section,'198');assert.equal(Q.guideObjectiveMarker(goal,'198',[annotate(cheren)]).referenceMapOnly,true);
 assert.equal(Q.guideObjectiveMarker(goal,'202',[annotate(cheren)]),null);
 assert.equal(twist.mapInteractionLinks['198:actor:1'].id,'interaction:unova:twist-mountain:alder');assert.equal(twist.mapInteractionLinks['202:actor:2'].id,'interaction:unova:twist-mountain:cheren-icirrus-exit');
 assert.equal(twist.gifts.filter(g=>g.id==='surf').length,1);
});

test('Opelucid Destiny Knot, Driftveil Repeat Ball and Nacrene Dark Stone gifts match exact original actors, not nearby NPCs',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('fs').readFileSync(require('path').join(__dirname,'../v5-route-data.js'),'utf8'));
 for(const [area,key,item] of [['Opelucid City','134:actor:1','knot'],['Driftveil City','99:actor:3','repeat'],['Nacrene City','16:actor:13','light']]){
  const r=R.records.find(x=>x.area===area&&x.key===key);assert(r);
  const ref=lookup(area,'Unova'),link=ref.mapInteractionLinks[key];assert.equal(link.id,r.id);
  assert.deepEqual(ref.npcs.find(n=>n.id===r.id).itemIds,[item]);assert.equal(ref.gifts.filter(g=>g.id===item).length,1);
  const native={kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor},m={key,type:r.type,script:r.script,...R.markerAnnotation(area,key,r.type,native)};
  assert.equal(m.referenceMapOnly,true);assert.equal(m.referenceCandidate,true);
  for(const [kind,id] of [['items',item],['npcs',r.id]]){
   const goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,kind,id]));assert.equal(goal.key,key);assert.equal(Q.guideObjectiveMarker(goal,goal.section,[m]).referenceMapOnly,true);
   assert.equal(Q.guideObjectiveMarker(goal,goal.section,[{...m,key:key.replace(/:\d+$/,':0')}]),null);
  }
  assert.equal(R.markerAnnotation(area,key,r.type,{...native,sprite:r.sprite+1}).referenceCandidate,undefined);
 }
});

test('April 2026 missing-item review archives three previously linked original Unova pickups',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),A=require('../v5-route-tools.js'),C=require('../v5-challenge.js');
 const rows=[
  ["Challenger's Cave",'star-piece','354:interactable:2',8130,[0,1,6,22]],
  ["Challenger's Cave",'rare-candy','354:interactable:1',8088,[0,1,6,9]],
  ['Lacunosa Town','max-repel','406:interactable:2',8102,[20,5,24,9]]
 ];
 for(const [area,id,key,script,anchor] of rows){
  const r=routes.find(x=>x.name===area),item=r.items.find(x=>x.id===id),reference=ref(area),goal=JSON.stringify([r.id,'items',id]);
  assert.equal(item.reportedUnavailable,true);assert.match(item.availabilityNote,/April 2026.*missing-items.*historical reference only/);assert.match(item.availabilityCorroboration,/73906-unova-storyline-guide/);
  assert.equal(A.acquisition([r],item.name).some(x=>x.item.id===id),false);
  assert.equal(R.records.some(x=>x.area===area&&x.key===key),false);
  assert.equal(R.candidate(area,key,'interactable',{kind:'interactable',script,anchor}),null);
  assert.deepEqual(R.markerAnnotation(area,key,'interactable',{kind:'interactable',script,anchor}),{});
  assert.equal(reference.collectibles.some(x=>x.id===id),false);
  assert.equal(reference.mapObjectiveItemLinks.some(x=>x.id===id),false);
  assert.equal(Q.guideObjectiveDescriptor(reference,goal),null);
  const run=C.newRun({id:'absence-audit',name:'Full completion',at:10,mode:'completion'},100);
  const checks={[goal]:true},before=JSON.stringify(checks),objectives=C.areaObjectives(run,r,checks,A,[]);
  assert.equal(objectives.rows.find(x=>x.key===goal).state,'reported-unavailable');
  assert.equal(objectives.rows.find(x=>x.key===goal).wanted,false);
  assert(!C.guideCompletionSteps(run,r,objectives,A).some(x=>x.keys?.includes(goal)));
  assert.equal(JSON.stringify(checks),before);
 }
 const winter=routes.find(r=>r.name==='Twist Mountain');
 for(const id of ['stardust-main','rare']){const i=winter.items.find(x=>x.id===id);assert.equal(i.reportedUnavailable,true);assert.match(i.availabilityNote,/winter pickup was not rechecked/);}
 // Neighboring confirmed pickups and their map links stay available.
 for(const [area,id,key] of [["Challenger's Cave",'heart-scale','354:interactable:4'],['Lacunosa Town','elixir','406:interactable:1'],['Victory Road','carbos-4f-15','227:interactable:1']]){
  const rr=ref(area),d=Q.guideObjectiveDescriptor(rr,JSON.stringify([rr.routeId,'items',id]));assert.equal(d?.key,key);
 }
});

test('Oreburgh Pal Pad and Sevault Lucky Punch select only their exact source-listed gift rooms',()=>{
 const fs=require('node:fs'),M=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),lookup=createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 for(const [region,area,id,room,section,label,sourceField] of [
  ['Sinnoh','Oreburgh City','center-pal','pal-pad-room','476','Oreburgh City · Pokémon Center B1F','revision'],
  ['Kanto','Sevault Canyon','lucky-punch','lucky-punch-room','42_0','Sevault Canyon · section 42_0','source']
 ]){
  const r=lookup(area,region),key=JSON.stringify([r.routeId,'items',id]),rk=JSON.stringify([r.routeId,'rooms',room]),d=M.guideObjectiveDescriptor(r,key),directory={names:{[section]:label},groups:{[area]:[section]}};
  assert.equal(d.kind,'rooms');assert.equal(d.roomOnly,true);assert.equal(d.section,section);assert.deepEqual(M.guideObjectiveDescriptor(r,rk),d);
  assert.equal(V.guideRoomSection(directory,d,M.guideRoomMatch),section);assert.equal(M.guideObjectiveMarker(d,section,[{type:'object',key:'object2',x:6,z:4,nativeItemName:'Lucky Punch'}]),null);
  assert.equal(V.guideRoomSection({...directory,names:{...directory.names,other:label}},d,M.guideRoomMatch),null);
  assert.equal(V.guideRoomSection({...directory,groups:{[area]:[section,section]}},d,M.guideRoomMatch),null);
  const g=r.gifts.find(x=>x.id===id);
  for(const gifts of [[],[g,g],[{...g,quantity:2}],[{...g,kind:'item'}],[{...g,reportedUnavailable:true}],[{...g,identityUnknown:true}],[{...g,location:'Another room'}]])assert.equal(M.guideObjectiveDescriptor({...r,gifts},key),null);
  if(sourceField==='revision')assert.equal(M.guideObjectiveDescriptor({...r,source:{...r.source,revision:'other'}},key),null);
  else assert.equal(M.guideObjectiveDescriptor({...r,gifts:r.gifts.map(x=>x.id===id?{...x,source:'other'}:x)},key),null);
 }
});

test('All twenty Lilycove contest ribbon awards share one exact room, not twenty pickup pins',()=>{
 const fs=require('node:fs'),M=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),lookup=createReferenceIndex(fs.readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const ref=lookup('Lilycove City','Hoenn'),room=JSON.stringify([ref.routeId,'rooms','contest-ribbon-room']),d=M.guideObjectiveDescriptor(ref,room),directory={names:{'13_5':'Lilycove City · Contest Hall'},groups:{'Lilycove City':['13_5']}};
 assert.equal(d.section,'13_5');assert.equal(d.roomOnly,true);assert.equal(V.guideRoomSection(directory,d,M.guideRoomMatch),'13_5');
 for(const category of ['beauty','cool','cute','smart','tough'])for(const rank of ['normal','super','hyper','master']){
  const id='ribbon-'+category+'-'+rank,key=JSON.stringify([ref.routeId,'items',id]),gift=ref.gifts.find(g=>g.id===id);assert.deepEqual(M.guideObjectiveDescriptor(ref,key),d);assert.equal(M.guideObjectiveMarker(d,'13_5',[{type:'object',key:'object0',x:7,z:8,nativeItemName:gift.name}]),null);
  for(const changed of [null,{...gift,source:'other'},{...gift,name:'Other'},{...gift,kind:'item'},{...gift,location:'Elsewhere'},{...gift,reportedUnavailable:true}]){
   const gifts=ref.gifts.filter(g=>g.id!==id);if(changed)gifts.push(changed);assert.equal(M.guideObjectiveDescriptor({...ref,gifts},key),null);assert.equal(M.guideObjectiveDescriptor({...ref,gifts},room),null);
  }
  assert.equal(M.guideObjectiveDescriptor({...ref,gifts:[...ref.gifts,gift]},key),null);
 }
 assert.equal(V.guideRoomSection({...directory,names:{'13_5':'Lilycove City · Museum 1F'}},d,M.guideRoomMatch),null);
});

test('Anonymous Unova Plasma opponents open reviewed story rooms without guessing an individual actor',()=>{
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8'));
 const groups=[
 ['Dragonspiral Tower','dragonspiral-tower','4F',210,'plasma-4f-story','plasma-4f-room',[1,2,3,4,5],[9,10,11,12,14]],
 ['Dragonspiral Tower','dragonspiral-tower','6F',212,'plasma-6f-story','plasma-6f-room',[6,7,8,9],[0,2,3,4]],
 ['Relic Castle','relic-castle','B1F',161,'plasma-b1f-story','plasma-b1f-room',[3],[0]],
 ['Relic Castle','relic-castle','B2F',162,'plasma-b2f-story','plasma-b2f-room',[4,5],[1,2]],
 ['Relic Castle','relic-castle','B3F',163,'plasma-b3f-story','plasma-b3f-room',[6,7],[2,3]],
 ['Relic Castle','relic-castle','B4F',164,'plasma-b4f-story','plasma-b4f-room',[8,9],[1,2]],
 ['Cold Storage','cold-storage','Storage Container',193,'plasma-container-clear','plasma-container-room',[1,2,3,4],[0,1,5,6,7,8,9,10]]];
 for(const [area,slug,floor,zone,groupId,roomId,numbers,actors] of groups){
  const ref=lookup(area,'Unova'),id='interaction:unova:'+slug+':'+groupId,ids=numbers.map(n=>'npc:unova:'+slug+':'+(slug==='relic-castle'?'team-plasma-grunt-':'grunt-')+n);
  const original=JSON.stringify(ref),rows=R.records.filter(r=>r.id===id);assert.equal(rows.length,actors.length);assert.deepEqual(rows.map(x=>Number(x.key.split(':')[2])).sort((a,b)=>a-b),actors);
  const markers=rows.map(r=>({key:r.key,type:'actor',script:r.script,...R.markerAnnotation(area,r.key,'actor',{kind:'actor',script:r.script,sprite:r.sprite,anchor:r.anchor})}));
  assert(markers.every(m=>m.referenceMapOnly&&m.referenceCandidate&&ref.mapInteractionLinks[m.key]?.id===id));
  const room=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'rooms',roomId]));assert.equal(room.section,String(zone));assert.equal(room.roomOnly,true);
  const view={kind:'native',zone,label:'Section '+zone,w:1,h:1,cells:[{x:0,y:0,size:1}],markers},other={...view,zone:0,label:'Section 0'};
  assert.equal(Q.unovaGuideRoomIndex(room,[other,view],'v122'),1);assert.equal(Q.guideObjectiveMarker(room,String(zone),markers),null);assert.equal(Q.guideRoomAppearance(room,String(zone),markers),null);
  for(const views of [[view,view],[other],[{...view,label:'wrong'}],[{...view,kind:'diagnostic'}],[{...view,cells:[]}],[{...view,w:2}]])assert.equal(Q.unovaGuideRoomIndex(room,views,'v122'),null);
  assert.equal(Q.unovaGuideRoomIndex(room,[view],'v121'),null);
  assert.deepEqual(Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'npcs',id])),room);
  for(const tid of ids)assert.deepEqual(Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'trainers',tid])),room);
  const key=JSON.stringify([ref.routeId,'trainers',ids[0]]),first=ref.trainers.find(t=>t.id===ids[0]);assert.equal(first.floor,floor);
  for(const trainers of [[...ref.trainers,first],ref.trainers.filter(t=>t.id!==first.id),ref.trainers.map(t=>t.id===first.id?{...t,floor:'wrong'}:t),ref.trainers.map(t=>t.id===first.id?{...t,source:'wrong',additionalSources:[]}:t)])assert.equal(Q.guideObjectiveDescriptor({...ref,trainers},key),null);
  assert.equal(Q.guideObjectiveDescriptor({...ref,mapInteractionLinks:{...ref.mapInteractionLinks,[rows[0].key]:{...ref.mapInteractionLinks[rows[0].key],source:'wrong'}}},key),null);
  assert.equal(JSON.stringify(ref),original);
 }
});

test('Cold Storage warehouse approach marks only the reciprocal container doorway, not an ice-slide route',()=>{
 const Q=require('../v5-map-npc-card.js'),lookup=createReferenceIndex(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')),ref=lookup('Cold Storage','Unova'),key=JSON.stringify([ref.routeId,'exits','cold-storage-container-door']),d=Q.guideObjectiveDescriptor(ref,key);
 assert.equal(d.section,'192');assert.equal(d.key,'192:1');
 const door={key:'192:1',type:'warp',x:5.5/32,y:7.5/32,conditional:false,arrivalKey:'193:0',destination:{name:'Cold Storage',zone:193,arrival:[3.5/32,17.5/32]}};
 const back={key:'193:0',type:'warp',x:3.5/32,y:17.5/32,conditional:false,arrivalKey:'192:1',footprint:[3,1],destination:{name:'Cold Storage',zone:192,arrival:[5.5/32,7.5/32]}};
 const view={zone:192,kind:'native',w:1,h:1},reverse={...view,zone:193};
 assert(Q.guideStoryLandmarkView(d,view));assert(Q.guideStoryLandmarkView(d,reverse,true));
 const mark=Q.guideObjectiveMarker(d,'192',[door]);assert(mark.guideStoryLandmarkDoor&&mark.referenceMapOnly);assert.equal(Q.guideStoryLandmarkBack(d,'193',[back]),back);
 for(const invalid of [{...door,conditional:true},{...door,oneWay:true},{...door,x:6.5/32},{...door,arrivalKey:'wrong'},{...door,destination:{...door.destination,zone:191}},{...door,destination:{...door.destination,arrival:[0,0]}}])assert.equal(Q.guideObjectiveMarker(d,'192',[invalid]),null);
 assert.equal(Q.guideObjectiveMarker(d,'192',[door,door]),null);assert.equal(Q.guideObjectiveMarker({...d,kind:'trainers'},'192',[door]),null);assert.equal(Q.guideStoryLandmarkBack(d,'193',[{...back,footprint:[1,1]}]),null);
 assert.equal(Q.guideStoryLandmarkView(d,{...view,w:2}),false);assert.equal(Q.guideObjectiveDescriptor({...ref,trainers:ref.trainers.filter(x=>x.id!=='npc:unova:cold-storage:grunt-4')},key),null);
});

test('Seven source-reported absent original pre-planted Sinnoh berries do not become required pickups or remove reusable farming plots',()=>{
 const Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),A=require('../v5-route-tools.js'),C=require('../v5-challenge.js');
 const groups=[['Route 205','349','o7',['cheri','pecha','oran']],['Route 206','350','o15',['rawst']],['Fuego Ironworks','204','o0',['sitrus-berry','wepear-berry','kelpsy-berry']]];
 let count=0;
 for(const [area,section,marker,ids] of groups){
  const fs=require('node:fs'),route=require('../routes/sinnoh-'+area.toLowerCase().replace(/ /g,'-')+'.json'),reference=createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'))(area,'Sinnoh'),run=C.newRun({id:route.id,name:'Full completion',at:10,mode:'completion'},100);
  assert(Q.berryPlotReference('Sinnoh',area));
  assert(Q.berryMarkerReference('Sinnoh',{type:'regional',sectionId:section,key:marker,role:'Berry interaction',script:2800},reference).siteListed);
  for(const id of ids){
   const item=route.items.find(x=>x.id===id),goal=JSON.stringify([route.id,'items',id]);
   assert.equal(item.reportedUnavailable,true);assert.match(item.availabilityNote,/Sinnoh missing-items section.*Historical reference only/);
   assert.match(item.availabilitySource,/76529-storyline-guide/);
   assert.equal(A.acquisition([route],item.name).some(x=>x.item.id===id),false);
   assert.equal(reference.collectibles.some(x=>x.id===id),false);
   assert.equal(reference.mapObjectiveItemLinks.some(x=>x.id===id),false);
   assert.equal(Q.guideObjectiveDescriptor(reference,goal),null);
   const checks={[goal]:true},before=JSON.stringify(checks),o=C.areaObjectives(run,route,checks,A,[]);
   assert.equal(o.rows.find(x=>x.key===goal).state,'reported-unavailable');assert.equal(o.rows.find(x=>x.key===goal).wanted,false);
   assert(!C.guideCompletionSteps(run,route,o,A).some(x=>x.keys?.includes(goal)));
   assert.equal(JSON.stringify(checks),before);count++;
  }
 }
 assert.equal(count,7);
});

test('Goldenrod warehouse Earth Power is a separate source-linked item ball, not an additional Sleep Talk gift',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),R=require('../beta-map-content-links.cjs'),A=require('../v5-route-tools.js'),C=require('../v5-challenge.js');
 const route=require('../routes/johto-goldenrod-tunnel.json'),read=createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')),r=read('Goldenrod Tunnel','Johto'),id='tm-earth-power-warehouse',old='tm-sleep-talk-7',goal=JSON.stringify([r.routeId,'items',id]),oldGoal=JSON.stringify([r.routeId,'items',old]);
 const item=route.items.find(x=>x.id===id),legacy=route.items.find(x=>x.id===old);
 assert.equal(legacy.reportedUnavailable,true);assert.match(legacy.availabilityNote,/conflicting historical table entry/);assert.equal(item.kind,'item');assert.equal(item.name,'TM - Earth Power');
 const m={key:'o4',type:'object',script:7049,role:'Visible item interaction',x:21,z:15,graphics:87},a=R.regionalMarkerAnnotation('IPKE','202',m);
 assert.equal(a.itemRefId,id);assert.equal(Q.regionalItemCandidate({...a,section:'Goldenrod City · Tunnel warehouse'},r).id,id);
 assert.equal(R.regionalMarkerAnnotation('IPKE','202',{...m,x:22}).referenceCandidate,undefined);
 const d=Q.guideObjectiveDescriptor(r,goal);assert.equal(d.section,'202');assert.equal(d.key,'o4');assert.equal(Q.guideObjectiveMarker(d,'202',[a]).itemRefId,id);
 assert.equal(Q.guideObjectiveDescriptor(r,oldGoal),null);
 assert.deepEqual(r.mapInteractionLinks['202:o3'].giftIds,['card-key-8']);
 const director=A.npcInteractionCards(route).find(x=>x.name==='Radio Director');assert.deepEqual(director.linked.map(x=>x.id),['card-key-8']);
 const run=C.newRun({id:'tm-replacement',name:'Full completion',mode:'completion',at:10},100),checks={[oldGoal]:true},before=JSON.stringify(checks),o=C.areaObjectives(run,route,checks,A,[]);
 assert.equal(o.rows.find(x=>x.key===oldGoal).state,'reported-unavailable');assert.notEqual(o.rows.find(x=>x.key===goal).recorded,true);assert.equal(A.completion(route,'items',item,checks).done,false);assert.equal(JSON.stringify(checks),before);
});

test('Nine Johto historical phone/rematch item bonuses are not collection requirements or trainer completion',()=>{
 const fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),A=require('../v5-route-tools.js'),C=require('../v5-challenge.js');
 const lookup=createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
 const rows=[['30','joey-hp-up','Youngster Joey'],['36','fire','School Kid Alan'],['38','thunder','Lass Dana'],['39','nugget-phone','Pokéfan Derek'],['42','water','Fisherman Tully'],['43','doll','Picnicker Tiffany'],['45','pp-up-kenji','Black Belt Kenji'],['45','iron-parry','Hiker Parry'],['46','calcium','Picnicker Erin']];
 for(const [n,id,name] of rows){
  const route=require('../routes/johto-route-'+n+'.json'),reference=lookup('Route '+n,'Johto'),item=route.items.find(x=>x.id===id),trainer=route.trainers.find(t=>t.name===name),goal=JSON.stringify([route.id,'items',id]),battle=JSON.stringify([route.id,'trainers',trainer.id]);
  assert.equal(item.reportedUnavailable,true);assert.match(item.availabilityNote,/Johto missing-items section.*Historical reference only/);assert.match(item.availabilitySource,/76529-storyline-guide/);
  assert(!A.acquisition([route],item.name).some(x=>x.item.id===id));assert(!reference.gifts.some(x=>x.id===id));
  assert.equal(Q.guideObjectiveDescriptor(reference,goal),null);assert(reference.trainers.some(t=>t.id===trainer.id));
  const run=C.newRun({id:route.id,name:'Full completion',at:10,mode:'completion'},100),checks={[goal]:true},before=JSON.stringify(checks),o=C.areaObjectives(run,route,checks,A,[]);
  assert.equal(o.rows.find(x=>x.key===goal).state,'reported-unavailable');assert.equal(o.rows.find(x=>x.key===goal).wanted,false);
  assert(!C.guideCompletionSteps(run,route,o,A).some(x=>x.keys?.includes(goal)));
  assert.equal(A.completion(route,'trainers',trainer,checks).done,false);assert.equal(checks[battle],undefined);assert.equal(JSON.stringify(checks),before);
 }
});

test('one mesh search preserves first-hit order across several reachable and unreachable targets',()=>{
 const {referenceWalks}=require('../beta-map-catalog.cjs');
 const marker=(key,x,y)=>({key,type:'actor',referenceCandidate:true,referenceKind:'item',itemRefId:key,nativeItemName:'Fixture',x:(x+.5)/32,y:(y+.5)/32});
 const a=marker('a',0,1),b=marker('b',5,1),c=marker('c',3,4),d=marker('d',7,7),points={},edges=[];
 for(let y=0;y<5;y++)for(let x=0;x<6;x++){const i=y*32+x;points[i]=0;if(x)edges.push([i-1,i]);if(y)edges.push([i-32,i]);}
 points[230]=0;points[231]=0;edges.push([230,231]);
 const mesh={interiorNavigation:{zones:{1:{cells:{'0_0':1}}},models:{1:{points,edges}}}},v={kind:'native',zone:1,w:1,h:1,origin:[0,0],cells:[{x:0,y:0,size:1}],markers:[a,b,c,d]};
 const expected=[{from:'a',to:'b',points:[[1.5,1.5],[2.5,1.5],[3.5,1.5],[4.5,1.5]]},
  {from:'a',to:'c',points:[[1.5,1.5],[2.5,1.5],[3.5,1.5],[3.5,2.5],[3.5,3.5]]},
  {from:'b',to:'c',points:[[4.5,1.5],[3.5,1.5],[3.5,2.5],[3.5,3.5]]}];
 assert.deepEqual(referenceWalks(mesh,v),expected);
 assert.deepEqual(referenceWalks(mesh,{...v,markers:[a,b,c]}),expected,'early finish must keep the same tied approaches and pair ordering');
});
