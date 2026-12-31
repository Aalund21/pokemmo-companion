/* Exact existing textual map metadata and synthetic terrain/image fixtures only. */
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs'),V=require('../v5-incremental-map-viewer.js');
const raw=fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'),read=require('../beta-npc-references.cjs').createReferenceIndex(raw),routes=new Map(JSON.parse(raw.trim().replace(/^const V5Routes=/,'').replace(/;$/,'')).map(r=>[r.id,r]));
const {release,image}=require('./guide-arrival-expansion-fixtures.cjs');
const cases=[
 ['johto:goldenrod-tunnel','reviewed-battles-201'],['johto:goldenrod-tunnel','reviewed-battles-202'],
 ['hoenn:mt-pyre','reviewed-battles-24-22'],['kanto:rocket-warehouse','reviewed-battles-1-114'],
 ['sinnoh:lake-verity','reviewed-battles-312'],['kanto:silph-co','reviewed-battles-1-51'],['kanto:silph-co','reviewed-battles-1-53'],['kanto:silph-co','reviewed-battles-1-55'],
 ['kanto:rocket-game-corner','reviewed-battles-1-42'],['kanto:rocket-game-corner','reviewed-battles-1-45'],
 ['johto:goldenrod-radio-tower','reviewed-battles-186'],['johto:goldenrod-radio-tower','reviewed-battles-187'],['johto:goldenrod-radio-tower','reviewed-battles-188'],
 ['sinnoh:mt-coronet','reviewed-battles-209'],['sinnoh:mt-coronet','reviewed-battles-216'],
 ['johto:team-rocket-hq','reviewed-battles-247'],['johto:team-rocket-hq','reviewed-battles-248'],['johto:team-rocket-hq','reviewed-battles-249'],
 ['hoenn:aqua-hideout','reviewed-battles-24-23'],['hoenn:aqua-hideout','reviewed-battles-24-24'],['hoenn:aqua-hideout','reviewed-battles-24-25'],
 ['hoenn:magma-hideout','reviewed-battles-24-86'],['hoenn:magma-hideout','reviewed-battles-24-88'],['hoenn:magma-hideout','reviewed-battles-24-89'],['hoenn:magma-hideout','reviewed-battles-24-90'],['hoenn:magma-hideout','reviewed-battles-24-91'],
 ['hoenn:seafloor-cavern','reviewed-battles-24-28'],['kanto:mt-moon','rocket-moon-b2f-room'],['johto:slowpoke-well','rocket-well-b1f-room'],['hoenn:magma-hideout','mmo-floor-24_87']
];
function sectionFor(markers,unit){
 const xs=markers.map(m=>Math.floor(m.x/unit)),zs=markers.map(m=>Math.floor(m.z/unit)),x=Math.min(...xs),z=Math.min(...zs),x1=Math.max(...xs)+1,z1=Math.max(...zs)+1;
 return {bounds:[x,z,x1,z1],complete_terrain:true,cells:[{x,z,w:x1-x,h:z1-z,image:'terrain'}],markers};
}
function fixture(row){
 const [routeId,room]=row,r=routes.get(routeId),region=r.region,code=V.codes[region],unit=['BPRE','BPEE'].includes(code)?1:32,ref=read(r.name,region),key=JSON.stringify([routeId,'rooms',room]),goal=Q.guideObjectiveDescriptor(ref,key),proof=Q.regionalRoomAppearanceRefs(ref,goal);
 assert(goal&&proof,room);assert(proof.actors.length>0);
 const id=goal.section,rawActors=proof.actors.map(a=>{
  const found=L.regionalActorRecords.filter(m=>m.code===code&&m.section===id&&m.key===a.key&&m.npcId===a.npcId&&m.script===a.script&&m.name===a.label&&m.source===a.source&&!m.trainerId);
  assert.equal(found.length,1,room+' '+a.key);return found[0];
 });
 const markers=rawActors.map(r=>L.regionalMarkerAnnotation(code,id,{...r,...(r.originalTrainerId!==undefined?{trainerId:r.originalTrainerId}:{})}));
 assert(markers.every(m=>m.referenceCandidate&&m.referenceNpc&&!m.referenceTrainer));
 const directory={unit,names:{[id]:goal.label,other:goal.group+' · Other floor'},groups:{[goal.group]:[id,'other']}};
 assert.equal(V.guideRoomSection(directory,goal,Q.guideRoomMatch),id,room);
 const s=sectionFor(markers,unit),sprites=Object.fromEntries(markers.map(m=>[m.graphics,{src:image,w:16,h:24}]));
 return {r,region,code,unit,ref,key,goal,proof,id,directory,s,markers,sprites,rawActors};
}
module.exports={cases,fixture,read,routes,sectionFor,release,image};
