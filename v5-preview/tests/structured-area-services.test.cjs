const test=require('node:test'),assert=require('node:assert/strict');
// Pin the original service leads independently of later gift references in these areas.
const services={
  "unova:nacrene-city": [
    "fossil-revival"
  ],
  "unova:route-7": [
    "field-healer",
    "house-trader"
  ],
  "unova:route-6": [
    "field-healer"
  ],
  "unova:opelucid-city": [
    "draco-meteor-tutor"
  ],
  "unova:route-18": [
    "house-healer"
  ],
  "unova:n-s-castle": [
    "anthea-healer",
    "castle-pc",
    "return-shuttle"
  ],
  "johto:route-34": [
    "daycare"
  ],
  "johto:mahogany-town": [
    "souvenir-shop"
  ],
  "johto:ruins-of-alph": [
    "fossil-revival"
  ],
  "johto:goldenrod-tunnel": [
    "haircut-younger",
    "haircut-older",
    "bargain-shop",
    "herb-shop"
  ],
  "johto:moomoo-farm": [
    "milk-service"
  ],
  "johto:indigo-plateau": [
    "crafting-service"
  ]
};
test('Existing area service leads appear without adding collection objectives',() => {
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
