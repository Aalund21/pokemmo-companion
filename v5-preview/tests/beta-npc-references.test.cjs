'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createReferenceIndex}=require('../beta-npc-references.cjs'),links=require('../beta-npc-native-links.cjs');
test('native trainer link registry uses exact area and existing unique named reference IDs',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 let count=0;for(const [name,entry] of Object.entries(links)){const ref=read(name);assert.equal(ref.routeId,entry.routeId);for(const [script,id] of Object.entries(entry.trainers)){assert.match(script,/^3[0-6][0-9]{2}$/);assert.equal(ref.scriptLinks[script],id);assert.equal(ref.trainers.filter(t=>t.id===id).length,1);count++}}
 assert.equal(count,233);assert.equal(Object.keys(links).length,41);
 assert.deepEqual(links['Castelia Gate'],{routeId:'unova:castelia-city',trainers:{}});
 const gate=read('Castelia Gate','Unova');assert.equal(gate.routeId,'unova:castelia-city');assert.equal(gate.requestedArea,'Castelia Gate');assert.deepEqual(gate.scriptLinks,{});
 assert.deepEqual(links['Musical Theater'],{routeId:'unova:nimbasa-city',trainers:{}});
 const theater=read('Musical Theater','Unova');assert.equal(theater.routeId,'unova:nimbasa-city');assert.equal(theater.requestedArea,'Musical Theater');assert.deepEqual(theater.scriptLinks,{});
 assert.deepEqual(links["Guidance Chamber"],{routeId:"unova:mistralton-cave",trainers:{}});
 const mall=read('Shopping Mall');assert.deepEqual(Object.entries(mall.scriptLinks).map(([script,id])=>[script,mall.trainers.find(t=>t.id===id).name]),[['3097','Waiter Bert'],['3098','Waitress Flo'],['3107','Lady Isabel'],['3108','Rich Boy Manuel']]);
 assert.equal(mall.shops.length,5);assert.ok(mall.gifts.some(g=>g.name==='Thunderstone'));
 assert.equal(Object.keys(mall.roleLinks).length,6);assert.deepEqual([mall.roleLinks['350:actor:7'].script,mall.roleLinks['350:actor:7'].id],[9,'thunderstone']);
 assert.equal(mall.roleLinks['350:actor:13'].shopName,'TM Corner');assert.equal(mall.roleLinks['350:actor:14'].floor,'2F');
 assert.equal(mall.roleLinks['350:actor:15'].shopName,undefined);assert.equal(mall.roleLinks['350:actor:16'].shopName,undefined);
 const anville=read('Anville Town');assert.equal(anville.trades.length,3);assert.ok(anville.gifts.some(g=>g.name==='Rare Candy'));assert.deepEqual(anville.scriptLinks,{});
 assert.equal(Object.keys(anville.roleLinks).length,4);
 assert.deepEqual(Object.entries(anville.roleLinks).map(([key,r])=>[key,r.script,r.id]),[['418:actor:12',18,'revive'],['418:actor:14',19,'pp-up'],['418:actor:13',20,'full-restore'],['421:actor:0',1,'rare-candy']]);
 assert.equal(read('__proto__'),null);assert.equal(read('../beta-server.cjs'),null);
});
test('stale trainer link IDs are excluded and unknown region never falls back to a namesake',()=>{
 const raw='const V5Routes='+JSON.stringify([{region:'Kanto',name:'Route 1',id:'kanto:route-1',trainers:[]},{region:'Unova',name:'Route 1',id:'unova:route-1',trainers:[]}])+ ';';
 const read=createReferenceIndex(raw);assert.deepEqual(read('Route 1').scriptLinks,{});assert.equal(read('Anville Town'),null);
});

