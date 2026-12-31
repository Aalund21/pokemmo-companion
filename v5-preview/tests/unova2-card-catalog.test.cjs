'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {catalog,counts,validate}=require('../prerelease/unova2/card-catalog.cjs');
const copy=()=>structuredClone(catalog);
test('all eight normal gym teams and all five first League teams are distinct references',()=>{
 assert.equal(counts.gymLeaders,8);assert.equal(counts.leagueMembers,5);
 assert.equal(counts.battles,476);assert.equal(counts.partyVariants,498);assert.equal(counts.interactions,787);assert.equal(counts.productionVerified,0);
 assert.deepEqual(catalog.battles.filter(b=>b.role==='gym-leader').map(b=>b.name),['Cheren','Roxie','Burgh','Elesa','Clay','Skyla','Drayden','Marlon']);
 assert.equal(catalog.battles.find(b=>b.name==='Iris').teams.any.length,6);
 assert(Object.isFrozen(catalog.battles[0].teams.any[0]));
});
test('both Hugh encounters have distinct locations and complete starter-dependent team variants',()=>{
 const h=catalog.battles.filter(b=>b.name==='Hugh'&&b.role==='rival'&&['unova2:aspertia-outlook','unova2:floccesy-ranch'].includes(b.area));
 assert.equal(h.length,2);assert.notEqual(h[0].id,h[1].id);
 assert.deepEqual(h.map(b=>b.teams.Snivy),[[{species:'Tepig',level:5}],[{species:'Tepig',level:8}]]);
 assert.deepEqual(h.map(b=>b.teams.Oshawott[0].species),['Snivy','Snivy']);
});
test('every badge TM links to its own trainer and achievement',()=>{assert.equal(catalog.interactions.filter(r=>r.battle).length,8);const c=copy();c.interactions.find(r=>r.battle).battle=c.battles[1].id;assert.throws(()=>validate(c));});
test('reject cross-region, fabricated location and unsupported route coordinates',()=>{for(const changes of [{area:'unova:aspertia-gym'},{area:'unova2:unknown'},{x:7},{live:true}]){const c=copy();Object.assign(c.battles[0],changes);assert.throws(()=>validate(c));}});
test('reject production/PTS relabeling and source substitutions',()=>{for(const changes of [{releaseState:'live'},{evidence:'pts-feature-only'}])assert.throws(()=>validate({...copy(),...changes}));const c=copy();c.sources['gym-teams'].url='https://example.com';assert.throws(()=>validate(c));});
test('reject duplication, incomplete roster and missing starter variant',()=>{let c=copy();c.battles.push(c.battles[0]);assert.throws(()=>validate(c));c=copy();c.battles.shift();assert.throws(()=>validate(c));c=copy();delete c.battles.find(b=>b.name==='Hugh').teams.Snivy;assert.throws(()=>validate(c));});
test('reject a League step outside its consecutive attempt',()=>{const c=copy();c.battles.find(b=>b.name==='Iris').attemptGroup='unova:league';assert.throws(()=>validate(c));});
test('hidden and visible items with same name stay separate; seasonal return preserved',()=>{const balls=catalog.interactions.filter(r=>r.area==='unova2:route-20'&&r.name==='Poké Ball');assert.equal(balls.length,2);assert.deepEqual(balls.map(b=>b.kind),['hidden','pickup']);assert.deepEqual(balls[1].requirements,['autumn']);});
test('trade costs and starter choice cannot be mistaken for free repeatable pickups',()=>{const trade=catalog.interactions.find(r=>r.kind==='trade');assert.deepEqual(trade.cost,{name:'Poké Ball',quantity:1});assert.equal(trade.repeat,'daily');let c=copy();delete c.interactions.find(r=>r.kind==='trade').cost;assert.throws(()=>validate(c));c=copy();c.interactions.find(r=>r.kind==='choice').quantity=3;assert.throws(()=>validate(c));});
test('invalid levels and item quantities rejected',()=>{let c=copy();c.battles[0].teams.any[0].level=101;assert.throws(()=>validate(c));c=copy();c.interactions[0].quantity=0;assert.throws(()=>validate(c));});

