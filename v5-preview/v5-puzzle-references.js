/* Source-linked puzzle reference index; not live position or a tile solver.
 * Official badge changes are distinct from historical community guides. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-puzzle-walkthrough-ui.js'):root.V5PuzzleWalkthroughUI,typeof module==='object'&&module.exports?require('./reference/challenge-reference.json'):typeof V5ChallengeReference!=='undefined'?V5ChallengeReference:null);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5PuzzleReferences=a})(globalThis,function(U,referencePack){
'use strict';
const official='https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/';
const story='https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/';
const unova='https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/';
const johto='https://pokemmo.wiki/guides/pokemmo-johto-walkthrough';
const rerun='https://forums.pokemmo.com/index.php?/topic/145742-gym-guidebeginner-to-veteran-gym-rerun-teams-and-routes/';
const rows=[
 ['kanto:pewter-city','Brock Gym approach',null,'gym'],
 ['kanto:cerulean-city','Misty Gym approach',null,'gym'],
 ['kanto:cinnabar-island','Secret Key and quiz or trainer rooms',null,'gym'],
 ['kanto:viridian-city','Seven-badge gate and directional arrows',null,'gym'],
 ['kanto:celadon-city','Tree barriers','Rainbow'],
 ['kanto:saffron-city','Warp maze','Marsh'],
 ['kanto:fuchsia-city','Hidden walls','Soul'],
 ['hoenn:rustboro-city','Roxanne Gym approach',null,'gym'],
 ['hoenn:petalburg-city','Room sequence','Balance'],
 ['hoenn:lavaridge-town','Floor maze','Heat'],
 ['hoenn:mossdeep-city','Warp maze','Mind'],
 ['hoenn:sootopolis-city','Ice floor','Rain'],
 ['hoenn:fortree-city','Ledge barriers','Feather'],
 ['kanto:vermilion-city','Trash-can switches',null],
 ['unova:mistralton-city','Cannon navigation',null],
 ['unova:icirrus-city','Ice and rotating guides',null],
 ['unova:opelucid-city','Dragon-head switches',null],
 ['johto:mahogany-town','Sliding ice',null],
 ['johto:violet-city','Falkner Gym approach',null,'gym'],
 ['johto:goldenrod-city','Whitney Gym raised walkway',null,'gym'],
 ['johto:goldenrod-tunnel','Underground colored switches',null,'dungeon'],
 ['johto:olivine-city','Lighthouse medicine handoff and Jasmine Gym',null,'gym'],
 ['kanto:silph-co','Warp panels and Card Key',null,'dungeon'],
 ['kanto:rocket-game-corner','Poster, spinner maze and elevator',null,'dungeon'],
 ['kanto:safari-zone','Gold Teeth and Secret House',null,'dungeon'],
 ['johto:ice-path','Ice slides and boulder holes',null,'dungeon'],
 ['johto:team-rocket-hq','Passwords and security traps',null,'dungeon'],
 ['johto:ruins-of-alph','Picture puzzles and chamber walls',null,'dungeon'],
 ['sinnoh:solaceon-ruins','Inscription and stairway maze',null,'dungeon'],
 ['sinnoh:distortion-world','Layout and story implementation need review',null,'dungeon'],
 ['hoenn:granite-cave','Hiker, cave stairs and Steven letter',null,'dungeon'],
 ['hoenn:mt-pyre','Exterior ascent and summit story',null,'dungeon'],
 ['hoenn:fiery-path','Southern entrance and northern exit',null,'dungeon'],
 ['hoenn:meteor-falls','First story scene and Route 115 exit',null,'dungeon'],
 ['hoenn:rusturf-tunnel','Later Rock Smash crossing and Strength receipt',null,'dungeon'],
 ['hoenn:route-112','Mt. Chimney cable car trip',null,'route'],
 ['hoenn:sky-pillar','First-story tower ascent and return',null,'dungeon'],
 ['unova:victory-road','Directed slopes and cave exits',null,'dungeon'],
 ['unova:n-s-castle','Castle ascent, story capture and finale',null,'dungeon'],
 ['kanto:seafoam-islands','Currents and boulder route needs review',null,'dungeon'],
 ["kanto:victory-road","Strength and floor navigation",null,"dungeon"],
 ["johto:victory-road","Floor and ladder navigation",null,"dungeon"],
 ["hoenn:victory-road","Field-move and floor gates",null,"dungeon"],
 ["sinnoh:victory-road","Field-move gates and postgame passage",null,"dungeon"],
 ["johto:bell-tower","Stairs, warps and story prerequisites",null,"dungeon"],
 ["sinnoh:galactic-warehouse","Storage Key and basement access",null,"dungeon"],
 ["sinnoh:team-galactic-hq","Galactic Key, meeting room and laboratory",null,"dungeon"],
 ["johto:whirl-islands","Four entrances and water crossings",null,"dungeon"],
 ["johto:mt-mortar","Multiple entrances and field-move gates",null,"dungeon"],
 ["hoenn:abandoned-ship","Hidden room keys and Dive access",null,"dungeon"],
 ["hoenn:mirage-tower","Intermittent tower and bike crossings",null,"dungeon"],
 ["hoenn:new-mauville","Basement Key and generator switches",null,"dungeon"],
 ["sinnoh:mt-coronet","Summit and northern story gates",null,"dungeon"],
 ["sinnoh:turnback-cave","Foggy room maze",null,"dungeon"],
 ['unova:wellspring-cave','Cheren rescue and cave return',null,'dungeon'],
 ['unova:pinwheel-forest','Dragon Skull chase and bridge gate',null,'dungeon'],
 ["unova:chargestone-cave","Magnetic stone mechanisms",null,"dungeon"],
 ["unova:dragonspiral-tower","Pillars, raised surfaces and ledges",null,"dungeon"],
 ["unova:twist-mountain","Seasonal quarry doorways",null,"dungeon"],
 ["unova:relic-castle","Sand traps and story-dependent maze",null,"dungeon"],
 ["sinnoh:oreburgh-city","Roark mine and Gym approach",null,"gym"],
 ["sinnoh:canalave-city","Gym lifts and moving platforms",null,"gym"],
 ["sinnoh:eterna-city","Gardenia trainer sequence and Galactic building Cut gate",null,"gym"],
 ["sinnoh:hearthome-city","Gym lighting and door choices",null,"gym"],
 ["hoenn:mauville-city","Gym switches and electric dividers",null,"gym"],
 ["johto:blackthorn-city","Rotating platforms and Dragon's Den progression",null,"gym"],
 ["kanto:pokemon-mansion","Statue switches and directed floor drops",null,"dungeon"],
 ["kanto:icefall-cave","Ice puzzles and floor drops",null,"dungeon"],
 ["kanto:rocket-warehouse","Directional floor puzzle and Sapphire",null,"dungeon"],
 ["kanto:pokemon-tower","Silph Scope and ghost story gate",null,"dungeon"],
 ["kanto:viridian-forest","South-to-north forest passage",null,"dungeon"],
 ["kanto:mt-moon","Cave ladders and fossil choice",null,"dungeon"],
 ["kanto:s-s-anne","Ship corridors and captain’s Cut",null,"dungeon"],
 ["kanto:rock-tunnel","Darkness and four-ladder passage",null,"dungeon"],
 ["hoenn:magma-hideout","Magma Emblem, Strength and deepest chamber",null,"dungeon"],
 ["hoenn:aqua-hideout","Submarine theft, warp panels and dock",null,"dungeon"],
 ["hoenn:seafloor-cavern","Strength and Rock Smash puzzles",null,"dungeon"],
 ["hoenn:shoal-cave","Tide-dependent floor access",null,"dungeon"],
 ["hoenn:dewford-town","Gym darkness and trainer-dependent visibility",null,"gym"],
 ["johto:ilex-forest","Farfetch'd and noisy sticks",null,"dungeon"],
 ["johto:goldenrod-radio-tower","Story takeover and floor access",null,"dungeon"],
 ["johto:azalea-town","Kurt story gate and Gym platforms",null,"gym"],
 ["johto:ecruteak-city","Dark gym path and trainer-dependent layout",null,"gym"],
 ["johto:cianwood-city","Waterfall valve and post-gym reward",null,"gym"],
 ["sinnoh:wayward-cave","Hidden entrance and field-move routes",null,"dungeon"],
 ["sinnoh:snowpoint-temple","Ice sliding and basement floors",null,"dungeon"],
 ["sinnoh:snowpoint-city","Gym ice-slide sequence",null,"gym"],
 ["sinnoh:pastoria-city","Gym water-level switches",null,"gym"],
 ["sinnoh:veilstone-city","Gym punching bags and separate Galactic story access",null,"gym"],
 ["sinnoh:sunyshore-city","Lighthouse and Gym colored gears",null,"gym"],
 ["unova:nimbasa-city","Roller coaster gym and Strength gift",null,"gym"],
 ["unova:driftveil-city","Cold Storage story gate and mine lifts",null,"gym"],
 ["unova:nacrene-city","Library clue puzzle",null,"gym"],
 ["unova:castelia-city","Honey-wall floor switches",null,"gym"],
 ["unova:striaton-city","Gym and post-gym Cut gift",null,"gym"]
];
const by=new Map(rows.map(([id,mechanism,badge,type])=>[id,{id,mechanism,badge,type:type||'gym'}]));
// Source facts from the existing reviewed area records, not new tile geometry.
const checkpoints={
 'kanto:silph-co':{source:'https://pokemmo.shoutwiki.com/wiki/Silph_Co.',steps:['On 5F, locate the Card Key in the south corridor.','Look for the rival and Lapras employee on 7F.','A healing NPC is recorded in the southwest of 9F.','Giovanni and the president are on 11F. Finish optional objectives before defeating Giovanni if desired.'],limit:'Exact warp links and mandatory battle order are not verified.'},
 'kanto:rocket-game-corner':{source:'https://pokemmo.shoutwiki.com/wiki/Rocket_Game_Corner',steps:['Defeat the guard on the ground floor and inspect the poster to uncover the entrance.','Locate the grunt who drops the Lift Key.','Use the elevator access to reach the B4F office.','Defeat Giovanni and collect the Silph Scope.'],limit:'Lift Key floor sources conflict; exact spinner tiles and current state are not verified.'},
 'johto:ice-path':{source:'https://pokemmo.shoutwiki.com/wiki/Ice_Path',steps:['Enter from Route 44.','Find HM Waterfall on 1F south of the NPC, beyond the entrance sliding puzzle.','Review the Strength boulder puzzle before descending.','Continue toward Blackthorn City.'],limit:'Exact slide tiles, boulder arrangement and reset behavior are not verified.'},
 'johto:team-rocket-hq':{source:'https://pokemmo.shoutwiki.com/wiki/Team_Rocket_HQ',steps:['Locate the hideout under Just a Souvenir Shop.','Collect the story passwords from the appropriate grunts.','Complete the signal shutdown; check Lance for Whirlpool afterward.'],limit:'Password order and exact trap route are not established.'},
 'johto:ruins-of-alph':{source:'https://pokemmo.shoutwiki.com/wiki/Ruins_of_Alph',steps:['Kabuto chamber: try Escape Rope at the back wall.','Aerodactyl chamber: cross the southern pond and use Flash at the wall.','Ho-Oh chamber: approach via Union Cave basement; interact with the wall after the storyline Ho-Oh defeat.','Omanyte chamber: approach via Union Cave basement boulder; use a Water Stone while facing the wall and select a party Pokemon.'],limit:'These are separate chamber objectives, not a mandatory ordered route; picture assembly and live gates remain unverified.'},
 'sinnoh:solaceon-ruins':{source:'https://pokemmo.shoutwiki.com/wiki/Solaceon_Ruins',steps:['Begin at the entrance inscription.','Use the staircase located in the upper-right part of the room.','Use the staircase in the lower-left part of the next room.','Use the staircase in the upper-right part of the next room.','Use the staircase in the upper-left part of the next room.','Use the staircase in the upper-left part of the next room again.','Use the staircase in the lower-left part of the final room.'],landmarks:['upper-right','lower-left','upper-right','upper-left','upper-left','lower-left'],limit:'These are staircase locations within rooms, not diagonal movement commands. Walk only up, down, left or right. Exact tile steps are not established; the source-listed staircase order is not independently gameplay verified. Other chambers are separate objectives.'},
 'unova:victory-road':{source:'https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Unova)',steps:['Enter from Route 10.','Treat slope slides as one-way crossings.','Proceed toward the upper Pokemon League exit.'],limit:'Exact floor-to-floor routes remain unverified; do not assume a slope has a reverse connection.'},
 "kanto:victory-road":{"source":"https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Kanto)","steps":["Confirm eight Kanto badges before entering from Route 23.","Prepare Strength access for the boulder route.","Follow the reviewed floor connections toward Indigo Plateau."],"limit":"Exact boulder sequence and floor transitions remain unverified."},
 "johto:victory-road":{"source":"https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Johto)","steps":["Confirm eight Johto badges before entering from the League Reception Gate.","On 3F, check left of the second ladder for HM Rock Climb.","Continue toward Indigo Plateau."],"limit":"Exact ladder sequence and required field moves remain unverified."},
 "hoenn:victory-road":{"source":"https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Hoenn)","steps":["Approach from Ever Grande City.","Source lists Surf, Strength, Rock Smash and Waterfall for traversal; Flash is helpful but optional.","Continue toward the northern League exit."],"limit":"Exact crossings and gate order remain unverified."},
 "sinnoh:victory-road":{"source":"https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Sinnoh)","steps":["Approach from Route 223.","Source lists Surf, Strength, Rock Climb, Rock Smash and Waterfall for full navigation.","Continue toward the League for the main story.","Treat Route 224 as a separate postgame objective; the source lists Hall of Fame and seeing the Sinnoh Pokédex as prerequisites."],"limit":"Exact HM requirements by route and the Route 224 gate need gameplay confirmation."},
 "johto:bell-tower":{"source":"https://pokemmo.shoutwiki.com/wiki/Bell_Tower","steps":["Approach from Bellchime Trail.","Check the Kimono Girls story and Clear Bell/Rainbow Wing prerequisites before attempting the summit challenge.","Ho-Oh's two recorded battle phases are one objective."],"limit":"Exact stairs, warp destinations and battle mechanics are not verified."},
 "johto:whirl-islands":{"source":"https://pokemmo.shoutwiki.com/wiki/Whirl_Islands","steps":["Approach the islands from Route 41 using Surf.","Choose the intended island entrance: northwest, northeast, southwest or southeast.","Keep the basement sectors and Lugia's Cave separate."],"limit":"Entrance names describe locations, not diagonal inputs. Internal whirlpool gates and floor routes remain unverified."},
 "johto:mt-mortar":{"source":"https://pokemmo.shoutwiki.com/wiki/Mt._Mortar","steps":["Choose one of the three Route 42 entrances according to your target.","Waterfall and Rock Climb are listed for different pickups; do not assume both are mandatory for every target.","Kiyo's Tyrogue gift is listed after victory."],"limit":"No exact route between entrances, upper floors and basement established."},
 "hoenn:abandoned-ship":{"source":"https://pokemmo.shoutwiki.com/wiki/Abandoned_Ship","steps":["Enter the ship from Route 108 with Surf.","For the submerged locked-room section, prepare Dive access.","Room 3: check the northeast corner for Room 1 Key.","Room 1: check the west half, one tile north of the hole, for Room 4 Key.","Room 4: inspect the west trash can for Room 6 Key.","Access Room 5 through Room 6; check the fourth tile south of the west trash can for Room 2 Key.","Room 2: check the northwest corner for the Scanner."],"limit":"Proposed key dependency order inferred from source-listed item locations; actual locks and passages are unverified. Storage Key in the 2F captain's office is a separate objective."},
 "hoenn:mirage-tower":{"source":"https://pokemmo.shoutwiki.com/wiki/Mirage_Tower","steps":["Check whether the tower is present on Route 111.","Prepare Go-Goggles for the desert and Mach Bike/Rock Smash for the summit.","On 4F choose either the Claw Fossil or Root Fossil, not both."],"limit":"Exact floor path and bike timing are unverified; fossil choices are alternatives."},
 "hoenn:new-mauville":{"source":"https://pokemmo.shoutwiki.com/wiki/New_Mauville","steps":["After the Balance Badge, locate Wattson at the Route 110/118 junction for the Basement Key.","Approach the entrance by Surf from Route 110, east under Cycling Road.","Find the generator and shut it down.","Return to Wattson in Mauville for the source-listed Thunderbolt reward."],"limit":"Exact switch configuration and paths to the five switch-puzzle pickups remain unverified."},
 "sinnoh:mt-coronet":{"source":"https://pokemmo.shoutwiki.com/wiki/Mt._Coronet","steps":["For the southern 1F connection, the source lists Route 207 to Route 208 without HMs.","For the summit, check Surf, Rock Climb and the Galactic HQ story prerequisite before the cave painting.","For the northern Route 211 route, check Rock Smash and Strength; source lists Mars at Lake Verity as a story gate.","Do not treat optional Defog for B1F as a universal mandatory requirement."],"limit":"These are distinct route objectives, not one ordered path. Exact summit and northern connections need verification.","unordered":true},
 "unova:dragonspiral-tower":{"source":"https://pokemmo.shoutwiki.com/wiki/Dragonspiral_Tower","steps":["Check the Freeze Badge story prerequisite before entering from Icirrus City.","Use the recorded floor order from 1F through 7F as a section reference.","On 4F, check the Dragon Fang before the central stairs toward 5F.","After the summit story, the recorded next story destination is Relic Castle."],"limit":"Section-level progression is supported by existing gameplay review; exact tile positions, jumps and stairs are not established."},
 "unova:relic-castle":{"source":"https://pokemmo.shoutwiki.com/wiki/Relic_Castle","steps":["Walk along the outer edges of the sand traps; the source warns that running or crossing the center causes a drop.","Check Dragonspiral Tower story completion for lower-floor access.","The final maze is a separate post-story objective.","Choose only one of the two fossil alternatives on the first floor."],"limit":"Exact trap entry tiles, safe walking routes and current maze gates require verification."},
 "sinnoh:canalave-city":{"source":"https://pokemmo.shoutwiki.com/wiki/Canalave_City","steps":["The gym has four levels of lifts and moving platforms according to the area source.","Check the Mine Badge and field Strength progression after the gym battle."],"limit":"No exact lift sequence or platform geometry verified."},
 "sinnoh:eterna-city":{"source":"https://pokemmo.shoutwiki.com/wiki/Eterna_City","steps":["Locate Cynthia for the source-listed Cut gift.","Check regional Cut access before the Galactic building.","The cycle shop reward follows the rescue story."],"limit":"Exact gym puzzle mechanics and HQ interior path remain unverified."},
 "johto:blackthorn-city":{"source":"https://pokemmo.shoutwiki.com/wiki/Blackthorn_City","steps":["Check completion of the Rocket storyline for gym access.","Defeat Clair, then check the Dragon's Den story requirement for the badge.","Approach Dragon's Den behind the gym with Surf access."],"limit":"Exact gym puzzle and badge handoff need gameplay verification."},
 "kanto:pokemon-mansion":{"source":"https://pokemmo.shoutwiki.com/wiki/Pokémon_Mansion","steps":["Statue switches change door access; check the current configuration before continuing.","The east drop on 3F returns to 2F; the west drop leads to the 1F basement approach.","Locate the Secret Key in the northwest sector of B1F.","The southeast exit on 1F returns to the front; the Secret Key unlocks Cinnabar Gym."],"limit":"Source-listed landmarks and directed drops; exact switch positions and paths remain unverified."},
 "kanto:icefall-cave":{"source":"https://pokemmo.shoutwiki.com/wiki/Icefall_Cave","steps":["Locate HM Waterfall in the southeast sector of 1F, beyond the ice puzzles.","Treat the Rocket story battle and ice-floor navigation as separate checkpoints."],"limit":"Ice inputs, floor-drop destinations and climb requirements remain unverified."},
 "kanto:rocket-warehouse":{"source":"https://pokemmo.shoutwiki.com/wiki/Rocket_Warehouse","steps":["Locate the path to Scientist Gideon through the directional floor puzzle.","Check the Sapphire reward after the Gideon battle."],"limit":"Exact spinner directions and landing locations are not established."},
 "kanto:pokemon-tower":{"source":"https://pokemmo.shoutwiki.com/wiki/Pokémon_Tower","steps":["Obtain the Silph Scope before attempting to reveal the disguised ghosts.","A safe healing area is listed on 5F.","The story Marowak is not a catch objective according to the source.","Rescue Mr. Fuji; the Poké Flute reward is tracked separately in Lavender Town."],"limit":"Floor routes and exact story triggers are unverified."},
 "hoenn:seafloor-cavern":{"source":"https://pokemmo.shoutwiki.com/wiki/Seafloor_Cavern","steps":["Check completion of the Mossdeep Space Center story before passing the entrance guard.","Prepare Strength and Rock Smash for the interior puzzles.","Proceed through the reviewed room references toward the deepest room and Archie."],"limit":"Exact boulder pushes, reset behavior and connections between rooms remain unverified."},
 "hoenn:shoal-cave":{"source":"https://pokemmo.shoutwiki.com/wiki/Shoal_Cave","steps":["At high tide the source lists the entrance and inner room as accessible.","At low tide additional stairs, lower room and Ice Room become accessible.","Check the current in-game tide rather than assuming a real-time schedule.","The Shell Bell exchange is optional: four Shoal Salt plus four Shoal Shell."],"limit":"Separate tide configurations; exact schedule and floor paths are unverified.","unordered":true},
 "hoenn:dewford-town":{"source":"https://pokemmo.shoutwiki.com/wiki/Dewford_Town","steps":["The source describes the gym as a dark maze that becomes brighter after battles.","Recheck visible paths after defeating a trainer."],"limit":"Initial layout, exact path and visibility changes need in-game verification."},
 "johto:ilex-forest":{"source":"https://pokemmo.shoutwiki.com/wiki/Ilex_Forest","steps":["Use the stick sounds to change the birds' facing, then approach from behind.","Return both Farfetch'd to the charcoal maker for the source-listed HM Cut reward.","Through passage requires Cut; entry from either end is possible without it according to the source."],"limit":"Exact bird positions, stick routes and reset behavior remain unverified."},
 "johto:goldenrod-radio-tower":{"source":"https://pokemmo.shoutwiki.com/wiki/Goldenrod_Radio_Tower","steps":["The source lists the takeover after seven badges; confirm the event is active before planning.","Keep 1F through 5F and the Observation Deck separate."],"limit":"Current takeover trigger, locked doors and floor progression need verification."},
 "johto:azalea-town":{"source":"https://pokemmo.shoutwiki.com/wiki/Azalea_Town","steps":["Speak to Kurt to open the well story access, then resolve the Rocket event.","Surf and Strength are source-listed for the lower well, not universal requirements for the gym."],"limit":"Exact well and gym puzzle paths are not established."},
 "johto:ecruteak-city":{"source":"https://pokemmo.shoutwiki.com/wiki/Ecruteak_City","steps":["Check the Burned Tower event before attempting Morty's gym.","The source reports that the dark path changes as trainers are defeated.","HM Surf is a separate Dance Theater reward after the Rocket Grunt."],"limit":"Exact safe path and trainer-triggered changes require verification."},
 "johto:cianwood-city":{"source":"https://pokemmo.shoutwiki.com/wiki/Cianwood_City","steps":["After defeating Chuck, check his wife for the source-listed HM Fly gift."],"limit":"No current gym mechanism sequence established."},
 "sinnoh:wayward-cave":{"source":"https://pokemmo.shoutwiki.com/wiki/Wayward_Cave","steps":["Check Cut access for the approach under Cycling Road.","The hidden entrance is west of the visible main entrance.","Rock Smash is listed for the main sector; Strength and bicycle are listed for the hidden basement sector.","Flash is optional for the dark 1F area."],"limit":"Main and hidden sectors are different objectives; exact bicycle turns and boulder paths remain unverified.","unordered":true},
 "sinnoh:snowpoint-temple":{"source":"https://pokemmo.shoutwiki.com/wiki/Snowpoint_Temple","steps":["Use separate references for 1F and B1F through B5F.","The current area source describes the ruins as explorable but Regigigas as unavailable; do not treat it as a confirmed catch objective."],"limit":"Exact slide and portal inputs remain unverified."},
 "sinnoh:veilstone-city":{"source":"https://pokemmo.shoutwiki.com/wiki/Veilstone_City","steps":["After the gym, check the story involving Dawn or Lucas and the missing Pokédex.","The Warehouse/HQ sources list Storage Key and Galactic Key for locked doors.","Fly and Dusk Stone are reported in the Warehouse; Master Ball from Cyrus in HQ."],"limit":"Exact key order, gym puzzle and internal door links are unverified."},
 "sinnoh:sunyshore-city":{"source":"https://pokemmo.shoutwiki.com/wiki/Sunyshore_City","steps":["Check Volkner at Vista Lighthouse before attempting the gym.","Use the elevator and observation deck in the far southeast as location references.","After Volkner's defeat, check Jasmine at the beach for HM Waterfall."],"limit":"Exact gym mechanisms and routes are unverified."},
 "unova:nimbasa-city":{"source":"https://pokemmo.shoutwiki.com/wiki/Nimbasa_City","steps":["Locate the roller coaster gym separately from the subway and stadiums.","HM Strength is listed from an Ace Trainer in the northwest residential building."],"limit":"Exact coaster boarding order, switches and return paths are unverified."},
 "unova:driftveil-city":{"source":"https://pokemmo.shoutwiki.com/wiki/Driftveil_City","steps":["Check the Cold Storage storyline before attempting gym access.","HM Fly is a separate source-listed Bianca battle reward."],"limit":"Exact gym lift or floor mechanism is not established."},
 "unova:nacrene-city":{"source":story,"steps":["After N, enter the Museum and take the north door to the library; speak to the Gym guide for Fresh Water.","Follow the library clues in the reported order: lower-left, middle-left, upper-left, lower-right, then middle-right bookshelf. Battle the library trainers when prompted.","When the puzzle reveals the stairs, descend to Lenora. After winning, let the museum theft scene finish before pursuing Team Plasma.","Fossil restoration at the Museum reception is separate and optional."],"limit":"Historical community walkthrough order; exact clue text, book interaction tiles, trainer prerequisites and current activation are not independently gameplay verified."},
 "unova:striaton-city":{"source":"https://pokemmo.shoutwiki.com/wiki/Striaton_City","steps":["After gym victory, check Fennel for HM Cut."],"limit":"Exact gym puzzle and starter-specific access remain unverified."}
};
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Existing profile milestone keys; these are manual records, not game state.
const badgeKeys={
 'kanto:celadon-city':['Kanto','gym3','Erika'],
 'kanto:fuchsia-city':['Kanto','gym4','Koga'],
 'kanto:saffron-city':['Kanto','gym5','Sabrina'],
 'hoenn:lavaridge-town':['Hoenn','gym3','Flannery'],
 'hoenn:petalburg-city':['Hoenn','gym4','Norman'],
 'hoenn:fortree-city':['Hoenn','gym5','Winona'],
 'hoenn:mossdeep-city':['Hoenn','gym6','Tate & Liza'],
 'hoenn:sootopolis-city':['Hoenn','gym7','Juan']
};
function profileProgress(areaId,checks,regionData){
 const ref=by.get(areaId),mapping=badgeKeys[areaId];
 if(!ref?.badge||!mapping||!checks||typeof checks!=='object')return {};
 const [region,key,leader]=mapping,index=Number(key.slice(3)),label=regionData?.[region]?.gyms?.[index];
 if(typeof label!=='string'||label.split(' — ')[0]!==leader)return {};
 const value=checks[region+':'+key];
 if(value!==true&&value!==false)return {};
 return {region:region.toLowerCase(),badges:value?[ref.badge]:[]};
}
// Pre-index static canonical puzzle records. Duplicate exact identities fail
// closed; only the explicitly scoped story-route rows are used below.
const puzzleRowsByArea=new Map(),storyRowsById=new Map(),canonicalRowsById=new Map();
for(const x of [...(referencePack?.objectives||[]),...(referencePack?.storyReviewCandidates||[]),...(referencePack?.gymMilestones||[])]){
 canonicalRowsById.set(x.id,canonicalRowsById.has(x.id)?null:x);
 if(x.firstVisitPuzzle)puzzleRowsByArea.set(x.areaId,puzzleRowsByArea.has(x.areaId)?null:x.firstVisitPuzzle);
 if(x.storyRouteDirections)storyRowsById.set(x.id,storyRowsById.has(x.id)?null:x);
}
const storyRouteOrder={
 'unova:dragonspiral-tower':['dragonspiral-jump-room','dragonspiral-ring-room'],
 'unova:relic-castle':['relic-plasma-b1f','relic-plasma-b2f','relic-plasma-b3f','relic-plasma-b4f'],
 'unova:twist-mountain':['twist-surf'],
 'johto:ice-path':['johto-waterfall','johto-ice-first-ladder','johto-ice-boulder-ladder','johto-ice-center-ladder','johto-ice-kimono'],
 'kanto:rocket-game-corner':['hideout-lift-key','hideout-giovanni','hideout-scope'],
 'kanto:pokemon-mansion':['mansion-basement-stairs','mansion-secret-key'],
 'johto:ilex-forest':['ilex-cut'],
 'kanto:safari-zone':['safari-teeth','safari-surf'],
 'johto:team-rocket-hq':['hq-passwords','johto-hq-petrel','johto-hq-ariana','hq-signal','hq-whirlpool'],
 'kanto:pokemon-tower':['tower-gary','tower-ghost','tower-rocket-rescue'],
 'johto:victory-road':['johto-rock-climb','johto-league-rival'],
 'kanto:rock-tunnel':['kanto-rock-tunnel-cross'],
 'kanto:viridian-forest':['kanto-forest-north'],
 'kanto:mt-moon':['kanto-mtmoon-fossil-nerd','mt-moon-fossil-choice'],
 'kanto:s-s-anne':['ss-anne-gary','ss-anne-cut'],
 'sinnoh:mt-coronet':['sinnoh-coronet-summit'],
 'sinnoh:distortion-world':['sinnoh-distortion-puzzle','distortion-cyrus','distortion-giratina'],
 'hoenn:granite-cave':['hoenn-granite-flash','granite-letter'],
 'hoenn:mt-pyre':['hoenn-pyre-aqua','pyre-magma-emblem'],
 'hoenn:fiery-path':['hoenn-fiery-cross'],
 'hoenn:meteor-falls':['hoenn-meteor-falls-scene'],
 'hoenn:rusturf-tunnel':['hoenn-rusturf-strength'],
 'hoenn:route-112':['hoenn-cable-car'],
 'unova:wellspring-cave':['wellspring-rescue'],
 'unova:pinwheel-forest':['pinwheel-skull'],
 'unova:chargestone-cave':['chargestone-n']
};
const storyRouteSourceIds={'johto:ilex-forest':'johto-ice-radio-2018','kanto:safari-zone':'kanto-bill-walkthrough','johto:team-rocket-hq':'johto-ice-radio-2018','kanto:pokemon-tower':'kanto-tower-historical','sinnoh:mt-coronet':'sinnoh-multi-region-guide','sinnoh:distortion-world':'sinnoh-multi-region-guide','hoenn:granite-cave':'hoenn-multi-region-guide','hoenn:mt-pyre':'hoenn-multi-region-guide','hoenn:fiery-path':'hoenn-multi-region-guide','hoenn:meteor-falls':'hoenn-multi-region-guide','hoenn:rusturf-tunnel':'hoenn-multi-region-guide','hoenn:route-112':'hoenn-multi-region-guide','unova:wellspring-cave':'unova-farm-walkthrough-2022','unova:pinwheel-forest':'unova-farm-walkthrough-2022','unova:chargestone-cave':'unova-farm-walkthrough-2022'};
function storyRouteCheckpoint(areaId,base){
 const ids=storyRouteOrder[areaId];if(!ids)return null;
 const records=ids.map(id=>storyRowsById.get(id)),sourceId=storyRouteSourceIds[areaId]||'playthrough';
 if(records.some(x=>!x||x.areaId!==areaId||x.storyRouteDirections.sourceId!==sourceId||!x.sourceIds.includes(sourceId)))return null;
 const source=referencePack?.sources?.[sourceId]?.url;if(!source)return null;
 const sections=records.map(x=>x.storyRouteDirections.steps.map((step,i)=>(i===0?x.storyRouteDirections.phase+': ':'')+step));
 const old=base?.steps||[];
 // Keep the earlier landmark and collection facts in story order; the
 // season alternatives are independent choices, not a single ordered walk.
 const steps=areaId==='unova:dragonspiral-tower'?[old[0],old[1],...sections[0],old[2],...sections[1],old[3]]:
  areaId==='unova:relic-castle'?[old[0],old[3],old[1],...sections.flat(),old[2]]:
  areaId==='johto:ice-path'?[old[0],...sections[0],old[1],...sections[1],old[2],...sections[2],...sections[3],...sections[4],old[3]]:
  areaId==='kanto:rocket-game-corner'?[old[0],...sections[0],old[1],...sections[1],old[2],old[3],...sections[2]]:
  areaId==='kanto:pokemon-mansion'?[old[0],old[1],...sections[0],old[2],...sections[1],old[3]]:
  areaId==='johto:ilex-forest'?[old[0],...sections[0].slice(0,3),old[1],...sections[0].slice(3),old[2]]:
  areaId==='johto:team-rocket-hq'?[old[0],old[1],...sections.slice(0,4).flat(),old[2],...sections[4]]:
  areaId==='johto:victory-road'?[old[0],...sections[0],old[1],...sections[1],old[2]]:
  areaId==='sinnoh:mt-coronet'?[old[0],old[1],sections[0].join(' '),old[2],old[3]]:
  areaId==='kanto:pokemon-tower'?[...sections[0],old[0],old[1],...sections[1],old[2],...sections[2],old[3]]:sections.flat();
 return {source:base?.source||source,steps,limit:(base?.limit?base.limit+' ':'')+records[0].storyRouteDirections.limit,...((areaId==='unova:twist-mountain'||areaId==='sinnoh:mt-coronet')?{unordered:true}:{})};
}
// Reuse existing ordered Guide phases for story traversals rather than storing
// a second copy of their directions. A missing/duplicate record, wrong area,
// unsupported source or non-story row leaves the earlier area reference intact.
const canonicalPhaseRoutes={
 'hoenn:magma-hideout':{sourceId:'hoenn-multi-region-guide',ids:['magma-hideout-first-door','magma-hideout-second-door','magma-hideout-maxie-door','hoenn-magma-approach','magma-maxie']},
 'hoenn:aqua-hideout':{sourceId:'hoenn-multi-region-guide',ids:['aqua-hideout-down-1f','aqua-hideout-left-panel','aqua-hideout-southeast-panel','aqua-hideout-down-central','aqua-hideout-northeast-panel','aqua-hideout-up-west','aqua-hideout-down-west','aqua-hideout-dock-panel','hoenn-aqua-approach','aqua-matt']},
 'hoenn:seafloor-cavern':{sourceId:'hoenn-multi-region-guide',ids:['seafloor-enter-room1','seafloor-rock-smash-room1','seafloor-strength-room2','seafloor-current-room6','seafloor-north-room3','hoenn-seafloor-approach','seafloor-archie']},
 'kanto:victory-road':{sourceId:'playthrough',ids:['victory-road-first-ladder','victory-road-second-ladder','victory-road-boulder-drop','victory-road-return-ladder','victory-road-final-ladder','kanto-victory-road-cross']},
 'hoenn:victory-road':{sourceId:'hoenn-multi-region-guide',ids:['hoenn-victory-wally','hoenn-vr-first-ladder','hoenn-vr-second-ladder','hoenn-vr-waterfall-room','hoenn-vr-final-ladder','hoenn-victory-cross']},
 'sinnoh:victory-road':{sourceId:'sinnoh-multi-region-guide',ids:['sinnoh-vr-first-stairs','sinnoh-vr-boulder-stairs','sinnoh-vr-basement-room','sinnoh-vr-waterfall-stairs','sinnoh-victory-cross']},
 'unova:victory-road':{sourceId:'unova-guide',ids:['unova-vr-first-stair','unova-vr-east-cave-stair','unova-vr-dwayne-stair','unova-vr-west-cave-stair','unova-vr-doctor-stair','unova-vr-fifth-floor','unova-vr-sixth-floor','unova-vr-final-stair','victory-road-ascent']},
 'kanto:silph-co':{sourceId:'playthrough',ids:['silph-card-panel-out','silph-card-panel-back','silph-card-key','silph-card-exit-panel','silph-card-return-panel','silph-rival-panel','silph-gary','silph-boardroom-panel','silph-giovanni']},
 'johto:goldenrod-radio-tower':{sourceId:'playthrough',ids:['johto-radio-first-up-1','johto-radio-first-up-2','johto-radio-first-up-3','johto-radio-first-up-4','radio-petrel','johto-basement-key','johto-radio-return-up-1','johto-radio-return-up-2','johto-radio-return-east','johto-radio-proton','johto-radio-east-up-5','johto-radio-ariana','radio-archer','johto-rainbow-wing']},
 'hoenn:sky-pillar':{sourceId:'playthrough',ids:['sky-pillar-exit-cave','sky-pillar-enter-tower','sky-pillar-up-1f','sky-pillar-up-2f','sky-pillar-first-up-3f','sky-pillar-drop-4f','sky-pillar-second-up-3f','sky-pillar-up-4f','sky-pillar-up-5f','sky-pillar-rayquaza']},
 'unova:n-s-castle':{sourceId:'unova-guide',sourceOverrides:{'n-castle-story-zekrom':'unova-farm-walkthrough-2022'},ids:['castle-main-entrance','castle-main-stair-1','castle-main-stair-2','castle-main-stair-3','castle-throne-door','n-castle-story-zekrom','castle-n-battle','castle-ghetsis-battle']},
 'johto:bell-tower':{sourceId:'playthrough',ids:['bell-tower-up-1f','bell-tower-up-2f','bell-tower-up-3f','bell-tower-up-4f','bell-tower-up-5f','bell-tower-up-6f','bell-tower-up-7f','bell-tower-8f-south-panel','bell-tower-9f-west-panel','bell-tower-8f-central-panel','bell-tower-up-9f','bell-tower-up-10f','bell-tower-ho-oh']},
 'sinnoh:galactic-warehouse':{sourceId:'sinnoh-multi-region-guide',ids:['warehouse-east-stairs','warehouse-up-b1f','warehouse-west-panel','warehouse-next-panel','warehouse-up-1f','warehouse-2f-west-panel','warehouse-down-2f','warehouse-down-to-key','sinnoh-galactic-key']},
 'sinnoh:team-galactic-hq':{sourceId:'sinnoh-multi-region-guide',ids:['hq-enter-2f','hq-meeting-panel','sinnoh-hq-looker','hq-hall-west-panel','hq-rest-room-stairs','hq-3f-west-panel','hq-cyrus-stairs','sinnoh-hq-cyrus','hq-lab-panel','hq-control-room-door','sinnoh-hq-saturn']}
};
function canonicalPhaseCheckpoint(areaId,base){
 const plan=canonicalPhaseRoutes[areaId];if(!plan)return null;
 const source=referencePack?.sources?.[plan.sourceId]?.url;
 const records=plan.ids.map(id=>canonicalRowsById.get(id));
 const sourceIds=plan.ids.map(id=>plan.sourceOverrides?.[id]||plan.sourceId);
 if(!source||records.some((x,i)=>!x||x.areaId!==areaId||!referencePack.sources[sourceIds[i]]?.url||!x.sourceIds?.includes(sourceIds[i])||
  (x.classification==='unknown'?x.proposedClassification:x.classification)!=='mandatory'||
  !['story-action','battle','collect','temporary-capture'].includes(x.kind)||typeof x.note!=='string'||!x.note.trim()))return null;
 const notes=records.map(x=>x.note.replace(/ Original-map reference only; exact walking tiles and current access unverified\.$/,''));
 const warning='Historical community directions, not gameplay verified. Steps are manual references, not automatic progression or verified walking tiles.';
 const result=(steps,limit=base?.limit||'')=>({source:base?.source||source,steps,limit:(limit?limit+' ':'')+warning});
 if(areaId==='kanto:silph-co'){
  const gift=canonicalRowsById.get('kanto-silph-master-ball');
  // Do not promote the president's optional gift to an occupation objective.
  const optional=gift?.areaId===areaId&&gift.kind==='collect'&&gift.classification==='unknown'&&gift.proposedClassification==='optional'&&gift.sourceIds?.includes(plan.sourceId)&&typeof gift.note==='string'&&gift.note.trim()?['Optional: '+gift.note]:[];
  return result([...notes,...optional,'Optional healing: southwest of 9F. The Lapras employee is on 7F.']);
 }
 if(areaId==='johto:goldenrod-radio-tower'){
  // The two visits must not imply a direct transition across the locked shutter.
  notes.splice(6,0,'Leave the tower and visit Goldenrod Tunnel separately. Follow its warehouse route to rescue the Director and obtain the Card Key before returning here.');
  return result([...(base?.steps||[]),...notes]);
 }
 if(areaId==='hoenn:sky-pillar')return result(['First story visit after Wallace opens the tower; not the later Mach Bike puzzle.',...notes], 'The exact cracked-floor drop and current floor access are not verified.');
 if(areaId==='unova:n-s-castle'){
  const captureIndex=plan.ids.indexOf('n-castle-story-zekrom');
  // The canonical capture note also contains a pre-throne optional checklist.
  // Preserve its exact text, but place it before the door, not after entering.
  const capture=notes[captureIndex],marker='Catch Zekrom in N’s Castle';
  const boundary=capture.indexOf(marker);
  if(!capture.startsWith('Optional collect-everything sweep')||boundary<=0)return null;
  notes[captureIndex]=capture.slice(boundary);
  notes.splice(captureIndex-1,0,capture.slice(0,boundary).trim());
  return result(notes,'Only after the consecutive initial Elite Four attempt; the capture and battles are separate. The castle is reported to close after Ghetsis.');
 }
 if(areaId==='sinnoh:galactic-warehouse'){
  const prereq=canonicalRowsById.get('sinnoh-hq-storage-key');
  if(!prereq||prereq.areaId!=='sinnoh:veilstone-city'||prereq.kind!=='story-action'||(prereq.classification==='unknown'?prereq.proposedClassification:prereq.classification)!=='mandatory'||!prereq.sourceIds?.includes(plan.sourceId)||typeof prereq.note!=='string'||!prereq.note.trim())return null;
  return result([prereq.note,'Enter the warehouse for the later Galactic Key route, not the earlier HM Fly pickup.',...notes,'Return to Veilstone and use the separate Team Galactic HQ entrance.'], 'The warehouse and headquarters are separate visits. The exact portal and staircase interaction tiles are unverified.');
 }
 if(areaId==='sinnoh:team-galactic-hq')return result(notes,'This is the separate HQ visit after the warehouse Galactic Key receipt, not the earlier warehouse route.');
 // These three Hoenn visits share the Guide’s exact phase notes. Validate the
 // cross-area prerequisite identities before exposing the historical sequence.
 const prereq=(id,expectedArea,kind)=>{
  const row=canonicalRowsById.get(id);
  return row&&row.areaId===expectedArea&&row.kind===kind&&
   (row.classification==='unknown'?row.proposedClassification:row.classification)==='mandatory'&&
   row.sourceIds?.includes(plan.sourceId)&&typeof row.note==='string'&&row.note.trim()?row.note:null;
 };
 if(areaId==='hoenn:magma-hideout'){
  const emblem=prereq('pyre-magma-emblem','hoenn:mt-pyre','collect');
  const theft=prereq('hoenn-slateport-theft','hoenn:slateport-city','story-action');
  if(!emblem||!theft)return null;
  return result([emblem,...notes,theft],'First-story visit. Arrival and the Maxie battle are separate; exact access and doorway tiles are not verified.');
 }
 if(areaId==='hoenn:aqua-hideout'){
  const theft=prereq('hoenn-slateport-theft','hoenn:slateport-city','story-action');
  if(!theft)return null;
  return result([theft,...notes],'First-story visit. The Master Ball detour is optional; warp sequence, current access and Matt’s exact interaction tile are not verified.');
 }
 if(areaId==='hoenn:seafloor-cavern'){
  const incident=prereq('hoenn-space-center','hoenn:mossdeep-space-center','story-action');
  const dive=prereq('mossdeep-dive','hoenn:mossdeep-city','collect');
  if(!incident||!dive||!base)return null;
  return result([incident,dive,base.steps[1],...notes],'First-story visit. No catch objective is attached to Archie’s battle. '+base.limit);
 }
 if(!base)return null;
 if(areaId==='johto:bell-tower')return result([...base.steps.slice(0,2),...notes]);
 // The Unova final observation is a recap of the prior eight steps. Keep its
 // actual exit instruction in the Wiki rather than showing the whole route twice.
 if(areaId==='unova:victory-road')notes[notes.length-1]=base.steps[2]+' Confirm only when actually through; optional Surf and Strength detours are separate.';
 const after=areaId==='sinnoh:victory-road'?base.steps.slice(3):[];
 return result([...base.steps.slice(0,2),...notes,...after]);
}
function goldenrodTunnelCheckpoint(areaId){
 if(areaId!=='johto:goldenrod-tunnel')return null;
 const ids=['johto-tunnel-basement-stairs','johto-tunnel-rival','johto-tunnel-warehouse-door','johto-tunnel-card'];
 const records=ids.map(id=>(referencePack?.storyReviewCandidates||[]).filter(x=>x.id===id&&x.areaId===areaId));
 if(records.some(xs=>xs.length!==1||!xs[0].sourceIds.includes('playthrough')))return null;
 const source=referencePack?.sources?.playthrough?.url;if(!source)return null;
 return {source,steps:records.map(xs=>xs[0].note),limit:'Separate late Rocket takeover, not the Whitney Gym. Exact switch states, interaction tiles and current layout not gameplay verified.'};
}
function reference(areaId,progress={}){
 const r=by.get(areaId);if(!r)return null;
 const region=areaId.split(':')[0];
 const guides=[{title:'Community storyline walkthrough (historical)',url:story,authority:'community',phase:'first-visit',exactSolutionVerified:false}];
 if(region==='unova')guides.push({title:'Unova storyline guide (historical)',url:unova,authority:'community',phase:'first-visit',exactSolutionVerified:false});
 if(region==='johto')guides.push({title:'Johto storyline guide',url:johto,authority:'community',phase:'first-visit',exactSolutionVerified:false});
 if(areaId==='hoenn:dewford-town')guides.push({title:'Dewford darkness and visibility reference',url:checkpoints[areaId].source,authority:'community',phase:'first-visit',exactSolutionVerified:false});
 if(r.type==='gym'&&areaId!=='kanto:viridian-city'&&!(region==='johto'&&puzzleRowsByArea.has(areaId)))guides.push({title:'Community gym rerun reference (historical)',url:rerun,authority:'community',phase:'revisit',exactSolutionVerified:false});
 const badges=progress?.region===region&&Array.isArray(progress.badges)?progress.badges:null;
 const badgeStatus=!r.badge?'not-listed':badges===null?'unknown':badges.includes(r.badge)?'earned':'not-recorded';
 const bypass=r.badge?{badge:r.badge,status:badgeStatus,rule:'Badge unlocks an alternate way past the puzzle on a later visit.',source:official,sourceDate:'2026-07-29',exactPathVerified:false}:null;
 // Use the exact canonical first-visit facts already supplied to the Guide.
 const puzzle=puzzleRowsByArea.get(areaId)||null;
 const source=puzzle&&referencePack.sources[puzzle.sourceId];
 const followUp={
  'unova:nimbasa-city':'Separate gift: HM Strength from an Ace Trainer in the northwest residential building.',
  'unova:driftveil-city':'Separate reward: Bianca’s battle after the gym gives HM Fly.',
  'unova:striaton-city':'After gym victory, check Fennel for HM Cut.'
 }[areaId];
 const shared=puzzle&&source?{source:source.url,steps:puzzle.steps.concat(followUp?[followUp]:[]),limit:puzzle.limit+' N/E/S/W refer to map directions; NE, NW, SE and SW indicate landmark areas, not diagonal movement inputs.'}:null;
 const phaseDungeon=canonicalPhaseCheckpoint(areaId,checkpoints[areaId]);
 const dungeon=storyRouteCheckpoint(areaId,checkpoints[areaId]);
 if(dungeon)guides.push({title:'Historical PokeMMO story traversal',url:referencePack.sources[storyRouteSourceIds[areaId]||'playthrough'].url,authority:'community',phase:'story',exactSolutionVerified:false});
 if(phaseDungeon){
  const plan=canonicalPhaseRoutes[areaId];
  for(const sourceId of new Set([plan.sourceId,...Object.values(plan.sourceOverrides||{})]))guides.push({title:'Historical PokeMMO story traversal',url:referencePack.sources[sourceId].url,authority:'community',phase:'story',exactSolutionVerified:false});
 }
 const checkpoint=shared||dungeon||phaseDungeon||goldenrodTunnelCheckpoint(areaId)||checkpoints[areaId]||null;
 const cityContext=region==='sinnoh'&&shared&&checkpoints[areaId]?checkpoints[areaId]:null;
 return {...r,bypass,guides,...(cityContext?{cityContext:{source:cityContext.source,steps:cityContext.steps.slice(),limit:cityContext.limit,gameplayVerified:false,routable:false}}:{}),checkpoint:checkpoint?{...checkpoint,authority:'community',gameplayVerified:false,steps:checkpoint.steps.slice(),landmarks:checkpoint.landmarks?.map(label=>({kind:'room-landmark',label,movement:null}))||[],routable:false}:null,tracking:'manual-only',solutionVerified:false,routable:false};
}
function catalog(routes){
 if(!Array.isArray(routes)||routes.length>2000)throw Error('Choose bounded area collection');
 const counts=new Map();for(const r of routes)counts.set(r?.id,(counts.get(r?.id)||0)+1);
 return routes.filter(r=>counts.get(r?.id)===1&&by.has(r?.id)).map(r=>({...reference(r.id),name:r.name,region:r.region}));
}
function render(areaId,progress={}){
 const q=reference(areaId,progress);if(!q)return '';
 return '<section aria-label="Puzzle walkthrough references"><h3>Puzzle walkthrough references</h3><p>'+esc(q.mechanism)+' · Manual guide; no player movement detection. Walking uses only up, down, left and right.</p>'+(q.bypass?'<p><b>Return visit:</b> '+esc(q.bypass.badge)+' Badge unlocks a bypass. '+esc(q.bypass.status==='earned'?'Badge recorded on this character; check the return-visit shortcut before replaying the puzzle.':q.bypass.status==='not-recorded'?'Badge not recorded; use the first-visit reference unless your actual game state differs.':'Badge status unknown; confirm your actual visit and badge before choosing.')+' Exact path not yet verified. <a href="'+esc(q.bypass.source)+'" target="_blank" rel="noopener noreferrer">Official July 29, 2026 update</a></p>':'<p>No badge bypass rule recorded here; do not assume it is unavailable or unlocked.</p>')+(q.checkpoint?'<h4>Source-listed manual '+(q.id==='johto:ruins-of-alph'?'chamber objectives':'checkpoints')+'</h4><p>Not independently gameplay verified. Read as reference; no movement tracking.</p>'+U.readingChecklist(q.checkpoint,(q.id==='johto:ruins-of-alph'||q.checkpoint.unordered===true))+'<p>'+esc(q.checkpoint.limit)+'</p><a href="'+esc(q.checkpoint.source)+'" target="_blank" rel="noopener noreferrer">Area source</a>':'')+(q.cityContext?'<h4>Separate city and story references</h4><ul>'+q.cityContext.steps.map(step=>'<li>'+esc(step)+'</li>').join('')+'</ul><p>'+esc(q.cityContext.limit)+'</p><a href="'+esc(q.cityContext.source)+'" target="_blank" rel="noopener noreferrer">City reference source</a>':'')+'<p>External guides are historical community references, not verified current tile-by-tile solutions. Confirm the in-game layout and use the correct visit phase.</p><ul>'+q.guides.map(g=>'<li><a href="'+esc(g.url)+'" target="_blank" rel="noopener noreferrer">'+esc(g.title)+'</a> · '+esc(g.phase)+'</li>').join('')+'</ul></section>';
}
return {reference,catalog,render,profileProgress};
});
