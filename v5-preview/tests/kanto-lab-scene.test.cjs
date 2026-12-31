'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),V=require('../v5-incremental-map-viewer.js'),{fixture,mutate}=require('./kanto-lab-scene-fixtures.cjs');
test('verified original lab gets an explicit scripted transfer, never a generated corridor',async()=>{
 const f=fixture(),j=await V.planKantoStarterOpening(f);assert.deepEqual(j.rooms.map(r=>r.section),['4_1','4_0','3_0']);assert.equal(j.scriptedLab.to,'4_3');assert.equal(j.scriptedLab.door.key,'w2');assert.equal(j.scriptedLab.back.key,'w0');assert.equal(j.rooms.some(r=>r.section==='4_3'),false);
 for(const mode of ['stale-lab-door','incomplete-lab']){const bad=await V.planKantoStarterOpening(mutate(fixture(),mode));assert.equal(bad.scriptedLab,undefined,mode);assert.equal(bad.from,'4_1');}
});
test('starter lab original scene requires both named actors and all three exact choices',()=>{
 const f=fixture(),p=V.kantoLabStarterProof(f.lab);assert.deepEqual(p.actors,[f.oak,f.gary]);assert.deepEqual(p.choices.map(c=>c.name),['Bulbasaur','Squirtle','Charmander']);
 for(const mode of ['missing-choice','stale-oak','stale-gary','duplicate-gary','incomplete-lab'])assert.equal(V.kantoLabStarterProof(mutate(fixture(),mode).lab),null,mode);
});
test('first rival trigger follows recorded starter phase only and shows original event row, not walking path',()=>{
 const f=fixture();assert.equal(V.kantoRivalScope(f.region,f.release,f.directory,f.rivalTargets),true);
 assert.deepEqual(V.kantoLabRivalProof(f.lab,f.rival,f.matcher),{actor:f.gary,tiles:[[5,8],[6,8],[7,8]]});
 for(const change of [{hasPrior:false},{prior:null},{lookupOnly:true},{arrival:{}},{kantoLabRival:false},{goal:{...f.rival,id:'other'}}])assert.equal(V.kantoRivalScope(f.region,f.release,f.directory,{...f.rivalTargets,...change}),false);
 for(const mode of ['stale-gary','duplicate-gary','incomplete-lab']){const x=mutate(fixture(),mode);assert.equal(V.kantoLabRivalProof(x.lab,x.rival,x.matcher),null,mode);}
 const x=mutate(fixture(),'blocked-rival-trigger');assert.deepEqual(V.kantoLabRivalProof(x.lab,x.rival,x.matcher),{actor:x.gary,tiles:null});
});