test('original version-specific Route 4 opponents and pickups do not leak across editions',()=>{
 const t=catalog.battles.filter(b=>b.area==='unova2:route-4'&&b.name==='Policeman Braven');
 assert.deepEqual(t[0].versions,['B2']);
 assert.deepEqual(catalog.battles.find(b=>b.name==='Backpacker Clifford').versions,['W2']);
 const digs=catalog.interactions.filter(r=>r.area==='unova2:route-4'&&r.name==='TM28 Dig');assert.equal(digs.length,2);assert.notEqual(digs[0].landmark,digs[1].landmark);
 const c=copy();c.battles.find(b=>b.versions).versions=['MMO'];assert.throws(()=>validate(c));
});
test('PWT first three rounds form one ordered attempt; allies are not enemies',()=>{
 const tournament=catalog.battles.filter(b=>b.role==='tournament-opponent');
 assert.deepEqual(tournament.map(b=>[b.round,b.name]),[[1,'Hugh'],[2,'Cheren'],[3,'Colress']]);
 assert.equal(new Set(tournament.map(b=>b.attemptGroup)).size,1);
 assert.equal(catalog.battles.find(b=>b.role==='ally').mode,'story-ally');
 let c=copy();c.battles.find(b=>b.role==='tournament-opponent').round=2;assert.throws(()=>validate(c));
 c=copy();c.battles.find(b=>b.role==='ally').mode='normal-first-battle';assert.throws(()=>validate(c));
});
test('Charles battle mode is partitioned by original game version',()=>{
 const charles=catalog.battles.filter(b=>b.name==='Motorcyclist Charles');
 assert.deepEqual(charles.map(b=>[b.versions[0],b.battleType]),[['B2','rotation'],['W2','triple']]);
 const c=copy();c.battles.find(b=>b.battleType==='rotation').versions=['W2'];assert.throws(()=>validate(c));
});
test('starter dependent item selection excludes repeatable free gifts',()=>{
 const g=catalog.interactions.filter(r=>r.exclusiveGroup==='unova2:castelia-city:starter-item');
 assert.equal(g.length,3);assert.equal(new Set(g.map(r=>r.exclusiveGroup)).size,1);
 assert.deepEqual(g.map(r=>r.name),['Miracle Seed','Charcoal','Mystic Water']);
 const c=copy();c.interactions.find(r=>r.exclusiveGroup==='unova2:castelia-city:starter-item').name='Charcoal';assert.throws(()=>validate(c));
});
test('services and trades retain original terms without becoming pickups or verified MMO mechanics',()=>{
 assert.equal(counts.services,28);const reminder=catalog.services.find(r=>r.action==='relearn-move');assert.deepEqual(reminder.cost,{name:'Heart Scale',quantity:1});
 const trades=catalog.interactions.filter(r=>r.kind==='trade'&&r.subject==='pokemon'&&r.area==='unova2:route-4');assert.equal(trades.length,2);assert.deepEqual(trades.map(x=>[x.versions[0],x.name,x.cost.name,x.repeat]),[['B2','Petilil','Cottonee','once'],['W2','Cottonee','Petilil','once']]);
 const c=copy();c.services.find(r=>r.action==='relearn-move').cost.quantity=0;assert.throws(()=>validate(c));
});

test('Reversal Mountain keeps original version-dependent trainers and pickups apart',()=>{
 const r=catalog.battles.filter(b=>b.area==='unova2:reversal-mountain'&&b.name==='Pokémon Ranger Eliza');
 assert.deepEqual(r.map(b=>[b.versions[0],b.landmark,b.teams.any[0].species]),[['B2','Main chamber','Banette'],['W2','B1F','Krokorok']]);
 assert.deepEqual(catalog.interactions.filter(r=>r.name==='Toxic Orb'&&r.area==='unova2:reversal-mountain').map(r=>r.versions),[['B2']]);
 assert.deepEqual(catalog.interactions.filter(r=>r.name==='Flame Orb'&&r.area==='unova2:reversal-mountain').map(r=>r.versions),[['W2']]);
 const ally=catalog.battles.find(b=>b.name==='Bianca'&&b.area==='unova2:reversal-mountain');assert.equal(ally.role,'ally');assert.deepEqual(ally.teams.any.map(p=>p.species),['Musharna','Mienfoo','Stoutland']);
});
test('rotation/triple trainer formats in both games are not incorrectly constrained by Charles',()=>{
 for(const name of ['Youngster Cody','Lass Flo','Ace Trainer Corky','Ace Trainer Vicki','Black Belt Corey','Battle Girl Chan']){
  const b=catalog.battles.find(b=>b.name===name);assert.ok(['rotation','triple'].includes(b.battleType));assert.equal(b.versions,undefined);assert.equal(b.teams.any.length,3);
 }
 const c=copy();c.battles.find(b=>b.name==='Youngster Cody').teams.any.pop();assert.throws(()=>validate(c));
});
test('original Blue Shard tutor terms, TM milestone rewards and seasonal return conditions are distinct',()=>{
 const tutor=catalog.services.find(r=>r.action==='teach-shard-move');assert.equal(tutor.offers.length,17);assert.deepEqual(tutor.offers.find(o=>o.move==='Dragon Pulse').cost,{name:'Blue Shard',quantity:10});
 const rewards=catalog.interactions.filter(r=>r.area==='unova2:mistralton-city'&&r.name==='HP Up');assert.deepEqual(rewards.map(r=>r.requirements[0]),[10,20,35,50,70,95].map(n=>'collect-'+n+'-tms'));
 const discounts=catalog.interactions.filter(r=>r.area==='unova2:mistralton-cargo-service'&&r.kind==='trade');assert.deepEqual(discounts.map(r=>r.cost.quantity),[10,5]);assert.notDeepEqual(discounts[0].requirements,discounts[1].requirements);
 const c=copy();c.services.find(r=>r.action==='teach-shard-move').offers[0].cost.quantity=0;assert.throws(()=>validate(c));
});
test('Undella rival starter variants and gift Pokémon references are not inferred completion',()=>{
 const h=catalog.battles.find(b=>b.area==='unova2:undella-town'&&b.name==='Hugh');assert.deepEqual(Object.values(h.teams).map(t=>t.at(-1).species),['Emboar','Samurott','Serperior']);
 const deerling=catalog.interactions.find(r=>r.name==='Deerling');assert.equal(deerling.pokemonLevel,30);assert.equal(deerling.pokemonAbility,'Serene Grace');assert.equal(deerling.subject,'pokemon');
 const c=copy();c.interactions.find(r=>r.name==='Deerling').pokemonLevel=101;assert.throws(()=>validate(c));
});

