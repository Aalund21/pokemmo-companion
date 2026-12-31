'use strict';
const Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs');
const code='BPRE',region='Kanto',area='Route 25',route='kanto:route-25',release='d'.repeat(64),exitKey=JSON.stringify([route,'exits','handoff:kanto:route-24']),priorKey=JSON.stringify([route,'rooms','bill-ticket']);
const portal=(key,x,z,target,arrival,target_warp,reciprocal=true)=>({key,type:'warp',status:'linked',x,z,target,arrival,target_warp,reciprocal});
function room(w,h,markers){return {bounds:[0,0,w,h],cells:[{x:0,z:0,w,h}],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),markers}}
function fixture(){
 const ref=R.read(area,region),prior=Q.guideObjectiveDescriptor(ref,priorKey),actor={key:prior.appearanceKey,type:'object',script:prior.appearanceScript,graphics:prior.appearanceGraphics,x:prior.appearanceX,z:prior.appearanceZ},human={key:prior.alternateKey,type:'object',script:prior.alternateScript,graphics:prior.alternateGraphics,x:prior.alternateX,z:prior.alternateZ};
 const directory={unit:1,names:{'30_0':prior.label,'3_44':area,'3_43':'Route 24'},groups:{[area]:['30_0','3_44'],'Route 24':['3_43']}};
 // Source-reviewed original portal identities and layout dimensions. The
 // passable cells are synthetic; no current game path or spawn is implied.
 const inside=room(15,11,[portal('w0',6,9,'3_44',[51,4],0,false),portal('w1',7,9,'3_44',[51,4],0),portal('w2',8,9,'3_44',[51,4],0,false),actor,human]),outside=room(72,20,[portal('w0',51,4,'30_0',[7,9],1)]),west=room(24,40,[]);
 const sections={'30_0':inside,'3_44':outside,'3_43':west},targets={goal:prior,prior,hasPrior:true,kantoBillDeparture:true};
 return {ref,prior,targets,region:code,release,directory,sections,inside,outside,west,roomMatcher:Q.guideRoomMatch,appearance:Q.guideRoomAppearance,alternate:Q.guideRoomAlternateAppearance,client:{async section(_,id){return {section:sections[id]}}}};
}
function changeGrid(s,fn){const g=Buffer.from(s.walkGrid,'base64');fn(g);s.walkGrid=g.toString('base64')}
function mutate(f,mode){
 if(mode==='stale-door')f.inside.markers[1].arrival[0]=50;
 if(mode==='competing-door')f.inside.markers.push({...f.inside.markers[1],key:'different'});
 if(mode==='missing-third-tile')f.inside.markers.splice(2,1);
 if(mode==='stale-bill')f.inside.markers[3].graphics=999;
 if(mode==='partial-cottage')f.inside.complete_terrain=false;
 if(mode==='outdoor-door-stale')f.outside.markers[0].target_warp=2;
 if(mode==='wrong-directory')f.directory.groups['Other']=['30_0'];
 if(mode==='wrong-outdoor-label')f.directory.names['3_44']='Unmatched outdoor map';
 if(mode==='no-west-grid')delete f.west.walkGrid;
 if(mode==='no-outdoor-grid')delete f.outside.walkGrid;
 if(mode==='blocked-west')changeGrid(f.west,g=>{for(let z=0;z<40;z++)g[z*24+23]=0;});
 if(mode==='different-elevation')changeGrid(f.west,g=>{for(let z=0;z<40;z++)g[z*24+23]=2;});
 if(mode==='blocked-outdoor')changeGrid(f.outside,g=>{for(let z=0;z<20;z++)g[z*72+25]=0;});
 if(mode==='one-crossing'){changeGrid(f.west,g=>{for(let z=0;z<40;z++)g[z*24+23]=z===11?3:0;});}
 return f;
}
module.exports={fixture,mutate,code,region,area,route,release,exitKey,priorKey};
