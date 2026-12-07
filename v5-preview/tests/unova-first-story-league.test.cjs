const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../reference/unova-first-story-league.json');
const C=require('../reference/challenge-reference.json');
const approach=require('../routes/unova-victory-road.json');
const league=require('../routes/unova-pokemon-league.json');
const castle=require('../routes/unova-n-s-castle.json');

test('four canonical League opponents lead to the separate Castle, not story completion',()=>{
 assert.equal(P.runtimeEnabled,false);
 assert.deepEqual(P.areas,{approach:approach.id,league:league.id,castle:castle.id});
 assert.equal(new Set(Object.values(P.areas)).size,3);
 assert.equal(P.eliteFour.areaId,league.id);
 assert.deepEqual(new Set(P.eliteFour.npcIds),new Set(league.trainers.filter(t=>!t.postStoryOnly).map(t=>t.id)));
 assert.equal(P.eliteFour.npcIds.length,4);
 const alder=league.trainers.find(t=>t.id==='npc:unova:pokemon-league:champion-alder');assert.ok(alder?.postStoryOnly);assert.equal(alder.team.length,0);assert.ok(!P.eliteFour.npcIds.includes(alder.id));
 assert.equal(P.eliteFour.objective,'win-all-four');
 assert.equal(P.eliteFour.order.imposedByReference,false);
 assert.equal(P.eliteFour.castleAccessAfterClear.completesStory,false);
});

test('official temporary catch, N, and Ghetsis are distinct ordered checkpoints',()=>{
 const [capture,n,g]=P.castleStory;
 assert.equal(capture.id,C.objectives.find(o=>o.kind==='temporary-capture'&&o.areaId===castle.id).id);
 assert.equal(capture.speciesId,644);
 assert.equal(capture.kind,'temporary-capture');
 assert.equal(capture.permanentlyRetained,false);
 assert.equal(capture.reclaimable,false);
 assert.deepEqual(capture.credit,{permanentOwned:false,challengeCollection:false,ranked:false});
 assert.equal(P.castleStory.every(o=>o.areaId===castle.id&&o.required),true);
 assert.deepEqual([n.npcId,g.npcId],castle.trainers.map(t=>t.id));
 assert.deepEqual(n.requires,[capture.id]);
 assert.deepEqual(g.requires,[n.id]);
 assert.equal(P.notFirstStoryObjective.alderBattle,true);
 assert.equal(P.notFirstStoryObjective.lastBattle,g.id);
 assert.equal(P.notFirstStoryObjective.completionFlagOrDialogueId,null);
});

test('Castle return help is official without guessing League resets or map tiles',()=>{
 assert.equal(P.captureRules.masterBallAllowed,false);
 assert.equal(P.captureRules.catchRateIncreased,true);
 assert.equal(P.captureRules.exactCatchRate,null);
 const r=P.returnAfterCastleLossOrExit;
 assert.equal(r.entryAreaId,league.id);
 assert.equal(r.status,'officially-documented');
 for(const key of ['freshEliteFourClearRequired','resumeRoom','restoresIndividualBattleCredit','exactTile'])assert.equal(r[key],null);
 assert.match(r.service,/Team Plasma Grunt/);
 for(const o of [...P.castleStory,P.eliteFour.order,P.eliteFour.castleAccessAfterClear,P.captureRules,r,P.notFirstStoryObjective]){
  assert.ok(o.sourceIds.length);
  for(const id of o.sourceIds)assert.match(P.sources[id].url,/^https:\/\//);
 }
});