test('regional lookups are scoped, use current bundled references, and do not borrow Unova links',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 for(const [region,area,name] of [['Kanto','Route 3','Lass Janice'],['Hoenn','Route 102','Youngster Calvin'],['Johto','Route 30','Youngster Joey'],['Sinnoh','Route 202','Youngster Tristan']]){
  const ref=read(area,region);assert.equal(ref.region,region);assert.equal(ref.area,area);assert.equal(ref.trainers.filter(t=>t.name===name).length,1);assert.deepEqual(ref.scriptLinks,{});assert.deepEqual(ref.roleLinks,{});
 }
 for(const [region,area,id,detail,source] of [["Hoenn","Slateport City","interaction:hoenn:slateport-city:region-ferry","four badges in your starting region","https://support.pokemmo.com/knowledgebase/article/traveling-system"],["Sinnoh","Canalave City","interaction:sinnoh:canalave-city:fullmoon-island-boat","permanent Cresselia raid","https://forums.pokemmo.com/index.php?/topic/192933-changelog-halloween-2025/"]]){
  const ref=read(area,region),found=ref.npcs.filter(n=>n.id===id);
  assert.equal(found.length,1);assert.ok(found[0].role.includes(detail));assert.equal(found[0].source,source);assert.deepEqual(found[0].itemIds,[]);
  assert.deepEqual(ref.roleLinks,{});assert.deepEqual(ref.scriptLinks,{});assert.equal(read(area,'Unova'),null);
 }
 assert.equal(read('Canalave City','Sinnoh').npcs.filter(n=>n.id==='interaction:sinnoh:canalave-city:eldritch').length,1);
 for(const [region,area,id] of [["Kanto","Vermilion City","interaction:kanto:vermilion-city:region-ferry"],["Johto","Olivine City","interaction:johto:olivine-city:region-ferry"],["Sinnoh","Pastoria City","interaction:sinnoh:pastoria-city:region-ferry"],["Hoenn","Slateport City","interaction:hoenn:slateport-city:region-ferry"],["Unova","Castelia City","interaction:unova:castelia-city:port-captain"]]){
  const ref=read(area,region),cards=ref.npcs.filter(n=>n.id===id);
  assert.equal(cards.length,1);assert.match(cards[0].role,/four badges in your starting region/);assert.match(cards[0].role,/retrieve your starter and speak to Mom/);assert.deepEqual(cards[0].itemIds,[]);
  assert.equal(cards[0].source,'https://support.pokemmo.com/knowledgebase/article/traveling-system');
  if(region!=='Unova')assert.deepEqual(ref.roleLinks,{});
 }
 const pastoria=read('Pastoria City','Sinnoh');const reminder=pastoria.npcs.filter(n=>n.id==='interaction:sinnoh:pastoria-city:center-move-relearner');
 assert.equal(reminder.length,1);assert.equal(reminder[0].source,'https://forums.pokemmo.com/index.php?/topic/123296-changelog-29072020/');assert.match(reminder[0].role,/relearn eligible moves/);assert.deepEqual(reminder[0].itemIds,[]);assert.deepEqual(pastoria.roleLinks,{});
 const iron=read('Iron Island','Sinnoh'),riley=iron.npcs.find(n=>n.id==='interaction:sinnoh:iron-island:riley');
 assert.match(riley.role,/escort partner joins that battle/);assert.deepEqual(riley.itemIds,['riley-riolu-egg']);
 assert.deepEqual(iron.npcs.find(n=>n.id==='interaction:sinnoh:iron-island:riley-strength').itemIds,['riley-hm-strength']);assert.deepEqual(iron.roleLinks,{});
 for(const [area,id,keyText] of [['Wayward Cave','interaction:sinnoh:wayward-cave:mira-escort','hidden entrance to the Gible section'],['Stark Mountain','interaction:sinnoh:stark-mountain:buck-escort','does not award Heatran']]){
  const ref=read(area,'Sinnoh'),cards=ref.npcs.filter(n=>n.id===id);assert.equal(cards.length,1);assert.ok(cards[0].role.includes(keyText));assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
 }
 for(const [area,id,keyText] of [['Route 104','interaction:hoenn:route-104:briney-dewford-boat','boat to Dewford Town'],['Dewford Town','interaction:hoenn:dewford-town:briney-slateport-boat','local boat to Slateport City']]){
  const ref=read(area,'Hoenn'),cards=ref.npcs.filter(n=>n.id===id);assert.equal(cards.length,1);assert.ok(cards[0].role.includes(keyText));assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
 }
 const returnBoat=read('Route 109','Hoenn').npcs.filter(n=>n.id==='interaction:hoenn:route-109:briney-return-boat');
 assert.equal(returnBoat.length,1);assert.match(returnBoat[0].role,/local return boat to Dewford Town/);assert.deepEqual(returnBoat[0].itemIds,[]);
 assert.match(read('Dewford Town','Hoenn').npcs.find(n=>n.id.endsWith(':briney-slateport-boat')).role,/from Dewford to Route 104/);
 assert.ok(!read('Slateport City','Hoenn').npcs.some(n=>n.id==='interaction:hoenn:route-109:briney-return-boat'));
 const slateport=read('Slateport City','Hoenn');
 for(const [id,detail] of [['interaction:hoenn:slateport-city:shipyard-story-assistant','talk to the assistant by the plans'],['interaction:hoenn:slateport-city:stern-museum-devon-goods','separate from the later Scanner exchange']]){
  const cards=slateport.npcs.filter(n=>n.id===id);assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,[]);
 }
 assert.deepEqual(slateport.roleLinks,{});assert.equal(slateport.npcs.filter(n=>n.id.endsWith(':region-ferry')).length,1);
 const mauville=read('Mauville City','Hoenn'),wally=mauville.npcs.filter(n=>n.id==='interaction:hoenn:mauville-city:wally-gym-dialogue');
 assert.equal(wally.length,1);assert.match(wally[0].role,/not the later Victory Road battle/);assert.deepEqual(wally[0].itemIds,[]);assert.equal(mauville.trainers.filter(n=>n.name==='Wally').length,1);
 for(const [area,id,text] of [['Glitter Lighthouse','interaction:johto:glitter-lighthouse:jasmine-amphy','Cianwood pharmacy'],['Ecruteak City','interaction:johto:ecruteak-city:gym-guide-burned-tower','not a legendary catch']]){
  const ref=read(area,'Johto'),cards=ref.npcs.filter(n=>n.id===id);assert.equal(cards.length,1);assert.ok(cards[0].role.includes(text));assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
 }
 for(const [area,id,phrase] of [["Lake of Rage","interaction:johto:lake-of-rage:lance-to-mahogany","meet him at the souvenir shop"],["Mahogany Town","interaction:johto:mahogany-town:lance-souvenir-shop","Follow Lance down the hidden stairs"]]){
  const ref=read(area,'Johto'), cards=ref.npcs.filter(n=>n.id===id); assert.equal(cards.length,1); assert.ok(cards[0].role.includes(phrase)); assert.deepEqual(cards[0].itemIds,[]); assert.deepEqual(ref.roleLinks,{});
 }
 for(const [area,id,phrase] of [["Goldenrod Tunnel","interaction:johto:goldenrod-tunnel:rocket-uniform-grunt","talk to the Team Rocket Grunt for the disguise"],["Goldenrod Radio Tower","interaction:johto:goldenrod-radio-tower:petrel-basement-key","Return to the Goldenrod Underground Tunnel"]]){
  const ref=read(area,'Johto'), cards=ref.npcs.filter(n=>n.id===id); assert.equal(cards.length,1); assert.ok(cards[0].role.includes(phrase)); assert.deepEqual(cards[0].itemIds,[]); assert.deepEqual(ref.roleLinks,{});
 }
 const blackthorn=read('Blackthorn City','Johto'), clair=blackthorn.npcs.filter(n=>n.id==="interaction:johto:blackthorn-city:clair-rising-badge-handoff");
 assert.equal(clair.length,1); assert.match(clair[0].role,/not for opening the entrance/); assert.deepEqual(clair[0].itemIds,[]); assert.deepEqual(blackthorn.roleLinks,{}); assert.equal(blackthorn.trainers.filter(n=>n.name==='Gym Leader Clair').length,1);
 const cianwood=read('Cianwood City','Johto'), kirk=cianwood.npcs.filter(n=>n.id==="interaction:johto:cianwood-city:kirk-shuckie");
 assert.equal(kirk.length,1); assert.match(kirk[0].role,/not a wild encounter/); assert.deepEqual(kirk[0].itemIds,[]); assert.deepEqual(cianwood.roleLinks,{});
 const rusturf=read('Rusturf Tunnel','Hoenn'), rescue=rusturf.trainers.filter(x=>x.id==='npc:hoenn:rusturf-tunnel:team-aqua-grunt');
 assert.equal(rescue.length,1); assert.equal(rusturf.gifts.some(x=>x.name==='Devon Goods'),true);
 for(const [region,area,id,phrase,gift] of [["Hoenn","Petalburg Woods","npc:hoenn:petalburg-woods:aqua","employee then gives the Great Ball","devon-ball"],["Johto","Ecruteak City","npc:johto:ecruteak-city:rocket-grunt","separate from the later Kimono Girls challenge","surf"]]){
  const ref=read(area,region), battle=ref.trainers.filter(t=>t.id===id); assert.equal(battle.length,1); assert.ok(battle[0].location.includes(phrase)); assert.equal(battle[0].team[0].species,null); assert.equal(battle[0].rematchListed,false); assert.ok(ref.gifts.some(g=>g.id===gift));
 }
 for(const [area,id,phrase,unknown] of [["Floaroma Meadow","npc:sinnoh:floaroma-meadow:galactic-grunt-a","meadow’s Works Key rescue",true],["Floaroma Meadow","npc:sinnoh:floaroma-meadow:galactic-grunt-b","meadow’s Works Key rescue",true],["Celestic Town","npc:sinnoh:celestic-town:galactic-grunt","outside the Celestic Ruins",true],["Celestic Town","npc:sinnoh:celestic-town:galactic-boss-cyrus","inside the Celestic Ruins",false]]){
  const ref=read(area,'Sinnoh'), battle=ref.trainers.filter(t=>t.id===id); assert.equal(battle.length,1); assert.ok(battle[0].location.includes(phrase)); if(unknown)assert.ok(battle[0].team.every(m=>m.species===null)); else assert.deepEqual(battle[0].team.map(m=>m.species),['Golbat','Sneasel','Houndour','Honchkrow']); assert.equal(battle[0].rematchListed,false);
 }
 const tower=read('Pokémon Tower','Kanto');
 for(const [idx,id] of ["npc:kanto:pokemon-tower:team-rocket-grunt-1-7f","npc:kanto:pokemon-tower:team-rocket-grunt-2-7f","npc:kanto:pokemon-tower:team-rocket-grunt-3-7f"].entries()){
  const battle=tower.trainers.filter(t=>t.id===id); assert.equal(battle.length,1); assert.equal(battle[0].floor,'7F'); assert.match(battle[0].location,/speak to Mr\. Fuji.*back in Lavender Town/); assert.equal(battle[0].team.length,[3,2,4][idx]); assert.deepEqual(battle[0].team.map(m=>m.species),[['Zubat','Golbat','Houndour'],['Koffing','Drowzee'],['Rattata','Raticate','Zubat','Houndour']][idx]); assert.match(battle[0].teamStatus,/not independently verified/); assert.equal(battle[0].rematchListed,false);
 }
 for(const [i,id] of ["npc:hoenn:slateport-city:grunt-1","npc:hoenn:slateport-city:grunt-2"].entries()){const cards=slateport.trainers.filter(t=>t.id===id); assert.equal(cards.length,1); assert.match(cards[0].location,/Upstairs in the Oceanic Museum.*later harbor incident/); assert.equal(cards[0].team.length,i+1); assert.equal(cards[0].listedReward,[300,280][i]); assert.ok(cards[0].team.every(m=>m.species===null)); assert.equal(cards[0].rematchListed,false);}
 assert.equal(read('Route 202','Kanto'),null);
 const charged=read('Chargestone Cave','Unova'), plasma=charged.trainers.filter(t=>t.id.startsWith('npc:unova:chargestone-cave:grunt-b1f-'));
 assert.equal(plasma.length,7); assert.equal(new Set(plasma.map(t=>t.id)).size,7); assert.ok(plasma.every(t=>t.floor==='B1F'&&t.location.includes('battle order are unverified')&&t.team.every(m=>m.species===null)));
 const nearExit=charged.trainers.filter(t=>t.id==='npc:unova:chargestone-cave:n-fourth'); assert.equal(nearExit.length,1); assert.match(nearExit[0].location,/Near the Mistralton City exit/); assert.equal(nearExit[0].team.length,4); assert.ok(charged.trainers.filter(t=>t.id.includes('grunt-post-')).every(t=>!t.location));

 const cold=read('Cold Storage','Unova');
 for(const [i,id] of ["npc:unova:cold-storage:grunt-1","npc:unova:cold-storage:grunt-2","npc:unova:cold-storage:grunt-3","npc:unova:cold-storage:grunt-4"].entries()){const cards=cold.trainers.filter(t=>t.id===id);assert.equal(cards.length,1);assert.equal(cards[0].floor,'Storage Container');assert.match(cards[0].location,/four Team Plasma Grunts.*Driftveil Gym/);assert.equal(cards[0].team.length,[2,1,1,0][i]);assert.ok(cards[0].team.every(m=>m.species===null));assert.equal(cards[0].listedReward,[920,960,960,null][i]);assert.equal(cards[0].rematchListed,false);}
