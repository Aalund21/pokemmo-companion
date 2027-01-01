'use strict';
const a=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'..',n),'utf8'),Q=require('../v5-map-npc-card.js'),D=require('../v5-map-crossing-reference-data.js');
test('all 152 original crossing identities remain byte-for-byte unchanged in their data-only module',()=>{
 const literal=read('v5-map-crossing-reference-data.js').match(/^const guideCrossingRefs=Object\.freeze\(\{[\s\S]*?\}\);$/m)?.[0];
 a.ok(literal);const original=literal.replace(/ ,\n "kanto:route-5\|handoff:kanto:underground-route-5-6"[^\n]*\n/,'\n').replace(/^ "johto:(?:goldenrod-city\|handoff:johto:route-35|route-35\|handoff:johto:national-park|national-park\|handoff:johto:route-36|ecruteak-city\|handoff:johto:route-38|olivine-city\|handoff:johto:glitter-lighthouse|route-38\|handoff:johto:ecruteak-city|ecruteak-city\|handoff:johto:route-42|mahogany-town\|handoff:johto:route-43|route-43\|handoff:johto:mahogany-town|mahogany-town\|handoff:johto:team-rocket-hq|route-44\|handoff:johto:ice-path|ice-path\|handoff:johto:blackthorn-city|blackthorn-city\|handoff:johto:dragon-s-den|goldenrod-radio-tower\|handoff:johto:goldenrod-city|goldenrod-city\|handoff:johto:goldenrod-tunnel|goldenrod-tunnel\|handoff:johto:goldenrod-city|dragon-s-den\|handoff:johto:blackthorn-city|ecruteak-city\|handoff:johto:bellchime-trail|bellchime-trail\|handoff:johto:bell-tower|bellchime-trail\|handoff:johto:ecruteak-city|bell-tower\|handoff:johto:bellchime-trail|route-46\|handoff:johto:route-29)"[^\n]*\n/gm,'');a.equal(crypto.createHash('sha256').update(original.replace(/^ "hoenn:(?:route-104\|handoff:hoenn:petalburg-woods|petalburg-woods\|handoff:hoenn:route-104|route-116\|handoff:hoenn:rusturf-tunnel|rusturf-tunnel\|handoff:hoenn:route-116|route-112\|handoff:hoenn:fiery-path|fiery-path\|handoff:hoenn:route-112|route-114\|handoff:hoenn:meteor-falls|meteor-falls\|handoff:hoenn:route-115|verdanturf-town\|handoff:hoenn:rusturf-tunnel|mt-chimney\|handoff:hoenn:jagged-pass|jagged-pass\|handoff:hoenn:route-112|route-119\|handoff:hoenn:weather-institute|weather-institute\|handoff:hoenn:route-119|route-122\|handoff:hoenn:mt-pyre|mt-pyre\|handoff:hoenn:route-122|jagged-pass\|handoff:hoenn:magma-hideout|magma-hideout\|handoff:hoenn:jagged-pass|mossdeep-city\|handoff:hoenn:mossdeep-space-center|mossdeep-city\|hoenn-space-center-return|route-131\|handoff:hoenn:sky-pillar|sky-pillar\|handoff:hoenn:route-131)"[^\n]*\n/gm,'')).digest('hex'),'24d4e81185e6ec0250a94b14122822091d8621849667d6a3ed5b997d1f4eaab1');a.equal(Object.keys(D.guideCrossingRefs).length,196);
 a.ok(Object.isFrozen(D));a.ok(Object.isFrozen(D.guideCrossingRefs));a.ok(!read('v5-map-npc-card.js').includes('const guideCrossingRefs=Object.freeze({'));
});
test('browser and server resolve all exact crossing descriptors identically; missing data safely suppresses them',()=>{
 const html=read('unova-local-review.html'),script='src="./v5-map-crossing-reference-data.js"';a.ok(html.indexOf(script)>=0&&html.indexOf(script)<html.indexOf('src="./v5-map-npc-card.js"'));
 const ctx=vm.createContext({}),old=vm.createContext({});
 for(const n of ['v5-native-map-landmark-data.js','v5-map-story-reference-data.js','v5-map-crossing-reference-data.js','v5-map-npc-card.js'])vm.runInContext(read(n),ctx);
 for(const n of ['v5-native-map-landmark-data.js','v5-map-story-reference-data.js','v5-map-npc-card.js'])vm.runInContext(read(n),old);
 for(const [k,e] of Object.entries(D.guideCrossingRefs)){
  const [routeId,id]=k.split('|'),ref={routeId,region:e.region,area:e.area,requestedArea:e.area,collectibles:[],gifts:[],trainers:[],npcs:[]},key=JSON.stringify([routeId,'exits',id]),expected={...e,kind:'exits',id,key:e.goal.key,expected:'warp'};
  a.deepEqual(Q.guideObjectiveDescriptor(ref,key),expected,k);
  a.deepEqual(JSON.parse(JSON.stringify(ctx.V5MapNpcCard.guideObjectiveDescriptor(ref,key))),expected,k);
  a.equal(Q.guideObjectiveDescriptor({...ref,area:'Wrong area'},key),null,k);
  a.equal(old.V5MapNpcCard.guideObjectiveDescriptor(ref,key),null,k);
 }
});
