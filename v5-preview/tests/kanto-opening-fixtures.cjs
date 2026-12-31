'use strict';
const Q=require('../v5-map-npc-card.js'),R=require('./regional-room-appearance-fixtures.cjs'),L=require('../beta-map-content-links.cjs');
const code='BPRE',region='Kanto',area='Pallet Town',route='kanto:pallet-town',id='interaction:kanto:pallet-town:oak-starter-approach',key=JSON.stringify([route,'npcs',id]),release='c'.repeat(64);
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
function portal(key,x,z,target,arrival,target_warp,reciprocal=true){return {key,type:'warp',status:'linked',x,z,target,arrival,target_warp,reciprocal};}
function room(w,h,markers){return {bounds:[0,0,w,h],cells:[{x:0,z:0,w,h}],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(w*h,3).toString('base64'),markers};}
function fixture(){
 const ref=R.read(area,region),goal=Q.guideObjectiveDescriptor(ref,key),raw=L.regionalActorRecords.find(x=>x.code===code&&x.section==='3_0'&&x.key==='object2'),actor=L.regionalMarkerAnnotation(code,'3_0',raw);
 const directory={unit:1,names:{'4_1':'Pallet Town · Player’s house 2F','4_0':'Pallet Town · Player’s house 1F','3_0':area},groups:{[area]:['3_0','4_0','4_1']}};
 // Original portal/actor identities; grids are deliberately synthetic, not measured gameplay.
 const sections={'4_1':room(13,11,[portal('w0',10,2,'4_0',[10,2],2)]),'4_0':room(13,11,[portal('w0',5,8,'3_0',[6,7],0,false),portal('w1',4,8,'3_0',[6,7],0),portal('w2',10,2,'4_1',[10,2],0),portal('w3',3,9,'3_0',[6,7],0,false),{key:'object0',type:'object',x:8,z:4}]),'3_0':room(20,20,[portal('w0',6,7,'4_0',[4,8],1),actor])};
 const targets={goal,hasPrior:false,prior:null,kantoOpening:true};
 return {ref,goal,actor,targets,directory,sections,release,region:code,sprites:{[code]:{71:{src:image,w:16,h:24}}},matcher:Q.guideObjectiveMarker,client:{async section(_,id){return {section:sections[id]}}}};
}
function mutate(f,mode){
 const {sections,directory}=f;
 if(mode==='stale-stairs')sections['4_1'].markers[0].target_warp=1;
 if(mode==='ambiguous-stairs')sections['4_1'].markers.push({...sections['4_1'].markers[0],key:'other'});
 if(mode==='missing-1f')sections['4_0'].complete_terrain=false;
 if(mode==='stale-door')sections['4_0'].markers.find(m=>m.key==='w1').arrival=[7,7];
 if(mode==='no-downstairs-grid')delete sections['4_0'].walkGrid;
 if(mode==='no-outdoor-grid')delete sections['3_0'].walkGrid;
 if(mode==='blocked-trigger')sections['3_0'].markers.push({key:'block',type:'object',x:12,z:1});
 if(mode==='stale-oak')sections['3_0'].markers[1].graphics=999;
 if(mode==='duplicate-oak')sections['3_0'].markers.push({...sections['3_0'].markers[1]});
 if(mode==='wrong-group')directory.groups['Other']=['4_1'];
 if(mode==='blocked-walk'){const grid=Buffer.from(sections['3_0'].walkGrid,'base64');for(let x=0;x<20;x++)grid[4*20+x]=0;sections['3_0'].walkGrid=grid.toString('base64');}
 return f;
}
module.exports={code,region,area,route,id,key,release,fixture,mutate};
