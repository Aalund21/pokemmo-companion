const test=require('node:test'),assert=require('node:assert/strict'),R=require('../v5-hunt-resources.js');
const input={encounters:100,perEncounter:5,denominator:1234,targetPercent:50,seconds:30};
test('official shiny scenarios use only the explicitly selected effect',()=>{
 const rows=['base','donator','charm','both'].map(oddsPreset=>R.huntOdds({...input,oddsPreset}));
 assert.deepEqual(rows.map(r=>r.rate.denominator),[30000,27000,27000,24000]);
 assert.deepEqual(rows.map(r=>r.rate.approximate),[false,true,true,true]);
 assert.ok(rows.every(r=>r.rate.source==='https://support.pokemmo.com/knowledgebase/article/shiny-rate'));
 assert.ok(rows[0].chance<rows[1].chance&&rows[1].chance===rows[2].chance&&rows[2].chance<rows[3].chance);
});
test('manual odds stay manual and an unknown preset does not silently become a game rate',()=>{
 assert.equal(R.huntOdds(input).rate.denominator,1234);
 assert.equal(R.huntOdds(input).rate.source,null);
 assert.throws(()=>R.huntOdds({...input,oddsPreset:'unreviewed event boost'}),/listed rate scenario/);
 assert.throws(()=>R.huntOdds({...input,denominator:''}),/Invalid odds denominator/);
});
