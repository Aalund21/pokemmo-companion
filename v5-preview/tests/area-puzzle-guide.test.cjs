const test=require('node:test'),a=require('node:assert/strict'),B=require('../v5-area-browser.js'),R=require('../v5-puzzle-references.js'),E=require('../v5-puzzle-evidence.js');
const ruins=require('../routes/sinnoh-solaceon-ruins.json'),icirrus=require('../routes/unova-icirrus-city.json');
const render=(r,c={},g={})=>B.areaPuzzleGuideMarkup(r,c,g,R,E);
test('puzzle guidance is collapsed inside area; source diagrams and optional marks are not a tile route',()=>{const h=render(ruins);a.equal(h.startsWith('<details data-ab-puzzle-guide>'),true);a.equal((h.match(/<svg /g)||[]).length,6);a.equal(h.includes('not diagonal movement commands'),true);a.equal(h.includes('Reading marks do not record game progress'),true);});
test('reviewed Icirrus evidence remains partial and phase scoped',()=>{const h=render(icirrus);a.equal(h.includes('Partial evidence only'),true);a.equal(h.includes('Before gym completion'),true);a.equal(h.includes('9 observations'),true);});
test('unindexed and encounter-only areas and missing dependencies do not expose guide',()=>{a.equal(render({id:'kanto:route-1'}),'');a.equal(render({...ruins,referenceOnly:true}),'');a.equal(B.areaPuzzleGuideMarkup(ruins,{}, {},null,E),'');a.equal(B.areaPuzzleGuideMarkup(ruins,{}, {},R,null),'');});
test('rendering uses regional badge checks without changing input',()=>{const r={id:'kanto:celadon-city',name:'Celadon City',region:'Kanto'},c={'Kanto:gym3':true},g={Kanto:{gyms:['Brock','Misty','Lt. Surge','Erika — Celadon']}},before=JSON.stringify([r,c,g]);a.equal(render(r,c,g).includes('Badge recorded on this character'),true);a.equal(render(r,{'Johto:gym3':true},g).includes('Badge status unknown'),true);a.equal(JSON.stringify([r,c,g]),before);});

test('newly indexed Pewter renders real area puzzle reference without claiming gameplay verification',()=>{const r=require('../routes/kanto-pewter-city.json'),h=render(r);a.match(h,/Brock Gym approach/);a.match(h,/Not independently gameplay verified/);a.match(h,/No badge bypass rule recorded/);});

test('Ilex and Safari area Wiki show manual sources without a tile route',()=>{
 for(const id of ['johto-ilex-forest','kanto-safari-zone']){
  const r=require('../routes/'+id+'.json'),h=render(r);
  a.match(h,/Reading marks do not record game progress/);
  a.match(h,/Not independently gameplay verified/);
  a.match(h,id.startsWith('johto')?/Farfetch’d recovery/:/Safari entrance to Gold Teeth/);
 }
});

test('Team Rocket HQ area Wiki shows the distinct password, battle, signal and reward phases',()=>{
 const h=render(require('../routes/johto-team-rocket-hq.json'));
 for(const title of ['Hideout entrance and two grunt passwords','Two passwords to the boss room','Return from Petrel to the transmitter','Transmitter shutdown','Receive Whirlpool from Lance'])a.ok(h.includes(title),title);
 a.match(h,/Reading marks do not record game progress/);a.match(h,/Not independently gameplay verified/);
});

test('Tower Wiki preserves historical floor landmarks without implying exact walking progress',()=>{
 const h=render(require('../routes/kanto-pokemon-tower.json'));
 for(const phase of ['Tower entrance and second-floor rival','Floors 3–6 and the Marowak gate','Seventh-floor Rocket rescue'])a.ok(h.includes(phase),phase);
 a.match(h,/Reading marks do not record game progress/);a.match(h,/explicitly outdated/);a.match(h,/separate Lavender Town house visit/);
});

test('Johto Victory Road Wiki shows two story phases without recording travel or HM permission',()=>{
 const h=render(require('../routes/johto-victory-road.json'));
 a.match(h,/Entrance to the 3F Rock Climb pickup/);a.match(h,/Rock Climb detour to Silver and the League exit/);
 a.match(h,/does not unlock field use/);a.match(h,/Reading marks do not record game progress/);a.match(h,/Not independently gameplay verified/);
});

test('Rock Tunnel Wiki exposes north-to-south manual reference but no route certification',()=>{
 const h=render(require('../routes/kanto-rock-tunnel.json'));a.match(h,/Rock Tunnel north-to-south ladder sequence/);
 a.match(h,/Flash is useful/);a.match(h,/southern Route 10 exit/);a.match(h,/Not independently gameplay verified/);
});

test('Sinnoh area Wiki keeps summit alternatives and Distortion puzzle distinct from battles',()=>{
 const mountain=render(require('../routes/sinnoh-mt-coronet.json')),world=render(require('../routes/sinnoh-distortion-world.json'));
 a.match(mountain,/Summit approach from Route 207/);a.match(mountain,/northern Route 211/);a.match(mountain,/optional Defog/);
 a.match(world,/early dialogue, not the later battle/);a.match(world,/Uxie.*Azelf.*Mesprit/);a.match(world,/Final Cyrus battle/);a.match(world,/Giratina battle and portal to Sendoff Spring/);
 for(const html of [mountain,world]){a.match(html,/Reading marks do not record game progress/);a.match(html,/Not independently gameplay verified/);}
});

