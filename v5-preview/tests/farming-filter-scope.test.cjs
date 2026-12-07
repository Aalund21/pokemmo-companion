const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-reference.js');

test('filter and query must match the same acquisition evidence category',()=>{
 const pairs=[['held','Kanto'],['route','Hoenn'],['confirmed','Unova'],['reference','Johto']];
 const row={
  hasEvidence:true,hasLocation:true,
  held:[{name:'Synthetic wild holder',locations:[{region_name:'Kanto',location_name:'Route 1'}]}],
  routes:[{region:'Hoenn',area:'Synthetic cave',floor:'B1F',kind:'Hidden item'}],
  confirmed:[{region:'Unova',location:'Synthetic forest',method:'Pickup ability'}],
  references:[{region:'Johto',location:'Synthetic trail',method:'Direct wild reward'}],
 };
 for(const [filter,region] of pairs){
  assert(A.acquisitionMatches(row,filter,region),filter+' must find its own region');
  assert(A.acquisitionMatches(row,filter),filter+' must still work without a query');
  assert(A.acquisitionMatches(row,'all',region),'all must still search '+region);
  for(const [,unrelated] of pairs.filter(([,r])=>r!==region))
   assert(!A.acquisitionMatches(row,filter,unrelated),filter+' must not leak '+unrelated);
 }
 assert(A.acquisitionMatches(row,'route','B1F'));
 assert(A.acquisitionMatches(row,'held','Synthetic wild holder'));
 assert(!A.acquisitionMatches(row,'reference','Pickup ability'));
 assert(!A.acquisitionMatches(row,'noEvidence','Kanto'));
 assert(!A.acquisitionMatches(row,'noLocation','Kanto'));
});

test('method searches still match only the same method evidence',()=>{
 const row={hasEvidence:true,hasLocation:true,held:[],routes:[],confirmed:[{region:'Kanto',location:'Synthetic woods',method:'Pickup ability'}],references:[{region:'Unova',location:'Synthetic trail',method:'Direct wild reward'}]};
 assert(A.acquisitionMatches(row,'method:Pickup ability','Kanto'));
 assert(!A.acquisitionMatches(row,'method:Pickup ability','Unova'));
 assert(A.acquisitionMatches(row,'method:Direct wild reward','Unova'));
 assert(!A.acquisitionMatches(row,'method:Direct wild reward','Kanto'));
 assert(A.acquisitionMatches(row,'method:Pickup ability'));
});
