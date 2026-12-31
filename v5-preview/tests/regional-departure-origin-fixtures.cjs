'use strict';
const Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs'),L=require('../beta-map-content-links.cjs');
const cases=[
 {region:'Johto',code:'IPKE',unit:32,area:'Sprout Tower',route:'johto:sprout-tower',to:'Violet City',toRoute:'johto:violet-city',source:'156',exit:'110',outside:'73',sourceLabel:'Sprout Tower · 3F',exitLabel:'Sprout Tower · 1F',kind:'items',prior:'flash',keys:['o3']},
 {region:'Johto',code:'IPKE',unit:32,area:'Burned Tower',route:'johto:burned-tower',to:'Ecruteak City',toRoute:'johto:ecruteak-city',source:'217',exit:'7',outside:'78',sourceLabel:'Burned Tower · B1F',exitLabel:'Burned Tower · 1F',kind:'npcs',prior:'interaction:johto:burned-tower:beasts-scene',keys:['o0','o1','o2'],roomOnly:true},
 {region:'Hoenn',code:'BPEE',unit:1,area:'Granite Cave',route:'hoenn:granite-cave',to:'Route 106',toRoute:'hoenn:route-106',source:'24_10',exit:'24_7',outside:'0_21',sourceLabel:'Granite Cave · Steven’s room',exitLabel:'Granite Cave · 1F',kind:'items',prior:'steel-wing',keys:['object0']},
 {region:'Hoenn',code:'BPEE',unit:1,area:'Cave of Origin',route:'hoenn:cave-of-origin',to:'Sootopolis City',toRoute:'hoenn:sootopolis-city',source:'24_42',exit:'24_37',outside:'0_7',sourceLabel:'Cave of Origin · B1F',exitLabel:'Cave of Origin · Entrance',kind:'npcs',prior:'interaction:hoenn:cave-of-origin:wallace-sky-pillar',keys:['object0']},
 {region:'Kanto',code:'BPRE',unit:1,area:'Pokémon Mansion',route:'kanto:pokemon-mansion',to:'Cinnabar Island',toRoute:'kanto:cinnabar-island',source:'1_62',exit:'1_59',outside:'3_8',sourceLabel:'Pokémon Mansion · B1F',exitLabel:'Pokémon Mansion · 1F',kind:'items',prior:'secret-key-14',keys:['object5']},
 {region:'Kanto',code:'BPRE',unit:1,area:'Silph Co.',route:'kanto:silph-co',to:'Saffron City',toRoute:'kanto:saffron-city',source:'1_57',exit:'1_47',outside:'3_10',sourceLabel:'Silph Co. · 11F',exitLabel:'Silph Co. · 1F',kind:'items',prior:'11f-master-ball',keys:['object0']},
 {region:'Kanto',code:'BPRE',unit:1,area:'Silph Co.',route:'kanto:silph-co',to:'Saffron City',toRoute:'kanto:saffron-city',source:'1_57',exit:'1_47',outside:'3_10',sourceLabel:'Silph Co. · 11F',exitLabel:'Silph Co. · 1F',kind:'trainers',prior:'npc:kanto:silph-co:11f-boss-giovanni',keys:['object2']},
 {region:'Kanto',code:'BPRE',unit:1,area:'S.S. Anne',route:'kanto:s-s-anne',to:'Vermilion City',toRoute:'kanto:vermilion-city',source:'1_11',exit:'1_4',outside:'3_5',sourceLabel:'S.S. Anne · Captain’s office',exitLabel:'S.S. Anne · Entrance',kind:'items',prior:'hm-cut-12',keys:['object0']},
 {region:'Hoenn',code:'BPEE',unit:1,area:'Aqua Hideout',route:'hoenn:aqua-hideout',to:'Lilycove City',toRoute:'hoenn:lilycove-city',source:'24_25',exit:'24_23',outside:'0_5',sourceLabel:'Aqua Hideout · B2F',exitLabel:'Aqua Hideout · 1F',kind:'trainers',prior:'npc:hoenn:aqua-hideout:aqua-admin-matt-9',keys:['object0']},
 {region:'Johto',code:'IPKE',unit:32,area:'Team Rocket HQ',route:'johto:team-rocket-hq',to:'Mahogany Town',toRoute:'johto:mahogany-town',source:'248',exit:'247',outside:'116',sourceLabel:'Team Rocket HQ · B2F',exitLabel:'Team Rocket HQ · Entrance',kind:'items',prior:'b2f-hm-whirlpool',keys:['o0']}
];
const release='e'.repeat(64);
function fixture(c){
 const ref=R.read(c.area,c.region),desc=(kind,id)=>Q.guideObjectiveDescriptor(ref,JSON.stringify([c.route,kind,id]));
 const prior=desc(c.kind,c.prior),goal=desc('exits','handoff:'+c.toRoute);
 const obj=c.keys.map(k=>{const r=L.regionalActorRecords.find(x=>x.code===c.code&&x.section===c.source&&x.key===k)||L.regionalRecords.find(x=>x.code===c.code&&x.section===c.source&&x.key===k);return L.regionalMarkerAnnotation(c.code,c.source,{...r,...(r.originalName?{nativeItemName:r.originalName}:{})});});
 const directory={unit:c.unit,names:{[c.source]:c.sourceLabel,[c.exit]:c.exitLabel,[c.outside]:c.to},groups:{[c.area]:[c.source,c.exit],[c.to]:[c.outside]}};
 const section=markers=>{
  const xs=markers.map(m=>m.x),zs=markers.map(m=>m.z),x=Math.max(0,Math.floor(Math.min(...xs)/c.unit)-1),z=Math.max(0,Math.floor(Math.min(...zs)/c.unit)-1),w=Math.ceil((Math.max(...xs)+2)/c.unit)+1-x,h=Math.ceil((Math.max(...zs)+2)/c.unit)+1-z;
  return {bounds:[x,z,x+w,z+h],cells:[{x,z,w,h}],complete_terrain:true,markers};
 };
 const wire=d=>({key:d.key,type:d.type,status:d.status,x:d.x,z:d.z,target:d.target,arrival:d.arrival.slice(),...(d.target_warp!==undefined?{target_warp:d.target_warp}:{})});
 // Exact original exit/reciprocal records, but no fabricated internal link.
 const sections={[c.source]:section(obj),[c.exit]:section([wire(goal.goal)]),[c.outside]:section([wire(goal.reciprocal)])};
 const targets={goal,prior,hasPrior:true,exitRelease:release};
 return {directory,sections,targets,prior,goal,ref,obj,release,matcher:Q.guideObjectiveMarker,groupMatcher:Q.guideRegionalSceneGroupMarkers,client:{async section(_,id){return {section:sections[id]}}}};
}
module.exports={cases,fixture,release};
