const test = require('node:test');
const assert = require('node:assert/strict');
const {readdirSync} = require('node:fs');
const path = require('node:path');
const T = require('../v5-route-tools.js');
const R = require('../reference/challenge-reference.json');

const dir = path.join(__dirname, '../routes');
const routes = readdirSync(dir).filter(x => x.endsWith('.json')).map(x => require(path.join(dir, x)));
const byId = new Map(routes.map(r => [r.id, r]));
const objective = id => R.objectives.find(x => x.id === id);
const transition = id => R.transitions.find(x => x.id === id);
const isolated = x => [x.fromAreaId, x.areaId, x.toAreaId].filter(Boolean).map(id => byId.get(id));
const pathFor = (x, available, opts = {}) =>
  T.referencePath(isolated(x), x.fromAreaId, x.toAreaId ?? x.areaId, {available, ...opts});

test('challenge references are traceable and bind only to existing, region-scoped checkpoints', () => {
  assert.equal(R.schemaVersion, 1);
  const ids = new Set();
  for (const x of [...R.objectives, ...R.transitions, ...R.encounters, ...R.shiny]) {
    assert.ok(x.note && x.sourceIds.length);
    for (const id of x.sourceIds) {
      assert.ok(R.sources[id]?.type, id);
      assert.equal(new URL(R.sources[id].url).protocol, 'https:');
    }
    if (x.id) { assert.ok(!ids.has(x.id), x.id); ids.add(x.id); }
    for (const area of [x.areaId, x.fromAreaId, x.toAreaId].filter(Boolean)) {
      assert.ok(byId.has(area), area);
    }
  }
  const regions = new Set();
  for (const x of R.objectives) {
    assert.ok(['mandatory', 'optional', 'unknown'].includes(x.classification));
    regions.add(byId.get(x.areaId).region);
    for (const [kind, id] of x.targets) {
      assert.ok(T.checkpoint(routes, JSON.stringify([x.areaId, kind, id])), id);
    }
  }
  assert.equal(regions.size, 5);
});

test('first story entry and through crossing are separate in the route library', () => {
  for (const id of ['rusturf-enter', 'route-204-enter-south']) {
    assert.equal(pathFor(transition(id), []).steps.length, 1, id);
  }
  for (const id of ['rusturf-west-to-east', 'route-204-cross-north']) {
    const x = transition(id);
    assert.equal(pathFor(x, []).status, 'No sourced chain', id);
    assert.equal(pathFor(x, ['Surf']).status, 'No sourced chain', id);
    const open = pathFor(x, ['Rock Smash']);
    assert.equal(open.steps.length, 2, id);
    assert.deepEqual(open.required, x.fieldRequirements);
  }
});

test('Dark Cave does not promise the reverse ledge route or unverified north entrance geometry', () => {
  const blocked = transition('dark-cave-south-to-north');
  const unknown = transition('dark-cave-north-to-south');
  assert.equal(blocked.mode, 'blocked-direction');
  assert.equal(unknown.mode, 'unverified-direction');
  assert.equal(unknown.fieldRequirements, null);
  assert.equal(pathFor(blocked, null, {avoidUnreviewedThrough:true}).status, 'No sourced chain');
  assert.equal(pathFor(unknown, ['Surf', 'Flash'], {avoidUnreviewedThrough:true}).status, 'No sourced chain');
});

test('a mandatory one-of choice does not require collecting both items', () => {
  const x = objective('mt-moon-fossil-choice');
  const route = byId.get(x.areaId);
  assert.equal(x.classification, 'mandatory');
  assert.equal(x.kind, 'choose-one');
  const [a, b] = x.targets.map(([kind, id]) => T.checkpoint(routes, JSON.stringify([x.areaId, kind, id])));
  assert.equal(a.entry.choiceGroup, b.entry.choiceGroup);
  assert.ok(a.entry.choiceGroup);
  assert.equal(T.completion(route, a.kind, a.entry, {[a.key]:true}).done, true);
  assert.equal(T.completion(route, b.kind, b.entry, {[a.key]:true}).excluded, true);
});

test('same-name trainers do not acquire a default classification or key', () => {
  const [a,b] = ['route-30-joey', 'dreamyard-joey'].map(objective);
  assert.equal(a.classification, 'unknown');
  assert.equal(b.classification, 'unknown');
  assert.notEqual(a.areaId, b.areaId);
  assert.equal(T.checkpoint(routes, JSON.stringify([b.areaId, ...a.targets[0]])), null);
  assert.equal(objective('n-castle-story-zekrom').kind, 'temporary-capture');
});

test('encounter evidence does not claim complete rotating pools or turn shiny origins into wild catches', () => {
  assert.ok(R.encounters.every(x => x.state.endsWith('-incomplete') || x.state === 'unverified'));
  assert.deepEqual(R.encounters.filter(x => x.areaId === 'hoenn:sky-pillar').map(x => x.scope), ['2F', '4F']);
  assert.equal(R.encounters.filter(x => x.areaId.includes('altering-cave')).length, 2);
  const shiny = id => R.shiny.find(x => x.id === id);
  assert.equal(shiny('gift-starter-shiny').status,'unverified');
  assert.equal(shiny('event-prize-shiny').origin,'event-prize-gift');
  assert.equal(shiny('mysterious-dusk-ball-shiny').origin,'mysterious-dusk-ball');
});

test('strict area catches do not inherit same-name route evidence, global OT, or another run', () => {
  const C = require('../v5-challenge.js');
  const a = byId.get('kanto:route-1'), b = byId.get('unova:route-1');
  // Synthetic evidence only; the data below do not claim real spawns.
  const collection = {imported:true,pokemon:[{id:16,name:'Synthetic test species',rows:[{method:'Grass'}, {method:'Sweet Scent'}]}]};
  const start = {id:'test-a',name:'Test',at:1,catchMode:'area',shinyMode:'area'};
  const cover = (run, r) => C.reviewCoverage(run,r,{confirmed:true,evidence:'Synthetic reviewed coverage'},collection);
  let run = cover(cover(C.newRun(start,100),a),b);
  const input = {speciesId:16,method:'Sweet Scent',at:20,confirmed:true,ot:true,shiny:true};
  assert.throws(() => C.recordCatch(run,a,collection,{...input,confirmed:false},100));
  run = C.recordCatch(run,a,collection,input,100);
  assert.equal(C.recordCatch(run,a,collection,input,100),run);
  assert.equal(C.areaGate(run,a,collection).allowed,true);
  assert.equal(C.areaGate(run,b,collection,{16:{ot:true}}).allowed,false);
  assert.equal(C.areaGate(cover(C.newRun({...start,id:'test-b'},100),a),a,collection).allowed,false);
  const switched = C.updateRules(run,{...start,mode:'collector'});
  assert.equal(C.areaGate(switched,a,collection).allowed,true);
  assert.deepEqual(switched.catches,run.catches);
});

test('strict progression requires reviewed coverage even with an empty encounter list', () => {
  const C = require('../v5-challenge.js');
  const route = byId.get('sinnoh:trophy-garden');
  const empty = {imported:true,pokemon:[]};
  const run = C.newRun({id:'test',name:'Test',at:1,catchMode:'area'},100);
  assert.equal(C.areaGate(run,route,empty).allowed,false);
  assert.equal(C.areaGate(run,route,empty).rows[0].key,'coverage');
  const waiver = C.exception(run,route,{key:'coverage',reason:'Synthetic explicit waiver',confirmed:true,at:25},100);
  assert.equal(C.areaGate(waiver,route,empty).allowed,true);
  assert.equal(C.areaGate(waiver,byId.get('sinnoh:great-marsh'),empty).allowed,false);
});

test('offline browser reference mirror matches reviewed JSON and deterministic record-wise generator', () => {
 const fs=require('node:fs'),generator=require('../tools/sync-challenge-reference.cjs');
 assert.deepEqual(require('../v5-challenge-reference.js'),R);
 assert.equal(fs.readFileSync(require.resolve('../v5-challenge-reference.js'),'utf8'),generator.render(R));
 assert.equal(generator.render(R),generator.render(JSON.parse(JSON.stringify(R))));
});

test('Johto prototype walkthrough connects guide milestones without creating verified gates', () => {
 const edges=R.storySequence, ids=new Map([...R.objectives,...R.storyReviewCandidates,...R.gymMilestones].map(x=>[x.id,x]));
 const pairs=[["cherrygrove-tour","cherrygrove-shoes"],["cherrygrove-shoes","route-30-egg"],["elm-egg-delivery","sprout-elder"],["johto-gym0","azalea-kurt"],["johto-gym1","azalea-silver"],["ilex-cut","johto-gym2"],["johto-gym2","goldenrod-squirt"],["route-36-sudowoodo","ecruteak-rocket"],["route-36-sudowoodo","burned-tower-silver"],["johto-gym3","lighthouse-jasmine"],["cianwood-medicine","johto-gym4"],["johto-gym4","lighthouse-medicine-delivery"],["johto-gym5","route42-strength"],["route42-strength","rage-lance"],["hq-whirlpool","johto-gym6"],["johto-gym6","radio-disguise"],["radio-archer","dragon-den-trial"],["dragon-den-trial","johto-gym7"],["dragon-den-trial","ecruteak-kimono"]];
 for(const [before,after] of pairs){
  const matches=edges.filter(e=>e.before===before&&e.after===after);
  assert.equal(matches.length,1);assert.equal(matches[0].status,'guide-order');
  assert.ok(matches[0].sourceIds.every(id=>R.sources[id]?.url));
  assert.ok(ids.get(before).areaId.startsWith('johto:')&&ids.get(after).areaId.startsWith('johto:'));
 }
 const visiting=new Set(),done=new Set();
 function visit(id){assert.ok(!visiting.has(id),'cycle: '+id);if(done.has(id))return;visiting.add(id);for(const e of edges.filter(x=>x.before===id))visit(e.after);visiting.delete(id);done.add(id);}
 for(const id of ids.keys())visit(id);
 assert.equal(ids.get('elm-egg-delivery').classification,'unknown');
 assert.equal(ids.get('dragon-den-trial').classification,'unknown');
});

