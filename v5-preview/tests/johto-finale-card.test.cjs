'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs');
const {cases,directory}=require('./johto-finale-scene-fixtures.cjs');
const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
const alias={...directory,names:Object.fromEntries(Object.entries(directory.names).map(([k,v])=>[k,v.replace('Pokémon League','Indigo Plateau')])),groups:{'Victory Road':directory.groups['Victory Road'],'Indigo Plateau':directory.groups['Pokémon League']}};
const nativeFor=c=>({...c.actor,role:'Native object — role unverified'});
const groupFor=(d,c)=>V.referenceGroup(d,c.section);
const cardFor=(m,c,scope=true)=>({...m,type:'regional',nativeMarkerType:m.type,sectionId:c.section,johtoFinaleScope:scope});
test('Johto finale map registry is derived once from existing source-reviewed actor identities',()=>{
 const rows=R.regionalActorRecords.filter(r=>r.johtoFinaleReference);
 assert.equal(rows.length,6);assert.deepEqual(rows,Q.johtoFinaleActorRecords());
 for(const c of cases){
  const row=rows.find(r=>r.section===c.section);
  assert.equal(row.trainerId,c.id);assert.equal(row.name,c.name);assert.equal(row.area,c.area);assert.equal(row.mapOnly,true);
  assert.deepEqual([row.script,row.graphics,row.x,row.z,row.movement,row.flag],[c.actor.script,c.actor.graphics,c.actor.x,c.actor.z,c.actor.movement,c.actor.flag]);
 }
});
for(const c of cases)test(c.name+' exact original Map card and strict Johto directory scope',()=>{
 const raw=nativeFor(c),m=R.regionalMarkerAnnotation('IPKE',c.section,raw),ref=lookup(c.area,'Johto'),id=c.section+':o0',card=cardFor(m,c);
 assert.ok(Q.johtoFinaleMapReference('Johto',c.section,m));assert.equal(Q.johtoFinaleMapReference('Kanto',c.section,m),null);
 assert.equal(ref.mapInteractionLinks[id].trainerId,c.id);assert.equal(ref.mapInteractionLinks[id].johtoFinaleReference,true);
 assert.equal(Q.regionalInteractionCandidate(card,ref).trainer.id,c.id);
 for(const dir of [directory,alias]){
  const group=groupFor(dir,c),label=dir.names[c.section];
  assert.equal(V.johtoFinaleReferenceScope('Johto',c.section,group,label,m,dir,Q.johtoFinaleMapReference),c.area);
  assert.equal(V.markerReferenceArea('Johto',c.section,group,label,m,dir,Q.johtoFinaleMapReference),c.area);
  assert.equal(V.johtoFinaleReferenceScope('Kanto',c.section,group,label,m,dir,Q.johtoFinaleMapReference),null);
  assert.equal(V.johtoFinaleReferenceScope('Johto',c.section,group,'wrong',m,dir,Q.johtoFinaleMapReference),null);
  assert.equal(V.johtoFinaleReferenceScope('Johto',c.section,group,label,m,{...dir,groups:{...dir.groups,Wrong:[c.section]}},Q.johtoFinaleMapReference),null);
  assert.equal(V.johtoFinaleReferenceScope('Johto',c.section,group,label,m,{...dir,unit:1},Q.johtoFinaleMapReference),null);
  assert.equal(V.johtoFinaleReferenceScope('Johto',c.section,group,label,{...m,flag:m.flag+1},dir,Q.johtoFinaleMapReference),null);
 }
 for(const field of ['graphics','script','x','z','movement','flag','role','key']){
  const bad={...raw,[field]:typeof raw[field]==='number'?raw[field]+1:'wrong'};
  assert.equal(R.regionalMarkerAnnotation('IPKE',c.section,bad),bad,field);
  assert.equal(Q.regionalInteractionCandidate({...card,[field]:bad[field]},ref),null,field);
 }
 for(const bad of [{referenceTrainer:false},{referenceMapOnly:false},{referenceJohtoFinale:false},{johtoFinaleScope:false},{nativeMarkerType:'coordinate'},{referenceArea:'Other'},{referenceLabel:'Other'},{referenceSource:'https://example.test'},{nativeTrainerName:c.name}])assert.equal(Q.regionalInteractionCandidate({...card,...bad},ref),null);
 for(const bad of [{region:'Kanto'},{requestedArea:'Pokémon League'},{source:{url:'https://example.test'}},{trainers:ref.trainers.map(t=>t.id===c.id?{...t,name:'Other'}:t)}])assert.equal(Q.regionalInteractionCandidate(card,{...ref,...bad}),null);
 assert.equal(Q.regionalInteractionCandidate(card,{...ref,mapInteractionLinks:{...ref.mapInteractionLinks,[id]:{...ref.mapInteractionLinks[id],johtoFinaleReference:false}}}),null);
});
