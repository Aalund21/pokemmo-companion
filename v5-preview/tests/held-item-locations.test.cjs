const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-reference.js');
test('wild item candidates deduplicate holders and exact named encounter areas without inventing rates',()=>{
 const grass={region_name:'Unova',location_name:'Route 3',type:'Grass',season:'Spring'},surf={...grass,type:'Surf',season:'Winter'};
 const p=[{id:1,name:'Holder',obtainable:true,held_items:[{id:10},{id:10}],locations:[grass,grass,surf,{...grass,region_name:'Kanto'},{...grass,location_name_full:'Route 3 — cave'},{location_name:'Unknown region'}]},{id:2,name:'Absent',obtainable:false,held_items:[{id:10}],locations:[{}]},{id:3,name:'Other',held_items:[{id:11}]}];
 const snapshot=JSON.stringify(p),I=A.index(p,[{id:10,name:'Stone'}],[]),rows=A.holderLocations(I,10),h=rows.find(x=>x.speciesId===1);
 assert.equal(rows.length,2);assert.equal(h.areas.length,3);assert.deepEqual(h.areas.find(x=>x.region==='Unova'&&x.area==='Route 3'),{region:'Unova',area:'Route 3',methods:['Grass','Surf'],seasons:['Spring','Winter']});assert.equal(rows[0].obtainable,false);assert.deepEqual(rows[0].areas,[]);assert.deepEqual(A.holderLocations(I,999),[]);assert.equal(JSON.stringify(p),snapshot);assert(!JSON.stringify(rows).includes('rate'));
});