test('Kanto prototype walkthrough preserves route-specific and unresolved references', () => {
 const rows=[...R.objectives,...R.storyReviewCandidates,...R.gymMilestones], ids=new Map(rows.map(x=>[x.id,x]));
 const pairs=[["pallet-starter","pallet-first-rival"],["pallet-first-rival","viridian-parcel"],["pallet-dex","kanto-gym0"],["kanto-gym0","mt-moon-fossil-choice"],["mt-moon-fossil-choice","bill-ticket"],["bill-ticket","kanto-gym1"],["kanto-gym1","cerulean-rocket"],["cerulean-rocket","ss-anne-gary"],["kanto-gym2","celadon-tea"],["celadon-tea","hideout-lift-key"],["hideout-lift-key","hideout-giovanni"],["hideout-scope","kanto-gym3"],["kanto-gym3","tower-gary"],["tower-fuji-flute","route16-snorlax-clearance"],["route16-snorlax-clearance","kanto-gym4"]];
 for(const [before,after] of pairs){
  const e=R.storySequence.filter(x=>x.before===before&&x.after===after);
  assert.equal(e.length,1);assert.equal(e[0].status,'guide-order');
  assert.ok(e[0].sourceIds.every(id=>R.sources[id]?.url));
  assert.ok(ids.get(before).areaId.startsWith('kanto:')&&ids.get(after).areaId.startsWith('kanto:'));
 }
 for(const id of ['hideout-lift-key','route16-snorlax-clearance']){
  assert.equal(rows.filter(x=>x.id===id).length,1);assert.equal(ids.get(id).classification,'unknown');
  assert.ok(!R.objectives.some(x=>x.id===id));
 }
 assert.ok(T.checkpoint(routes,JSON.stringify(['kanto:rocket-game-corner','items','lift-key-14'])));
 assert.deepEqual(ids.get('route16-snorlax-clearance').targets,[]);
});

test('Hoenn prototype walkthrough connects guide milestones and preserves unverified pickup status', () => {
 const rows=[...R.objectives,...R.storyReviewCandidates,...R.gymMilestones], ids=new Map(rows.map(x=>[x.id,x]));
 const pairs=[["birch-dex","petalburg-woods-aqua"],["petalburg-woods-aqua","hoenn-gym0"],["hoenn-gym0","rusturf-aqua-grunt"],["briney-transport","hoenn-gym1"],["hoenn-gym1","granite-letter"],["granite-letter","slateport-aqua"],["slateport-goods","mauville-rock-smash"],["mauville-rock-smash","hoenn-gym2"],["hoenn-gym2","chimney-maxie"],["chimney-maxie","hoenn-gym3"],["hoenn-gym3","hoenn-gym4"],["hoenn-gym4","petalburg-surf"],["petalburg-surf","weather-shelly"],["route119-rival","route120-scope"],["chimney-maxie","chimney-meteorite"],["hoenn-gym5","pyre-magma-emblem"],["pyre-magma-emblem","magma-maxie"],["aqua-matt","hoenn-gym6"],["hoenn-gym6","mossdeep-dive"],["seafloor-archie","origin-wallace"]];
 for(const [before,after] of pairs){
  const e=R.storySequence.filter(x=>x.before===before&&x.after===after);
  assert.equal(e.length,1);assert.equal(e[0].status,'guide-order');
  assert.ok(e[0].sourceIds.every(id=>R.sources[id]?.url));
  assert.ok(ids.get(before).areaId.startsWith('hoenn:')&&ids.get(after).areaId.startsWith('hoenn:'));
 }
 for(const id of ['mauville-rock-smash','chimney-meteorite','pyre-magma-emblem']){
  assert.equal(rows.filter(x=>x.id===id).length,1);const row=ids.get(id);
  assert.equal(row.classification,'unknown');
  assert.ok(!R.objectives.some(x=>x.id===id));
  for(const target of row.targets)assert.ok(T.checkpoint(routes,JSON.stringify([row.areaId,...target])));
 }
});

test('Sinnoh prototype walkthrough connects advisory milestones without inventing missing checkpoint identities', () => {
 const rows=[...R.objectives,...R.storyReviewCandidates,...R.gymMilestones], ids=new Map(rows.map(x=>[x.id,x]));
 for(const [before,after] of [["sinnoh-starter","sinnoh-initial-rival"],["sinnoh-initial-rival","rowan-dex"],["rowan-dex","jubilife-poketch"],["jubilife-poketch","barry-route203"],["barry-route203","oreburgh-gate-rock-smash"],["oreburgh-gate-rock-smash","oreburgh-mine-roark"],["oreburgh-mine-roark","sinnoh-gym0"],["sinnoh-gym0","jubilife-galactic"],["jubilife-galactic","floaroma-meadow-grunts"],["windworks-mars","eterna-cut"],["eterna-cut","sinnoh-gym1"],["sinnoh-gym1","eterna-cycle-shop-rescue"],["eterna-cycle-shop-rescue","eterna-bicycle"],["eterna-bicycle","sinnoh-gym2"],["sinnoh-gym2","sinnoh-gym3"],["sinnoh-gym3","veilstone-dex-rescue"],["veilstone-dex-rescue","sinnoh-gym4"],["sinnoh-gym4","route-210-psyduck"],["celestic-surf","sinnoh-gym5"],["iron-island-strength","sinnoh-byron-win"],["sinnoh-byron-win","sinnoh-gym5"],["iron-island-strength","canalave-library-meeting"],["canalave-library-meeting","valor-saturn"],["verity-mars","route217-rock-climb"],["route217-rock-climb","sinnoh-gym6"],["sinnoh-gym6","acuity-barry"],["acuity-barry","veilstone-hq-resolution"],["veilstone-hq-resolution","spear-grunts"],["distortion-giratina","sunyshore-lighthouse-volkner"],["sunyshore-lighthouse-volkner","sinnoh-gym7"],["sinnoh-gym7","sunyshore-waterfall"]]){
  const e=R.storySequence.filter(x=>x.before===before&&x.after===after);
  assert.equal(e.length,1);assert.equal(e[0].status,'guide-order');
  assert.ok(e[0].sourceIds.every(id=>R.sources[id]?.url));
  assert.ok(ids.get(before).areaId.startsWith('sinnoh:')&&ids.get(after).areaId.startsWith('sinnoh:'));
 }
 for(const id of ["oreburgh-gate-rock-smash","oreburgh-mine-roark","iron-island-strength","canalave-library-meeting","route217-rock-climb","veilstone-hq-resolution","sunyshore-lighthouse-volkner","sunyshore-waterfall"]){
  assert.equal(rows.filter(x=>x.id===id).length,1);const row=ids.get(id);
  assert.equal(row.classification,'unknown');assert.ok(!R.objectives.some(x=>x.id===id));
  for(const target of row.targets)assert.ok(T.checkpoint(routes,JSON.stringify([row.areaId,...target])));
 }
 assert.deepEqual(ids.get('iron-island-strength').targets,[['items','riley-hm-strength']]);assert.deepEqual(ids.get('veilstone-hq-resolution').targets,[]);
});

test('Unova prototype guide links first League clear, temporary capture and distinct Castle battles', () => {
 const rows=[...R.objectives,...R.storyReviewCandidates,...R.gymMilestones], ids=new Map(rows.map(x=>[x.id,x]));
 for(const [before,after] of [["nuvema-starter","nuvema-bianca"],["nuvema-bianca","nuvema-cheren"],["nuvema-cheren","nuvema-dex"],["nuvema-dex","accumula-n"],["accumula-n","route2-bianca"],["route2-bianca","striaton-cheren"],["striaton-cheren","unova-gym0"],["dreamyard-story-grunts","striaton-cgear"],["striaton-cgear","route3-cheren"],["route3-cheren","wellspring-rescue"],["wellspring-rescue","nacrene-n"],["unova-gym1","pinwheel-skull"],["pinwheel-skull","castelia-plasma"],["unova-gym2","castelia-bianca"],["castelia-bianca","route4-cheren"],["route4-cheren","nimbasa-plasma-rescue"],["nimbasa-plasma-rescue","nimbasa-bicycle"],["nimbasa-bicycle","nimbasa-n"],["nimbasa-n","unova-gym3"],["unova-gym3","route5-cheren"],["route5-cheren","cold-storage-plasma"],["cold-storage-plasma","unova-gym4"],["unova-gym4","driftveil-bianca"],["driftveil-bianca","driftveil-fly"],["driftveil-fly","route6-clay-clearance"],["route6-clay-clearance","chargestone-n"],["chargestone-n","celestial-bell"],["unova-gym5","twist-cheren"],["twist-cheren","twist-surf"],["twist-surf","unova-gym6"],["unova-gym6","dragonspiral-n"],["relic-castle-confrontation","nacrene-dark-stone"],["nacrene-dark-stone","route8-bianca"],["route8-bianca","opelucid-dialogue"],["unova-gym7","opelucid-master-ball"],["unova-gym7","route10-cheren"],["route10-cheren","unova-first-elite-four"],["unova-first-elite-four","n-castle-story-zekrom"],["n-castle-story-zekrom","castle-n-battle"],["castle-n-battle","castle-ghetsis-battle"],["castle-ghetsis-battle","nuvema-looker-dialogue"]]){
  const e=R.storySequence.filter(x=>x.before===before&&x.after===after);
  assert.equal(e.length,1);assert.equal(e[0].status,'guide-order');
  assert.ok(e[0].sourceIds.every(id=>R.sources[id]?.url));
  assert.ok(ids.get(before).areaId.startsWith('unova:')&&ids.get(after).areaId.startsWith('unova:'));
 }
 for(const id of ["castelia-bianca","nimbasa-plasma-rescue","nimbasa-bicycle","nimbasa-n","route5-cheren","driftveil-bianca","driftveil-fly","route6-clay-clearance","twist-cheren","twist-surf","nacrene-dark-stone","opelucid-master-ball","route10-cheren","unova-first-elite-four","castle-n-battle","castle-ghetsis-battle","nuvema-looker-dialogue"]){
  assert.equal(rows.filter(x=>x.id===id).length,1);const row=ids.get(id);
  assert.equal(row.classification,'unknown');assert.ok(!R.objectives.some(x=>x.id===id));
  for(const target of row.targets)assert.ok(T.checkpoint(routes,JSON.stringify([row.areaId,...target])));
 }
 const league=ids.get('unova-first-elite-four');assert.equal(league.targets.length,4);assert.ok(!league.targets.some(x=>x[1].includes('alder')));
 assert.deepEqual(ids.get('nacrene-dark-stone').targets,[]);
 assert.equal(ids.get('n-castle-story-zekrom').kind,'temporary-capture');
});