assert.equal(read('Route 30','Sinnoh'),null);assert.equal(read('Route 3','__proto__'),null);
 const fake=createReferenceIndex('const V5Routes='+JSON.stringify([{region:'Kanto',name:'Route 1',id:'kanto:route-1',trainers:[]},{region:'Kanto',name:'Route 1',id:'kanto:duplicate',trainers:[]},{region:'Unova',name:'Route 1',id:'unova:route-1',trainers:[]}])+';');
 assert.equal(fake('Route 1','Kanto'),null);assert.equal(fake('Route 1').routeId,'unova:route-1');
});

test('reference payload echoes requested map name separately from canonical alias and region',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const mall=read('Shopping Mall');assert.equal(mall.requestedArea,'Shopping Mall');assert.equal(mall.region,'Unova');
 const route=read('Route 3','Kanto');assert.equal(route.requestedArea,'Route 3');assert.equal(route.region,'Kanto');
});

test('Unova service cards use scoped area references without inferred actor markers',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const nacrene=read('Nacrene City'),mistralton=read('Mistralton City'),icirrus=read('Icirrus City');
 const dye=nacrene.npcs.find(n=>n.id==='interaction:unova:nacrene-city:dye');
 assert.ok(dye.role.startsWith('PokeMMO walkthroughs disagree on whether Dye asks for Cottonee or Petilil. Check which Pokémon she requests and what she offers before trading.'));
 assert.ok(nacrene.npcs.some(n=>n.itemIds.includes('soda')));
 assert.ok(mistralton.npcs.some(n=>n.itemIds.includes('sharp-beak')));
 assert.ok(mistralton.gifts.some(n=>n.id==='sharp-beak'));
 assert.deepEqual(nacrene.roleLinks,{});assert.deepEqual(mistralton.roleLinks,{});
 assert.equal(read('Nacrene City','Kanto'),null);
 assert.ok(read('Route 13','Unova').npcs.some(n=>n.role.includes('disagree on the TM reward')));
 for(const [area,id,role] of [['Undella Town','prism-scale-giver','for a Prism Scale'],['Route 13','gram-one-giver','passes the fisherman without battling him'],['Route 13','gram-three-giver','Speak to the Parasol Lady']]){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(role));assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
 }
 assert.match(read('Route 13','Unova').npcs.find(n=>n.id.endsWith(':wingull-letter-quest')).role,/Gram 2 near the Razor Claw/);
 assert.ok(read('Undella Town').npcs.some(n=>n.kind==='Seasonal Pokémon trade'&&n.role.includes('Cinccino')));
 assert.ok(read('Lacunosa Town').npcs.some(n=>n.role.includes('not independently confirmed')));
 assert.ok(read('Castelia City').npcs.some(n=>n.kind==='Move tutor'&&n.role.includes('eight Unova badges')));
 assert.ok(read('Striaton City').npcs.some(n=>n.kind==='Rematch rules'&&n.role.includes('separate trainers')));
 assert.ok(read('Route 13','Unova').npcs.some(n=>n.role.includes('one-time')));
 assert.ok(read('Route 4','Unova').npcs.some(n=>n.role.includes('TM Dig')));
 assert.ok(read('Mistralton City').npcs.some(n=>n.kind==='Treasure hint'&&n.role.includes('south end')));
 assert.ok(read('Castelia City').npcs.some(n=>n.itemIds.includes('amulet')));
 assert.ok(read('Nimbasa City').npcs.some(n=>n.kind==='Battle Point shop'));
 assert.ok(read('Pokémon League').npcs.some(n=>n.kind==='Story travel'&&n.role.includes('return to N')));
 assert.deepEqual(read("N's Castle").npcs.map(n=>[n.kind,n.itemIds]),[['Story dialogue',[]],['Story directions',[]],['Storage service',[]],['Story battle',[]],['Story capture requirement',[]],['Story travel',[]],['Story dialogue',[]],['Party healing',[]],['Gift',['ultra-ball-3f']]]);
 assert.deepEqual(read('Marvelous Bridge').npcs.flatMap(n=>n.itemIds),['adamant-orb','lustrous-orb','griseous-orb','big-mushroom']);
 assert.ok(read('Dragonspiral Tower').npcs.some(n=>n.itemIds.includes('gateau')));
 for(const [area,id] of [['Route 6','ranger-cheri-reward'],['Route 7','ranger-aspear-reward']]){const role=read(area,'Unova').npcs.find(n=>n.id.endsWith(':'+id));assert.match(role.role,/items removed from PokeMMO[\s\S]+Current availability is unverified/);assert.deepEqual(role.itemIds,[]);}
 const storyStone=nacrene.npcs.find(n=>n.id==='interaction:unova:nacrene-city:lenora-story-stone');
 assert.equal(storyStone.name,'Lenora (story stone)');assert.deepEqual(storyStone.itemIds,['light']);
 assert.match(storyStone.role,/Dark Stone[\s\S]+Light Stone[\s\S]+one story gift/);assert.equal(nacrene.gifts.filter(g=>g.id==='light'&&g.name==='Dark Stone').length,1);assert(!nacrene.gifts.some(g=>g.name==='Light Stone'));
 assert.ok(read('Marvelous Bridge').npcs.find(n=>n.id.endsWith(':patrat-shuffle')).role.includes('prerequisite is not verified'));
 assert.ok(read('Nacrene City').npcs.some(n=>n.kind==='Fossil restoration'));
 assert.ok(read('Castelia City').npcs.some(n=>n.kind==='Interregional travel'&&n.role.includes('four badges')));
 assert.deepEqual(read('Route 3','Unova').npcs.map(n=>n.kind),['Story dialogue','Story battle','Party healing','Story gift','Pokémon breeding','Shop']);
 assert.ok(read('Anville Town').npcs.some(n=>n.kind==='Train travel'));
 assert.equal(Object.keys(read('Anville Town').roleLinks).length,4);
 assert.ok(read('Mistralton City').npcs.some(n=>n.kind==='Pokémon appraisal'));
 assert.ok(read('Dreamyard').npcs.some(n=>n.itemIds.includes('gorm-swords')));
 assert.ok(read('Mistralton City').npcs.some(n=>n.kind==='Shop'&&n.role.includes('Rain Dance')));
 assert.ok(read('Undella Town').npcs.some(n=>n.kind==='Sells to NPC'));
 const maid=read('Route 5').npcs.filter(n=>n.id.endsWith(':gourmet-maid'));assert.equal(maid.length,1);assert.match(maid[0].role,/She buys items/);assert.match(maid[0].supportingSource,/comment=2245648$/);assert.deepEqual(maid[0].itemIds,[]);assert.equal(read('Route 5').npcs.some(n=>n.id.endsWith(':hungry-maid-buyer')),false);
 for(const [area,slug,detail] of [['Route 6','ranger-cheri-reward','Cheri cures paralysis'],['Route 7','ranger-aspear-reward','Aspear thaws a frozen Pokémon']]){
  const cards=read(area,'Unova').npcs.filter(n=>n.id.endsWith(':'+slug));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,[]);
  assert.match(cards[0].source,/comment=2245648$/);
  assert.match(cards[0].role,/Repeat rewards.*not confirmed/);
 }
 for(const [area,detail] of [["Nacrene City","before starting the library puzzle for Lenora"],["Nimbasa City","before boarding the first ride car toward Elesa"],["Driftveil City","before taking the elevators toward Clay"],["Mistralton City","before using the first cannon toward Skyla"],["Icirrus City","before stepping onto the ice toward Brycen"],["Opelucid City","before starting the dragon-head switches toward Iris"]]){
  const cards=read(area,'Unova').npcs.filter(n=>n.id.endsWith(':gym-guide-water'));
  assert.equal(cards.length,1);assert.match(cards[0].role,/first Gym visit.*Fresh Water/);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,[]);
 }
 assert.match(read('Black City','Unova').npcs.find(n=>n.id.endsWith(':evolution-stone-counter')).role,/Black City, not White Forest/);
 const bridgeOrbs=read('Marvelous Bridge','Unova').npcs.find(n=>n.id.endsWith(':shadow-triad'));
 assert.match(bridgeOrbs.role,/after the Magikarp seller, before the Patrat game/);
 assert.deepEqual(bridgeOrbs.itemIds,['adamant-orb','lustrous-orb','griseous-orb']);
 assert.match(read('Undella Town','Unova').npcs.find(n=>n.id.endsWith(':relic-item-buyer')).role,/Check his in-game offer/);
 assert.ok(read('Castelia City').npcs.some(n=>n.itemIds.includes('exp')&&n.location.includes('55F')));
 assert.ok(read('Icirrus City').npcs.some(n=>n.itemIds.includes('gym-frost-breath')));
 assert.deepEqual(nacrene.npcs.filter(n=>n.kind==='Choice gift')[0].itemIds,['seed','water','charcoal']);
 for(const [area,ids] of [['Skyarrow Bridge',['quick-claw']],['Cold Storage',['helmet','hone']],['Route 14',['bulk-up']]]){
  const ref=read(area);assert.deepEqual(ref.npcs.flatMap(n=>n.itemIds),ids);assert.deepEqual(ref.roleLinks,{});
 }
 assert.ok(read('Route 14').npcs.some(n=>n.role.includes('Surf and Waterfall')));
 const forest=read('Pinwheel Forest'),castle=read('Relic Castle'),r8=read('Route 8');
 assert.ok(forest.npcs.some(n=>n.kind==='Party healing'&&n.role.includes('after defeating')));
 assert.deepEqual(forest.npcs.flatMap(n=>n.itemIds),['skull','smash','moon']);
 assert.ok(castle.npcs.some(n=>n.kind==='Choice gift'&&n.role.includes('not receive both')));
 assert.deepEqual(castle.npcs.flatMap(n=>n.itemIds),['cover-fossil-1','plume-fossil-2','tm-nasty-plot-12']);
 assert.equal(r8.npcs.filter(n=>n.itemIds.includes('restore')).length,1);
 for(const ref of [forest,castle,r8])assert.deepEqual(ref.roleLinks,{});
 for(const [area,ids] of [['Chargestone Cave',['rock-polish','lucky-egg','nugget']],['Tubeline Bridge',['flame']],['Route 18',['larvesta-egg','double-team']]]){
  const ref=read(area);assert.deepEqual(ref.npcs.flatMap(n=>n.itemIds),ids);
  assert.ok(ids.every(id=>ref.gifts.some(g=>g.id===id)));assert.deepEqual(ref.roleLinks,{});
 }
 const castelia=read('Castelia City'),r7=read('Route 7'),driftveil=read('Driftveil City');
 assert.ok(castelia.npcs.some(n=>n.itemIds.includes('attract')));
 assert.deepEqual(r7.npcs.map(n=>[n.kind,n.itemIds]),[['Battle reward reference',[]],['Story battle',[]],['Pokémon trade',[]],['Gift',['charge-beam']],['Party healing',[]]]);
 for(const id of ['repeat','fly'])assert.equal(driftveil.npcs.filter(n=>n.itemIds.includes(id)).length,1);
 for(const ref of [castelia,r7,driftveil])assert.deepEqual(ref.roleLinks,{});
 for(const [area,ids] of [['Castelia City',['stone-fire','quick','timer','scope','rest','flash','eviolite','outsider-30','studio-cheri','yache']],['Striaton City',['fennel-cut','fennel-cgear','amanita-pal-pad']],['Route 1',['juniper-pokeball','npc-potion']],['Route 4',['ultra']],['Dreamyard',['early-monkey-gift']]]){
  const ref=read(area,'Unova');for(const id of ids){
   assert.equal(ref.npcs.filter(n=>n.id.startsWith('interaction:')&&n.itemIds.includes(id)).length,1);
   assert.ok(ref.gifts.some(g=>g.id===id));
  }assert.deepEqual(ref.roleLinks,{});
 }
 for(const [area,id,expected] of [['Striaton City','school-full-heal','Awakening'],['Striaton City','cheren-oran','three Oran'],['Striaton City','route3-pearl','Surf'],['Driftveil City','expert','or higher'],['Driftveil City','heart-daily','reset time is unverified'],['Driftveil City','shell','more than 50'],['Twist Mountain','surf','Cheren'],['Route 8','facade','fisherman'],['Nuvema Town','false-swipe','disagree']]){
  const ref=read(area,'Unova'),matches=ref.npcs.filter(n=>n.itemIds.includes(id));
  assert.equal(matches.length,1);assert.ok(matches[0].role.includes(expected));
  assert.ok(ref.gifts.some(g=>g.id===id));assert.deepEqual(ref.roleLinks,{});
 }
 assert.ok(r7.npcs.some(n=>n.role.includes('Boldore')&&n.role.includes('Emolga')));
 const basculin=driftveil.npcs.filter(n=>n.id==='interaction:unova:driftveil-city:basculin-trader');
 assert.equal(basculin.length,1);assert.ok(basculin[0].role.includes('Minccino')&&basculin[0].role.includes('red-striped'));
 const disputedTrade=read('Route 15','Unova').npcs.find(n=>n.id==='interaction:unova:route-15:trailer-trade');
 assert.ok(disputedTrade.role.includes('Klang')&&disputedTrade.role.includes('Rotom')&&disputedTrade.role.includes('before trading'));
 assert.deepEqual(disputedTrade.itemIds,[]);assert.deepEqual(read('Route 15','Unova').roleLinks,{});
 assert.ok(read('Route 18','Unova').npcs.some(n=>n.itemIds.includes('larvesta-egg')&&n.role.includes('hatch')));
 const added=[['Castelia City','gym-guide-water','Fresh Water'],['Route 6','deerling-researcher','disagree'],['Nimbasa City','prop-case-giver','does not confirm'],['Desert Resort','soft-sand-giver','Soft Sand'],['Opelucid City','iris-dragon-tail','TM Dragon Tail'],['Castelia City','burgh-struggle-bug','not as a rematch reward'],['Route 6','clay-bulldoze','Chargestone Cave'],['Pinwheel Forest','plasma-skull-return','Return it to Lenora']];
 for(const [area,key,phrase] of added){
  const ref=read(area,'Unova'),matches=ref.npcs.filter(n=>n.id.endsWith(':'+key));
  assert.equal(matches.length,1);assert.ok(matches[0].role.includes(phrase));assert.deepEqual(ref.roleLinks,{});
 }
 assert.ok(!read('Route 6','Unova').npcs.some(n=>n.itemIds.includes('leaf-reward')));
 for(const [area,id,phrase] of [
  ['Nuvema Town','starter-gift-box','exactly one'],['Nuvema Town','mother','previous region'],
  ['Nuvema Town','looker','optional six-sage hunt'],['Nacrene City','lenora-retaliate','Basic Badge'],
  ['Striaton City','first-gym-work-up','depending on your starter'],['Castelia City','morimoto-mew','not to catch it'],
  ['Pokémon League','alder-rematch-lati','not a catch'],['Route 5','gourmet-maid','She buys items'],
  ['Route 5','alder','not battling Alder here']
 ]){
  const ref=read(area,'Unova'),hit=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(hit.length,1);assert.ok(hit[0].role.includes(phrase));assert.deepEqual(ref.roleLinks,{});
 }
 assert.ok(!read('Nuvema Town','Unova').npcs.find(n=>n.id.endsWith(':starter-gift-box')).itemIds.length);
 const sages=[['Chargestone Cave','bronius','B2F','beat the Team Plasma grunts','rock-polish'],['Route 18','rood','Southwest beach','Surf through Route 17','double-team'],['Relic Castle','ryoku','Lowest floor','Nasty Plot','tm-nasty-plot-12'],['Cold Storage','zinzolin','Storage container','same storage container','hone'],['Route 14','giallo','up the waterfalls','Route 18 field pickup','bulk-up'],['Dreamyard','gorm','beyond the Dreamyard basement route','Swords Dance','gorm-swords']];
 for(const [area,id,location,detail,item] of sages){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].location.includes(location));assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,[item]);assert.ok(ref.gifts.some(g=>g.id===item));assert.deepEqual(ref.roleLinks,{});
 }
 const looker=read('Nuvema Town','Unova').npcs.find(n=>n.id.endsWith(':looker'));
 assert.ok(['Gorm','Zinzolin','Bronius','Ryoku','Rood','Giallo'].every(name=>looker.role.includes(name)));
 assert.match(looker.location,/downstairs/);
 assert.match(looker.role,/starts the conversation automatically/);
 assert.match(looker.role,/optional six-sage hunt is separate/);
 assert.deepEqual(looker.itemIds,['super-rod']);
 assert.equal(read('Nuvema Town','Unova').npcs.filter(n=>n.id.endsWith(':looker')).length,1);
 assert.match(read("N's Castle",'Unova').npcs.find(n=>n.id.endsWith(':ghetsis-finale')).role,/Looker speaks to you downstairs/);
 assert.match(read('Route 11','Unova').npcs.find(n=>n.id.endsWith(':opelucid-post-story-gate')).role,/optional eastern Unova exploration/);
 const finale=[['Route 10','cheren-bridge','two Max Revives'],['Route 10','badge-check-gates','eighth badge'],["N's Castle",'concordia','Anthea'],["N's Castle",'grunt-return-to-league','separate return ride'],["N's Castle",'n-zekrom-story','catch Zekrom'],["N's Castle",'ghetsis-finale','Defeat N first'],["N's Castle",'anthemia-healing','heal your party'],["N's Castle",'gym-leaders-sages','do not need to battle the Sages'],["N's Castle",'shadow-triad-services','PC is listed on 3F'],["N's Castle",'plasma-scientists-pc','third-floor PC']];
 for(const [area,id,detail] of finale){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));
  assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
 }
 assert.ok(read("N's Castle",'Unova').npcs.find(n=>n.id.endsWith(':anthemia-healing')).location.includes('Second floor'));
 const zekrom=read("N's Castle",'Unova').npcs.find(n=>n.id.endsWith(':n-zekrom-story'));
 assert.match(zekrom.role,/Master Balls do not work here/);
 assert.match(zekrom.role,/cannot be kept after the story/);
 assert.equal(zekrom.source,'https://support.pokemmo.com/knowledgebase/article/catching-zekrom');
 const handoffs=[['Chargestone Cave','n-exit-battle','Mistralton end'],['Mistralton City','cedric-skyla-introduction','Route 7'],['Celestial Tower','skyla-rooftop-bell','ring the bell'],['Icirrus City','brycen-tower-handoff','Dragonspiral Tower'],['Dragonspiral Tower','n-roof-dialogue','not a battle'],['Dragonspiral Tower','alder-relic-castle','through Desert Resort'],['Relic Castle','ghetsis-story-clue','back to Nacrene Museum']];
 for(const [area,id,detail] of handoffs){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));
  assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
 }
 const early=[['Accumula Town','juniper-center-intro','Route 1 catching tutorial'],['Accumula Town','n-first-battle','Team Plasma rally'],['Route 2','mother','Running Shoes'],['Route 2','bianca-striaton','not the opening battle'],['Dreamyard','plasma-munna-rescue','C-Gear'],['Route 3','cheren-wellspring','follow Cheren'],['Wellspring Cave','plasma-rescue','reward is outside'],['Route 3','heal-ball-giver','not a pickup inside']];
 for(const [area,id,detail] of early){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(ref.roleLinks,{});
 }
 assert.ok(read('Route 2','Unova').npcs.find(n=>n.id.endsWith(':mother')).itemIds.includes('mom-shoes'));
 assert.deepEqual(read('Wellspring Cave','Unova').npcs[0].itemIds,[]);
 const bridge=[['Castelia City','burgh-pier-handoff','opposite the Gym'],['Castelia City','plasma-hideout','separate from the Gym battle'],['Route 4','cheren-nimbasa-road','Gym win'],['Nimbasa City','n-ferris-wheel','ride scene'],['Nimbasa City','elesa-bianca-father','dialogue scene'],['Route 5','cheren-drawbridge-road','separate from teaming up'],['Driftveil City','clay-cold-storage-lead','before challenging'],['Cold Storage','plasma-container-clear','not Zinzolin']];
 for(const [area,id,detail] of bridge){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
 }
 const moves=[['Route 13','starter-finisher-tutor','Frenzy Plant'],['Opelucid City','draco-meteor-older-tutor','moved to TMs'],['Castelia City','regional-move-master','Blue Shards'],['Castelia City','move-relearner','pre-evolution'],['Mistralton City','hidden-power-check','does not change the type'],['Driftveil City','pledge-tutor','check the NPC']];
 for(const [area,id,detail] of moves){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
 }
 const mountainAndMall=[['Shopping Mall Nine','worker-thunderstone','answer yes',['thunderstone']],['Shopping Mall Nine','evolution-stone-counter','current stock and prices',[]],['Shopping Mall Nine','tm-counter','Hyper Beam and Thunder Wave',[]],['Twist Mountain','cheren-icirrus-exit','not the rival battle',[]],['Twist Mountain','fossil-worker','not independently confirmed',[]],['Opelucid City','alder-before-gym','follow Iris to the house',[]],['Opelucid City','drayden-before-gym','not a Drayden battle',[]]];
 for(const [area,id,detail,items] of mountainAndMall){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,items);assert.deepEqual(ref.roleLinks,{});
  assert.ok(items.every(item=>ref.gifts.some(g=>g.id===item)));
 }
 const exchangesAndGifts=[
  ['Dreamyard','early-monkey-giver','don’t need Cut',['early-monkey-gift']],
  ['Desert Resort','juniper-rage-candy-bar','Darmanitan statue',['ragecandybar']],
  ['Accumula Town','gate-building-npc','talk to the man upstairs',['gate-pokeball']],
  ['Nuvema Town','cedric','separate from Looker',['national-dex']]
 ];
 for(const [area,id,detail,items] of exchangesAndGifts){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.toLowerCase().includes(detail.toLowerCase()));assert.deepEqual(cards[0].itemIds,items);assert.deepEqual(ref.roleLinks,{});
  assert.ok(items.every(item=>ref.gifts.some(g=>g.id===item)));
 }
 const craftingTrip=[
  ['Castelia City','berry-powder-crafter','current recipe'],
  ['Driftveil City','berry-powder-crafter','separate from the market herb seller'],
  ['Driftveil City','herb-seller','Energy Powder and Heal Powder'],
  ['Pokémon League','berry-powder-crafter','before entering the Elite Four rooms'],
  ['Black City','evolution-stone-counter','Fire Stone, Thunder Stone, and Water Stone']
 ];
 for(const [area,id,detail] of craftingTrip){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
  assert.ok(cards[0].source.startsWith('https://'));
 }
 const lateStory=[
  ['Tubeline Bridge','ghetsis-shadow-triad','not a fight'],
  ['Route 9','baseball-fling-gift','TM Fling',['baseball-fling']],
  ['Pokémon League','n-first-clear-handoff','not an Alder battle'],
  ['Route 5','cheren-postgame-dialogue','separate from the required Route 5 battle'],
  ['Victory Road','cheren-postgame-battle','Current cooldown, payout, and roster are not verified']
 ];
 for(const [area,id,detail,items=[]] of lateStory){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,items);
  assert.ok(items.every(id=>ref.gifts.filter(g=>g.id===id).length===1));assert.deepEqual(ref.roleLinks,{});
 }
 assert.ok(!read('Victory Road','Kanto').npcs.some(n=>n.id.endsWith(':cheren-postgame-battle')));
 const firstFourBadges=[
  ['Striaton City','cheren','Before entering the first Gym',['cheren-oran']],
  ['Nacrene City','n-museum-approach','challenge Lenora',[]],
  ['Castelia City','bianca-north-gate-battle','Cheren’s battle farther along Route 4',[]],
  ['Route 4','badge-worker','Insect Badge from Burgh',[]],
  ['Route 4','rest-house-healer','separate interaction from the listed TM Dig gift',[]],
  ['Nimbasa City','day-care-man-bike','not an Elesa Gym reward',['bike']]
 ];
 for(const [area,id,detail,items] of firstFourBadges){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,items);assert.deepEqual(ref.roleLinks,{});
 }
 const farmSupplies=[['Mistralton City','berry-plot-supplies','Sprayduck watering tool','by the plots'],['Abundant Shrine','harvesting-tool-seller','extract seeds from berries','inside the house']];
 for(const [area,id,detail,location] of farmSupplies){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.ok(cards[0].role.includes(location));assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
 }
 const villageToUndella=[
  ['Route 11','opelucid-post-story-gate','Continue east to Village Bridge',[]],
  ['Route 16','marvelous-bridge-post-story-gate','toward Route 15',[]],
  ['Marvelous Bridge','magikarp-seller','purchase, not a wild encounter',[]],
  ['Lacunosa Town','sunday-night-berry-giver','Sunday night',[]],
  ['Undella Town','draco-villa-first-battle','not a daily money route',[]],
  ['Village Bridge','baker-chris','Take the four orders',['lum-berry']]
 ];
 for(const [area,id,detail,items] of villageToUndella){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,items);assert.deepEqual(ref.roleLinks,{});
 }
 const specialtyBalls=[
  ['Nacrene City','Heal Balls and Net Balls'],
  ['Shopping Mall Nine','Dusk Balls and Repeat Balls'],
  ['Undella Town','not the HM Dive gift'],
  ['Opelucid City','Dusk Balls, Quick Balls, and Timer Balls'],
  ['Pokémon League','crafting is a separate service']
 ];
 for(const [area,detail] of specialtyBalls){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':specialty-ball-counter'));
  assert.equal(cards.length,1);assert.equal(cards[0].kind,'Shop');assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
 }
 const mountainServices=[
  ['Route 7','cheren-twist-stairs','speak to Alder for Surf',[]],
  ['Chargestone Cave','doctor-wayne-service','current repeat-heal terms are unverified',[]],
  ['Twist Mountain','clay-entrance-dialogue','a different encounter',[]],
  ['Twist Mountain','doctor-hank-seasonal-fork','the non-winter route heads north',[]],
  ['Chargestone Cave','juniper','not an egg you hatch',['lucky-egg']]
 ];
 for(const [area,id,detail,items] of mountainServices){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,items);assert.deepEqual(ref.roleLinks,{});
 }
 const optionalReturns=[
  ['Nimbasa City','ferris-wheel-optional-trainer','separate from N’s required story battle',[]],
  ['Celestial Tower','nurse-sachiko-service','repeat-heal conditions were not independently verified',[]],
  ['Route 18','house-party-healer','rather than the Ranger',[]],
  ['Route 18','larvesta-egg-giver','surfing through Route 17',['larvesta-egg']],
  ['Nacrene City','dye','optional battle after trading',[]]
 ];
 for(const [area,id,detail,items] of optionalReturns){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,items);assert.deepEqual(ref.roleLinks,{});
 }
 const lateDexRewards=[
  ['Nuvema Town','ability-patch-assistant','Seen or Owned entries are not enough',[]],
  ['Lacunosa Town','shaymin-request','does not by itself unlock Sky Forme',[]],
  ['Village Bridge','fish-request','catch-after-request condition',['dive-ball']]
 ];
 for(const [area,id,detail,items] of lateDexRewards){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.deepEqual(cards[0].itemIds,items);assert.deepEqual(ref.roleLinks,{});
 }
 const patch=read('Nuvema Town','Unova').npcs.find(n=>n.id.endsWith(':ability-patch-assistant'));
 assert.equal(patch.kind,'Pokédex completion reward');assert.ok(patch.role.includes('Caught OT')&&patch.role.includes('type of your Unova starter'));
 assert.ok(read('Nuvema Town','Unova').npcs.some(n=>n.id.endsWith(':juniper')&&n.itemIds.includes('false-swipe')));
 const rematchReadiness=[
  ['Striaton City','three-leader-rematch','18 hours and five other eligible trainer wins','Elite Four wins do not count'],
  ['Castelia City','morimoto-mew','18-hour cooldown','see Mew, not to catch it'],
  ['Undella Town','cynthia-seasonal-battle','18-hour cooldown','different roster on the first fight']
 ];
 for(const [area,id,detail,boundary] of rematchReadiness){
  const ref=read(area,'Unova'),cards=ref.npcs.filter(n=>n.id.endsWith(':'+id));
  assert.equal(cards.length,1);assert.ok(cards[0].role.includes(detail));assert.ok(cards[0].role.includes(boundary));assert.deepEqual(cards[0].itemIds,[]);assert.deepEqual(ref.roleLinks,{});
 }
 const chairman=icirrus.npcs.find(n=>n.id==='interaction:unova:icirrus-city:fan-club-chairman');
 assert.deepEqual(chairman.itemIds,['exp','cleanse','king']);
 assert.ok(chairman.itemIds.every(id=>icirrus.gifts.some(g=>g.id===id)));
 assert.deepEqual(icirrus.roleLinks,{});
 assert.ok(icirrus.npcs.some(n=>n.itemIds.includes('brick')));
 assert.ok(icirrus.npcs.some(n=>n.itemIds.includes('rage')&&n.role.includes('winter')));
 const nimbasa=read('Nimbasa City');
 assert.deepEqual(nimbasa.npcs.flatMap(n=>n.itemIds),['prop','volt','bike','recorder','sun','macho','strength','soothe','echo']);
 assert.deepEqual(nimbasa.roleLinks,{});
 const village=read('Village Bridge');
 assert.deepEqual(village.npcs.map(n=>[n.kind,n.itemIds]),[['Minigame reward',['lum-berry']],['Show a Pokémon',['dive-ball']]]);
 assert.deepEqual(village.roleLinks,{});
 const opelucid=read('Opelucid City');
 assert.deepEqual(opelucid.npcs.filter(n=>n.id.startsWith('interaction:unova:opelucid-city:')).flatMap(n=>n.itemIds),['battery','float','ring','knot','master']);
 assert.ok(opelucid.npcs.some(n=>n.name==='Bach'&&n.role.includes('knows Charge')));
 assert.deepEqual(opelucid.roleLinks,{});
 const r6=read('Route 6'),r10=read('Route 10'),undella=read('Undella Town');
 assert.deepEqual(r6.npcs.filter(n=>n.id.startsWith('interaction:unova:route-6:')).map(n=>[n.kind,n.itemIds]),[['Battle reward reference',[]],['Story gift',[]],['Show a Pokémon',[]],['Gift',['shiny']],['Party healing',[]]]);
 assert.ok(r10.npcs.some(n=>n.itemIds.includes('dusk-stone')));
 assert.ok(undella.npcs.some(n=>n.itemIds.includes('dive')));
 for(const ref of [r6,r10,undella])assert.deepEqual(ref.roleLinks,{});
 const raw='const V5Routes='+JSON.stringify([{region:'Unova',name:'Mistralton City',id:'unova:mistralton-city',items:[]}])+';';
 assert.ok(!createReferenceIndex(raw)('Mistralton City').npcs.some(n=>n.itemIds.includes('sharp-beak')));
});


