'use strict';
// Optional area-level reference, not planner geometry, timers, or a claim of current character access.
const route14=require('./routes/unova-route-14.json');
const blackCity=require('./routes/unova-black-city.json');
const shrine=require('./routes/unova-abundant-shrine.json');
const mistralton=require('./routes/unova-mistralton-city.json');
const forest=require('./routes/kanto-berry-forest.json');
const guide='https://pokemmo.wiki/guides/pokemmo-berry-farming';
const shrineGate=['Surf','Waterfall'];
const walkOrigins=[blackCity.id,route14.id];
function unovaBerryOptions(profile){
 if(profile?.regionId!=='unova'||!Array.isArray(profile.enabledSites)||!Array.isArray(profile.confirmedFieldMoves)||!Array.isArray(profile.confirmedFlyDestinations))return [];
 const {originId,enabledSites,confirmedFieldMoves,confirmedFlyDestinations}=profile;
 const options=[];
 const add=(siteId,method,steps,requires=[])=>options.push({siteId,from:originId,method,steps,requires,sourceUrl:guide,certainty:'area-level-reference',minutes:null,plotCount:null,automaticGameActions:false});
 if(originId===mistralton.id&&enabledSites.includes(mistralton.id))add(mistralton.id,'walk',['From Mistralton Pokémon Center, head southwest past the planes toward the airport plots.']);
 if(!enabledSites.includes(shrine.id))return options;
 const currentBoundary=route14.connections.find(x=>x.name===shrine.name&&x.direction==='west');
 const blackBoundary=blackCity.connections.some(x=>x.name===route14.name&&x.direction==='north');
 // If canonical connectivity changes, do not continue to recommend these directions.
 if((originId===route14.id||originId===blackCity.id&&blackBoundary)&&shrineGate.every(x=>currentBoundary?.requires?.includes(x)&&confirmedFieldMoves.includes(x))&&currentBoundary.requires.length===shrineGate.length){
   add(shrine.id,'ground',[...(originId===blackCity.id?['Leave Black City north toward Route 14.']:[]),'Use Surf and Waterfall on Route 14 toward the western Abundant Shrine entrance.'],[...shrineGate]);
 }
 // Being able to use Fly does not confirm that the destination has been unlocked.
 if((walkOrigins.includes(originId)||originId===mistralton.id)&&confirmedFieldMoves.includes('Fly')&&confirmedFlyDestinations.includes(shrine.id)){
   add(shrine.id,'fly',['Select Abundant Shrine on your Fly map only if the destination is unlocked, then confirm where you land.'],['Fly','fly:'+shrine.id]);
 }
 return options;
}
function berryForestChecklist(){
 const berries=forest.items.filter(x=>x.kind==='hidden'&&/Berry$/i.test(x.name));
 const points=berries.filter(x=>/marked grass/i.test(x.location)).map(x=>({id:x.id,name:x.name,location:x.location}));
 // Lostelle grants this after the rescue battle, not as a marked-grass pickup.
 const rewards=forest.items.filter(x=>x.id==='iapapa-berry'&&x.kind==='gift'&&x.name==='Iapapa Berry');
 const reward=rewards.length===1?rewards[0]:null;
 return {areaId:forest.id,sourceUrl:forest.source.url,kind:'manual-collect',points,questReward:reward?{id:reward.id,name:reward.name,location:reward.location}:null,repeatability:'unknown',resetMinutes:null,automaticGameActions:false};
}
module.exports={unovaBerryOptions,berryForestChecklist};