test('regional story guide displays all linked milestones in advisory order and retains unsequenced references',()=>{
 const C=require('../v5-challenge.js');
 const refs=[...R.objectives,...R.storyReviewCandidates,...R.gymMilestones];
 for(const region of ['Kanto','Johto','Hoenn','Sinnoh','Unova']){
  const plan=C.storyReferencePlan(region,routes),idx=new Map(plan.map((r,i)=>[r.id,i]));
  assert.equal(plan.length,refs.filter(x=>x.areaId.startsWith(region.toLowerCase()+':')).length);
  assert.equal(idx.size,plan.length);
  const linked=new Set();
  for(const e of R.storySequence.filter(x=>idx.has(x.before)&&idx.has(x.after))){
   assert.ok(idx.get(e.before)<idx.get(e.after),e.before+' before '+e.after);
   linked.add(e.before);linked.add(e.after);
  }
  assert.ok(plan.slice(0,linked.size).every(x=>x.sequenceStatus==='guide-order'&&linked.has(x.id)));
  assert.ok(plan.slice(linked.size).every(x=>x.sequenceStatus==='unsequenced'&&!linked.has(x.id)));
  assert.deepEqual(plan,C.storyReferencePlan(region,routes));
 }
});


test('Kanto final gym follows all seven earlier badge milestones without changing completion policy',()=>{
 const C=require('../v5-challenge.js');
 const plan=C.storyReferencePlan('Kanto',routes), idx=new Map(plan.map((r,i)=>[r.id,i]));
 for(let i=0;i<7;i++){
  const id='kanto-gym'+i;
  const edge=R.storySequence.filter(e=>e.before===id&&e.after==='kanto-gym7');
  assert.equal(edge.length,1);assert.equal(edge[0].status,'guide-order');
  assert.ok(idx.get(id)<idx.get('kanto-gym7'));
 }
 assert.equal(plan[idx.get('kanto-gym7')].sequenceStatus,'guide-order');
});


test('four regional first League walkthroughs retain separate advisory Elite Four and Champion objectives',()=>{
 const rows=new Map(R.storyReviewCandidates.map(x=>[x.id,x]));
 for(const region of ['kanto','johto','hoenn','sinnoh']){
  const elite=rows.get(region+'-first-elite-four'),champ=rows.get(region+'-first-champion');
  assert.equal(elite.targets.length,4);assert.equal(champ.targets.length,1);
  assert.equal(elite.classification,'unknown');assert.equal(champ.classification,'unknown');
  assert.ok(!R.objectives.some(x=>x.id===elite.id||x.id===champ.id));
  for(const row of [elite,champ])for(const target of row.targets)assert.ok(T.checkpoint(routes,JSON.stringify([row.areaId,...target])));
  assert.ok(R.storySequence.some(e=>e.before===elite.id&&e.after===champ.id&&e.status==='guide-order'));
 }
 assert.ok(R.storySequence.some(e=>e.before==='sinnoh-league-barry'&&e.after==='sinnoh-first-elite-four'));
});


test('Kanto Parcel receipt is a unique advisory item observation scoped to the current run',()=>{
 const C=require('../v5-challenge.js'),route=byId.get('kanto:viridian-city'),row=R.storyReviewCandidates.find(x=>x.id==='viridian-parcel');
 assert.equal(row.kind,'collect');assert.equal(row.classification,'unknown');assert.deepEqual(row.targets,[['items','oak-parcel']]);
 assert.ok(!R.objectives.some(x=>x.id===row.id));
 const key=JSON.stringify([route.id,'items','oak-parcel']),checkpoint=T.checkpoint(routes,key);
 assert.equal(checkpoint.entry.name,"Oak's Parcel");assert.equal(route.items.filter(x=>x.id==='oak-parcel').length,1);
 const run=C.newRun({id:'parcel-run',name:'Parcel run',at:1},100),now=100;
 const event={runId:run.id,areaId:route.id,objective:key,kind:'item-collected',source:'manual-reviewed-observation',evidence:'Synthetic reviewed receipt',at:20};
 const state=history=>C.storyGuideStatus(run,route,history,now).find(x=>x.id===row.id).state;
 assert.equal(state([]),'awaiting-observation');
 assert.equal(state([{...event,objective:JSON.stringify([route.id,'items','north-potion'])}]),'awaiting-observation');
 assert.equal(state([{...event,runId:'other-run'}]),'awaiting-observation');
 assert.equal(state([{...event,areaId:'kanto:pallet-town'}]),'awaiting-observation');
 assert.equal(state([event]),'observed');
 assert.equal(C.storyGuideStatus(run,byId.get('kanto:pallet-town'),[event],now).find(x=>x.id==='pallet-dex').state,'later-visit');
});


test('Flute receipt and whole Ho-Oh boss victory use existing distinct evidence identities',()=>{
 const C=require('../v5-challenge.js'),run=C.newRun({id:'story-bindings',name:'Story bindings',at:1},100);
 const rows=new Map(R.storyReviewCandidates.map(x=>[x.id,x]));
 const flute=rows.get('tower-fuji-flute'),ho=rows.get('bell-tower-ho-oh');
 assert.equal(flute.areaId,'kanto:lavender-town');assert.equal(flute.kind,'collect');assert.deepEqual(flute.targets,[['items','poke-flute']]);
 assert.equal(ho.kind,'battle');assert.deepEqual(ho.targets,[['trainers','npc:johto:bell-tower:roof-ho-oh-boss-encounter']]);
 assert.ok(R.storySequence.some(x=>x.before==='tower-rocket-rescue'&&x.after===flute.id));
 for(const [row,kind] of [[flute,'item-collected'],[ho,'trainer-victory']]){
  assert.equal(row.classification,'unknown');assert.ok(!R.objectives.some(x=>x.id===row.id));
  const route=byId.get(row.areaId),key=JSON.stringify([row.areaId,...row.targets[0]]),cp=T.checkpoint(routes,key);
  assert.ok(cp);if(row===ho)assert.equal(cp.entry.battlePhases.length,2);
  const event={runId:run.id,areaId:route.id,objective:key,kind,source:'manual-reviewed-observation',evidence:'Synthetic reviewed complete receipt or battle',at:20};
  const state=history=>C.storyGuideStatus(run,route,history,100).find(x=>x.id===row.id).state;
  assert.equal(state([]),'awaiting-observation');assert.equal(state([{...event,areaId:'kanto:pokemon-tower'}]),'awaiting-observation');
  assert.equal(state([{...event,kind:'capture'}]),'awaiting-observation');assert.equal(state([{...event,objective:key+'-phase-1'}]),'awaiting-observation');
  assert.equal(state([{...event,runId:'different-run'}]),'awaiting-observation');assert.equal(state([event]),'observed');
 }
});


test('Iron Island Strength receipt never substitutes optional Riolu Egg or field permission',()=>{
 const C=require('../v5-challenge.js'),route=byId.get('sinnoh:iron-island'),row=R.storyReviewCandidates.find(x=>x.id==='iron-island-strength');
 assert.equal(row.classification,'unknown');assert.equal(row.kind,'collect');assert.ok(!R.objectives.some(x=>x.id===row.id));
 const key=JSON.stringify([route.id,'items','riley-hm-strength']),egg=JSON.stringify([route.id,'items','riley-riolu-egg']);
 assert.equal(T.checkpoint(routes,key).entry.name,'HM - Strength');assert.equal(T.checkpoint(routes,egg).entry.name,'Riolu Egg');assert.equal(T.checkpoint(routes,key).entry.requirementsUnknown,true);
 const run=C.newRun({id:'strength-run',name:'Strength run',at:1},100),event={runId:run.id,areaId:route.id,objective:key,kind:'item-collected',source:'manual-reviewed-observation',evidence:'Synthetic reviewed Strength receipt',at:20};
 const state=h=>C.storyGuideStatus(run,route,h,100).find(x=>x.id===row.id).state;
 assert.equal(state([]),'awaiting-observation');assert.equal(state([{...event,objective:egg}]),'awaiting-observation');assert.equal(state([{...event,kind:'field-use'}]),'awaiting-observation');assert.equal(state([{...event,runId:'other-run'}]),'awaiting-observation');assert.equal(state([event]),'observed');
});