test('exact native cave spellings resolve only in their own regions',()=>{
 const {regionalAreaName}=require('../v5-map-npc-card.js');
 assert.equal(regionalAreaName('Kanto','Diglett’s Cave'),"Diglett's Cave");
 assert.equal(regionalAreaName('Johto','Diglett’s Cave'),'Diglett’s Cave');
 assert.equal(regionalAreaName('Hoenn','Altering Cave'),'Altering Cave (Hoenn)');
 assert.equal(regionalAreaName('Kanto','Altering Cave'),'Altering Cave');
});


test('three exact trainer actors combine their own source-listed story roles without opening unrelated town context',()=>{
 const read=createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
 const R=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js');
 for(const [code,region,area,section,key,roleSuffix,pattern] of [
  ['BPEE','Hoenn','Mauville City','0_2','object5','wally-gym-dialogue',/Wattson/],
  ['IPKE','Johto','Goldenrod Radio Tower','189','o2','petrel-basement-key',/Basement Key/],
  ['IPKE','Johto','Blackthorn City','141','o0','clair-rising-badge-handoff',/Shrine Master/]
 ]){
  const rec=R.regionalActorRecords.find(r=>r.code===code&&r.section===section&&r.key===key),ref=read(area,region),m={...R.regionalMarkerAnnotation(code,section,rec),type:'regional',sectionId:section};
  const valid=Q.regionalInteractionCandidate(m,ref);assert(valid?.trainer);assert.match(valid.storyRole.id,new RegExp(roleSuffix+'$'));assert.match(valid.storyRole.role,pattern);assert.equal(valid.gifts.length,0);assert.equal(valid.npc,undefined);
  const role=valid.storyRole,others=ref.npcs.filter(n=>n.id!==role.id);
  for(const stale of [others,[...others,role,role],[...others,{...role,name:'Different NPC'}],[...others,{...role,source:'https://example.invalid/'}],[...others,{...role,itemIds:['fake']}],[...others,{...role,kind:'Shop service'}]]){
   const other=Q.regionalInteractionCandidate(m,{...ref,npcs:stale});assert(other?.trainer);assert.equal(other.storyRole,undefined);
  }
  const link=ref.mapInteractionLinks[section+':'+key];
  const mismatch=Q.regionalInteractionCandidate(m,{...ref,mapInteractionLinks:{...ref.mapInteractionLinks,[section+':'+key]:{...link,source:'https://example.invalid/'}}});assert(mismatch?.trainer);assert.equal(mismatch.storyRole,undefined);
  const wrong=Q.regionalInteractionCandidate({...m,key:'wrong'},ref);assert.equal(wrong,null);
 }
});

