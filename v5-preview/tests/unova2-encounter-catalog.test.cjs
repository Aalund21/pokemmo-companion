'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {catalog,counts,validate}=require('../prerelease/unova2/encounter-catalog.cjs');
const copy=()=>structuredClone(catalog);
test('wild pools through the League approach, all twenty original Hidden Grottos, and static references remain offline',()=>{
 assert.deepEqual(counts,{wildPools:339,wildRows:1350,wildAreas:59,grottos:20,grottoRows:75,grottoItemRows:31,staticEncounters:29,swarmEncounters:23,memoryLinkEncounters:14,habitatAreasWithPoolCandidates:57,productionVerified:0});
 assert(Object.isFrozen(catalog.grottos[0].entries[0]));
 const visited=new Set(catalog.grottos.map(p=>p.id));assert.equal(visited.size,20);
 assert.equal(catalog.extraAreas.length,24);
});
test('seasonal and edition-specific encounter tables maintain independent 100% distributions',()=>{
 const route20=catalog.wildPools.find(p=>p.id==='unova2:route-20:pool:grass');
 assert.deepEqual(route20.entries.find(e=>e.species==='Pidove').rate,{spring:25,summer:5,autumn:25,winter:25});
 const r4=catalog.wildPools.find(p=>p.area==='unova2:route-4');
 assert.deepEqual(r4.entries.find(e=>e.species==='Trubbish').versions,['B2']);
 assert.deepEqual(r4.entries.find(e=>e.species==='Minccino').versions,['W2']);
 for(const mutate of [c=>c.wildPools[0].entries[0].rate=49,c=>c.wildPools.find(p=>p.id===route20.id).entries[1].rate.summer=6,c=>delete c.wildPools.find(p=>p.area==='unova2:route-4').entries.find(e=>e.species==='Trubbish').versions,c=>c.wildPools[0].entries[0].levels=[4,2],c=>c.wildPools[0].entries.push(c.wildPools[0].entries[0])]){
  const c=copy();mutate(c);assert.throws(()=>validate(c));
 }
 const grimer=catalog.wildPools.find(p=>p.area==='unova2:castelia-sewers').entries.find(e=>e.species==='Grimer');
 assert.deepEqual(grimer.discreteLevels,[15,17]);
});
test('late-story pools preserve form, zero-season rates, floor and version distinctions',()=>{
 const get=id=>catalog.wildPools.find(p=>p.id==='unova2:'+id);
 const r6=get('route-6:pool:dark-grass');
 assert.equal(r6.source,'route-6');assert.deepEqual(r6.entries.find(e=>e.species==='Swadloon').levels,[29,29]);
 assert.deepEqual(r6.entries.find(e=>e.form==='Spring').discreteLevels,[26,28]);
 assert.deepEqual(r6.entries.find(e=>e.form==='Spring').rate,{spring:30,summer:0,autumn:0,winter:0});
 const r7=get('route-7:pool:grass');assert.equal(r7.entries.find(e=>e.species==='Cubchoo').rate.summer,0);
 assert.deepEqual(get('route-6:pool:surf').entries.find(e=>e.species==='Basculin').levels,[10,25]);
 assert.deepEqual(get('route-6:pool:rippling-surf').entries.filter(e=>e.species==='Basculin').map(e=>[e.versions[0],e.form]),[['B2','Blue-Striped'],['W2','Red-Striped']]);
 assert.equal(get('route-6:pool:rippling-fishing').entries.find(e=>e.species==='Politoed').rate,5);
 assert.equal(get('reversal-mountain:pool:main').entries.find(e=>e.species==='Camerupt').versions[0],'W2');
 assert.equal(get('chargestone-cave:pool:b2f').entries.find(e=>e.species==='Tynamo').rate,8);
 assert.equal(get('undella-bay:pool:surf').entries.find(e=>e.species==='Spheal').rate.winter,30);
 assert.equal(get('giant-chasm:pool:crater-grass').entries.find(e=>e.species==='Ditto').rate,15);
 assert.equal(get('victory-road:pool:cave-2f-back').entries.find(e=>e.species==='Boldore').rate,80);
 for(const mutate of [c=>c.wildPools.find(p=>p.id==='unova2:route-7:pool:grass').entries.find(e=>e.species==='Cubchoo').rate.winter=0,c=>c.wildPools.find(p=>p.id==='unova2:route-6:pool:surf').entries[0].form='Blue-Striped',c=>c.wildPools.find(p=>p.id==='unova2:route-6:pool:grass').entries.find(e=>e.form==='Spring').rate.spring=0]){
 const x=copy();mutate(x);assert.throws(()=>validate(x));}
});
test('water availability, postgame rod, and original shadow outcome rates remain distinct',()=>{
 const get=id=>catalog.wildPools.find(p=>p.id==='unova2:'+id);
 const sewer=get('castelia-sewers:pool:surf');
 assert.deepEqual(sewer.availableSeasons,['spring','summer']);assert.equal(sewer.entries[0].rate.winter,0);
 assert.deepEqual(get('route-20:pool:surf').entries.find(e=>e.species==='Basculin').levels,[7,15]);
 assert.equal(get('floccesy-ranch:pool:rippling-surf').entries.find(e=>e.species==='Marill').rate,30);
 assert.deepEqual(get('route-11:pool:fishing').entries.find(e=>e.species==='Basculin').levels,[40,50]);
 for(const p of catalog.wildPools.filter(p=>p.method.includes('fishing')))assert.deepEqual(p.requirements,['original-hall-of-fame','original-super-rod',...(['unova2:seaside-cave','unova2:route-17','unova2:route-18','unova2:p2-laboratory'].includes(p.area)?['surf']:p.area==='unova2:nature-preserve'?['original-permit','original-mistralton-flight']:p.area==='unova2:abundant-shrine'?['surf','waterfall']:p.area==='unova2:relic-passage'?['original-quake-badge']:p.area==='unova2:route-23'?['original-ghetsis-defeated']:[])]);
 const shadow=get('driftveil-drawbridge:pool:shadow');
 assert.equal(shadow.entries[0].rate,100);assert.equal(catalog.bridgeShadowRules.pokemonRate,20);
 assert.equal(catalog.bridgeShadowRules.itemRate,80);assert.equal(catalog.bridgeShadowRules.prettyWingGivenItemRate,10);
 assert.deepEqual(get('marvelous-bridge:pool:shadow').requirements,['original-hall-of-fame']);
 for(const mutate of [c=>delete c.wildPools.find(p=>p.id===sewer.id).availableSeasons,c=>c.wildPools.find(p=>p.id===sewer.id).entries[0].rate.autumn=100,c=>c.wildPools.find(p=>p.method==='fishing').requirements=[],c=>c.wildPools.find(p=>p.id===shadow.id).source='route-19',c=>c.bridgeShadowRules.pokemonRate=100,c=>c.bridgeShadowRules.prettyWingGivenItemRate=8]){
  const x=copy();mutate(x);assert.throws(()=>validate(x));}
 const cresselia=catalog.staticEncounters.find(e=>e.species==='Cresselia');assert.equal(cresselia.returnLevel,68);assert.deepEqual(cresselia.requirements,['original-hall-of-fame','lunar-wing']);
});
test('postgame static encounter identity, transferable keys and original level bands',()=>{
 const get=id=>catalog.wildPools.find(p=>p.id==='unova2:'+id);
 const magikarp=get('nature-preserve:pool:fishing').entries.find(e=>e.species==='Magikarp');
 assert.deepEqual(magikarp.levelBands,[{levels:[40,70],rate:59},{levels:[1,100],rate:1}]);
 const cryogonal=get('twist-mountain:pool:b1f-3f').entries.find(e=>e.species==='Cryogonal');
 assert.equal(cryogonal.levelBands[1].rate.winter,15);assert.equal(cryogonal.levelBands[0].rate.winter,0);
 assert.deepEqual(get('dragonspiral-tower:pool:entrance-dark').availableSeasons,['winter']);
 const exactStatic=n=>catalog.staticEncounters.find(e=>e.species===n&&e.kind==='static');
 assert.equal(exactStatic('Haxorus').shiny,'guaranteed');
 assert.deepEqual(catalog.originalKeyRules.permit.exceptions,['Victini','Keldeo','Meloetta','Genesect']);
 assert.equal(exactStatic('Zekrom').ability,'Teravolt');assert.deepEqual(exactStatic('Zekrom').versions,['B2']);
 assert.deepEqual(exactStatic('Reshiram').versions,['W2']);assert.equal(exactStatic('Reshiram').shiny,'locked');
 assert.deepEqual(exactStatic('Regice').keyUnlock,{earnedIn:'W2',transferTo:'B2',requires:'regirock-caught'});
 assert.deepEqual(exactStatic('Registeel').keyUnlock,{earnedIn:'B2',transferTo:'W2',requires:'regirock-caught'});
 assert(!Object.hasOwn(exactStatic('Regice'),'versions'));
 assert(exactStatic('Regigigas').requirements.includes('registeel-in-party'));
 assert.equal(exactStatic('Kyurem').level,70);assert.equal(exactStatic('Kyurem').catchable,true);
 assert.equal(exactStatic('Heatran').returnLevel,68);
 assert.equal(get('abundant-shrine:pool:rippling-fishing').source,'abundant-shrine-crosscheck');
 for(const mutate of [c=>c.wildPools.find(p=>p.id==='unova2:nature-preserve:pool:fishing').entries[0].levelBands[0].rate=60,c=>c.staticEncounters.find(e=>e.species==='Regice').versions=['W2'],c=>c.staticEncounters.find(e=>e.species==='Registeel').keyUnlock.earnedIn='W2',c=>c.staticEncounters.find(e=>e.species==='Zekrom').ability='Turboblaze',c=>c.staticEncounters.find(e=>e.species==='Haxorus').shiny='locked',c=>c.staticEncounters.find(e=>e.species==='Kyurem'&&e.kind==='static').level=55,c=>c.originalKeyRules.permit.exceptions.pop()]){
  const x=copy();mutate(x);assert.throws(()=>validate(x));}
});
test('grotto rates are unconditional baseline outcomes, not wild pool probabilities or PokeMMO cooldowns',()=>{
 assert.equal(catalog.grottoRules.regenerationChance,5);assert.equal(catalog.grottoRules.ptsConfirmed,'repeatable-grottos-only');
 const route5=catalog.grottos.find(p=>p.area==='unova2:route-5');assert.equal(route5.entries.find(e=>e.species==='Minccino').rate,1);
 assert.equal(route5.guideArea,'unova2:route-5-hidden-grotto');
 const forest=catalog.grottos.find(p=>p.area==='unova2:lostlorn-forest');
 assert.deepEqual(forest.entries.filter(e=>e.species==='Pinsir').map(e=>[e.versions[0],e.rate]),[['B2',.75],['W2',.25]]);
 const r13=catalog.grottos.filter(p=>p.area==='unova2:route-13');assert.equal(r13.length,2);assert.equal(r13[0].entries[0].species,'Tangela');assert.equal(r13[1].stoneGroup,'other');assert(r13.every(p=>p.levelNote));
 for(const mutate of [c=>c.grottoRules.ptsConfirmed='5-percent-confirmed',c=>c.grottos[0].entries[0].rate=3,c=>c.grottoItems.stoneGroups.elemental[0].rate=.5,c=>c.grottos.pop(),c=>c.grottos[0].rateBasis='conditional-on-method']){
  const c=copy();mutate(c);assert.throws(()=>validate(c));
 }
});
test('mandatory Kyurem battle cannot be converted to a catch, special sources preserve version and recurrence',()=>{
 const ky=catalog.staticEncounters.filter(r=>r.species==='Kyurem'&&r.kind==='forced-battle');assert.deepEqual(ky.map(r=>[r.form,r.versions[0],r.catchable]),[['Black','B2',false],['White','W2',false]]);
 const cr=catalog.staticEncounters.find(r=>r.species==='Crustle');assert.equal(cr.catchable,true);assert.deepEqual(cr.requirements,['colress-machine']);
 assert.equal(catalog.staticEncounters.find(r=>r.species==='Cobalion').returnLevel,65);
 assert.deepEqual(catalog.staticEncounters.filter(r=>r.species==='Jellicent').map(r=>[r.versions[0],r.day,r.gender]),[['B2','monday','male'],['W2','thursday','female']]);
 assert.equal(catalog.staticEncounters.filter(r=>r.kind==='fake-item').reduce((s,r)=>s+r.quantity,0),8);
 for(const mutate of [c=>c.staticEncounters.find(r=>r.species==='Kyurem').catchable=true,c=>c.staticEncounters.find(r=>r.species==='Kyurem').versions=['W2'],c=>c.staticEncounters.find(r=>r.kind==='weekly').versions=['MMO'],c=>c.staticEncounters.find(r=>r.kind==='fake-item').quantity=0]){
  const c=copy();mutate(c);assert.throws(()=>validate(c));
 }
});
test('reject unknown data, sources, actual game claims and cross-version or invented positions',()=>{
 for(const mutate of [c=>c.region='unova',c=>c.releaseState='live',c=>c.evidence='production-verified',c=>c.sources.grotto.url='https://example.com',c=>c.grottos[0].x=7,c=>c.staticEncounters[0].area='unova:route-13',c=>c.extraAreas[0].id='unova2:fake']){
  const c=copy();mutate(c);assert.throws(()=>validate(c));
 }
});
test('authenticated HTTP and Docker exclude encounter reference inventory',async t=>{
 const root=path.join(__dirname,'..');
 for(const f of ['Dockerfile','beta-server.cjs'])assert.doesNotMatch(fs.readFileSync(path.join(root,f),'utf8'),/encounter-catalog/);
 const {createServer}=require('../beta-server.cjs'),password='synthetic-test-encounter-catalog',server=createServer({password});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve))});
 const origin='http://127.0.0.1:'+server.address().port,headers={Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')};
 for(const p of ['/prerelease/unova2/encounter-catalog.json','/prerelease/unova2/encounter-catalog.cjs','/api/unova2-map/current/encounters'])assert.equal((await fetch(origin+p,{headers})).status,404,p);
});