test('Rusturf rescue targets exactly the initial Aqua Grunt, separate from collecting the goods', () => {
  const battle = objective('rusturf-aqua-grunt');
  const id = 'npc:hoenn:rusturf-tunnel:team-aqua-grunt';
  assert.equal(battle.classification, 'mandatory');
  assert.equal(battle.kind, 'battle');
  assert.deepEqual(battle.targets, [['trainers', id]]);
  const area = byId.get(battle.areaId);
  const key = JSON.stringify([area.id, 'trainers', id]);
  const card = T.checkpoint(routes, key).entry;
  assert.match(card.location, /Route 116 side/);
  assert.deepEqual(card.team, []);
  assert.equal(card.listedReward, null);
  assert.equal(card.rematchListed, false);
  assert.deepEqual(objective('rusturf-devon-goods').targets, [['items', 'goods']]);
  assert.equal(T.checkpoint(routes, JSON.stringify(['hoenn:route-116', 'trainers', id])), null);
});

test('Opelucid walkthrough directs players across the bridge and toward Route 10 without adding a gift gate', () => {
 const C=require('../v5-challenge.js');
 const plan=new Map(C.storyReferencePlan('Unova',routes).map(row=>[row.id,row]));
 assert.match(plan.get('route8-bianca').note,/Tubeline Bridge.*Route 9/);
 assert.match(plan.get('opelucid-dialogue').note,/Alder.*Iris.*Drayden.*Legend Badge/);
 assert.deepEqual(plan.get('unova-gym7').previous.map(row=>row.id),['opelucid-dialogue']);
 assert.match(plan.get('opelucid-master-ball').note,/Juniper.*Route 10/);
 assert.equal(plan.get('opelucid-master-ball').classification,'unknown');
 assert.deepEqual(plan.get('route10-cheren').previous.map(row=>row.id),['unova-gym7']);
 assert.match(plan.get('route10-cheren').note,/badge checks to Victory Road/);
 const gym=byId.get('unova:opelucid-city').trainers.find(t=>t.gymActivityId==='gym:Unova:7');
 assert.match(gym.note,/one battle.*Legend Badge.*Route 10/);
});

test('Unova guide explains story Zekrom and the automatic Looker handoff without a new gate', () => {
 const C=require('../v5-challenge.js');
 const plan=C.storyReferencePlan('Unova',routes);
 const byGuideId=new Map(plan.map(row=>[row.id,row]));
 assert.match(byGuideId.get('opelucid-master-ball').note,/does not allow it on story Zekrom/);
 assert.match(byGuideId.get('n-castle-story-zekrom').note,/Master Balls cannot be used/);
 const finale=byGuideId.get('castle-ghetsis-battle');
 assert.deepEqual(finale.previous.map(row=>row.id),['castle-n-battle']);
 assert.match(finale.note,/Nuvema Town.*go downstairs.*Looker stops you automatically.*Super Rod/);
 assert.match(finale.note,/no extra battle.*six-sage hunt afterward is optional/);
 assert.equal(finale.classification,'unknown');
 const looker=byGuideId.get('nuvema-looker-dialogue');
 assert.equal(looker.areaId,'unova:nuvema-town');
 assert.deepEqual(looker.previous.map(row=>row.id),['castle-ghetsis-battle']);
 assert.match(looker.note,/downstairs.*automatically initiates required dialogue.*Super Rod.*six sages afterward is optional/);
 assert.deepEqual(R.storyReviewCandidates.find(row=>row.id===looker.id).targets,[['items','super-rod']]);
});

test('Unova guide bridges the badge gates and Victory Road without adding League objectives', () => {
 const C=require('../v5-challenge.js');
 const plan=new Map(C.storyReferencePlan('Unova',routes).map(row=>[row.id,row]));
 const league=plan.get('unova-first-elite-four');
 assert.match(plan.get('route10-cheren').note,/north, east, north, west, then north/);
 assert.deepEqual(league.previous.map(row=>row.id),['route10-cheren','victory-road-ascent']);
 const ascent=plan.get('victory-road-ascent');
 assert.equal(ascent.areaId,'unova:victory-road');
 const stairs=['unova-vr-first-stair','unova-vr-east-cave-stair','unova-vr-dwayne-stair','unova-vr-west-cave-stair','unova-vr-doctor-stair','unova-vr-fifth-floor','unova-vr-sixth-floor','unova-vr-final-stair'];
 for(let i=0;i<stairs.length;i++){
  const step=plan.get(stairs[i]);assert.equal(step.areaId,'unova:victory-road');
  assert.deepEqual(step.previous.map(row=>row.id),[i?stairs[i-1]:'route10-cheren']);
  assert.match(step.note,/Original-map reference only; exact walking tiles and current access unverified/);
 }
 assert.deepEqual(ascent.previous.map(row=>row.id),['route10-cheren',stairs.at(-1)]);
 assert.match(ascent.note,/far-west cave.*east exit.*head north to the League/);
 assert.deepEqual(R.storyReviewCandidates.find(row=>row.id===ascent.id).targets,[]);
 assert.match(league.note,/entrance to the east.*far-west cave.*east exit.*head north to the League/);
 assert.match(league.note,/Skip Surf and Strength item detours/);
 assert.match(league.note,/four initial Elite Four members in any order.*Alder is not part/);
 assert.equal(R.storyReviewCandidates.find(row=>row.id===league.id).targets.length,4);
});

test('Unova midgame guide connects the Cold Storage rescue to Skyla without adding detours as gates', () => {
 const C=require('../v5-challenge.js');
 const plan=new Map(C.storyReferencePlan('Unova',routes).map(row=>[row.id,row]));
 const chain=['cold-storage-plasma','unova-gym4','driftveil-bianca','driftveil-fly','route6-clay-clearance','chargestone-n','celestial-bell','unova-gym5'];
 for(let i=1;i<chain.length;i++)assert.ok(plan.get(chain[i]).previous.some(row=>row.id===chain[i-1]));
 assert.match(plan.get('cold-storage-plasma').note,/warehouse.*container.*four Team Plasma Grunts.*Driftveil Gym/);
 assert.match(plan.get('driftveil-fly').note,/Route 6 on foot/);
 assert.match(plan.get('route6-clay-clearance').note,/web at Chargestone Cave.*Surf detour to Mistralton Cave/);
 assert.match(plan.get('chargestone-n').note,/B1F.*Plasma Grunt corridor.*Battle N.*Mistralton City.*B2F/);
 assert.match(plan.get('celestial-bell').note,/Route 7.*roof.*Skyla.*bell.*Mistralton Gym.*retrace Route 7/);
 assert.deepEqual(R.storyReviewCandidates.find(row=>row.id==='cold-storage-plasma').targets,[]);
});

test('Unova guide distinguishes Twist Mountain seasons and carries the story to the museum', () => {
 const C=require('../v5-challenge.js');
 const plan=new Map(C.storyReferencePlan('Unova',routes).map(row=>[row.id,row]));
 const chain=['unova-gym5','twist-cheren','twist-surf','unova-gym6','dragonspiral-n','relic-castle-confrontation','nacrene-dark-stone'];
 for(let i=1;i<chain.length;i++)assert.ok(plan.get(chain[i]).previous.some(row=>row.id===chain[i-1]));
 assert.match(plan.get('twist-cheren').note,/Jet Badge.*Route 7.*Cheren at the stairs/);
 assert.match(plan.get('twist-surf').note,/Surf from Alder.*Brycen.*Winter:.*snow.*second door.*north doorway.*east exit.*Spring, summer or autumn:.*south door.*two west doors.*three doors along the northern route.*southwest door.*Cheren.*Icirrus exit.*not gameplay verified/);
 assert.match(plan.get('dragonspiral-n').note,/pillars if you do not have Strength.*ring bridges.*N’s scene/);
 assert.match(plan.get('relic-castle-confrontation').note,/Desert Resort.*quicksand.*Alder and Ghetsis.*fossil choice is a separate pickup.*Nacrene Museum/);
 assert.deepEqual(R.storyReviewCandidates.find(row=>row.id==='relic-castle-confrontation').targets,[]);
});

test('Unova opening guide follows the starter and Cut handoffs all the way to Nacrene', () => {
 const C=require('../v5-challenge.js');
 const plan=new Map(C.storyReferencePlan('Unova',routes).map(row=>[row.id,row]));
 const chain=['nuvema-starter','nuvema-bianca','nuvema-cheren','nuvema-dex','accumula-n','route2-bianca','striaton-cheren','unova-gym0','striaton-cut','dreamyard-story-grunts','striaton-cgear','route3-cheren','wellspring-rescue','nacrene-n','unova-gym1'];
 for(let i=1;i<chain.length;i++)assert.ok(plan.get(chain[i]).previous.some(row=>row.id===chain[i-1]));
 assert.match(plan.get('nuvema-dex').note,/Juniper’s lab.*Pokédex.*Route 1.*Accumula/);
 assert.match(plan.get('striaton-cut').note,/badge 1.*Fennel.*HM Cut.*Dreamyard/);
 assert.match(plan.get('dreamyard-story-grunts').note,/both Team Plasma Grunts.*monkey gift.*optional/);
 assert.equal(plan.get('striaton-cgear').classification,'unknown');
 assert.match(plan.get('wellspring-rescue').note,/backtrack east.*Route 3 junction.*south branch.*Nacrene/);
 assert.match(plan.get('nacrene-n').note,/museum entrance.*battle N.*badge 2/);
});

