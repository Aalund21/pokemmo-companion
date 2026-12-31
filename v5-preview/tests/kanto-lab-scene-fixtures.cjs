'use strict';
const B=require('./kanto-opening-fixtures.cjs'),L=require('../beta-map-content-links.cjs'),Q=require('../v5-map-npc-card.js');
const labId='4_3',rivalKey=JSON.stringify([B.route,'trainers','npc:kanto:pallet-gary-first']);
function fixture(){
 const f=B.fixture(),{directory,sections,ref}=f;
 directory.names[labId]='Pallet Town · Professor Oak’s lab';directory.groups[B.area].push(labId);
 sections['3_0'].markers.push({key:'w2',type:'warp',status:'linked',x:16,z:13,target:labId,arrival:[6,12],target_warp:0,reciprocal:true});
 const find=k=>L.regionalMarkerAnnotation(B.code,labId,L.regionalActorRecords.find(m=>m.code===B.code&&m.section===labId&&m.key===k));
 const oak=find('object3'),gary=find('object7'),choices=[['object4',8],['object5',9],['object6',10]].map(([key,x])=>({key,type:'object',graphics:59,x,z:4,script:'unresolved',role:'Item ball appearance'}));
 const lab={bounds:[0,0,13,14],complete_terrain:true,cells:[{x:0,z:0,w:13,h:14}],walkGridUnit:1,walkGrid:Buffer.alloc(13*14,3).toString('base64'),markers:[oak,gary,...choices,{key:'w0',type:'warp',status:'linked',x:6,z:12,target:'3_0',arrival:[16,13],target_warp:2,reciprocal:true},{key:'w1',type:'warp',status:'linked',x:7,z:12,target:'3_0',arrival:[16,13],target_warp:2,reciprocal:false},{key:'w2',type:'warp',status:'linked',x:5,z:12,target:'3_0',arrival:[16,13],target_warp:2,reciprocal:false}]};
 f.sprites[B.code][72]={...f.sprites[B.code][71]};f.sprites[B.code][59]={...f.sprites[B.code][71]};sections[labId]=lab;
 const rival=Q.guideObjectiveDescriptor(ref,rivalKey),rivalTargets={goal:rival,prior:f.goal,hasPrior:true,kantoLabRival:true};
 return {...f,lab,oak,gary,choices,rival,rivalTargets,rivalKey};
}
function mutate(f,mode){
 if(mode==='stale-lab-door')f.lab.markers.find(m=>m.key==='w0').target_warp=1;
 if(mode==='missing-choice')f.lab.markers=f.lab.markers.filter(m=>m.key!=='object5');
 if(mode==='stale-oak')f.oak.graphics=999;
 if(mode==='stale-gary')f.gary.graphics=999;
 if(mode==='duplicate-gary')f.lab.markers.push({...f.gary});
 if(mode==='blocked-rival-trigger')f.lab.markers.push({key:'block',type:'object',x:6,z:8});
 if(mode==='incomplete-lab')f.lab.complete_terrain=false;
 return f;
}
module.exports={...B,labId,rivalKey,fixture,mutate};
