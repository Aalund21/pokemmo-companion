const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-reference.js');
test('community farming references use exact item names and never imply confirmed acquisition',()=>{
 const h=A.communityFarmingReferences('Heart Scale');assert.equal(h.length,1);assert.equal(h[0].species,'Luvdisc');assert.equal(h[0].region,null);assert.deepEqual(h[0].areas,[]);
 const amber=A.communityFarmingReferences('Old Amber');assert.deepEqual(amber.map(x=>x.region),['Kanto','Johto']);assert(amber[0].areas.includes('Mt. Ember'));assert(!amber[1].areas.includes('Cianwood City'));
 assert.deepEqual(A.communityFarmingReferences('Armor Fossil')[0].areas,['Turnback Cave']);assert(A.communityFarmingReferences('Cover Fossil')[0].areas.includes('Giant Chasm'));assert.equal(A.communityFarmingReferences('Fossil').length,0);
 amber[0].areas.push('Synthetic');assert(!A.communityFarmingReferences('Old Amber')[0].areas.includes('Synthetic'));
 const I=A.index([],[{id:10,name:'Heart Scale'}],[]);assert.equal(A.acquisitionCoverage(I,[],[]).counts.withEvidence,0);
 for(const x of [...h,...amber]){assert(x.sources.every(s=>s.startsWith('https://forums.pokemmo.com/')));assert(!Object.hasOwn(x,'rate'));assert(!Object.hasOwn(x,'confirmed'));}
});
