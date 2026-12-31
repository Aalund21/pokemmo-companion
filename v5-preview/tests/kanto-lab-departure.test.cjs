'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),V=require('../v5-incremental-map-viewer.js'),{fixture,mutate}=require('./kanto-lab-departure-fixtures.cjs');
test('recorded rival and Dex leave the original lab via its real town doorway, not a Route 1 warp',async()=>{
 for(const kind of ['rival','dex']){const f=fixture(kind),j=await V.planKantoLabDeparture(f);assert.ok(j);assert.equal(j.from,'4_3');assert.equal(j.to,'3_0');assert.equal(j.door.key,'w0');assert.equal(j.back.key,'w2');assert.equal(j.sourceLeg,kind==='dex');assert.equal(j.destinationLeg,false);assert.equal(j.kantoLabDeparture,true);}
 const without=await V.planKantoLabDeparture(mutate(fixture('dex'),'missing-facing'));assert.equal(without.sourceLeg,false);
});
test('lab departure requires exact last objective, source marker and reciprocal doorway',async()=>{
 for(const mode of ['stale-lab-door','stale-gary','duplicate-gary','incomplete-lab'])assert.equal(await V.planKantoLabDeparture(mutate(fixture(),mode)),null,mode);
 for(const change of [{hasPrior:false},{prior:null},{lookupOnly:true},{arrival:{}},{kantoLabDeparture:false},{goal:{...fixture().targets.goal,id:'other'}}]){const f=fixture();Object.assign(f.targets,change);assert.equal(await V.planKantoLabDeparture(f),null);}
});
test('north grass approach from the lab door is a different reference from an active Oak encounter or boundary crossing',()=>{
 const f=fixture(),s=f.sections['3_0'],entry=s.markers.find(m=>m.key==='w2'),p=V.kantoLabNorthApproach(s,entry,f.directory);assert.deepEqual(p.tiles,[[12,1],[13,1]]);assert.ok(p.walk.length>1);assert.equal(p.walk.at(-1)[1],1.5);assert.equal(V.kantoLabNorthApproach(s,s.markers[0],f.directory),null);
 for(const mode of ['blocked-outdoor','no-outdoor-grid']){const g=mutate(fixture(),mode),z=g.sections['3_0'],r=V.kantoLabNorthApproach(z,z.markers.find(m=>m.key==='w2'),g.directory);assert.ok(r);assert.equal(r.walk,null);}
});
