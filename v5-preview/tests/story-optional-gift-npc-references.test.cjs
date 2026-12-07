const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('../v5-route-tools');
const root=path.join(__dirname,'..'),routes=vm.runInNewContext(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8')+'\nV5Routes;');
test('story and optional NPC rewards retain existing item identities and provenance',()=>{
 A.validate(routes);
 const expected={"kanto:saffron-city":[{"id":"interaction:kanto:saffron-city:copycat","itemIds":["mimic"]},{"id":"interaction:kanto:saffron-city:mr-psychic","itemIds":["psychic"]}],"hoenn:fallarbor-town":[{"id":"interaction:hoenn:fallarbor-town:mart-girl","itemIds":["tm-metronome"]},{"id":"interaction:hoenn:fallarbor-town:west-house-man","itemIds":["tm-natural-gift"]},{"id":"interaction:hoenn:fallarbor-town:cozmo","itemIds":["tm-return"]}],"sinnoh:sunyshore-city":[{"id":"interaction:sinnoh:sunyshore-city:jasmine","itemIds":["hm-waterfall"]}],"sinnoh:celestic-town":[{"id":"interaction:sinnoh:celestic-town:grandmother","itemIds":["hm-surf"]},{"id":"interaction:sinnoh:celestic-town:center-npc","itemIds":["great-ball"]},{"id":"interaction:sinnoh:celestic-town:shop-npc","itemIds":["choice-specs","blackglasses","wise-glasses"]},{"id":"interaction:sinnoh:celestic-town:black-belt","itemIds":["analog-watch"]}],"sinnoh:fight-area":[{"id":"interaction:sinnoh:fight-area:fisherman","itemIds":["super-rod"]},{"id":"interaction:sinnoh:fight-area:mart-lady","itemIds":["scope-lens"]}],"sinnoh:fuego-ironworks":[{"id":"interaction:sinnoh:fuego-ironworks:mr-fuego","itemIds":["star-piece-gift"]}],"unova:anville-town":[{"id":"interaction:unova:anville-town:depot-agent","itemIds":["rare-candy"]}],"unova:desert-resort":[{"id":"interaction:unova:desert-resort:black-clad-man","itemIds":["soft-sand"]},{"id":"interaction:unova:desert-resort:juniper","itemIds":["ragecandybar"]}],"johto:team-rocket-hq":[{"id":"interaction:johto:team-rocket-hq:lance","itemIds":["b2f-hm-whirlpool"]}],"kanto:s-s-anne":[{"id":"interaction:kanto:s-s-anne:captain","itemIds":["hm-cut-12"]}],"unova:relic-castle":[{"id":"interaction:unova:relic-castle:backpacker","itemIds":["cover-fossil-1","plume-fossil-2"]},{"id":"interaction:unova:relic-castle:ryoku","itemIds":["tm-nasty-plot-12"]}],"kanto:safari-zone":[{"id":"interaction:kanto:safari-zone:secret-house","itemIds":["hm-surf-12"]}]};
 for(const [id,entries] of Object.entries(expected)){
  const r=routes.find(x=>x.id===id),c=JSON.parse(fs.readFileSync(path.join(root,'routes',id.replace(':','-')+'.json'),'utf8'));
  a.equal(JSON.stringify(r),JSON.stringify(c));
  const seen=new Set();
  for(const e of entries){
   const found=r.npcs.filter(n=>n.id===e.id);a.equal(found.length,1);
   const n=found[0];a.equal(JSON.stringify(n.itemIds),JSON.stringify(e.itemIds));
   a.match(n.verification,/not independently established/);
   for(const k of n.itemIds){a.ok(!seen.has(k));seen.add(k);const item=r.items.find(x=>x.id===k);a.equal(item.kind,'gift');a.ok(n.role.includes(item.name));a.ok(n.location.includes(item.location));a.equal(n.source,item.source||r.source.revision||r.source.url);}
  }
 }
 const relic=routes.find(x=>x.id==='unova:relic-castle');a.equal(relic.items.filter(x=>x.choiceGroup==='relic-fossil').length,2);a.match(relic.npcs.find(x=>x.id.endsWith(':backpacker')).role,/Alternatives/);
 const fuego=routes.find(x=>x.id==='sinnoh:fuego-ironworks');a.ok(fuego.exchangeReferences.some(x=>x.id==='four-shards'));a.ok(!fuego.npcs.some(n=>n.itemIds.includes('four-shards')));
});
