'use strict';
const Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs'),F=require('./kanto-bill-cerulean-fixtures.cjs');
const routeId='kanto:route-5',tunnelId='kanto:underground-route-5-6',cityId=F.cityId,entryKey=JSON.stringify([cityId,'exits','handoff:'+routeId]),exitKey=JSON.stringify([routeId,'exits','handoff:'+tunnelId]);
const portal=(key,x,z,target,arrival,target_warp)=>({key,type:'warp',status:'linked',x,z,target,arrival,target_warp,reciprocal:true});
const room=(w,h,markers)=>({bounds:[0,0,w,h],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),cells:[{x:0,z:0,w,h}],markers});
function fixture(prior=F.misty){
 const f=F.fixture(prior),route5=room(48,40,[portal('w0',31,31,'1_30',[6,8],1)]),entrance=room(15,10,[portal('w1',6,8,'3_23',[31,31],0)]);
 Object.assign(f.directory.names,{'3_23':'Route 5','1_30':'Underground Path · North entrance'});f.directory.groups['Route 5']=['3_23'];f.directory.groups['Underground Path']=['1_30'];
 Object.assign(f.sections,{'3_23':route5,'1_30':entrance});
 const goal=Q.guideObjectiveDescriptor(R.read('Route 5','Kanto'),exitKey),cityTargets={goal:{region:'Kanto',area:'Cerulean City',routeId:cityId,kind:'boundary-reference',id:'handoff:'+routeId,section:'3_3'},prior:f.targets.goal,hasPrior:true,kantoCeruleanSouth:true},routeTargets={goal,prior:null,hasPrior:false,navigationArrival:'Cerulean City',kantoRoute5Approach:true,exitRelease:f.release};
 return {...f,route5,entrance,cityTargets,routeTargets,targets:cityTargets};
}
module.exports={fixture,routeId,tunnelId,cityId,entryKey,exitKey};