test('late story opponents remain separate from allies and versioned ship layouts',()=>{
 const lacunosa=catalog.battles.filter(b=>b.objective==='unova2:lacunosa-town:objective:zinzolin-hugh');
 assert.equal(lacunosa.length,2);assert.equal(lacunosa[0].teams.any.length,4);assert.equal(lacunosa[1].role,'ally');assert.equal(lacunosa[1].teams.Tepig[0].species,'Samurott');
 const ship=catalog.battles.filter(b=>b.area==='unova2:plasma-frigate-route-21'&&b.versions);
 assert.equal(ship.length,17);assert.equal(ship.filter(b=>b.versions[0]==='B2').length,9);
 assert.equal(ship.filter(b=>b.versions[0]==='W2').length,8);
 const triad=catalog.battles.filter(b=>b.objective==='unova2:plasma-frigate-giant-chasm:objective:shadow-triad-reunion');
 assert.deepEqual(triad.map(b=>b.teams.any[2].species),['Absol','Banette','Accelgor']);
 const g=catalog.battles.find(b=>b.name==='Ghetsis');assert.equal(g.teams.any.length,6);assert.equal(g.teams.any.at(-1).species,'Hydreigon');
 assert.equal(catalog.battles.some(b=>/Kyurem/.test(b.name)),false);
});
test('original finale rival and floor-specific acquisitions are independently scoped',()=>{
 const h=catalog.battles.find(b=>b.objective==='unova2:victory-road:objective:hugh-final');
 assert.equal(h.teams.Oshawott.at(-1).level,57);assert.equal(h.teams.Oshawott[1].species,'Simisear');
 const rewards=catalog.interactions.filter(r=>r.area==='unova2:plasma-frigate-giant-chasm'&&r.name==='Max Revive');
 assert.deepEqual(rewards.map(r=>r.versions),[['B2'],['W2']]);assert.notEqual(rewards[0].landmark,rewards[1].landmark);
 const water=catalog.interactions.find(r=>r.area==='unova2:victory-road'&&r.name==='HM05 Waterfall');assert.equal(water.actor,'N');
 const restores=catalog.interactions.filter(r=>r.area==='unova2:victory-road'&&r.name==='Full Restore');assert.equal(restores.length,3);assert.equal(restores.filter(r=>r.kind==='hidden').length,1);assert(restores.every(r=>!r.versions));
});

