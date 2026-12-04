/* Community-sourced Unova story checkpoints. No tile or client data. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5UnovaStoryGates=factory();})(globalThis,function(){
'use strict';
const speedrun='https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945';
const storyline='https://forums.pokemmo.com/index.php?/topic/73906-unova-storyline-guide/&do=findComment&comment=1480331';
const walkthrough='https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726';
const entries=[
 {id:'chargestone-south',from:'route-6',to:'chargestone-cave',target:'Chargestone Cave',checkpoints:[['clay-opens-chargestone','Have Clay clear the Route 6 entrance']],guidance:'Follow the story from Driftveil to the cave entrance on Route 6. A known entrance from Mistralton is not evidence of an early reverse bypass.',sources:[speedrun,walkthrough]},
 {id:'twist-mountain-west',from:'route-7',to:'twist-mountain',target:'Twist Mountain',checkpoints:[['skyla-badge','Earn the Jet Badge'],['cheren-route-7','Defeat Cheren at the Route 7 stairs']],guidance:'The Surf handoff occurs here. Do not require using Surf to pass these stairs, or treat the Icirrus-side approach as this same entrance. Interior routes differ in winter.',sources:[speedrun,walkthrough]},
 {id:'tubeline-west',from:'route-8',to:'tubeline-bridge',target:'Tubeline Bridge',checkpoints:[['dark-stone-nacrene','Receive the Dark Stone at Nacrene Museum'],['bianca-route-8','Defeat Bianca near the west bridge gate']],guidance:'Dark Stone follows the Dragonspiral Tower and Relic Castle story. Continue east from Route 8 after the battle; the Moor is a detour, not a documented bypass.',sources:[speedrun,walkthrough]},
 {id:'route-10-south',from:'opelucid-city',to:'route-10',target:'Route 10',checkpoints:[['opelucid-badge','Earn the Legend Badge at Opelucid Gym']],guidance:'The storyline guide then has Juniper meet the player after exiting the gym. Follow the local story prompt if the gate remains closed; the guide does not establish a separate universal dialogue flag.',sources:[storyline,walkthrough]},
 {id:'unova-victory-road-south',from:'route-10',to:'victory-road',target:'Victory Road',checkpoints:[['unova-eight-badge-check','Pass the Unova Badge Check Gates with all eight badges']],guidance:'This is the Route 10 approach to Victory Road, not proof of League access or any specific path through the cave.',sources:[storyline,walkthrough]}
];
const prefix='unova:';
const copy=r=>({...r,from:prefix+r.from,to:prefix+r.to,sources:[...r.sources],checkpoints:r.checkpoints.map(([id,label])=>({id,label}))});
function list(){return entries.map(copy);}
function assess(from,to,context={}){
 const record=entries.find(r=>prefix+r.from===from&&prefix+r.to===to);
 if(!record)return {status:'not-covered',routeEligible:false,geometryReviewed:false,missing:[]};
 const row=copy(record),scoped=typeof context.character==='string'&&!!context.character.trim()&&typeof context.run==='string'&&!!context.run.trim();
 const evidence=Array.isArray(context.evidence)?context.evidence:[];
 const missing=row.checkpoints.filter(c=>{
  if(!scoped)return true;
  const matches=evidence.filter(e=>e&&e.character===context.character&&e.run===context.run&&e.region==='Unova'&&e.checkpoint===c.id);
  return matches.length===0||!matches.every(e=>e.state==='confirmed');
 });
 return {status:scoped?(missing.length?'checkpoints-unconfirmed':'documented-checkpoints-met'):'choose-character-and-run',routeEligible:false,geometryReviewed:false,missing,reference:row};
}
function annotations(routes,context={}){
 if(!Array.isArray(routes))throw Error('Canonical area records required');
 const unique=id=>routes.filter(a=>a.id===id&&a.region==='Unova');
 return list().flatMap(r=>{
  const from=unique(r.from),to=unique(r.to);
  if(from.length!==1||to.length!==1||to[0].name!==r.target)return [];
  const links=(from[0].connections||[]).filter(c=>c.name===r.target);
  if(links.length!==1)return [];
  return [{from:r.from,to:r.to,direction:links[0].direction,...assess(r.from,r.to,context)}];
 });
}
return {list,assess,annotations};
});
