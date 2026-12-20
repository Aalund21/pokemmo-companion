const test=require('node:test'),a=require('node:assert/strict'),{match}=require('../v5-gym-roster-match'),seed=require('../reference/gym-rematch-roster-seed.json');
const scope={region:'Kanto',areaId:'kanto:pewter-city',trainerId:'gym-leader-brock',stage:'gym-rematch'};
test('the list shows all five historical variants before any evidence',()=>{
 const r=match(seed,scope);a.equal(r.state,'no-observations');a.equal(r.rosters.length,5);a.equal(r.canAutoSelect,false);
});
test('one shared Pokémon can leave every candidate, or only two',()=>{
 a.equal(match(seed,scope,['Steelix']).candidateIds.length,5);
 a.deepEqual(match(seed,scope,['Aerodactyl']).candidateIds,['brock-1','brock-4']);
});
test('one distinctive Pokémon narrows the known candidates without claiming exhaustive coverage',()=>{
 const r=match(seed,scope,['Kabutops']);a.equal(r.state,'only-documented-match');a.deepEqual(r.candidateIds,['brock-4']);a.equal(r.canAutoSelect,false);
});
test('the unordered pair, later reveals and repeated switch-ins use the same membership evidence',()=>{
 const r=match(seed,scope,['  slowbro  ','AERODACTYL','Slowbro']);a.deepEqual(r.candidateIds,['brock-1']);
 a.deepEqual(match(seed,scope,['Aerodactyl','Slowbro']),r);
 a.ok(match(seed,scope,['Aerodactyl']).nextSpecies.some(x=>x.species==='Omastar'));
 a.ok(!match(seed,scope,['Aerodactyl']).nextSpecies.some(x=>x.species==='Steelix'));
});
test('a fused pair from two rosters and an unknown result never get guessed',()=>{
 const r=match(seed,scope,['Kabutops','Golem']);a.equal(r.state,'no-known-match');a.equal(r.rosters.length,5);a.equal(r.canAutoSelect,false);
});
test('hypothetical reviewed complete inventory can auto-select only on one positive compatible match',()=>{
 const c=structuredClone(seed);c.gyms[0].coverage='complete-reviewed';c.gyms[0].coverageSource='https://example.test/synthetic';
 a.equal(match(c,scope,[]).canAutoSelect,false);a.equal(match(c,scope,['Steelix']).canAutoSelect,false);
 a.equal(match(c,scope,['Kabutops']).canAutoSelect,true);
 delete c.gyms[0].coverageSource;a.throws(()=>match(c,scope,['Kabutops']));
});
test('exact scope refuses story mode, area drift and different leader IDs',()=>{
 a.throws(()=>match(seed,{...scope,stage:'story'},['Steelix']));
 a.equal(match(seed,{...scope,trainerId:'another-leader'},['Steelix']).state,'no-reference');
 a.equal(match(seed,{...scope,areaId:'kanto:route-2'},['Steelix']).state,'no-reference');
});
test('malformed or duplicate group, variant and incomplete roster fail closed',()=>{
 for(const edit of [c=>c.gyms.push(c.gyms[0]),c=>c.gyms[0].variants.push(c.gyms[0].variants[0]),c=>c.gyms[0].variants[0].species.pop(),c=>c.gyms[0].variants[0].species[0]=c.gyms[0].variants[0].species[1]]){
  const c=structuredClone(seed);edit(c);a.throws(()=>match(c,scope));
 }
});

test('Misty: shared Starmie, overlapping Politoed and distinguishing Kingdra',()=>{
 const s={...scope,areaId:'kanto:cerulean-city',trainerId:'gym-leader-misty'};
 a.equal(match(seed,s,['Starmie']).candidateIds.length,5);
 a.deepEqual(match(seed,s,['Politoed']).candidateIds,['misty-1','misty-3','misty-5']);
 a.deepEqual(match(seed,s,['Politoed','Kingdra']).candidateIds,['misty-5']);
 a.equal(match(seed,s,['Kingdra']).canAutoSelect,false);
});
test('Brycen: candidate matching binds the exact Icirrus leader and separates the Frost form',()=>{
 const s={region:'Unova',areaId:'unova:icirrus-city',trainerId:'npc:unova:icirrus-city:leader-brycen',stage:'gym-rematch'};
 a.equal(match(seed,s,['Beartic']).candidateIds.length,5);
 a.deepEqual(match(seed,s,['Mamoswine','Walrein']).candidateIds,['brycen-5']);
 a.deepEqual(match(seed,s,['Rotom (Frost)']).candidateIds,['brycen-1']);
 a.equal(match(seed,s,['Rotom']).state,'no-known-match');
 a.equal(match(seed,s,['Steelix']).state,'no-known-match');
});


test('historical gym expansion retains pinned variants and is always partial',()=>{const mirror=require('../v5-gym-roster-seed.js');a.deepEqual(mirror,seed);a.equal(seed.gyms.length,37);a.equal(seed.gyms.reduce((n,g)=>n+g.variants.length,0),181);a.ok(seed.gyms.every(g=>g.coverage==='partial'));a.ok(!seed.gyms.some(g=>['unova:striaton-city','unova:opelucid-city','kanto:viridian-city'].includes(g.areaId)));for(const g of seed.gyms.slice(3)){a.ok(g.sourceScopeNote.includes('unverified'));a.ok(g.variants.every(v=>v.species.length===6));const q=match(seed,g,g.variants[0].species);a.ok(q.candidateIds.includes(g.variants[0].id));a.equal(q.canAutoSelect,false);}});

test('fixed-catalog matcher validates once while isolating scopes and returned arrays',()=>{
 const {createMatcher}=require('../v5-gym-roster-match');
 let catalogReads=0;
 const fixed=createMatcher({schemaVersion:1,get gyms(){catalogReads++;return seed.gyms;}});
 a.equal(catalogReads,0);
 const first=fixed(scope,['Aerodactyl']);
 const built=catalogReads;
 a.ok(built>0);
 first.candidateIds.length=0;
 first.rosters[0].species[0]='Not real';
 first.nextSpecies.length=0;
 a.deepEqual(fixed(scope,['Aerodactyl']),match(seed,scope,['Aerodactyl']));
 for(const g of seed.gyms){
  a.deepEqual(fixed(g,[g.variants[0].species[0]]),match(seed,g,[g.variants[0].species[0]]));
 }
 a.equal(catalogReads,built);
 a.throws(()=>fixed(scope,null),/Expected observed/);
 a.throws(()=>fixed({...scope,stage:'story'},[]),/Exact gym rematch/);
});
