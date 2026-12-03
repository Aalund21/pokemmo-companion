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
 ['kanto:seafoam-islands','Currents and boulder route needs review',null,'dungeon']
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
 'unova:victory-road':{source:'https://pokemmo.shoutwiki.com/wiki/Victory_Road_(Unova)',steps:['Enter from Route 10.','Treat slope slides as one-way crossings.','Proceed toward the upper Pokemon League exit.'],limit:'Exact floor-to-floor routes remain unverified; do not assume a slope has a reverse connection.'}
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
 return '<section aria-label="Puzzle walkthrough references"><h3>Puzzle walkthrough references</h3><p>'+esc(q.mechanism)+' · Manual guide; no player movement detection. Walking uses only up, down, left and right.</p>'+(q.bypass?'<p><b>Return visit:</b> '+esc(q.bypass.badge)+' Badge unlocks a bypass. Exact path not yet verified. <a href="'+esc(q.bypass.source)+'" target="_blank" rel="noopener noreferrer">Official July 29, 2026 update</a></p>':'<p>No badge bypass rule recorded here; do not assume it is unavailable or unlocked.</p>')+(q.checkpoint?'<h4>Source-listed manual '+(q.id==='johto:ruins-of-alph'?'chamber objectives':'checkpoints')+'</h4><p>Not independently gameplay verified. Read as reference; no movement tracking.</p>'+U.readingChecklist(q.checkpoint,q.id==='johto:ruins-of-alph')+'<p>'+esc(q.checkpoint.limit)+'</p><a href="'+esc(q.checkpoint.source)+'" target="_blank" rel="noopener noreferrer">Area source</a>':'')+'<p>External guides are historical community references, not verified current tile-by-tile solutions. Confirm the in-game layout and use the correct visit phase.</p><ul>'+q.guides.map(g=>'<li><a href="'+esc(g.url)+'" target="_blank" rel="noopener noreferrer">'+esc(g.title)+'</a> · '+esc(g.phase)+'</li>').join('')+'</ul></section>';
}
return {reference,catalog,render};
});
