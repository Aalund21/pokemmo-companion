const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('../v5-route-tools');
const root=path.join(__dirname,'..'),routes=vm.runInNewContext(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8')+'\nV5Routes;');
test('structured NPC service references preserve item identities and uncertainty',()=>{
 A.validate(routes);
 const expected={"kanto:route-2":["interaction:kanto:route-2:abra-trade"],"johto:violet-city":["interaction:johto:violet-city:shard-exchange"],"hoenn:pacifidlog-town":["interaction:hoenn:pacifidlog-town:horsea-trade"],"hoenn:route-111":["interaction:hoenn:route-111:trainer-hill-services","interaction:hoenn:route-111:old-lady-rest","interaction:hoenn:route-111:secret-power-boy"],"hoenn:route-113":["interaction:hoenn:route-113:glassblower"],"hoenn:lavaridge-town":["interaction:hoenn:lavaridge-town:herb-shop","interaction:hoenn:lavaridge-town:go-goggles-may"],"sinnoh:route-228":["interaction:sinnoh:route-228:ultimate-move-tutor"],"sinnoh:floaroma-meadow":["interaction:sinnoh:floaroma-meadow:honey-vendor"]};
 for(const [id,npcIds] of Object.entries(expected)){
  const r=routes.find(x=>x.id===id),c=JSON.parse(fs.readFileSync(path.join(root,'routes',id.replace(':','-')+'.json'),'utf8'));
  a.equal(JSON.stringify(r),JSON.stringify(c));
  for(const key of npcIds){
   const hits=r.npcs.filter(n=>n.id===key);a.equal(hits.length,1);
   const n=hits[0];a.match(n.verification,/current game behavior and exact tiles not established/);
   a.match(n.source,/^https:\/\//);
   a.ok(n.itemIds.every(i=>r.items.some(x=>x.id===i)));
  }
 }
});
