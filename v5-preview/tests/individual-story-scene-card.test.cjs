'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('../beta-map-content-links.cjs');
const {cases,rawActor,directory}=require('./individual-story-scene-card-fixtures.cjs');
const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
for(const c of cases)test(c.room+' exact individual trainer preview retains canonical roster',()=>{
 const ref=lookup(c.cardArea,c.region),roomRef=lookup(c.area,c.region),goal=Q.guideObjectiveDescriptor(roomRef,JSON.stringify([c.route,'rooms',c.room]));
 const raw=rawActor(c),m=R.regionalMarkerAnnotation(c.code,c.section,raw),dir=directory(c);
 const view=V.individualStorySceneScope(dir,c.region,c.section,[m],goal,Q.individualStoryScene,Q.guideRoomMatch);
 assert.ok(view,c.room);assert.equal(view.cardArea,c.cardArea);assert.equal(view.spec.trainerId,c.id);
 if(c.area===c.cardArea)assert.equal(V.individualStorySceneScope(dir,c.region,c.section,[m],null,Q.individualStoryScene,Q.guideRoomMatch),null);
 else assert.ok(V.individualStorySceneScope(dir,c.region,c.section,[m],null,Q.individualStoryScene,Q.guideRoomMatch));
 const card={...m,type:'regional',nativeMarkerType:'object',sectionId:c.section,sceneTrainerScope:true,sceneTrainerKey:c.route+'|'+c.room};
 const match=Q.individualStorySceneCandidate(card,ref);assert.ok(match);assert.equal(match.trainer.id,c.id);assert.deepEqual(match.trainer.team.map(p=>p.level),c.levels);
 if(c.starters){assert.deepEqual(match.trainer.teamVariants.map(v=>v.starter),c.starters);assert.deepEqual(match.trainer.teamVariants.map(v=>v.team.at(-1).species),c.finalSpecies)}
 const row=ref.trainers.find(t=>t.id===c.id);
 for(const bad of [{sceneTrainerScope:false},{sceneTrainerKey:'wrong'},{sectionId:'999'},{nativeMarkerType:'coordinate'},{x:999},{graphics:999},{script:99},{role:'Other'},{nativeItemName:'Potion'}])assert.equal(Q.individualStorySceneCandidate({...card,...bad},ref),null,JSON.stringify(bad));
 for(const bad of [{region:'Unova'},{area:'wrong'},{requestedArea:'wrong'},{routeId:'wrong'},{source:{url:'https://example.test'}},{trainers:ref.trainers.filter(t=>t.id!==c.id)},{trainers:[...ref.trainers,row]},{trainers:ref.trainers.map(t=>t.id===c.id?{...t,rematchListed:true}:t)}])assert.equal(Q.individualStorySceneCandidate(card,{...ref,...bad}),null,JSON.stringify(bad));
 if(c.starters)assert.equal(Q.individualStorySceneCandidate(card,{...ref,trainers:ref.trainers.map(t=>t.id===c.id?{...t,teamVariants:[t.teamVariants[0],t.teamVariants[0],t.teamVariants[2]]}:t)}),null);
 for(const bad of [[m,m],[{...m,x:999}],[{...m,script:999}]])assert.equal(Q.individualStoryScene(c.region,c.section,bad,goal),null);
 for(const bad of [{...dir,unit:dir.unit===1?32:1},{...dir,names:{...dir.names,[c.section]:'Wrong'}},{...dir,groups:{...dir.groups,Wrong:[c.section]}},{...dir,groups:{...dir.groups,[c.area]:[c.section,c.section]}}])assert.equal(V.individualStorySceneScope(bad,c.region,c.section,[m],goal,Q.individualStoryScene,Q.guideRoomMatch),null);
 if(c.area!==c.cardArea){
  assert.equal(Q.individualStorySceneCandidate({...card,flag:61},ref),null);
  assert.equal(Q.individualStorySceneCandidate({...card,movement:9},ref),null);
  assert.equal(Q.individualStorySceneCandidate(card,roomRef),null);
  assert.equal(Q.individualStorySceneCandidate({...card,referenceCandidate:true},ref),null);
  assert.equal(Q.individualStorySceneCandidate(card,{...ref,mapInteractionLinks:{bad:{trainerId:c.id}}}),null);
 }else{
  assert.equal(Q.individualStorySceneCandidate({...card,referenceSource:'https://example.test'},ref),null);
  assert.equal(Q.individualStorySceneCandidate({...card,referenceMapOnly:false},ref),null);
  assert.equal(Q.individualStorySceneCandidate(card,{...ref,mapInteractionLinks:{...ref.mapInteractionLinks,[c.section+':'+m.key]:{...ref.mapInteractionLinks[c.section+':'+m.key],trainerId:'other'}}}),null);
 }
});
