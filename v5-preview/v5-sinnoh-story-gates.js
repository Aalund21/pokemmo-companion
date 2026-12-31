/* First-story Sinnoh advisory gates; source coverage does not establish tiles. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5SinnohStoryGates=api;})(globalThis,function(){
'use strict';
const sources=['https://forums.pokemmo.com/index.php?/topic/187806-complete-all-regions-with-a-single-team-simultaneously-guide/&do=findComment&comment=2243945','https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/&do=findComment&comment=1940726'];
const rows=[
 {id:'windworks-northbound',from:'sinnoh:route-205',to:'sinnoh:eterna-forest',target:'Eterna Forest',direction:'intermediate passage',checkpoints:[['sinnoh-works-key','Obtain Works Key after the Floaroma Meadow grunts'],['sinnoh-mars-windworks','Complete Valley Windworks mission and defeat Mars']],guidance:'First-story south-to-north approach from Floaroma: clear the Windworks mission before continuing north on Route 205. Route 205 spans both sides of the forest; this advisory does not establish a gate at both forest entrances or block an already-accessible return from Eterna.'},
 {id:'cycling-road-southbound',from:'sinnoh:eterna-city',to:'sinnoh:route-206',target:'Route 206',direction:'south',checkpoints:[['sinnoh-gardenia-badge','Earn the Forest Badge'],['sinnoh-eterna-rescue','Complete the Galactic building rescue in Eterna'],['sinnoh-bicycle-claimed','Claim the bicycle from the cycle shop owner']],guidance:'For standard southbound Cycling Road, obtain the bicycle after the rescue. Cynthia supplies Cut earlier; confirm field-use access separately. This is not a requirement to enter Eterna or a claim about the lower Route 206 path or Wayward Cave entrances.'}
];
function list(){return rows.map(r=>({...r,region:'Sinnoh',sources:[...sources],checkpoints:r.checkpoints.map(([id,label])=>({id,label}))}));}
function annotations(routes,context,match){
 match??=(typeof module==='object'&&module.exports?require('./v5-progression-gates.js'):globalThis.V5ProgressionGates).canonicalMatcher(routes);
 return list().flatMap(r=>{
  const link=match(r.region,r);
  if(!link||link.direction!==r.direction)return [];
  return [{from:r.from,to:r.to,direction:r.direction,reference:r,routeEligible:false,geometryReviewed:false}];
 });
}
return {list,annotations};
});