test('map API exposes only current exact trainer rematch reward leads, never collection pins',()=>{
 const raw=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),read=createReferenceIndex(raw);
 const joey='npc:johto:route-30:joey',parry='npc:johto:route-45:hiker-parry',kenji='npc:johto:route-45:black-belt-kenji';
 const erin='npc:johto:route-46:picnicker-erin';
 const restoredIds=new Set(['joey-hp-up','pp-up-kenji','iron-parry','calcium']);
 // Actual source review reports the original bonuses absent. Keep the exact
 // matcher regression using a synthetic restoration, not active beta data.
 for(const [area,ids] of [['Route 30',[joey]],['Route 45',[parry,kenji]],['Route 46',[erin]]]){
  const actual=read(area,'Johto');assert.deepEqual(actual.trainerRematchRewards,{});
  for(const id of ids)assert(actual.trainers.some(t=>t.id===id));
 }
 const rows=JSON.parse(raw.trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
 const hypothetical=rows.map(r=>r.region==='Johto'?{...r,items:(r.items||[]).map(i=>restoredIds.has(i.id)?{...i,reportedUnavailable:false}:i)}:r);
 const restored=createReferenceIndex('const V5Routes='+JSON.stringify(hypothetical)+';');
 const r30=restored('Route 30','Johto'),r45=restored('Route 45','Johto'),r46=restored('Route 46','Johto');
 assert.deepEqual(Object.keys(r30.trainerRematchRewards),[joey]);
 assert.match(r30.trainerRematchRewards[joey][0].note,/Johto missing items/);assert.match(r30.trainerRematchRewards[joey][0].note,/Disputed historical/);
 assert.deepEqual(Object.keys(r46.trainerRematchRewards),[erin]);
 assert.deepEqual(read('Route 44','Johto').trainerRematchRewards,{});
 assert.deepEqual(new Set(Object.keys(r45.trainerRematchRewards)),new Set([parry,kenji]));
 for(const [r,id,name] of [[r30,joey,'HP Up'],[r45,parry,'Iron'],[r45,kenji,'PP Up'],[r46,erin,'Calcium']]){
  const q=r.trainerRematchRewards[id];assert.equal(q.length,1);assert.equal(q[0].name,name);assert.equal(q[0].stage,'rematch-unverified');
  const [,type,item]=JSON.parse(q[0].key);assert.equal(type,'items');assert(!Object.values(r.mapInteractionLinks).some(l=>l.giftIds?.includes(item)));assert(!r.collectibles.some(i=>i.id===item));
 }
 assert.deepEqual(read('Route 30','Kanto'),null);assert.deepEqual(read('Route 34','Johto').trainerRematchRewards,{});
 const route=hypothetical.find(r=>r.id==='johto:route-30');
 for(const variant of [{...route,trainers:route.trainers.map(t=>t.id===joey?{...t,rematchListed:false}:t)},{...route,items:route.items.map(i=>i.id==='joey-hp-up'?{...i,identityUnknown:true}:i)},{...route,source:{url:'https://example.com/changed'}}]){
  const x=createReferenceIndex('const V5Routes='+JSON.stringify([variant])+';')('Route 30','Johto');
  assert.deepEqual(x.trainerRematchRewards,{});
 }
});

