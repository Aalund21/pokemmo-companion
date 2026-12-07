const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('../v5-route-tools');
const root=path.join(__dirname,'..'),routes=vm.runInNewContext(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8')+'\nV5Routes;');
test('interior gift references preserve original objectives, story conditions and gift Pokemon notes',()=>{
 A.validate(routes);a.equal(routes.length,348);
 const expected={"hoenn:weather-institute":[{"id":"interaction:hoenn:weather-institute:head-scientist","itemIds":["castform"]}],"johto:mt-mortar":[{"id":"interaction:johto:mt-mortar:kiyo","itemIds":["basement-tyrogue-1"]}],"kanto:silph-co":[{"id":"interaction:kanto:silph-co:employee-lapras","itemIds":["7f-lapras"]},{"id":"interaction:kanto:silph-co:president","itemIds":["11f-master-ball"]}],"johto:goldenrod-tunnel":[{"id":"interaction:johto:goldenrod-tunnel:radio-director","itemIds":["tm-sleep-talk-7","card-key-8"]}],"kanto:four-island":[{"id":"interaction:kanto:four-island:northeast-house-man","itemIds":["tm-body-slam-5"]}],"kanto:victory-road":[{"id":"interaction:kanto:victory-road:exit-move-tutor","itemIds":["tm-double-edge-3f"]}],"unova:n-s-castle":[{"id":"interaction:unova:n-s-castle:left-room-grunt","itemIds":["ultra-ball-3f"]}],"hoenn:mt-pyre":[{"id":"interaction:hoenn:mt-pyre:northeast-elderly-woman","itemIds":["1f-cleanse-tag-1"]}],"sinnoh:mt-coronet":[{"id":"interaction:sinnoh:mt-coronet:looker","itemIds":["2f-black-flute-6"]}],"hoenn:shoal-cave":[{"id":"interaction:hoenn:shoal-cave:black-belt","itemIds":["focus-band"]}],"sinnoh:solaceon-ruins":[{"id":"interaction:sinnoh:solaceon-ruins:unown-event-npc","itemIds":["green-shard"]}],"johto:ruins-of-alph":[{"id":"interaction:johto:ruins-of-alph:researcher","itemIds":["unown-report"]}],"johto:route-27":[{"id":"interaction:johto:route-27:tohjo-house-woman","itemIds":["tm-sandstorm"]}],"johto:route-26":[{"id":"interaction:johto:route-26:fishing-brother","itemIds":["super-rod"]}],"johto:route-28":[{"id":"interaction:johto:route-28:house-girl","itemIds":["tm-steel-wing"]}],"unova:shopping-mall-nine":[{"id":"interaction:unova:shopping-mall-nine:top-section-worker","itemIds":["thunderstone"]}]};
 for(const [id,entries] of Object.entries(expected)){
  const r=routes.find(x=>x.id===id),c=JSON.parse(fs.readFileSync(path.join(root,'routes',id.replace(':','-')+'.json'),'utf8'));
  a.equal(JSON.stringify(r),JSON.stringify(c));a.equal(new Set(r.npcs.map(n=>n.id)).size,r.npcs.length);
  for(const e of entries){const n=r.npcs.find(n=>n.id===e.id);a.ok(n);a.equal(JSON.stringify(n.itemIds),JSON.stringify(e.itemIds));a.match(n.verification,/not independently established/);
   for(const k of n.itemIds){const item=r.items.find(x=>x.id===k);a.equal(item.kind,'gift');a.equal(r.npcs.filter(p=>p.itemIds?.includes(k)).length,1);a.ok(n.role.includes(item.name));a.ok(n.location.includes(item.location));a.equal(n.source,item.source||r.source.revision||r.source.url);if(item.requirementsUnknown)a.match(n.role,/requirements unverified/);}
  }
 }
 const npc=(id,suffix)=>routes.find(x=>x.id===id).npcs.find(n=>n.id.endsWith(':'+suffix));
 a.match(npc('hoenn:weather-institute','head-scientist').role,/level 25.*not an inventory item/);
 a.match(npc('johto:mt-mortar','kiyo').role,/Level 10.*not ordinary inventory item/);
 a.match(npc('kanto:silph-co','employee-lapras').role,/Gift Pokémon/);
 a.match(npc('hoenn:shoal-cave','black-belt').role,/Low Tide/);
 a.match(npc('unova:n-s-castle','left-room-grunt').role,/no Poké Balls in bag; not a timer/);
});
