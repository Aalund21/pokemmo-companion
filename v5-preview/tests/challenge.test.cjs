const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-challenge.js');
const now=Date.UTC(2026,11,2,20),start=now-3600000,route={id:'johto:route-30',region:'Johto',name:'Route 30',trainers:[{id:'a',name:'Joey',requires:[]},{id:'b',name:'Mikey',requires:[]}],items:[{id:'c',name:'Potion',requires:[]},{id:'d',name:'Gift',choiceGroup:'g',requires:[]},{id:'e',name:'Other Gift',choiceGroup:'g',requires:[]}]},key=(kind,id)=>JSON.stringify([route.id,kind,id]),species={imported:true,pokemon:[{id:16,name:'Pidgey',obtainable:true,rows:[{method:'Grass'},{method:'Horde'}]},{id:19,name:'Rattata',obtainable:true,rows:[{method:'Grass'}]}]},make=(mode='rush',opts={})=>C.newRun({id:'one',name:'Test run',at:start,mode,...opts},now),tools={completion:(r,k,x,checks)=>({done:checks[key(k,x.id)]===true,excluded:!!x.choiceGroup&&r.items.some(y=>y.id!==x.id&&y.choiceGroup===x.choiceGroup&&checks[key(k,y.id)]),conflict:false}),objectiveAccess:()=>({status:'Listed field access met',allowed:true})};
test('playthrough presets preserve progress and unknown mandatory status is not optional',()=>{
 let run=make();run=C.classify(run,route,'trainers','a',{status:'required',evidence:'Reviewed story battle',confirmed:true});run=C.classify(run,route,'trainers','b',{status:'optional',evidence:'Reviewed bypass',confirmed:true});
 let q=C.areaObjectives(run,route,{},tools,[]);assert.equal(q.selected.length,1);assert.equal(q.rows.find(x=>x.name==='Mikey').state,'skipped-optional');assert.equal(q.rows.find(x=>x.name==='Potion').state,'classification-review');
 run=C.updateRules(run,{mode:'completion'});q=C.areaObjectives(run,route,{[key('trainers','a')]:true},tools,[]);assert.equal(q.selected.length,2);assert.equal(q.rows.find(x=>x.name==='Joey').state,'done');assert.equal(q.rows.find(x=>x.name==='Gift').state,'choice-review');assert.equal(run.classifications.length,2);
});
test('strict area catch mode needs actual reviewed catches and coverage; global OT is distinct',()=>{
 let run=make('story',{catchMode:'area'});assert.equal(C.areaGate(run,route,species,{16:{ot:true},19:{ot:true}}).allowed,false);
 run=C.reviewCoverage(run,route,{confirmed:true,evidence:'Reviewed imported table'});run=C.recordCatch(run,route,species,{speciesId:'16',at:now,method:'Grass',confirmed:true,ot:true},now);
 assert.equal(C.recordCatch(run,route,species,{speciesId:'16',at:now,method:'Grass',confirmed:true,ot:true},now),run);
 assert.throws(()=>C.recordCatch(run,route,species,{speciesId:16,at:now,method:'Horde',confirmed:true,ot:true},now));
 assert.equal(C.areaGate(run,route,species,{}).missing,1);
 run=C.recordCatch(run,route,species,{speciesId:'19',at:now,method:'Grass',confirmed:true},now);
 assert.equal(C.areaGate(run,route,species,{}).allowed,true);
 assert.equal(C.areaGate(run,{...route,id:'other'},species,{}).allowed,false);
 assert.equal(C.areaGate(run,route,{...species,imported:false},{}).allowed,false);
 assert.equal(C.areaGate(C.updateRules(run,{mode:'story',catchMode:'global-ot'}),route,species,{16:{ot:true},19:{ot:true}}).allowed,true);
});
test('shiny flags alone never satisfy area catch; exceptions are scoped to exact run area',()=>{
 let run=make('story',{shinyMode:'both'});run=C.reviewCoverage(run,route,{confirmed:true,evidence:'Reviewed table'});
 assert.equal(C.areaGate(run,route,species,{16:{shiny:true,ot:true}}).allowed,false);
 run=C.recordCatch(run,route,species,{speciesId:16,at:now,method:'Grass',confirmed:true,ot:true,shiny:true},now);
 assert.equal(C.areaGate(run,route,species,{}).allowed,true);
 assert.equal(C.teamGate(run,[{id:'a',confirmed:true,shiny:true}]).allowed,true);
 assert.equal(C.teamGate(run,[{id:'a',confirmed:true,shiny:true,trade:true}]).allowed,false);
 assert.equal(C.teamGate(run,[]).allowed,false);
 let other=make('story',{shinyMode:'area'});other=C.exception(other,route,{key:'shiny',reason:'Verified exception',at:now,confirmed:true},now);assert.equal(C.areaGate(other,route,species,{}).rows.find(x=>x.key==='shiny').state,'exception');assert.equal(C.areaGate(other,{...route,id:'other'},species,{}).rows.find(x=>x.key==='shiny').state,'missing');
});
test('next path prioritizes required markers and refuses exit while unresolved goals remain',()=>{
 let run=make('completion');run=C.classify(run,route,'trainers','a',{status:'required',evidence:'Story',confirmed:true});
 const map={id:'m',tileGrid:{},markers:[{x:0,y:0},{x:1,y:0},{x:2,y:0}]},checks={},t={...tools,manualNavigationStatus:p=>({current:!!p,point:p}),mappedObjectives:()=>[{key:key('trainers','a'),mapId:'m',index:0,valid:true,routeAllowed:true},{key:key('trainers','b'),mapId:'m',index:1,valid:true,routeAllowed:true},{key:key('items','c'),mapId:'m',index:2,valid:true,routeAllowed:true}]},T={cellAt:(g,p)=>({col:p.x,row:p.y}),multiFindBatch:(maps,links,from,targets)=>({rows:targets.map(x=>({id:x.id,steps:1})),best:{id:targets[0].id,result:{status:'Connected',steps:[from,targets[0].point]}}}),multiFind:()=>({status:'Connected',steps:[]})},pos={mapId:'m',col:0,row:1};
 let q=C.nextAreaPath(run,route,species,{},checks,[map],[],pos,pos,[],t,T,{exitConfirmed:true},now);assert.equal(q.target.id,key('trainers','a'));
 q=C.nextAreaPath(run,route,species,{}, {[key('trainers','a')]:true,[key('trainers','b')]:true,[key('items','c')]:true},[map],[],pos,pos,[],t,T,{exitConfirmed:true},now);assert.equal(q.route,null);assert.ok(q.status.includes('pending'));
 q=C.nextAreaPath(run,route,species,{}, {[key('trainers','a')]:true,[key('trainers','b')]:true,[key('items','c')]:true,[key('items','d')]:true},[map],[],pos,pos,[],t,T,{exitConfirmed:true},now);assert.equal(q.route.status,'Connected');assert.equal(q.target,null);
});
