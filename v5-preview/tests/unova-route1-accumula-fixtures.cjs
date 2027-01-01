'use strict';
const L=require('../beta-map-content-links.cjs');
const view=(zone,label,matrix,w,h,cells,markers,referenceWalks=[])=>({zone,label,kind:'native',matrix,w,h,cells:cells.map(([x,y])=>({id:0,x,y,size:1})),markers,referenceWalks});
function actor(area,key,x,y){const r=L.records.find(m=>m.area===area&&m.key===key);if(!r)throw Error('Missing reviewed actor '+key);return {key,type:r.type,script:r.script,x:x/32,y:y/32,conditional:true,...L.markerAnnotation(area,key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})};}
function fixture(){
 const north={key:'verified:route1-north',type:'adjacent',walkable:true,nativeSeam:true,sourceReference:true,x:55.5/32,y:.5/32,conditional:false,arrivalKey:'verified:accumula-south',destination:{name:'Accumula Town',zone:397,matrix:'0',arrival:[23.5/32,31.5/32]},hitbox:[1+21/32,0,1+26/32,1/32]},
 south={key:'verified:accumula-south',type:'adjacent',walkable:true,nativeSeam:true,sourceReference:true,x:23.5/32,y:31.5/32,conditional:false,arrivalKey:north.key,destination:{name:'Route 1',zone:317,matrix:'0',arrival:[55.5/32,.5/32]},hitbox:[21/32,31/32,26/32,1]},
 bianca=actor('Route 1','317:actor:4',54.5,4.5),juniper=actor('Accumula Town','398:actor:2',7.5,18.5),n=actor('Accumula Town','397:actor:11',17.5,14.5),
 entrance={key:'397:0',type:'warp',x:28.5/32,y:17.5/32,accumulaStoryDoor:true,conditional:false,arrivalKey:'398:0',destination:{name:'Accumula Town',zone:398,arrival:[6.5/32,19.5/32]}},
 exit={key:'398:0',type:'warp',x:6.5/32,y:19.5/32,accumulaStoryDoor:true,footprint:[3,1],conditional:false,arrivalKey:'397:0',destination:{name:'Accumula Town',zone:397,matrix:'0',arrival:[28.5/32,17.5/32]}},
 landmark={key:'397:actor:6',type:'actor',x:28.5/32,y:18.5/32,conditional:true,script:8,accumulaDoorLandmark:true,referenceCandidate:true,referenceKind:'interaction',label:'Original professor appearance by Center entrance'};
 const routeWalk={from:bianca.key,to:north.key,points:[[54.5,3.5],[54.5,2.5],[54.5,1.5],[54.5,.5],[55.5,.5]],candidateApproach:true},
 townWalk={from:south.key,to:landmark.key,points:[...Array.from({length:13},(_,i)=>[23.5,31.5-i]),[24.5,19.5],[25.5,19.5],[25.5,18.5],[26.5,18.5],[27.5,18.5]],candidateApproach:true},
 nWalk={from:n.key,to:landmark.key,points:[[17.5,13.5],[17.5,12.5],[18.5,12.5],[19.5,12.5],[20.5,12.5],[21.5,12.5],[21.5,13.5],[21.5,14.5],[21.5,15.5],[21.5,16.5],[22.5,16.5],[22.5,17.5],[23.5,17.5],[23.5,18.5],[23.5,19.5],[24.5,19.5],[25.5,19.5],[25.5,18.5],[26.5,18.5],[27.5,18.5]],candidateApproach:true};
 return {version:'v122',areas:[{name:'Route 1',views:[view(317,'Outdoor map','0',2,3,[[1,0],[1,1],[0,1],[0,2]],[north,bianca],[routeWalk])]},{name:'Accumula Town',views:[view(397,'Outdoor map','0',1,1,[[0,0]],[south,entrance,landmark,n],[townWalk,nWalk]),view(398,'Section 398',null,1,1,[[0,0]],[exit,juniper])]}],regional:[{matrix:'0',season:'Standard',cells:[{x:24,y:20,id:0,size:1,name:'Accumula Town'},{x:24,y:21,id:0,size:1,name:'Route 1'}],labels:[{name:'Accumula Town',x:24.5,y:20.5},{name:'Route 1',x:24.5,y:21.5}],access:[]}]};
}
module.exports={fixture};
