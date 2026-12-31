'use strict';
const Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs'),R=require('./regional-room-appearance-fixtures.cjs');
const release='9'.repeat(64),code='CPUE';
function room(bounds,markers,blocked=false){
 const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;
 return {bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,blocked?0:3).toString('base64'),cells:[{x,z,w,h}],markers};
}
const warp=(key,x,z,target,arrival)=>({key,type:'warp',status:'linked',x,z,target,arrival,footprint:[1,1]});
function marker(id){const r=L.regionalActorRecords.find(x=>x.code===code&&(x.npcId===id||x.trainerId===id));if(!r)throw Error(id);return L.regionalMarkerAnnotation(code,r.section,r)}
function fixture(which='hearthome'){
 const isHearthome=which==='hearthome',area=isHearthome?'Hearthome City':'Sunyshore City',alias=isHearthome?'Contest Hall':'Vista Lighthouse',route='sinnoh:'+which+'-city',priorId=isHearthome?'interaction:sinnoh:hearthome-city:fantina-contest':'interaction:sinnoh:sunyshore-city:volkner-lighthouse',goalId='npc:'+route+':gym-leader-'+(isHearthome?'fantina':'volkner');
 const priorKey=JSON.stringify([route,'npcs',priorId]),goalKey=JSON.stringify([route,'trainers',goalId]),prior=Q.guideObjectiveDescriptor(R.read(alias,'Sinnoh'),priorKey),goal=Q.guideObjectiveDescriptor(R.read(area,'Sinnoh'),goalKey),source=prior.section,target=goal.section;
 const sourceActor=marker(priorId),leader=marker(goalId);
 const names=isHearthome?{'117':alias,'86':area,'88':area+' · Gym entrance','91':area+' · Gym leader room','89':area+' · Gym trainer room 1','90':area+' · Gym trainer room 2'}:{'164':alias,'150':area,'156':area+' · Gym leader room'};
 const groups={[alias]:[source],[area]:isHearthome?['86','88','89','90','91']:['150','156']};
 // A large urban group must not prevent the explicitly reviewed two-door approach.
 for(let n=1000;n<1014;n++){names[n]=area+' · unrelated room '+n;groups[area].push(String(n))}
 const directory={unit:32,names,groups};
 const sections=isHearthome?{
  '117':room([0,0,1,1],[sourceActor,warp('w0',16,13,'86',[479,691])]),
  '86':room([14,21,16,23],[warp('w2',479,691,'117',[16,13]),warp('w8',499,697,'88',[4,8])]),
  '88':room([0,0,1,1],[warp('w3',4,8,'86',[499,697]),warp('w2',12,7,'91',[3,12]),warp('w4',11,3,'91',[4,12])]),
  '91':room([0,0,1,1],[leader])
 }:{'164':room([0,0,1,1],[sourceActor,{key:'w0',type:'warp',status:'unresolved',x:6,z:9,target:'dynamic',footprint:[1,1]}]),'156':room([0,0,1,1],[leader])};
 const reads=[],client={async section(region,id){reads.push(id);if(region!==code||!sections[id])throw Error('Unreviewed room');return {section:sections[id]}}};
 const targets={goal,prior,hasPrior:true,originArea:alias,originCanonicalArea:area};
 const args={client,region:code,release,directory,targets,matcher:Q.guideObjectiveMarker,warpMatcher:Q.guideWarpMarker};
 return {args,area,alias,route,priorKey,goalKey,source,target,sections,directory,reads,release};
}
module.exports={fixture,release,code};
