const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('../v5-route-tools');
const root=path.join(__dirname,'..'),routes=vm.runInNewContext(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8')+'\nV5Routes;');
test('early-route gift NPC references preserve existing item checkpoints',()=>{
 A.validate(routes);
 const expected={"kanto:route-1":[{"id":"interaction:kanto:route-1:mart-employee","itemIds":["mart-potion"]}],"kanto:viridian-city":[{"id":"interaction:kanto:viridian-city:dream-eater-man","itemIds":["dream-eater"]}],"kanto:pewter-city":[{"id":"interaction:kanto:pewter-city:museum-scientist","itemIds":["museum-amber"]},{"id":"interaction:kanto:pewter-city:east-exit-npc","itemIds":["east-shoes"]},{"id":"interaction:kanto:pewter-city:museum-seismic-npc","itemIds":["museum-seismic"]}],"johto:route-29":[{"id":"interaction:johto:route-29:catch-tutorial","itemIds":["catch-balls"]},{"id":"interaction:johto:route-29:tuscany","itemIds":["tuscany-spoon"]}],"johto:route-30":[{"id":"interaction:johto:route-30:apricorn-man","itemIds":["apricorn-box"]},{"id":"interaction:johto:route-30:mr-pokemon","itemIds":["mystery-egg","exp-share"]}],"johto:route-31":[{"id":"interaction:johto:route-31:gate-guide","itemIds":["gate-recorder"]},{"id":"interaction:johto:route-31:mail-recipient","itemIds":["mail-rest"]}],"johto:route-32":[{"id":"interaction:johto:route-32:seed-npc","itemIds":["seed"]},{"id":"interaction:johto:route-32:fishing-npc","itemIds":["rod"]},{"id":"interaction:johto:route-32:frieda","itemIds":["barb"]},{"id":"interaction:johto:route-32:roar-npc","itemIds":["roar"]},{"id":"interaction:johto:route-32:kurt-fan","itemIds":["lure"]}],"hoenn:oldale-town":[{"id":"interaction:hoenn:oldale-town:mart-employee","itemIds":["mart-potion"]}],"hoenn:route-104":[{"id":"interaction:hoenn:route-104:chesto-woman","itemIds":["north-chesto"]},{"id":"interaction:hoenn:route-104:bullet-seed-boy","itemIds":["bullet-seed"]},{"id":"interaction:hoenn:route-104:flower-shop-girl","itemIds":["wailmer-pail"]},{"id":"interaction:hoenn:route-104:white-herb-girl","itemIds":["white-herb"]}],"hoenn:petalburg-woods":[{"id":"interaction:hoenn:petalburg-woods:devon-employee","itemIds":["devon-ball"]},{"id":"interaction:hoenn:petalburg-woods:miracle-seed-npc","itemIds":["miracle-seed"]}],"sinnoh:route-202":[{"id":"interaction:sinnoh:route-202:catching-guide","itemIds":["tutorial-pokeballs"]}],"sinnoh:route-207":[{"id":"interaction:sinnoh:route-207:rival-guide","itemIds":["dowsing","seeker"]}]};
 for(const [id,entries] of Object.entries(expected)){
  const r=routes.find(x=>x.id===id),c=JSON.parse(fs.readFileSync(path.join(root,'routes',id.replace(':','-')+'.json'),'utf8'));
  a.equal(JSON.stringify(r),JSON.stringify(c));
  const seen=new Set();
  for(const e of entries){
   const found=r.npcs.filter(n=>n.id===e.id);a.equal(found.length,1);
   const n=found[0];a.equal(JSON.stringify(n.itemIds),JSON.stringify(e.itemIds));
   a.match(n.verification,/not independently established/);
   for(const k of n.itemIds){a.ok(!seen.has(k));seen.add(k);const item=r.items.find(x=>x.id===k);a.equal(item.kind,'gift');a.ok(n.role.includes(item.name));a.ok(n.location.includes(item.location));}
  }
 }
});
