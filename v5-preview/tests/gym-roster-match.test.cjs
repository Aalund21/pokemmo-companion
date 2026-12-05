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
