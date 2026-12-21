const test=require('node:test'),a=require('node:assert/strict');
const ref=require('../reference/hoenn-first-story-league.json');
const city=require('../routes/hoenn-ever-grande-city.json');
const road=require('../routes/hoenn-victory-road.json');
test('Hoenn League reference separates the five ordered observations from the outdoor and cave area identities',()=>{
 a.equal(ref.scope,'first-story-only');
 a.equal(ref.place.approachAreaId,city.id);
 a.equal(ref.place.throughAreaId,road.id);
 for(const route of [city,road])a.ok(route.connections.some(x=>x.name===ref.place.label.replace(' (Hoenn)','')));
 const league=require('../routes/hoenn-pokemon-league.json');
 a.equal(ref.place.canonicalLeagueAreaId,league.id);
 a.equal(league.name,ref.place.label.replace(' (Hoenn)',''));
 a.equal(league.map.coordinates,null);
 a.deepEqual(league.trainers,[]);
 a.deepEqual(ref.observedSequence.map(x=>[x.observedPosition,x.referenceKey,x.role]),[[1,'sidney','elite-four'],[2,'phoebe','elite-four'],[3,'glacia','elite-four'],[4,'drake','elite-four'],[5,'wallace','champion']]);
 a.equal(ref.observedSequence[4].observedSpeciesUnordered.length,6);
 a.equal(new Set(ref.observedSequence[4].observedSpeciesUnordered).size,6);
 a.ok(ref.observedSequence.slice(0,4).every(x=>x.teamCoverage!=='six-species-cross-checked'));
});
test('Hoenn League references cannot stand in for observed reset or completion evidence',()=>{
 const q=ref.progression;
 a.equal(q.runtimePolicy,'reference-only-until-reviewed');
 a.equal(q.entryBadges.value,8);
 a.equal(q.loss.status,'wiki-listed-not-independently-reproduced-in-hoenn');
 a.equal(q.voluntaryExit.status,'unverified');
 a.equal(q.disconnect.status,'unverified');
 a.equal(q.completion.exactPostBattleEvidence,null);
 a.deepEqual(q.dialogueMappings,[]);
 for(const row of [ref.place,...ref.observedSequence,q.entryBadges,q.observedOrder,q.loss,q.completion]){
  a.ok(row.sourceIds.length);
  a.ok(row.sourceIds.every(id=>ref.sources[id]?.url.startsWith('https://')));
 }
});
