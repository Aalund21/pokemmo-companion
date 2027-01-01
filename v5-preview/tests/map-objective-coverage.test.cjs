'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),{audit,descriptorKind}=require('../tools/map-objective-coverage.cjs');
const source=fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8');
test('map coverage distinguishes original target references, room/group context, source-only and excluded rows',()=>{
 const r=audit(source);assert.equal(r.areas,398);
 assert.match(r.scope,/not a census.*verified player position/);
 for(const [category,counts] of Object.entries(r.totals)){
  assert.equal(counts.listed,counts.excluded+counts.sourceOnly+counts.roomOrGroup+counts.nativeReference,category);
  assert.ok(counts.wikiMapTarget<=counts.roomOrGroup+counts.nativeReference,category);
  assert.ok(counts.referenceUnavailable<=counts.sourceOnly,category);
  assert.equal(counts.referenceUnavailable,0,category);
  for(const field of Object.keys(counts))assert.equal(counts[field],Object.values(r.regions).reduce((sum,c)=>sum+c[category][field],0),category+' '+field);
 }
 assert.deepEqual(r.totals.item,{listed:1085,excluded:9,sourceOnly:32,roomOrGroup:35,nativeReference:1009,wikiMapTarget:1044,wikiOnly:0,referenceUnavailable:0});
 assert.deepEqual(r.totals.hidden,{listed:750,excluded:9,sourceOnly:13,roomOrGroup:13,nativeReference:715,wikiMapTarget:728,wikiOnly:0,referenceUnavailable:0});
 assert.deepEqual(r.totals.reward,{listed:28,excluded:0,sourceOnly:22,roomOrGroup:5,nativeReference:1,wikiMapTarget:6,wikiOnly:0,referenceUnavailable:0});
 assert.deepEqual(r.totals.trainer,{listed:1969,excluded:0,sourceOnly:98,roomOrGroup:232,nativeReference:1639,wikiMapTarget:1871,wikiOnly:169,referenceUnavailable:0});
 assert.deepEqual(r.totals.npc,{listed:191,excluded:0,sourceOnly:33,roomOrGroup:9,nativeReference:149,wikiMapTarget:153,wikiOnly:0,referenceUnavailable:0});
 assert.equal(r.totals['derived-npc'].nativeReference,3);assert.equal(r.totals['derived-npc'].wikiMapTarget,0);
 for(const id of ['revive','great-guidance','dusk','rare','carbos'])assert.ok(!r.pending.some(x=>x.areaId==='unova:mistralton-cave'&&x.id===id),'reviewed Guidance Chamber alias '+id);
 const bill=r.pending.find(x=>x.areaId==='kanto:route-25'&&x.id==='ss-ticket');assert.equal(bill.status,'sourceOnly');assert.equal(bill.referenceUnavailable,false);
 assert.equal(r.pending.length,Object.values(r.totals).reduce((sum,x)=>sum+x.excluded+x.sourceOnly,0));
 assert.ok(r.pending.every(x=>x.status==='sourceOnly'||x.status==='excluded'));
 assert.equal(Object.values(r.pendingReasons).reduce((sum,v)=>sum+v,0),r.pending.length);
 assert.equal(r.pending.find(x=>x.areaId==='kanto:route-25'&&x.id==='ss-ticket').reason,'reward-condition-no-exact-room');
 assert.equal(r.pending.find(x=>x.areaId==='sinnoh:hearthome-city'&&x.name==='School Kid Mackenzie').reason,'battle-stage-unresolved');
 assert.equal(r.pending.find(x=>x.category==='derived-npc').reason,'source-role-no-exact-actor');
});
test('descriptor classification fails closed and counts shared/variant rooms separately',()=>{
 assert.equal(descriptorKind(null),'sourceOnly');assert.equal(descriptorKind({kind:'rooms',key:'x'}),'roomOrGroup');
 assert.equal(descriptorKind({key:'o1',sharedMembers:[{}]}),'roomOrGroup');
 assert.equal(descriptorKind({key:'o1',variantMembers:[{}]}),'roomOrGroup');assert.equal(descriptorKind({key:'o1'}),'nativeReference');
 assert.equal(descriptorKind({expected:'native-trainer',script:1}),'nativeReference');
});