test('original facility bosses and shiny gifts remain edition-exclusive and separate from mandatory story',()=>{
 const bosses=catalog.battles.filter(r=>r.role==='facility-boss');
 assert.deepEqual(bosses.map(r=>[r.versions[0],r.teams.any.map(p=>p.species)]),[['B2',['Latios','Garchomp','Volcarona']],['W2',['Latias','Dragonite','Volcarona']]]);
 assert(bosses.every(r=>!r.objective&&r.mode==='original-facility-boss'));
 const gifts=catalog.interactions.filter(r=>r.source==='benga');
 assert.deepEqual(gifts.map(r=>[r.versions[0],r.name,r.pokemonLevel,r.shiny,r.receivedHeldItem]),[['B2','Gible',1,'guaranteed','Exp. Share'],['W2','Dratini',1,'guaranteed','Exp. Share']]);
 for(const change of [{versions:['W2']},{shiny:'random'},{receivedHeldItem:'Lucky Egg'},{kind:'trade'},{requirements:['original-hall-of-fame']}]){const c=copy();Object.assign(c.interactions.find(r=>r.name==='Gible'&&r.source==='benga'),change);assert.throws(()=>validate(c));}
});
test('secondary references cannot become story objectives, wrong-source records or free purchases',()=>{
 const p=catalog.interactions.find(r=>r.kind==='purchase');assert.deepEqual([p.name,p.price,p.pokemonLevel,p.guaranteedIV.speed],['Magikarp',500,5,31]);
 for(const change of [{kind:'gift'},{price:0},{source:'bw2-1'},{requirements:['surf']},{area:'unova:marvelous-bridge'}]){const c=copy();Object.assign(c.interactions.find(r=>r.kind==='purchase'),change);assert.throws(()=>validate(c));}
 const egg=catalog.interactions.find(r=>r.egg);assert.equal(egg.name,'Happiny');assert.equal(egg.pokemonLevel,undefined);
 const c=copy();c.interactions.find(r=>r.egg).pokemonLevel=1;assert.throws(()=>validate(c));
});
test('all four original shard tutors retain exact currency and original price brackets',()=>{
 const t=catalog.services.filter(r=>r.action==='teach-shard-move');
 assert.deepEqual(t.map(r=>[r.offers[0].cost.name,r.offers.length]),[['Blue Shard',17],['Red Shard',15],['Yellow Shard',13],['Green Shard',15]]);
 assert.equal(t.find(r=>r.area==='unova2:nacrene-city').offers.find(o=>o.move==='Sleep Talk').cost.quantity,12);
 const c=copy();c.services.find(r=>r.area==='unova2:nacrene-city').offers[0].cost.name='Red Shard';assert.throws(()=>validate(c));
});
test('postgame collectible rewards and hidden items stay scoped and mutually exclusive',()=>{
 const d=catalog.interactions.filter(r=>r.area==='unova2:dragonspiral-tower'&&r.name==='Comet Shard');assert.deepEqual(d.map(r=>r.kind),['pickup','hidden']);
 const rare=catalog.interactions.find(r=>r.area==='unova2:nature-preserve'&&r.name==='Rare Candy');assert(rare.requirements.includes('waterfall')&&rare.requirements.includes('surf')&&rare.requirements.includes('original-permit'));
 const f=catalog.interactions.filter(r=>r.exclusiveGroup==='unova2:nacrene-city:fossil-choice');assert.equal(f.length,2);
 const c=copy();c.interactions=c.interactions.filter(r=>r.id!==f[0].id);assert.throws(()=>validate(c));
 const rod=catalog.interactions.find(r=>r.name==='Super Rod');assert.equal(rod.actor,'Cedric Juniper');
 const guard=catalog.services.find(r=>r.action==='trigger-guardian-dispersal');assert.equal(guard.area,'unova2:cave-of-being');
});

test('Virbank dock Patrat and Route 20 pursuit Purrloin are separate mandatory encounters',()=>{
 const docks=catalog.battles.find(r=>r.objective==='unova2:virbank-pier:objective:plasma-docks');
 const pursuit=catalog.battles.find(r=>r.objective==='unova2:route-20:objective:plasma-pursuit');
 assert.deepEqual(docks.teams.any,[{species:'Patrat',level:14}]);assert.deepEqual(pursuit.teams.any,[{species:'Purrloin',level:14}]);
 assert.equal(docks.source,'bw2-3');assert.equal(pursuit.source,'bw2-3');assert.notEqual(docks.area,pursuit.area);
});

