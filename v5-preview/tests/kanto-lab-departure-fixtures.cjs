'use strict';
const B=require('./kanto-lab-scene-fixtures.cjs'),Q=require('../v5-map-npc-card.js');
const exitKey=JSON.stringify([B.route,'exits','handoff:kanto:route-1']),dexKey=JSON.stringify([B.route,'items','oak-dex']);
function fixture(kind='rival'){
 const f=B.fixture(),prior=kind==='dex'?Q.guideObjectiveDescriptor(f.ref,dexKey):f.rival;
 // Original Oak's source says face down. The synthetic native proof includes
 // that exact reviewed facing; its absence must never invent an approach.
 f.oak.nativeFacingMode='fixed movement type';f.oak.nativeInitialFacing='south';
 return {...f,kind,targets:{goal:prior,prior,hasPrior:true,kantoLabDeparture:true}};
}
function mutate(f,mode){
 B.mutate(f,mode);
 if(mode==='blocked-outdoor'){
  const s=f.sections['3_0'],grid=Buffer.from(s.walkGrid,'base64');for(let x=0;x<20;x++)grid[5*20+x]=0;s.walkGrid=grid.toString('base64');
 }
 if(mode==='no-outdoor-grid')delete f.sections['3_0'].walkGrid;
 if(mode==='missing-facing'){delete f.oak.nativeFacingMode;delete f.oak.nativeInitialFacing;}
 return f;
}
module.exports={...B,fixture,mutate,exitKey,dexKey};