test('Unova guide follows the museum theft to Driftveil and distinguishes the two Plasma rescues', () => {
 const C=require('../v5-challenge.js');
 const plan=new Map(C.storyReferencePlan('Unova',routes).map(row=>[row.id,row]));
 const chain=['unova-gym1','pinwheel-skull','castelia-plasma','unova-gym2','castelia-bianca','route4-cheren','nimbasa-plasma-rescue','nimbasa-bicycle','nimbasa-n','unova-gym3','route5-cheren','cold-storage-plasma'];
 for(let i=1;i<chain.length;i++)assert.ok(plan.get(chain[i]).previous.some(row=>row.id===chain[i-1]));
 assert.match(plan.get('pinwheel-skull').note,/museum theft.*Dragon Skull.*Lenora.*Skyarrow Bridge/);
 assert.match(plan.get('castelia-plasma').note,/across from the gym.*Ghetsis.*badge 3.*Smoke Ball pickup is separate/);
 assert.match(plan.get('nimbasa-bicycle').note,/his gift, not payment/);
 assert.match(plan.get('nimbasa-n').note,/Ferris wheel.*Elesa.*Battle Subway is separate/);
 assert.match(plan.get('route5-cheren').note,/Alder.*Driftveil Drawbridge.*Cold Storage/);
});

test('the castle guide warns about the optional floor sweep before story Zekrom',()=>{
 const C=require('../v5-challenge.js');
 const castle=byId.get('unova:n-s-castle');
 const plan=C.storyReferencePlan('Unova',routes);
 const step=plan.find(x=>x.id==='n-castle-story-zekrom');
 assert.equal(step.classification,'mandatory');
 assert.deepEqual(step.previous.map(x=>x.id),['unova-first-elite-four','castle-throne-door']);
 assert.deepEqual(castle.items.map(x=>[x.floor,x.name]),[
  ['2F','Hyper Potion'],['3F','Max Revive'],['3F','Ultra Ball'],['4F','Rare Candy'],['4F','Hyper Potion']
 ]);
 assert.match(step.note,/Optional collect-everything sweep before going to the throne room: 2F right room \(Hyper Potion\); 3F center room \(Max Revive\), then .*Ultra Ball if offered.*4F N’s room \(Rare Candy\), then the center room \(Hyper Potion\)/);
 assert.match(step.note,/reported to close after Ghetsis.*not verified map pins/);
 assert.deepEqual(objective("n-castle-story-zekrom").targets,[]);
});

test('area guide lookups preserve exact scope, catalog order and source notes', () => {
  const C = require('../v5-challenge.js');
  const run = C.newRun({id:'reference-scope',name:'Scope test',at:1},1);
  const withSources = x => ({...x,sources:x.sourceIds.map(id => R.sources[id]).filter(Boolean)});
  for (const route of [{id:'not-a-real-area'}, ...routes, ...routes.slice().reverse()]) {
    const notes = C.sourceNotes(route);
    assert.deepEqual(notes.objectives,R.objectives.filter(x => x.areaId === route.id).map(withSources),route.id);
    assert.deepEqual(notes.encounters,R.encounters.filter(x => x.areaId === route.id).map(withSources),route.id);
    assert.deepEqual(C.storyGuideStatus(run,route,[],2).map(x => x.id),
      R.storyReviewCandidates.filter(x => x.areaId === route.id).map(x => x.id),route.id);
  }
});

test('Mistralton-area collection guidance does not turn pickups into story gates or map pins',()=>{
 const C=require('../v5-challenge.js');
 const plan=new Map(C.storyReferencePlan('Unova',routes).map(x=>[x.id,x]));
 const cave=plan.get('chargestone-n'),tower=plan.get('celestial-bell');
 assert.match(cave.note,/B1F.*two Nuggets.*west stairs.*1F hidden HP Up.*optional B2F stairs.*BrightPowder.*postgame six-sage hunt.*not verified map pins/);
 assert.match(tower.note,/Route 7.*Ether.*2F.*Will-O-Wisp.*count it once.*3F.*Spell Tag.*4F.*Shadow Claw.*HM Defog.*None of these pickups is required.*not verified map pins/);
 assert.deepEqual(objective(cave.id).targets,[['trainers','npc:unova:chargestone-cave:n-fourth']]);
 assert.deepEqual(R.storyReviewCandidates.find(x=>x.id===tower.id).targets,[]);
 assert.deepEqual(tower.previous.map(x=>x.id),[cave.id]);
});

test('Route 7 and Twist Mountain notes preserve one pickup across different approaches',()=>{
 const guides=R.collectionGuides;
 const rows=Object.values(guides).flat();
 assert.equal(rows.filter(([,note])=>note.includes('TM Flash Cannon')).length,1);
 assert.match(guides['unova:route-7'][0][1],/Ultra Ball.*listed once under Twist Mountain/);
 assert.match(guides['unova:twist-mountain'][1][1],/southeast doorway in winter.*north doorway outside winter.*same Ice Rock room/);
 assert.match(guides['unova:twist-mountain'][2][1],/Great Ball.*hidden Protein.*In winter.*return visit/);
 assert.match(guides['unova:twist-mountain'][3][1],/one disputed pickup.*Spikes or Substitute/);
 assert.match(guides['unova:icirrus-city'][1][1],/second TinyMushroom.*not confirmed/);
 assert.deepEqual(R.storyReviewCandidates.find(x=>x.id==='twist-surf').targets,[['items','surf']]);
});