test('coastal and southeast pools distinguish originals, access, precise levels and separate fishing tables',()=>{
 const get=id=>catalog.wildPools.find(p=>p.id==='unova2:'+id);
 for(const [area,count] of [['route-1',7],['route-14',7],['route-15',3],['route-17',4],['p2-laboratory',6]])assert.equal(catalog.wildPools.filter(p=>p.area==='unova2:'+area).length,count);
 assert.deepEqual(get('route-1:pool:dark-grass').requirements,['original-hall-of-fame','surf']);
 assert.deepEqual(get('route-1:pool:grass').entries.find(e=>e.species==='Watchog').discreteLevels,[56,58,59]);
 assert.equal(get('route-1:pool:rippling-fishing').entries.find(e=>e.species==='Milotic').rate,5);
 assert.equal(get('route-14:pool:grass').requirements,undefined);
 const golduck=get('route-14:pool:dark-grass').entries.filter(e=>e.species==='Golduck');
 assert.deepEqual(golduck.map(e=>[e.versions,e.levels]),[[['B2'],[37,39]],[['W2'],[38,39]]]);
 assert.deepEqual(golduck[0].discreteLevels,[37,39]);
 assert.deepEqual(get('route-14:pool:surf').entries[0].levels,[16,40]);
 assert.deepEqual(get('route-15:pool:dark-grass').requirements,['original-hall-of-fame','strength']);
 assert.deepEqual(get('route-15:pool:grass').entries.find(e=>e.species==='Sawk').versions,['B2']);
 assert.deepEqual(get('route-15:pool:rustling-grass').entries.find(e=>e.species==='Sawk').versions,['W2']);
 assert.equal(get('route-17:pool:fishing').entries.find(e=>e.species==='Horsea').rate,40);
 assert.equal(get('p2-laboratory:pool:fishing').entries.find(e=>e.species==='Horsea').rate,55);
 assert.deepEqual(get('p2-laboratory:pool:grass').requirements,['original-hall-of-fame','surf']);
 assert(get('p2-laboratory:pool:rippling-fishing').entries.some(e=>e.species==='Qwilfish'));
 assert(!get('route-17:pool:rippling-fishing').entries.some(e=>e.species==='Qwilfish'));
 for(const mutate of [c=>delete c.wildPools.find(p=>p.id==='unova2:route-1:pool:dark-grass').requirements,c=>c.wildPools.find(p=>p.id==='unova2:route-14:pool:grass').requirements=['original-hall-of-fame'],c=>c.wildPools.find(p=>p.id==='unova2:route-15:pool:dark-grass').requirements.pop(),c=>c.wildPools.find(p=>p.id==='unova2:p2-laboratory:pool:fishing').source='route-17',c=>c.wildPools.find(p=>p.id==='unova2:route-14:pool:rippling-surf').entries.find(e=>e.species==='Basculin').form='Red-Striped']){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});

test('original wetland puddles freeze, but their separately sourced ponds retain their own water pools',()=>{
 const get=id=>catalog.wildPools.find(p=>p.id==='unova2:'+id);
 for(const a of ['route-8','moor-of-icirrus','icirrus-city']){
  const p=get(a+':pool:puddle');assert.deepEqual(p.availableSeasons,['spring','summer','autumn']);
  assert(p.entries.every(e=>e.rate.winter===0));assert.deepEqual(p.requirements,['original-hall-of-fame']);
  assert.equal(p.entries.find(e=>e.species==='Karrablast'&&e.versions[0]==='B2').rate.spring,5);
  assert.equal(p.entries.find(e=>e.species==='Shelmet'&&e.versions[0]==='W2').levels[0],57);
  assert.equal(get(a+':pool:surf').availableSeasons,undefined);
  assert.deepEqual(get(a+':pool:rippling-fishing').entries.find(e=>e.species==='Whiscash').levels,[50,60]);
 }
 assert.equal(get('route-8:pool:surf').entries.find(e=>e.species==='Palpitoad').rate,30);
 assert.equal(get('moor-of-icirrus:pool:surf').entries.find(e=>e.species==='Stunfisk').rate,100);
 assert.equal(get('moor-of-icirrus:pool:rippling-surf').entries.find(e=>e.species==='Palpitoad'),undefined);
 assert.equal(get('moor-of-icirrus:pool:rippling-surf').entries.find(e=>e.species==='Stunfisk').rate,95);
 assert.equal(get('icirrus-city:pool:rippling-surf').entries.find(e=>e.species==='Stunfisk').rate,95);
 for(const mutate of [c=>delete c.wildPools.find(p=>p.id==='unova2:route-8:pool:puddle').availableSeasons,c=>c.wildPools.find(p=>p.id==='unova2:route-8:pool:puddle').entries[0].rate.winter=15,c=>c.wildPools.find(p=>p.id==='unova2:icirrus-city:pool:surf').availableSeasons=['spring','summer','autumn'],c=>delete c.wildPools.find(p=>p.id==='unova2:moor-of-icirrus:pool:puddle').requirements]){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});
test('Clay, Wellspring and Striaton preserve separate original method pools and no trade-as-wild records',()=>{
 const get=id=>catalog.wildPools.find(p=>p.id==='unova2:'+id);
 assert.equal(get('clay-tunnel:pool:walking').entries.find(e=>e.species==='Boldore').rate,35);
 assert.equal(get('clay-tunnel:pool:dust-cloud').entries.find(e=>e.species==='Excadrill').rate,75);
 assert.equal(get('wellspring-cave:pool:1f-b1f').entries.find(e=>e.species==='Boldore').rate,50);
 assert.equal(get('wellspring-cave:pool:dust-cloud').entries[0].rate,100);
 assert.equal(get('clay-tunnel:pool:fishing').entries.find(e=>e.species==='Poliwag').rate,60);
 assert.equal(get('wellspring-cave:pool:fishing').entries.find(e=>e.species==='Poliwag').rate,60);
 assert.equal(get('striaton-city:pool:surf').entries.find(e=>e.species==='Corphish').rate,30);
 assert.equal(get('striaton-city:pool:rippling-surf').entries.find(e=>e.species==='Crawdaunt').rate,10);
 assert(!catalog.wildPools.some(p=>p.area==='unova2:accumula-town'));
 for(const mutate of [c=>delete c.wildPools.find(p=>p.id==='unova2:clay-tunnel:pool:walking').requirements,c=>c.wildPools.find(p=>p.id==='unova2:wellspring-cave:pool:fishing').source='clay-tunnel',c=>c.wildPools.find(p=>p.id==='unova2:striaton-city:pool:rippling-surf').entries.find(e=>e.species==='Basculin').form='Red-Striped']){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});

test('original swarm overrides are mutually exclusive by edition and distinct from baseline pools',()=>{
 const sw=catalog.swarmEncounters;
 assert.equal(new Set(sw.map(r=>r.area)).size,19);
 assert.deepEqual(catalog.swarmRules.remainingDistribution,'not-verified');
 const find=(area,species)=>sw.find(r=>r.area==='unova2:'+area&&r.species===species);
 for(const [area,b,w] of [['route-3','Volbeat','Illumise'],['route-6','Plusle','Minun'],['route-20','Sudowoodo','Mr. Mime'],['route-22','Ariados','Ledian']]){
  assert.deepEqual(find(area,b).versions,['B2']);assert.deepEqual(find(area,w).versions,['W2']);
 }
 assert.equal(find('desert-resort','Hippowdon').method,'deep-sand');
 assert.equal(find('reversal-mountain','Cacturne').sectionHint,'Outside');
 assert.deepEqual(find('route-8','Quagsire').availableSeasons,['spring','summer','autumn']);
 assert(sw.every(r=>r.rate===40&&r.rateBasis==='conditional-on-active-original-swarm'));
 assert(!catalog.wildPools.some(p=>p.method==='swarm'));
 for(const mutate of [c=>c.swarmEncounters.pop(),c=>c.swarmEncounters.find(r=>r.species==='Volbeat').versions=['W2'],c=>c.swarmEncounters.find(r=>r.species==='Quagsire').availableSeasons.push('winter'),c=>c.swarmEncounters[0].rate=100,c=>c.swarmRules.remainingDistribution='scale-all-other-species']){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});
test('original Memory Link candidates preserve one-time capture and separate story gift',()=>{
 const nr=catalog.memoryLinkEncounters, rules=catalog.memoryLinkRules;
 assert.equal(rules.ivEach,30);assert.equal(rules.shiny,'locked');assert.equal(rules.friendship,255);assert.equal(rules.repeat,'until-caught');assert.equal(rules.catchLimitEach,1);
 assert.deepEqual(nr.map(r=>r.species).sort(),['Boldore','Darmanitan','Darumaka','Ferroseed','Joltik','Klink','Pidove','Purrloin','Sandile','Scraggy','Sigilyph','Timburr','Tympole','Woobat']);
 assert.equal(nr.find(r=>r.species==='Woobat').level,55);assert.equal(nr.find(r=>r.species==='Darmanitan').level,35);
 assert(nr.filter(r=>r.area==='unova2:pinwheel-forest').every(r=>r.sectionHint==='Outer area'));
 assert.equal(rules.giftException,'unova2:rood-house:interaction:zorua');
 assert(require('../prerelease/unova2/card-catalog.cjs').catalog.interactions.some(r=>r.id===rules.giftException&&r.kind==='gift'));
 for(const mutate of [c=>c.memoryLinkRules.shiny='guaranteed',c=>c.memoryLinkRules.ivEach=31,c=>c.memoryLinkEncounters[0].rate=100,c=>c.memoryLinkEncounters[0].species='Zorua',c=>c.memoryLinkEncounters[0].requirements.pop(),c=>c.memoryLinkEncounters[0].ability='Moxie']){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});
test('original Habitat List area references reconcile without counting methods as complete',()=>{
 const h=catalog.habitatReference;
 assert.equal(h.areas.length,57);assert.equal(h.aliases['unova2:castelia-city'],'unova2:castelia-empty-lot');
 assert.deepEqual(h.nonlistedAreaReferences,['unova2:nature-preserve','unova2:underground-ruins']);
 for(const mutate of [c=>c.habitatReference.areas.pop(),c=>c.habitatReference.areas[0]='unova2:nature-preserve',c=>c.habitatReference.aliases['unova2:castelia-city']='unova2:castelia-sewers']){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});

test('source-specific opening references correct broader walkthrough and area conflation',()=>{
 const get=id=>catalog.wildPools.find(p=>p.id==='unova2:'+id);
 const ranch=get('floccesy-ranch:pool:grass');
 assert.equal(ranch.source,'floccesy-ranch-crosscheck');
 assert.deepEqual(Object.fromEntries(ranch.entries.map(e=>[e.species,e.rate])),{Lillipup:40,Azurill:20,Patrat:10,Mareep:10,Psyduck:10,Pidove:5,Riolu:5});
 assert.deepEqual(ranch.entries.find(e=>e.species==='Riolu').levels,[5,7]);
 for(const a of ['route-5','route-16']){
  const grass=get(a+':pool:grass'),dark=get(a+':pool:dark-grass');
  assert.deepEqual(grass.entries.find(e=>e.species==='Liepard').discreteLevels,[22,24]);
  assert.deepEqual(dark.entries.find(e=>e.species==='Liepard').discreteLevels,[24,26]);
  assert.deepEqual(grass.entries.find(e=>e.species==='Trubbish'&&e.versions[0]==='B2').discreteLevels,[21,23]);
  assert.deepEqual(grass.entries.find(e=>e.species==='Minccino'&&e.versions[0]==='W2').discreteLevels,[21,23]);
  assert.deepEqual(dark.entries.find(e=>e.species==='Minccino'&&e.versions[0]==='W2').discreteLevels,[23,25]);
 }
 const north=get('relic-passage:pool:north-walking'),mid=get('relic-passage:pool:middle-walking');
 assert.equal(north.entries.find(e=>e.species==='Boldore').rate,39);
 assert.equal(north.entries.find(e=>e.species==='Woobat').rate,36);
 assert(!north.entries.some(e=>e.species==='Raticate'));
 assert.equal(mid.entries.find(e=>e.species==='Raticate').rate,10);
});
test('missing dark grass and reconciled original fishing pool are explicit and source-scoped',()=>{
 const get=id=>catalog.wildPools.find(p=>p.id==='unova2:'+id);
 const forest=get('lostlorn-forest:pool:dark-grass');
 assert.equal(forest.entries.find(e=>e.species==='Whirlipede').rate,20);
 assert.deepEqual(forest.entries.find(e=>e.species==='Swadloon').discreteLevels,[23,26]);
 assert.deepEqual(get('lostlorn-forest:pool:grass').entries.find(e=>e.species==='Cottonee').discreteLevels,[21,23,24]);
 const fishing=get('abundant-shrine:pool:rippling-fishing');
 assert.equal(fishing.source,'abundant-shrine-crosscheck');
 assert.deepEqual(fishing.entries.filter(e=>e.species==='Basculin').map(e=>[e.versions[0],e.form,e.rate]),[['B2','Blue-Striped',40],['W2','Red-Striped',40]]);
 assert.equal(fishing.entries.find(e=>e.species==='Seaking').rate,20);
 for(const mutate of [c=>c.wildPools.find(p=>p.id===fishing.id).entries.find(e=>e.species==='Basculin').rate=20,c=>c.wildPools.find(p=>p.id==='unova2:route-5:pool:grass').source='floccesy-ranch-crosscheck',c=>c.wildPools.find(p=>p.id===forest.id).source='abundant-shrine-crosscheck']){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});

test('cave floor encounter scopes and exact level sets agree with original area-specific evidence',()=>{
 const get=(a,p)=>catalog.wildPools.find(r=>r.id==='unova2:'+a+':pool:'+p);
 const c=p=>get('chargestone-cave',p);
 assert.deepEqual(c('dust').entries[0].levels,[25,28]);
 assert.deepEqual(c('basement-dust').entries[0].levels,[28,31]);
 assert.equal(c('dust').sectionHint,'1F');
 assert.equal(c('basement-dust').sectionHint,'B1F and B2F');
 assert.equal(c('basement-dust').entries[0].rate,100);
 for(const floor of ['b1f','b2f']){
  assert.deepEqual(c(floor).entries.find(e=>e.species==='Joltik').levels,[28,31]);
  assert.deepEqual(c(floor).entries.find(e=>e.species==='Klink').discreteLevels,[29,31]);
 }
 const r=p=>get('reversal-mountain',p);
 assert.equal(r('main').sectionHint,'B1F Ranger chamber');
 assert.match(r('entrances').sectionHint,/Heatran chamber/);
 assert.equal(r('main').entries.find(e=>e.species==='Camerupt').rate,20);
 assert.equal(r('entrances').entries.find(e=>e.species==='Camerupt').rate,5);
 assert.deepEqual(r('main').entries.find(e=>e.species==='Boldore').discreteLevels,[32,34,35]);
 assert.deepEqual(r('outside-grass').entries.find(e=>e.species==='Trapinch').discreteLevels,[32,34]);
 assert.deepEqual(r('outside-dark').entries.find(e=>e.species==='Skarmory').discreteLevels,[36,38]);
 assert.equal(get('mistralton-cave','walking').sectionHint,'1F-2F and Guidance Chamber (3F)');
 for(const mutate of [x=>x.wildPools.splice(x.wildPools.findIndex(p=>p.id===c('basement-dust').id),1),x=>x.wildPools.find(p=>p.id===r('main').id).sectionHint='Any cave',x=>x.wildPools[0].sectionHint='Fake floor',x=>x.wildPools[0].source='chargestone-floor-dust']){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});

test('late cave references preserve original floors, discrete levels and repeatable encounter gates',()=>{
 const get=(a,p)=>catalog.wildPools.find(r=>r.id==='unova2:'+a+':pool:'+p);
 const relic=p=>get('relic-castle',p),chasm=p=>get('giant-chasm',p),road=p=>get('victory-road',p);
 assert.deepEqual(relic('b1f').entries.find(e=>e.species==='Sandshrew').levels,[19,20]);
 assert.equal(relic('b1f').sectionHint,'B1F');
 assert.equal(relic('volcarona-room').entries[0].species,'Baltoy');
 assert.equal(relic('volcarona-room').sectionHint,'Volcarona room');
 assert.deepEqual(catalog.staticEncounters.find(r=>r.species==='Volcarona').requirements,['relic-passage-access','original-quake-badge']);
 assert.deepEqual(chasm('route-13-entrance-grass').entries.find(e=>e.species==='Clefairy').discreteLevels,[45,47]);
 assert.deepEqual(chasm('crater-dark').entries.find(e=>e.species==='Ditto').discreteLevels,[50,52]);
 for(const p of ['outer-cave','inner-cave'])assert.deepEqual(chasm(p).entries.find(e=>e.species==='Piloswine').discreteLevels,[44,46]);
 assert.equal(chasm('outer-dust').sectionHint,'Main cave');assert.equal(chasm('inner-dust').sectionHint,'Cave depths');
 assert.equal(road('cave-2f-dust').entries.find(e=>e.species==='Excadrill').levels[0],41);
 assert.equal(road('cave-2f-back-dust').entries.find(e=>e.species==='Excadrill').levels[0],47);
 assert.equal(road('cave-3f-dust').sectionHint,'3F (both rooms)');
 assert.equal(road('cave-4f-dust').sectionHint,'4F');
 assert.equal(road('cave-1f-rippling-surf').entries.find(e=>e.species==='Azumarill').levels[1],50);
 assert.equal(road('cave-2f-back-rippling-surf').entries.find(e=>e.species==='Azumarill').levels[1],70);
 assert.equal(road('river-valley-rippling-fishing').entries.find(e=>e.species==='Politoed').rate,5);
 assert.equal(catalog.wildPools.filter(p=>p.area==='unova2:relic-castle'&&p.method==='dust-cloud').length,0);
 assert.equal(catalog.wildPools.filter(p=>p.area==='unova2:victory-road'&&p.sectionHint==='1F'&&p.method==='dust-cloud').length,0);
 assert.equal(catalog.wildPools.filter(p=>['unova2:giant-chasm','unova2:relic-castle','unova2:victory-road'].includes(p.area)&&p.sectionHint).length,52);
 for(const mutate of [x=>x.wildPools.find(p=>p.id===road('cave-3f-dust').id).sectionHint='1F',x=>x.staticEncounters.find(r=>r.species==='Volcarona').requirements.pop()]){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});

test('postgame cave rooms retain access, original slot bands and independent fishing methods',()=>{
 const get=(a,p)=>catalog.wildPools.find(r=>r.id==='unova2:'+a+':pool:'+p);
 const selected=catalog.wildPools.filter(p=>['unova2:dragonspiral-tower','unova2:clay-tunnel','unova2:underground-ruins'].includes(p.area));
 assert.equal(selected.length,20);
 assert(selected.every(p=>p.sectionHint&&p.requirements.includes('original-hall-of-fame')));
 const tower=p=>get('dragonspiral-tower',p);
 assert.equal(tower('entrance-dark').sectionHint,'Icirrus-side entrance');
 assert.deepEqual(tower('entrance-dark').availableSeasons,['winter']);
 assert.equal(tower('outside-dark').sectionHint,'Tower exterior');
 assert.equal(tower('outside-dark').availableSeasons,undefined);
 assert.equal(tower('1f').sectionHint,'1F');assert.equal(tower('2f').sectionHint,'2F');
 assert.deepEqual(tower('2f').entries[0].levelBands.map(b=>b.rate),[40,20,20,20]);
 const clay=p=>get('clay-tunnel',p),ruins=p=>get('underground-ruins',p);
 assert.equal(clay('walking').sectionHint,'Entrance and rooms 2-3');
 assert.equal(clay('surf').sectionHint,'Rooms 2-3 (water)');
 assert.equal(ruins('walking').sectionHint,'Entrance, ruins and all three Regi chambers');
 for(const pool of [clay('walking'),ruins('walking')]){
  const boldore=pool.entries.find(e=>e.species==='Boldore');assert.deepEqual(boldore.levels,[54,56]);assert.deepEqual(boldore.levelBands.map(b=>b.rate),[20,10,5]);
  for(const species of ['Nosepass','Lairon'])assert.deepEqual(pool.entries.find(e=>e.species===species).levelBands.map(b=>b.levels[0]),[55,57]);
 }
 for(const pool of [clay('dust-cloud'),ruins('dust')])assert.deepEqual(pool.entries.find(e=>e.species==='Excadrill').levelBands.map(b=>b.rate),[20,20,20,15]);
 assert.deepEqual(clay('fishing').entries.map(e=>e.rate),[60,40,40]);
 assert.deepEqual(clay('rippling-fishing').entries.map(e=>e.rate),[55,5,40,40]);
 assert.deepEqual(clay('fishing').entries[0].levelBands,[{levels:[50,60],rate:40},{levels:[60,70],rate:20}]);
 for(const mutate of [x=>delete x.wildPools.find(p=>p.id===tower('1f').id).requirements,x=>x.wildPools.find(p=>p.id===clay('fishing').id).source='clay-tunnel',x=>x.wildPools.find(p=>p.id===ruins('walking').id).sectionHint='Entrance only',x=>x.wildPools.find(p=>p.id===ruins('walking').id).entries.find(e=>e.species==='Boldore').levelBands[0].rate=30]){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});

test('tower and coastal cave candidates retain floor-specific methods, access and guardian retry rules',()=>{
 const get=(a,p)=>catalog.wildPools.find(r=>r.id==='unova2:'+a+':pool:'+p);
 const selected=catalog.wildPools.filter(p=>['unova2:celestial-tower','unova2:seaside-cave','unova2:wellspring-cave','unova2:twist-mountain'].includes(p.area));
 assert.equal(selected.length,20);assert(selected.every(p=>p.sectionHint));
 const tower=p=>get('celestial-tower',p),sea=p=>get('seaside-cave',p);
 assert.equal(tower('2f').entries[0].rate,100);assert.equal(tower('roof').sectionHint,'5F (rooftop)');
 assert(!selected.some(p=>p.area==='unova2:celestial-tower'&&p.sectionHint==='1F'));
 assert.deepEqual(sea('1f').entries.find(e=>e.species==='Boldore').discreteLevels,[35,37]);
 assert.equal(sea('b1f').sectionHint,'B1F');assert.deepEqual(sea('1f-dust').entries[0].levels,[34,37]);
 assert.deepEqual(sea('b1f-dust').entries[0].levels,[39,42]);
 for(const key of ['surf','rippling-surf','fishing','rippling-fishing']){assert.equal(sea(key).sectionHint,'1F (water)');assert(sea(key).requirements.includes('surf'));}
 for(const p of selected.filter(x=>x.area==='unova2:wellspring-cave'))assert.equal(p.sectionHint,'1F and B1F');
 for(const p of selected.filter(x=>x.area==='unova2:twist-mountain'))assert.deepEqual(p.requirements,['original-hall-of-fame']);
 for(const [species,area] of [['Mesprit','celestial-tower'],['Azelf','route-23'],['Uxie','nacrene-city']]){
  const r=catalog.staticEncounters.find(x=>x.species===species);assert.equal(r.area,'unova2:'+area);assert.equal(r.repeat,'after-flee-or-defeat-and-champion');assert.equal(r.returnLevel,65);
 }
 for(const mutate of [x=>x.wildPools.find(p=>p.id===sea('fishing').id).requirements.pop(),x=>x.wildPools.find(p=>p.id===sea('b1f').id).sectionHint='1F',x=>delete x.wildPools.find(p=>p.id==='unova2:twist-mountain:pool:dust').requirements,x=>delete x.staticEncounters.find(r=>r.species==='Azelf').repeat]){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});


test('forest, desert, preserve and bridge candidates keep separate scopes and original access requirements',()=>{
 const areas=['desert-resort','pinwheel-forest','nature-preserve','village-bridge'].map(a=>'unova2:'+a);
 const selected=catalog.wildPools.filter(p=>areas.includes(p.area)),get=(a,p)=>selected.find(r=>r.id==='unova2:'+a+':pool:'+p);
 assert.equal(selected.length,26);
 assert(selected.every(p=>p.sectionHint&&p.source===p.area.slice(7)));
 assert.equal(get('desert-resort','entrance').sectionHint,'Entrance');
 assert.equal(get('desert-resort','desert').sectionHint,'Inner desert');
 assert(!get('desert-resort','entrance').entries.some(r=>r.species==='Trapinch'));
 assert.equal(get('desert-resort','desert').entries.find(r=>r.species==='Trapinch').rate,5);
 const forest=selected.filter(p=>p.area==='unova2:pinwheel-forest');
 assert.equal(forest.length,10);assert(forest.every(p=>p.requirements.includes('original-hall-of-fame')));
 assert(forest.filter(p=>p.id.includes(':outer-')).every(p=>p.sectionHint==='Outer area'&&!p.method.includes('surf')&&!p.method.includes('fishing')));
 assert.equal(get('pinwheel-forest','inner-fishing').sectionHint,'Inner area (water)');
 const audino=get('pinwheel-forest','inner-rustling').entries.filter(r=>r.species==='Audino');
 assert.deepEqual(audino.map(r=>[r.versions[0],r.discreteLevels]),[['B2',[54,56,57,64]],['W2',[54,56,57]]]);
 const preserve=selected.filter(p=>p.area==='unova2:nature-preserve');
 assert(preserve.every(p=>p.requirements.includes('original-permit')&&p.requirements.includes('original-mistralton-flight')));
 assert(!get('nature-preserve','grass').requirements.includes('surf'));
 assert(get('nature-preserve','dark-grass').requirements.includes('surf'));
 assert.equal(get('nature-preserve','rippling-fishing').entries.find(r=>r.species==='Gyarados').levelBands[1].rate,1);
 assert.equal(get('village-bridge','rippling-surf').entries.find(r=>r.species==='Lapras').rate,5);
 assert(catalog.memoryLinkEncounters.filter(r=>r.area==='unova2:pinwheel-forest').every(r=>r.sectionHint==='Outer area'&&r.requirements.includes('original-hall-of-fame')));
 assert(catalog.grottos.filter(r=>r.area==='unova2:pinwheel-forest').every(r=>r.levelNote&&r.requirements.includes('original-hall-of-fame')));
 for(const mutate of [c=>c.wildPools.find(p=>p.id===get('desert-resort','entrance').id).sectionHint='Inner desert',c=>delete c.wildPools.find(p=>p.id===get('pinwheel-forest','outer-grass').id).requirements,c=>c.wildPools.find(p=>p.id===get('nature-preserve','dark-grass').id).requirements.pop(),c=>c.wildPools.find(p=>p.id===get('nature-preserve','fishing').id).requirements.pop(),c=>c.memoryLinkEncounters.find(r=>r.area==='unova2:pinwheel-forest').requirements.pop(),c=>delete c.grottos.find(r=>r.area==='unova2:pinwheel-forest').levelNote]){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});


test('southeastern postgame grass, river and island access gates remain original candidates only',()=>{
 const get=(a,p)=>catalog.wildPools.find(r=>r.id==='unova2:'+a+':pool:'+p);
 const areas=['route-2','route-3','route-18','dreamyard'].map(a=>'unova2:'+a);
 const selected=catalog.wildPools.filter(p=>areas.includes(p.area));
 assert.equal(selected.length,20);
 assert(selected.every(p=>p.sectionHint&&p.requirements.includes('original-hall-of-fame')));
 assert.equal(get('route-3','dark-grass').sectionHint,'Route grass');
 assert.equal(get('route-3','rippling-surf').sectionHint,'Pond');
 assert(!get('route-3','dark-grass').requirements.includes('surf'));
 assert.equal(get('route-18','dark-grass').sectionHint,'Northeastern beach dark grass');
 assert(selected.filter(p=>p.area==='unova2:route-18').every(p=>p.requirements.includes('surf')));
 for(const area of ['route-17','route-18','p2-laboratory'])for(const method of ['fishing','rippling-fishing'])assert.deepEqual(get(area,method).requirements,['original-hall-of-fame','original-super-rod','surf']);
 assert.equal(get('dreamyard','ruins-dark').sectionHint,'Ruins');
 assert.equal(get('dreamyard','basement-dark').sectionHint,'Basement');
 assert.deepEqual(get('dreamyard','basement-dark').entries.find(e=>e.species==='Golbat').discreteLevels,[64,67]);
 const chase=catalog.staticEncounters.filter(r=>['Latios','Latias'].includes(r.species));
 assert(chase.every(r=>r.requirements.includes('cut')&&r.returnLevel===68));
 assert(catalog.memoryLinkEncounters.filter(r=>['unova2:route-2','unova2:wellspring-cave'].includes(r.area)).every(r=>r.requirements.includes('original-hall-of-fame')));
 assert(catalog.grottos.filter(r=>['unova2:route-2','unova2:route-3','unova2:route-18'].includes(r.area)).every(r=>r.levelNote&&r.requirements.includes('original-hall-of-fame')));
 assert(catalog.grottos.find(r=>r.area==='unova2:route-18').requirements.includes('surf'));
 assert(catalog.swarmEncounters.find(r=>r.area==='unova2:route-18').requirements.includes('surf'));
 for(const mutate of [c=>delete c.wildPools.find(p=>p.id===get('route-2','grass').id).requirements,c=>c.wildPools.find(p=>p.id===get('route-18','fishing').id).requirements.pop(),c=>c.wildPools.find(p=>p.id===get('p2-laboratory','rippling-fishing').id).requirements.pop(),c=>c.wildPools.find(p=>p.id===get('dreamyard','basement-dark').id).sectionHint='Ruins',c=>c.staticEncounters.find(r=>r.species==='Latias').requirements.pop(),c=>delete c.grottos.find(r=>r.area==='unova2:route-18').levelNote,c=>c.swarmEncounters.find(r=>r.area==='unova2:route-18').requirements.pop()]){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});

test('eastern routes and shrine retain exact original access scopes without inventing a universal postgame gate',()=>{
 const get=(a,m)=>catalog.wildPools.find(p=>p.area==='unova2:'+a&&p.method===m);
 const areas=['abundant-shrine','route-11','route-13','route-14','route-15','route-16'];
 const selected=catalog.wildPools.filter(p=>areas.includes(p.area.slice(7)));
 assert.equal(selected.length,34);assert(selected.every(p=>p.sectionHint&&(p.source===p.area.slice(7)||p.source==='abundant-shrine-crosscheck')));
 for(const p of selected.filter(p=>p.area==='unova2:abundant-shrine'))assert.deepEqual(p.requirements,[...(p.method.includes('fishing')?['original-hall-of-fame','original-super-rod']:[]),'surf','waterfall']);
 for(const [a,requirements] of [['route-11',['surf','waterfall']],['route-13',['surf']],['route-15',['original-hall-of-fame','strength']],['route-16',['strength']]])assert.deepEqual(get(a,'dark-grass').requirements,requirements);
 for(const a of ['route-11','route-13','route-14','route-16'])assert.equal(get(a,'grass').requirements,undefined);
 assert.equal(get('route-14','dark-grass').requirements,undefined);
 for(const [method,levels] of [['grass',[[34,36,37],[34,36,37],[35,37]]],['dark-grass',[[38,40,41],[38,40,41],[39,41]]]])assert.deepEqual(['Tangela','Pelipper','Absol'].map(s=>get('route-13',method).entries.find(e=>e.species===s).discreteLevels),levels);
 assert(catalog.grottos.filter(p=>p.area==='unova2:abundant-shrine').every(p=>JSON.stringify(p.requirements)==='["surf","waterfall"]'));
 assert.deepEqual(catalog.swarmEncounters.find(p=>p.area==='unova2:abundant-shrine').requirements,['original-national-dex','original-hall-of-fame','active-swarm','surf','waterfall']);
 for(const mutate of [c=>delete c.wildPools.find(p=>p.id==='unova2:abundant-shrine:pool:grass').requirements,c=>c.wildPools.find(p=>p.id==='unova2:route-13:pool:dark-grass').sectionHint='Main route',c=>delete c.wildPools.find(p=>p.id==='unova2:route-16:pool:dark-grass').requirements,c=>c.wildPools.find(p=>p.id==='unova2:route-11:pool:grass').requirements=['original-hall-of-fame'],c=>c.grottos.find(p=>p.area==='unova2:abundant-shrine').requirements=['surf'],c=>c.swarmEncounters.find(p=>p.area==='unova2:abundant-shrine').requirements.pop()]){const x=copy();mutate(x);assert.throws(()=>validate(x));}
});

test('all three original Swords of Justice retry after fleeing or defeat at a higher level',()=>{
 for(const [species,area] of [['Cobalion','route-13'],['Virizion','route-11'],['Terrakion','route-22']]){
  const r=catalog.staticEncounters.find(r=>r.species===species);assert.equal(r.source,area);assert.equal(r.level,45);assert.equal(r.returnLevel,65);assert.equal(r.repeat,'after-flee-or-defeat-and-champion-higher-level');
  const x=copy();x.staticEncounters.find(r=>r.species===species).repeat='after-defeat-and-champion';assert.throws(()=>validate(x));
 }
});

test('opening-region pools distinguish early access, seasons and the later Relic Passage chambers',()=>{
 const get=(a,k)=>catalog.wildPools.find(p=>p.id==='unova2:'+a+':pool:'+k);
 const areas=['route-19','route-20','floccesy-ranch','virbank-complex','castelia-sewers','castelia-empty-lot','route-4','route-5','lostlorn-forest','relic-passage'];
 const selected=catalog.wildPools.filter(p=>areas.includes(p.area.slice(7)));
 assert.equal(selected.length,61);assert(selected.every(p=>p.sectionHint&&catalog.sources[p.source].kind==='mainline'));
 assert.deepEqual(get('route-20','dark-grass').requirements,['original-basic-badge']);
 assert.equal(get('route-20','grass').requirements,undefined);
 assert.deepEqual(get('lostlorn-forest','dark-grass').requirements,['surf','waterfall']);
 assert.equal(get('lostlorn-forest','grass').requirements,undefined);
 assert.equal(get('virbank-complex','outer-grass').sectionHint,'Entrance grass');
 assert.equal(get('virbank-complex','inner-dark').sectionHint,'Interior grass');
 assert.equal(get('virbank-complex','surf').sectionHint,'Entrance waterway');
 assert.deepEqual(get('castelia-sewers','surf').availableSeasons,['spring','summer']);
 assert.equal(get('castelia-sewers','walking').availableSeasons,undefined);
 assert.equal(get('castelia-empty-lot','grass').requirements,undefined);
 assert.deepEqual(get('relic-passage','north-walking').requirements,['original-quake-badge']);
 assert.deepEqual(get('relic-passage','middle-dust').requirements,['original-quake-badge']);
 assert.deepEqual(get('relic-passage','middle-fishing').requirements,['original-hall-of-fame','original-super-rod','original-quake-badge']);
 assert.equal(get('relic-passage','south-walking').requirements,undefined);
 assert.equal(get('relic-passage','middle-rippling-surf').sectionHint,'Middle chamber lake');
 assert.equal(get('floccesy-ranch','grass').source,'floccesy-ranch-crosscheck');
 assert.deepEqual(catalog.grottos.find(p=>p.area==='unova2:floccesy-ranch').requirements,['surf']);
 for(const mutate of [
 c=>delete c.wildPools.find(p=>p.id==='unova2:route-20:pool:dark-grass').requirements,
 c=>c.wildPools.find(p=>p.id==='unova2:route-20:pool:grass').requirements=['original-basic-badge'],
 c=>delete c.wildPools.find(p=>p.id==='unova2:lostlorn-forest:pool:dark-grass').requirements,
 c=>delete c.wildPools.find(p=>p.id==='unova2:relic-passage:pool:north-walking').requirements,
 c=>c.wildPools.find(p=>p.id==='unova2:relic-passage:pool:south-walking').requirements=['original-quake-badge'],
 c=>c.wildPools.find(p=>p.id==='unova2:castelia-sewers:pool:surf').availableSeasons.push('winter'),
 c=>c.wildPools.find(p=>p.id==='unova2:virbank-complex:pool:outer-grass').sectionHint='Interior grass',
 c=>c.wildPools.find(p=>p.id==='unova2:relic-passage:pool:middle-walking').source='bw2-8',
 c=>delete c.grottos.find(p=>p.area==='unova2:floccesy-ranch').requirements
 ]){const x=copy();mutate(x);assert.throws(()=>validate(x));}
});

test('late-route candidates preserve exact seasonal levels, discrete levels and Route 23 access',()=>{
 const get=(a,m)=>catalog.wildPools.find(p=>p.area==='unova2:'+a&&p.method===m);
 const areas=['route-6','route-7','route-9','route-12','route-21','route-22','route-23','undella-town','undella-bay','humilau-city'];
 const selected=catalog.wildPools.filter(p=>areas.includes(p.area.slice(7)));
 assert.equal(selected.length,46);assert(selected.every(p=>p.sectionHint&&p.source===p.area.slice(7)));
 for(const [method,base] of [['grass',30],['dark-grass',33]]){
  const entries=get('route-7',method).entries,find=s=>entries.find(e=>e.species===s);
  for(const [name,offset] of [['Tranquill',0],['Watchog',1]]) {
   const levels=[base+offset,base+offset+2];assert.deepEqual(find(name).discreteLevels,levels);
   assert.deepEqual(find(name).seasonLevels,{spring:levels,summer:levels,autumn:levels,winter:[levels[0]]});
  }
  assert.deepEqual(find('Cubchoo').discreteLevels,[base,base+3]);
  assert.deepEqual(find('Zebstrika').discreteLevels,[base+1,base+3]);
 }
 for(const [area,species,grass,dark] of [['route-12','Roselia',[35,37],[39,41]],['route-22','Mienfoo',[39,42],[44,47]],['route-22','Marill',[40,42],[45,47]],['route-23','Bouffalant',[49,51],[54,56]]]){
  assert.deepEqual(get(area,'grass').entries.find(e=>e.species===species).discreteLevels,grass);
  assert.deepEqual(get(area,'dark-grass').entries.find(e=>e.species===species).discreteLevels,dark);
 }
 for(const p of selected.filter(p=>p.area==='unova2:route-23'))assert.deepEqual(p.requirements,[...(p.method.includes('fishing')?['original-hall-of-fame','original-super-rod']:[]),'original-ghetsis-defeated']);
 assert.deepEqual(catalog.grottos.find(r=>r.area==='unova2:route-23').requirements,['original-ghetsis-defeated']);
 assert.deepEqual(catalog.staticEncounters.find(r=>r.species==='Terrakion').requirements,['original-wave-badge']);
 assert.deepEqual(catalog.staticEncounters.find(r=>r.area==='unova2:route-23'&&r.kind==='fake-item').requirements,['original-ghetsis-defeated']);
 assert.deepEqual(get('undella-bay','surf').entries.find(e=>e.species==='Spheal').rate,{spring:0,summer:0,autumn:0,winter:30});
 for(const mutate of [
 c=>c.wildPools.find(p=>p.id==='unova2:route-7:pool:grass').entries[0].seasonLevels.winter=[31],
 c=>delete c.wildPools.find(p=>p.id==='unova2:route-7:pool:grass').entries[0].seasonLevels.autumn,
 c=>c.wildPools.find(p=>p.id==='unova2:route-7:pool:grass').entries[0].seasonLevels.spring=[],
 c=>delete c.wildPools.find(p=>p.id==='unova2:route-23:pool:grass').requirements,
 c=>delete c.grottos.find(p=>p.area==='unova2:route-23').requirements,
 c=>delete c.staticEncounters.find(r=>r.species==='Terrakion').requirements,
 c=>delete c.staticEncounters.find(r=>r.area==='unova2:route-23'&&r.kind==='fake-item').requirements
 ]){const x=copy();mutate(x);assert.throws(()=>validate(x));}
});

test('every original candidate pool has reviewed locality; wetland slots distinguish method and seasonal levels',()=>{
 const get=(a,m)=>catalog.wildPools.find(p=>p.area==='unova2:'+a&&p.method===m);
 const remaining=['aspertia-city','virbank-city','strange-house','driftveil-drawbridge','marvelous-bridge','route-1','route-17','p2-laboratory','route-8','moor-of-icirrus','icirrus-city','striaton-city'];
 const p=catalog.wildPools;assert.equal(p.length,339);assert(p.every(r=>r.sectionHint));assert.equal(p.filter(r=>remaining.includes(r.area.slice(7))).length,47); // includes the four previously scoped Route 17/P2 fishing pools
 assert.equal(get('strange-house','walking').sectionHint,'House interior (shared table)');
 assert.equal(get('route-1','dark-grass').sectionHint,'Western dark grass beyond Surf');
 assert.deepEqual(get('route-1','dark-grass').requirements,['original-hall-of-fame','surf']);
 assert.equal(get('route-1','grass').sectionHint,'Eastern grass');
 assert.equal(get('p2-laboratory','grass').sectionHint,'Island grass outside laboratory');
 assert.equal(get('striaton-city','surf').sectionHint,'Western garden water');
 const seasons=['spring','summer','autumn','winter'];
 for(const a of ['route-8','moor-of-icirrus','icirrus-city']){
  for(const [method,species,rate] of [['rippling-surf','Seismitoad',5],['rippling-fishing','Whiscash',20]]){
   const r=get(a,method).entries.find(e=>e.species===species);
   const fixed=a==='route-8'?['spring']:['spring','summer','autumn'];
   assert.deepEqual(r.levels,[50,60]);assert.equal(r.rate,rate);
   assert.deepEqual(r.levelBands,[{levels:[60,60],rate:Object.fromEntries(seasons.map(s=>[s,fixed.includes(s)?rate:0]))},{levels:[50,60],rate:Object.fromEntries(seasons.map(s=>[s,fixed.includes(s)?0:rate]))}]);
  }
 }
 assert.deepEqual(get('moor-of-icirrus','rippling-surf').entries.map(e=>[e.species,e.rate]),[['Seismitoad',5],['Stunfisk',95]]);
 for(const [method,species,base,part] of [['surf','Stunfisk',60,10],['rippling-surf','Stunfisk',60,5],['fishing','Barboach',40,20]]){
  const r=get('route-8',method).entries.find(e=>e.species===species);assert.deepEqual(r.levelBands,[{levels:[45,60],rate:base},{levels:[60,60],rate:{spring:part,summer:0,autumn:0,winter:0}},{levels:[50,60],rate:{spring:0,summer:part,autumn:part,winter:part}}]);
 }
 for(const mutate of [c=>delete c.wildPools.find(r=>r.area==='unova2:strange-house').sectionHint,c=>c.wildPools.find(r=>r.area==='unova2:moor-of-icirrus'&&r.method==='rippling-surf').source='moor-of-icirrus',c=>c.wildPools.find(r=>r.area==='unova2:route-8'&&r.method==='rippling-fishing').entries.find(e=>e.species==='Whiscash').levelBands[0].rate.spring=19]){
  const x=copy();mutate(x);assert.throws(()=>validate(x));
 }
});
