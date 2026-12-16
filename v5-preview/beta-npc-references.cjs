'use strict';
// Read only the bundled factual reference data. The original ROM is never read by the hosted service.
const links=require('./beta-npc-native-links.cjs');
 // Local ROM evidence: native actor key + exact script. Gift/trade item arguments were decoded from
 // script banks 700, 836 and 842, checked against item bank 54 and dialogue banks 382/457/460.
 // Shop counter positions/roles from bank 700 and map 535, corroborated by the original-game
 // left/right floor layout: https://bulbapedia.bulbagarden.net/wiki/Shopping_Mall_Nine
 // The MMO's third-floor inventory categories differ; do not assign either category to a side.
 const roleRegistry={
  'Shopping Mall':{
   '350:actor:7':{script:9,kind:'gift',id:'thunderstone',name:'Thunderstone worker',evidence:'Native dialogue and item-gift script match the reviewed worker reward.'},
   '350:actor:12':{script:11,kind:'shop',floor:'1F',name:'Trainers’ Zone',shopName:"Trainers' Zone",evidence:'Native bottom-floor shop counter; same floor has one MMO shop reference.'},
   '350:actor:13':{script:12,kind:'shop',floor:'2F',name:'TM Corner',shopName:'TM Corner',evidence:'Native right-hand middle-floor TM counter; reviewed MMO TM category matches this role.'},
   '350:actor:14':{script:13,kind:'shop',floor:'2F',name:'Trainers’ Zone',shopName:"Trainers' Zone",evidence:'Native left-hand middle-floor ball counter; reviewed MMO ball category matches this role.'},
   '350:actor:15':{script:14,kind:'shop',floor:'3F',name:'Top-floor left shop counter',evidence:'Native shop script; MMO floor categories known, left/right inventory assignment unverified.'},
   '350:actor:16':{script:15,kind:'shop',floor:'3F',name:'Top-floor right shop counter',evidence:'Native shop script; MMO floor categories known, left/right inventory assignment unverified.'}
  },
  'Anville Town':{
   '418:actor:12':{script:18,kind:'trade',id:'revive',name:'Weekend trader · Revive',evidence:'Native exchange script requests two Escape Ropes for one Revive; reviewed MMO reference matches.'},
   '418:actor:14':{script:19,kind:'trade',id:'pp-up',name:'Weekend trader · PP Up',evidence:'Native exchange script requests one Star Piece for one PP Up; reviewed MMO reference matches.'},
   '418:actor:13':{script:20,kind:'trade',id:'full-restore',name:'Weekend trader · Full Restore',evidence:'Native exchange script requests twenty Poké Balls for one Full Restore; reviewed MMO reference matches.'},
   '421:actor:0':{script:1,kind:'gift',id:'rare-candy',name:'Depot Agent',evidence:'Native house script identifies the Depot Agent and lost-and-found reward; reviewed first-gift reference is not independently MMO-verified.'}
  }
 };
 function rolesFor(name,route){
  const out={};for(const [key,role] of Object.entries(Object.hasOwn(roleRegistry,name)?roleRegistry[name]:{})){
   if(role.kind==='gift'&&!(route.items||[]).some(i=>i.id===role.id&&i.kind==='gift'))continue;
   if(role.kind==='trade'&&!(route.exchangeReferences||[]).some(t=>t.id===role.id))continue;
   if(role.kind==='shop'&&!(route.shopReferences||[]).some(s=>s.floor===role.floor&&(!role.shopName||s.name===role.shopName)))continue;
   out[key]=role;
  }return out
 }

