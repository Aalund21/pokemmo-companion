/* Source-linked puzzle reference index; not live position or a tile solver.
 * Official badge changes are distinct from historical community guides. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-puzzle-walkthrough-ui.js'):root.V5PuzzleWalkthroughUI);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5PuzzleReferences=a})(globalThis,function(U){
'use strict';
const official='https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/';
const story='https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/';
const unova='https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/';
const johto='https://pokemmo.wiki/guides/pokemmo-johto-walkthrough';
const rerun='https://forums.pokemmo.com/index.php?/topic/145742-gym-guidebeginner-to-veteran-gym-rerun-teams-and-routes/';
const rows=[
 ['kanto:celadon-city','Tree barriers','Rainbow'],
 ['kanto:saffron-city','Warp maze','Marsh'],
 ['kanto:fuchsia-city','Hidden walls','Soul'],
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
 ['johto:goldenrod-city','Underground colored switches',null],
 ['kanto:silph-co','Warp panels and Card Key',null,'dungeon'],
 ['kanto:rocket-game-corner','Poster, spinner maze and elevator',null,'dungeon'],
 ['johto:ice-path','Ice slides and boulder holes',null,'dungeon'],
 ['johto:team-rocket-hq','Passwords and security traps',null,'dungeon'],
 ['johto:ruins-of-alph','Picture puzzles and chamber walls',null,'dungeon'],
 ['sinnoh:solaceon-ruins','Inscription and stairway maze',null,'dungeon'],
 ['sinnoh:distortion-world','Layout and story implementation need review',null,'dungeon'],
 ['hoenn:sky-pillar','Tower floor navigation needs review',null,'dungeon'],
 ['unova:victory-road','Directed slopes and cave exits',null,'dungeon'],
 ['kanto:seafoam-islands','Currents and boulder route needs review',null,'dungeon'],
 ["kanto:victory-road","Strength and floor navigation",null,"dungeon"],
 ["johto:victory-road","Floor and ladder navigation",null,"dungeon"],
 ["hoenn:victory-road","Field-move and floor gates",null,"dungeon"],
 ["sinnoh:victory-road","Field-move gates and postgame passage",null,"dungeon"],
 ["johto:bell-tower","Stairs, warps and story prerequisites",null,"dungeon"],
 ["johto:whirl-islands","Four entrances and water crossings",null,"dungeon"],
 ["johto:mt-mortar","Multiple entrances and field-move gates",null,"dungeon"],
 ["hoenn:abandoned-ship","Hidden room keys and Dive access",null,"dungeon"],
 ["hoenn:mirage-tower","Intermittent tower and bike crossings",null,"dungeon"],
 ["hoenn:new-mauville","Basement Key and generator switches",null,"dungeon"],
 ["sinnoh:mt-coronet","Summit and northern story gates",null,"dungeon"],
 ["sinnoh:turnback-cave","Foggy room maze",null,"dungeon"],
 ["unova:chargestone-cave","Magnetic stone mechanisms",null,"dungeon"],
 ["unova:dragonspiral-tower","Pillars, raised surfaces and ledges",null,"dungeon"],
 ["unova:relic-castle","Sand traps and story-dependent maze",null,"dungeon"],
 ["sinnoh:canalave-city","Gym lifts and moving platforms",null,"gym"],
 ["sinnoh:eterna-city","Galactic building Cut gate",null,"gym"],
 ["sinnoh:hearthome-city","Gym lighting and door choices",null,"gym"],
 ["hoenn:mauville-city","Gym switches and electric dividers",null,"gym"],
 ["johto:blackthorn-city","Gym access and Dragon's Den progression",null,"gym"]
];
const by=new Map(rows.map(([id,mechanism,badge,type])=>[id,{id,mechanism,badge,type:type|| (id==='johto:goldenrod-city'?'dungeon':'gym')}]));
// Source facts from the existing reviewed area records, not new tile geometry.
const checkpoints={
 'kanto:silph-co':{source:'https://pokemmo.shoutwiki.com/wiki/Silph_Co.',steps:['On 5F, locate the Card Key in the south corridor.','Look for the rival and Lapras employee on 7F.','A healing NPC is recorded in the southwest of 9F.','Giovanni and the president are on 11F. Finish optional objectives before defeating Giovanni if desired.'],limit:'Exact warp links and mandatory battle order are not verified.'},
 'kanto:rocket-game-corner':{source:'https://pokemmo.shoutwiki.com/wiki/Rocket_Game_Corner',steps:['Defeat the guard on the ground floor and inspect the poster to uncover the entrance.','Locate the grunt who drops the Lift Key.','Use the elevator access to reach the B4F office.','Defeat Giovanni and collect the Silph Scope.'],limit:'Spinner-tile directions are not established.'},
 'johto:ice-path':{source:'https://pokemmo.shoutwiki.com/wiki/Ice_Path',steps:['Enter from Route 44.','Find HM Waterfall on 1F south of the NPC, beyond the entrance sliding puzzle.','Review the Strength boulder puzzle before descending.','Continue toward Blackthorn City.'],limit:'Exact slides, boulder arrangement and reset behavior are not verified.'},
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
 "johto:blackthorn-city":{"source":"https://pokemmo.shoutwiki.com/wiki/Blackthorn_City","steps":["Check completion of the Rocket storyline for gym access.","Defeat Clair, then check the Dragon's Den story requirement for the badge.","Approach Dragon's Den behind the gym with Surf access."],"limit":"Exact gym puzzle and badge handoff need gameplay verification."}
};
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function reference(areaId,progress={}){
 const r=by.get(areaId);if(!r)return null;
 const region=areaId.split(':')[0];
 const guides=[{title:'Community storyline walkthrough (historical)',url:story,authority:'community',phase:'first-visit',exactSolutionVerified:false}];
 if(region==='unova')guides.push({title:'Unova storyline guide (historical)',url:unova,authority:'community',phase:'first-visit',exactSolutionVerified:false});
 if(region==='johto')guides.push({title:'Johto storyline guide',url:johto,authority:'community',phase:'first-visit',exactSolutionVerified:false});
 if(r.type==='gym')guides.push({title:'Community gym rerun reference (historical)',url:rerun,authority:'community',phase:'revisit',exactSolutionVerified:false});
 const badges=progress?.region===region&&Array.isArray(progress.badges)?progress.badges:null;
 const badgeStatus=!r.badge?'not-listed':badges===null?'unknown':badges.includes(r.badge)?'earned':'not-recorded';
 const bypass=r.badge?{badge:r.badge,status:badgeStatus,rule:'Badge unlocks an alternate way past the puzzle on a later visit.',source:official,sourceDate:'2026-07-29',exactPathVerified:false}:null;
 const checkpoint=checkpoints[areaId]||null;
 return {...r,bypass,guides,checkpoint:checkpoint?{...checkpoint,authority:'community',gameplayVerified:false,steps:checkpoint.steps.slice(),landmarks:checkpoint.landmarks?.map(label=>({kind:'room-landmark',label,movement:null}))||[],routable:false}:null,tracking:'manual-only',solutionVerified:false,routable:false};
}
function catalog(routes){
 if(!Array.isArray(routes)||routes.length>2000)throw Error('Choose bounded area collection');
 const counts=new Map();for(const r of routes)counts.set(r?.id,(counts.get(r?.id)||0)+1);
 return routes.filter(r=>counts.get(r?.id)===1&&by.has(r?.id)).map(r=>({...reference(r.id),name:r.name,region:r.region}));
}
function render(areaId){
 const q=reference(areaId);if(!q)return '';
 return '<section aria-label="Puzzle walkthrough references"><h3>Puzzle walkthrough references</h3><p>'+esc(q.mechanism)+' · Manual guide; no player movement detection. Walking uses only up, down, left and right.</p>'+(q.bypass?'<p><b>Return visit:</b> '+esc(q.bypass.badge)+' Badge unlocks a bypass. Exact path not yet verified. <a href="'+esc(q.bypass.source)+'" target="_blank" rel="noopener noreferrer">Official July 29, 2026 update</a></p>':'<p>No badge bypass rule recorded here; do not assume it is unavailable or unlocked.</p>')+(q.checkpoint?'<h4>Source-listed manual '+(q.id==='johto:ruins-of-alph'?'chamber objectives':'checkpoints')+'</h4><p>Not independently gameplay verified. Read as reference; no movement tracking.</p>'+U.readingChecklist(q.checkpoint,(q.id==='johto:ruins-of-alph'||q.checkpoint.unordered===true))+'<p>'+esc(q.checkpoint.limit)+'</p><a href="'+esc(q.checkpoint.source)+'" target="_blank" rel="noopener noreferrer">Area source</a>':'')+'<p>External guides are historical community references, not verified current tile-by-tile solutions. Confirm the in-game layout and use the correct visit phase.</p><ul>'+q.guides.map(g=>'<li><a href="'+esc(g.url)+'" target="_blank" rel="noopener noreferrer">'+esc(g.title)+'</a> · '+esc(g.phase)+'</li>').join('')+'</ul></section>';
}
return {reference,catalog,render};
});
