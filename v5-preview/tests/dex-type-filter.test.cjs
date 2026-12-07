const test=require('node:test'),assert=require('node:assert/strict');
const F=require('../v5-dex-type-filter.js');
test('one type includes monotypes and dual types; both distinct types match in either order',()=>{
 const pure={types:['Water']}, dual={types:['Water','Flying']}, reverse={types:['Flying','Water']};
 assert(F.match(pure,'Water'));assert(F.match(dual,'water'));assert(F.match(reverse,'','Water'));
 for(const p of [dual,reverse]){assert(F.match(p,'Water','Flying'));assert(F.match(p,'Flying','Water'))}
 assert(!F.match(pure,'Water','Flying'));assert(!F.match(dual,'Water','Bug'));
 assert(F.match(pure,'Water','Water'));assert(!F.match({},'Water'));assert(F.match({}));
});
test('legacy imports use the matching national record without assigning a form’s different types',()=>{
 const map=F.legacyIndex([{id:130,name:'Gyarados',types:['Water','Flying']},{id:19,name:'Rattata Form B',types:['Dark']},{id:83,name:"Farfetch'd",types:['Normal','Flying']}]);
 assert(F.legacyMatch(map,{id:130,n:'Gyarados'},'Flying','Water'));
 assert(!F.legacyMatch(map,{id:19,n:'Rattata'},'Dark',''));
 assert(!F.legacyMatch(map,{id:151,n:'Mew'},'Psychic',''));
 assert(F.legacyMatch(map,{id:83,n:'Farfetch’d'},'Flying',''));
 assert(F.legacyMatch(new Map(),{id:151,n:'Mew'},'',''));
});
test('both optional fields render accessible labels and can be disabled absent a type source',()=>{
 const html=F.fields('Water','Flying',{legacy:true});
 assert.match(html,/Type 1<select name="typeFirst" id="dex-type-first"/);
 assert.match(html,/Type 2 \(optional\)<select name="typeSecond"/);
 assert.match(html,/<option value="Water" selected>/);assert.match(html,/<option value="Flying" selected>/);
 const empty=F.fields('','',{legacy:true,enabled:false});
 assert.match(empty,/Import PokeMMO Pokédex data/);assert.equal((empty.match(/ disabled/g)||[]).length,2);
});
test('empty states distinguish unlisted type pairs from other filters',()=>{
 assert.equal(F.emptyMessage('Fire','Water',false),'No Fire / Water type combination is listed in this Pokédex.');
 assert.match(F.emptyMessage('Water','Flying',true),/exist here, but none match your other filters/);
 assert.match(F.emptyMessage('Water','Water',false),/No Water-type Pokémon/);
 assert.equal(F.emptyMessage('','',false),'No Pokémon match your filters.');
});
