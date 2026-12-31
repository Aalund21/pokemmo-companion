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

test('location search distinguishes source NPCs and collectible locations from dictionary items',()=>{
 const r={id:'sinnoh:gate',name:'Oreburgh Gate',region:'Sinnoh',npcs:[{id:'hiker',name:'Hiker',kind:'Gift',role:'Gives Rock Smash',location:'West entrance',source:'https://example.test/hiker'}],items:[{id:'hm',name:'Rock Smash',floor:'1F',location:'West entrance',kind:'gift'}],trainers:[]};
 const results=R.index({routes:[r],items:[{id:7,name:'Rock Smash'}]});
 assert.equal(R.search(results,'Rock Smash',{kind:'collectible'})[0].id,'["sinnoh:gate","items","hm"]');
 assert.equal(R.search(results,'Rock Smash',{kind:'npc'})[0].id,'["sinnoh:gate","npcs","hiker"]');
 assert.equal(R.search(results,'Rock Smash',{kind:'item'})[0].id,7);
 assert.match(R.search(results,'West entrance',{kind:'npc'})[0].context,/Sinnoh.*Oreburgh Gate.*West entrance/);
 assert.deepEqual(R.resolveAreaRecord([r],'["sinnoh:gate","npcs","hiker"]'),{area:r,kind:'npcs',record:r.npcs[0]});
 assert.deepEqual(R.resolveAreaRecord([r],'["sinnoh:gate","items","hm"]'),{area:r,kind:'items',record:r.items[0]});
 assert.equal(R.search(R.index({routes:[{...r,items:[{id:'x',name:'122'}]}],species:[{id:122,name:'Mr. Mime'}]}),'122')[0].kind,'species');
});
test('duplicate, unresolved, retired, derived, foreign and noncanonical records cannot activate',()=>{
 const source='https://example.test/source',n={id:'n',name:'NPC',source},i={id:'i',name:'Item'},t={id:'t',name:'Trainer'},r={id:'unova:area',name:'Area',region:'Unova',npcs:[n],items:[i],trainers:[t]};
 const bad={...r,npcs:[n,n,{id:'d',name:'Derived',source,derived:true},{id:'s',name:'No source'}],items:[i,{id:'t',name:'Collision'},{id:'h',name:'Retired',reportedUnavailable:true},{id:'u',name:'Unknown',identityUnknown:true}],trainers:[t,{id:'b',name:'Battle',stageUnresolved:true}]};
 const hit=R.index({routes:[bad]});
 assert.deepEqual(hit.map(e=>e.id),[r.id,'["unova:area","items","i"]']);
 for(const [kind,id] of [['npcs','n'],['npcs','d'],['npcs','s'],['trainers','t'],['trainers','b'],['items','t'],['items','h'],['items','u']])assert.equal(R.resolveAreaRecord([bad],JSON.stringify([r.id,kind,id])),null);
 assert.equal(R.resolveAreaRecord([r,r],'["unova:area","items","i"]'),null);
 assert.deepEqual(R.index({routes:[r,r]}),[]);
 for(const key of ['["unova:other","items","i"]','["unova:area", "items","i"]','["unova:area","__proto__","i"]','["unova:area","items","Item"]','["unova:area","items","i","extra"]'])assert.equal(R.resolveAreaRecord([r],key),null);
 assert.equal(R.resolveAreaRecord([{...r,referenceOnly:true}],'["unova:area","items","i"]'),null);
 assert.equal(R.resolveAreaRecord([{...r,region:'Unova 2'}],'["unova:area","items","i"]'),null);
});
test('all five region bundled records resolve exact keys without imported catalogs',()=>{
 const fs=require('node:fs'),routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf-8').trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),rows=R.index({routes,items:null,species:null,moves:null}),counts={};
 for(const row of rows.filter(x=>['trainer','npc','collectible'].includes(x.kind))){
  const hit=R.resolveAreaRecord(routes,row.id);assert.ok(hit,row.id);assert.equal(hit.record.name,row.name);
  const c=counts[hit.area.region]??={trainer:0,npc:0,collectible:0};c[row.kind]++;
 }
 assert.deepEqual(counts,{Unova:{trainer:319,npc:43,collectible:466},Kanto:{trainer:375,npc:21,collectible:405},Johto:{trainer:233,npc:30,collectible:403},Hoenn:{trainer:465,npc:48,collectible:383},Sinnoh:{trainer:357,npc:49,collectible:640}});
 assert.equal(R.search(rows,'Hiker Oreburgh Gate',{kind:'npc'})[0].id,'["sinnoh:oreburgh-gate","npcs","interaction:sinnoh:oreburgh-gate:hiker"]');
 assert.equal(R.search(rows,'Rock Smash Oreburgh Gate',{kind:'collectible'})[0].id,'["sinnoh:oreburgh-gate","items","rock-smash"]');
});
