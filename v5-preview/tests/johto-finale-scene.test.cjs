'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Q=require('../v5-map-npc-card.js'),V=require('../v5-incremental-map-viewer.js'),C=require('../v5-challenge.js'),{cases,directory,league}=require('./johto-finale-scene-fixtures.cjs');
const lookup=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'));
for(const c of cases)test(c.name+' requires exact original actor and optional event identity',()=>{
 const ref=lookup(c.area,'Johto'),route=require('../routes/'+c.route.replace(':','-')+'.json'),raw=JSON.stringify(route);
 const key=JSON.stringify([c.route,'trainers',c.id]),target=c.route===league?{keys:[key],leagueEvent:{kind:'victory',opponent:c.id}}:{keys:[key],action:{key,kind:'trainers'}},loc=C.guideMapStepLocation(route,target),goal=Q.guideObjectiveDescriptor(ref,loc.goal);
 const markers=[c.actor,c.trigger].filter(Boolean);
 assert.equal(goal.id,c.room);assert.equal(V.guideRoomSection(directory,goal,Q.guideRoomMatch),c.section);
 assert.equal(Q.guideRoomAppearance(goal,c.section,markers),c.actor);
 assert.equal(Q.guideRoomAppearance(goal,c.section,[...markers,c.actor]),null);
 assert.equal(Q.guideRoomAppearance(goal,'999',markers),null);
 for(const k of ['key','type','graphics','script','x','z','movement','flag']){
  let a={...c.actor,[k]:typeof c.actor[k]==='number'?c.actor[k]+1:'wrong'};
  assert.equal(Q.guideRoomAppearance(goal,c.section,[a]),null,k);
 }
 assert.equal(Q.guideRoomAppearance({...goal,appearanceFlag:999},c.section,markers),null);
 assert.equal(Q.guideRoomTrigger(goal,c.section,markers),c.trigger);
 if(c.trigger){
  assert.equal(Q.guideRoomTrigger(goal,c.section,[c.trigger]),null);
  assert.equal(Q.guideRoomTrigger(goal,c.section,[...markers,c.trigger]),null);
  assert.equal(Q.guideRoomTrigger(goal,c.section,[...markers,c.actor]),null);
  for(const k of Object.keys(c.trigger)){
   const bad={...c.trigger,[k]:typeof c.trigger[k]==='number'?c.trigger[k]+1:'wrong'};
   assert.equal(Q.guideRoomTrigger(goal,c.section,[c.actor,bad]),null,k);
  }
  assert.equal(goal.appearanceLandmark,undefined);
 }else{
  assert.equal(goal.appearanceLandmark,true);
  assert.equal(Q.guideRoomTrigger(goal,c.section,[c.actor,{key:'c0',type:'coordinate',script:1,x:5,z:10}]),null);
 }
 // Selection remains a reference room, not a pathfinding objective.
 assert.equal(Q.guideObjectiveMarker(goal,c.section,markers),null);
 assert.equal(JSON.stringify(route),raw);
});
