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
test('every Fairy-bearing National row uses its reviewed PokeMMO base-species type',()=>{
 const National=require('../v5-dex-national-summary.js'),detail=require('../v5-dex-detail.js');
 const checked=[];
 for(let id=1;id<=649;id++){
  const raw=National.get(id).types;
  if(!raw.includes('fairy'))continue;
  const result=F.cardTyping(id,null,raw);
  assert.equal(result.kind,'pokemmo-reference',String(id));
  assert.ok(result.url);
  assert.doesNotThrow(()=>detail.defense(result.types.map(t=>t.toUpperCase())));
  assert.ok(National.get(id).types.includes('fairy'),'do not alter raw National data');
  checked.push(id);
 }
 assert.deepEqual(checked,[35,36,39,40,122,173,174,175,176,183,184,209,210,280,281,282,298,303,439,468,546,547]);
 for(const id of [39,40,174])assert.deepEqual(F.cardTyping(id,null,['normal','fairy']).types,['normal']);
 assert.deepEqual(F.cardTyping(468,null,['fairy','flying']).types,['normal','flying']);
 assert.deepEqual(F.cardTyping(303,null,['steel','fairy']).types,['steel']);
 assert.deepEqual(F.cardTyping(39,[' WATER '],['normal','fairy']).types,['water']);
 assert.equal(F.cardTyping(39,['normal','fairy'],['normal','fairy']).kind,'pokemmo-reference');
 assert.equal(F.cardTyping(42,null,['fairy']).kind,'unknown','do not guess missing partner types');
});
