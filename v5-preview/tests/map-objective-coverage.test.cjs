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
 assert.deepEqual(r.totals.item,{listed:1085,excluded:9,sourceOnly:24,roomOrGroup:43,nativeReference:1009,wikiMapTarget:1052,wikiOnly:0,referenceUnavailable:0});
 assert.deepEqual(r.totals.hidden,{listed:750,excluded:9,sourceOnly:11,roomOrGroup:15,nativeReference:715,wikiMapTarget:730,wikiOnly:0,referenceUnavailable:0});
 assert.deepEqual(r.totals.reward,{listed:28,excluded:0,sourceOnly:12,roomOrGroup:15,nativeReference:1,wikiMapTarget:16,wikiOnly:10,referenceUnavailable:0});
 assert.deepEqual(r.totals.trainer,{listed:1969,excluded:0,sourceOnly:82,roomOrGroup:238,nativeReference:1649,wikiMapTarget:1887,wikiOnly:184,referenceUnavailable:0});
 assert.deepEqual(r.totals.npc,{listed:191,excluded:0,sourceOnly:18,roomOrGroup:19,nativeReference:154,wikiMapTarget:168,wikiOnly:10,referenceUnavailable:0});
 assert.equal(r.totals['derived-npc'].nativeReference,3);assert.equal(r.totals['derived-npc'].wikiMapTarget,0);
 assert.deepEqual(r.derivedRewardMapAccess,{rolesWithLink:309,rolesWithMapTarget:291,rewardLinks:351,rewardMapTargets:331});
 assert.deepEqual(r.explicitRewardMapAccess,{rolesWithLink:89,rolesWithMapTarget:87,rewardLinks:114,rewardMapTargets:112});
 assert.deepEqual(r.trainerRewardMapAccess,{rolesWithLink:44,rolesWithMapTarget:42,rewardLinks:49,rewardMapTargets:47});
 for(const id of ['revive','great-guidance','dusk','rare','carbos'])assert.ok(!r.pending.some(x=>x.areaId==='unova:mistralton-cave'&&x.id===id),'reviewed Guidance Chamber alias '+id);
 assert.ok(!r.pending.some(x=>x.areaId==='kanto:route-25'&&x.id==='ss-ticket'));
 assert.equal(r.pending.length,Object.values(r.totals).reduce((sum,x)=>sum+x.excluded+x.sourceOnly,0));
 assert.ok(r.pending.every(x=>x.status==='sourceOnly'||x.status==='excluded'));
 assert.equal(Object.values(r.pendingReasons).reduce((sum,v)=>sum+v,0),r.pending.length);
 assert.equal(r.pending.find(x=>x.areaId==='hoenn:sootopolis-city'&&x.id==='waterfall').reason,'reward-condition-no-exact-room');
 assert.equal(r.pending.find(x=>x.areaId==='sinnoh:hearthome-city'&&x.name==='School Kid Mackenzie').reason,'battle-stage-unresolved');
 assert.equal(r.pending.find(x=>x.category==='derived-npc').reason,'source-role-no-exact-actor');
});
test('descriptor classification fails closed and counts shared/variant rooms separately',()=>{
 assert.equal(descriptorKind(null),'sourceOnly');assert.equal(descriptorKind({kind:'rooms',key:'x'}),'roomOrGroup');
 assert.equal(descriptorKind({key:'o1',sharedMembers:[{}]}),'roomOrGroup');
 assert.equal(descriptorKind({key:'o1',variantMembers:[{}]}),'roomOrGroup');assert.equal(descriptorKind({key:'o1'}),'nativeReference');
 assert.equal(descriptorKind({expected:'native-trainer',script:1}),'nativeReference');
});
