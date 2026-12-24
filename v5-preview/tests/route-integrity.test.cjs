/* Compare every bundled route with the canonical standalone record. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('../v5-route-tools.js');
const dir=path.join(__dirname,'../routes');
const bundle=JSON.parse(JSON.stringify(vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;')));
const canonical=fs.readdirSync(dir).filter(x=>x.endsWith('.json')).map(file=>({file,route:JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'))}));
test('every standalone route is included exactly once and matches the browser bundle',()=>{
 A.validate(bundle);
 assert.equal(bundle.length,canonical.length);
 const ids=new Set();
 for(const {file,route:r} of canonical){
  assert.equal(file,r.id.replace(':','-')+'.json');
  assert.ok(!ids.has(r.id),'Duplicate canonical route '+r.id);ids.add(r.id);
  assert.deepEqual(bundle.find(x=>x.id===r.id),r,'Bundled record differs: '+r.id);
 }
});
test('walkthrough data keeps stable IDs, valid levels, explicit source attribution and field requirements',()=>{
 const trainerIds=new Set(),areaNames=new Set();
 const abilities=a=>Array.isArray(a)&&a.every(x=>typeof x==='string'&&x.trim().length>0);
 const team=(a,label)=>{assert.ok(Array.isArray(a),label);for(const p of a){assert.ok(p.species===null||typeof p.species==='string'&&p.species.trim(),label);assert.ok(p.level===null||Number.isInteger(p.level)&&p.level>=1&&p.level<=100,label)}};
 for(const r of bundle){
  assert.equal(r.schemaVersion,1,r.id);
  const area=r.region+'|'+r.name.toLowerCase();assert.ok(!areaNames.has(area),r.id);areaNames.add(area);
  assert.ok(['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(r.region),r.id);
  for(const k of ['url','licenseUrl'])assert.equal(new URL(r.source[k]).protocol,'https:',r.id+' '+k);
  if(r.source.revision!=null)assert.equal(new URL(r.source.revision).protocol,'https:',r.id+' revision');
  assert.equal(r.map.coordinates,null,'Unverified coordinates must remain absent: '+r.id);
  for(const c of r.connections){assert.ok(c.name&&c.direction,r.id);assert.ok(c.requires===null||abilities(c.requires),r.id+' '+c.name)}
  const groups=new Map();
  for(const i of r.items){
   assert.ok(['gift','item','hidden','reward'].includes(i.kind),r.id+' '+i.id);
   assert.ok(i.requires===null||abilities(i.requires),r.id+' '+i.id);
   if(i.alternativeRequires!==undefined)assert.ok(Array.isArray(i.alternativeRequires)&&i.alternativeRequires.length&&i.alternativeRequires.every(x=>abilities(x)&&x.length),i.id);
   if(i.choiceGroup)groups.set(i.choiceGroup,(groups.get(i.choiceGroup)||0)+1);
   if(i.repeat!==undefined)assert.ok(typeof i.repeat==='string'&&i.repeat.trim(),i.id);
  }
  for(const n of groups.values())assert.ok(n>=2,'Choice group must have alternatives: '+r.id);
  for(const t of r.trainers){
   assert.ok(!trainerIds.has(t.id),'Duplicate global trainer ID: '+t.id);trainerIds.add(t.id);
   team(t.team,t.id);
   if(t.requires!==undefined)assert.ok(abilities(t.requires),t.id);
   for(const st of A.battleStages(t)){
    team(st.team,t.id+' '+st.stage);
    assert.ok(st.listedReward===null||Number.isInteger(st.listedReward)&&st.listedReward>=0,t.id);
    const starters=new Set();
    for(const v of st.teamVariants){assert.ok(v.starter&&!starters.has(v.starter),t.id);starters.add(v.starter);assert.equal(v.species.length,st.team.length,t.id)}
   }
  }
 }
});

test('Unova Route 9 tracks four optional pickups while retaining unknown later-access requirements',()=>{
 const r=require('../routes/unova-route-9.json');
 const T=require('../v5-route-tools.js');
 const {items}=r;
 assert.deepEqual(items.map(x=>[x.id,x.kind]),[['baseball-fling','gift'],['mall-lemonade','hidden'],['hp-up','item'],['full-restore','item']]);
 assert.deepEqual(T.npcInteractionCards(r).filter(x=>x.linked.some(i=>i.id==='baseball-fling')).map(x=>x.id),['interaction:unova:route-9:baseball-fling-gift']);
 assert.equal(T.completionSummary([r],{}).itemObjectives,4);
 for(const id of ['hp-up','full-restore']) {
  const pickup=items.find(x=>x.id===id);
  assert.equal(pickup.requires,null);
  assert.equal(pickup.requirementsUnknown,true);
  assert.match(pickup.note,/earlier access not independently reviewed/i);
 }
 assert.equal(T.completionSummary([r],T.setCompletion(r,'items','baseball-fling',{},true)).itemObjectivesDone,1);
 assert.equal(r.map.coordinates,null);
 assert.ok(r.navigationNotes.some(n=>n.includes('not verified map pins')));
});

test('the Moor return notes retain per-item Strength and winter conditions',()=>{
 const r=require('../routes/unova-moor-of-icirrus.json');
 const entrance=require('../routes/unova-route-8.json');
 const T=require('../v5-route-tools.js');
 const item=id=>r.items.find(x=>x.id===id);
 assert.equal(r.items.length,8);
 assert.equal(item('ether').kind,'hidden');
 assert.match(item('ether').note,/Non-winter only and requires Strength/);
 assert.match(item('max-revive').note,/Non-winter only.*return via Route 8/);
 for(const id of ['great-ball','carbos']) {
  assert.equal(T.requirementStatus(item(id),[]).status,'Listed field access missing');
  assert.equal(T.requirementStatus(item(id),['Strength']).status,'Listed field access met');
 }
 for(const id of ['ether','max-revive']) assert.equal(T.requirementStatus(item(id),['Strength']).status,'Requirements unknown');
 assert.match(entrance.navigationNotes[0],/north and return to Route 8 for Bianca and Tubeline Bridge/);
 assert.match(r.navigationNotes[1],/leave the two seasonal pickups unchecked in winter/i);
 assert.equal(r.map.coordinates,null);
});

test('Unova Surf collection loop separates transit, Strength pickups and the post-story reward',()=>{
 const [first,surf,island,lab]=['route-1','route-17','route-18','p2-laboratory'].map(id=>require('../routes/unova-'+id+'.json'));
 const item=(r,id)=>r.items.find(x=>x.id===id);
 for(const [from,to] of [[first,'Route 17'],[surf,'Route 18'],[surf,'P2 Laboratory']]){
  assert.deepEqual(from.connections.find(c=>c.name===to).requires,['Surf']);
 }
 for(const id of ['max-revive','calcium','super-potion']) assert.deepEqual(item(island,id).requires,['Strength']);
 assert.equal(item(island,'waterfall').requires,null);
 assert.match(item(island,'double-team').location,/after story/i);
 assert.match(island.navigationNotes[0],/free party slot.*reported Larvesta Egg/);
 assert.match(island.navigationNotes[2],/After the main story.*Rood.*Double Team/);
 assert.match(surf.navigationNotes[0],/middle current.*Revive.*southernmost current/);
 assert.match(surf.navigationNotes[2],/reverse path.*unverified/);
 assert.match(lab.navigationNotes[0],/Dubious Disc inside.*Thunderbolt outside/);
 for(const r of [first,surf,island,lab]){
  assert.equal(r.map.coordinates,null);
  assert.deepEqual(bundle.find(x=>x.id===r.id).navigationNotes,r.navigationNotes);
 }
});

test('Unova Victory Road collection stays optional and records the ledge TM only once',()=>{
 const approach=require('../routes/unova-route-10.json');
 const cave=require('../routes/unova-victory-road.json');
 const listed=id=>cave.items.find(i=>i.id===id);
 assert.match(approach.navigationNotes[0],/eastern one is the Super Potion.*other two are Foongus/);
 assert.equal(approach.items.length,7);
 assert.equal(cave.items.length,17);
 for(const id of ['revive-1f-1','rare-candy-1f-2']) assert.deepEqual(listed(id).requires,['Surf']);
 assert.equal(listed('ultra-ball-2f-5').kind,'hidden');
 assert.match(listed('tm-taunt-2f-6').note,/Taunt.*Close Combat.*one pickup/);
 assert.equal(cave.items.filter(i=>i.location==='Outer far east edge').length,1);
 assert.match(cave.navigationNotes[0],/Neither pickup is required to reach the League/);
 assert.match(cave.navigationNotes[1],/slides are one-way/);
 assert.match(cave.navigationNotes[2],/Strength.*not an added League gate/);
 assert.equal(cave.map.coordinates,null);
});

test('early Unova return notes separate the first rescue from Surf collection by floor',()=>{
 const [city,route,cave,forest]=['striaton-city','route-3','wellspring-cave','pinwheel-forest'].map(id=>require('../routes/unova-'+id+'.json'));
 assert.match(city.navigationNotes[0],/fountain.*hidden Zinc.*Big Pearl/);
 assert.match(route.navigationNotes[0],/Plasma rescue.*separate Surf visit/);
 assert.deepEqual(route.items.filter(x=>x.requires.includes('Surf')).map(x=>x.id),['full-heal','ether','hp-up']);
 assert.match(cave.navigationNotes[0],/Plasma rescue takes place on 1F.*without Surf/);
 assert.match(cave.navigationNotes[1],/1F.*Ether.*Escape Rope/);
 assert.match(cave.navigationNotes[2],/B1F.*Focus Blast.*Low Sweep.*Flash.*not a required story gate/);
 assert.deepEqual(cave.items.filter(x=>x.requires.includes('Surf')).map(x=>[x.id,x.floor]),[['ether','1F'],['escape-rope','1F'],['tm-low-sweep','B1F'],['tm-focus-blast','B1F']]);
 assert.match(forest.navigationNotes[0],/inner forest.*SilverPowder.*west/);
 assert.equal(cave.map.coordinates,null);
});

test('Route 6 keeps Mistralton’s optional three-floor collection separate from Chargestone',()=>{
 const route=require('../routes/unova-route-6.json');
 const cave=require('../routes/unova-mistralton-cave.json');
 assert.match(route.navigationNotes[0],/story continues northwest.*Chargestone/);
 assert.match(route.navigationNotes[1],/Optional Surf return.*Bug Buzz.*Silk Scarf.*TinyMushroom/);
 assert.deepEqual(route.connections.find(c=>c.name==='Mistralton Cave').requires,['Surf']);
 assert.equal(route.connections.find(c=>c.name==='Chargestone Cave').requires,null);
 assert.equal(cave.items.length,13);
 for(const id of ['hyper','super-1']) assert.deepEqual(cave.items.find(i=>i.id===id).requires,['Strength']);
 assert.match(cave.navigationNotes[0],/Flash improves visibility.*not listed.*condition for entering/);
 assert.match(cave.navigationNotes[2],/2F.*Rock Blast.*Iron/);
 assert.match(cave.navigationNotes[3],/Guidance Chamber.*Rare Candy.*hidden Carbos/);
 assert.equal(cave.map.coordinates,null);
});


test('Unova waterfall detours separate accessible pickups, field gates, and disputed rewards',()=>{
 const [route,forest,approach,shrine]=['route-16','lostlorn-forest','route-14','abundant-shrine'].map(id=>require('../routes/unova-'+id+'.json'));
 const item=(r,id)=>r.items.find(i=>i.id===id);
 assert.equal(route.connections.find(c=>c.name==='Lostlorn Forest').requires,null);
 assert.deepEqual(item(route,'rare').requires,['Cut']);
 for(const id of ['payback','charcoal']) assert.deepEqual(item(route,id).requires,['Strength']);
 assert.equal(item(forest,'big-mushroom').requires,null);
 for(const id of ['rare-candy','protein']) assert.deepEqual(item(forest,id).requires,['Surf','Waterfall']);
 assert.equal(item(forest,'protein').kind,'hidden');
 assert.deepEqual(item(approach,'max-revive').requires,['Surf']);
 assert.equal(item(approach,'bulk-up').requirementsUnknown,true);
 assert.deepEqual(approach.connections.find(c=>c.name==='Abundant Shrine').requires,['Surf','Waterfall']);
 assert.match(approach.navigationNotes[1],/optional out-and-back/);
 assert.equal(shrine.items.length,8);
 assert.equal(shrine.items.filter(i=>i.name==='TinyMushroom'&&i.kind==='hidden').length,2);
 for(const id of ['big-mushroom-7','tm-power-swap-8']) assert.deepEqual(item(shrine,id).requires,['Surf']);
 assert.match(item(shrine,'tm-ally-switch-1').note,/Ally Switch versus Flamethrower.*one checklist entry/);
 for(const r of [route,forest,approach,shrine]){
  assert.equal(r.map.coordinates,null);
  assert.deepEqual(bundle.find(x=>x.id===r.id).navigationNotes,r.navigationNotes);
  assert.ok(r.additionalSources.some(s=>s.url.includes('76529')));
 }
});


test('Unova coastal checklist separates shore, Surf, seasonal trade and underwater scope',()=>{
 const [route,town,bay]=['route-13','undella-town','undella-bay'].map(id=>require('../routes/unova-'+id+'.json'));
 const item=(r,id)=>r.items.find(i=>i.id===id);
 for(const id of ['ether-cut','nugget']) assert.deepEqual(item(route,id).requires,['Cut']);
 assert.deepEqual(item(route,'future-sight').requires,['Strength']);
 for(const id of ['ether-water','heart-scale-shore','heart-scale-hidden']) assert.deepEqual(item(route,id).requires,['Surf']);
 assert.equal(item(route,'heart-scale-hidden').kind,'hidden');
 assert.match(route.navigationNotes[2],/southbound.*return north.*eastern grass branch/);
 assert.equal(item(town,'dive').kind,'gift');
 assert.deepEqual(item(town,'dive').requires,[]);
 assert.match(town.navigationNotes[1],/Cinccino-for-Munchlax.*summer.*seasonal trade/);
 assert.equal(town.items.length,2);
 for(const id of ['pearl','stardust']) for(const r of [route,bay]) assert.equal(item(r,id).kind,'hidden');
 assert.deepEqual(item(bay,'heart-scale').requires,['Surf']);
 assert.match(bay.navigationNotes[1],/surface only.*Abyssal Ruins access.*not mapped/);
 for(const r of [route,town,bay]){
  assert.equal(r.map.coordinates,null);
  assert.deepEqual(bundle.find(x=>x.id===r.id).navigationNotes,r.navigationNotes);
 }
});
