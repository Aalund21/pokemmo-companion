const test=require('node:test'),assert=require('node:assert/strict'),C=require('../v5-challenge.js');
const now=Date.UTC(2026,11,2,20),start=now-3600000,route={id:'johto:synthetic-challenge-area',region:'Johto',name:'Synthetic challenge area',trainers:[{id:'a',name:'Joey',requires:[]},{id:'b',name:'Mikey',requires:[]}],items:[{id:'c',name:'Potion',requires:[]},{id:'d',name:'Gift',choiceGroup:'g',requires:[]},{id:'e',name:'Other Gift',choiceGroup:'g',requires:[]}]},key=(kind,id)=>JSON.stringify([route.id,kind,id]),species={imported:true,pokemon:[{id:16,name:'Pidgey',obtainable:true,rows:[{method:'Grass'},{method:'Horde'}]},{id:19,name:'Rattata',obtainable:true,rows:[{method:'Grass'}]}]},make=(mode='rush',opts={})=>C.newRun({id:'one',name:'Test run',at:start,mode,...opts},now),tools={completion:(r,k,x,checks)=>({done:checks[key(k,x.id)]===true,excluded:!!x.choiceGroup&&r.items.some(y=>y.id!==x.id&&y.choiceGroup===x.choiceGroup&&checks[key(k,y.id)]),conflict:false}),objectiveAccess:()=>({status:'Listed field access met',allowed:true})};
test('playthrough presets preserve progress and unknown mandatory status is not optional',()=>{
 let run=make();run=C.classify(run,route,'trainers','a',{status:'required',evidence:'Reviewed story battle',confirmed:true});run=C.classify(run,route,'trainers','b',{status:'optional',evidence:'Reviewed bypass',confirmed:true});
 let q=C.areaObjectives(run,route,{},tools,[]);assert.equal(q.selected.length,1);assert.equal(q.rows.find(x=>x.name==='Mikey').state,'skipped-optional');assert.equal(q.rows.find(x=>x.name==='Potion').state,'classification-review');
 run=C.updateRules(run,{mode:'completion'});q=C.areaObjectives(run,route,{[key('trainers','a')]:true},tools,[]);assert.equal(q.selected.length,2);assert.equal(q.rows.find(x=>x.name==='Joey').state,'done');assert.equal(q.rows.find(x=>x.name==='Gift').state,'choice-review');assert.equal(run.classifications.length,2);
});
test('strict area catch mode needs actual reviewed catches and coverage; global OT is distinct',()=>{
 let run=make('story',{catchMode:'area'});assert.equal(C.areaGate(run,route,species,{16:{ot:true},19:{ot:true}}).allowed,false);
 run=C.reviewCoverage(run,route,{confirmed:true,evidence:'Reviewed imported table'},species);run=C.recordCatch(run,route,species,{speciesId:'16',at:now,method:'Grass',confirmed:true,ot:true},now);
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
 let run=make('story',{shinyMode:'both'});run=C.reviewCoverage(run,route,{confirmed:true,evidence:'Reviewed table'},species);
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

test('coverage review expires if species or encounter conditions change',()=>{
 let run=make('story',{catchMode:'global-ot'});run=C.reviewCoverage(run,route,{confirmed:true,evidence:'Exact imported table'},species);
 const dex={16:{ot:true},19:{ot:true}};
 assert.equal(C.areaGate(run,route,species,dex).allowed,true);
 const changed={...species,pokemon:species.pokemon.map(p=>p.id===16?{...p,rows:[...p.rows,{method:'Grass',season:'Winter'}]}:p)};
 assert.equal(C.areaGate(run,route,changed,dex).allowed,false);
 assert.equal(C.areaGate(run,route,{...species,pokemon:[...species.pokemon].reverse()},dex).allowed,true);
 assert.throws(()=>C.reviewCoverage(run,route,{confirmed:true,evidence:'Unknown'}, {...species,imported:false}));
});
test('whole party snapshots validate starter exception, shiny status, origin and evolution separately',()=>{
 let run=make('story',{shinyMode:'team',starterException:true}),n=Array.from({length:20},(_,i)=>'Species '+(i+1));
 const starter={speciesId:1,variant:'normal',origin:'starter',stage:'original'},shiny={speciesId:16,variant:'shiny',origin:'caught',stage:'original'},f={at:now,confirmed:true,members:[starter,shiny]};
 run=C.reviewParty(run,f,n,now);assert.equal(C.reviewedTeam(run,now).allowed,true);
 assert.equal(C.reviewedTeam(C.updateRules(run,{mode:'story',shinyMode:'team',starterException:false}),now).allowed,false);
 assert.throws(()=>C.reviewParty(run,{...f,members:[starter,starter]},n,now));
 assert.throws(()=>C.reviewParty(run,{...f,at:now-1000},n,now));
 const unknown=C.reviewParty(run,{...f,members:[{...shiny,origin:'unknown'}]},n,now);assert.equal(C.reviewedTeam(unknown,now).allowed,false);
 const evolved=C.reviewParty(run,{...f,members:[{...shiny,stage:'evolved'}]},n,now);assert.equal(C.reviewedTeam(evolved,now).allowed,false);
 assert.equal(C.reviewedTeam(C.updateRules(evolved,{mode:'story',shinyMode:'team',allowEvolution:true}),now).allowed,true);
});
test('encounter routing needs reviewed exact method and current matching zone; shiny-only hunt needs verified shiny eligibility',()=>{
 const collection={imported:true,pokemon:[{id:16,name:'Pidgey',obtainable:true,rows:[{location:'Route 30',method:'Grass',season:'Spring'},{location:'Route 30',method:'Grass',season:'Winter'}]}]},row=collection.pokemon[0].rows[0];
 const maps=[{id:'m',region:'Johto',tileGrid:{},encounterZones:[{}]},{id:'wrong',region:'Kanto',tileGrid:{},encounterZones:[{}]}],A={zoneDexProgress:(m,i)=>({area:'Route 30',method:'Grass',label:'Grass',zone:{accessCol:2,accessRow:3},species:[{id:16,obtainable:true}]})};
 let run=make('story',{shinyMode:'area'}),gate=C.areaGate(run,route,collection,{});
 assert.equal(C.huntTargets(run,route,collection,gate,maps,new Map(),A,now).targets.length,0);
 const f={speciesId:16,rowKey:C.rowKey(row),at:now,confirmed:true,status:'available',shiny:'unknown',evidence:'Reviewed current conditions'};
 run=C.reviewMethod(run,route,collection,f,now);assert.equal(C.huntTargets(run,route,collection,gate,maps,new Map(),A,now).targets.length,0);
 run=C.reviewMethod(run,route,collection,{...f,shiny:'available'},now);const q=C.huntTargets(run,route,collection,gate,maps,new Map(),A,now);
 assert.equal(q.targets.length,1);assert.equal(q.targets[0].point.mapId,'m');assert.equal(q.targets[0].shiny,true);
 assert.equal(C.huntTargets(run,route,collection,gate,maps,new Map(),{zoneDexProgress:()=>null},now).targets.length,0);
 assert.throws(()=>C.reviewMethod(run,route,collection,{...f,rowKey:'unlisted'},now));
 const changed={...collection,pokemon:[{...collection.pokemon[0],rows:[{...row,season:'Autumn'}]}]};
 assert.equal(C.huntTargets(run,route,changed,C.areaGate(run,route,changed,{}),maps,new Map(),A,now).targets.length,0);
});

test('reviewed log catch links to one area and preserves exact event identity',()=>{
 const run=make('story',{catchMode:'area'}),e={kind:'catch',source:'reviewed-local-log',targetId:'16',name:'Pidgey',at:now,key:JSON.stringify(['catch','16',now])},f={confirmed:true,method:'Grass',shiny:false};
 const q=C.linkReviewedCatch(run,route,species,e,f,now);
 assert.equal(q.catches[0].ot,true);assert.equal(q.catches[0].evidenceKey,e.key);
 assert.equal(C.linkReviewedCatch(q,route,species,e,f,now),q);
 assert.throws(()=>C.linkReviewedCatch(q,{...route,id:'another'},species,e,f,now));
 assert.throws(()=>C.linkReviewedCatch(q,route,species,e,{...f,shiny:true},now));
 assert.throws(()=>C.linkReviewedCatch(run,route,species,{...e,key:'altered'},f,now));
 assert.throws(()=>C.recordCatch(q,{...route,id:'other'},species,{speciesId:16,at:now,method:'Grass',confirmed:true},now));
});
test('deferred optional access and encounter requirements reactivate when available without counting as completed',()=>{
 let run=make('completion',{catchMode:'area'}),blocked={...tools,objectiveAccess:()=>({status:'Listed field access missing',allowed:false})};
 run=C.classify(run,route,'items','c',{status:'optional',evidence:'Verified optional',confirmed:true});
 run=C.classify(run,route,'trainers','a',{status:'required',evidence:'Verified mandatory',confirmed:true});
 const f={confirmed:true,at:now,reason:'Needs Surf',trigger:'Unlock Surf'};
 assert.throws(()=>C.deferObjective(run,route,species,{},blocked,[],{...f,key:key('trainers','a')},now));
 run=C.deferObjective(run,route,species,{},blocked,[],{...f,key:key('items','c')},now);
 assert.equal(C.areaObjectives(run,route,{},blocked,[]).rows.find(x=>x.name==='Potion').state,'deferred');
 assert.equal(C.areaObjectives(run,route,{},tools,[]).rows.find(x=>x.name==='Potion').state,'selected');
 run=C.reviewAvailability(run,route,species,{speciesId:16,status:'deferred',confirmed:true,evidence:'Season unavailable'});
 run=C.deferObjective(run,route,species,{},blocked,[],{...f,key:'species:16'},now);
 assert.equal(C.areaGate(run,route,species,{}).rows.find(x=>x.key==='species:16').state,'deferred');
 const summary=C.progressSummary(run,C.areaObjectives(run,route,{},blocked,[]),C.areaGate(run,route,species,{}));
 assert.equal(summary.deferred,2);assert.equal(summary.done,0);
 run=C.reviewAvailability(run,route,species,{speciesId:16,status:'available',confirmed:true,evidence:'Season now available'});
 assert.equal(C.areaGate(run,route,species,{}).rows.find(x=>x.key==='species:16').state,'missing');
 run=C.revisitObjective(run,route.id,key('items','c'));
 assert.equal(C.areaObjectives(run,route,{},blocked,[]).rows.find(x=>x.name==='Potion').state,'access-review');
});
test('completion summary keeps coverage and mutually exclusive choices in denominator and separates exceptions',()=>{
 let run=make('completion',{catchMode:'area'}),o=C.areaObjectives(run,route,{},tools,[]),g=C.areaGate(run,route,species,{}),a=C.progressSummary(run,o,g);
 assert.equal(a.total,7);assert.equal(a.done,0);
 run=C.reviewCoverage(run,route,{confirmed:true,evidence:'Reviewed coverage'},species);g=C.areaGate(run,route,species,{});
 const b=C.progressSummary(run,o,g);assert.equal(b.total,a.total);assert.equal(b.done,1);
 run=C.exception(run,route,{key:'species:16',reason:'Explicit exception',at:now,confirmed:true},now);
 const c=C.progressSummary(run,C.areaObjectives(run,route,{[key('items','d')]:true},tools,[]),C.areaGate(run,route,species,{}));
 assert.equal(c.total,a.total);assert.equal(c.done,2);assert.equal(c.exceptions,1);assert.equal(c.percent,28);
});

test('strict progression blocks earlier deferrals and exceptions without erasing records',()=>{
 let run=make('completion',{catchMode:'area',progression:'flexible'}),blocked={...tools,objectiveAccess:()=>({status:'Listed field access missing',allowed:false})};
 run=C.classify(run,route,'items','c',{status:'optional',evidence:'Optional item',confirmed:true});
 run=C.reviewAvailability(run,route,species,{speciesId:16,status:'deferred',confirmed:true,evidence:'Seasonal'});
 const f={confirmed:true,at:now,reason:'Unavailable',trigger:'Return when available'};
 run=C.deferObjective(run,route,species,{},blocked,[],{...f,key:key('items','c')},now);
 run=C.deferObjective(run,route,species,{},blocked,[],{...f,key:'species:16'},now);
 run=C.exception(run,route,{key:'species:19',reason:'Explicit exception',confirmed:true,at:now},now);
 run=C.reviewCoverage(run,route,{confirmed:true,evidence:'Reviewed table'},species);
 assert.equal(C.areaGate(run,route,species,{}).allowed,true);
 const strict=C.updateRules(run,{mode:'completion',catchMode:'area',progression:'strict'});
 assert.equal(strict.deferrals.length,2);assert.equal(strict.exceptions.length,1);
 assert.equal(C.areaGate(strict,route,species,{}).allowed,false);
 assert.equal(C.areaObjectives(strict,route,{},blocked,[]).rows.find(x=>x.name==='Potion').state,'access-review');
 assert.throws(()=>C.deferObjective(strict,route,species,{},blocked,[],{...f,key:'species:16'},now));
 assert.throws(()=>C.exception(strict,route,{key:'species:19',reason:'Waiver',confirmed:true,at:now},now));
 const later=C.updateRules(strict,{mode:'completion',catchMode:'area',progression:'return-later'});
 assert.equal(C.areaGate(later,route,species,{}).rows.find(x=>x.key==='species:16').state,'deferred');
 assert.equal(C.areaGate(later,route,species,{}).rows.find(x=>x.key==='species:19').state,'review');
 assert.equal(C.areaGate(later,route,species,{}).allowed,false);
 assert.equal(C.areaGate(run,route,species,{}).rows.find(x=>x.key==='species:19').state,'exception');
});
test('return queue separates ready, waiting and resolved objectives and does not invent cross-region routes',()=>{
 let run=make('completion',{catchMode:'area'}),blocked={...tools,objectiveAccess:()=>({status:'Listed field access missing',allowed:false})};
 run=C.classify(run,route,'items','c',{status:'optional',evidence:'Optional item',confirmed:true});
 run=C.reviewAvailability(run,route,species,{speciesId:16,status:'deferred',confirmed:true,evidence:'Seasonal'});
 const f={confirmed:true,at:now,reason:'Unavailable',trigger:'Return when available'};
 run=C.deferObjective(run,route,species,{},blocked,[],{...f,key:key('items','c')},now);
 run=C.deferObjective(run,route,species,{},blocked,[],{...f,key:'species:16'},now);
 const startArea={id:'start',region:route.region,name:'Start',trainers:[],items:[]};
 const t={...tools,referencePath:(rs,from,to,opts)=>{assert.equal(from,'start');assert.equal(to,route.id);assert.equal(opts.avoidUnreviewedThrough,true);return {status:'Source-listed chain',steps:[{to}],unknownRequirements:false}}};
 let q=C.returnQueue(run,[route,startArea],()=>species,{},t,[],{},'start');
 assert.equal(q[0].name,'Potion');assert.equal(q[0].state,'ready');assert.equal(q[0].travel.steps.length,1);assert.equal(q[1].state,'waiting');
 q=C.returnQueue(run,[route],()=>species,{[key('items','c')]:true},tools,[],{},route.id);
 assert.equal(q.find(x=>x.name==='Potion').state,'done');
 const foreign={...startArea,region:'Kanto'};
 q=C.returnQueue(run,[route,foreign],()=>species,{},t,[],{},foreign.id);
 assert.equal(q[0].travel,null);
 q=C.returnQueue(run,[foreign],()=>species,{},t,[],{},foreign.id);
 assert.equal(q[0].state,'reference-review');
 assert.throws(()=>C.deferObjective(run,route,species,{},tools,null,{...f,key:key('items','c')},now));
});

test('sourced mandatory objectives cannot be downgraded, optional stays optional, unknown stays unknown',()=>{
 const r={id:'johto:route-30',region:'Johto',name:'Route 30',trainers:[{id:'npc:johto:route-30:joey',name:'Joey'}],items:[{id:'mystery-egg',name:'Mystery Egg'}]},run=make('rush');
 assert.equal(C.objectiveClass(r,'items',r.items[0]),'required');
 assert.equal(C.objectiveClass(r,'trainers',r.trainers[0]),'unknown');
 assert.throws(()=>C.classify(run,r,'items','mystery-egg',{status:'optional',confirmed:true,evidence:'Incorrect override'}));
 assert.equal(C.sourceNotes(r).objectives.length,2);
 assert.equal(C.objectiveClass({id:'kanto:mt-moon'},'items',{id:'moon-ground'}),'optional');
});
test('planning a required fossil alternative allows its path before actual pickup',()=>{
 const r={id:'kanto:mt-moon',region:'Kanto',name:'Mt. Moon',trainers:[],items:[{id:'dome',name:'Dome Fossil',choiceGroup:'fossil'},{id:'helix',name:'Helix Fossil',choiceGroup:'fossil'}]},k=id=>JSON.stringify([r.id,'items',id]),t={...tools,checkpoint:(rs,key)=>{const entry=r.items.find(x=>k(x.id)===key);return entry?{route:r,entry,kind:'items'}:null},completion:(r,kind,x,checks)=>({done:checks[k(x.id)]===true,excluded:r.items.some(y=>y.id!==x.id&&checks[k(y.id)]===true),conflict:false})};
 let run=make('rush'),q=C.areaObjectives(run,r,{},t,[]);
 assert.equal(q.selected.length,0);assert.equal(q.unresolved.length,2);
 run=C.chooseObjective(run,r,{},t,{key:k('dome'),confirmed:true});
 q=C.areaObjectives(run,r,{},t,[]);
 assert.equal(q.selected.length,1);assert.equal(q.selected[0].key,k('dome'));assert.equal(q.selected[0].required,true);
 assert.equal(q.rows.find(x=>x.key===k('helix')).state,'choice-pending');
 assert.equal(C.progressSummary(run,q,{rows:[]}).done,0);
 q=C.areaObjectives(run,r,{[k('dome')]:true},t,[]);
 assert.equal(C.progressSummary(run,q,{rows:[]}).done,1);assert.equal(q.selected.length,0);
});
test('unlinked mandatory temporary story capture requires its own confirmation and never counts as a local catch',()=>{
 const r={id:'unova:n-s-castle',region:'Unova',name:"N's Castle",items:[],trainers:[]},run=make('rush',{catchMode:'area'}),q=C.areaObjectives(run,r,{},tools,[]);
 assert.equal(q.unresolved.length,1);assert.equal(q.unresolved[0].state,'story-review');
 assert.throws(()=>C.reviewStory(run,r,{key:q.rows[0].key,at:now,evidence:'Story action',confirmed:false},now));
 const done=C.reviewStory(run,r,{key:q.rows[0].key,at:now,evidence:'Completed mandatory temporary story catch',confirmed:true},now);
 assert.equal(C.areaObjectives(done,r,{},tools,[]).unresolved.length,0);assert.equal(done.catches.length,0);
});

test('large objective lists search later chunks, choose shortest path and retain unreachable diagnostics',()=>{
 const r={id:'johto:synthetic-large-area',region:'Johto',name:'Large area',trainers:[],items:Array.from({length:205},(_,i)=>({id:String(i),name:'Item '+i,requires:[]}))};
 const k=i=>JSON.stringify([r.id,'items',String(i)]),m={id:'m',tileGrid:{},markers:r.items.map((_,i)=>({x:i,y:0}))},p={mapId:'m',col:0,row:0},calls=[];
 const t={...tools,completion:()=>({done:false,excluded:false,conflict:false}),manualNavigationStatus:p=>({current:!!p,point:p}),mappedObjectives:()=>r.items.map((_,i)=>({key:k(i),mapId:'m',index:i,valid:true,routeAllowed:true}))};
 const T={cellAt:(g,p)=>({col:p.x,row:p.y}),multiFindBatch:(maps,links,from,targets)=>{
  calls.push(targets.length);
  const rows=targets.map(x=>({id:x.id,steps:x.id===k(100)?5:x.id===k(204)?1:null}));
  const best=rows.find(x=>x.steps!==null);
  return {rows,best:best?{id:best.id,result:{status:'Connected',steps:Array(best.steps+1).fill(from)}}:null};
 }};
 const q=C.nextAreaPath(make('completion'),r,species,{}, {},[m],[],p,p,[],t,T,{exitConfirmed:true},now);
 assert.deepEqual(calls,[100,100,5]);assert.equal(q.target.id,k(204));assert.equal(q.unreachable.length,203);assert.equal(q.objectives.selected.length,205);
});
test('large hunt lists search later zones and still require catch confirmation',()=>{
 const collection={imported:true,pokemon:[{id:16,name:'Pidgey',obtainable:true,rows:[{location:'Synthetic area',method:'Grass'}]}]};
 let run=make('story',{shinyMode:'area'});
 run=C.reviewMethod(run,route,collection,{speciesId:16,rowKey:C.rowKey(collection.pokemon[0].rows[0]),at:now,confirmed:true,status:'available',shiny:'available',evidence:'Synthetic reviewed conditions'},now);
 const r={...route,items:[],trainers:[]},m={id:'m',region:'Johto',tileGrid:{},encounterZones:Array.from({length:101},()=>({}))},p={mapId:'m',col:0,row:0},calls=[];
 const t={...tools,manualNavigationStatus:p=>({current:!!p,point:p}),mappedObjectives:()=>[]};
 const A={zoneDexProgress:(m,i)=>({area:'Synthetic area',method:'Grass',label:'Zone '+i,zone:{accessCol:i,accessRow:0},species:[{id:16,obtainable:true}]})};
 const T={multiFindBatch:(maps,links,from,targets,access,avoid,avoidEncounters)=>{
  calls.push([targets.length,avoidEncounters]);const found=targets.find(x=>x.point.col===100);
  return {rows:targets.map(x=>({id:x.id,steps:x===found?1:null})),best:found?{id:found.id,result:{status:'Connected',steps:[from,found.point]}}:null};
 }};
 const q=C.nextAreaPath(run,r,collection,{}, {},[m],[],p,p,[],t,T,{atlas:A,encounterIndex:new Map(),exitConfirmed:true,avoidEncounters:true},now);
 assert.deepEqual(calls,[[100,false],[1,false]]);assert.equal(q.target.point.col,100);assert.equal(q.unreachable.length,100);assert.equal(q.gate.allowed,false);assert.match(q.status,/catch before advancing/);
});