test('late town gifts retain frozen-city, show-item and distinct floor conditions',()=>{
 const at=id=>catalog.interactions.find(r=>r.id===id);
 const smoke=at('unova2:opelucid-city:interaction:smoke-ball'),stone=at('unova2:drayden-house:interaction:float-stone'),ring=at('unova2:drayden-house:interaction:ring-target');
 assert([smoke,stone,ring].every(x=>x.requirements.includes('original-opelucid-unfrozen')));
 assert.equal(stone.landmark,'2F');assert.equal(ring.landmark,'2F');
 assert.deepEqual(at('unova2:marine-tube:interaction:black-sludge').requirements,['show-pokemon-holding-poison-barb']);
 assert.equal(at('unova2:marine-tube:interaction:facade').actor,'Parasol Lady');
 const gift=at('unova2:humilau-city:interaction:heart-scale-luvdisc');
 assert.equal(gift.quantity,5);assert.equal(gift.kind,'gift');assert(gift.requirements.includes('show-luvdisc'));
 const c=copy();delete c.interactions.find(r=>r.id===stone.id).requirements;assert.throws(()=>validate(c));
});
test('Humilau trade, daily Pearl and optional Celestial Tower wedding subquest stay distinct',()=>{
 const trade=catalog.interactions.find(r=>r.id==='unova2:humilau-city:interaction:tangrowth-trade');
 assert.deepEqual([trade.name,trade.pokemonLevel,trade.pokemonAbility,trade.receivedHeldItem,trade.cost,trade.repeat],['Tangrowth',45,'Chlorophyll','Sitrus Berry',{name:'Mantine',quantity:1},'once']);
 assert(!catalog.interactions.some(r=>r.area===trade.area&&r.name==='Sitrus Berry'));
 assert.equal(catalog.interactions.find(r=>r.id==='unova2:humilau-city:interaction:pearl-mienfoo').repeat,'daily');
 const wedding=catalog.battles.filter(r=>r.source==='celestial-tower');
 assert.deepEqual(wedding.map(r=>[r.landmark,r.teams.any[0].level,r.teams.any.length]),[['1F',60,3],['2F',62,4],['3F',64,5],['4F',66,6]]);
 assert(wedding.every(r=>!r.objective&&r.requirements.includes('start-wedding-bell-quest')&&r.requirements.includes('original-hall-of-fame')));
 for(const change of [{kind:'gift'},{receivedHeldItem:'Leftovers'},{cost:{name:'Staryu',quantity:1}}]){const c=copy();Object.assign(c.interactions.find(r=>r.id===trade.id),change);assert.throws(()=>validate(c));}
 const c=copy();c.battles.find(r=>r.source==='celestial-tower').requirements=['original-hall-of-fame'];assert.throws(()=>validate(c));
});
test('three postgame routes preserve all reviewed trainers and distinguish access, hidden and returned items',()=>{
 const ids=['route-2','route-3','route-18'];
 const inArea=(k,id)=>catalog[k].filter(r=>r.area==='unova2:'+id);
 assert.deepEqual(ids.map(id=>inArea('battles',id).length),[6,10,7]);
 assert.deepEqual(ids.map(id=>inArea('interactions',id).length),[9,11,12]);
 for(const id of ids)assert([...inArea('battles',id),...inArea('interactions',id),...inArea('services',id)].every(r=>r.requirements.includes('original-hall-of-fame')&&r.evidence==='mainline-candidate'&&!r.objective));
 assert.equal(inArea('battles','route-3').find(r=>r.name==='Fisherman Mack').teams.any.length,6);
 assert.equal(inArea('battles','route-2').find(r=>r.name==='Lass Henrietta').teams.any[3].species,'Wormadam (Plant Cloak)');
 const revives=inArea('interactions','route-2').filter(r=>r.name==='Max Revive');assert.deepEqual(revives.map(r=>r.kind),['pickup','hidden']);
 const pp=inArea('interactions','route-18').filter(r=>r.name==='PP Max');assert.deepEqual(pp.map(r=>r.kind),['pickup','hidden']);
 assert(inArea('interactions','route-18').find(r=>r.name==='Prism Scale').requirements.includes('original-route-17-north'));
 const old=copy();old.interactions.find(r=>r.id==='unova2:route-18:interaction:magma-stone').requirements=['original-hall-of-fame','surf'];assert.throws(()=>validate(old));
 const other=copy();other.battles.find(r=>r.area==='unova2:route-2').source='bw2-1';assert.throws(()=>validate(other));
});

