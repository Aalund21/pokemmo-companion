'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs');
const {cases,markers,directory,card}=require('./paired-trainer-scene-fixtures.cjs');
const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
const scope=(dir,c,ms,g,ref)=>V.pairedTrainerSceneScope(dir,c.region,c.section,ms,g,ref,Q.pairedTrainerScene,Q.guideRoomMatch);
test('independent census covers 35 unique canonical joint encounters and 70 annotated actors',()=>{
 assert.equal(cases.length,35);assert.equal(new Set(cases.map(c=>c.id)).size,35);
 assert.deepEqual(Object.fromEntries(['Kanto','Johto','Hoenn','Sinnoh'].map(r=>[r,cases.filter(c=>c.region===r).length])),{Kanto:10,Johto:4,Hoenn:16,Sinnoh:5});
 assert.equal(cases.reduce((n,c)=>n+c.actors.length,0),70);
});
for(const c of cases)test(c.name+' both original appearances resolve the same canonical battle and strict card',()=>{
 const ref=lookup(c.area,c.region),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([c.route,'trainers',c.id])),dir=directory(c),ms=markers(c);
 assert.ok(goal,c.id);
 assert.deepEqual(Q.guideObjectiveDescriptor(ref,JSON.stringify([c.route,'rooms',c.id])),goal);
 const hit=scope(dir,c,ms,goal,ref);
 assert.ok(hit,c.id);assert.equal(hit.actors.length,2);assert.equal(hit.actors[0].referenceCandidate,true);assert.equal(hit.actors[1].referenceCandidate,true);
 assert.deepEqual(hit.actors.map(a=>a.key),c.actors.map(a=>a.raw.key));
 const row=ref.trainers.find(t=>t.id===c.id);assert.deepEqual(row.team.map(p=>p.level),c.levelSequence);
 for(const a of hit.actors){
  const m=card(c,hit,a),match=Q.pairedTrainerSceneCandidate(m,ref);
  assert.ok(match,c.id);assert.equal(match.trainer,row);assert.equal(match.trainer.name,c.name);assert.deepEqual(match.trainer.team.map(p=>p.level),c.levelSequence);
  // Same exact canonical Map interaction (including existing rewards).
  assert.deepEqual(match,Q.regionalInteractionCandidate({...a,type:'regional',sectionId:c.section},ref));
  for(const bad of [{pairedGuideScope:false},{sectionId:'wrong'},{key:'wrong'},{graphics:999},{x:999},{script:999},{referenceLabel:'wrong'},{referenceSource:'https://example.test'},{referenceTrainer:false},{referenceMapOnly:!a.referenceMapOnly},{referenceGift:true},{pairedGuideRoom:{...goal,id:'wrong'}},{pairedGuideActors:[a]}])assert.equal(Q.pairedTrainerSceneCandidate({...m,...bad},ref),null,JSON.stringify(bad));
  for(const bad of [{region:'Unova'},{area:'wrong'},{requestedArea:'wrong'},{routeId:'wrong'},{trainers:[]},{trainers:[...ref.trainers,row]},{trainers:ref.trainers.map(t=>t.id===c.id?{...t,identityUnknown:true}:t)}])assert.equal(Q.pairedTrainerSceneCandidate(m,{...ref,...bad}),null,JSON.stringify(bad));
  for(const link of c.links){
   for(const update of [{trainerId:'wrong'},{source:'https://example.test'},{script:999},{name:'wrong'},{evidence:'wrong'}])assert.equal(Q.pairedTrainerSceneCandidate(m,{...ref,mapInteractionLinks:{...ref.mapInteractionLinks,[link.key]:{...ref.mapInteractionLinks[link.key],...update}}}),null,JSON.stringify(update));
   const links={...ref.mapInteractionLinks};delete links[link.key];assert.equal(Q.pairedTrainerSceneCandidate(m,{...ref,mapInteractionLinks:links}),null);
  }
 }
 for(const a of hit.actors){
  const other=hit.actors.find(x=>x!==a);
  for(const bad of [[other],[a,a,other],[{...a,script:999},other],[{...a,nativeTrainerName:'wrong'},other],[{...a,nativeTrainerClass:'wrong'},other],[{...a,referenceSource:'https://example.test'},other],[{...a,referenceTrainer:false},other]])assert.equal(scope(dir,c,bad,goal,ref),null,c.id);
 }
 for(const bad of [{...dir,unit:dir.unit===1?32:1},{...dir,names:{...dir.names,[c.section]:'wrong'}},{...dir,names:{...dir.names,extra:c.label}},{...dir,groups:{...dir.groups,Wrong:[c.section]}},{...dir,groups:{...dir.groups,[c.group]:[c.section,c.section]}}])assert.equal(scope(bad,c,ms,goal,ref),null,c.id);
 if(goal.pairLabelSections){const other=goal.pairLabelSections.split('|').find(x=>x!==c.section),names={...dir.names};delete names[other];assert.equal(scope({...dir,names},c,ms,goal,ref),null);}
 assert.equal(scope(dir,c,ms,null,ref),null);
 const invalidActor=c.actors.find(a=>a.raw.trainerId!==undefined);
 if(invalidActor){const raw={...invalidActor.raw,trainerId:0};assert.equal(R.regionalMarkerAnnotation(c.code,c.section,raw).referenceCandidate,undefined);}
 const other=cases.find(x=>x!==c&&x.code===c.code&&x.section===c.section);
 if(other){const g=Q.guideObjectiveDescriptor(ref,JSON.stringify([other.route,'trainers',other.id]));assert.equal(scope(dir,c,hit.actors,g,ref),null);}
});
