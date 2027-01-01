'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test'),fs=require('node:fs'),Q=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),P=require('../v5-puzzle-references.js'),Ref=require('../reference/challenge-reference.json'),{generatedFixture}=require('./unova-nacrene-gym-fixtures.cjs');
const raw=fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'),r=JSON.parse(raw.trim().replace(/^const V5Routes=/,'').replace(/;$/,'')).find(r=>r.id==='unova:nacrene-city'),lookup=require('../beta-npc-references.cjs').createReferenceIndex(raw),ref=lookup(r.name,r.region);
const d=(kind,id)=>Q.guideObjectiveDescriptor(ref,JSON.stringify([r.id,kind,id]));
const prior=d('trainers','npc:unova:nacrene-city:n'),goal=d('trainers','npc:unova:nacrene-city:gym-leader-lenora'),roles={museum:d('npcs','interaction:unova:nacrene-city:fossil-restorer'),library:d('npcs','interaction:unova:nacrene-city:gym-guide-water')};
const route=c=>Q.nacreneGymDoors(c,goal,prior,roles);
test('historical Nacrene bookshelf order appears in both actual story and manual puzzle references, not a tile solution',()=>{
 const note=Ref.storyReviewCandidates.find(x=>x.id==='nacrene-basic-badge'),check=P.reference('unova:nacrene-city');
 const source=Ref.sources['unova-nacrene-bookshelves-2018'];
 assert(source.url.includes('76529'));assert(note.sourceIds.includes('unova-nacrene-bookshelves-2018'));
 assert.match(note.note,/lower-left → middle-left → upper-left → lower-right → middle-right/);
 assert.match(check.checkpoint.steps.join(' '),/lower-left, middle-left, upper-left, lower-right, then middle-right/);
 assert.match(note.note,/battle trainers when prompted/);assert.match(note.note,/once the puzzle opens the stairs/);
 assert.equal(check.checkpoint.gameplayVerified,false);assert.equal(check.solutionVerified,false);assert.equal(check.routable,false);
 assert.equal(C.guideActionOptions(r).filter(x=>x.key.includes('nacrene-basic-badge')).length,1);
});
test('exact previously reviewed Museum doorway and source staircase identities can guide a synthetic entrance sequence',async()=>{
 const c=await generatedFixture(),g=route(c);assert(g);
 assert.equal(g.entry.marker.key,'16:11');assert.equal(g.entry.marker.x,36.5/32);
 assert.equal(g.library.marker.key,'17:99');assert.equal(g.stairs.marker.key,'18:1');
 assert.equal(g.basement.back.key,'19:0');assert.equal(g.basement.marker.key,'19:actor:0');
 assert.match(g.stairs.note,/only after the bookshelf puzzle/);
 const walk=g.basement.view.referenceWalks.find(w=>[w.from,w.to].includes('19:0')&&[w.from,w.to].includes('19:actor:0'));
 assert(walk);assert.equal(walk.points.length,5);
});
test('unknown N prior, competing entrance, altered role or target fail closed',async()=>{
 const c=await generatedFixture();
 for(const p of [null,{...prior,key:'16:99'},{...prior,id:'npc:unova:nacrene-city:dye'}])assert.equal(Q.nacreneGymDoors(c,goal,p,roles),null);
 for(const t of [{...goal,section:'18'},{...goal,script:3},{...goal,id:'npc:unova:nacrene-city:n'}])assert.equal(Q.nacreneGymDoors(c,t,prior,roles),null);
 for(const mutate of [
  d=>d.nativeWarps.records['17:0'].anchor=[0,0,12,28],
  d=>d.nativeWarps.records['17:0'].width=1,
  d=>d.nativeWarps.records['16:11'].conditional=true,
  d=>d.nativeWarps.records['16:98']={...d.nativeWarps.records['16:11'],id:98},
  d=>d.nativeEntities.records['19:actor:0'].script=99
 ])assert.equal(route(await generatedFixture(mutate)),null,mutate.toString());
});
test('missing north door or ambiguous library/stair evidence never creates a guessed route',async()=>{
 for(const mutate of [
  d=>delete d.nativeWarps.records['17:99'],
  d=>d.nativeWarps.records['17:99'].anchor=[0,0,15,30],
  d=>d.nativeWarps.records['17:98']={...d.nativeWarps.records['17:99'],id:98}
 ]){const g=route(await generatedFixture(mutate));assert(g?.entry);assert.equal(g.library,null);}
 for(const mutate of [
  d=>delete d.nativeWarps.records['18:1'],
  d=>d.nativeWarps.records['18:1'].conditional=true,
  d=>{d.nativeWarps.records['18:98']={...d.nativeWarps.records['18:1'],id:98};delete d.nativeWarps.records['18:1'];d.nativeWarps.records['19:0'].target_warp=98;},
  d=>d.nativeEntities.records['18:actor:1'].script=99
 ]){const g=route(await generatedFixture(mutate));assert(g?.entry);assert.equal(g.stairs,null);assert.equal(g.basement.back,null);}
 const c=await generatedFixture(),bad=structuredClone(c);bad.areas[0].views.find(v=>v.zone===18).cells=[];assert.equal(route(bad).stairs,null);
});

test('exact source-width library portals may show only the preceding rooms when basement art is absent',async()=>{
 const setup=d=>{
  const w=(zone,id,target_zone,target_warp,anchor,width,height)=>({zone,id,target_zone,target_warp,anchor,width,height,conditional:false,reciprocal:true});
  delete d.nativeWarps.records['17:99'];delete d.nativeWarps.records['18:99'];
  Object.assign(d.nativeWarps.records,{'17:1':w(17,1,18,0,[0,0,11,2],3,1),'18:0':w(18,0,17,1,[0,0,8,30],3,1),'18:1':w(18,1,19,0,[0,0,12,9],1,1),'19:0':w(19,0,18,1,[0,0,4,19],1,1)});
  delete d.interiorArtwork.zones[19];
  const ids=[9*32+11,...Array.from({length:21},(_,i)=>(9+i)*32+10)],points=Object.fromEntries(ids.map(x=>[x,0])),edges=ids.slice(1).map((x,i)=>[ids[i],x]);
  d.interiorNavigation.zones[18]={cells:{'0_0':18},seams:[]};d.interiorNavigation.models[18]={points,edges};
 };
 const c=await generatedFixture(setup),g=route(c);assert(g?.entry);assert.equal(g.library.marker.key,'17:1');assert.equal(g.stairs.marker.key,'18:1');assert.equal(g.stairs.entry.key,'18:0');assert.equal(g.stairs.marker.destination,undefined);assert.equal(g.basement,null);assert.match(g.stairs.note,/Basement artwork is unavailable/);
 assert.equal(g.stairs.view.referenceWalks.filter(w=>w.candidateApproach===true&&[w.from,w.to].includes('18:0')&&[w.from,w.to].includes('18:1')).length,1);
 for(const mutate of [d=>d.nativeWarps.records['17:1'].height=2,d=>d.nativeWarps.records['19:0'].reciprocal=false,d=>d.nativeWarps.records['18:1'].anchor=[0,0,13,9]])assert.equal(route(await generatedFixture(d=>{setup(d);mutate(d)})),null);
});
