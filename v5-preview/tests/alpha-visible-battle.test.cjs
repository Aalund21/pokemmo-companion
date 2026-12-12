const test=require('node:test'),assert=require('node:assert/strict'),B=require('../v5-battle-text.js');
const moves=[{id:188,name:'Sludge Bomb'},{id:417,name:'Nasty Plot'},{id:57,name:'Surf'}];
test('visible Alpha battle lines recognize exact opponent moves without private chat',()=>{
 const line='[10:37:20 AM] [Battle] The wild Alpha Crobat used Sludge Bomb!';
 const q=B.alphaEncounterCandidate(line,'Crobat','ExamplePlayer',moves);
 assert.deepEqual(q,{kind:'move',moveId:188,clockSeconds:38240,confirmed:false});
 assert.equal(B.alphaEncounterCandidate(line,'Golbat','ExamplePlayer',moves),null);
 assert.equal(B.alphaEncounterCandidate(line.replace('[Battle]','[Global][EN]'),'Crobat','ExamplePlayer',moves),null);
 assert.equal(B.alphaEncounterCandidate('[10:37:23 AM] [Battle] Samurott used Surf!','Crobat','ExamplePlayer',moves),null);
 assert.equal(B.alphaEncounterCandidate('[10:38:18 AM] [Battle] The wild Alpha Crobat used Nasty Plot!','Crobat','ExamplePlayer',moves).moveId,417);
});
test('wild might, exact five-stat rise and ordinary stat wording are recognized',()=>{
 assert.equal(B.parse('The Alpha Crobat is filled with wild might!',moves).kind,'alpha-wild-might');
 assert.deepEqual(B.parse("The wild Alpha Crobat's Attack, Defense, Sp. Attack, Sp. Defense, and Speed rose!",moves).stats,['atk','def','spa','spd','spe']);
 assert.equal(B.parse("The wild Alpha Crobat's Special Attack rose sharply!",moves).wording,'rose sharply');
 assert.equal(B.parse('Oh, no! The Pokémon broke free!',moves).kind,'capture-break-free');
 assert.equal(B.parse('Turn 7 started!',moves).turn,7);
});
test('defeat candidate requires exact local character and does not imply exhausted opportunity',()=>{
 const line='[10:38:38 AM] [Battle] Alpha Crobat has defeated ExamplePlayer!';
 assert.deepEqual(B.alphaEncounterCandidate(line,'Crobat','ExamplePlayer',moves),{kind:'finish',outcome:'player-lost',clockSeconds:38318,confirmed:false});
 assert.equal(B.alphaEncounterCandidate(line,'Crobat','OtherPlayer',moves),null);
 assert.equal(B.alphaEncounterCandidate('[10:38:36 AM] [Battle] Gyarados fainted!','Crobat','ExamplePlayer',moves),null);
 assert.equal(B.visibleBattleLine('[12:00:00 AM] [Battle] Turn 1 started!',moves).clockSeconds,0);
 assert.equal(B.visibleBattleLine('[12:00:00 PM] [Battle] Turn 1 started!',moves).clockSeconds,43200);
 assert.equal(B.visibleBattleLine('[13:00:00 PM] [Battle] Turn 1 started!',moves),null);
});