test('Official Baron Moray location cards are PokeMMO services, not original-map actors or free pickups',()=>{
 const raw=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),read=createReferenceIndex(raw),rows=JSON.parse(raw.trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,'')),routeTools=require('../v5-route-tools.js');
 for(const [region,area,location] of [['Kanto','Celadon City','Celadon City Hotel'],['Hoenn','Lilycove City','Cove Lily Motel'],['Sinnoh','Valor Lakefront','Seven Stars Restaurant'],['Unova','Undella Town','by the beach']]){
  const r=read(area,region),cards=r.npcs.filter(n=>n.name.startsWith('Baron Moray'));assert.equal(cards.length,1);
  const n=cards[0];assert(n.location.includes(location));assert.equal(n.kind,'Shiny exchange service');assert.match(n.role,/surrender the shiny/);assert.match(n.source,/150494-changelog/);
  assert.deepEqual(n.itemIds,region==='Hoenn'?['pearl']:[]);assert(!r.collectibles.some(g=>g.name==='Prismatic Pearl'));assert(!Object.values(r.mapInteractionLinks).some(m=>m.name?.includes('Moray')||m.npcId===n.id));
  const wiki=routeTools.npcInteractionCards(rows.find(x=>x.id===r.routeId));assert.equal(wiki.filter(c=>c.name.startsWith('Baron Moray')).length,1);assert.equal(wiki.filter(c=>c.linked.some(i=>i.id==='pearl')).length,region==='Hoenn'?1:0);
 }
});
