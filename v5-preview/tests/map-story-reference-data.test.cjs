'use strict';
const a=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8'),R=require('./regional-room-appearance-fixtures.cjs');
const keys=['plasmaTrainerRooms','reviewedTrainerGroupScenes','reviewedRegionalCollectionRooms','reviewedMmoTrainerAreas','reviewedUnovaCollectibleAreas','pairedTrainerRooms','unovaCollectionRooms','unovaStoryLandmarks'];
test('all original story room reference tables move without changing a compacted literal',()=>{
 const s=read('v5-map-story-reference-data.js'),lines=keys.map(k=>s.match(new RegExp('^const '+k+'=Object\\.freeze\\([\\s\\S]*?\\);$','m'))?.[0]?.replace(/\n[ \t]*/g,''));a.ok(lines.every(Boolean));
 a.equal(crypto.createHash('sha256').update(lines.join('\n')).digest('hex'),'d2a1d2eb8212735c70547dcef5b90cff9c37f5d8e556e94920bcc10a202666ab');
 const data=require('../v5-map-story-reference-data.js');a.deepEqual(Object.keys(data),['wikiSharedNpcSceneRooms','wikiSourceTrainerRooms','wikiGiftNpcVariantRefs','wikiSourceNpcRooms','wikiSourceItemRooms','wikiReviewedTrainerScenes','wikiGiftVariantRefs','wikiPairedNpcRooms','wikiGroupedGiftRooms','wikiUnovaScriptTrainers','additionalUnovaCollectibleAreas','wikiNpcSceneRooms','wikiRewardRooms',...keys,'reviewedFloorGroups','additionalRegionalCollectionRooms','wikiTrainerGroupRooms','additionalRegionalTrainerRooms']);a.ok(keys.every(k=>Object.isFrozen(data[k])));a.ok(Object.isFrozen(data.additionalRegionalCollectionRooms));a.equal(data.additionalRegionalCollectionRooms.length,20);a.ok(Object.isFrozen(data.wikiTrainerGroupRooms));a.equal(data.wikiTrainerGroupRooms.length,9);a.ok(Object.isFrozen(data.additionalRegionalTrainerRooms));a.equal(data.additionalRegionalTrainerRooms.length,2);a.ok(Object.isFrozen(data.wikiRewardRooms));a.equal(data.wikiRewardRooms.length,10);a.ok(Object.isFrozen(data.wikiNpcSceneRooms));a.equal(data.wikiNpcSceneRooms.length,5);a.ok(Object.isFrozen(data.additionalUnovaCollectibleAreas));a.equal(data.additionalUnovaCollectibleAreas.length,10);a.ok(Object.isFrozen(data.wikiUnovaScriptTrainers));a.equal(data.wikiUnovaScriptTrainers.length,10);a.ok(Object.isFrozen(data.wikiGroupedGiftRooms));a.equal(data.wikiGroupedGiftRooms.length,4);
 a.ok(keys.every(k=>!read('v5-map-npc-card.js').includes('const '+k+'=Object.freeze(')));
});
test('actual browser loader order and exact paired trainer/Unova story descriptors match CommonJS',()=>{
 const html=read('unova-local-review.html');a.ok(html.indexOf('src="./v5-map-wiki-reference-data.js"')>=0&&html.indexOf('src="./v5-map-wiki-reference-data.js"')<html.indexOf('src="./v5-map-story-reference-data.js"'));a.ok(html.indexOf('src="./v5-map-story-reference-data.js"')>=0&&html.indexOf('src="./v5-map-story-reference-data.js"')<html.indexOf('src="./v5-map-npc-card.js"'));
 const ctx=vm.createContext({});for(const n of ['v5-native-map-landmark-data.js','v5-map-wiki-reference-data.js','v5-map-wiki-resolver.js','v5-map-story-reference-data.js','v5-map-crossing-reference-data.js','v5-map-npc-card.js'])vm.runInContext(read(n),ctx);
 const common=require('../v5-map-npc-card.js');
 for(const [area,region,key] of [['Mossdeep City','Hoenn',['hoenn:mossdeep-city','trainers','npc:hoenn:mossdeep-city:gym-leader-tate-and-liza']],['Dragonspiral Tower','Unova',['unova:dragonspiral-tower','exits','dragonspiral-entry-stair']]]){
  const ref=R.read(area,region),k=JSON.stringify(key),expected=common.guideObjectiveDescriptor(ref,k);
  a.ok(expected);a.deepEqual(JSON.parse(JSON.stringify(ctx.V5MapNpcCard.guideObjectiveDescriptor(ref,k))),expected);
 }
});

