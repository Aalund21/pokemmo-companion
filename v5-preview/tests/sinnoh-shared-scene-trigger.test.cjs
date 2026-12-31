'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../v5-map-npc-card.js'),C=require('../v5-challenge.js'),V=require('../v5-incremental-map-viewer.js');
const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
const {cases,fixture}=require('./sinnoh-shared-scene-trigger-fixtures.cjs');
for(const c of cases)test(c.room+' exact shared original trigger and separate player marks',()=>{
 const route=require('../routes/'+c.route.replace(':','-')+'.json'),before=JSON.stringify(route),ref=lookup(c.area,'Sinnoh'),goal=Q.guideObjectiveDescriptor(ref,JSON.stringify([c.route,'rooms',c.room]));
 const {actors,trigger}=fixture(c);
 assert.equal(V.guideRoomSection({names:{[c.section]:c.label},groups:{[c.area]:[c.section]}},goal,Q.guideRoomMatch),c.section);
 assert.equal(Q.guideRoomTrigger(goal,c.section,[...actors,trigger]),trigger);
 for(const field of ['key','type','script','variable','value','x','z','width','length']){
  const wrong={...trigger,[field]:typeof trigger[field]==='number'?trigger[field]+1:'incorrect'};
  assert.equal(Q.guideRoomTrigger(goal,c.section,[...actors,wrong]),null,field);
 }
 for(const values of [[trigger],[actors[0],trigger],[actors[1],trigger],[...actors,actors[0],trigger],[...actors,trigger,trigger]])assert.equal(Q.guideRoomTrigger(goal,c.section,values),null);
 assert.equal(Q.guideRoomTrigger(goal,'999',[...actors,trigger]),null);
 assert.equal(Q.guideRoomTrigger({...goal,triggerX:0},c.section,[...actors,trigger]),null);
 assert.equal(Q.guideObjectiveMarker(goal,c.section,[...actors,trigger]),null);
 for(const [kind,id] of c.keys){
  const key=JSON.stringify([c.route,kind,id]);const mapped=C.guideMapStepLocation(route,{keys:[key],action:{kind:kind==='guide-action'?'guide':kind,key},done:false});
  assert.ok(mapped);assert.equal(Q.guideObjectiveDescriptor(ref,mapped.goal).id,c.room);
 }
 assert.equal(JSON.stringify(route),before);
});
