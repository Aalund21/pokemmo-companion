'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),R=require('./regional-room-appearance-fixtures.cjs');
const specs=[
 {area:'Pokémon Mansion',room:'mansion-west-drop',id:'1_61',label:'Pokémon Mansion · 3F',target:'1_59',targetLabel:'Pokémon Mansion · 1F',warps:[['w3',18,18,7,19,22],['w4',19,18,8,20,22],['w6',20,18,8,20,22]],x:18,z:18,width:3,height:1,note:/western drop/},
 {area:'Victory Road',room:'victory-road-boulder-drop',id:'1_41',label:'Victory Road · 3F',target:'1_40',targetLabel:'Victory Road · 2F',warps:[['w4',34,18,8,34,19]],boulder:{key:'object7',type:'object',graphics:97,x:33,z:18},x:34,z:18,width:1,height:1,note:/boulder drop/}
];
for(const spec of specs)test('Kanto drop cue: '+spec.room+' exact original warp metadata, no travel claim',()=>{
 const ref=R.read(spec.area,'Kanto'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'rooms',spec.room])),directory={unit:1,names:{[spec.id]:spec.label,[spec.target]:spec.targetLabel},groups:{[spec.area]:[spec.id,spec.target]}};
 const marks=spec.warps.map(([key,x,z,target_warp,ax,az])=>({key,type:'warp',status:'linked',x,z,target:spec.target,target_warp,arrival:[ax,az]}));if(spec.boulder)marks.push(spec.boulder);
 const section={bounds:[0,0,60,50],complete_terrain:true,cells:[{x:0,z:0,w:60,h:50}],markers:marks};
 const read=(v=section,dir=directory,d=goal)=>V.guideKantoDropCue(dir,'Kanto',spec.id,v,d,Q.guideRoomMatch);
 const cue=read();assert(cue);assert.deepEqual([cue.x,cue.z,cue.width,cue.height],[spec.x,spec.z,spec.width,spec.height]);assert.match(cue.note,spec.note);assert.match(cue.note,/unverified/);assert(!('target' in cue||'path' in cue));
 for(const bad of [{target:'1_60'},{target_warp:99},{arrival:[1,1]},{x:marks[0].x+1},{footprint:[2,1]},{status:'unresolved'},{referenceMapOnly:true}])assert.equal(read({...section,markers:[{...marks[0],...bad},...marks.slice(1)]}),null);
 assert.equal(read({...section,markers:marks.slice(1)}),null);
 assert.equal(read({...section,markers:[...marks,{...marks[0],key:'duplicate'}]}),null);
 assert.equal(read({...section,complete_terrain:false}),null);
 assert.equal(read(section,{...directory,names:{...directory.names,[spec.target]:'Wrong floor'}}),null);
 if(spec.boulder)assert.equal(read({...section,markers:[...marks.slice(0,-1),{...spec.boulder,graphics:1}]}),null);
});
for(const spec of specs)test('completed original drop preserves destination landing candidates: '+spec.room,async()=>{
 const ref=R.read(spec.area,'Kanto'),prior=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'rooms',spec.room])),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([ref.routeId,'exits',spec.room==='mansion-west-drop'?'mansion-basement-stairs':'victory-road-return-ladder']));
 assert(prior&&goal);const directory={unit:1,names:{[spec.id]:spec.label,[spec.target]:spec.targetLabel},groups:{[spec.area]:[spec.id,spec.target]}};
 const marks=spec.warps.map(([key,x,z,target_warp,ax,az])=>({key,type:'warp',status:'linked',x,z,target:spec.target,target_warp,arrival:[ax,az]}));if(spec.boulder)marks.push(spec.boulder);
 const wrap=markers=>({bounds:[0,0,60,50],complete_terrain:true,cells:[{x:0,z:0,w:60,h:50}],markers});
 const land=(spec.room==='mansion-west-drop'?[['w7',19,22,3,18,18],['w8',20,22,4,19,18]]:[['w8',34,19,4,34,18]]).map(([key,x,z,target_warp,ax,az])=>({key,type:'warp',status:'linked',x,z,target:spec.id,target_warp,arrival:[ax,az]}));
 let reads=[],source=wrap(marks),destination=wrap(land);
 const args={client:{section:async(region,id,release)=>{reads.push([region,id,release]);return {section:id===spec.id?source:destination}}},region:'BPRE',release:'a'.repeat(64),directory,targets:{goal,prior,hasPrior:true},roomMatcher:Q.guideRoomMatch};
 const result=await V.verifyKantoDropArrival(args);assert.deepEqual(result.points,land.map(({key,x,z,target,target_warp,arrival})=>({key,x,z,target,target_warp,arrival})));assert.equal(result.section,spec.target);assert.match(result.note,/unverified/);assert.deepEqual(reads.map(x=>x[1]),[spec.id,spec.target]);
 for(const bad of [{...args,targets:{...args.targets,hasPrior:false}},{...args,targets:{...args.targets,prior:{...prior,id:'wrong'}}},{...args,targets:{...args.targets,goal:{...goal,section:'wrong'}}},{...args,targets:{...args.targets,arrival:{}}}]){
  const n=reads.length;assert.equal(await V.verifyKantoDropArrival(bad),null);assert.equal(reads.length,n);
 }
 destination=wrap([{...land[0],arrival:[0,0]},...land.slice(1)]);assert.deepEqual((await V.verifyKantoDropArrival(args)).points,[]);
 destination=wrap(land);source=wrap([{...marks[0],target_warp:99},...marks.slice(1)]);assert.deepEqual((await V.verifyKantoDropArrival(args)).points,[]);
});
