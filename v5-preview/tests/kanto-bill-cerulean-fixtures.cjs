'use strict';
const Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs'),L=require('../beta-map-content-links.cjs'),B=require('./kanto-bill-departure-fixtures.cjs');
const cityId='kanto:cerulean-city',misty='npc:kanto:cerulean-city:gym-leader-misty',rocket='npc:kanto:cerulean-city:team-rocket-grunt';
const key=id=>JSON.stringify([cityId,'trainers',id]);
const portal=(key,x,z,target,arrival,target_warp,reciprocal=true)=>({key,type:'warp',status:'linked',x,z,target,arrival,target_warp,reciprocal});
const room=(w,h,markers)=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
function fixture(id=misty){
 const f=B.fixture(),ref=R.read('Cerulean City','Kanto'),goal=Q.guideObjectiveDescriptor(ref,key(id));
 const actor=(section,trainerId)=>{
  const matches=L.regionalActorRecords.filter(m=>m.code==='BPRE'&&m.section===section&&m.trainerId===trainerId);
  if(matches.length!==1)throw Error('Missing reviewed actor: '+trainerId);
  return {...L.regionalMarkerAnnotation('BPRE',section,matches[0]),movement:id===rocket?1:0,nativeRecordedFacing:'south'};
 };
 const city=room(48,40,[portal('w4',31,21,'7_5',[8,18],1),actor('3_3',rocket)]),gym=room(20,20,[portal('w0',7,18,'3_3',[31,21],4,false),portal('w1',8,18,'3_3',[31,21],4),portal('w2',9,18,'3_3',[31,21],4,false),actor('7_5',misty)]);
 Object.assign(f.directory.names,{'3_3':'Cerulean City','7_5':'Cerulean City · Gym'});f.directory.groups['Cerulean City']=['3_3','7_5'];Object.assign(f.sections,{'3_3':city,'7_5':gym});
 f.targets={goal,prior:null,billPrior:f.prior,kantoBillCerulean:true,hasPrior:false};f.matcher=Q.guideObjectiveMarker;f.warpMatcher=Q.guideWarpMarker;
 return {...f,city,gym};
}
module.exports={fixture,key,cityId,misty,rocket};