test('Pinwheel original partner and paired actors are separate cards without fictional mandatory fights',()=>{
 const entries=catalog.battles.filter(r=>r.area==='unova2:pinwheel-forest');
 assert.equal(entries.length,24);
 const ally=entries.find(r=>r.role==='ally');assert.deepEqual(ally.teams.any,[{species:'Stoutland',level:67},{species:'Watchog',level:65},{species:'Cinccino',level:65}]);
 const pair=entries.filter(r=>r.pairedWith);assert.equal(pair.length,6);
 for(const b of pair){const other=entries.find(r=>r.id===b.pairedWith);assert.equal(other.pairedWith,b.id);assert.equal(other.pairMode,b.pairMode);assert.equal(other.battleType,b.battleType);}
 assert.equal(pair.filter(r=>r.pairMode==='required').length,2);
 const c=copy();c.battles.find(r=>r.pairedWith).pairedWith='unova2:pinwheel-forest:battle:youngster-keita';assert.throws(()=>validate(c));
 const items=catalog.interactions.filter(r=>r.area==='unova2:pinwheel-forest');
 assert.equal(items.length,29);assert.deepEqual(items.filter(r=>['Iron','Protein'].includes(r.name)).map(r=>r.versions),[['B2'],['W2']]);assert.equal(items.find(r=>r.name==='Stardust').repeat,'daily');
 assert.equal(items.filter(r=>r.name==='Ultra Ball').length,3);
});
test('Wellspring postgame basement access does not imply all original cave items are available without Surf',()=>{
 const a='unova2:wellspring-cave';
 const fights=catalog.battles.filter(r=>r.area===a),items=catalog.interactions.filter(r=>r.area===a);
 assert.equal(fights.length,6);assert.equal(items.length,9);
 assert([...fights,...items].filter(r=>r.landmark.startsWith('B1F')).every(r=>r.requirements.includes('surf')));
 assert.equal(fights.find(r=>r.name==='Veteran Shaun').teams.any.length,6);
 assert.deepEqual(items.filter(r=>r.name==='Max Revive').map(r=>r.kind),['pickup','hidden']);
 const c=copy();c.battles.find(r=>r.name==='Veteran Shaun').requirements=['original-hall-of-fame'];assert.throws(()=>validate(c));
});
test('Striaton retired trainers are three selectable roles in a single daily activity, not Gym Leaders',()=>{
 const p=catalog.battles.filter(r=>r.mode==='original-daily-multi-participant');
 assert.deepEqual(p.map(r=>r.name),['Cilan','Chili','Cress']);
 assert(p.every(r=>r.participantRole==='selectable-ally-or-opponent'&&r.battleType==='multi'&&!r.objective));
 assert.deepEqual(p.map(r=>r.teams.any.at(-1).level),[67,67,67]);
 const service=catalog.services.find(r=>r.action==='select-restaurant-ally');assert.equal(service.repeat,'daily');
 const c=copy();c.battles.find(r=>r.participantRole).participantRole='always-opponent';assert.throws(()=>validate(c));
});
test('Accumula starter alternatives and received trade Pokémon remain separate from dynamic opponents',()=>{
 const trades=catalog.interactions.filter(r=>r.source==='accumula-trades'&&r.area==='unova2:accumula-town');
 assert.deepEqual(trades.map(r=>[r.name,r.cost.name,r.pokemonLevel,r.receivedHeldItem]),[['Ambipom','Excadrill',40,'Sitrus Berry'],['Alakazam','Hippowdon',40,'Lum Berry']]);
 assert(trades[1].requirements.includes('defeat-diana-excadrill'));
 const battles=catalog.battles.filter(r=>r.mode==='original-trade-dependent-battle');
 assert.deepEqual(battles.map(r=>r.teams.any[0].species),['Excadrill','Hippowdon']);
 assert(battles.every(r=>!Object.hasOwn(r.teams.any[0],'level')&&r.teams.any[0].levelRule==='original-traded-level-below-65-then-65-else-plus-5-cap-100'));
 const c=copy();const m=c.battles.find(r=>r.mode==='original-trade-dependent-battle').teams.any[0];delete m.levelRule;m.level=65;assert.throws(()=>validate(c));
 const gems=catalog.interactions.filter(r=>r.exclusiveGroup==='unova2:accumula-town:starter-quiz');
 assert.deepEqual(gems.map(r=>r.name),['Grass Gem','Fire Gem','Water Gem']);
 const wrong=copy();wrong.interactions.find(r=>r.id===gems[0].id).name='Fire Gem';assert.throws(()=>validate(wrong));
});

