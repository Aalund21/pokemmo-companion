const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),A=require('../v5-route-tools.js'),O=require('../v5-story-opponents.js');
const root=path.join(__dirname,'..'),routes=JSON.parse(fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const ids=['unova-nuvema-town','unova-route-2','unova-route-3','unova-striaton-city','unova-route-4','unova-route-5','unova-twist-mountain','unova-route-8','unova-castelia-city','unova-driftveil-city'];
test('early and late detailed Unova rival variants match route source files and bundle',()=>{let count=0,slots=0;for(const id of ids){const r=JSON.parse(fs.readFileSync(path.join(root,'routes',id+'.json'),'utf8'));assert.deepEqual(routes.find(x=>x.id===r.id),r);for(const t of r.trainers.filter(t=>t.variantSource&&!t.gymActivityId)){assert.equal(t.teamVariants.length,3);for(const v of t.teamVariants){assert.deepEqual(v.species,v.team.map(p=>p.species));assert.equal(v.team.length,t.team.length);for(const p of v.team){assert.ok(p.species&&p.ability&&Number.isInteger(p.level)&&p.moves.length&&p.moves.length<=4&&Object.hasOwn(p,'heldItem'));slots++}count++}}}assert.equal(count,33);assert.equal(slots,105)});
test('missing Route 4 rival has all three branches and distinct held item information',()=>{const r=routes.find(x=>x.id==='unova:route-4'),t=r.trainers.find(x=>x.name==='Rival Cheren');assert.equal(t.listedReward,1748);const b=A.selectBattleStage(t),v=t.teamVariants.find(v=>v.starter==='Tepig');assert.equal(v.team[2].heldItem,'Oran Berry');assert.equal(O.scope(r,t,b,'Tepig','test').source[3].species,'Dewott');assert.equal(O.scope(r,t,b,'Snivy','test').source[3].species,'Pignite');assert.equal(O.scope(r,t,b,'Oshawott','test').source[3].species,'Servine')});
// Pin every reviewed NPC from the last passing combined candidate, not the growing total.
const knownNpcSuffixes={
  "nacrene-city": [
    "fossil-revival"
  ],
  "route-7": [
    "field-healer",
    "house-trader"
  ],
  "route-6": [
    "field-healer"
  ],
  "nuvema-town": [
    "mother",
    "juniper",
    "cedric",
    "looker",
    "bianca-father"
  ],
  "twist-mountain": [
    "badge-worker",
    "fossil-worker",
    "alder"
  ],
  "castelia-city": [
    "thumb-scientist",
    "outsider-rewards",
    "battle-clerk",
    "battle-scientist",
    "rest-hiker",
    "studio-npc",
    "flash-npc",
    "iris",
    "eviolite-scientist"
  ],
  "driftveil-city": [
    "pledge-tutor",
    "move-lover",
    "basculin-trader",
    "expert-belt-npc",
    "shell-bell-npc"
  ],
  "route-4": [
    "badge-worker",
    "juniper"
  ],
  "route-5": [
    "gourmet-maid",
    "alder"
  ],
  "route-8": [
    "weather-parasol-lady",
    "facade-parasol-lady"
  ],
  "opelucid-city": [
    "draco-meteor-tutor"
  ],
  "route-9": [
    "fling-gift",
    "cave-guard"
  ],
  "route-18": [
    "house-healer"
  ],
  "route-13": [
    "treasure-hunter"
  ],
  "route-15": [
    "lillian-trade"
  ],
  "lacunosa-town": [
    "executive-berry"
  ],
  "undella-town": [
    "dive-gift",
    "prism-scale-gift",
    "munchlax-trade"
  ],
  "n-s-castle": [
    "anthea-healer",
    "castle-pc",
    "return-shuttle"
  ]
};
test('nonbattle NPC references retain source provenance and do not become duplicate checklist objectives',()=>{
 const unova=routes.filter(r=>r.region==='Unova');
 for(const r of unova){
  const npcs=r.npcs||[];
  assert.equal(new Set(npcs.map(n=>n.id)).size,npcs.length,`duplicate NPC in ${r.id}`);
  for(const n of npcs){
   assert.ok(n.source&&n.location&&n.role,`incomplete provenance for ${n.id}`);
   assert.ok(!r.items.some(x=>x.id===n.id)&&!r.trainers.some(x=>x.id===n.id),`objective identity reused by ${n.id}`);
   assert.ok(n.itemIds.every(id=>r.items.some(x=>x.id===id)),`missing linked item for ${n.id}`);
  }
 }
 for(const [area,suffixes] of Object.entries(knownNpcSuffixes)){
  const route=unova.find(r=>r.id===`unova:${area}`);
  assert.ok(route,`missing reviewed area ${area}`);
  const ids=new Set((route.npcs||[]).map(n=>n.id));
  for(const suffix of suffixes) assert.ok(ids.has(`interaction:unova:${area}:${suffix}`),`missing reviewed NPC ${area}:${suffix}`);
 }
});

test('Route 10 Cheren retains all exact starter-specific moves and held items',()=>{const r=routes.find(x=>x.id==='unova:route-10'),t=r.trainers.find(t=>t.name==='Rival Cheren');assert.deepEqual(r,require('../routes/unova-route-10.json'));assert.equal(t.listedReward,3344);assert.equal(t.rematchListed,false);assert.equal(t.teamVariants.length,3);for(const v of t.teamVariants){assert.deepEqual(v.species,v.team.map(p=>p.species));assert.equal(v.team.length,5);assert.ok(v.team.every(p=>p.moves.length===4&&p.ability&&p.heldItem));const selected=O.scope(r,t,A.selectBattleStage(t),v.starter,'test').source;assert.equal(selected[4].species,v.species[4]);assert.equal(selected[4].level,44);}assert.equal(t.teamVariants[0].team[2].heldItem,'Rindo Berry');assert.equal(t.teamVariants[1].team[2].heldItem,'Passho Berry');assert.equal(t.teamVariants[2].team[3].ability,'Torrent');});

test('N first four story battles and Mars preserve exact species, levels and source details',()=>{for(const [id,name,n,reward,disguise] of [['unova:accumula-town','N',2,380,'Purrloin'],['unova:nacrene-city','N',4,1140,'Pidove'],['unova:nimbasa-city','N',5,1976,'Sigilyph'],['unova:chargestone-cave','N',4,2280,'Joltik'],['sinnoh:valley-windworks','Commander Mars',2,1280,null]]){const r=routes.find(x=>x.id===id),t=r.trainers.find(x=>x.name===name);assert.deepEqual(r,require('../routes/'+id.replace(':','-')+'.json'));assert.equal(t.team.length,n);assert.equal(t.listedReward,reward);assert.equal(t.rematchListed,false);assert.ok(t.team.every(p=>p.moves.length&&p.moves.length<=4&&p.ability&&p.heldItem));if(disguise){assert.match(t.note,new RegExp(disguise));assert.equal(t.team[0].ability,'Illusion');assert.match(t.source,/oldid=62429/);}}const t=routes.find(r=>r.id==='unova:accumula-town').trainers.find(t=>t.name==='N');assert.equal(t.team[0].moves.length,2);assert.equal(t.team[1].moves.length,3);});