test('source-reviewed floor groups retain their exact original literal',()=>{
 const literal=read('v5-map-story-reference-data.js').match(/^const reviewedFloorGroups=Object\.freeze\(\[[\s\S]*?\]\);$/m)?.[0];
 a.ok(literal);a.equal(crypto.createHash('sha256').update(literal).digest('hex'),'c4ed22509106b6ebb5d8a15c03de32a517e027f0df3cf7cc4d2178bebfdd418c');
 const groups=require('../v5-map-story-reference-data.js').reviewedFloorGroups;a.equal(groups.length,27);a.ok(Object.isFrozen(groups));
 a.ok(!read('v5-map-npc-card.js').includes('const reviewedFloorGroups=Object.freeze('));
});

test('Wiki-only original contexts are isolated data, preserving the aggregate API and browser load order',()=>{
 const wiki=require('../v5-map-wiki-reference-data.js'),aggregate=require('../v5-map-story-reference-data.js'),story=read('v5-map-story-reference-data.js');
 a.equal(Object.keys(wiki).length,13);a.ok(Object.isFrozen(wiki));for(const [name,value] of Object.entries(wiki)){a.ok(Object.isFrozen(value));a.equal(aggregate[name],value);a.ok(!story.includes('const '+name+'=Object.freeze('));}
 const ctx=vm.createContext({});vm.runInContext(read('v5-map-wiki-reference-data.js'),ctx);vm.runInContext(story,ctx);
 a.deepEqual(JSON.parse(JSON.stringify(ctx.V5MapStoryReferenceData)),JSON.parse(JSON.stringify(aggregate)));
 const missing=vm.createContext({});vm.runInContext(story,missing);for(const name of Object.keys(wiki))a.equal(Object.keys(missing.V5MapStoryReferenceData[name]).length,0);
 a.deepEqual(JSON.parse(JSON.stringify(missing.V5MapStoryReferenceData.reviewedFloorGroups)),JSON.parse(JSON.stringify(aggregate.reviewedFloorGroups)));
});

test('Wiki selection is isolated from Guide guards and fails closed if the resolver is unavailable',()=>{
 const html=read('unova-local-review.html'),name='v5-map-wiki-resolver.js',script='src="./'+name+'"';
 a.ok(html.indexOf(script)>=0&&html.indexOf(script)<html.indexOf('src="./v5-map-npc-card.js"'));
 const source=read('v5-map-npc-card.js');a.ok(!source.includes('function wikiRewardRoomDescriptor('));a.ok(!source.includes('function wikiMapDescriptor('));
 const load=include=>{const ctx=vm.createContext({});for(const file of ['v5-native-map-landmark-data.js','v5-map-wiki-reference-data.js','v5-map-story-reference-data.js','v5-map-crossing-reference-data.js',...(include?[name]:[]),'v5-map-npc-card.js'])vm.runInContext(read(file),ctx);return ctx.V5MapNpcCard;};
 const browser=load(true),missing=load(false),common=require('../v5-map-npc-card.js'),data=require('../v5-map-story-reference-data.js'),normalize=x=>JSON.parse(JSON.stringify(x));
 const s=data.wikiSourceItemRooms[0],ref=R.read(s.area,s.region),goal=JSON.stringify([s.routeId,'items',s.item.id]),expected=common.wikiMapDescriptor(ref,goal,s.region,s.area);
 a.ok(expected?.wikiSourceItemRoomOnly);a.deepEqual(normalize(browser.wikiMapDescriptor(ref,goal,s.region,s.area)),expected);
 a.equal(missing.wikiMapDescriptor(ref,goal,s.region,s.area),null);a.ok(missing.wikiMapRecord(ref,goal,s.region,s.area));
 for(const q of [common,browser,missing])a.equal(q.guideObjectiveDescriptor(ref,goal),null);
 const guideRef=R.read('Mossdeep City','Hoenn'),guideGoal=JSON.stringify(['hoenn:mossdeep-city','trainers','npc:hoenn:mossdeep-city:gym-leader-tate-and-liza']),guide=common.guideObjectiveDescriptor(guideRef,guideGoal);
 a.ok(guide);a.deepEqual(normalize(missing.guideObjectiveDescriptor(guideRef,guideGoal)),guide);
 const mall=R.read('Shopping Mall','Unova'),mallGoal=JSON.stringify(['unova:shopping-mall-nine','trainers','npc:unova:shopping-mall-nine:waitress-flo']);
 a.equal(browser.wikiMapDescriptor(mall,mallGoal,'Unova','Shopping Mall').script,3098);a.equal(missing.wikiMapDescriptor(mall,mallGoal,'Unova','Shopping Mall'),null);
});