test('coastal original routes and P2 Laboratory preserve Surf and event-specific versioned rewards',()=>{
 const area=id=>catalog.interactions.filter(r=>r.area==='unova2:'+id);
 assert.equal(catalog.battles.filter(r=>r.area==='unova2:route-1').length,6);
 assert.equal(catalog.battles.filter(r=>r.area==='unova2:route-17').length,6);
 assert.equal(area('route-1').length,7);assert.equal(area('route-17').length,6);
 assert(area('route-17').every(r=>r.requirements.includes('surf')));
 assert.deepEqual(area('route-17').filter(r=>r.name==='Blue Shard').map(r=>r.kind),['pickup','hidden']);
 const drives=area('p2-laboratory').filter(r=>r.name.endsWith(' Drive'));
 assert.deepEqual(drives.map(r=>[r.name,r.versions[0]]),[['Shock Drive','B2'],['Burn Drive','B2'],['Douse Drive','W2'],['Chill Drive','W2']]);
 assert(drives.every(r=>r.requirements.includes('show-fateful-encounter-genesect')&&r.requirements.includes('defeat-p2-dudley')));
 const c=copy();c.interactions.find(r=>r.id===drives[0].id).versions=['W2'];assert.throws(()=>validate(c));
});
test('anchored Colress rematch and first-win Master Ball are separate from the three story ship contexts',()=>{
 const col=catalog.battles.find(b=>b.id==='unova2:plasma-frigate-p2:battle:colress-rematch');
 assert.equal(col.rematch,'daily-after-first');assert(!col.objective);
 assert.deepEqual(col.teams.any.map(p=>p.species),['Magneton','Rotom (Wash)','Metagross','Beheeyem','Magnezone','Klinklang']);
 assert.deepEqual(col.teams.any.map(p=>p.level),[72,72,72,72,72,74]);
 const reward=catalog.interactions.find(r=>r.area===col.area);assert.equal(reward.name,'Master Ball');assert.equal(reward.repeat,'once');
 const c=copy();c.interactions.find(r=>r.id===reward.id).repeat='daily';assert.throws(()=>validate(c));
});
test('N first dragon battles, handed-over stones and four seasonal rematches are optional distinct identities',()=>{
 const n=catalog.battles.filter(r=>r.area==='unova2:n-castle');
 assert.equal(n.length,6);assert(n.every(r=>!r.objective));
 assert.deepEqual(n.slice(0,2).map(r=>[r.versions[0],r.teams.any[0].species,r.teams.any[0].level]),[['B2','Zekrom',70],['W2','Reshiram',70]]);
 const stones=catalog.interactions.filter(r=>r.area==='unova2:n-castle'&&r.kind==='gift');
 assert.deepEqual(stones.map(r=>[r.versions[0],r.name]),[['B2','Dark Stone'],['W2','Light Stone']]);
 const rem=n.filter(r=>r.rematch==='seasonal');assert.deepEqual(rem.map(r=>r.teams.any[0].species),['Politoed','Ninetales','Hippowdon','Abomasnow']);
 assert(rem.every(r=>r.teams.any.length===6&&r.teams.any[0].level===77&&r.teams.any.slice(1).every(p=>p.level===75)));
 assert.equal(catalog.services.find(r=>r.action==='n-ferris-wheel-ride').area,'unova2:nimbasa-city');
 const c=copy();c.battles.find(r=>r.id===n[0].id).versions=['W2'];assert.throws(()=>validate(c));
 const c2=copy();c2.battles.find(r=>r.id===rem[0].id).rematch='on-reentry';assert.throws(()=>validate(c2));
});
test('Icirrus regional gifts have shared daily alternatives; original Triad is an ordered seasonal optional activity',()=>{
 const rocks=catalog.interactions.filter(r=>r.dailyGroup==='unova2:route-8:weather-rock');
 assert.deepEqual(rocks.map(r=>[r.name,r.requirements.at(-1)]),[['Damp Rock','morning'],['Heat Rock','daytime'],['Smooth Rock','evening'],['Icy Rock','night']]);
 assert.equal(catalog.interactions.filter(r=>r.dailyGroup==='unova2:icirrus-city:aha-quiz').length,2);
 const triad=catalog.battles.filter(r=>r.sequenceGroup==='unova2:icirrus-triad-season');
 assert.deepEqual(triad.map(r=>[r.sequenceIndex,r.battleType,r.teams.any.find(p=>p.level===67).species]),[[1,'single','Absol'],[2,'triple','Accelgor'],[3,'rotation','Banette']]);
 assert(triad.every(r=>!r.objective&&r.rematch==='seasonal'));
 assert(triad.slice(1).every(r=>r.requirements.includes('at-least-three-usable-pokemon')));
 const moor=catalog.interactions.filter(r=>r.area==='unova2:moor-of-icirrus');assert.equal(moor.length,10);assert(moor.find(r=>r.name==='Green Shard').requirements.includes('surf-if-winter'));
 const c=copy();c.battles.find(r=>r.sequenceIndex===2).sequenceIndex=1;assert.throws(()=>validate(c));
 const c2=copy();delete c2.interactions.find(r=>r.id===rocks[0].id).dailyGroup;assert.throws(()=>validate(c2));
});

test('southeastern optional cards distinguish the Route 14 gate from pre-League shrine access',()=>{
 const r=catalog.battles.filter(b=>b.area==='unova2:route-14');
 assert.equal(r.length,8);
 for(const b of r)assert(!b.requirements.includes('original-hall-of-fame'));
 assert.equal(r.find(b=>b.name==='Ace Trainer Junko').battleType,'triple');
 assert.equal(r.find(b=>b.name==='Ace Trainer Kipp').battleType,'rotation');
 const jay=r.find(b=>b.name==='Black Belt Jay');assert(jay.requirements.includes('waterfall'));
 const shrine=[...catalog.battles,...catalog.interactions].filter(r=>r.area==='unova2:abundant-shrine');
 assert.equal(shrine.length,14);
 assert(shrine.every(r=>['surf','waterfall','defeat-black-belt-jay'].every(x=>r.requirements.includes(x))));
 const glass=shrine.find(r=>r.name==='Reveal Glass');assert(glass.requirements.includes('show-therian-landorus'));
 for(const [id,req] of [[jay.id,'waterfall'],[glass.id,'show-therian-landorus'],[shrine[0].id,'defeat-black-belt-jay']]){
  const c=copy(),r=[...c.battles,...c.interactions].find(r=>r.id===id);r.requirements=r.requirements.filter(x=>x!==req);assert.throws(()=>validate(c));
 }
 const c=copy();c.battles.find(r=>r.id===jay.id).requirements.push('original-hall-of-fame');assert.throws(()=>validate(c));
});
test('Route 15 Rotom trade and Clay Tunnel rewards are source-bound independent references',()=>{
 const t=catalog.interactions.find(r=>r.id==='unova2:route-15:interaction:rotom-trade');
 assert.equal(t.pokemonLevel,60);assert.equal(t.receivedHeldItem,'Max Elixir');assert.deepEqual(t.cost,{name:'Ditto',quantity:1});
 assert.equal(t.pokemonAbility,'Levitate');
 assert(!catalog.interactions.some(r=>r.area===t.area&&r.name==='Max Elixir'));
 const c=copy();c.interactions.find(r=>r.id===t.id).cost.name='Rotom';assert.throws(()=>validate(c));
 const clay=catalog.battles.filter(r=>r.area==='unova2:clay-tunnel');
 assert.equal(clay.length,9);assert.equal(new Set(clay.map(r=>r.landmark)).size,3);
 const gifts=catalog.interactions.filter(r=>r.area==='unova2:clay-tunnel'&&r.kind==='gift');assert.equal(gifts.length,2);
 assert(gifts.every(r=>r.requirements.some(x=>x.startsWith('defeat-ranger-'))));
 const gem=catalog.interactions.find(r=>r.id==='unova2:clay-tunnel:interaction:steel-gem');assert(gem.requirements.includes('surf'));
 const d=copy();d.interactions.find(r=>r.id===gem.id).requirements=['original-hall-of-fame'];assert.throws(()=>validate(d));
});

