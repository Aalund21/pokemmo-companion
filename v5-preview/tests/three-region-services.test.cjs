const test=require('node:test'),assert=require('node:assert/strict');
// Pin the original service leads independently of later gift references in these areas.
const services={
  "kanto:cerulean-city": [
    "crafting"
  ],
  "kanto:vermilion-city": [
    "farfetchd-trader"
  ],
  "kanto:route-18": [
    "lickitung-trader"
  ],
  "kanto:cinnabar-island": [
    "fossil-lab",
    "lab-trades"
  ],
  "kanto:fuchsia-city": [
    "move-deleter"
  ],
  "kanto:silph-co": [
    "healing-woman"
  ],
  "kanto:pokemon-tower": [
    "healing-zone"
  ],
  "hoenn:route-117": [
    "breeding"
  ],
  "hoenn:route-124": [
    "shard-trader"
  ],
  "hoenn:weather-institute": [
    "rest-bed",
    "pc"
  ],
  "hoenn:trainer-hill": [
    "healing",
    "pc"
  ],
  "sinnoh:oreburgh-city": [
    "fossil-revival"
  ],
  "sinnoh:route-213": [
    "hotel-healer"
  ],
  "sinnoh:valor-lakefront": [
    "reception-healer",
    "dex-diploma"
  ],
  "sinnoh:route-216": [
    "lodge-healing"
  ],
  "sinnoh:route-227": [
    "house-healing"
  ],
  "sinnoh:snowpoint-city": [
    "fight-area-port"
  ],
  "sinnoh:route-226": [
    "meister"
  ]
};
test('Source-listed service leads do not become collection objectives',() => {
 const A=require('../v5-route-tools.js');
 for(const [id,suffixes] of Object.entries(services)){
  const r=require('../routes/'+id.replace(':','-')+'.json');
  const byId=new Map(r.npcs.map(n=>[n.id,n]));
  assert.equal(byId.size,r.npcs.length,`duplicate NPC in ${id}`);
  const other=A.areaNPCs(r).other;
  for(const suffix of suffixes){
   const key=`interaction:${id}:${suffix}`, entry=byId.get(key);
   assert.ok(entry,`missing service lead ${key}`);
   assert.deepEqual(entry.itemIds,[],key);
   assert.match(entry.verification,/not established/,key);
   assert.ok(other.some(x=>x.entry.id===key),`missing NPC view for ${key}`);
  }
 }
});
