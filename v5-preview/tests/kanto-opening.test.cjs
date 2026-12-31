'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),V=require('../v5-incremental-map-viewer.js'),Q=require('../v5-map-npc-card.js'),{fixture,mutate}=require('./kanto-opening-fixtures.cjs');
const plan=f=>V.planKantoStarterOpening(f);
test('fresh Pallet opening begins upstairs, marks the single original stairs and uses the exact center doorway',async()=>{
 const f=fixture(),j=await plan(f);assert.ok(j?.entranceCorridor);assert.deepEqual(j.rooms.map(r=>r.section),['4_1','4_0','3_0']);assert.equal(j.rooms[0].openingStartCue,true);assert.equal(j.rooms[0].walkSupported,false);assert.equal(j.rooms[0].exit.key,'w0');assert.equal(j.rooms[0].exit.target_warp,2);assert.equal(j.rooms[1].entry.key,'w2');assert.equal(j.rooms[1].exit.key,'w1');assert.equal(j.rooms[1].walkSupported,true);assert.equal(j.rooms[2].openingOutdoor,true);assert.equal(j.rooms[2].walkSupported,false);assert.equal(j.rooms[2].exit,null);
 assert.equal(V.guideJourneyRoom(j,'4_1',null,true,Q.guideWarpMarker),j.rooms[0]);assert.equal(V.guideJourneyRoom(j,'4_0',null,false,Q.guideWarpMarker),null);
 assert.equal(V.guideJourneyRoom(j,'4_0',{from:'4_1',marker:f.sections['4_1'].markers[0]},false,Q.guideWarpMarker),j.rooms[1]);
});
test('opening cannot be reused for prior progress, unrelated objective, lookup or ambiguous directory',async()=>{
 for(const changes of [{kantoOpening:false},{hasPrior:true},{prior:fixture().goal},{arrival:{id:'return'}},{navigationArrival:'Route 1'},{originArea:'Viridian City'},{leagueEntry:true},{lookupOnly:true},{goal:{...fixture().goal,id:'other'}}]){const f=fixture();Object.assign(f.targets,changes);assert.equal(await plan(f),null,JSON.stringify(changes));}
 assert.equal(await plan(mutate(fixture(),'wrong-group')),null);
});
test('missing, stale or ambiguous staircase proof retains the first floor without fake pin or walking path',async()=>{
 for(const mode of ['stale-stairs','ambiguous-stairs','missing-1f']){const j=await plan(mutate(fixture(),mode));assert.equal(j.rooms.length,1,mode);assert.equal(j.from,'4_1');assert.equal(j.rooms[0].openingUnavailable,true);assert.equal(j.rooms[0].exit,null);assert.equal(j.rooms[0].walkSupported,false);}
});
test('stale home doorway retains downstairs; missing collision data marks doorway but draws no walk',async()=>{
 const j=await plan(mutate(fixture(),'stale-door'));assert.deepEqual(j.rooms.map(r=>r.section),['4_1','4_0']);assert.equal(j.rooms[1].exit,null);assert.equal(j.rooms[1].openingUnavailable,true);
 const noGrid=await plan(mutate(fixture(),'no-downstairs-grid'));assert.equal(noGrid.rooms[1].walkSupported,false);assert.equal(noGrid.rooms[1].storyPortalCue,true);assert.equal(noGrid.rooms[1].exit.key,'w1');
});
test('north-grass trigger reference uses original covered tiles, not Oak staging position or scripted escort',()=>{
 const f=fixture(),s=f.sections['3_0'],proof=V.kantoOpeningTriggerProof(s,f.goal,f.matcher);assert.deepEqual(proof.tiles,[[12,1],[13,1]]);assert.equal(proof.actor,f.actor);
 const path=V.kantoOpeningTriggerWalk(s,s.markers[0],proof);assert.ok(path?.length>1);assert.ok(path[0][0]===6.5||path[0][1]===7.5);assert.ok([12.5,13.5].includes(path.at(-1)[0]));assert.equal(path.at(-1)[1],1.5);assert.ok(!path.some(([x,z])=>x===10.5&&z===8.5));
 assert.equal(V.kantoOpeningTriggerWalk(s,{...s.markers[0],conditional:true},proof),null);
});
test('no false trigger, walk or actor from duplicate/stale proof, blocked destination or absent grid',()=>{
 for(const mode of ['blocked-trigger','stale-oak','duplicate-oak']){const f=mutate(fixture(),mode);assert.equal(V.kantoOpeningTriggerProof(f.sections['3_0'],f.goal,f.matcher),null,mode);}
 for(const mode of ['no-outdoor-grid','blocked-walk']){const f=mutate(fixture(),mode),s=f.sections['3_0'],p=V.kantoOpeningTriggerProof(s,f.goal,f.matcher);assert.ok(p,mode);assert.equal(V.kantoOpeningTriggerWalk(s,s.markers[0],p),null,mode);}
});