test('Twist Mountain preserves seasonal access and one random fossil daily',()=>{
 const area='unova2:twist-mountain',b=catalog.battles.filter(r=>r.area===area),items=catalog.interactions.filter(r=>r.area===area);
 assert.equal(b.length,13);assert.equal(items.length,23);
 assert.deepEqual(b.filter(r=>r.requirements.includes('winter')).map(r=>r.name),['Worker Ryan','Veteran Zach']);
 assert.deepEqual(b.filter(r=>r.requirements.includes('non-winter')).map(r=>r.name),['Hiker Hunter','Worker Victor']);
 const fossils=items.filter(r=>r.dailyGroup==='unova2:twist-mountain:daily-fossil');
 assert.equal(fossils.length,7);assert(fossils.every(r=>r.repeat==='daily'&&r.requirements.includes('original-national-dex')&&r.requirements.includes('random-fossil-award')));
 const bad=copy();delete bad.interactions.find(r=>r.id===fossils[0].id).dailyGroup;assert.throws(()=>validate(bad));
 const winter=copy();winter.battles.find(r=>r.name==='Worker Ryan').requirements=['original-hall-of-fame'];assert.throws(()=>validate(winter));
 const nurse=catalog.services.find(r=>r.id===area+':service:nurse-heal');assert(nurse.requirements.includes('defeat-nurse-carol'));
});
test('Abyssal Ruins has 46 distinct fixed items, increasing floor gates and no certified path',()=>{
 const r=catalog.interactions.filter(r=>r.area==='unova2:abyssal-ruins');
 assert.deepEqual([1,2,3,4].map(f=>r.filter(x=>x.landmark.startsWith(f+'F')).length),[26,11,8,1]);
 assert(r.every(x=>x.requirements.includes('original-ruins-before-500-step-ejection')&&x.requirements.includes('dive')&&x.kind==='pickup'));
 const crown=r.find(x=>x.name==='Relic Crown');assert(crown.landmark.startsWith('4F'));
 assert(['reach-first-pillar-in-fewer-than-190-steps','flash-at-second-floor-pillar','strength-at-third-floor-pillar'].every(x=>crown.requirements.includes(x)));
 for(const gate of ['reach-first-pillar-in-fewer-than-190-steps','flash-at-second-floor-pillar','strength-at-third-floor-pillar']){
  const bad=copy(),item=bad.interactions.find(r=>r.id===crown.id);item.requirements=item.requirements.filter(x=>x!==gate);assert.throws(()=>validate(bad));
 }
 assert(!catalog.interactions.some(r=>r.area==='unova2:underground-ruins'));
});
test('Undella postgame gift, Hugh battle, daily rematch and Cynthia first encounter are separate',()=>{
 const h=catalog.battles.find(r=>r.id==='unova2:undella-town:battle:hugh-postgame'),d=catalog.battles.find(r=>r.id==='unova2:driftveil-city:battle:hugh-daily');
 assert.equal(h.teams.Snivy.at(-1).level,64);assert.equal(d.teams.Snivy.at(-1).level,67);
 assert(d.requirements.includes('defeat-undella-postgame-hugh'));assert.equal(d.rematch,'daily-after-first');
 const gift=catalog.interactions.find(r=>r.id==='unova2:undella-town:interaction:dive');assert.deepEqual(gift.requirements,['original-hall-of-fame']);assert.equal(gift.repeat,'once');
 const cyn=catalog.battles.find(r=>r.name==='Cynthia');assert.equal(cyn.rematch,'spring-daily-after-first');assert(!cyn.requirements.includes('spring'));
 const bad=copy();bad.battles.find(r=>r.id===d.id).rematch='on-reentry';assert.throws(()=>validate(bad));
 const bad2=copy();bad2.battles.find(r=>r.id===cyn.id).requirements.push('spring');assert.throws(()=>validate(bad2));
});