test('Hoenn cave and summit Wiki separates hiker, letter, Aqua and emblem without asserting a walking path',()=>{
 const granite=render(require('../routes/hoenn-granite-cave.json')),pyre=render(require('../routes/hoenn-mt-pyre.json'));
 a.match(granite,/Granite Cave entrance and hiker/);a.match(granite,/Granite Cave stairs to Steven and back/);
 a.match(pyre,/Mt\. Pyre approach and Aqua encounters/);a.match(pyre,/Mt\. Pyre summit elder and Magma Emblem/);
 for(const html of [granite,pyre]){a.match(html,/Reading marks do not record game progress/);a.match(html,/Not independently gameplay verified/);}
});

test('Hoenn inland Wiki offers four manual traversal references without changing story progress',()=>{
 for(const [id,phase] of [['fiery-path','Fiery Path south-to-north crossing'],['meteor-falls','Meteor Falls first story visit and southern exit'],['rusturf-tunnel','Rusturf Tunnel later Rock Smash crossing'],['route-112','Route 112 cable car trip to Mt. Chimney']]){
  const h=render(require('../routes/hoenn-'+id+'.json'));
  a.ok(h.includes(phase));a.match(h,/Reading marks do not record game progress/);a.match(h,/Not independently gameplay verified/);
 }
});

test('Wellspring, Pinwheel and Chargestone Wiki show source-scoped manual travel instructions',()=>{
 for(const [id,phase] of [['wellspring-cave','Wellspring Cave rescue and Route 3 return'],['pinwheel-forest','Pinwheel Forest western chase and northern bridge exit'],['chargestone-cave','Chargestone Cave crystal landmarks and east-side ascent']]){
  const h=render(require('../routes/unova-'+id+'.json'));
  a.ok(h.includes(phase));a.match(h,/Reading marks do not record game progress/);a.match(h,/Not independently gameplay verified/);
 }
});

test('early Kanto traversal references remain read-only and have no tile claims',()=>{
 const refs=require('../v5-puzzle-references.js');
 for(const area of ['kanto:viridian-forest','kanto:mt-moon','kanto:s-s-anne']){
  const q=refs.reference(area);
  a.equal(q.routable,false);a.equal(q.checkpoint.gameplayVerified,false);
  a.deepEqual(q.checkpoint.landmarks,[]);
 }
});

test('Victory Road Wiki exposes source phase directions and keeps optional objectives separate',()=>{
 for(const [region,phrase] of [
  ['kanto',/east onto the white floor switch/],
  ['hoenn',/Wally.*first-story Victory Road encounter/],
  ['sinnoh',/Route 224.*separate postgame/],
  ['unova',/hidden Ultra Ball is optional/]
 ]){
  const route=require('../routes/'+region+'-victory-road.json'),h=render(route);
  a.match(h,phrase);a.match(h,/Reading marks do not record game progress/);
  a.match(h,/Not independently gameplay verified/);a.match(h,/Historical PokeMMO story traversal/);
 }
});

test('late story traversal references remain read-only in all four Wiki area articles',()=>{
 for(const [id,phrase] of [
  ['kanto-silph-co',/Optional: After defeating Giovanni.*Master Ball/],
  ['johto-goldenrod-radio-tower',/Leave the tower.*Goldenrod Tunnel.*Card Key before returning/],
  ['hoenn-sky-pillar',/First story visit after Wallace opens the tower/],
  ['unova-n-s-castle',/consecutive initial Elite Four attempt/]
 ]){
  const h=render(require('../routes/'+id+'.json'));
  a.match(h,phrase);a.match(h,/Reading marks do not record game progress/);a.match(h,/Not independently gameplay verified/);
 }
});

test('Bell Tower and both Galactic buildings open read-only area Wiki references',()=>{
 for(const [id,phrase] of [
  ['johto-bell-tower',/complete two-phase Ho-Oh story boss battle/],
  ['sinnoh-galactic-warehouse',/Return to Veilstone and use the separate Team Galactic HQ entrance/],
  ['sinnoh-team-galactic-hq',/Confirm reaching the entrance; Saturn’s battle and the release switch are the following step/]
 ]){
  const h=render(require('../routes/'+id+'.json'));
  a.match(h,phrase);a.match(h,/Reading marks do not record game progress/);a.match(h,/Not independently gameplay verified/);
 }
});

test('Hoenn hideouts and Seafloor Cavern open historical, read-only Wiki references',()=>{
 for(const [id,phrase] of [
  ['hoenn-magma-hideout',/confirm reaching Maxie.*Defeating Maxie is the following battle step/],
  ['hoenn-aqua-hideout',/approach Matt farther west at the water’s edge.*following battle/],
  ['hoenn-seafloor-cavern',/Receive Dive from Steven following the space station incident/]
 ]){
  const h=render(require('../routes/'+id+'.json'));
  a.match(h,phrase);a.match(h,/Reading marks do not record game progress/);a.match(h,/Not independently gameplay verified/);a.match(h,/Historical PokeMMO story traversal/);
 }
});
