const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-reference.js');
test('Pickup table leads and historical held-item leads retain distinct methods and uncertainty',()=>{
 const p=A.communityFarmingReferences('Sun Stone'),k=p.find(x=>x.method==='Community Pickup table lead'&&x.region==='Kanto');
 assert.deepEqual(k.areas,['Route 12','Route 13','Route 15','Route 21','Berry Forest']);assert(p.some(x=>x.species==='Solrock'&&x.method==='Historical possible wild held item'));
 assert(A.communityFarmingReferences('Chople Berry').some(x=>x.region==='Sinnoh'&&x.areas.includes('Route 201')));
 assert(A.communityFarmingReferences('Honey').some(x=>x.region==='Johto'&&x.areas.includes('Route 29')));
 assert(A.communityFarmingReferences('Fire Stone').some(x=>x.region==='Hoenn'&&x.areas.includes('Fiery Path')));
 assert(A.communityFarmingReferences('Nugget').some(x=>x.region==='Unova'&&x.areas.includes('Celestial Tower')));
 assert(A.communityFarmingReferences('Moon Stone').some(x=>x.species==='Lunatone'));
 for(const x of p){assert(!Object.hasOwn(x,'rate'));assert(!Object.hasOwn(x,'confirmed'));assert(!x.areas.some(a=>a.includes('Altering Cave')));}
 k.areas.push('Synthetic');assert(!A.communityFarmingReferences('Sun Stone').some(x=>x.areas.includes('Synthetic')));
});
