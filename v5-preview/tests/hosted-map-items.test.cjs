'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {itemKind,regionalItemCandidate,createReferenceLoader}=require('../v5-map-npc-card.js');
const {createReferenceIndex}=require('../beta-npc-references.cjs');
const routes=['nuvema-town','route-1','accumula-town'].map(n=>require('../routes/unova-'+n+'.json'));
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
test('first Unova map slice links only the matching native actor/script; no Town Map or upstairs gift misplacement',()=>{
 const home=ref('Nuvema Town'),first=ref('Route 1'),town=ref('Accumula Town');
 assert.deepEqual(home.roleLinks,{});
 assert.deepEqual(Object.entries(home.mapInteractionLinks).map(([key,r])=>[key,r.script,r.id]),[['390:actor:0',2,'xtransceiver'],['396:actor:0',2,'interaction:unova:nuvema-town:juniper']]);
 assert.deepEqual(Object.entries(first.mapInteractionLinks).map(([key,r])=>[key,r.script,r.id]),[['317:actor:2',1,'juniper-pokeball']]);
 assert.deepEqual(Object.entries(town.mapInteractionLinks).map(([key,r])=>[key,r.script,r.id]),[['398:actor:2',9,'interaction:unova:accumula-town:juniper-center-intro']]);
 assert.equal(home.npcs.find(n=>n.id.endsWith(':juniper')).itemIds.includes('town-map'),false);
 assert.equal(town.gifts.find(i=>i.id==='gate-pokeball').location.includes('Upstairs'),true);
 const missing=createReferenceIndex('const V5Routes='+JSON.stringify([{...routes[0],items:[],npcReferences:[]}])+';');
 assert.deepEqual(missing('Nuvema Town').mapInteractionLinks,{});
});
test('loader rejects malformed item list while retaining legacy response compatibility',async()=>{
 const base={region:'Kanto',area:'Route 1',requestedArea:'Route 1',trainers:[],npcs:[],gifts:[],shops:[],trades:[],randomRewards:[]};let calls=0;
 const load=createReferenceLoader(async()=>({status:200,ok:true,data:++calls===1?{...base,collectibles:{}}:base}),async x=>x.data,4,'Kanto');
 await assert.rejects(load('Route 1'),/Invalid item references/);assert.deepEqual(await load('Route 1'),base);assert.equal(calls,2);
});
test('provisional map links require exact native key, area, script, sprite and anchor; Surf return picks are not future story progress',()=>{
 const {records,markerAnnotation}=require('../beta-map-content-links.cjs');
 assert.equal(records.length,7);
 for(const row of records){
  const marker={kind:row.type,script:row.script,sprite:row.sprite,anchor:row.anchor};
  const valid=markerAnnotation(row.area,row.key,row.type,marker);
  assert.equal(valid.referenceCandidate,true);assert.equal(valid.referenceKind,row.kind);assert.equal(valid.label,row.name);
  assert.deepEqual(markerAnnotation(row.area,row.key,row.type,{...marker,script:row.script+1}),{});
  assert.deepEqual(markerAnnotation('Wrong area',row.key,row.type,marker),{});
  assert.deepEqual(markerAnnotation(row.area,row.key,row.type,{...marker,anchor:[row.anchor[0],row.anchor[1],row.anchor[2]+1,row.anchor[3]]}),{});
  if(row.kind==='item'||row.kind==='hidden'){
   const item=regionalItemCandidate({type:row.type,...valid},ref(row.area));
   assert.equal(item.id,row.id);assert.deepEqual(item.requires,['Surf']);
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
  if(zone===317){
   if(!z.regional.some(([,cx,cy])=>cx===x&&cy===y)){z.regional.push(['0',x,y]);matrices['0'].push({x,y,location:row.area,nativeImage:'fixture'});}
  }else interiorArtwork.zones[zone]={'0_0':{path:'fixture.png'}};
  nativeEntities.records[row.key]={kind:row.type,id:Number(row.key.split(':')[2]),sprite:row.sprite,script:row.script,anchor:row.anchor,conditional:true};
  (nativeEntities.zones[zone]??=[]).push(row.key);
 }
 // A different actor at a different coordinate cannot acquire a reference.
 nativeEntities.records['390:actor:9']={kind:'actor',id:9,sprite:147,script:2,anchor:[0,0,5,5],conditional:false};nativeEntities.zones[390].push('390:actor:9');
 const data={zoneDirectory,matrices,interiorArtwork,nativeEntities,assignedImages};
 const html='const D='+JSON.stringify(data)+';const $=id=>document.getElementById(id);',raw=Buffer.from(html);
 const catalog=await buildCatalog({viewer:{data:deflateRawSync(raw),plainBytes:raw.length},manifest});
 const all=catalog.areas.flatMap(a=>a.views.flatMap(v=>v.markers.map(m=>({a:a.name,v,m}))));
 assert.equal(all.length,8);
 for(const row of records){
  const [{a,v,m}]=all.filter(x=>x.m.key===row.key);
  assert.equal(a,row.area);assert.equal(m.referenceCandidate,true);assert.equal(m.referenceKind,row.kind);
  if(row.area==='Route 1'){
   assert.equal(m.x,row.anchor[0]-23+(row.anchor[2]+.5)/32);
   assert.equal(m.y,row.anchor[1]-22+(row.anchor[3]+.5)/32);
  }else{assert.equal(m.x,(row.anchor[2]+.5)/32);assert.equal(m.y,(row.anchor[3]+.5)/32)}
  assert.equal(m.conditional,true);
 }
 assert.equal(all.find(x=>x.m.key==='390:actor:9').m.referenceCandidate,undefined);
});