// Area-level interactions: deliberately not sprite links or navigation coordinates.
const nacreneSource='https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480302';
const areaInteractions={
 'unova:route-15':[
  {id:'interaction:unova:route-15:trailer-trade',name:'Trailer trader (Ditto request)',location:'Trailer on Route 15',kind:'Pokémon trade reference',role:'A PokeMMO walkthrough lists Klang for Ditto; the area wiki lists Rotom instead. Check the offered Pokémon in game before trading. Neither is confirmed here as a wild encounter.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648'}
 ],
 'unova:nacrene-city':[
  {id:'interaction:unova:nacrene-city:lenora-story-stone',name:'Lenora (story stone)',location:'Nacrene Museum after the Relic Castle story visit',kind:'Story gift',role:'Return to the museum after the Relic Castle story event. Sources disagree on the identity of the story stone; check the in-game dialogue.',itemIds:[],source:'https://www.pikammo.fr/Pokemmo/en/locations/nacrene-city'},
  {id:'interaction:unova:nacrene-city:fossil-restorer',name:'Museum fossil restorer',location:'Nacrene Museum reception',kind:'Fossil restoration',role:'Bring a Pokémon fossil to the museum scientist to revive it. A Plume Fossil becomes Archen.',itemIds:[],source:'https://www.pikammo.fr/Pokemmo/en/items/plume-fossil'},
  {id:'interaction:unova:nacrene-city:cheren-chesto',name:'Cheren (Chesto Berry)',location:'First arrival in Nacrene City, by the Pokémon Center',kind:'Story gift',role:'Follow Cheren on your first arrival for the Chesto Berry gift.',itemIds:['chesto'],source:'https://www.pikammo.fr/Pokemmo/en/locations/nacrene-city'},
  {id:'interaction:unova:nacrene-city:starter-item-choice',name:'Starter-item giver',location:'Westernmost house in Nacrene City',kind:'Choice gift',role:'Choose one answer: Snivy for Miracle Seed, Oshawott for Mystic Water, or Tepig for Charcoal.',itemIds:['seed','water','charcoal'],source:'https://www.pikammo.fr/Pokemmo/en/locations/nacrene-city'},
  {id:'interaction:unova:nacrene-city:bianca-dowsing',name:'Bianca (Dowsing MCHN)',location:'Nacrene City after the Basic Badge',kind:'Story gift',role:'Meet Bianca after defeating Lenora to receive the Dowsing MCHN for finding hidden items.',itemIds:['dowsing'],source:'https://www.pikammo.fr/Pokemmo/en/locations/nacrene-city'},
  {id:'interaction:unova:nacrene-city:dye',name:'Dye',location:'Southeastern house, Nacrene City',kind:'Pokémon trade',role:'PokeMMO walkthroughs disagree on whether Dye asks for Cottonee or Petilil. Check which Pokémon she requests and what she offers before trading.',itemIds:[],source:nacreneSource},
  {id:'interaction:unova:nacrene-city:cafe-waitress',name:'Café Warehouse waitress',location:'Café Warehouse, Nacrene City',kind:'Gift',role:'Soda Pop; Wednesday is listed, but reset timing is not verified.',itemIds:['soda'],source:'https://www.pikammo.fr/Pokemmo/en/locations/nacrene-city'}
 ],
 'unova:icirrus-city':[
  {id:'interaction:unova:icirrus-city:brycen-frost-breath',name:'Brycen (Frost Breath)',location:'Icirrus City Gym',kind:'Story battle reward',role:'Win the story Gym battle against Brycen to receive TM Frost Breath.',itemIds:['gym-frost-breath'],source:'https://seviichamp.blogspot.com/2017/11/pokemmo-guide-unova-locations-items-and_5.html'},
  {id:'interaction:unova:icirrus-city:brick-break-giver',name:'Pokémon Center TM giver',location:'Inside Icirrus Pokémon Center',kind:'Gift',role:'Talk to the older woman to receive TM Brick Break.',itemIds:['brick'],source:'https://www.pikammo.fr/Pokemmo/en/locations/icirrus-city'},
  {id:'interaction:unova:icirrus-city:rage-candy-bar-giver',name:'Former Team Rocket member’s wife',location:'Former Team Rocket member’s house',kind:'Seasonal gift',role:'Talk to her in winter for a RageCandyBar.',itemIds:['rage'],source:'https://www.pikammo.fr/Pokemmo/en/locations/icirrus-city'},
  {id:'interaction:unova:icirrus-city:fan-club-chairman',name:'Pokémon Fan Club chairman',location:'Pokémon Fan Club, northwest of the Pokémon Center',kind:'Show a Pokémon',role:'Show a Pokémon that has gained levels since you met it: 25–49 for Exp. Share, 50–98 for Cleanse Tag, or 99 for King’s Rock.',itemIds:['exp','cleanse','king'],source:'https://www.pikammo.fr/Pokemmo/en/locations/icirrus-city'}
 ],
 'unova:opelucid-city':[
  {id:'interaction:unova:opelucid-city:bach',name:'Bach',location:'Second floor of the building east of Drayden’s house',kind:'Show a Pokémon',role:'Show a Pokémon that knows Charge to receive a Cell Battery.',itemIds:['battery'],source:'https://www.pikammo.fr/Pokemmo/en/items/cell-battery'},
  {id:'interaction:unova:opelucid-city:drayden-house-linebacker',name:'Linebacker',location:'Drayden’s house, second floor',kind:'Gift',role:'Talk to him to receive a Float Stone.',itemIds:['float'],source:'https://www.pikammo.fr/Pokemmo/en/items/float-stone'},
  {id:'interaction:unova:opelucid-city:drayden-house-ring-target-giver',name:'Woman in Drayden’s house',location:'Drayden’s house, second floor',kind:'Gift',role:'Talk to her and answer Yes to receive a Ring Target.',itemIds:['ring'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726'},
  {id:'interaction:unova:opelucid-city:destiny-knot-giver',name:'Destiny Knot giver',location:'Building between the Gym and Battle House',kind:'Gift',role:'Talk to the woman to receive a Destiny Knot.',itemIds:['knot'],source:'https://pokemmo.fandom.com/wiki/Opelucid_City'},
  {id:'interaction:unova:opelucid-city:juniper',name:'Professor Juniper',location:'Outside Opelucid Gym after winning the Legend Badge',kind:'Story gift',role:'After your story Gym win, exit the Gym to receive the Master Ball.',itemIds:['master'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726'}
 ],
 'unova:route-6':[
  {id:'interaction:unova:route-6:shiny-stone-giver',name:'Child in the healing house',location:'House north of the Season Research Lab',kind:'Gift',role:'Talk to the child to receive a Shiny Stone.',itemIds:['shiny'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132'},
  {id:'interaction:unova:route-6:house-healer',name:'Healer in the Route 6 house',location:'Same house as the Shiny Stone giver',kind:'Party healing',role:'Talk to the other person in the house to heal your party before Chargestone Cave.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726'}
 ],
 'unova:route-10':[
  {id:'interaction:unova:route-10:veteran-dusk-stone',name:'Veteran (Dusk Stone)',location:'Along the Route 10 path beyond the bridge south of the dark grass',kind:'Gift',role:'Speak to the Veteran to receive a Dusk Stone.',itemIds:['dusk-stone'],source:'https://pokemmo.fandom.com/wiki/Unova_Route_10'}
 ],
 'unova:undella-town':[
  {id:'interaction:unova:undella-town:summer-munchlax-trader',name:'Summer trader (Munchlax)',location:'Small house on the west side of Undella Town',kind:'Seasonal Pokémon trade',role:'During in-game summer, the man in orange is listed as offering Munchlax for Cinccino.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648'},
  {id:'interaction:unova:undella-town:cynthia-seasonal-battle',name:'Cynthia (seasonal battle)',location:'Villa in Undella Town',kind:'Seasonal battle',role:'Look for Cynthia during in-game spring and summer in the postgame. This reference does not establish live availability, cooldown, or rewards.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/132256-the-cynthia-undella-town-battle-guide/'},
  {id:'interaction:unova:undella-town:relic-item-buyer',name:'Relic item buyer',location:'The Riches’ villa',kind:'Sells to NPC',role:'The man dressed as a Black Belt is listed as a buyer of relic items from the Abyssal Ruins. Check his offer in game.',itemIds:[],source:'https://pokemmo.fandom.com/wiki/Undella_Town'},
  {id:'interaction:unova:undella-town:dive-giver',name:'Dive giver',location:'Outside Cynthia’s villa',kind:'Gift',role:'Talk to the girl in front of the house to receive HM Dive.',itemIds:['dive'],source:'https://www.pikammo.fr/Pokemmo/en/items/hm-dive'}
 ],
 'unova:nimbasa-city':[
  {id:'interaction:unova:nimbasa-city:bp-exchange',name:'Battle Point exchange clerk',location:'Gear Station, inside the Battle Subway platform rooms',kind:'Battle Point shop',role:'Spend BP on exchange items such as White Herb. Check the clerk for available items and prices.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/161505-how-to-farm-pp-max/'},
  {id:'interaction:unova:nimbasa-city:anville-train',name:'Anville train service',location:'Brown line in Gear Station',kind:'Train travel',role:'Take the brown-line train from Gear Station to Anville Town; this trip does not require a Battle Subway match.',itemIds:[],source:'https://pokemmo.fandom.com/wiki/Anville_Town'},
  {id:'interaction:unova:nimbasa-city:elesa-volt-switch',name:'Elesa (Volt Switch)',location:'Nimbasa City Gym',kind:'Story battle reward',role:'Win the story Gym battle against Elesa to receive TM Volt Switch.',itemIds:['volt'],source:'https://forums.pokemmo.com/index.php?/topic/56005-updated-all-tm-and-hm-locations-for-all-regions/'},
  {id:'interaction:unova:nimbasa-city:day-care-man-bike',name:'Day-Care Man (Bicycle)',location:'Nimbasa City entrance',kind:'Story gift',role:'Defeat Team Plasma at the entrance to receive the Bicycle from the Day-Care Man.',itemIds:['bike'],source:'https://www.pikammo.fr/Pokemmo/en/locations/nimbasa-city'},
  {id:'interaction:unova:nimbasa-city:subway-recorder-giver',name:'Ace Trainer (Vs. Recorder)',location:'Battle Subway entrance',kind:'Gift',role:'Talk to the Ace Trainer exiting the Battle Subway for the Vs. Recorder.',itemIds:['recorder'],source:'https://www.pikammo.fr/Pokemmo/en/locations/nimbasa-city'},
  {id:'interaction:unova:nimbasa-city:sun-stone-giver',name:'Ace Trainer (Sun Stone)',location:'Building north of the Pokémon Center',kind:'Gift',role:'Speak to the Ace Trainer to receive a Sun Stone.',itemIds:['sun'],source:'https://www.pikammo.fr/Pokemmo/en/locations/nimbasa-city'},
  {id:'interaction:unova:nimbasa-city:macho-brace-giver',name:'East gate Macho Brace giver',location:'Nimbasa’s eastern gate toward Route 16',kind:'Gift',role:'Speak to the man in the east gate to receive a Macho Brace.',itemIds:['macho'],source:'https://www.pikammo.fr/Pokemmo/en/locations/nimbasa-city'},
  {id:'interaction:unova:nimbasa-city:strength-giver',name:'Ace Trainer (Strength)',location:'Northwest residential building',kind:'Gift',role:'Talk to the Ace Trainer to receive HM Strength.',itemIds:['strength'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'},
  {id:'interaction:unova:nimbasa-city:soothe-bell-giver',name:'Soothe Bell giver',location:'Second floor of the same residence as the Strength giver',kind:'Show a Pokémon',role:'Talk to the woman upstairs for a Soothe Bell; a friendship check is listed.',itemIds:['soothe'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'},
  {id:'interaction:unova:nimbasa-city:echoed-voice-giver',name:'Musical Theater employee',location:'Musical Theater, east of the desk',kind:'Gift',role:'Talk to the employee northeast of the desk to receive TM Echoed Voice.',itemIds:['echo'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'}
 ],
 'unova:castelia-city':[
  {id:'interaction:unova:castelia-city:regional-move-master',name:'Unova Move Master',location:'Castelia Pokémon Center',kind:'Move tutor',role:'Ask the blue-haired regional tutor about eligible moves. Regional tutoring requires eight Unova badges and move-specific items.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/157054-pokemmo-tutor-moves-listing-and-requirements-2nd-edition/'},
  {id:'interaction:unova:castelia-city:move-relearner',name:'Move Relearner and Deleter',location:'Castelia Pokémon Center',kind:'Move services',role:'Use the white-haired NPC to recover eligible level-up moves for Heart Scales or delete a move. The relearner and regional tutor are separate services.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/157054-pokemmo-tutor-moves-listing-and-requirements-2nd-edition/'},
  {id:'interaction:unova:castelia-city:dancer-reward',name:'Fountain dancer (Amulet Coin)',location:'Castelia’s central fountain plaza',kind:'Battle reward',role:'Finish the three Castelia dancer battles, then speak to the dancer by the fountain for the Amulet Coin reward.',itemIds:['amulet'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132'},
  {id:'interaction:unova:castelia-city:port-captain',name:'Port Captain',location:'Castelia City port',kind:'Interregional travel',role:'Speak to the Captain to change regions. For the first region switch, earn four badges in your starting region.',itemIds:[],source:'https://support.pokemmo.com/knowledgebase/article/traveling-system'},
  {id:'interaction:unova:castelia-city:president-geoff',name:'Janitor / President Geoff (Exp. Share)',location:'Battle Company, 55F',kind:'Battle reward',role:'Defeat Geoff in the northeast area of 55F for the Exp. Share.',itemIds:['exp'],source:'https://pokemmo.shoutwiki.com/wiki/Exp._Share'},
  {id:'interaction:unova:castelia-city:cafe-sonata-manager',name:'Café Sonata manager',location:'Café Sonata on Narrow Street',kind:'Gift',role:'Speak to the bartender for a Lemonade gift listed in the walkthrough.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331'},
  {id:'interaction:unova:castelia-city:attract-giver',name:'Schoolgirl (Attract)',location:'Upstairs in the southeastern building on the street toward Route 4',kind:'Gift',role:'Talk to the schoolgirl to receive TM Attract.',itemIds:['attract'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331'}
 ],
 'unova:route-7':[
  {id:'interaction:unova:route-7:emolga-trade',name:'Hiker (Emolga trade)',location:'House on Route 7',kind:'Pokémon trade',role:'Offer Boldore to the Hiker for Emolga. This is an NPC trade, not a wild encounter.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132'},
  {id:'interaction:unova:route-7:charge-beam-giver',name:'Charge Beam giver',location:'Dirt path near the Mistralton City approach',kind:'Gift',role:'Talk to the girl on the path to receive TM Charge Beam.',itemIds:['charge-beam'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331'},
  {id:'interaction:unova:route-7:house-healer',name:'Healer in the Route 7 house',location:'Inside the house on Route 7',kind:'Party healing',role:'Speak to the woman inside to heal your Pokémon on the way to Twist Mountain.',itemIds:[],source:'https://pokemmo.fandom.com/wiki/Unova_Route_7'}
 ],
 'unova:driftveil-city':[
  {id:'interaction:unova:driftveil-city:milk-seller',name:'Moomoo Milk vendor',location:'Driftveil Market',kind:'Shop',role:'Buy Moomoo Milk at the market. Check the counter for current prices.',itemIds:[],source:'https://simplybred.blogspot.com/2017/11/pokemmo-guide-unova-locations-items-and.html'},
  {id:'interaction:unova:driftveil-city:repeat-ball-giver',name:'Pokémon Center Repeat Ball giver',location:'Upper floor of the Driftveil Pokémon Center',kind:'Gift',role:'Speak to the girl upstairs for the Repeat Ball gift.',itemIds:['repeat'],source:'https://pokemmo.fandom.com/wiki/Driftveil_City'},
  {id:'interaction:unova:driftveil-city:bianca-fly',name:'Bianca (Fly)',location:'Driftveil City story encounter',kind:'Battle reward',role:'Defeat Bianca in the story battle to receive HM Fly.',itemIds:['fly'],source:'https://pokemmo.fandom.com/wiki/Driftveil_City'}
 ],
 'unova:chargestone-cave':[
  {id:'interaction:unova:chargestone-cave:bronius',name:'Bronius (Rock Polish)',location:'Lowest level of Chargestone Cave',kind:'Post-story battle reward',role:'Find Bronius after the main story, then defeat the Team Plasma grunts to receive TM Rock Polish.',itemIds:['rock-polish'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480302'},
  {id:'interaction:unova:chargestone-cave:juniper',name:'Professor Juniper (Lucky Egg)',location:'Chargestone Cave entrance floor',kind:'Story gift',role:'Meet Professor Juniper near the entrance during the story for a small Lucky Egg.',itemIds:['lucky-egg'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'},
  {id:'interaction:unova:chargestone-cave:nugget-brothers',name:'Nugget Brothers',location:'Chargestone Cave B1F',kind:'Gift',role:'Speak to the twins for the Nugget gifts.',itemIds:['nugget'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'}
 ],
 'unova:tubeline-bridge':[
  {id:'interaction:unova:tubeline-bridge:flame-charge-giver',name:'Running Battle Girl',location:'Tubeline Bridge',kind:'Gift',role:'Talk to the running Battle Girl for TM Flame Charge.',itemIds:['flame'],source:'https://forums.pokemmo.com/index.php?/topic/56005-updated-all-tm-and-hm-locations-for-all-regions/'}
 ],
 'unova:route-18':[
  {id:'interaction:unova:route-18:larvesta-egg-giver',name:'Ranger (Larvesta Egg)',location:'House on Route 18',kind:'Pokémon gift',role:'Talk to the Ranger inside for the gift egg, then hatch it to obtain Larvesta. The gift is separate from wild encounters.',itemIds:['larvesta-egg'],source:'https://pokemmo.fandom.com/wiki/Unova_Route_18'},
  {id:'interaction:unova:route-18:rood',name:'Rood',location:'Southwestern part of Route 18',kind:'Post-story gift',role:'Find Rood after the story for TM Double Team.',itemIds:['double-team'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331'}
 ],
 'unova:pinwheel-forest':[
  {id:'interaction:unova:pinwheel-forest:rock-smash-giver',name:'Rock Smash giver',location:'Pinwheel Forest approach from Nacrene City',kind:'Gift',role:'Speak to the girl in red for Rock Smash.',itemIds:['smash'],source:'https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945'},
  {id:'interaction:unova:pinwheel-forest:nurse-healer',name:'Nurse Shery (healing)',location:'Near the forest entrance',kind:'Party healing',role:'Return to Nurse Shery for healing after defeating her in battle.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480302'},
  {id:'interaction:unova:pinwheel-forest:lenora-moon-stone',name:'Lenora (Moon Stone)',location:'Pinwheel Forest story event',kind:'Story gift',role:'Return the Dragon Skull after the Team Plasma encounter to receive a Moon Stone.',itemIds:['moon'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480302'}
 ],
 'unova:relic-castle':[
  {id:'interaction:unova:relic-castle:fossil-backpacker',name:'Backpacker (fossil choice)',location:'Relic Castle first floor, before the stairs',kind:'Choice gift',role:'Choose one fossil: Cover Fossil or Plume Fossil. You do not receive both.',itemIds:['cover-fossil-1','plume-fossil-2'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'},
  {id:'interaction:unova:relic-castle:ryoku',name:'Ryoku (Nasty Plot)',location:'Lower Relic Castle, near the chamber south of Volcarona',kind:'Post-story gift',role:'Speak to Ryoku during the post-story sage search for TM Nasty Plot.',itemIds:['tm-nasty-plot-12'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'}
 ],
 'unova:route-8':[
  {id:'interaction:unova:route-8:bianca-full-restore',name:'Bianca (Full Restore)',location:'Route 8 story encounter before Tubeline Bridge',kind:'Battle reward',role:'Win the Route 8 story battle against Bianca to receive the Full Restore gift.',itemIds:['restore'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'}
 ],
 'unova:village-bridge':[
  {id:'interaction:unova:village-bridge:baker-chris',name:'Baker Chris',location:'Village Bridge restaurant',kind:'Minigame reward',role:'Defeat Baker Chris, then serve the customers their requested orders for a Lum Berry.',itemIds:['lum-berry'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1506905'},
  {id:'interaction:unova:village-bridge:fish-request',name:'Fisherman (Dive Balls)',location:'Village Bridge',kind:'Show a Pokémon',role:'Ask which fish Pokémon he wants, then catch that species and show it to him for Dive Balls.',itemIds:['dive-ball'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1506905'}
 ],
 'unova:skyarrow-bridge':[
  {id:'interaction:unova:skyarrow-bridge:quick-claw-hiker',name:'Hiker (Quick Claw)',location:'Pinwheel Forest-side gate before Skyarrow Bridge',kind:'Gift',role:'Talk to the Hiker inside the gate for a Quick Claw.',itemIds:['quick-claw'],source:'https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html'}
 ],
 'unova:cold-storage':[
  {id:'interaction:unova:cold-storage:helmet-worker',name:'Worker (Rocky Helmet)',location:'Cold Storage, between the buildings',kind:'Gift',role:'Speak to the worker wearing an orange helmet for a Rocky Helmet.',itemIds:['helmet'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726'},
  {id:'interaction:unova:cold-storage:zinzolin',name:'Zinzolin (Hone Claws)',location:'Cargo area in Cold Storage',kind:'Post-story gift',role:'Find Zinzolin in Cold Storage during the post-story sage search to receive TM Hone Claws.',itemIds:['hone'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480302'}
 ],
 'unova:route-14':[
  {id:'interaction:unova:route-14:giallo',name:'Giallo (Bulk Up)',location:'Route 14 waterfalls',kind:'Post-story gift',role:'Bring Surf and Waterfall to reach Giallo during the post-story sage search for TM Bulk Up.',itemIds:['bulk-up'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480302'}
 ],
 'unova:dreamyard':[
  {id:'interaction:unova:dreamyard:gorm',name:'Gorm (Swords Dance)',location:'Dreamyard, south of the eastern stairs',kind:'Post-story gift',role:'Find Gorm in the post-story sage search to receive TM Swords Dance.',itemIds:['gorm-swords'],source:'https://forums.pokemmo.com/index.php?/topic/56005-updated-all-tm-and-hm-locations-for-all-regions/'}
 ],
 'unova:route-3':[
  {id:'interaction:unova:route-3:nursery-healer',name:'Nursery healer',location:'Inside the school building along Route 3',kind:'Party healing',role:'Speak to the Nursery Aide inside the school to heal your Pokémon.',itemIds:[],source:'https://pokemmo.fandom.com/wiki/Unova_Route_3'},
  {id:'interaction:unova:route-3:heal-ball-giver',name:'Child (Heal Ball gift)',location:'Route 3, after the Wellspring Cave story encounter',kind:'Story gift',role:'Talk to the child after defeating the Team Plasma grunts in Wellspring Cave for the Heal Ball gift.',itemIds:[],source:'https://pokemmo.fandom.com/wiki/Unova_Route_3'},
  {id:'interaction:unova:route-3:breeder',name:'Day-Care breeder',location:'At the Route 3 Day Care',kind:'Pokémon breeding',role:'The Unova breeder returns after you rescue the Day-Care Man from Team Plasma in Nimbasa. In PokeMMO, breeding exchanges both parents for the egg.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/142087-my-breeding-guide-revised-nov-2022/'},
  {id:'interaction:unova:route-3:brace-shop',name:'Breeding item seller',location:'Inside the Route 3 Day Care',kind:'Shop',role:'Buy stat-specific Power items to guarantee which parent passes the corresponding IV. Check current prices in game.',itemIds:[],source:'https://pokemmo.fandom.com/wiki/Breeding'}
 ],
 'unova:anville-town':[
  {id:'interaction:unova:anville-town:gear-station-train',name:'Gear Station train service',location:'Anville Town rail platform',kind:'Train travel',role:'Use the Anville train service to return to Gear Station in Nimbasa City.',itemIds:[],source:'https://pokemmo.fandom.com/wiki/Anville_Town'}
 ],
 'unova:n-s-castle':[
  {id:'interaction:unova:n-s-castle:anthemia-healing',name:'Pink-haired party healer',location:'Room off the castle staircase hallway',kind:'Party healing',role:'Speak to the woman with pink hair to heal your party before the finale.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132'},
  {id:'interaction:unova:n-s-castle:ultra-ball-grunt',name:'Team Plasma Grunt (Ultra Ball)',location:'Third floor, west room',kind:'Gift',role:'Speak to the Grunt in the west room for the Ultra Ball gift.',itemIds:['ultra-ball-3f'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132'}
 ],
 'unova:pokemon-league':[
  {id:'interaction:unova:pokemon-league:castle-return-grunt',name:'Team Plasma Grunt (return to N’s Castle)',location:'Pokémon Center near the Elite Four entrance',kind:'Story travel',role:'Speak to this Grunt to return to N’s Castle if you left it or lost the Zekrom battle.',itemIds:[],source:'https://support.pokemmo.com/knowledgebase/article/catching-zekrom'}
 ],
 'unova:dragonspiral-tower':[
  {id:'interaction:unova:dragonspiral-tower:cedric-gateau',name:'Cedric Juniper (Old Gateau)',location:'Approach to Dragonspiral Tower',kind:'Story gift',role:'Speak to Cedric Juniper on the tower approach during the story for an Old Gateau.',itemIds:['gateau'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/'}
 ],
 'unova:marvelous-bridge':[
  {id:'interaction:unova:marvelous-bridge:shadow-triad',name:'Shadow Triad (three Orbs)',location:'Marvelous Bridge during its first crossing encounter',kind:'Story gift',role:'The Shadow Triad encounter is listed as giving Adamant, Lustrous, and Griseous Orbs.',itemIds:['adamant-orb','lustrous-orb','griseous-orb'],source:'https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html'},
  {id:'interaction:unova:marvelous-bridge:patrat-shuffle',name:'Patrat shuffle host',location:'Marvelous Bridge',kind:'Minigame reward',role:'Pick the Patrat hiding the mushroom to win a Big Mushroom. The Village Bridge dialogue prerequisite is not verified in PokeMMO.',itemIds:['big-mushroom'],source:'https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html'}
 ],
 'unova:route-4':[
  {id:'interaction:unova:route-4:dig-giver',name:'Rest house NPC (Dig)',location:'Route 4 healing house',kind:'Gift',role:'Talk to the NPC inside the healing house for TM Dig.',itemIds:[],source:'https://seviichamp.blogspot.com/2017/11/pokemmo-farm-guide-unova-locations-items-and_5.html'}
 ],
 'unova:route-13':[
  {id:'interaction:unova:route-13:plate-giver',name:'Veteran (Splash Plate and Draco Plate)',location:'House on Route 13 reached by Surf',kind:'Gift',role:'Speak to the Veteran inside the house for the two Plate gifts.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648'},
  {id:'interaction:unova:route-13:wingull-letter-quest',name:'Wingull’s letter request',location:'Route 13 bridge area',kind:'Side quest',role:'Collect the three missing Grams and return to Wingull and its nearby handler. Community sources disagree on the TM reward.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648'},
  {id:'interaction:unova:route-13:treasure-hunter',name:'Treasure hunter',location:'Route 13, along the side path near the fisherman',kind:'Random gift',role:'Talk to the man in black for a random item. The PokeMMO guide reports a one-time reward, not the original game’s daily gift.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/page/2/'}
 ],
 'unova:lacunosa-town':[
  {id:'interaction:unova:lacunosa-town:shaymin-request',name:'Gracidea giver',location:'Inside the Lacunosa Pokémon Center',kind:'Show a Pokémon',role:'The PokeMMO walkthrough lists a Gracidea gift for visiting with Shaymin in the lead slot. Current availability is not independently confirmed.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1506905'}
 ],
 'unova:striaton-city':[
  {id:'interaction:unova:striaton-city:three-leader-rematch',name:'Striaton’s three Gym Leader rematches',location:'Striaton City Gym',kind:'Rematch rules',role:'After clearing Unova’s Elite Four, the three Striaton leaders count as separate trainers for rematches. Check each leader individually.',itemIds:[],source:'https://support.pokemmo.com/knowledgebase/article/trainer-and-gym-leader-rematches'}
 ],
 'unova:mistralton-city':[
  {id:'interaction:unova:mistralton-city:aerial-ace-youngster',name:'Youngster (Aerial Ace hint)',location:'House north of Mistralton Pokémon Center',kind:'Treasure hint',role:'After beating Skyla, agree to find the Youngster’s treasure, then look at the south end of the runway for TM Aerial Ace.',itemIds:[],source:'https://www.pikammo.fr/Pokemmo/en/items/tm-aerial-ace'},
  {id:'interaction:unova:mistralton-city:hidden-power-check',name:'Hidden Power checker',location:'Inside the Mistralton Pokémon Center, near the nurse',kind:'Pokémon appraisal',role:'Show your Pokémon to the NPC listed as checking the type of its Hidden Power.',itemIds:[],source:'https://pokemmo.fandom.com/wiki/Mistralton_City'},
  {id:'interaction:unova:mistralton-city:skyla-acrobatics',name:'Skyla (Acrobatics)',location:'Mistralton City Gym',kind:'Story battle reward',role:'Win the story Gym battle against Skyla to receive TM Acrobatics.',itemIds:[],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331'},
  {id:'interaction:unova:mistralton-city:weather-tm-shop',name:'Weather TM clerk',location:'Pokémon Center Poké Mart counter',kind:'Shop',role:'This counter is listed as selling weather TMs, including Sunny Day and Rain Dance. Check current prices in game.',itemIds:[],source:'https://pokemmo.fandom.com/wiki/Mistralton_City'},
  {id:'interaction:unova:mistralton-city:cargo-service-greeter',name:'Cargo Service greeter',location:'Cargo Service building northwest of the Pokémon Center',kind:'Gift',role:'Speak to the woman in black to receive Sharp Beak.',itemIds:['sharp-beak'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132'}
 ]
};
// Enrich bundled records by stable ID without adding a second card for the same NPC.
const areaInteractionDetails=Object.fromEntries([
  {id:'interaction:unova:driftveil-city:basculin-trader',name:'Basculin trader',location:'House southeast of the Driftveil Pokémon Center',kind:'Pokémon trade',role:'Offer Minccino to the NPC in orange for a red-striped Basculin. This is an NPC trade, not a wild encounter.',itemIds:['sitrus'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1631132'},
  {"id":"interaction:unova:striaton-city:southeast-npc","name":"NPC in southeastern building","location":"NPC in southeastern building","kind":"Gift / reward reference","role":"Talk to the NPC in the southeastern building for a Great Ball.","itemIds":["great-ball"],"source":"https://pokemmo.shoutwiki.com/wiki/Striaton_City","verification":"Structured from existing reviewed item references; current game behavior, giver identity where unspecified, and exact tiles not independently established."},
  {"id":"interaction:unova:striaton-city:roughneck","name":"Roughneck","location":"Roughneck in far eastern alley","kind":"Gift / reward reference","role":"Speak to the Roughneck in the narrow eastern alley for a Dusk Ball.","itemIds":["alley-dusk-ball"],"source":"https://pokemmo.shoutwiki.com/wiki/Striaton_City","verification":"Structured from existing reviewed item references; current game behavior, giver identity where unspecified, and exact tiles not independently established."},
  {"id":"interaction:unova:striaton-city:schoolboy","name":"Schoolboy","location":"Schoolboy quiz, northeast area","kind":"Gift / reward reference","role":"Answer the quiz correctly for a Full Heal. The walkthrough lists Yes, Antidote, then Awakening.","itemIds":["school-full-heal"],"source":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html","verification":"Structured from existing reviewed item references; current game behavior, giver identity where unspecified, and exact tiles not independently established."},
  {"id":"interaction:unova:striaton-city:cheren","name":"Cheren","location":"Trainer school, after Cheren battle","kind":"Gift / reward reference","role":"Defeat Cheren at the Trainers’ School for three Oran Berries.","itemIds":["cheren-oran"],"source":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html","verification":"Structured from existing reviewed item references; current game behavior, giver identity where unspecified, and exact tiles not independently established."},
  {"id":"interaction:unova:striaton-city:gym-guide","name":"Gym guide","location":"Gym guide","kind":"Gift / reward reference","role":"Talk to the guide inside the Gym for Fresh Water.","itemIds":["gym-water"],"source":"https://pokemmo.shoutwiki.com/wiki/Striaton_City","verification":"Structured from existing reviewed item references; current game behavior, giver identity where unspecified, and exact tiles not independently established."},
  {"id":"interaction:unova:striaton-city:fisherman","name":"Fisherman","location":"Fisherman west of Route 3 exit","kind":"Gift / reward reference","role":"Use Surf to reach the fisherman west of the Route 3 gate and speak to him for a Big Pearl.","itemIds":["route3-pearl"],"source":"https://pokemmo.shoutwiki.com/wiki/Striaton_City","verification":"Structured from existing reviewed item references; current game behavior, giver identity where unspecified, and exact tiles not independently established."},
  {"id":"interaction:unova:driftveil-city:move-lover","name":"Move lover","location":"House north of market","kind":"Repeatable gift","role":"Show a Pokémon that knows the requested TM move for a Heart Scale. Listed as daily; the reset time is unverified.","itemIds":["heart-daily"],"source":"https://pikammo.fr/Pokemmo/en/locations/driftveil-city","verification":"Community reference; current gameplay and exact tile unverified"},
  {"id":"interaction:unova:driftveil-city:expert-belt-npc","name":"Market NPC (Expert Belt)","location":"Market","kind":"Gift","role":"Show the market NPC a Pokémon level 30 or higher to receive an Expert Belt.","itemIds":["expert"],"source":"https://pikammo.fr/Pokemmo/en/locations/driftveil-city","verification":"Community reference; current gameplay and exact tile unverified"},
  {"id":"interaction:unova:driftveil-city:shell-bell-npc","name":"NPC (Shell Bell)","location":"House southeast of Pokémon Center","kind":"Collection reward","role":"Speak to the man in the house southeast of the Pokémon Center after seeing more than 50 Pokémon for a Shell Bell.","itemIds":["shell"],"source":"https://pikammo.fr/Pokemmo/en/locations/driftveil-city","verification":"Community reference; current gameplay and exact tile unverified"},
  {"id":"interaction:unova:twist-mountain:alder","name":"Champion Alder","location":"After Cheren encounter","kind":"Gift","role":"After defeating Cheren on the approach to Twist Mountain, speak to Alder for HM Surf.","itemIds":["surf"],"source":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331","verification":"Community reference; current gameplay and exact tile unverified"},
  {"id":"interaction:unova:route-8:facade-parasol-lady","name":"Parasol Lady (TM gift)","location":"Midway through route","kind":"Gift","role":"Talk to the Parasol Lady near the fisherman midway through Route 8 for TM Facade.","itemIds":["facade"],"source":"https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html","verification":"Community reference; current gameplay and exact tile unverified"},
  {"id":"interaction:unova:nuvema-town:juniper","name":"Professor Juniper","location":"Juniper Pokémon Lab","kind":"Starter / Pokédex rewards","role":"Gives the Pokédex and offers starter nicknaming. Later, show Unova Pokédex progress for False Swipe, Protect, and Hidden Power. Published guides disagree on some seen-count thresholds; confirm them in the lab.","itemIds":["dex","false-swipe","protect","hidden-power"],"source":"https://www.pikammo.fr/Pokemmo/en/locations/nuvema-town","verification":"Community reference; current gameplay and exact tile unverified"},
  {id:'interaction:unova:route-1:juniper',name:'Professor Juniper (Poké Balls)',location:'Route 1 catching tutorial',kind:'Story gift',role:'Follow Professor Juniper’s catching tutorial for five Poké Balls.',itemIds:['juniper-pokeball'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648'},
  {id:'interaction:unova:route-1:grass-npc',name:'Route 1 Potion giver',location:'Route 1 grass',kind:'Gift',role:'Talk to the girl in the grass for a Potion.',itemIds:['npc-potion'],source:'https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=2245648'},
  {id:'interaction:unova:castelia-city:thumb-scientist',name:'Thumb Pier scientist',location:'Thumb Pier',kind:'Choice gift',role:'Talk to the scientist for one Leaf, Fire, or Water Stone. References differ on whether the answer or the earlier monkey gift determines the stone.',itemIds:['stone-leaf','stone-fire','stone-water'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331'},
  {id:'interaction:unova:castelia-city:battle-clerk',name:'Battle Company clerk',location:'Battle Company, 47F',kind:'Gift',role:'Talk to the clerk for Quick Balls and Timer Balls.',itemIds:['quick','timer'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331'},
  {id:'interaction:unova:castelia-city:battle-scientist',name:'Battle Company scientist',location:'Battle Company, 47F',kind:'Gift',role:'Talk to the scientist for a Scope Lens.',itemIds:['scope'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331'},
  {id:'interaction:unova:castelia-city:rest-hiker',name:'Castelia Street hiker',location:'Western building across from Game Freak, 11F',kind:'Gift',role:'Talk to the hiker for TM Rest.',itemIds:['rest'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331'},
  {id:'interaction:unova:castelia-city:flash-npc',name:'Narrow Street Flash giver',location:'Near the dumpster on Narrow Street',kind:'Gift',role:'Walk down Narrow Street and speak to the man near the dumpster to receive Flash.',itemIds:['flash'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331'},
  {id:'interaction:unova:castelia-city:eviolite-scientist',name:'Eviolite scientist',location:'Northeastern building, 1F',kind:'Show Pokédex progress',role:'The reference lists Eviolite after registering at least 25 species as seen; check the scientist in game if the gift does not trigger.',itemIds:['eviolite'],source:'https://www.pikammo.fr/Pokemmo/en/locations/castelia-city'},
  {id:'interaction:unova:route-4:juniper',name:'Professor Juniper (Ultra Balls)',location:'North gate toward Nimbasa City',kind:'Story gift',role:'Meet Professor Juniper at the north gate for Ultra Balls.',itemIds:['ultra'],source:'https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331'},
  {id:'interaction:unova:striaton-city:fennel',name:'Fennel',location:'Fennel’s lab',kind:'Story gifts',role:'After the first Gym win, speak to Fennel for Cut. Return after the Dreamyard Munna rescue for the C-Gear.',itemIds:['fennel-cut','fennel-cgear'],source:'https://pokemmo.shoutwiki.com/wiki/Striaton_City'},
  {id:'interaction:unova:striaton-city:amanita',name:'Amanita',location:'Fennel’s lab',kind:'Story gift',role:'After the Dreamyard Munna rescue, speak to Amanita in the lab for the Pal Pad.',itemIds:['amanita-pal-pad'],source:'https://pokemmo.shoutwiki.com/wiki/Striaton_City'},
  {"id":"interaction:unova:castelia-city:outsider-rewards","name":"Man in black (outsider ID rewards)","location":"Pokémon Center","kind":"Pokédex / collection rewards","role":"Gift milestones by number of distinct outsider trainer IDs: 5 Wide Lens, 10 Everstone, 20 Zoom Lens, 30 Choice Scarf, 40 PP Max, and 50 Master Ball.","itemIds":["outsider-5","outsider-10","outsider-20","outsider-30","outsider-40","outsider-50"],"source":"https://www.pikammo.fr/Pokemmo/en/locations/castelia-city","verification":"Community reference; current gameplay and exact tile unverified"},
  {"id":"interaction:unova:castelia-city:studio-npc","name":"Studio NPC (berry choice)","location":"Studio","kind":"Repeatable gift","role":"Show the requested Pokémon type and pick a Cheri, Chesto, Pecha, Rawst, or Aspear Berry. Sources list a daily gift; reset timing is not verified.","itemIds":["studio-cheri","studio-chesto","studio-pecha","studio-rawst","studio-aspear"],"source":"https://www.pikammo.fr/Pokemmo/en/locations/castelia-city","verification":"Community reference; current gameplay and exact tile unverified"},
  {"id":"interaction:unova:castelia-city:iris","name":"Iris","location":"After Munna rescue","kind":"Story gift","role":"Meet Iris after the Munna rescue for a Yache Berry.","itemIds":["yache"],"source":"https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331","verification":"Community reference; current gameplay and exact tile unverified"},
].map(row=>[row.id,row]));
function reviewedAreaInteractions(route){
 const existing=Array.isArray(route.npcs)?route.npcs:[];
 const ids=new Set(existing.map(n=>n.id));
 const items=new Set((route.items||[]).filter(i=>i.kind==='gift').map(i=>i.id));
 const hydrated=existing.map(n=>{
  const detail=route.region==='Unova'&&Object.hasOwn(areaInteractionDetails,n.id)?areaInteractionDetails[n.id]:null;
  if(!detail||!n.id.startsWith('interaction:'+route.id+':')||!detail.itemIds.every(id=>items.has(id)))return n;
  return {...n,...detail};
 });
 const supplemental=route.region==='Unova'&&Object.hasOwn(areaInteractions,route.id)?areaInteractions[route.id]:[];
 return [...hydrated,...supplemental.filter(n=>!ids.has(n.id)&&n.itemIds.every(id=>items.has(id))).map(n=>({...n,verification:'Source-listed area interaction; exact actor placement and current behavior not independently verified.'}))];
}

function createReferenceIndex(source){
 const start=source.indexOf('const V5Routes=['),end=source.lastIndexOf('];');
 if(start<0||end<start)throw Error('Invalid route references');
 const routes=JSON.parse(source.slice(start+'const V5Routes='.length,end+1));
 const regions=new Set(['Unova','Kanto','Hoenn','Johto','Sinnoh']),byName=new Map();
 for(const route of routes){if(!regions.has(route.region))continue;const key=JSON.stringify([route.region,route.name]);if(byName.has(key))byName.set(key,null);else byName.set(key,route)}
 return (name,region='Unova')=>{
  if(!regions.has(region)||typeof name!=='string')return null;
  const link=region==='Unova'&&Object.hasOwn(links,name)?links[name]:null;
  const route=link?routes.find(r=>r.region==='Unova'&&r.id===link.routeId):byName.get(JSON.stringify([region,region==='Unova'&&name==='Shopping Mall'?'Shopping Mall Nine':name]));
  if(!route)return null;
  const trainers=Array.isArray(route.trainers)?route.trainers:[];
  const matches={};
  for(const [script,id] of Object.entries(link?.trainers||{})){const rows=trainers.filter(t=>t.id===id);if(rows.length===1)matches[script]=id}
  const npcs=reviewedAreaInteractions(route);
  const ids=new Set(npcs.flatMap(n=>n.itemIds||[]));
  return {region:route.region,area:route.name,requestedArea:name,routeId:route.id,source:route.source,trainers,scriptLinks:matches,roleLinks:region==='Unova'?rolesFor(name,route):{},npcs,gifts:(route.items||[]).filter(i=>ids.has(i.id)||i.kind==='gift'),shops:route.shopReferences||[],trades:route.exchangeReferences||[],randomRewards:route.randomRewardPools||[]};
 };
}
module.exports={createReferenceIndex};
