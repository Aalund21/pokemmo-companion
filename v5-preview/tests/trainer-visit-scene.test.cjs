'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),{cases,markers,directory,card}=require('./trainer-visit-scene-fixtures.cjs');
const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
for(const c of cases)test(c.id+' contextualizes separate canonical battles without new positions',()=>{
 const ref=lookup(c.area,c.region),g=Q.guideObjectiveDescriptor(ref,JSON.stringify([c.route,'trainers',c.id])),ms=markers(c),dir=directory(c);
 const scope=(d=dir,m=ms,goal=g,r=ref)=>V.trainerVisitSceneScope(d,c.region,c.section,m,goal,r,Q.trainerVisitScene,Q.guideRoomMatch);
 const hit=scope();assert.ok(hit);assert.equal(hit.actor,ms[0]);
 const m=card(c,hit),match=Q.trainerVisitSceneCandidate(m,ref);
 assert.deepEqual(match,Q.regionalInteractionCandidate({...ms[0],type:'regional',sectionId:c.section},ref));
 const rows=match.trainerPhases||match.trainerSequence;assert.deepEqual(rows.map(t=>t.name),c.names);assert.deepEqual(match.gifts,[]);
 assert.equal(Q.guideObjectiveMarker(g,c.section,ms),null);
 if(c.region==='Kanto'){assert.equal(match.trainerSequence,undefined);assert.deepEqual(rows.map(t=>t.teamVariants.length),[3,3]);assert.deepEqual(rows.map(t=>t.teamVariants[0].team.length),[2,6]);}
 else {assert.equal(match.trainerPhases,undefined);assert.deepEqual(rows.map(t=>t.team.map(p=>p.species)),[['Taillow','Zigzagoon'],['Roselia'],['Numel','Marill','Shroomish'],['Meditite']]);}
 for(const a of [{x:99},{graphics:99},{script:0},{referenceTrainer:false},{referenceSource:'wrong'},{referenceEvidence:'wrong'},{referenceGift:true},{key:'other'},{referenceMapOnly:!ms[0].referenceMapOnly}])assert.equal(scope(dir,[{...ms[0],...a}]),null,JSON.stringify(a));
 assert.equal(scope(dir,[]),null);assert.equal(scope(dir,[ms[0],ms[0]]),null);assert.equal(scope({...dir,unit:32}),null);assert.equal(scope({...dir,names:{...dir.names,extra:c.area}}),null);assert.equal(scope(dir,ms,{...g,id:'wrong'}),null);
 for(const r of [{...ref,requestedArea:'other'},{...ref,trainers:ref.trainers.filter(t=>t.id!==rows.at(-1).id)},{...ref,trainers:[...ref.trainers,rows.at(-1)]},{...ref,trainers:ref.trainers.map(t=>t.id===rows.at(-1).id?{...t,reportedUnavailable:true}:t)},{...ref,mapInteractionLinks:{...ref.mapInteractionLinks,'other:key':{trainerId:rows.at(-1).id}}}])assert.equal(scope(dir,ms,g,r),null);
 const key=c.section+':object0',link=ref.mapInteractionLinks[key];
 for(const a of [{source:'wrong'},{trainerPhaseId:'wrong'},{trainerSequenceId:'wrong'},{giftIds:['wrong']},{evidence:'wrong'}])assert.equal(scope(dir,ms,g,{...ref,mapInteractionLinks:{...ref.mapInteractionLinks,[key]:{...link,...a}}}),null,JSON.stringify(a));
 assert.equal(Q.trainerVisitSceneCandidate({...m,visitGuideScope:false},ref),null);
 assert.equal(Q.trainerVisitSceneCandidate({...m,x:99},ref),null);
 assert.equal(Q.trainerVisitSceneCandidate({...m,visitGuideActors:[]},ref),null);
});