test('Dragonspiral Tower notes separate optional Surf and winter detours from the summit story',()=>{
 const rows=R.collectionGuides['unova:dragonspiral-tower'];
 assert.match(rows[0][1],/Old Gateau.*Nugget.*winter-only.*Surf.*TM Embargo.*hidden Heart Scale.*not for entering/);
 assert.match(rows[1][1],/2F.*Super Potion.*Stardust.*3F.*Shiny Stone.*one-way.*4F.*Dragon Fang/);
 assert.match(rows[2][1],/5F.*two separate Stardust.*one Revive.*6F.*Elixir.*None.*N's summit scene/);
 const step=require('../v5-challenge.js').storyReferencePlan('Unova',routes).find(x=>x.id==='dragonspiral-n');
 assert.match(step.note,/N.*summit/);
 assert.doesNotMatch(step.note,/Embargo|Heart Scale|winter-only/);
});

test('Desert Resort collection separates early items, the story descent, and postgame rewards',()=>{
 const guides=R.collectionGuides;
 assert.match(guides['unova:route-4'].find(([title])=>title==='Optional western detour')[1],/before Nimbasa.*Leave the deep castle/);
 const desert=guides['unova:desert-resort'];
 assert.doesNotMatch(desert.slice(0,2).flat().join(' '),/RageCandyBar/);
 assert.match(desert[2][1],/after defeating Ghetsis.*RageCandyBar/);
 const [early,story,postgame]=guides['unova:relic-castle'];
 assert.match(early[1],/Cover Fossil or Plume Fossil, not both.*B1F Revive.*Ether or Elixir/);
 assert.match(story[1],/B2F.*B3F.*second Revive.*B4F.*Nacrene Museum.*Dark Stone/);
 assert.match(postgame[1],/after Ghetsis.*Ryoku.*Volcarona.*PP Max.*Flare Blitz/);
 const plan=require('../v5-challenge.js').storyReferencePlan('Unova',routes);
 assert.doesNotMatch(plan.find(x=>x.id==='relic-castle-confrontation').note,/Ryoku|PP Max|Flare Blitz/);
});

test('Nimbasa guides separate side trips and field moves from the regional story',()=>{
 const g=R.collectionGuides;
 assert.match(g['unova:route-4'][0][1],/X Accuracy.*TM Torment/);
 assert.match(g['unova:route-4'][1][1],/ten Ultra Balls.*unresolved/);
 assert.match(g['unova:route-4'][2][1],/Desert Resort/);
 assert.match(g['unova:nimbasa-city'][0][1],/Sun Stone.*HM Strength.*Soothe Bell.*friendship.*Macho Brace/);
 assert.match(g['unova:nimbasa-city'][2][1],/Anville Town.*don't need.*for the story/);
 assert.match(g['unova:anville-town'][0][1],/Rare Candy.*aren't confirmed.*hidden Ultra Ball/);
 assert.match(g['unova:route-16'][0][1],/Rare Candy.*Cut tree.*TM Payback.*Strength.*Charcoal.*two for the return/);
 assert.match(g['unova:route-5'][0][1],/Hyper Potion.*Super Potion.*one stop, not two/);
 const plan=require('../v5-challenge.js').storyReferencePlan('Unova',routes);
 assert.ok(plan.some(x=>x.id==='route5-cheren'));
 assert.ok(!plan.some(x=>x.areaId==='unova:anville-town'));
});

test('Castelia and Nacrene collection notes separate floors, choice gifts, and later story rewards',()=>{
 const g=R.collectionGuides;
 const [pier,battle,studio,plaza]=g['unova:castelia-city'];
 assert.match(pier[1],/one evolution stone.*distinct outside Trainer IDs.*not first-visit requirements/);
 assert.match(battle[1],/47F.*Scope Lens.*Revive.*55F.*Super Potion.*Geoff.*Exp\. Share/);
 assert.match(studio[1],/11F.*one berry choice per day, not five/);
 assert.match(plaza[1],/Amulet Coin.*all three battles.*Eviolite.*25 seen.*Smoke Ball.*after the rescue/);
 const [visit,trade,story]=g['unova:nacrene-city'];
 assert.match(visit[1],/one choice.*Miracle Seed.*Mystic Water.*Charcoal.*Wednesday-only Soda Pop/);
 assert.match(trade[1],/held by the traded Petilil.*Cover Fossil becomes Tirtouga.*Plume Fossil becomes Archen/);
 assert.match(story[1],/Basic Badge.*later Relic Castle story scene.*Dark Stone.*does not mean there is a second pickup/);
 assert.deepEqual(R.storyReviewCandidates.find(x=>x.id==='nacrene-dark-stone').targets,[]);
});

test('Driftveil sweep keeps bridge randomness and postgame rewards out of the story',()=>{
 const g=R.collectionGuides;
 assert.match(g['unova:driftveil-drawbridge'][0][1],/shared random shadow pool, not seven fixed pickups/);
 assert.match(g['unova:driftveil-city'][0][1],/Sitrus Berry held by that Basculin.*reports the berry absent.*Heart Scale gift/);
 assert.match(g['unova:driftveil-city'][1][1],/hidden Heart Scale.*separate from the requested-move gift/);
 assert.match(g['unova:driftveil-city'][2][1],/HM Fly.*west on foot.*Water Stone.*Surf/);
 const [yard,warehouse,container]=g['unova:cold-storage'];
 assert.match(yard[1],/Rocky Helmet.*hidden Super Potion.*hidden Dive Ball.*Heart Scale/);
 assert.match(warehouse[1],/Net Ball.*TM Scald.*north, then east, then south.*visible Super Potion/);
 assert.match(container[1],/NeverMeltIce.*four Plasma Grunts.*Zinzolin.*postgame/);
 const plan=R.storyReviewCandidates;
 assert.deepEqual(plan.find(x=>x.id==='cold-storage-plasma').targets,[]);
 assert.deepEqual(plan.find(x=>x.id==='driftveil-fly').targets,[['items','fly']]);
});

test('Veilstone’s map opens separate Galactic references and does not swap the locks',()=>{
 const ids=['sinnoh:veilstone-city','sinnoh:galactic-warehouse','sinnoh:team-galactic-hq'];
 const [city,warehouse,hq]=ids.map(x=>byId.get(x)),g=T.connections([city,warehouse,hq]);
 const path=(from,to,available)=>T.referencePathFromConnections(g,from,to,{available});
 assert.deepEqual(path(city.id,warehouse.id,null).steps.map(x=>x.to),[warehouse.id]);
 assert.equal(path(city.id,warehouse.id,null).unknownRequirements,true);
 assert.equal(path(city.id,hq.id,['Storage Key']).status,'No sourced chain');
 assert.deepEqual(path(city.id,hq.id,['Galactic Key']).required,['Galactic Key']);
 assert.deepEqual(warehouse.items.find(x=>x.id==='galactic-key').requires,['Storage Key']);
 assert.deepEqual(g.edges.filter(x=>x.from===warehouse.id).map(x=>x.to),[city.id]);
 const B=require('../v5-built-in-area-maps.js');
 for(const r of [warehouse,hq]){assert.equal(B.referenceKind(r.id,null,r),'section');assert.equal(r.map.coordinates,null);}

});
test('Johto Reception Gate separates Victory Road from the Route 28 postgame hall',()=>{
 const id='johto:pokemon-league-reception-gate',road='johto:route-26',victory='johto:victory-road',west='johto:route-28';
 const g=T.connections([id,road,victory,west].map(x=>byId.get(x)));
 const steps=(from,to,o)=>T.referencePathFromConnections(g,from,to,o);
 assert.deepEqual(steps(road,victory).steps.map(x=>x.to),[id,victory]);
 assert.deepEqual(steps(road,victory).required,['Johto eight badges']);
 assert.deepEqual(steps(id,victory,{available:['Johto eight badges']}).steps.map(x=>x.to),[victory]);
 const unlock=['All five Elite Four clears','National OT Pokédex complete'];
 for(const available of [[],['Johto eight badges'],[unlock[0]],[unlock[1]]]){
  assert.equal(steps(id,west,{available}).status,'No sourced chain');
 }
 assert.deepEqual(steps(id,west,{available:unlock}).required,unlock);
 assert.equal(g.edges.some(e=>e.from===id&&e.to?.startsWith('kanto:')),false);
 const gate=byId.get(id),B=require('../v5-built-in-area-maps.js');
 assert.equal(gate.map.coordinates,null);
 assert.equal(B.referenceKind(id,null,gate),'section');
 for(const k of [road,west,victory])assert.equal(g.edges.some(e=>e.from===k&&e.to===id),true);
});

test('Hoenn story building references resolve without duplicating rosters or bypassing Victory Road',()=>{
 const B=require('../v5-built-in-area-maps.js');
 const buildings=[['dewford-gym','dewford-town'],['mossdeep-space-center','mossdeep-city'],['sootopolis-gym','sootopolis-city'],['pokemon-league','ever-grande-city']];
 for(const [building,parent] of buildings){
  const id='hoenn:'+building,host='hoenn:'+parent,r=byId.get(id),area=byId.get(host),g=T.connections([r,area]);
  assert.ok(g.edges.some(e=>e.to===id&&e.from===host));
  assert.equal(B.referenceKind(id,null,r),'section');
  assert.equal(r.trainers.length,0);assert.equal(r.items.length,0);assert.equal(r.map.coordinates,null);
 }
 const ids=['hoenn:route-128','hoenn:ever-grande-city','hoenn:victory-road','hoenn:pokemon-league'];
 const g=T.connections(ids.map(x=>byId.get(x))),q=T.referencePathFromConnections(g,ids[0],ids[3]);
 assert.deepEqual(q.steps.map(e=>e.to),ids.slice(1));
 assert.equal(g.edges.some(e=>e.from===ids[0]&&e.to===ids[3]),false);
 assert.equal(T.referencePathFromConnections(g,ids[0],ids[3],{available:['Surf']}).status,'No sourced chain');
});

test('five Kanto Gym destinations resolve with unchanged entry gates and no duplicate battles',()=>{
 const rows=[
  ['celadon-city','celadon-gym',['Cut']],
  ['fuchsia-city','fuchsia-gym',null],
  ['saffron-city','saffron-gym',['Silph Co. Giovanni defeated']],
  ['cinnabar-island','cinnabar-gym',['Secret Key acquired']],
  ['viridian-city','viridian-gym',['Kanto first seven badges']]
 ];
 const B=require('../v5-built-in-area-maps.js');
 for(const [source,target,requires] of rows){
  const city=byId.get('kanto:'+source),gym=byId.get('kanto:'+target);
  const g=T.connections([city,gym]),edge=g.edges.find(e=>e.from===city.id&&e.to===gym.id);
  assert.deepEqual(edge.requires,requires);
  assert.equal(T.referencePathFromConnections(g,city.id,gym.id,{available:[]}).status,'No sourced chain');
  if(requires)assert.deepEqual(T.referencePathFromConnections(g,city.id,gym.id,{available:requires}).required,requires);
  assert.equal(B.referenceKind(gym.id,null,gym),'section');
  assert.deepEqual(gym.items,[]);assert.deepEqual(gym.trainers,[]);assert.equal(gym.map.coordinates,null);
 }
});

test('opening Kanto guide covers nine areas and separates first visits and field returns',()=>{
 const g=R.collectionGuides;
 const stretch=['pallet-town','route-1','viridian-city','route-2','viridian-forest','pewter-city','route-3','mt-moon','route-4'].map(id=>'kanto:'+id);
 for(const id of stretch){assert.ok(byId.has(id),id);assert.ok(g[id]?.length,id);}
 assert.match(g[stretch[0]][1][1],/Parcel.*Pokédex.*Daisy.*separate gift/);
 assert.match(g[stretch[2]][0][1],/Poké Mart.*Return to Pallet via Route 1/);
 assert.match(g[stretch[2]][1][1],/Route 22 is not required/);
 assert.match(g[stretch[3]][0][1],/western approach.*north gate.*Pewter/);
 assert.doesNotMatch(g[stretch[3]][0][1],/Sharp Beak|Flash/);
 assert.match(g[stretch[3]][1][1],/field Cut.*Sharp Beak.*10 owned/);
 assert.match(g[stretch[4]][1][1],/hidden Potion.*separate stop.*north gate/);
 assert.match(g[stretch[5]][1][0],/return with Cut/);
 assert.match(g[stretch[7]][2][1],/Dome or Helix, not both/);
 assert.match(g[stretch[8]][1][1],/toward Cerulean.*Great Ball.*Mega Punch and Mega Kick.*Razz Berry.*Mega Drain/);
 assert.doesNotMatch(g[stretch[8]][0][1],/Mega Punch|Mega Kick|Mega Drain/);
 const plan=require('../v5-challenge.js').storyReferencePlan('Kanto',routes);
 const note=id=>plan.find(x=>x.id===id)?.note;
 assert.match(note('pallet-starter'),/north edge.*Oak.*lab/);
 assert.match(note('pallet-first-rival'),/Route 1 north to Viridian.*victory is required has not been verified/);
 assert.match(note('pallet-dex'),/laboratory in southeast Pallet.*western approach.*Viridian Forest/);
 assert.doesNotMatch(note('pallet-dex'),/Town Map|Cut|Sharp Beak/);
});


test('Unova early Guide names each reported opening stop without inventing access gates',()=>{
 const C=require('../v5-challenge.js');
 const plan=new Map(C.storyReferencePlan('Unova',routes).map(x=>[x.id,x]));
 const edges=[['nuvema-cheren','nuvema-xtransceiver'],['nuvema-xtransceiver','nuvema-bianca-house'],['nuvema-bianca-house','nuvema-cheren-lab'],['nuvema-cheren-lab','nuvema-dex'],['nuvema-dex','nuvema-town-map'],['nuvema-town-map','route1-juniper-balls'],['route1-juniper-balls','route1-bianca-check'],['route1-bianca-check','accumula-center'],['accumula-center','accumula-n'],['accumula-n','route2-running-shoes'],['route2-running-shoes','route2-bianca']];
 for(const [a,b] of edges)assert.ok(plan.get(b).previous.some(x=>x.id===a));
 for(const [i,t] of [['nuvema-xtransceiver','xtransceiver'],['nuvema-town-map','town-map'],['route1-juniper-balls','juniper-pokeball'],['route2-running-shoes','mom-shoes']]){
  const x=R.storyReviewCandidates.find(x=>x.id===i);
  assert.equal(x.classification,'unknown');assert.deepEqual(x.targets,[['items',t]]);
  assert.ok(T.checkpoint(routes,JSON.stringify([x.areaId,'items',t])));
  assert.ok(!R.objectives.some(x=>x.id===i));
 }
});

test('Unova Guide pages through seven reviewed story approaches before the existing scenes without changing saved completion',()=>{
 const fs=require('node:fs'),C=require('../v5-challenge.js'),A=require('../v5-story-evidence.js'),L=require('../v5-league-attempts.js'),F=require('../v5-regional-finale.js'),M=require('../v5-map-npc-card.js');
 const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const ui=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=ui.slice(ui.indexOf('let guidePage=null'),ui.indexOf('function activeGuide(')),profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}};
 const guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,T,L,F,A,R,routes,()=>profile,()=>null);
 const now=Date.now(),run=C.newRun({id:'unova-floors',name:'Unova storyline',mode:'story',progression:'flexible',at:now-60000});
 let h=[],t=run.startedAt;
 const steps=(r,active=run)=>{const ctx=A.routingContext(h,active,r);return guideSteps(r,active,C.areaObjectives(ctx.run,r,ctx.checks,T,null),ctx,{pokemon:[]},{rows:[]});};
 const mark=(r,id,active=run)=>{const key=JSON.stringify([r.id,'guide-action',id]),q=C.guideActionTarget(r,key);const input={objective:key,at:++t,confirmed:true,evidence:'Actual passage or scene',kind:'story-action',result:q.result,actionCompleted:true};h=A.record(h,active,r,T,C,input,now);profile.drafts.storyEvidenceV5=h;return key;};
 const chains=[
  ['cold-storage',[['cold-storage-container-door','192'],['cold-storage-plasma','193']],'driftveil-city'],
  ['dragonspiral-tower',[["dragonspiral-entry-stair","206"],["dragonspiral-pillar-stair","207"],["dragonspiral-jump-room","209"],['dragonspiral-plasma-4f','210'],["dragonspiral-ring-room","211"],['dragonspiral-plasma-6f','212'],["dragonspiral-summit-stair","212"],['dragonspiral-n','213']],'icirrus-city'],
  ['relic-castle',[["relic-story-west-stair","160"],['relic-plasma-b1f','161'],['relic-plasma-b2f','162'],['relic-plasma-b3f','163'],['relic-plasma-b4f','164'],['relic-castle-confrontation','165']],'desert-resort']
 ];
 mark(byId.get('unova:icirrus-city'),'icirrus-freeze-badge');
 for(const [slug,chain,next] of chains){
  const r=byId.get('unova:'+slug),ref=lookup(r.name,r.region),before=JSON.stringify(r),keys=chain.map(([id])=>JSON.stringify([r.id,'guide-action',id]));
  for(const [i,[id,section]] of chain.entries()){
   const shown=steps(r),first=shown.find(s=>!s.done),key=keys[i];assert.equal(first?.action?.key,key);
   for(const later of keys.slice(i+1))assert.equal(shown.find(s=>s.keys.includes(later))?.action,null);
   const location=C.guideMapStepLocation(r,first),d=M.guideObjectiveDescriptor(ref,location.goal);assert.equal(d.section,section);
   if(i<chain.length-1){if(id==='cold-storage-container-door'){assert.equal(d.kind,'exits');assert.equal(d.key,'192:1');assert.equal(d.expected,'unova-story-landmark');}else if(["dragonspiral-entry-stair","dragonspiral-pillar-stair","dragonspiral-summit-stair","relic-story-west-stair","castle-main-entrance","castle-main-stair-1","castle-main-stair-2","castle-main-stair-3","castle-throne-door"].includes(id)){assert.equal(d.kind,'exits');assert.equal(d.expected,'unova-story-landmark');}else{assert.equal(d.kind,'rooms');assert.equal(d.roomOnly,true);}assert.equal(M.guideObjectiveMarker(d,section,[]),null);const q=C.guideActionTarget(r,key);assert.equal(q.result,'sequence-completed');}
   assert.equal(mark(r,id),key);
   assert.equal(A.checks(h,run)[key],undefined);
  }
  assert.equal(steps(r).find(s=>!s.done)?.handoff?.id,'unova:'+next);assert.equal(JSON.stringify(r),before);
  // Undoing one exact floor observation returns to it while the final scene
  // has not yet been confirmed; no individual trainer victory is inferred.
  const final=h.find(x=>x.objective===keys.at(-1)),firstMark=h.find(x=>x.objective===keys[0]);
  const completed=h;h=A.undoMark(h,run,r,final.objective,final.at);h=A.undoMark(h,run,r,firstMark.objective,firstMark.at);
  // Later confirmed floor visits supersede the newly inserted approaches. Undo their observations as well.
  if(chain.length>2)for(const mark of h.filter(x=>keys.slice(1,-1).includes(x.objective)))h=A.undoMark(h,run,r,mark.objective,mark.at);
  profile.drafts.storyEvidenceV5=h;
  assert.equal(steps(r).find(s=>!s.done)?.action?.key,keys[0]);h=completed;profile.drafts.storyEvidenceV5=h;
 }
 // A pre-existing run with only the two final scene marks must not acquire
 // six retroactive steps, fabricated battle credit, or a blocked handoff.
 const old=C.newRun({id:'old-run',name:'Existing run',mode:'story',progression:'flexible',at:run.startedAt});
 h=[];profile.drafts.storyEvidenceV5=h;
 mark(byId.get('unova:icirrus-city'),'icirrus-freeze-badge',old);
 for(const [slug,chain,next] of chains){
  const r=byId.get('unova:'+slug);mark(r,chain.at(-1)[0],old);
  const shown=steps(r,old);assert.equal(shown.find(s=>!s.done)?.handoff?.id,'unova:'+next);
  for(const [id] of chain.slice(0,-1)){assert(!shown.some(s=>s.keys.includes(JSON.stringify([r.id,'guide-action',id]))));assert(!h.some(x=>x.objective===JSON.stringify([r.id,'guide-action',id])));}
 }
 assert.deepEqual(A.checks(h,old),{});
});

