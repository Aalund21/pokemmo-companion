'use strict';
const a=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8'),R=require('./regional-room-appearance-fixtures.cjs');
const keys=['plasmaTrainerRooms','reviewedTrainerGroupScenes','reviewedRegionalCollectionRooms','reviewedMmoTrainerAreas','reviewedUnovaCollectibleAreas','pairedTrainerRooms','unovaCollectionRooms','unovaStoryLandmarks'];
test('all original story room reference tables move without changing a literal',()=>{
 const s=read('v5-map-story-reference-data.js'),lines=keys.map(k=>s.match(new RegExp('^const '+k+'=Object\\.freeze\\(.*\\);$','m'))?.[0]);a.ok(lines.every(Boolean));
 a.equal(crypto.createHash('sha256').update(lines.join('\n')).digest('hex'),'d2a1d2eb8212735c70547dcef5b90cff9c37f5d8e556e94920bcc10a202666ab');
 const data=require('../v5-map-story-reference-data.js');a.deepEqual(Object.keys(data),keys);a.ok(keys.every(k=>Object.isFrozen(data[k])));
 a.ok(keys.every(k=>!read('v5-map-npc-card.js').includes('const '+k+'=Object.freeze(')));
});
test('actual browser loader order and exact paired trainer/Unova story descriptors match CommonJS',()=>{
 const html=read('unova-local-review.html');a.ok(html.indexOf('src="./v5-map-story-reference-data.js"')>=0&&html.indexOf('src="./v5-map-story-reference-data.js"')<html.indexOf('src="./v5-map-npc-card.js"'));
 const ctx=vm.createContext({});for(const n of ['v5-native-map-landmark-data.js','v5-map-story-reference-data.js','v5-map-npc-card.js'])vm.runInContext(read(n),ctx);
 const common=require('../v5-map-npc-card.js');
 for(const [area,region,key] of [['Mossdeep City','Hoenn',['hoenn:mossdeep-city','trainers','npc:hoenn:mossdeep-city:gym-leader-tate-and-liza']],['Dragonspiral Tower','Unova',['unova:dragonspiral-tower','exits','dragonspiral-entry-stair']]]){
  const ref=R.read(area,region),k=JSON.stringify(key),expected=common.guideObjectiveDescriptor(ref,k);
  a.ok(expected);a.deepEqual(JSON.parse(JSON.stringify(ctx.V5MapNpcCard.guideObjectiveDescriptor(ref,k))),expected);
 }
});
