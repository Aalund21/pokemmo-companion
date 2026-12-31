'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-challenge.js'),V=require('../v5-incremental-map-viewer.js'),{cases,fixture}=require('./guide-arrival-expansion-fixtures.cjs');
for(const c of cases)test('reviewed arrival: '+c.fromArea+' → '+c.toArea+' ('+c.goals.length+' exact objective references)',async()=>{
 for(const objective of c.goals){
  const f=fixture(c,objective),{args,source,dest,key,goal,arrival,sections,directory,actor,mark}=f;
  assert.equal(C.guideMapStepKey(source,{handoff:dest}),key);
  assert.equal(C.guideMapArrivalHint({id:'r',startedAt:1},source,dest,key,2)?.key,key);
  assert.equal(C.guideMapArrivalHint({id:'r',startedAt:1},{...source,connections:source.connections.map(x=>x.name===dest.name?{...x,requires:['Surf']}:x)},dest,key,2),null);
  const candidate=V.guideArrivalCandidate(c.region,c.fromArea,arrival.id,goal);assert(candidate&&candidate.strictNative===true);assert.equal(candidate.to,c.to);
  const plan=await V.planGuideArrivalConnection(args);assert.equal(plan?.from,c.from,objective.join(':'));assert.equal(plan?.to,c.to);assert.equal(plan?.fromArea,c.fromArea);
  const points=V.guideReferenceWalk(sections[c.to],32,arrival.reciprocal,f.target,{portalEndpoints:true});assert(points?.length>1);
  // Exact source and destination must both match the pinned directory and terrain.
  const badDirectory={...directory,names:{...directory.names,[c.to]:'Wrong floor'}};
  assert.equal(await V.planGuideArrivalConnection({...args,directory:badDirectory}),null);
  assert.equal(await V.planGuideArrivalConnection({...args,directory:{...directory,unit:1}}),null);
  assert.equal(await V.planGuideArrivalConnection({...args,release:'bad'}),null);
  assert.equal(await V.planGuideArrivalConnection({...args,targets:{...args.targets,prior:goal}}),null);
  const sourceSection=sections[c.from],destSection=sections[c.to];
  for(const bad of [{...sourceSection,complete_terrain:false},{...sourceSection,markers:[{...arrival.goal,conditional:true}]},{...sourceSection,markers:[arrival.goal,{...arrival.goal,key:'other-door'}]}]){
   sections[c.from]=bad;assert.equal(await V.planGuideArrivalConnection(args),null);
  }
  sections[c.from]=sourceSection;
  for(const bad of [{...destSection,complete_terrain:false},{...destSection,walkGrid:Buffer.alloc(Buffer.from(destSection.walkGrid,'base64').length,0).toString('base64')},{...destSection,markers:[{...arrival.reciprocal,arrival:[-1,-1]},f.target]},{...destSection,markers:[arrival.reciprocal,{...f.target,script:'wrong'}]}]){
   sections[c.to]=bad;assert.equal(await V.planGuideArrivalConnection(args),null);
  }
  if(actor)for(const target of [mark({movement:3}),mark({nativeRecordedFacing:'west'}),mark({nativeFacingMode:'moving'}),{...f.target,nativeInitialFacing:'invalid'},{...f.target,movement:16},{...f.target,movement:'15'},{...f.target,nativeRecordedFacing:'north'}]){
   sections[c.to]={...destSection,markers:[arrival.reciprocal,target]};assert.equal(await V.planGuideArrivalConnection(args),null);
  }
  sections[c.to]=destSection;assert(await V.planGuideArrivalConnection(args));
 }
});
test('no new arrival from a moving story actor or field-gated optional pickup',()=>{
 const excluded=[['johto:route-31','johto:violet-city','items','ne-candy'],['johto:slowpoke-well','johto:azalea-town','trainers','npc:johto:azalea-town:silver'],['sinnoh:route-208','sinnoh:mt-coronet','items','1f-1-dawn-stone-4'],['sinnoh:mt-coronet','sinnoh:route-208','items','carbos']];
 for(const [src,dst,kind,id] of excluded){const c=cases.find(x=>x.src===src&&x.dst===dst);assert(c);assert.equal(V.guideArrivalCandidate(c.region,c.fromArea,'handoff:'+dst,{region:c.region,area:c.toArea,section:c.to,kind,id}),null);}
});
