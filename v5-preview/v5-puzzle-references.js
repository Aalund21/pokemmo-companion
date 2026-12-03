/* Source-linked puzzle reference index; not live position or a tile solver.
 * Official badge changes are distinct from historical community guides. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5PuzzleReferences=a})(globalThis,function(){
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
 ['johto:goldenrod-city','Underground colored switches',null]
];
const by=new Map(rows.map(([id,mechanism,badge])=>[id,{id,mechanism,badge}]));
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function reference(areaId,progress={}){
 const r=by.get(areaId);if(!r)return null;
 const region=areaId.split(':')[0];
 const guides=[{title:'Community storyline walkthrough (historical)',url:story,authority:'community',phase:'first-visit',exactSolutionVerified:false}];
 if(region==='unova')guides.push({title:'Unova storyline guide (historical)',url:unova,authority:'community',phase:'first-visit',exactSolutionVerified:false});
 if(region==='johto')guides.push({title:'Johto storyline guide',url:johto,authority:'community',phase:'first-visit',exactSolutionVerified:false});
 if(areaId!=='johto:goldenrod-city')guides.push({title:'Community gym rerun reference (historical)',url:rerun,authority:'community',phase:'revisit',exactSolutionVerified:false});
 const badges=progress?.region===region&&Array.isArray(progress.badges)?progress.badges:null;
 const badgeStatus=!r.badge?'not-listed':badges===null?'unknown':badges.includes(r.badge)?'earned':'not-recorded';
 const bypass=r.badge?{badge:r.badge,status:badgeStatus,rule:'Badge unlocks an alternate way past the puzzle on a later visit.',source:official,sourceDate:'2026-07-29',exactPathVerified:false}:null;
 return {...r,bypass,guides,tracking:'manual-only',solutionVerified:false,routable:false};
}
function catalog(routes){
 if(!Array.isArray(routes)||routes.length>2000)throw Error('Choose bounded area collection');
 const counts=new Map();for(const r of routes)counts.set(r?.id,(counts.get(r?.id)||0)+1);
 return routes.filter(r=>counts.get(r?.id)===1&&by.has(r?.id)).map(r=>({...reference(r.id),name:r.name,region:r.region}));
}
function render(areaId){
 const q=reference(areaId);if(!q)return '';
 return '<section aria-label="Puzzle walkthrough references"><h3>Puzzle walkthrough references</h3><p>'+esc(q.mechanism)+' · Manual guide; no player movement detection.</p>'+(q.bypass?'<p><b>Return visit:</b> '+esc(q.bypass.badge)+' Badge unlocks a bypass. Exact path not yet verified. <a href="'+esc(q.bypass.source)+'" target="_blank" rel="noopener noreferrer">Official July 29, 2026 update</a></p>':'<p>No badge bypass rule recorded here; do not assume it is unavailable or unlocked.</p>')+'<p>External guides are historical community references, not verified current tile-by-tile solutions. Confirm the in-game layout and use the correct visit phase.</p><ul>'+q.guides.map(g=>'<li><a href="'+esc(g.url)+'" target="_blank" rel="noopener noreferrer">'+esc(g.title)+'</a> · '+esc(g.phase)+'</li>').join('')+'</ul></section>';
}
return {reference,catalog,render};
});
