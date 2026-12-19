const test=require('node:test'),assert=require('node:assert/strict');
const {locateDexMove}=require('../tools/locate-dex-move.cjs');

test('locator points a reviewed level-up entry to its actual generation file',()=>{
 const {matches,scope}=locateDexMove(1,' sludge wave ');
 const level=matches.find(row=>row.method==='level');
 assert.deepEqual(level,{name:'Sludge Wave',method:'level',level:42,type:'POISON',power:95,accuracy:100,pp:10,edit:'v5-preview/v5-dex-levelup-gen1.js'});
 assert.match(scope,/imports may override/);
});
test('locator sends selected teaching methods to their canonical file',()=>{
 const result=locateDexMove(10,'Snore');
 assert.ok(result.matches.some(row=>row.method==='TUTOR'&&row.edit==='v5-preview/v5-dex-selected-moves-data.js'));
 assert.match(result.verify,/--feature dex-learnsets --quiet/);
});
test('missing moves are not treated as impossible, and invalid IDs are rejected',()=>{
 const result=locateDexMove(649,'not a move');
 assert.deepEqual(result.matches,[]);
 assert.match(result.note,/does not rule out/);
 assert.ok(result.check.includes('v5-preview/v5-dex-levelup-gen5.js'));
 for(const id of [0,650,1.5,'1'])assert.throws(()=>locateDexMove(id,'Tackle'),/Usage:/);
 assert.throws(()=>locateDexMove(1,' '),/Usage:/);
});
