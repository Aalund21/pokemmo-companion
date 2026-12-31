'use strict';
const a=require('node:assert/strict'),test=require('node:test'),V=require('../v5-incremental-map-viewer.js'),{fixture}=require('./sinnoh-gym-approach-fixtures.cjs');
test('Hearthome Contest Hall dialogue retains preceding room, exact two city doorways and gym foyer; no guessed puzzle path',async()=>{
 const f=fixture(),j=await V.planGuideDoorwayApproach(f.args);
 a.ok(j);a.equal(j.cityGymApproach,true);a.equal(j.from,'117');a.equal(j.to,'91');a.equal(j.foyer,'88');a.equal(j.partial,true);
 a.deepEqual(j.rooms.map(r=>[r.section,r.entry?.key,r.exit?.key,r.walkSupported]),[['117',undefined,'w0',false],['86','w2','w8',true],['88','w3',undefined,false]]);
 a.deepEqual(f.reads,['117','86','88']);a.equal(j.destinationLeg,false);
 f.sections['86'].walkGrid=Buffer.alloc(4096).toString('base64');
 const blocked=await V.planGuideDoorwayApproach(f.args);a.ok(blocked);a.equal(blocked.rooms[1].walkSupported,false);
});
test('Hearthome approach rejects mismatched prior/area, competing or stale doors and unreviewed gym identity',async()=>{
 for(const mode of ['stale-actor','stale-door','wrong-foyer','wrong-puzzle','duplicate-crossing','conditional','missing-floor','wrong-source','uncovered-source']){const f=fixture();
  if(mode==='stale-actor')f.sections['117'].markers[0].script=123;
  if(mode==='stale-door')f.sections['86'].markers[1].arrival=[5,8];
  if(mode==='wrong-foyer')f.directory.groups[f.area].splice(1,1);
  if(mode==='wrong-puzzle')f.sections['88'].markers[2].z=4;
  if(mode==='duplicate-crossing')f.sections['117'].markers.push({...f.sections['117'].markers[1],key:'w99',x:15});
  if(mode==='conditional')f.sections['86'].markers[1].conditional=true;
  if(mode==='missing-floor')f.sections['88'].complete_terrain=false;
  if(mode==='wrong-source')f.args.targets.originCanonicalArea='Solaceon Town';
  if(mode==='uncovered-source')f.sections['117'].bounds=[1,1,2,2];
  a.equal(await V.planGuideDoorwayApproach(f.args),null,mode);
 }
});
test('Vista Lighthouse dialogue retains original floor and manual elevator only; never chooses a dynamic transfer or draws a route',async()=>{
 const f=fixture('sunyshore'),j=await V.planGuideDoorwayApproach(f.args);
 a.ok(j);a.equal(j.manualLift,true);a.equal(j.from,'164');a.equal(j.to,'156');a.equal(j.sourceLeg,false);a.equal(j.destinationLeg,false);
 a.deepEqual(j.rooms,[{section:'164',entry:null,exit:null,next:null,walkSupported:false}]);a.deepEqual(f.reads,['164']);
 f.sections['164'].markers[0].x=7;a.equal(await V.planGuideDoorwayApproach(f.args),null);
});
