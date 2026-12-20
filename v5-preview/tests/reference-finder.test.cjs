const test=require('node:test'),assert=require('node:assert/strict'),R=require('../v5-reference-finder.js');
const routes=[{id:'kanto:route-1',name:'Route 1',region:'Kanto',trainers:[{id:'t1',name:'Hiker Joe',aliases:['Joseph']},{id:'n',name:'Hiker Unknown',identityUnknown:true}]},{id:'unova:route-1',name:'Route 1',region:'Unova',trainers:[]},{id:'kanto:route-16',name:'Route 16',region:'Kanto',trainers:[]}];
const rows=R.index({routes,species:[{id:122,name:'Mr. Mime'},{id:29,name:'Nidoran♀'},{id:32,name:'Nidoran♂'}],moves:[{id:57,name:'Surf'}],items:[{id:9,name:'Surf Mail'}],owned:[{name:'Private nickname'}]});
test('quick finder keeps regions, exact identities and reference-only scope',()=>{
 assert.deepEqual(R.search(rows,'Route 1',{kind:'area'}).map(x=>x.id),['kanto:route-1','unova:route-1']);
 assert.equal(R.search(rows,'Unova route 1')[0].id,'unova:route-1');
 assert.equal(R.search(rows,'Kanto route 1').some(x=>x.id==='kanto:route-16'),false);
 assert.equal(R.search(rows,'Joseph')[0].id,JSON.stringify(['kanto:route-1','trainers','t1']));
 assert.equal(R.search(rows,'Private nickname').length,0);
 assert.equal(R.search(rows,'Unknown').length,0);
});
test('name and dex search, same-name type filters and bounded results',()=>{
 assert.equal(R.search(rows,'mr mime')[0].id,122);
 assert.equal(R.search(rows,'122')[0].id,122);
 assert.equal(R.search(rows,'nidoran female')[0].id,29);
 assert.equal(R.search(rows,'surf',{kind:'item'})[0].id,9);
 assert.equal(R.search(rows,'surf',{limit:1})[0].kind,'move');
 assert.deepEqual(R.search(rows,'  '),[]);
});

test('absent or null optional exports do not block area and trainer search',()=>{
 const partial=R.index({routes,species:null,moves:undefined,items:null});
 assert.equal(R.search(partial,'Kanto Route 1')[0].id,'kanto:route-1');
 assert.equal(R.search(partial,'Surf').length,0);
});

test('bounded search keeps exact matches, locale ordering and stable ties at the cutoff',()=>{
 const entries=R.index({items:[
  {id:7,name:'Zeta Ball'},{id:8,name:'Alpha Ball'},{id:9,name:'Ball Plus'},
  {id:10,name:'Ball'},{id:11,name:'Ball Plus'},{id:12,name:'Ball Plus'}
 ]});
 assert.deepEqual(R.search(entries,'ball',{limit:4}).map(x=>x.id),[10,9,11,12]);
 assert.deepEqual(R.search(entries,'ball',{limit:3}).map(x=>x.id),[10,9,11]);
 assert.deepEqual(R.search(entries,'ball',{limit:6}).map(x=>x.id),[10,9,11,12,8,7]);
 assert.equal(R.search(rows,'00122',{limit:1})[0].id,122);
 assert.deepEqual(R.search(rows,'route 01',{kind:'area'}).map(x=>x.id),['kanto:route-1','unova:route-1']);
});
