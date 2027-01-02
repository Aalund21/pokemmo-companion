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
 assert.deepEqual(r.totals.item,{listed:1085,excluded:9,sourceOnly:12,roomOrGroup:55,nativeReference:1009,wikiMapTarget:1064,wikiOnly:12,referenceUnavailable:0});
 assert.deepEqual(r.totals.hidden,{listed:750,excluded:9,sourceOnly:5,roomOrGroup:21,nativeReference:715,wikiMapTarget:736,wikiOnly:6,referenceUnavailable:0});
 assert.deepEqual(r.totals.reward,{listed:28,excluded:0,sourceOnly:1,roomOrGroup:26,nativeReference:1,wikiMapTarget:27,wikiOnly:21,referenceUnavailable:0});
 assert.deepEqual(r.totals.gift,{listed:467,excluded:15,sourceOnly:9,roomOrGroup:56,nativeReference:387,wikiMapTarget:443,wikiOnly:16,referenceUnavailable:0});
 assert.deepEqual(r.totals.trainer,{listed:1969,excluded:0,sourceOnly:25,roomOrGroup:291,nativeReference:1653,wikiMapTarget:1944,wikiOnly:237,referenceUnavailable:0});
 assert.deepEqual(r.totals.npc,{listed:191,excluded:0,sourceOnly:2,roomOrGroup:35,nativeReference:154,wikiMapTarget:189,wikiOnly:26,referenceUnavailable:0});
 assert.equal(r.totals['derived-npc'].nativeReference,3);assert.equal(r.totals['derived-npc'].wikiMapTarget,0);
 assert.deepEqual(r.derivedRewardMapAccess,{rolesWithLink:309,rolesWithMapTarget:306,rewardLinks:351,rewardMapTargets:348});
 assert.deepEqual(r.explicitRewardMapAccess,{rolesWithLink:89,rolesWithMapTarget:88,rewardLinks:114,rewardMapTargets:113});
 assert.deepEqual(r.trainerRewardMapAccess,{rolesWithLink:44,rolesWithMapTarget:44,rewardLinks:49,rewardMapTargets:49});
 for(const id of ['revive','great-guidance','dusk','rare','carbos'])assert.ok(!r.pending.some(x=>x.areaId==='unova:mistralton-cave'&&x.id===id),'reviewed Guidance Chamber alias '+id);
 assert.ok(!r.pending.some(x=>x.areaId==='kanto:route-25'&&x.id==='ss-ticket'));
 assert.equal(r.pending.length,Object.values(r.totals).reduce((sum,x)=>sum+x.excluded+x.sourceOnly,0));
 assert.ok(r.pending.every(x=>x.status==='sourceOnly'||x.status==='excluded'));
 assert.equal(Object.values(r.pendingReasons).reduce((sum,v)=>sum+v,0),r.pending.length);
 assert.ok(!r.pending.some(x=>x.areaId==='hoenn:sootopolis-city'&&x.id==='waterfall'),'source-only area reference now available');
 assert.ok(!r.pending.some(x=>x.areaId==='sinnoh:hearthome-city'&&x.name==='School Kid Mackenzie'),'source-only Gym entrance context, not a resolved battle stage');
 assert.equal(r.pending.find(x=>x.category==='derived-npc').reason,'source-role-no-exact-actor');
});
test('descriptor classification fails closed and counts shared/variant rooms separately',()=>{
 assert.equal(descriptorKind(null),'sourceOnly');assert.equal(descriptorKind({kind:'rooms',key:'x'}),'roomOrGroup');
 assert.equal(descriptorKind({key:'o1',sharedMembers:[{}]}),'roomOrGroup');
 assert.equal(descriptorKind({key:'o1',variantMembers:[{}]}),'roomOrGroup');assert.equal(descriptorKind({key:'o1'}),'nativeReference');
 assert.equal(descriptorKind({expected:'native-trainer',script:1}),'nativeReference');
});

// Source-listed mandatory/proposed objectives need a valid original map
// destination or an explicit documented UI-specific handling. This does
// not certify current gameplay, actual tile paths, completion or access.
test('all five regional source-story objectives keep their map destination, including the Eterna Guide alias',()=>{
 const Ref=require('../reference/challenge-reference.json'),C=require('../v5-challenge.js'),Q=require('../v5-map-npc-card.js'),idx=require('../beta-npc-references.cjs').createReferenceIndex(source),routes=JSON.parse(source.trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,'')),byId=new Map(routes.map(r=>[r.id,r])),count={},exceptions=[];
 for(const o of [...Ref.objectives,...Ref.storyReviewCandidates].filter(x=>x.classification==='mandatory'||x.proposedClassification==='mandatory')){
  const r=byId.get(o.areaId);assert.ok(r,o.areaId);const c=count[r.region]??={records:0,actions:0,locations:0,referenceRooms:0};c.records++;
  // The Castle capture is a dedicated story-capture action, not a generic guide action.
  const targets=o.targets.length?o.targets:[o.id==='n-castle-story-zekrom'?['story',o.id]:['guide-action',o.id]];
  for(const target of targets){
   c.actions++;const key=JSON.stringify([r.id,...target]),kind=target[0]==='story'?'story-capture':target[0]==='guide-action'?'guide':target[0];
   const loc=C.guideMapStepLocation(r,{keys:[key],action:{key,kind},done:false}),ref=loc&&idx(loc.area,r.region),desc=ref&&Q.guideObjectiveDescriptor(ref,loc.goal);
   if(desc){c.locations++;if(desc.roomOnly||desc.kind==='rooms')c.referenceRooms++;continue;}
   exceptions.push(o.id);
  }
 }
 // Two composite source records are deliberately split into individual
 // observations; the Nuvema starter uses the dedicated opening-room cue.
 assert.deepEqual(exceptions.sort(),['eterna-cycle-shop-rescue','nuvema-starter','route-210-psyduck']);
 assert.deepEqual(count,{Kanto:{records:63,actions:69,locations:69,referenceRooms:8},Johto:{records:88,actions:98,locations:98,referenceRooms:15},Hoenn:{records:101,actions:105,locations:105,referenceRooms:14},Sinnoh:{records:101,actions:109,locations:107,referenceRooms:25},Unova:{records:67,actions:71,locations:70,referenceRooms:13}});
 const ref=idx('T.G. Eterna Building','Sinnoh'),key=JSON.stringify(['sinnoh:eterna-city','trainers','npc:sinnoh:eterna-city:commander-jupiter']),d=Q.guideObjectiveDescriptor(ref,key);assert.equal(d.id,'eterna-jupiter-entrance-reference');assert.equal(d.section,'72');assert.equal(d.roomOnly,true);
 const wiki=idx('Eterna City','Sinnoh'),w=Q.wikiMapDescriptor(wiki,key,'Sinnoh','Eterna City');assert.equal(w.wikiSourceTrainerRoomOnly,true);assert.equal(w.section,'72');assert.equal(Q.guideObjectiveDescriptor(wiki,key),null);
});
