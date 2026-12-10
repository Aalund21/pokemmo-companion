const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-reference.js');
test('acquisition method filters separate confirmed and unverified farming methods without reclassifying legacy notes',()=>{
 const I=A.index([{id:1,name:'Holder',held_items:[{id:10}],locations:[{region_name:'Kanto',location_name:'Route 1'}]}],[{id:10,name:'Stone'},{id:11,name:'Berry'}],[]);
 const input={itemId:10,location:'Route 2',region:'Unova',source:'Synthetic observation'};
 const kinds=['Thief / Covet','Pickup ability','Direct wild reward','Rock Smash reward','Repeatable NPC reward'];
 const notes=kinds.map((method,i)=>A.acquisition({...input,method,location:'Route '+(i+2),confirmed:i===0},I));
 notes.push(A.acquisition({...input,method:'Reward',location:'Old location'},I));
 const copy=JSON.stringify(notes),r=A.acquisitionCoverage(I,notes,[]).records.get(10);
 for(const [i,method] of kinds.entries()){assert(A.acquisitionMethods.includes(method));assert(A.acquisitionMatches(r,'method:'+method,'Route '+(i+2)));assert(!A.acquisitionMatches(r,'method:'+method,'Old location'));assert(!A.acquisitionMatches(r,'method:'+method,'Kanto'));}
 assert(A.acquisitionMatches(r,'held','Kanto'));assert(A.acquisitionMatches(r,'method:Reward','Old location'));
 assert(!A.acquisitionMatches(r,'method:Wild held item'));assert.equal(r.confirmed.length,1);assert.equal(r.references.length,5);
 assert.throws(()=>A.acquisition({...input,method:'guessed'},I),/Choose acquisition method/);assert.throws(()=>A.acquisitionMatches(r,'method:guessed'),/Invalid acquisition filter/);assert.equal(JSON.stringify(notes),copy);
});