test('Bell Tower Guide navigates twelve exact passages before Ho-Oh and preserves already completed runs',()=>{
 const fs=require('node:fs'),C=require('../v5-challenge.js'),A=require('../v5-story-evidence.js'),L=require('../v5-league-attempts.js'),F=require('../v5-regional-finale.js'),M=require('../v5-map-npc-card.js');
 const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const ui=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=ui.slice(ui.indexOf('let guidePage=null'),ui.indexOf('function activeGuide(')),profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}};
 const guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,T,L,F,A,R,routes,()=>profile,()=>null);
 const now=Date.now();let run=C.newRun({id:'bell-steps',name:'Bell Tower',mode:'story',progression:'flexible',at:now-60000});const r=byId.get('johto:bell-tower'),ref=lookup('Bell Tower','Johto'),before=JSON.stringify(r),steps=[
  ['bell-tower-up-1f','111','332','w1'],['bell-tower-up-2f','332','333','w1'],['bell-tower-up-3f','333','334','w1'],['bell-tower-up-4f','334','335','w1'],['bell-tower-up-5f','335','336','w3'],['bell-tower-up-6f','336','337','w1'],['bell-tower-up-7f','337','338','w1'],['bell-tower-8f-south-panel','338','339','w1'],['bell-tower-9f-west-panel','339','338','w0'],['bell-tower-8f-central-panel','338','339','w2'],['bell-tower-up-9f','339','341','w6'],['bell-tower-up-10f','341','340','w1']];
 let h=[],t=run.startedAt;const shown=(active=run)=>{const ctx=A.routingContext(h,active,r);return guideSteps(r,active,C.areaObjectives(ctx.run,r,ctx.checks,T,null),ctx,{pokemon:[]},{rows:[]});};
 const first=active=>shown(active).find(x=>!x.done);
 assert(!first());
 const radio=byId.get('johto:goldenrod-radio-tower'),wing=C.guideActionTarget(radio,JSON.stringify([radio.id,'guide-action','johto-rainbow-wing']));
 h=A.record(h,run,radio,T,C,{objective:wing.key,kind:'story-action',result:wing.result,confirmed:true,actionCompleted:true,evidence:'Received wing',at:++t},now);profile.drafts.storyEvidenceV5=h;assert(!first());
 const city=byId.get('johto:ecruteak-city'),bell=R.storyReviewCandidates.find(x=>x.id==='ecruteak-clear-bell').targets[0];
 run=C.recordStoryGuideVisit(run,city,{stage:'kimono-finale',at:++t,confirmed:true,evidence:'Returned for Kimono Girls'},now);
 h=A.record(h,run,city,T,C,{objective:JSON.stringify([city.id,...bell]),kind:'item-collected',confirmed:true,actionCompleted:true,evidence:'Received bell',at:++t},now);profile.drafts.storyEvidenceV5=h;
 for(const [id,from,to,door] of steps){const step=first(),key=JSON.stringify([r.id,'guide-action',id]);assert.equal(step?.action?.key,key);
  const loc=C.guideMapStepLocation(r,step),d=M.guideObjectiveDescriptor(ref,loc.goal);assert.equal(d.section,from);assert.equal(d.target,to);assert.equal(d.key,door);
  const q=C.guideActionTarget(r,key);assert(q?.result==='sequence-completed');h=A.record(h,run,r,T,C,{objective:key,kind:'story-action',result:q.result,confirmed:true,actionCompleted:true,evidence:'Reached next floor',at:++t},now);profile.drafts.storyEvidenceV5=h;assert.equal(A.checks(h,run)[key],undefined);
 }
 const boss=JSON.stringify([r.id,'trainers','npc:johto:bell-tower:roof-ho-oh-boss-encounter']);assert.equal(first().action.key,boss);
 const finalMark=h.at(-1);h=A.undoMark(h,run,r,finalMark.objective,finalMark.at);profile.drafts.storyEvidenceV5=h;assert.equal(first().action.key,finalMark.objective);
 let old=C.newRun({id:'old-bell',name:'Old Bell Tower run',mode:'story',progression:'flexible',at:run.startedAt});
 const oldVisit=run.storyGuideVisits.find(x=>x.areaId===city.id);old=C.recordStoryGuideVisit(old,city,{stage:'kimono-finale',at:oldVisit.at,confirmed:true,evidence:'Previously confirmed return'},now);
 const originalMarks=h.filter(x=>[radio.id,city.id].includes(x.areaId)).map(x=>({...x,runId:old.id}));
 h=A.record(originalMarks,old,r,T,C,{objective:boss,kind:'trainer-victory',result:'victory',stage:'story',confirmed:true,actionCompleted:true,evidence:'Observed whole boss victory',at:++t},now);profile.drafts.storyEvidenceV5=h;
 assert(shown(old).some(x=>x.done&&x.keys.includes(boss)));assert.equal(h.length,3);assert.equal(JSON.stringify(r),before);for(const [id] of steps)assert(!shown(old).some(x=>x.keys.includes(JSON.stringify([r.id,'guide-action',id]))));
});

