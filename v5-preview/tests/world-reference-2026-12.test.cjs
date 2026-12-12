const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const A=require('../v5-route-tools.js'),H=require('../v5-hm-reference.js');
const bundle=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
const r=id=>bundle.find(x=>x.id===id);
test('new interactions surface in every region without duplicating linked rewards',()=>{
 const cases={
  'kanto-celadon-city':'tea-giver','kanto-saffron-city':'dojo-reward','johto-violet-city':'onix-trader','johto-ice-path':'kimono-girl',
  'hoenn-fortree-city':'plusle-trader','hoenn-weather-institute':'castform-scientist','sinnoh-iron-island':'riley',
  'unova-dreamyard':'early-monkey-giver','unova-route-18':'larvesta-giver'
 };
 for(const [slug,key] of Object.entries(cases)){
  const area=r(slug.replace('-',':'));
  const matches=A.areaNPCs(area).other.filter(x=>x.entry.id==='interaction:'+area.id+':'+key);
  assert.equal(matches.length,1,area.id);
  const n=matches[0].entry;
  assert.equal(new URL(n.source).protocol,'https:',n.id);
  for(const id of n.itemIds)assert.equal(area.items.filter(i=>i.id===id).length,1,n.id+' / '+id);
 }
 const yard=r('unova:dreamyard'),monkey=yard.items.filter(x=>x.id==='early-monkey-gift');
 assert.equal(monkey.length,1);assert.equal(A.requirementStatus(monkey[0],[]).status,'Listed field access met');
 const role=yard.npcs.find(x=>x.id.endsWith(':early-monkey-giver')).role;
 for(const pair of ['Snivy → Panpour','Tepig → Pansage','Oshawott → Pansear'])assert.ok(role.includes(pair));
 assert.equal(r('sinnoh:iron-island').items.find(x=>x.id==='hidden-iron-plate').kind,'hidden');
});
test('Dojo lists the source roster and exactly one gift choice, not two required claims',()=>{
 const saffron=r('kanto:saffron-city'),gifts=saffron.items.filter(x=>x.choiceGroup==='saffron-dojo-gift');
 assert.equal(gifts.length,2);
 assert.equal(saffron.trainers.filter(x=>x.floor==='Fighting Dojo').length,5);
 const koichi=saffron.trainers.find(x=>x.name==='Black Belt Koichi');
 assert.ok(koichi.team.some(x=>x.species==='Hitmontop'));
 const checks=A.setCompletion(saffron,'items',gifts[0].id,{},true);
 assert.ok(A.completion(saffron,'items',gifts[1],checks).excluded);
});
test('patch references keep bypasses post-badge and field acquisition separate from field use',()=>{
 const gyms={'kanto:celadon-city':'Rainbow','kanto:saffron-city':'Marsh','kanto:fuchsia-city':'Soul','hoenn:petalburg-city':'Balance','hoenn:lavaridge-town':'Heat','hoenn:mossdeep-city':'Mind','hoenn:sootopolis-city':'Rain','hoenn:fortree-city':'Feather'};
 for(const [id,badge] of Object.entries(gyms)){
  assert.ok(r(id).navigationNotes.some(n=>n.startsWith('Gym revisit shortcut:')&&n.includes('after earning the '+badge+' Badge')),id);
  assert.ok(r(id).source.changes.includes('/199536-'),id);
 }
 const ref=H.list('Johto').find(x=>x.ability==='Flash');
 assert.match(ref.location,/Sprout Tower 3F/);assert.equal(ref.badge,null);assert.equal(H.draft('Johto','Flash').confirmed,false);
 const gift=r('sinnoh:oreburgh-gate').items.find(i=>i.id==='rock-smash');
 assert.equal(A.requirementStatus(gift,[]).status,'Listed field access met');
});
test('updated encounters distinguish seasons, sections and reported rotating pools',()=>{
 for(const [id,term] of [['hoenn:sky-pillar',/2F and 4F/],['sinnoh:great-marsh',/semi-random daily/],['sinnoh:trophy-garden',/semi-random daily/],
  ['johto:safari-zone',/not guaranteed current/],['kanto:altering-cave',/temporarily removed/],['hoenn:altering-cave-hoenn',/temporarily removed/],
  ['unova:twist-mountain',/cave-based Dusk Ball bonus/],['sinnoh:lake-verity',/low-water section/]]){
  assert.ok(r(id).navigationNotes.some(n=>term.test(n)),id);
  assert.equal(r(id).map.coordinates,null,id);
 }
});
