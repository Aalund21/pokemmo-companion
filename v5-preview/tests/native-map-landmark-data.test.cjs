'use strict';
const a=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8');
const keys=['nativeSinnohSigns','nativeSignRoles','nativeGbaSigns','nativeGbaServices','nativeJohtoSigns'];
test('landmark extraction preserves all original source identity tables apart from formatting',()=>{
 const file=read('v5-native-map-landmark-data.js'),lines=keys.map(k=>file.match(new RegExp('^const '+k+'=Object\\.freeze\\([\\s\\S]*?\\);$','m'))?.[0]?.replace(/\n[ \t]*/g,''));
 a.ok(lines.every(Boolean));
 a.equal(crypto.createHash('sha256').update(lines.join('\n')).digest('hex'),'7a9a444ea7c94a614c67cacc1de1c54ced8de5c9f1eee9f266a93939e8456492');
 const data=require('../v5-native-map-landmark-data.js');a.deepEqual(Object.keys(data),keys);a.ok(keys.every(k=>Object.isFrozen(data[k])));
 const logic=read('v5-map-npc-card.js');a.ok(keys.every(k=>!logic.includes('const '+k+'=Object.freeze(')));
});
test('browser loads the small landmark module ahead of NPC logic and exact original sign reference is unchanged',()=>{
 const html=read('unova-local-review.html');
 a.ok(html.indexOf('src="./v5-native-map-landmark-data.js"')>=0&&html.indexOf('src="./v5-native-map-landmark-data.js"')<html.indexOf('src="./v5-map-npc-card.js"'));
 const ctx=vm.createContext({});
 vm.runInContext(read('v5-native-map-landmark-data.js'),ctx);vm.runInContext(read('v5-map-npc-card.js'),ctx);
 const marker={key:'o8',script:22,graphics:91,x:176,z:744,role:'Map signpost · native object',type:'object'};
 const common=require('../v5-map-npc-card.js').nativeSignReference('Sinnoh','3',marker);
 a.ok(common);a.deepEqual(JSON.parse(JSON.stringify(ctx.V5MapNpcCard.nativeSignReference('Sinnoh','3',marker))),common);
 a.equal(ctx.V5MapNpcCard.nativeSignReference('Sinnoh','3',{...marker,x:177}),null);
});

test('an older cached viewer without the landmark module keeps the core Guide and never invents sign data',()=>{
 const ctx=vm.createContext({});vm.runInContext(read('v5-map-npc-card.js'),ctx);
 a.equal(typeof ctx.V5MapNpcCard.guideObjectiveDescriptor,'function');
 a.equal(ctx.V5MapNpcCard.nativeSignReference('Sinnoh','3',{key:'o8',script:22,graphics:91,x:176,z:744,role:'Map signpost · native object',type:'object'}),null);
});
