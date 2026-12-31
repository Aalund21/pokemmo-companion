/* Source-linked first-story approach checkpoints for Kanto, Johto and Hoenn.
 * Community references, not verified geometry or proof of open crossings. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5WesternStoryGates=api;})(globalThis,function(){
'use strict';
const guide='https://forums.pokemmo.com/index.php?/topic/76529-storyline-guide-kanto-johto-hoenn-sinnoh-unova-complete-walkthrough-all-items-hidden-items/';
const tea=['https://pokemmo.fandom.com/wiki/Saffron_City','https://pokemmo.fandom.com/wiki/Underground_Route_5-6',guide];
const rows=[
 ...[['5','south'],['6','north'],['7','east; guard gate'],['8','west; guard gate']].map(([n,direction])=>({id:'saffron-entry-'+n,region:'Kanto',from:'kanto:route-'+n,to:'kanto:saffron-city',target:'Saffron City',direction,checkpoints:[['kanto-tea-acquired','Obtain Tea in Celadon City'],['kanto-tea-guard','Give Tea to a Saffron gate guard']],guidance:'The Tea event is shared by all four guards. Before it, use the source-listed underground passages between Routes 5/6 or 7/8 when accessible; they bypass Saffron rather than enter it. Exact entry tiles and return paths require separate review.',sources:tea})),
 {id:'sudowoodo-north',region:'Johto',from:'johto:route-36',to:'johto:route-37',target:'Route 37',direction:'north',checkpoints:[['johto-squirtbottle','Obtain SquirtBottle after Goldenrod progression'],['johto-sudowoodo-cleared','Resolve the Sudowoodo encounter on Route 36']],guidance:'First-story approach toward Ecruteak via Route 37. This is not a blanket lock for every Route 36 entrance or the National Park, Violet City or Ruins of Alph approaches.',sources:['https://pokemmo.wiki/guides/pokemmo-johto-walkthrough','https://pokemmo.fandom.com/wiki/Johto_Route_36']},
 {id:'mahogany-east',region:'Johto',from:'johto:mahogany-town',to:'johto:route-44',target:'Route 44',direction:'east',checkpoints:[['johto-radio-tower-cleared','Complete the Goldenrod Radio Tower Team Rocket event']],guidance:'The eastbound story approach to Ice Path is reported blocked until this event is complete. Clearing the Mahogany HQ alone is not the Radio Tower event. Do not infer a reverse route or Ice Path geometry.',sources:['https://pokemmo.fandom.com/wiki/Johto_Route_44','https://forums.pokemmo.com/index.php?/topic/160597-team-rocket-radio-tower-in-johto/']},
 {id:'lilycove-ocean-east',region:'Hoenn',from:'hoenn:lilycove-city',to:'hoenn:route-124',target:'Route 124',direction:'east',checkpoints:[['hoenn-lilycove-aqua-cleared','Complete the Team Aqua event at Lilycove Hideout']],guidance:'The eastern sea passage toward Mossdeep is source-listed as inaccessible until Team Aqua is defeated in Lilycove. Confirm the obstruction has cleared and regional Surf access separately; entering Lilycove, entering the hideout and later Dive use are distinct.',sources:['https://pokemmo.shoutwiki.com/wiki/Route_124',guide]}
];
function list(){return rows.map(r=>({...r,sources:[...r.sources],checkpoints:r.checkpoints.map(([id,label])=>({id,label}))}));}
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
