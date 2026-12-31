const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const A=require('../v5-wiki-acquisition.js'),F=require('../v5-reference-finder.js');
const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
const index=A.build(routes),rows=index.referenceRows(),finder=F.index({routes,wikiIndex:index});
test('all 946 source acquisition references can open exact article without dictionary exports',()=>{
 assert.equal(rows.length,946);assert.equal(rows.filter(x=>x.kind==='item').length,658);
 assert.equal(rows.filter(x=>x.kind==='move').length,288);
 assert.equal(new Set(rows.map(x=>x.id)).size,946);
 for(const r of rows){
  assert.deepEqual(index.resolveReference(r.id,r.kind,r.name),r);
  assert.ok(index.edgeCount(r.id)>0,r.id);
  const f=finder.find(x=>x.namespace==='wiki'&&x.kind===r.kind&&x.id===r.id);
  assert.equal(f.name,r.name);assert.equal(f.context,'Acquisition sources');
  assert.equal(index.resolveReference(r.id,r.kind,r.name.toUpperCase()+'!'),null);
  assert.equal(index.resolveReference(r.id,r.kind==='item'?'move':'item',r.name),null);
 }
 assert.equal(index.resolveReference('area:unova:nuvema-town','area','Nuvema Town'),null);
 assert.equal(index.resolveReference(9,'item','Potion'),null);
 assert.equal(index.resolveReference('__proto__','item','Potion'),null);
 for(const [kind,name] of [['item','HM - Defog'],['move','Spore'],['item','Toxic Orb'],['move','False Swipe'],['item','Rare Candy']]){
  const hit=F.search(finder,name,{kind}).find(x=>x.namespace==='wiki'&&x.name===name);
  assert.ok(hit,name);assert.equal(hit.id,A.key(kind,name));
 }
});
test('source and imported IDs remain distinct, ranked and accessible without implying acquisition',()=>{
 const combined=F.index({routes,wikiIndex:index,moves:[{id:57,name:'Surf'}],items:[{id:9,name:'Potion'}]});
 for(const [kind,name,id] of [['move','Surf',57],['item','Potion',9]]){
  const hits=F.search(combined,name,{kind});
  assert.equal(hits[0].namespace,'wiki');assert.equal(hits[0].id,A.key(kind,name));
  const imported=hits.find(x=>x.namespace==='imported'&&x.name===name);
  assert.equal(imported.id,id);assert.equal(imported.context,'Imported details');
 }
 assert.ok(F.search(combined,'Potion',{kind:'all',limit:14}).length<=14);
 assert.ok(index.detail('move:spore').edges.every(e=>!e.recordKey&&e.access==='Access not verified'));
 assert.ok(index.detail(A.key('item','Toxic Orb')).edges.some(e=>e.method==='held'&&!e.recordKey));
});
test('retired and unknown fixture rows cannot invent source articles in Quick search',()=>{
 const r={id:'unova:fixture',region:'Unova',name:'Fixture',source:{url:'https://example.test/'},items:[
 {id:'old',name:'Retired fixture item',kind:'gift',reportedUnavailable:true},
 {id:'unknown',name:'Unknown fixture item',kind:'hidden',identityUnknown:true},
 {id:'yes',name:'Valid fixture item',kind:'item'}]};
 const idx=A.build([r]),data=F.index({routes:[r],wikiIndex:idx});
 assert.equal(F.search(data,'Retired fixture item',{kind:'item'}).length,0);
 assert.equal(F.search(data,'Unknown fixture item',{kind:'item'}).length,0);
 assert.equal(F.search(data,'Valid fixture item',{kind:'item'})[0].id,'item:valid fixture item');
});