test('Castle hallway stages are gated by the initial League, preserve the pending capture, and do not reopen a completed finale',()=>{
 const fs=require('node:fs'),C=require('../v5-challenge.js'),A=require('../v5-story-evidence.js'),L=require('../v5-league-attempts.js'),M=require('../v5-map-npc-card.js');
 const ui=fs.readFileSync(path.join(__dirname,'../v5-challenge-ui.js'),'utf8'),block=ui.slice(ui.indexOf('let guidePage=null'),ui.indexOf('function activeGuide(')),profile={drafts:{storyEvidenceV5:[],leagueAttemptsV5:[]}};
 let finale={rows:[{state:'pending'},{state:'pending'},{state:'pending'},{state:'pending'}]};
 const guideSteps=new Function('C','R','V5LeagueAttempts','V5RegionalFinale','V5StoryEvidence','V5ChallengeReference','V5Routes','V','access',block+'\nreturn guideSteps;')(C,T,L,{status:()=>finale},A,R,routes,()=>profile,()=>null);
 const r=byId.get('unova:n-s-castle'),now=Date.now(),run=C.newRun({id:'castle-stairs',name:'Castle',mode:'story',progression:'flexible',at:now-60000});
 const ids=['castle-main-entrance','castle-main-stair-1','castle-main-stair-2','castle-main-stair-3','castle-throne-door'],key=id=>JSON.stringify([r.id,'guide-action',id]),keys=ids.map(key),capture='Catch Zekrom (temporary story capture)';
 let h=[];const shown=(active=run)=>{const ctx=A.routingContext(h,active,r);return guideSteps(r,active,C.areaObjectives(ctx.run,r,ctx.checks,T,null),ctx,{pokemon:[]},{rows:[]});};
 assert(!shown().some(s=>s.keys.some(k=>keys.includes(k))));
 assert.equal(shown().find(s=>s.title===capture).action,null);
 finale.rows[0].state='done';
 for(const [i,id] of ids.entries()){
  const rows=shown(),first=rows.find(x=>!x.done);
  assert.equal(first.action.key,key(id));
  assert.equal(rows.find(s=>s.title===capture).action,null);
  for(const later of keys.slice(i+1))assert.equal(rows.find(s=>s.keys.includes(later))?.action,null);
  h=A.record(h,run,r,T,C,{objective:key(id),at:run.startedAt+i+1,confirmed:true,evidence:'Synthetic hallway arrival',kind:'story-action',result:'sequence-completed',actionCompleted:true},now);profile.drafts.storyEvidenceV5=h;
 }
 assert.equal(shown().find(x=>!x.done).title,capture);
 assert.equal(shown().find(x=>x.title===capture).action.kind,'story-capture');
 assert.deepEqual(A.checks(h,run),{});
 const old=C.newRun({id:'castle-old',name:'Old completed castle',mode:'story',progression:'flexible',at:run.startedAt});
 finale.rows[1].state='done';
 assert(!shown(old).some(s=>s.keys.some(k=>keys.includes(k))));
 assert.equal(shown(old).find(s=>s.title===capture).done,true);
});

test('all 157 advisory door records retain exact indexed identity and fail closed when stale',()=>{
 const C=require('../v5-challenge.js'),source=require('node:fs').readFileSync(require.resolve('../v5-challenge.js'),'utf8'),prefix='const guideAdvisoryDoorRules=Object.freeze(';
 const rows=JSON.parse(source.split(prefix)[1].split(');')[0]),ids=new Set();
 assert.equal(rows.length,157);
 for(const row of rows){
  const id=JSON.stringify([row.sourceId,row.destId,row.region,row.fromName,row.toName]);assert.ok(!ids.has(id));ids.add(id);
  const a=byId.get(row.sourceId),b=byId.get(row.destId),cable=row.sourceId==='hoenn:route-112'&&row.destId==='hoenn:mt-chimney';
  const target={handoff:b,advisoryHandoff:true,...(cable?{scriptedHandoff:'hoenn-cable-summit'}:{})};
  assert.equal(C.guideMapStepKey(a,target),JSON.stringify([row.sourceId,'exits','handoff:'+row.destId]),id);
  assert.equal(C.guideMapStepKey(a,{...target,done:true}),null,id);
  assert.equal(C.guideMapStepKey(a,{...target,handoff:{...b,name:'Unreviewed target'}}),null,id);
  const dup={...a,connections:[...a.connections,a.connections.find(e=>e.name===b.name)]};
  assert.equal(C.guideMapStepKey(dup,target),null,id);
  const stale={...a,connections:a.connections.map(e=>e.name===b.name?{...e,conditional:true}:e)};
  assert.equal(C.guideMapStepKey(stale,target),null,id);
 }
});

test('shared advisory edge guard preserves null semantics and rejects stale directions or conditions',()=>{
 const C=require('../v5-challenge.js'),a=byId.get('unova:route-4'),b=byId.get('unova:nimbasa-city'),key=JSON.stringify([a.id,'trainers','npc:unova:route-4:rival-cheren']),target={handoff:b,advisoryHandoff:true};
 assert.ok(C.guideNimbasaGateDeparture(a,target,key));
 for(const patch of [{requires:[]},{requires:['Surf']},{direction:'wrong'},{referenceOnly:true},{conditional:true},{oneWay:true}]){
  const stale={...a,connections:a.connections.map(e=>e.name===b.name?{...e,...patch}:e)};
  assert.equal(C.guideNimbasaGateDeparture(stale,target,key),null);
  const reverse={...b,connections:b.connections.map(e=>e.name===a.name?{...e,...patch}:e)};
  assert.equal(C.guideNimbasaGateDeparture(a,{...target,handoff:reverse},key),null);
 }
});
test('five latest-action arrival cues share exact run, scope, time and latest-observation safeguards',()=>{
 const C=require('../v5-challenge.js'),cases=[
  ['guideColdStorageReturnCue','unova:cold-storage','unova:driftveil-city','cold-storage-plasma'],
  ['guideSkylaDepartureCue','unova:mistralton-city','unova:route-7','mistralton-jet-badge'],
  ['guideBrycenDepartureCue','unova:icirrus-city','unova:dragonspiral-tower','icirrus-freeze-badge'],
  ['guideDragonspiralReturnCue','unova:dragonspiral-tower','unova:icirrus-city','dragonspiral-n'],
  ['guideRelicReturnCue','unova:relic-castle','unova:desert-resort','relic-castle-confrontation']
 ];
 for(const [fn,from,to,id] of cases){
  const a=byId.get(from),b=byId.get(to),action=C.guideActionOptions(a).find(x=>x.id===id),run={id:'test',startedAt:1},target={handoff:b,advisoryHandoff:true},mark={runId:run.id,areaId:a.id,objective:action.key,kind:'story-action',scope:action.scope,source:'manual-reviewed-observation',evidence:'Observed',at:2};
  assert.equal(C[fn](run,a,target,[mark],3),true,fn);
  for(const patch of [{runId:'other'},{areaId:'other'},{objective:'other'},{kind:'trainer-victory'},{scope:'other'},{source:'unreviewed'},{evidence:''},{at:0},{at:4},{at:2.5}])assert.ok(!C[fn](run,a,target,[{...mark,...patch}],3),fn);
  assert.ok(!C[fn](run,a,target,[mark,mark],3),fn);assert.ok(!C[fn](run,a,target,[mark,{...mark,objective:'later',at:3}],3),fn);
  assert.ok(!C[fn]({...run,storyGuideVisits:[{runId:run.id,at:3}]},a,target,[mark],3),fn);
  assert.equal(C[fn](run,a,target,[{...mark,runId:'other',at:99},mark],3),true,fn);
 }
});
