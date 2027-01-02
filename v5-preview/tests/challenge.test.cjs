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

test('story-locked targets remain incomplete and cannot be routed to before prerequisite evidence',()=>{
 const area={...route,trainers:[route.trainers[0]],items:[route.items[0]]};
 let run=make('completion');
 run=C.classify(run,area,'trainers','a',{status:'required',evidence:'Reviewed first stage',confirmed:true});
 run=C.classify(run,area,'items','c',{status:'required',evidence:'Reviewed later stage',confirmed:true});
 const a=key('trainers','a'),c=key('items','c'),pos={mapId:'m',col:0,row:0};
 const map={id:'m',tileGrid:{},markers:[{x:2,y:0},{x:1,y:0}]};
 const t={...tools,manualNavigationStatus:p=>({current:!!p,point:p}),mappedObjectives:()=>[{key:a,mapId:'m',index:0,valid:true,routeAllowed:true},{key:c,mapId:'m',index:1,valid:true,routeAllowed:true}]};
 const T={cellAt:(g,p)=>({col:p.x,row:p.y}),multiFindBatch:(maps,links,from,targets)=>({rows:[],best:{id:targets.at(-1).id,result:{status:'Connected',steps:[from,targets.at(-1).point]}}}),multiFind:()=>({status:'Connected',steps:[]})};
 const blockedObjectives=[{key:c,requires:[a],reason:'Story prerequisite'}];
 const find=(checks,blocked)=>C.nextAreaPath(run,area,species,{},checks,[map],[],pos,pos,[],t,T,{exitConfirmed:true,blockedObjectives:blocked},now);
 let q=find({},blockedObjectives);
 assert.equal(q.target.id,a);assert.equal(q.storyBlocked.length,1);assert.equal(q.objectives.selected.length,2);
 q=find({[a]:true},blockedObjectives);
 assert.equal(q.route,null);assert.match(q.status,/Earlier story actions/);assert.equal(q.storyBlocked[0].key,c);
 q=find({[a]:true},[]);
 assert.equal(q.target.id,c);assert.equal(q.storyBlocked.length,0);
 q=find({[a]:true,[c]:true},[]);
 assert.equal(q.route.status,'Connected');assert.equal(q.target,null);
});


test('stale planned fossil alternative cannot silently unlock progression',()=>{
 const r={id:'kanto:mt-moon',region:'Kanto',name:'Mt. Moon',trainers:[],items:[{id:'dome',name:'Dome Fossil',choiceGroup:'fossil'},{id:'helix',name:'Helix Fossil',choiceGroup:'fossil'}]},k=id=>JSON.stringify([r.id,'items',id]),t={...tools,checkpoint:(rs,key)=>{const entry=rs[0].items.find(x=>k(x.id)===key);return entry?{route:rs[0],entry,kind:'items'}:null},completion:()=>({done:false,excluded:false,conflict:false})};
 let run=C.chooseObjective(make('rush'),r,{},t,{key:k('dome'),confirmed:true});
 assert.equal(C.areaObjectives(run,r,{},t,[]).selected[0].key,k('dome'));
 const changed={...r,items:[r.items[1]]};
 const q=C.areaObjectives(run,changed,{},t,[]);
 assert.equal(q.selected.length,0);
 assert.ok(q.unresolved.some(x=>x.key===k('helix')&&x.state==='choice-review'));
 run=C.chooseObjective(run,changed,{},t,{key:k('helix'),confirmed:true});
 assert.equal(C.areaObjectives(run,changed,{},t,[]).selected[0].key,k('helix'));
});


test('partially mapped one-of objectives do not require a duplicate story confirmation',()=>{
 const r={id:'kanto:mt-moon',region:'Kanto',name:'Mt. Moon',trainers:[],items:[{id:'helix',name:'Helix Fossil',choiceGroup:'fossil'}]},k=JSON.stringify([r.id,'items','helix']),run=make('rush'),t={...tools,checkpoint:(rs,key)=>key===k?{route:rs[0],kind:'items',entry:rs[0].items[0]}:null,completion:()=>({done:false,excluded:false,conflict:false})};
 const q=C.areaObjectives(run,r,{},t,[]);
 assert.equal(q.rows.filter(x=>x.kind==='story').length,0);
 assert.ok(q.unresolved.some(x=>x.key===k&&x.state==='choice-review'));
 const selected=C.chooseObjective(run,r,{},t,{key:k,confirmed:true});
 assert.equal(C.areaObjectives(selected,r,{},t,[]).selected[0].key,k);
 assert.ok(C.areaObjectives(run,{...r,items:[]},{},t,[]).unresolved.some(x=>x.kind==='story'));
 const dreamyard={id:'unova:dreamyard',region:'Unova',items:[],trainers:[{id:'npc:unova:dreamyard:grunt-1',name:'Grunt'}]};
 assert.ok(C.areaObjectives(run,dreamyard,{},t,[]).unresolved.some(x=>x.kind==='story'));
});


test('unmapped story confirmation is scoped to the exact missing checkpoints',()=>{
 const a={id:'unova:dreamyard',items:[],trainers:[{id:'npc:unova:dreamyard:grunt-1',name:'Grunt 1'}]},b={...a,trainers:[{id:'npc:unova:dreamyard:grunt-2',name:'Grunt 2'}]},run=make('rush'),story=(run,r)=>C.areaObjectives(run,r,{},tools,[]).rows.find(x=>x.kind==='story');
 const done=C.reviewStory(run,a,{key:story(run,a).key,at:now,evidence:'Confirmed second grunt',confirmed:true},now);
 assert.equal(story(done,a).state,'done');
 assert.equal(story(done,b).state,'story-review');
 assert.equal(story(done,{...a,trainers:[]}).state,'story-review');
 const legacy={...done,storyReviews:done.storyReviews.map(({scope,...x})=>x)};
 assert.equal(story(legacy,a).state,'story-review');
 const castle={id:'unova:n-s-castle',items:[],trainers:[]},old=C.reviewStory(run,castle,{key:story(run,castle).key,at:now,evidence:'Confirmed story capture',confirmed:true},now);
 assert.equal(story({...old,storyReviews:old.storyReviews.map(({scope,...x})=>x)},castle).state,'done');
});

test('expanded story guide candidates never become implicit required objectives or duplicate hosted identities',()=>{
 const r={id:'sinnoh:floaroma-meadow',region:'Sinnoh',name:'Floaroma Meadow',trainers:[],items:[]};
 const rows=C.storyReferencePlan('Sinnoh',[r]);
 assert.equal(rows.filter(x=>x.id==='floaroma-meadow-grunts').length,1);
 assert.equal(rows.some(x=>x.id==='floaroma-grunts'),false);
 assert.ok(rows.some(x=>x.kind==='review'));
 assert.ok(rows.every(x=>x.areaId.startsWith('sinnoh:')));
 assert.equal(C.storyReferencePlan('Kanto',[r]).some(x=>x.areaId===r.id),false);
 const starter={id:'hoenn:route-101',region:'Hoenn',name:'Route 101',items:[],trainers:[]};
 assert.ok(C.storyReferencePlan('Hoenn',[starter]).some(x=>x.id==='birch-starter'&&x.classification==='unknown'));
 assert.equal(C.sourceNotes(starter).objectives.some(x=>x.id==='birch-starter'),false);
});

test('advisory story visits require ordered, run-scoped confirmation and never grant completion',()=>{
 const r={id:'unova:striaton-city',region:'Unova',items:[{id:'fennel-cut',name:'Cut'},{id:'fennel-cgear',name:'C-Gear'}],trainers:[]},run=C.newRun({id:'guide-test',name:'Guide test',at:1},100);
 const find=(a,h,id)=>C.storyGuideStatus(a,r,h,100).find(x=>x.id===id);
 assert.equal(C.storyGuideStages(r).length,3);
 assert.equal(find(run,[],'striaton-cut').state,'later-visit');
 const input={stage:'after-gym',at:20,confirmed:true,evidence:'Reached next visit'};
 assert.throws(()=>C.recordStoryGuideVisit(run,r,{...input,stage:'after-dreamyard'},100));
 assert.throws(()=>C.recordStoryGuideVisit(run,r,{...input,confirmed:false},100));
 const next=C.recordStoryGuideVisit(run,r,input,100);
 const event={runId:run.id,areaId:r.id,objective:JSON.stringify([r.id,'items','fennel-cut']),kind:'item-collected',at:30,evidence:'Observed pickup',source:'manual-reviewed-observation'};
 assert.equal(find(next,[event],'striaton-cut').state,'observed');
 assert.equal(find(next,[{...event,at:19}],'striaton-cut').state,'awaiting-observation');
 assert.equal(find(next,[{...event,runId:'other'}],'striaton-cut').state,'awaiting-observation');
 assert.equal(find(next,[event,event],'striaton-cut').state,'awaiting-observation');
 assert.equal(find(next,[event],'striaton-cgear').state,'later-visit');
 assert.equal(C.storyGuideVisit({...next,id:'other'},r,100).valid,false);
 assert.throws(()=>C.recordStoryGuideVisit(next,r,{...input,stage:'after-dreamyard',at:19},100));
 assert.equal(C.storyGuideVisit(C.recordStoryGuideVisit(next,r,{...input,stage:'after-dreamyard',at:40},100),r,100).current.id,'after-dreamyard');
 assert.equal(C.sourceNotes(r).objectives.some(x=>x.id==='striaton-cut'),false);
});

test('regional advisory observation totals use only exact run evidence and separate character badge checklist',()=>{
 const area={id:'unova:striaton-city',region:'Unova',name:'Striaton City',items:[{id:'fennel-cut',name:'Cut'},{id:'fennel-cgear',name:'C-Gear'}],trainers:[]};
 const run=C.newRun({id:'regional-guide',name:'Regional guide',at:1},100),def={gyms:Array.from({length:8},(_,i)=>'Gym '+i)};
 const visit=C.recordStoryGuideVisit(run,area,{stage:'after-gym',at:20,confirmed:true,evidence:'Visited after gym'},100);
 const event={runId:run.id,areaId:area.id,objective:JSON.stringify([area.id,'items','fennel-cut']),kind:'item-collected',at:30,evidence:'Observed pickup',source:'manual-reviewed-observation'};
 const a=C.regionalGuideProgress(visit,'Unova',[area],[event],def,{'Unova:gym0':true,'Kanto:gym1':true},100);
 assert.equal(a.observed,1);assert.equal(a.badges,1);assert.equal(a.gyms.length,8);
 assert.equal(a.states.find(x=>x.id==='striaton-cgear').state,'later-visit');
 assert.equal(a.total,Object.values(a.counts).reduce((s,n)=>s+n,0));
 assert.equal(C.regionalGuideProgress(visit,'Unova',[area],[{...event,runId:'other'}],def,{},100).observed,0);
 assert.equal(C.regionalGuideProgress(visit,'Kanto',[area],[event],def,{'Unova:gym0':true},100).badges,0);
});

test('regional readiness preserves separate field, travel and finale evidence',()=>{
 const hm={entries:[{region:'Unova',ability:'Cut',status:'candidate',badgeName:'Trio',sources:['x']},{region:'Kanto',ability:'Cut',status:'candidate',sources:['x']}],sources:{x:'https://example.com'}};
 const travel={ports:{Unova:'Castelia City'},plan:()=>({state:'available',method:'captain',steps:[]}),levelCap:()=>({cap:56,source:'Reference estimate'})};
 const summary={region:'Unova',badges:8},cap={badges:7},other={region:'Kanto',ready:true,rows:[]};
 const a=C.regionalGuideReadiness('Unova',summary,hm,{status:[{region:'Kanto',ability:'Cut',available:true}]},travel,{current:'Kanto'},cap,other);
 assert.equal(a.field.length,1);assert.equal(a.field[0].state,'not-reviewed');assert.equal(a.plan,null);assert.equal(a.finale,null);assert.equal(a.badgeMismatch,true);
 const b=C.regionalGuideReadiness('Unova',summary,hm,{status:[{region:'Unova',ability:'Cut',available:true}]},travel,{current:'Unova'},cap,{region:'Unova',ready:false,rows:[]});
 assert.equal(b.field[0].state,'confirmed-available');assert.equal(b.plan.method,'captain');assert.equal(b.finale.ready,false);assert.equal(b.destinations.length,3);
});

test('reviewed Kanto story keys are mandatory, preserve exact target identity and do not assume access',()=>{
 const cases=[['kanto:route-25','items','ss-ticket','bill-ticket'],['kanto:rocket-game-corner','trainers','npc:kanto:rocket-game-corner:boss-giovanni-14','hideout-giovanni'],['kanto:rocket-game-corner','items','silph-scope-18','hideout-scope'],['kanto:celadon-city','items','tea','celadon-tea'],['kanto:pokemon-mansion','items','secret-key-14','mansion-secret-key']];
 for(const [areaId,kind,id,objective] of cases){
  const entry={id,name:id},r={id:areaId,region:'Kanto',items:[],trainers:[]};r[kind].push(entry);
  assert.equal(C.objectiveClass(r,kind,entry,[]),'required');
  assert.equal(C.storyReferencePlan('Kanto',[r]).find(x=>x.id===objective).kind,'existing');
  assert.equal(C.storyGuideStatus(make(),r,[]).some(x=>x.id===objective),false);
  assert.equal(C.areaObjectives(make(),r,{},tools,null).rows.find(x=>x.key===JSON.stringify([areaId,kind,id])).state,'access-review');
  assert.throws(()=>C.classify(make(),r,kind,id,{status:'optional',confirmed:true,evidence:'Unsupported downgrade'}));
 }
});

test('second Kanto and Johto source-reviewed batch preserves exact checkpoint identities and access review',()=>{
 const cases=[["johto:sprout-tower","trainers","npc:johto:sprout-tower:elder-li","sprout-elder"],["johto:ilex-forest","items","cut","ilex-cut"],["johto:goldenrod-city","items","squirt","goldenrod-squirt"],["johto:ecruteak-city","trainers","npc:johto:ecruteak-city:rocket-grunt","ecruteak-rocket"],["kanto:pokemon-tower","trainers","npc:kanto:pokemon-tower:team-rocket-grunt-1-7f","tower-rocket-rescue"],["kanto:pokemon-tower","trainers","npc:kanto:pokemon-tower:team-rocket-grunt-2-7f","tower-rocket-rescue"],["kanto:pokemon-tower","trainers","npc:kanto:pokemon-tower:team-rocket-grunt-3-7f","tower-rocket-rescue"],["kanto:silph-co","items","5f-card-key","silph-card-key"],["kanto:silph-co","trainers","npc:kanto:silph-co:11f-boss-giovanni","silph-giovanni"],["johto:cianwood-city","items","secret","cianwood-medicine"],["johto:team-rocket-hq","items","b2f-hm-whirlpool","hq-whirlpool"]];
 for(const [areaId,kind,id,objective] of cases){
  const region=areaId.startsWith('kanto:')?'Kanto':'Johto',entry={id,name:id},r={id:areaId,region,items:[],trainers:[]};r[kind].push(entry);
  assert.equal(C.objectiveClass(r,kind,entry,[]),'required');
  assert.equal(C.storyReferencePlan(region,[r]).find(x=>x.id===objective).kind,'existing');
  assert.equal(C.storyGuideStatus(make(),r,[]).some(x=>x.id===objective),false);
  assert.equal(C.areaObjectives(make(),r,{},tools,null).rows.find(x=>x.key===JSON.stringify([areaId,kind,id])).state,'access-review');
 }
 assert.equal(C.storyReferencePlan('Johto',[]).find(x=>x.id==='slowpoke-rocket').kind,'review');
 assert.equal(C.storyReferencePlan('Johto',[]).find(x=>x.id==='lighthouse-medicine-delivery').kind,'review');
});

test('source-reviewed Johto and Hoenn checkpoints bind exact first-story targets without assuming access',()=>{
 for(const [areaId,kind,id,objective] of [["johto:azalea-town","trainers","npc:johto:azalea-town:silver","azalea-silver"],["johto:ecruteak-city","items","surf","ecruteak-surf"],["johto:burned-tower","trainers","npc:johto:burned-tower:rival-silver","burned-tower-silver"],["hoenn:petalburg-woods","trainers","npc:hoenn:petalburg-woods:aqua","petalburg-woods-aqua"],["hoenn:weather-institute","trainers","npc:hoenn:weather-institute:aqua-admin-shelly","weather-shelly"],["hoenn:route-119","trainers","npc:hoenn:route-119:rival-brendan-may","route119-rival"],["hoenn:route-120","items","scope","route120-scope"]]){
  const region=areaId.startsWith('johto:')?'Johto':'Hoenn',entry={id,name:id},r={id:areaId,region,items:[],trainers:[]};r[kind].push(entry);
  assert.equal(C.objectiveClass(r,kind,entry,[]),'required');
  assert.equal(C.storyReferencePlan(region,[r]).find(x=>x.id===objective).kind,'existing');
  assert.equal(C.storyGuideStatus(make(),r,[]).some(x=>x.id===objective),false);
  assert.equal(C.areaObjectives(make(),r,{},tools,null).rows.find(x=>x.key===JSON.stringify([areaId,kind,id])).state,'access-review');
 }
 assert.equal(C.storyReferencePlan('Hoenn',[]).find(x=>x.id==='petalburg-surf').kind,'review');
 assert.equal(C.storyReferencePlan('Johto',[]).find(x=>x.id==='slowpoke-rocket').kind,'review');
});

test('Celestic and Unova first-story checkpoints use exact area identities and remain subject to access review',()=>{
 for(const [areaId,kind,id,objective] of [["unova:pinwheel-forest","items","skull","pinwheel-skull"],["unova:nacrene-city","trainers","npc:unova:nacrene-city:n","nacrene-n"],["unova:castelia-city","trainers","npc:unova:castelia-city:team-plasma-grunt","castelia-plasma"],["sinnoh:celestic-town","trainers","npc:sinnoh:celestic-town:galactic-grunt","celestic-grunt"],["sinnoh:celestic-town","trainers","npc:sinnoh:celestic-town:galactic-boss-cyrus","celestic-cyrus"],["sinnoh:celestic-town","items","hm-surf","celestic-surf"],["unova:chargestone-cave","trainers","npc:unova:chargestone-cave:n-fourth","chargestone-n"]]){
  const region=areaId.startsWith('sinnoh:')?'Sinnoh':'Unova',entry={id,name:id},r={id:areaId,region,items:[],trainers:[]};r[kind].push(entry);
  assert.equal(C.objectiveClass(r,kind,entry,[]),'required');
  assert.equal(C.storyReferencePlan(region,[r]).find(x=>x.id===objective).kind,'existing');
  assert.equal(C.storyGuideStatus(make(),r,[]).some(x=>x.id===objective),false);
  assert.equal(C.areaObjectives(make(),r,{},tools,null).rows.find(x=>x.key===JSON.stringify([areaId,kind,id])).state,'access-review');
 }
 assert.equal(C.storyReferencePlan('Unova',[]).find(x=>x.id==='nuvema-bianca').kind,'review');
 assert.equal(C.storyReferencePlan('Sinnoh',[]).find(x=>x.id==='jubilife-galactic').kind,'review');
});

test('Hoenn boss and museum story references retain exact identities; Dive remains a later visit',()=>{
 for(const [areaId,kind,id,objective] of [["hoenn:slateport-city","trainers","npc:hoenn:slateport-city:grunt-1","slateport-aqua"],["hoenn:slateport-city","trainers","npc:hoenn:slateport-city:grunt-2","slateport-aqua"],["hoenn:seafloor-cavern","trainers","npc:hoenn:seafloor-cavern:aqua-admin-archie-deepest-room","seafloor-archie"],["hoenn:mt-chimney","trainers","npc:hoenn:mt-chimney:maxie","chimney-maxie"],["hoenn:magma-hideout","trainers","npc:hoenn:magma-hideout:maxie-18","magma-maxie"],["hoenn:aqua-hideout","trainers","npc:hoenn:aqua-hideout:aqua-admin-matt-9","aqua-matt"]]){
  const entry={id,name:id},r={id:areaId,region:'Hoenn',items:[],trainers:[]};r[kind].push(entry);
  assert.equal(C.objectiveClass(r,kind,entry,[]),'required');
  assert.equal(C.storyReferencePlan('Hoenn',[r]).find(x=>x.id===objective).kind,'existing');
  assert.equal(C.storyGuideStatus(make(),r,[]).some(x=>x.id===objective),false);
  assert.equal(C.areaObjectives(make(),r,{},tools,null).rows.find(x=>x.key===JSON.stringify([areaId,kind,id])).state,'access-review');
 }
 const r={id:'hoenn:mossdeep-city',region:'Hoenn',items:[{id:'dive',name:'Dive'}],trainers:[]},run=make();
 assert.equal(C.storyGuideStages(r).at(-1).id,'after-space-center');
 assert.equal(C.storyGuideStatus(run,r,[],now).find(x=>x.id==='mossdeep-dive').state,'later-visit');
 assert.equal(C.objectiveClass(r,'items',r.items[0],[]),'unknown');
});

test('later story targets stay out of current visit routing but retain review requirements',()=>{
 const r={id:'unova:striaton-city',region:'Unova',items:[{id:'fennel-cut',name:'Cut'},{id:'fennel-cgear',name:'C-Gear'}],trainers:[]};
 const run=C.newRun({id:'later-test',name:'Later visit',at:1},100),t={...tools,completion:(r,k,x,checks)=>({done:checks[JSON.stringify([r.id,k,x.id])]===true,conflict:false,excluded:false})},g={rows:[]},key=JSON.stringify([r.id,'items','fennel-cut']);
 const rows=(v,checks={})=>C.areaObjectives(v,r,checks,t,[]);
 assert.equal(rows(run).rows[0].state,'future-stage');
 assert.equal(rows(run).unresolved.length,0);
 assert.equal(C.progressSummary(run,rows(run),g).total,0);
 const v=C.recordStoryGuideVisit(run,r,{stage:'after-gym',at:20,confirmed:true,evidence:'Confirmed return'},100);
 assert.equal(rows(v).rows[0].state,'classification-review');
 assert.equal(rows(v).rows[1].state,'future-stage');
 assert.equal(rows({...v,storyVisitEvidence:[{key,at:19}]},{[key]:true}).rows[0].state,'visit-evidence-review');
 assert.equal(rows({...v,storyVisitEvidence:[{key,at:30}]},{[key]:true}).rows[0].state,'done');
 assert.equal(rows({...v,id:'other'}).rows[0].state,'visit-review');
 assert.equal(rows(C.classify(run,r,'items','fennel-cut',{status:'required',confirmed:true,evidence:'Verified earlier action'})).rows[0].state,'selected');
});

test('guide revisit queue uses exact run evidence and does not equate earlier guide evidence with access',()=>{
 const a={id:'hoenn:rustboro-city',region:'Hoenn',name:'Rustboro City',items:[{id:'stone-letter',name:'Letter'},{id:'other',name:'Potion'}],trainers:[]},b={id:'hoenn:rusturf-tunnel',region:'Hoenn',name:'Rusturf Tunnel',items:[{id:'goods',name:'Devon Goods'}],trainers:[]};
 const run=C.newRun({id:'return-run',name:'Return test',at:1},100),evt=(area,id,at=10)=>({runId:run.id,areaId:area.id,objective:JSON.stringify([area.id,'items',id]),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Observed collection',at});
 const h=[evt(a,'other'),evt(b,'goods',20)],rows=(r,history)=>C.storyGuideReturns(r,[a,b],history,b.id,100);
 assert.equal(rows(run,[h[1]]).length,0);
 assert.equal(rows(run,[h[0]]).find(x=>x.stage==='devon-return').state,'waiting-evidence');
 const q=rows(run,h).find(x=>x.stage==='devon-return');
 assert.equal(q.state,'review-return');assert.deepEqual([...q.referenceIds].sort(),['devon-letter','hoenn-devon-ball','hoenn-devon-pokenav','rustboro-rival'].sort());assert.equal(q.previous[0].observed,true);
 assert.equal(rows(run,[h[0],{...h[1],runId:'other'}])[0].state,'waiting-evidence');
 assert.equal(rows(run,[...h,h[1]])[0].state,'waiting-evidence');
 const visited=C.recordStoryGuideVisit(run,a,{stage:'devon-return',at:30,confirmed:true,evidence:'Returned after rescue'},100);
 assert.equal(rows(visited,h).length,0);
 assert.equal(rows({...run,storyGuideVisits:[null]},h)[0].state,'visit-review');
 assert.equal(C.storyGuideStatus({...run,storyGuideVisits:{}},a,h,100).find(x=>x.id==='devon-letter').state,'visit-review');
});

test('revisit queue requires a unique known objective as evidence of an earlier area visit',()=>{
 const a={id:'hoenn:rustboro-city',region:'Hoenn',name:'Rustboro City',items:[{id:'stone-letter',name:'Letter'},{id:'other',name:'Potion'}],trainers:[]},b={id:'hoenn:rusturf-tunnel',region:'Hoenn',name:'Rusturf Tunnel',items:[{id:'goods',name:'Devon Goods'}],trainers:[]};
 const run=C.newRun({id:'return-run',name:'Return test',at:1},100),evt=(area,id,at=10)=>({runId:run.id,areaId:area.id,objective:JSON.stringify([area.id,'items',id]),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Observed collection',at});
 const x=evt(a,'other'),y=evt(b,'goods',20),rows=(history,area=a)=>C.storyGuideReturns(run,[area,b],history,b.id,100);
 assert.equal(rows([evt(a,'not-present'),y]).length,0);
 assert.equal(rows([x,x,y]).length,0);
 assert.equal(rows([x,y],{...a,items:[...a.items,{id:'other'}]}).length,0);
 for(const flag of ['repeat','identityUnknown','stageUnresolved'])assert.equal(rows([x,y],{...a,items:[{id:'other',[flag]:true}]}).length,0);
 assert.equal(rows([x,y]).find(z=>z.stage==='devon-return').state,'review-return');
 assert.equal(rows([x,y,y])[0].state,'waiting-evidence');
 assert.equal(rows([x])[0].state,'waiting-evidence');
 assert.doesNotThrow(()=>C.storyGuideStatus(run,a,[null],100));
});

test('historical three-region story expansion retains all seventeen exact identities without promoting unreviewed leads',()=>{
 const ref=require('../reference/challenge-reference.json');
 const mandatory=['sprout-elder','azalea-silver','ilex-cut','goldenrod-squirt','ecruteak-rocket','ecruteak-surf','burned-tower-silver','petalburg-woods-aqua','pinwheel-skull','nacrene-n','castelia-plasma'];
 const review=['elm-egg-delivery','sprout-flash','azalea-kurt','slowpoke-rocket','route-36-sudowoodo','burned-tower-beasts'];
 const all=[...ref.objectives,...ref.storyReviewCandidates];
 for(const id of [...mandatory,...review]){
  const matches=all.filter(x=>x.id===id);assert.equal(matches.length,1,id);
  const row=matches[0],region={johto:'Johto',hoenn:'Hoenn',unova:'Unova'}[row.areaId.split(':')[0]];
  const area={id:row.areaId,region,items:[],trainers:[]};
  assert.ok(row.sourceIds.includes('playthrough'),id);
  if(mandatory.includes(id)){
   assert.equal(row.classification,'mandatory',id);
   assert.ok(row.sourceIds.length>=2,id);
   assert.ok(C.sourceNotes(area).objectives.some(x=>x.id===id),id);
  }else{
   assert.equal(row.classification,'unknown',id);
   assert.equal(row.reviewStatus,'reference-review',id);
   assert.ok(row.sourceIds.length>=2,id);
   assert.ok(row.sourceIds.every(source=>ref.sources[source]?.url),id);
   assert.equal(C.sourceNotes(area).objectives.some(x=>x.id===id),false,id);
  }
 }
 assert.deepEqual(all.find(x=>x.id==='slowpoke-rocket').targets,[
  ['trainers','npc:johto:slowpoke-well:grunt-1'],['trainers','npc:johto:slowpoke-well:grunt-2'],
  ['trainers','npc:johto:slowpoke-well:grunt-3'],['trainers','npc:johto:slowpoke-well:proton']
 ]);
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

test('large objective batches retain stable ties, mandatory priority and story blocking',()=>{
 const r={id:'johto:synthetic-priority-area',region:'Johto',name:'Priority area',trainers:[],items:Array.from({length:205},(_,i)=>({id:String(i),name:'Item '+i,requires:[]}))};
 const k=i=>JSON.stringify([r.id,'items',String(i)]),m={id:'m',tileGrid:{},markers:r.items.map((_,i)=>({x:i,y:0}))},p={mapId:'m',col:0,row:0},calls=[];
 const t={...tools,completion:()=>({done:false,excluded:false,conflict:false}),manualNavigationStatus:p=>({current:!!p,point:p}),mappedObjectives:()=>r.items.map((_,i)=>({key:k(i),mapId:'m',index:i,valid:true,routeAllowed:true}))};
 const T={cellAt:(g,p)=>({col:p.x,row:p.y}),multiFindBatch:(maps,links,from,targets)=>{
  calls.push(targets.map(x=>x.id));
  return {rows:targets.map(x=>({id:x.id,steps:1})),best:{id:targets[0].id,result:{status:'Connected',steps:[from,targets[0].point]}}};
 }};
 let run=make('completion');
 let q=C.nextAreaPath(run,r,species,{}, {},[m],[],p,p,[],t,T,{},now);
 assert.equal(q.target.id,k(0));assert.deepEqual(calls.map(x=>x.length),[100,100,5]);
 calls.length=0;
 for(const i of [100,204])run=C.classify(run,r,'items',String(i),{status:'required',evidence:'Synthetic required objective',confirmed:true});
 q=C.nextAreaPath(run,r,species,{}, {},[m],[],p,p,[],t,T,{blockedObjectives:[{key:k(100)}]},now);
 assert.equal(q.target.id,k(204));assert.deepEqual(calls,[[k(204)]]);assert.equal(q.storyBlocked.length,1);
});


test('regional sequence evidence remains advisory, run-scoped and region-scoped',()=>{
 const run=C.newRun({id:'seq-display',name:'Sequence display',at:1},100),str={id:'unova:striaton-city',region:'Unova',name:'Striaton',items:[{id:'fennel-cut',name:'Cut'}],trainers:[]},dream={id:'unova:dreamyard',region:'Unova',name:'Dreamyard',items:[],trainers:[]},routes=[str,dream],def={gyms:Array.from({length:8},(_,i)=>'Gym '+i)};
 const v=C.recordStoryGuideVisit(run,str,{stage:'after-gym',confirmed:true,evidence:'Synthetic return',at:20},100),evt={runId:run.id,areaId:str.id,objective:JSON.stringify([str.id,'items','fennel-cut']),kind:'item-collected',at:30,evidence:'Synthetic pickup',source:'manual-reviewed-observation'};
 const sum=C.regionalGuideProgress(v,'Unova',routes,[],def,{'Unova:gym0':true,'Kanto:gym1':true},100);
 const rows=(h,readiness={region:'Unova',field:[]})=>C.storySequenceEvidence(v,'Unova',routes,h,sum,readiness,100),cut=h=>rows(h).find(x=>x.id==='striaton-cut'),requirement=q=>rows([evt],q).find(x=>x.id==='dreamyard-story-grunts').requirementStates[0];
 assert.equal(cut([evt]).evidenceState,'observed');
 assert.notEqual(cut([evt,evt]).evidenceState,'observed');
 assert.notEqual(cut([{...evt,at:19}]).evidenceState,'observed');
 assert.notEqual(cut([{...evt,runId:'other'}]).evidenceState,'observed');
 assert.equal(requirement({region:'Kanto',field:[{ability:'Cut',state:'confirmed-available'}]}).state,'review-needed');
 assert.equal(requirement({region:'Unova',field:[{ability:'Cut',state:'confirmed-available'}]}).state,'recorded');
 assert.equal(requirement({region:'Unova',field:[{ability:'Cut',state:'confirmed-available'},{ability:'Cut',state:'confirmed-available'}]}).state,'review-needed');
 assert.ok(rows([evt]).find(x=>x.id==='dreamyard-story-grunts').previous.some(x=>x.id==='striaton-cut'&&x.state==='observed'));
 assert.ok(rows([evt]).every(x=>x.areaId.startsWith('unova:')));
 assert.equal(rows([]).find(x=>x.id==='n-castle-story-zekrom').requirementStates[0].state,'review-needed');
 assert.equal(rows([],{region:'Unova',finale:{region:'Unova',rows:[{name:'Consecutive Elite Four segment',state:'done'}]}}).find(x=>x.id==='n-castle-story-zekrom').requirementStates[0].state,'recorded');
 assert.equal(C.regionalGuideReadiness('Unova',sum,{entries:[]},null,null,null,null,null).region,'Unova');
 assert.equal(C.storyReferencePlan('Unova',routes).some(x=>Object.hasOwn(x,'evidenceState')),false);
});


test('restored Iron Island and Dreamyard gifts remain optional with source-linked identities',()=>{
 const iron=require('../routes/sinnoh-iron-island.json'),dream=require('../routes/unova-dreamyard.json');
 for(const [r,id] of [[iron,'riley-riolu-egg'],[iron,'hidden-iron-plate'],[dream,'early-monkey-gift']]){
  const item=r.items.find(x=>x.id===id);assert.ok(item);assert.equal(C.objectiveClass(r,'items',item),'optional');
 }
 assert.equal(iron.items.find(x=>x.id==='riley-riolu-egg').requirementsUnknown,true);
 assert.equal(iron.items.find(x=>x.id==='hidden-iron-plate').requirementsUnknown,true);
 assert.deepEqual(dream.npcs.find(x=>x.id==='interaction:unova:dreamyard:early-monkey-giver').itemIds,['early-monkey-gift']);
});


test('historical Fighting Dojo is optional and its two rewards are mutually exclusive',()=>{
 const r=require('../routes/kanto-saffron-city.json'),R=require('../v5-route-tools.js');
 const trainers=r.trainers.filter(x=>x.id.includes(':dojo-')),items=r.items.filter(x=>x.choiceGroup==='saffron-dojo-gift');
 assert.equal(trainers.length,5);assert.equal(items.length,2);
 for(const t of trainers)assert.equal(C.objectiveClass(r,'trainers',t),'optional');
 for(const i of items)assert.equal(C.objectiveClass(r,'items',i),'optional');
 const checked=R.setCompletion(r,'items',items[0].id,{},true);
 assert.equal(R.completion(r,'items',items[1],checked).excluded,true);
 assert.throws(()=>R.setCompletion(r,'items',items[1].id,checked,true),/previous alternative/);
 assert.equal(trainers.filter(t=>t.team.some(p=>p.species===null)).length,4);
 assert.equal(R.npcInteractionCards(r).filter(x=>x.linked.some(y=>y.key===JSON.stringify([r.id,'items','psychic']))).length,1);
});

test('the Guide adds missing catch and shiny pages only for the selected run goals',()=>{
 const q={imported:true,pokemon:[{id:16,name:'Pidgey',obtainable:true,rows:[{location:'North grass',method:'Grass',season:'Winter',conditions:[{key:'time',value:'Day'}]}]},{id:19,name:'Rattata',obtainable:false,rows:[{method:'Grass',location:'Do not route here'}]}]};
 assert.deepEqual(C.guideEncounterSteps(q,C.areaGate(make(),route,q)),[]);
 const run=make('story',{catchMode:'global-ot',shinyMode:'area'});
 const g=C.areaGate(run,route,q,{16:{ot:true}});
 const steps=C.guideEncounterSteps(q,g);
 assert.deepEqual(steps.map(x=>x.title),['Encounter coverage','Pidgey','Rattata','Qualifying shiny caught in this area']);
 assert.match(steps[1].note,/North grass · Grass · Winter · Day/);
 assert.equal(steps[1].done,true);
 assert.equal(steps[1].review,false);
 assert.match(steps[2].note,/No confirmed way/);
 assert.doesNotMatch(steps[2].note,/Do not route/);
 assert.ok(steps.every(x=>x.action===null&&x.keys.length===0));
 assert.equal(g.allowed,false);
 assert.deepEqual(C.guideEncounterSteps(q,{rows:[{key:'species:16',state:'deferred'},{key:'shiny',state:'exception'}]}),[]);
 const empty={imported:false,pokemon:[]};
 assert.match(C.guideEncounterSteps(empty,C.areaGate(run,route,empty))[0].note,/Import your Pokédex/);
});

test('full-completion pages keep exact current-visit pickups and battles across all regions',()=>{
 const R=require('../v5-route-tools.js');
 for(const region of ['Kanto','Johto','Hoenn','Sinnoh','Unova']){
  const r={id:region.toLowerCase()+':fixture',region,name:'Fixture',items:[{id:'a',name:'Potion',requires:[],floor:'1F',location:'By the stairs'},{id:'b',name:'Surf pickup',requires:['Surf']},{id:'c',name:'Gift',choiceGroup:'one',requires:[]},{id:'d',name:'Repeat',repeat:'Daily',requires:[]}],trainers:[{id:'x',name:'First battle',requires:[]},{id:'y',name:'Unknown floor',requires:null},{id:'z',name:'Second battle',requires:[]}]};
  const run=make('completion'),q=(kind,id)=>JSON.stringify([r.id,kind,id]);
  const observed={[q('items','a')]:true},blocked=new Set([q('trainers','x')]),used=new Set([q('trainers','z')]);
  const rows=C.areaObjectives(run,r,observed,R,[]);
  const steps=C.guideCompletionSteps(run,r,rows,R,used,blocked);
  assert.deepEqual(steps.map(x=>[x.title,x.done,x.action]),[['First battle',false,null],['Potion',true,null]]);
  assert.equal(steps[1].note,'1F · By the stairs');
  assert.deepEqual(C.guideCompletionSteps(run,r,rows,R,used)[0].action,{kind:'trainers',key:q('trainers','x')});
  assert.deepEqual(C.guideCompletionSteps(make('story'),r,rows,R),[]);
 }
});

test('a reviewed patrol suppresses fixed-target directions only for the exact NPC and map revision',()=>{
 const R=require('../v5-route-tools.js'),r={id:'unova:route-3',trainers:[{id:'t',name:'School Kid Al'}]},m={id:'floor',tileGrid:{cols:6,rows:6,revision:'rev1'}},anchor={col:2,row:2};
 const link={key:JSON.stringify([r.id,'trainers','t']),entry:r.trainers[0],mapId:m.id,valid:true};
 const e={mapId:m.id,name:'School Kid Al',revision:'rev1',session:'reviewed-session',poses:[anchor,{col:3,row:2}]};
 assert.equal(R.guidePatrolTarget(r,m,link,anchor,[e]),true);
 assert.equal(R.guidePatrolTarget(r,m,link,anchor,[{...e,poses:[anchor,anchor]}]),false);
 assert.equal(R.guidePatrolTarget(r,m,link,anchor,[{...e,poses:[{col:3,row:3},{col:4,row:3}]}]),false);
 assert.equal(R.guidePatrolTarget(r,m,link,anchor,[{...e,revision:'old'}]),false);
 assert.equal(R.guidePatrolTarget(r,m,link,anchor,[{...e,mapId:'another-floor'}]),false);
 assert.equal(R.guidePatrolTarget({...r,trainers:[...r.trainers,{...r.trainers[0],id:'other'}]},m,link,anchor,[e]),false);
 assert.equal(R.guidePatrolTarget(r,m,{...link,key:JSON.stringify([r.id,'items','t'])},anchor,[e]),false);
});

test('early Unova collect-all reserves deeper cave and postgame ruins for reviewed returns',()=>{
 const rt=require('../v5-route-tools.js');
 for(const [name,stage,early,returns,access] of [
  ['wellspring-cave','surf-return',['tm-detect','full-heal'],['ether','escape-rope','hyper-potion','tm-low-sweep','super-potion','dive-ball','mystic-water','revive','tm-focus-blast'],['Surf']],
  ['dreamyard','postgame-return',['early-monkey-gift','east-defend'],['south-revive','gorm-swords','south-super','crate-awake-n','crate-awake-w','sw-spoon','nw-dream'],['Cut']]
 ]){
  const area=require('../routes/unova-'+name+'.json');
  const run=make('completion');
  const state=(x,id,abilities)=>C.areaObjectives(x,area,{},rt,abilities).rows.find(r=>r.key===JSON.stringify([area.id,'items',id]))?.state;
  for(const id of early)assert.equal(state(run,id,[]),'selected',id);
  for(const id of returns)assert.equal(state(run,id,access),'future-stage',id);
  const v=C.recordStoryGuideVisit(run,area,{stage,at:now,confirmed:true,evidence:'Synthetic confirmed return'},now);
  for(const id of returns)assert.equal(state(v,id,access),'selected',id);
  for(const id of returns)assert.equal(state({...v,id:'different-run'},id,access),'visit-review',id);
  if(name==='wellspring-cave'){
   assert.equal(state(v,'tm-low-sweep',[]),'access-review');
   for(const id of ['hyper-potion','super-potion','dive-ball','mystic-water','revive'])assert.deepEqual(area.items.find(x=>x.id===id).requires,[],id);
  }else{
   const crate=C.areaObjectives(v,area,{},rt,access).selected.filter(x=>x.name==='Awakening');
   assert.equal(new Set(crate.map(x=>x.key)).size,2);
   assert.equal(C.objectiveClass(area,'items',area.items.find(x=>x.id==='early-monkey-gift')),'optional');
  }
 }
});

test('early Unova handoffs advance on run evidence and prefer the correct return exit',()=>{
 const routes=['nuvema-town','route-1','accumula-town','route-2','striaton-city','dreamyard','route-3','wellspring-cave','nacrene-city'].map(n=>require('../routes/unova-'+n+'.json'));
 const area=n=>routes.find(x=>x.id==='unova:'+n);
 const [str,dy,r3,well]=['striaton-city','dreamyard','route-3','wellspring-cave'].map(area),run=make('story');
 const obs=(...ids)=>ids.map(id=>({id,evidenceState:'observed'}));
 const to=(r,x,rows,block=null)=>C.guideStoryHandoff(r,x,routes,rows,block,now)?.area.id;
 const cut=obs('striaton-cut'),grunts=obs('dreamyard-story-grunts'),rescue=obs('wellspring-rescue'),cheren=obs('route3-cheren');
 assert.equal(C.guideStriatonGymVisit(run,str,[],now),null);
 assert.equal(C.guideStriatonGymVisit(run,str,obs('striaton-cheren'),now).id,'after-gym');
 const gym=C.recordStoryGuideVisit(run,str,{stage:'after-gym',at:now,evidence:'Gym won',confirmed:true},now);
 assert.equal(to(run,str,cut),undefined);
 assert.equal(to(gym,str,[]),undefined);
 assert.equal(to(gym,str,cut),'unova:dreamyard');
 assert.equal(to(gym,str,[...cut,...grunts]),'unova:route-3');
 assert.match(C.guideStoryHandoff(gym,str,routes,[...cut,...grunts],null,now).note,/C-Gear/);
 assert.equal(to(run,dy,[{id:'dreamyard-story-grunts',evidenceState:'partly-observed'}]),undefined);
 assert.equal(to(run,dy,grunts),'unova:striaton-city');
 assert.equal(to(run,r3,[]),undefined);
 assert.equal(to(run,r3,cheren),'unova:wellspring-cave');
 const home=area('nuvema-town'),dex=obs('nuvema-dex');
 assert.equal(home.connections[0].requires,null);
 assert.equal(to(run,home,dex),'unova:route-1');
 const unknown={...r3,connections:r3.connections.map(x=>x.name==='Wellspring Cave'?{...x,requires:null}:x)};
 assert.equal(to(run,unknown,cheren),undefined);
 assert.equal(to(run,well,rescue),'unova:route-3');
 assert.equal(to(run,r3,[...cheren,...rescue]),'unova:nacrene-city');
 const completion=make('completion');
 assert.equal(C.guideStriatonGymVisit(completion,str,obs('striaton-cheren'),now)?.id,'after-gym');
 assert.equal(to(completion,home,dex),'unova:route-1');
 assert.equal(to(completion,r3,cheren),'unova:wellspring-cave');
 assert.equal(to(completion,r3,[...cheren,...rescue]),'unova:nacrene-city');
 assert.equal(to(completion,r3,[],null),undefined);
 assert.equal(to(completion,r3,cheren,'exit blocked'),undefined);
 assert.equal(to(make('completion',{progression:'strict'}),r3,cheren),undefined);
 assert.equal(to(make('completion',{progression:'return-later'}),r3,cheren),undefined);
 const collector=make('collector');
 assert.equal(to(collector,r3,cheren),'unova:wellspring-cave');
 assert.equal(to(collector,r3,[...cheren,...rescue]),'unova:nacrene-city');
 assert.equal(to(collector,r3,[],null),undefined);
 assert.equal(to(collector,r3,cheren,'exit blocked'),undefined);
 assert.equal(to(collector,unknown,cheren),undefined);
 assert.equal(to(make('collector',{progression:'strict'}),r3,cheren),undefined);
 assert.equal(to(make('collector',{progression:'return-later'}),r3,cheren),undefined);
 assert.equal(to(make('story',{progression:'strict'}),r3,cheren),undefined);
 assert.equal(to(run,r3,cheren,'exit blocked'),undefined);
 const locked={...r3,connections:r3.connections.map(x=>x.name==='Wellspring Cave'?{...x,requires:['Surf']}:x)};
 assert.equal(to(run,locked,cheren),undefined);
 const wrong={...gym,id:'another-run'};
 assert.equal(to(wrong,str,[...cut,...grunts]),undefined);
 const later=C.recordStoryGuideVisit(run,well,{stage:'surf-return',at:now,confirmed:true,evidence:'Returned with Surf'},now);
 assert.equal(to(later,well,rescue),undefined);
});

test('Unova second and third badge handoffs require run observations, never guess unknown field access',()=>{
 const area=n=>require('../routes/unova-'+n+'.json');
 const [nc,pf,sb,cc,r4,nb]=['nacrene-city','pinwheel-forest','skyarrow-bridge','castelia-city','route-4','nimbasa-city'].map(area);
 const routes=[nc,pf,sb,cc,r4,nb],run=make('completion');
 const obs=(...ids)=>ids.map(id=>({id,evidenceState:'observed'}));
 const go=(r,plan,block=null)=>C.guideStoryHandoff(run,r,routes,plan,block,now);
 assert.equal(go(nc,obs('nacrene-n')),null);
 assert.equal(go(nc,obs('nacrene-n','nacrene-basic-badge')).area.id,pf.id);
 assert.equal(go(pf,[]),null);
 assert.equal(go(pf,obs('pinwheel-skull')).area.id,sb.id);
 assert.equal(go(sb,[]),null);
 assert.equal(go(sb,obs('pinwheel-skull')).advisory,true);
 assert.equal(go(sb,obs('pinwheel-skull'),'exit blocked'),null);
 const required={...sb,connections:sb.connections.map(x=>x.name===cc.name?{...x,requires:['Surf']}:x)};
 assert.equal(go(required,obs('pinwheel-skull')),null);
 assert.equal(go(cc,obs('castelia-plasma','castelia-bianca')),null);
 assert.equal(go(cc,obs('castelia-plasma','castelia-bianca','castelia-insect-badge')).area.id,r4.id);
 assert.equal(go(r4,obs('route4-cheren')),null);
 assert.equal(go(r4,obs('route4-cheren','castelia-insect-badge')).area.id,nb.id);
 for(const [r,id] of [[nc,'nacrene-basic-badge'],[cc,'castelia-insect-badge']]){
  const action=C.guideActionOptions(r).find(x=>x.id===id);
  assert.equal(C.storyGuideStatus(run,r,[],now).find(x=>x.id===id).state,'awaiting-observation');
  const record={runId:run.id,areaId:r.id,objective:action.key,scope:action.scope,at:now,kind:'story-action',source:'manual-reviewed-observation',evidence:'Won in this run'};
  assert.equal(C.storyGuideStatus(run,r,[record],now).find(x=>x.id===id).state,'observed');
  assert.equal(C.storyGuideStatus(run,r,[{...record,runId:'another-run'}],now).find(x=>x.id===id).state,'awaiting-observation');
 }
});

test('Unova middle story follows the drawbridge and Cold Storage before Clay and Route 6',()=>{
 const area=n=>require('../routes/unova-'+n+'.json');
 const [nb,r5,dd,dc,cs,r6,cc,mc]=['nimbasa-city','route-5','driftveil-drawbridge','driftveil-city','cold-storage','route-6','chargestone-cave','mistralton-city'].map(area);
 const routes=[nb,r5,dd,dc,cs,r6,cc,mc],run=make('completion');
 const go=(r,...ids)=>C.guideStoryHandoff(run,r,routes,ids.map(id=>({id,evidenceState:'observed'})),null,now);
 const day=['nimbasa-plasma-rescue','nimbasa-bicycle','nimbasa-n'];
 assert.equal(go(nb,...day),null);
 assert.equal(go(nb,...day,'nimbasa-bolt-badge').area.id,r5.id);
 assert.equal(go(r5,'route5-cheren'),null);
 assert.equal(go(r5,'route5-cheren','route5-drawbridge-open').area.id,dd.id);
 assert.equal(go(dd,'route5-drawbridge-open').area.id,dc.id);
 assert.equal(go(dc,'route5-drawbridge-open').area.id,cs.id);
 assert.equal(go(cs),null);
 assert.equal(go(cs,'cold-storage-plasma').area.id,dc.id);
 assert.equal(go(dc,'route5-drawbridge-open','cold-storage-plasma'),null);
 const clay=['cold-storage-plasma','driftveil-quake-badge','driftveil-bianca'];
 assert.equal(go(dc,...clay),null);
 assert.equal(go(dc,...clay,'driftveil-fly').area.id,r6.id);
 assert.equal(go(r6,'driftveil-quake-badge'),null);
 assert.equal(go(r6,'driftveil-quake-badge','route6-clay-clearance').area.id,cc.id);
 assert.equal(go(cc,'chargestone-n').area.id,mc.id);
 for(const [r,id] of [[nb,'nimbasa-bolt-badge'],[r5,'route5-drawbridge-open'],[dc,'driftveil-quake-badge']]){
  const action=C.guideActionOptions(r).find(x=>x.id===id);
  assert.equal(C.storyGuideStatus(run,r,[],now).find(x=>x.id===id).state,'awaiting-observation');
  const record={runId:run.id,areaId:r.id,objective:action.key,scope:action.scope,at:now,kind:'story-action',source:'manual-reviewed-observation',evidence:'Confirmed in this run'};
  assert.equal(C.storyGuideStatus(run,r,[record],now).find(x=>x.id===id).state,'observed');
  assert.equal(C.storyGuideStatus(run,r,[{...record,runId:'another-run'}],now).find(x=>x.id===id).state,'awaiting-observation');
 }
});

test('Unova guide branches through Celestial Tower and returns for Skyla before Twist Mountain',()=>{
 const area=n=>require('../routes/unova-'+n+'.json');
 const [mc,r7,ct,tm,ic,dt]=['mistralton-city','route-7','celestial-tower','twist-mountain','icirrus-city','dragonspiral-tower'].map(area);
 const routes=[mc,r7,ct,tm,ic,dt],run=make('completion');
 const go=(r,...ids)=>C.guideStoryHandoff(run,r,routes,ids.map(id=>({id,evidenceState:'observed'})),null,now);
 const n=['chargestone-n'];
 assert.equal(go(mc,...n).area.id,r7.id);
 assert.equal(go(r7,...n).area.id,ct.id);
 assert.equal(go(ct,...n),null);
 assert.equal(go(ct,...n,'celestial-bell').area.id,r7.id);
 assert.equal(go(r7,...n,'celestial-bell').area.id,mc.id);
 assert.equal(go(mc,...n,'celestial-bell'),null);
 assert.equal(go(mc,...n,'celestial-bell','mistralton-jet-badge').area.id,r7.id);
 assert.equal(go(r7,...n,'celestial-bell','mistralton-jet-badge').area.id,tm.id);
 assert.equal(go(tm,'twist-cheren'),null);
 assert.equal(go(tm,'twist-cheren','twist-surf').area.id,ic.id);
 assert.equal(go(ic,'twist-surf'),null);
 assert.equal(go(ic,'twist-surf','icirrus-freeze-badge').area.id,dt.id);
 assert.equal(go(dt,'icirrus-freeze-badge','dragonspiral-n').area.id,ic.id);
 assert.equal(go(ic,'icirrus-freeze-badge','dragonspiral-n'),null);
 for(const [r,id] of [[mc,'mistralton-jet-badge'],[ic,'icirrus-freeze-badge']]){
  const action=C.guideActionOptions(r).find(x=>x.id===id);
  assert.equal(C.storyGuideStatus(run,r,[],now).find(x=>x.id===id).state,'awaiting-observation');
  const record={runId:run.id,areaId:r.id,objective:action.key,scope:action.scope,at:now,kind:'story-action',source:'manual-reviewed-observation',evidence:'Confirmed in this run'};
  assert.equal(C.storyGuideStatus(run,r,[record],now).find(x=>x.id===id).state,'observed');
  assert.equal(C.storyGuideStatus(run,r,[{...record,runId:'another-run'}],now).find(x=>x.id===id).state,'awaiting-observation');
 }
});

test('Unova late story travels to the castle and museum before Route 8 and guides Victory Road',()=>{
 const area=n=>require('../routes/unova-'+n+'.json');
 const [ic,nb,r4,dr,rc,nc,r8,tb,r9,op,r10,vr,pl]=['icirrus-city','nimbasa-city','route-4','desert-resort','relic-castle','nacrene-city','route-8','tubeline-bridge','route-9','opelucid-city','route-10','victory-road','pokemon-league'].map(area);
 const routes=[ic,nb,r4,dr,rc,nc,r8,tb,r9,op,r10,vr,pl],run=make('completion');
 const plan=(...ids)=>ids.map(id=>({id,evidenceState:'observed'}));
 const go=(r,...ids)=>C.guideStoryHandoff(run,r,routes,plan(...ids),null,now);
 const tower=['dragonspiral-n','driftveil-fly'];
 const castle=[...tower,'relic-castle-confrontation'];
 const stone=[...castle,'nacrene-dark-stone'];
 const bianca=[...stone,'route8-bianca'];
 const badge=[...bianca,'opelucid-dialogue','opelucid-legend-badge'];
 const cheren=[...badge,'opelucid-master-ball','route10-cheren'];
 assert.equal(go(ic,'dragonspiral-n'),null);
 assert.equal(go(ic,...tower).area.id,nb.id);
 assert.equal(go(ic,...tower).advisory,true);
 assert.equal(go(ic,...tower).travel,true);
 assert.equal(go(nb,...tower).area.id,r4.id);
 assert.equal(go(r4,...tower).area.id,dr.id);
 assert.equal(go(dr,...tower).area.id,rc.id);
 assert.equal(go(rc,...tower),null);
 assert.equal(go(rc,...castle).area.id,dr.id);
 assert.equal(go(dr,...castle).area.id,r4.id);
 assert.equal(go(r4,...castle).area.id,nb.id);
 assert.equal(go(nb,...castle).area.id,nc.id);
 assert.equal(go(nb,...castle).travel,true);
 assert.equal(go(nc,...castle,'nacrene-n','nacrene-basic-badge'),null);
 assert.equal(go(nc,...stone).area.id,ic.id);
 assert.equal(go(nc,...stone).advisory,true);
 assert.equal(go(nc,...bianca,'nacrene-n','nacrene-basic-badge'),null);
 assert.equal(go(ic,...stone).area.id,r8.id);
 assert.equal(go(r8,...stone),null);
 assert.equal(go(r8,...bianca).area.id,tb.id);
 assert.equal(go(tb,...bianca).area.id,r9.id);
 assert.equal(go(r9,...bianca).area.id,op.id);
 assert.equal(go(op,...badge),null);
 assert.equal(go(op,...badge,'opelucid-master-ball').area.id,r10.id);
 assert.equal(go(r10,...badge),null);
 assert.equal(go(r10,...cheren).area.id,vr.id);
 assert.equal(go(vr,...cheren),null);
 assert.equal(go(vr,...cheren,'victory-road-ascent').area.id,pl.id);
 assert.equal(C.guideStoryHandoff(run,ic,routes,plan(...tower),{blocked:true},now),null);
 for(const [r,id] of [[op,'opelucid-legend-badge'],[vr,'victory-road-ascent']]){
  const action=C.guideActionOptions(r).find(x=>x.id===id);
  assert.ok(action);
  const record={runId:run.id,areaId:r.id,objective:action.key,scope:action.scope,at:now,kind:'story-action',source:'manual-reviewed-observation',evidence:'Confirmed in this run'};
  assert.equal(C.storyGuideStatus(run,r,[record],now).find(x=>x.id===id).state,'observed');
  assert.equal(C.storyGuideStatus(run,r,[{...record,runId:'another-run'}],now).find(x=>x.id===id).state,'awaiting-observation');
 }
});


test('Unova story advice reaches the castle and returns home only after the story battles',()=>{
 const area=n=>require('../routes/unova-'+n+'.json');
 const [league,castle,home]=['pokemon-league','n-s-castle','nuvema-town'].map(area);
 const routes=[league,castle,home],run=make('story');
 const go=(r,...ids)=>C.guideStoryHandoff(run,r,routes,ids.map(id=>({id,evidenceState:'observed'})),null,now);
 assert.equal(go(league),null);
 const next=go(league,'unova-first-elite-four');
 assert.equal(next.area.id,castle.id);assert.equal(next.advisory,true);
 const capture=['unova-first-elite-four','n-castle-story-zekrom','castle-n-battle'];
 assert.equal(go(castle,...capture),null);
 const end=[...capture,'castle-ghetsis-battle'];
 assert.equal(go(castle,...end).area.id,home.id);assert.equal(go(castle,...end).travel,true);
 assert.equal(go(castle,...end,'nuvema-looker-dialogue'),null);
 assert.equal(go(home,...end,'nuvema-dex'),null);
});
test('reported absent original items do not block strict completion or generate Guide actions',()=>{
 const A=require('../v5-route-tools.js'),E=require('../v5-story-evidence.js');
 const archived={id:'old',name:'Old hidden item',kind:'hidden',requires:[],reportedUnavailable:true,availabilityNote:'April 2026 reported absent'};
 const r={...route,items:[{id:'c',name:'Potion',kind:'item',requires:[]},archived],trainers:[]};
 const run=make('completion',{progression:'strict'}),k=key('items','old'),old={[k]:true},before=JSON.stringify(old);
 const q=C.areaObjectives(run,r,old,A,[]);
 assert.equal(q.rows.find(x=>x.key===k).state,'reported-unavailable');
 assert.equal(q.rows.find(x=>x.key===k).recorded,true);
 assert.equal(q.rows.find(x=>x.key===k).wanted,false);
 assert(!q.selected.some(x=>x.key===k));assert(!q.unresolved.some(x=>x.key===k));
 assert.equal(C.progressSummary(run,q,{rows:[]}).total,1);
 assert.deepEqual(C.guideCompletionSteps(run,r,q,A).map(x=>x.title),['Potion']);
 assert.throws(()=>C.classify(run,r,'items','old',{status:'required',confirmed:true,evidence:'old mark'}),/exact objective/);
 assert.throws(()=>E.record([],run,r,A,C,{objective:k,at:now,confirmed:true,kind:'item-collected',evidence:'Old mark',actionCompleted:true},now),/exact reviewed one-time checkpoint/);
 assert.equal(JSON.stringify(old),before);
});

test('Guide origin is the current visit’s unique last completed checkpoint, never an earlier visit or another area',()=>{
 const r={id:'unova:striaton-city',region:'Unova',name:'Striaton City'},run=C.newRun({id:'scoped',name:'Visit test',at:10,mode:'story'},100),k=JSON.stringify([r.id,'trainers','trainer']),done=new Set([k]),origin={runId:run.id,areaId:r.id,objective:k,at:19};
 const ctx=(a,h,keys=done)=>C.guideMapProgressContext(a,r,h,keys,100);
 assert.deepEqual(ctx(run,[],new Set()),{prior:[],hasPrior:false});
 assert.deepEqual(ctx(run,[origin]),{prior:[k],hasPrior:true});
 assert.deepEqual(ctx(run,[origin,{...origin,objective:'another',at:19}]),{prior:[],hasPrior:true});
 assert.deepEqual(ctx(run,[origin,{...origin,areaId:'unova:accumula-town',at:20}]),{prior:[],hasPrior:true});
 assert.deepEqual(ctx(run,[{...origin,runId:'another-run'}],new Set()),{prior:[],hasPrior:false});
 assert.deepEqual(ctx(run,[origin],new Set()),{prior:[],hasPrior:true},'an earlier mark is not evidence of a first entrance');
 const visited=C.recordStoryGuideVisit(run,r,{stage:'after-gym',at:20,confirmed:true,evidence:'Gym verified'},100);
 assert.deepEqual(ctx(visited,[origin]),{prior:[],hasPrior:true});
 assert.deepEqual(ctx(visited,[],new Set()),{prior:[],hasPrior:true});
 assert.deepEqual(ctx(visited,[{...origin,at:20}]),{prior:[],hasPrior:true});
 assert.deepEqual(ctx(visited,[{...origin,at:21}]),{prior:[k],hasPrior:true});
 const otherAreaVisit={...visited,storyGuideVisits:[...visited.storyGuideVisits,{runId:run.id,areaId:'unova:dreamyard',at:22,confirmed:true}]};
 assert.deepEqual(ctx(otherAreaVisit,[{...origin,at:21}]),{prior:[],hasPrior:true});
 const invalid={...visited,storyGuideVisits:[{...visited.storyGuideVisits[0],stageId:'wrong'}]};
 assert.deepEqual(ctx(invalid,[{...origin,at:21}]),{prior:[],hasPrior:true});
});

test('Guide arrival hints use only reviewed doorway pairs and never record travel or reuse a stale run',()=>{
 const fs=require('node:fs'),path=require('node:path'),raw=fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.slice(raw.indexOf('const V5Routes=[')+'const V5Routes='.length,raw.lastIndexOf('];')+1));
 const by=id=>routes.find(r=>r.id===id),run=C.newRun({id:'arrival',name:'Arrival test',at:10},100);
 const source=by('johto:union-cave'),dest=by('johto:route-33'),key=JSON.stringify([source.id,'exits','handoff:'+dest.id]),before=JSON.stringify(run),hint=C.guideMapArrivalHint(run,source,dest,key,20);
 assert(hint);assert.equal(JSON.stringify(run),before);
 assert.deepEqual(C.guideMapArrivalReference(run,dest,routes,[],hint,100),{fromArea:'Union Cave',key});
 for(const h of [null,{...hint,runId:'other'},{...hint,area:'johto:azalea-town'},{...hint,at:101},{...hint,key:'bad'}])assert.equal(C.guideMapArrivalReference(run,dest,routes,[],h,100),null);
 assert.equal(C.guideMapArrivalHint(run,source,by('johto:azalea-town'),key,20),null);
 const next={runId:run.id,areaId:dest.id,at:21,objective:JSON.stringify([dest.id,'items','black'])};
 assert.equal(C.guideMapArrivalReference(run,dest,routes,[next],hint,100),null);
 assert.equal(C.guideMapArrivalReference(run,dest,routes,[{...next,at:20}],hint,100),null);
 const cave=by('kanto:rock-tunnel'),route10=by('kanto:route-10'),mark={runId:run.id,areaId:cave.id,at:30,objective:JSON.stringify([cave.id,'guide-action','kanto-rock-tunnel-cross'])};
 assert.deepEqual(C.guideMapArrivalReference(run,route10,routes,[mark],null,100),{fromArea:'Rock Tunnel',key:JSON.stringify([cave.id,'exits','kanto-rock-tunnel-cross'])});
 assert.equal(C.guideMapArrivalReference(run,by('kanto:route-9'),routes,[mark],null,100),null);
 assert.equal(C.guideMapArrivalReference(run,route10,routes,[mark,{...mark,objective:'unknown',at:30}],null,100),null);
 assert.equal(C.guideMapArrivalReference(run,route10,routes,[mark,{...mark,objective:'unknown',at:31}],null,100),null);
 const laterVisit={...run,storyGuideVisits:[{runId:run.id,areaId:'kanto:other-area',confirmed:true,at:31}]};
 assert.equal(C.guideMapArrivalReference(laterVisit,route10,routes,[mark],null,100),null);
});

test('Striaton Cut map prior uses only a latest explicitly observed Gym badge, not a generic visit or inferred victory',()=>{
 const route={id:'unova:striaton-city',region:'Unova',name:'Striaton City',trainers:[{id:'npc:unova:striaton-city:gym-leader-conditional'}]},run=C.newRun({id:'striaton-badge',name:'Badge origin',mode:'story',at:10},100),goal=JSON.stringify([route.id,'items','fennel-cut']),key=JSON.stringify([route.id,'trainers','npc:unova:striaton-cheren']),gym=JSON.stringify([route.id,'trainers','npc:unova:striaton-city:gym-leader-conditional']),mark={runId:run.id,areaId:route.id,objective:key,kind:'trainer-victory',source:'manual-reviewed-observation',evidence:'Player confirmed Cheren victory',at:19};
 const origin=(r,h,g=goal)=>C.guideStriatonGymMapPrior(r,route,g,h,100),visited=C.recordStoryGuideVisit(run,route,{stage:'after-gym',at:20,confirmed:true,evidence:'Player confirmed the gym badge in the area walkthrough.'},100),before=JSON.stringify(visited);
 assert.equal(origin(visited,[mark]),gym);assert.equal(JSON.stringify(visited),before);assert.equal(origin(run,[mark]),null);assert.equal(origin(visited,[]),null);assert.equal(origin(visited,[mark],JSON.stringify([route.id,'items','fennel-cgear'])),null);
 for(const h of [[{...mark,source:'imported'}],[{...mark,at:20}],[{...mark,kind:'item-collected'}],[mark,{...mark,objective:'other',areaId:'unova:route-2',at:21}],[mark,{...mark,objective:'other'}],[mark,{...mark,at:18}]])assert.equal(origin(visited,h),null);
 for(const visits of [[{...visited.storyGuideVisits[0],evidence:'Generic return'}],[{...visited.storyGuideVisits[0],confirmed:false}],[...visited.storyGuideVisits,{runId:run.id,areaId:'unova:dreamyard',stageId:'other',at:22,confirmed:true}]])assert.equal(origin({...visited,storyGuideVisits:visits},[mark]),null);
});

test('Dreamyard rescue opens Fennel return only from two explicit recent manual wins and Cut after the badge',()=>{
 const r={id:'unova:striaton-city',name:'Striaton City',region:'Unova',items:[{id:'fennel-cgear'}]},run=C.newRun({id:'fennel-return',name:'Return',mode:'story',at:10},100),gym=C.recordStoryGuideVisit(run,r,{stage:'after-gym',at:20,confirmed:true,evidence:'Player confirmed the gym badge in the area walkthrough.'},100),mark=(area,kind,id,at,event)=>({runId:run.id,areaId:area,objective:JSON.stringify([area,kind,id]),kind:event,source:'manual-reviewed-observation',at,evidence:'Player confirmed'}),cut=mark(r.id,'items','fennel-cut',21,'item-collected'),one=mark('unova:dreamyard','trainers','npc:unova:dreamyard:grunt-1',22,'trainer-victory'),two=mark('unova:dreamyard','trainers','npc:unova:dreamyard:grunt-2',23,'trainer-victory'),all=[cut,one,two],check=(x,h)=>C.guideStriatonReturnVisit(x,r,h,100);
 assert.equal(check(gym,all)?.id,'after-dreamyard');assert.equal(C.guideMapStepKey(r,{visit:'after-dreamyard',keys:[]}),JSON.stringify([r.id,'items','fennel-cgear']));assert.equal(check(run,all),null);
 for(const h of [[cut,one],[cut,two],[one,two],[cut,one,{...two,source:'imported'}],[cut,one,{...two,at:21}],[...all,{...two,objective:'unrelated',at:24}],[...all,{...one,at:24}],[...all,{...two,runId:run.id,at:101}]])assert.equal(check(gym,h),null);
 const returned=C.recordStoryGuideVisit(gym,r,{stage:'after-dreamyard',at:24,confirmed:true,evidence:'Player confirmed return upstairs to Fennel after the Dreamyard rescue.'},100);assert.equal(check(returned,all),null);
});

test('Striaton Route 3 map prior uses only the latest explicitly confirmed Fennel return, not a fabricated C-Gear collection',()=>{
 const r={id:'unova:striaton-city',name:'Striaton City',region:'Unova',items:[{id:'fennel-cgear'}]},run=C.newRun({id:'fennel-exit',name:'Return',mode:'story',at:10},100),gym=C.recordStoryGuideVisit(run,r,{stage:'after-gym',at:20,confirmed:true,evidence:'Player confirmed the gym badge in the area walkthrough.'},100),mark=(area,kind,id,at,event)=>({runId:run.id,areaId:area,objective:JSON.stringify([area,kind,id]),kind:event,source:'manual-reviewed-observation',at,evidence:'Player confirmed'}),cut=mark(r.id,'items','fennel-cut',21,'item-collected'),one=mark('unova:dreamyard','trainers','npc:unova:dreamyard:grunt-1',22,'trainer-victory'),two=mark('unova:dreamyard','trainers','npc:unova:dreamyard:grunt-2',23,'trainer-victory'),all=[cut,one,two],returned=C.recordStoryGuideVisit(gym,r,{stage:'after-dreamyard',at:24,confirmed:true,evidence:'Player confirmed return upstairs to Fennel after the Dreamyard rescue.'},100),target={handoff:{id:'unova:route-3',region:'Unova',name:'Route 3'}},check=(x,h,t=target)=>C.guideStriatonReturnMapPrior(x,r,t,h,100),key=JSON.stringify([r.id,'items','fennel-cgear']);
 assert.equal(check(returned,all),key);assert.equal(check(gym,all),null);assert.equal(check(returned,all,{handoff:{id:'unova:dreamyard',region:'Unova',name:'Dreamyard'}}),null);assert.equal(all.some(x=>x.objective===key),false);
 for(const history of [[cut,one],[cut,{...one,source:'imported'},two],[...all,mark(r.id,'items','unrelated',25,'item-collected')],[...all,mark(r.id,'items','fennel-cgear',25,'item-collected')]])assert.equal(check(returned,history),null);
 for(const visits of [[returned.storyGuideVisits[0],{...returned.storyGuideVisits[1],evidence:'Other visit'}],[...returned.storyGuideVisits,{runId:run.id,areaId:'unova:route-3',stageId:'other',at:25,confirmed:true}]])assert.equal(check({...returned,storyGuideVisits:visits},all),null);
});

test('Wellspring return cue requires the unique latest manual rescue, never an imported or stale mark',()=>{
 const run=C.newRun({id:'cave-return',name:'Return',mode:'story',at:10},100),cave={id:'unova:wellspring-cave',name:'Wellspring Cave',region:'Unova'},road={id:'unova:route-3',name:'Route 3',region:'Unova'},town={id:'unova:nacrene-city',name:'Nacrene City',region:'Unova'},mark={runId:run.id,areaId:cave.id,objective:JSON.stringify([cave.id,'guide-action','wellspring-rescue']),kind:'story-action',scope:JSON.stringify(['guide-observation-v1',cave.id,'wellspring-rescue','sequence-completed',null]),source:'manual-reviewed-observation',evidence:'Player confirmed rescue',at:20};
 assert.equal(C.guideWellspringReturn(run,cave,{handoff:road},[mark],100),true);
 assert.equal(C.guideWellspringReturn(run,road,{handoff:town},[mark],100),true);
 assert.equal(C.guideWellspringReturn(run,road,{handoff:cave},[mark],100),false);
 for(const h of [[],[{...mark,source:'imported'}],[{...mark,kind:'trainer-victory'}],[{...mark,scope:'other'}],[{...mark,at:101}],[mark,{...mark,at:21}],[mark,{...mark,objective:'other',at:21}],[mark,{...mark,objective:'other',at:20}]])assert.equal(C.guideWellspringReturn(run,road,{handoff:town},h,100),false);
 assert.equal(C.guideWellspringReturn({...run,storyGuideVisits:[{runId:run.id,at:21}]},road,{handoff:town},[mark],100),false);
});

test('selected Skyarrow bridge and Castelia gate hints preserve only the unique latest manual skull evidence',()=>{
 const run=C.newRun({id:'skyarrow-chain',name:'Bridge',mode:'story',at:10},100),forest={id:'unova:pinwheel-forest',name:'Pinwheel Forest',region:'Unova',connections:[{name:'Skyarrow Bridge',direction:'bridge side',requires:[]}]},bridge={id:'unova:skyarrow-bridge',name:'Skyarrow Bridge',region:'Unova',connections:[{name:'Pinwheel Forest',direction:'forest gate',requires:null},{name:'Castelia City',direction:'city gate',requires:null}]},city={id:'unova:castelia-city',name:'Castelia City',region:'Unova',connections:[{name:'Skyarrow Bridge',direction:'east',requires:null}]},routes=[forest,bridge,city],key=(a,b)=>JSON.stringify([a.id,'exits','handoff:'+b.id]),mark={runId:run.id,areaId:forest.id,objective:JSON.stringify([forest.id,'items','skull']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Player confirmed skull',at:20};
 const via=C.guidePinwheelBridgeHint(run,forest,bridge,[mark],key(forest,bridge),30);assert.equal(via.pinwheelBridgeArrival,true);assert.equal(via.navigationOnly,true);
 const arrival=C.guideSkyarrowCasteliaHint(run,bridge,city,routes,[mark],via,key(bridge,city),40);assert.equal(arrival.skyarrowCasteliaArrival,true);
 assert.deepEqual(C.guideMapArrivalReference(run,city,routes,[mark],arrival,50),{fromArea:'Skyarrow Bridge',key:key(bridge,city),navigationOnly:true,skyarrowCasteliaArrival:true});
 for(const h of [[],[{...mark,source:'imported'}],[{...mark,kind:'trainer-victory'}],[mark,{...mark,objective:'unrelated',at:21}],[mark,{...mark,at:20}]])assert.equal(C.guidePinwheelBridgeHint(run,forest,bridge,h,key(forest,bridge),30),null);
 for(const bad of [null,{...via,pinwheelBridgeArrival:false},{...via,source:city.id},{...via,at:41},{...via,key:key(bridge,city)}])assert.equal(C.guideSkyarrowCasteliaHint(run,bridge,city,routes,[mark],bad,key(bridge,city),40),null);
 assert.equal(C.guideSkyarrowCasteliaHint(run,bridge,city,routes,[mark,{...mark,objective:'unrelated',at:35}],via,key(bridge,city),40),null);
 assert.equal(C.guideMapArrivalReference(run,city,routes,[mark,{...mark,objective:'unrelated',at:41}],arrival,50),null);
});

test('selected Nacrene west handoff uses only the latest exact manually confirmed badge',()=>{
 const run=C.newRun({id:'nacrene-west',name:'West',mode:'completion',at:10},100),route={id:'unova:nacrene-city',region:'Unova',name:'Nacrene City'},dest={id:'unova:pinwheel-forest',region:'Unova',name:'Pinwheel Forest'},target={handoff:dest},key=JSON.stringify([route.id,'guide-action','nacrene-basic-badge']),action=C.guideActionTarget(route,key);
 assert(action);const mark={runId:run.id,areaId:route.id,objective:key,scope:action.scope,kind:'story-action',source:'manual-reviewed-observation',evidence:'Player confirmed badge',at:20};
 assert.equal(C.guideNacreneWestHandoff(run,route,target,[mark],100),true);
 for(const rows of [[],[{...mark,scope:'wrong'}],[{...mark,source:'imported'}],[{...mark,kind:'trainer-victory'}],[mark,{...mark,objective:'optional-pickup',at:21}],[mark,{...mark,objective:'unrelated',at:20}]])assert.equal(C.guideNacreneWestHandoff(run,route,target,rows,100),false);
 assert.equal(C.guideNacreneWestHandoff(run,route,{handoff:{...dest,id:'unova:route-3'}},[mark],100),false);
});

test('Driftveil bridge navigation follows unique latest manually confirmed lowering, not a guessed crossing',()=>{
 const run=C.newRun({id:'driftveil-chain',name:'Bridge',mode:'story',at:10},100),source={id:'unova:route-5',name:'Route 5',region:'Unova',connections:[{name:'Driftveil Drawbridge',direction:'west',requires:null}]},bridge={id:'unova:driftveil-drawbridge',name:'Driftveil Drawbridge',region:'Unova',connections:[{name:'Route 5',direction:'east side',requires:null},{name:'Driftveil City',direction:'west side',requires:null}]},city={id:'unova:driftveil-city',name:'Driftveil City',region:'Unova',connections:[{name:'Driftveil Drawbridge',direction:'east',requires:null}]},routes=[source,bridge,city],key=(a,b)=>JSON.stringify([a.id,'exits','handoff:'+b.id]),goal=JSON.stringify([source.id,'guide-action','route5-drawbridge-open']),action=C.guideActionTarget(source,goal),mark={runId:run.id,areaId:source.id,objective:goal,kind:'story-action',source:'manual-reviewed-observation',scope:action.scope,evidence:'Player confirmed bridge lowered',at:20};
 const via=C.guideDriftveilBridgeHint(run,source,bridge,[mark],key(source,bridge),30);assert.equal(via?.driftveilBridgeArrival,true);assert.equal(via.navigationOnly,true);
 const arrival=C.guideDriftveilCityHint(run,bridge,city,routes,[mark],via,key(bridge,city),40);assert.equal(arrival?.driftveilCityArrival,true);assert.deepEqual(C.guideMapArrivalReference(run,city,routes,[mark],arrival,50),{fromArea:'Driftveil Drawbridge',key:key(bridge,city),navigationOnly:true,driftveilCityArrival:true});
 for(const h of [[],[{...mark,source:'imported'}],[{...mark,scope:'wrong'}],[mark,{...mark,objective:'other',at:21}],[mark,{...mark,at:20}]])assert.equal(C.guideDriftveilBridgeHint(run,source,bridge,h,key(source,bridge),30),null);
 for(const invalid of [null,{...via,source:city.id},{...via,at:41},{...via,driftveilBridgeArrival:false},{...via,key:key(bridge,city)}])assert.equal(C.guideDriftveilCityHint(run,bridge,city,routes,[mark],invalid,key(bridge,city),40),null);
 assert.equal(C.guideMapArrivalReference(run,city,routes,[mark,{...mark,objective:'other',at:41}],arrival,50),null);
});

test('Cold Storage return map requires unique latest manual rescue, without inferring city arrival',()=>{
 const run=C.newRun({id:'cold-return',name:'Rescue',mode:'story',at:10},100),route={id:'unova:cold-storage',name:'Cold Storage',region:'Unova'},target={handoff:{id:'unova:driftveil-city',name:'Driftveil City',region:'Unova'},advisoryHandoff:true},goal=JSON.stringify([route.id,'guide-action','cold-storage-plasma']),action=C.guideActionTarget(route,goal),mark={runId:run.id,areaId:route.id,objective:goal,kind:'story-action',source:'manual-reviewed-observation',scope:action.scope,evidence:'Player confirmed rescue',at:20};
 assert.equal(C.guideColdStorageReturnCue(run,route,target,[mark],30),true);
 for(const h of [[],[{...mark,source:'imported'}],[{...mark,scope:'wrong'}],[mark,{...mark,objective:'other',at:21}],[mark,{...mark,at:20}]])assert.equal(C.guideColdStorageReturnCue(run,route,target,h,30),false);
 assert.equal(C.guideColdStorageReturnCue(run,route,{...target,advisoryHandoff:false},[mark],30),false);
});

test('Driftveil road hints keep original city/warehouse/Route 6 arrivals tied to selected handoff and prior manual completion',()=>{
 const run=C.newRun({id:'driftveil-roads',name:'Roads',mode:'story',at:10},100),a=(id,name,connections,items=[])=>({id:'unova:'+id,name,region:'Unova',connections,items}),e=(name,direction)=>({name,direction,requires:null}),r5=a('route-5','Route 5',[e('Driftveil Drawbridge','west')]),bridge=a('driftveil-drawbridge','Driftveil Drawbridge',[e('Route 5','east side'),e('Driftveil City','west side')]),city=a('driftveil-city','Driftveil City',[e('Driftveil Drawbridge','east'),e('Cold Storage','south'),e('Route 6','west')],[{id:'fly',kind:'gift'}]),cold=a('cold-storage','Cold Storage',[e('Driftveil City','north approach')]),r6=a('route-6','Route 6',[e('Driftveil City','east')]),routes=[r5,bridge,city,cold,r6],key=(a,b)=>JSON.stringify([a.id,'exits','handoff:'+b.id]),mark=(route,id,at)=>{const objective=JSON.stringify([route.id,'guide-action',id]),action=C.guideActionTarget(route,objective);return {runId:run.id,areaId:route.id,objective,kind:'story-action',source:'manual-reviewed-observation',scope:action.scope,evidence:'Player confirmed actual action',at};};
 const lowered=mark(r5,'route5-drawbridge-open',20),first=C.guideDriftveilBridgeHint(run,r5,bridge,[lowered],key(r5,bridge),30),second=C.guideDriftveilCityHint(run,bridge,city,routes,[lowered],first,key(bridge,city),40),third=C.guideDriftveilRoadHint(run,city,cold,routes,[lowered],second,key(city,cold),50);
 assert.equal(third?.driftveilRoadArrival,'cold');assert.deepEqual(C.guideMapArrivalReference(run,cold,routes,[lowered],third,60),{fromArea:'Driftveil City',key:key(city,cold),navigationOnly:true,driftveilRoadArrival:'cold'});
 for(const bad of [null,{...second,at:51},{...second,source:r5.id},{...second,via:{...first,source:city.id}}])assert.equal(C.guideDriftveilRoadHint(run,city,cold,routes,[lowered],bad,key(city,cold),50),null);
 const rescue=mark(cold,'cold-storage-plasma',70),back=C.guideDriftveilRoadHint(run,cold,city,routes,[lowered,rescue],null,key(cold,city),80);assert.equal(back?.driftveilRoadArrival,'return');assert.equal(C.guideDriftveilRoadHint(run,cold,city,routes,[lowered,{...rescue,scope:'wrong'}],null,key(cold,city),80),null);
 const fly={runId:run.id,areaId:city.id,objective:JSON.stringify([city.id,'items','fly']),kind:'item-collected',source:'manual-reviewed-observation',evidence:'Player received Fly',at:90},next=C.guideDriftveilRoadHint(run,city,r6,routes,[lowered,rescue,fly],null,key(city,r6),100);assert.equal(next?.driftveilRoadArrival,'route6');
 assert.equal(C.guideDriftveilRoadHint(run,city,r6,routes,[lowered,rescue],null,key(city,r6),100),null);assert.equal(C.guideDriftveilRoadHint(run,city,r6,routes,[lowered,rescue,fly,{...fly,objective:'other',at:91}],null,key(city,r6),100),null);
});

test('Chargestone selected exit requires actual latest N victory; never infers walking or a battle',()=>{
 const run=C.newRun({id:'charged-exit',name:'Cave',mode:'story',at:10},100),id='npc:unova:chargestone-cave:n-fourth',a={id:'unova:chargestone-cave',name:'Chargestone Cave',region:'Unova',trainers:[{id,name:'N',rematchListed:false}],connections:[{name:'Mistralton City',direction:'north',requires:null}]},b={id:'unova:mistralton-city',name:'Mistralton City',region:'Unova',connections:[{name:'Chargestone Cave',direction:'south',requires:null}]},key=JSON.stringify([a.id,'exits','handoff:'+b.id]),mark={runId:run.id,areaId:a.id,objective:JSON.stringify([a.id,'trainers',id]),at:20,kind:'trainer-victory',source:'manual-reviewed-observation',evidence:'Confirmed victory'};
 const hint=C.guideChargestoneExitHint(run,a,b,[mark],key,30);assert.equal(hint?.chargestoneExitArrival,true);assert.equal(hint.navigationOnly,true);
 assert.deepEqual(C.guideMapArrivalReference(run,b,[a,b],[mark],hint,40),{fromArea:a.name,key,navigationOnly:true,chargestoneExitArrival:true});
 for(const h of [[],[{...mark,source:'imported'}],[{...mark,kind:'story-action'}],[{...mark,objective:'other'}],[mark,{...mark,objective:'optional',at:21}],[mark,{...mark,at:20}]])assert.equal(C.guideChargestoneExitHint(run,a,b,h,key,30),null);
 assert.equal(C.guideMapArrivalReference(run,b,[a,b],[mark,{...mark,objective:'later',at:31}],hint,40),null);
});

test('Celestial Tower descent context needs the actual scoped bell confirmation',()=>{
 const run=C.newRun({id:'tower-return',name:'Tower',mode:'story',at:10},100),a={id:'unova:celestial-tower',name:'Celestial Tower',region:'Unova',connections:[{name:'Route 7',direction:'tower entrance',requires:null}]},b={id:'unova:route-7',name:'Route 7',region:'Unova',connections:[{name:'Celestial Tower',direction:'northwest',requires:null}]},key=JSON.stringify([a.id,'exits','handoff:'+b.id]),goal=JSON.stringify([a.id,'guide-action','celestial-bell']),action=C.guideActionTarget(a,goal),mark={runId:run.id,areaId:a.id,objective:goal,kind:'story-action',source:'manual-reviewed-observation',scope:action.scope,evidence:'Player rang rooftop bell',at:20};
 const hint=C.guideCelestialReturnHint(run,a,b,[mark],key,30);assert.equal(hint?.celestialReturnArrival,true);assert.deepEqual(C.guideMapArrivalReference(run,b,[a,b],[mark],hint,40),{fromArea:a.name,key,navigationOnly:true,celestialReturnArrival:true});
 for(const h of [[],[{...mark,scope:'wrong'}],[{...mark,kind:'trainer-victory'}],[{...mark,source:'imported'}],[mark,{...mark,objective:'other',at:21}],[mark,{...mark,at:20}]])assert.equal(C.guideCelestialReturnHint(run,a,b,h,key,30),null);
});

test('Skyla departure retains Gym exit only after actual scoped Jet Badge mark',()=>{
 const run=C.newRun({id:'skyla-exit',name:'Skyla',mode:'story',at:10},100),route={id:'unova:mistralton-city',name:'Mistralton City',region:'Unova'},target={handoff:{id:'unova:route-7',name:'Route 7',region:'Unova'},advisoryHandoff:true},goal=JSON.stringify([route.id,'guide-action','mistralton-jet-badge']),action=C.guideActionTarget(route,goal),mark={runId:run.id,areaId:route.id,objective:goal,kind:'story-action',source:'manual-reviewed-observation',scope:action.scope,evidence:'Player received Jet Badge',at:20};
 assert.equal(C.guideSkylaDepartureCue(run,route,target,[mark],30),true);
 for(const h of [[],[{...mark,scope:'wrong'}],[{...mark,kind:'trainer-victory'}],[{...mark,source:'imported'}],[mark,{...mark,objective:'other',at:21}],[mark,{...mark,at:20}]])assert.equal(C.guideSkylaDepartureCue(run,route,target,h,30),false);
 assert.equal(C.guideSkylaDepartureCue(run,route,{...target,travelHandoff:true},[mark],30),false);
});

test('Twist Mountain departure needs actual Cheren victory then latest Surf gift',()=>{
 const run=C.newRun({id:'twist-departure',name:'Twist',mode:'story',at:10},100),route={id:'unova:twist-mountain',name:'Twist Mountain',region:'Unova'},target={handoff:{id:'unova:icirrus-city',name:'Icirrus City',region:'Unova'},advisoryHandoff:true},mark=(kind,id,action,at)=>({runId:run.id,areaId:route.id,objective:JSON.stringify([route.id,kind,id]),kind:action,source:'manual-reviewed-observation',evidence:'Actual completion',at}),cheren=mark('trainers','npc:unova:twist-mountain:rival-cheren','trainer-victory',20),surf=mark('items','surf','item-collected',25);
 assert.equal(C.guideTwistDepartureCue(run,route,target,[cheren,surf],30),true);
 for(const h of [[],[surf],[cheren],[cheren,{...surf,at:19}],[cheren,{...surf,source:'imported'}],[cheren,surf,{...surf,objective:'other',at:26}],[cheren,surf,surf]])assert.equal(C.guideTwistDepartureCue(run,route,target,h,30),false);
});

test('Brycen return requires exact latest manual Freeze Badge',()=>{
 const run=C.newRun({id:'brycen-exit',name:'Brycen',mode:'story',at:10},100),route={id:'unova:icirrus-city',name:'Icirrus City',region:'Unova'},target={handoff:{id:'unova:dragonspiral-tower',name:'Dragonspiral Tower',region:'Unova'},advisoryHandoff:true},goal=JSON.stringify([route.id,'guide-action','icirrus-freeze-badge']),action=C.guideActionTarget(route,goal),mark={runId:run.id,areaId:route.id,objective:goal,kind:'story-action',source:'manual-reviewed-observation',scope:action.scope,evidence:'Player received Freeze Badge',at:20};assert.equal(C.guideBrycenDepartureCue(run,route,target,[mark],30),true);assert.equal(C.guideBrycenDepartureCue(run,route,target,[{...mark,scope:'wrong'}],30),false);assert.equal(C.guideBrycenDepartureCue(run,route,target,[mark,{...mark,objective:'other',at:21}],30),false);
});

test('Dragonspiral selected arrival requires exact latest Freeze Badge and reciprocal handoff, not a location assertion',()=>{
 const run=C.newRun({id:'tower-arrival',name:'Tower',mode:'story',at:10},100),a={id:'unova:icirrus-city',name:'Icirrus City',region:'Unova',connections:[{name:'Dragonspiral Tower',direction:'north',requires:null}]},b={id:'unova:dragonspiral-tower',name:'Dragonspiral Tower',region:'Unova',connections:[{name:'Icirrus City',direction:'south entrance',requires:null}]},goal=JSON.stringify([a.id,'guide-action','icirrus-freeze-badge']),action=C.guideActionTarget(a,goal),key=JSON.stringify([a.id,'exits','handoff:'+b.id]),mark={runId:run.id,areaId:a.id,objective:goal,kind:'story-action',source:'manual-reviewed-observation',scope:action.scope,evidence:'Player received Freeze Badge',at:20};
 const hint=C.guideDragonspiralArrivalHint(run,a,b,[mark],key,30);assert.equal(hint?.dragonspiralArrival,true);assert.deepEqual(C.guideMapArrivalReference(run,b,[a,b],[mark],hint,40),{fromArea:a.name,key,navigationOnly:true,dragonspiralArrival:true});
 assert.equal(C.guideDragonspiralArrivalHint(run,a,b,[],key,30),null);assert.equal(C.guideDragonspiralArrivalHint(run,a,{...b,connections:[]},[mark],key,30),null);assert.equal(C.guideDragonspiralArrivalHint(run,a,b,[mark,{...mark,objective:'new',at:21}],key,30),null);
});

test('Dragonspiral descent cue follows actual scoped summit dialogue, not a trainer victory',()=>{
 const run=C.newRun({id:'tower-return',name:'Tower',mode:'story',at:10},100),route={id:'unova:dragonspiral-tower',name:'Dragonspiral Tower',region:'Unova'},target={handoff:{id:'unova:icirrus-city',name:'Icirrus City',region:'Unova'},advisoryHandoff:true},goal=JSON.stringify([route.id,'guide-action','dragonspiral-n']),action=C.guideActionTarget(route,goal),mark={runId:run.id,areaId:route.id,objective:goal,kind:'story-action',source:'manual-reviewed-observation',scope:action.scope,evidence:'Actual summit dialogue',at:20};assert.equal(C.guideDragonspiralReturnCue(run,route,target,[mark],30),true);assert.equal(C.guideDragonspiralReturnCue(run,route,target,[{...mark,kind:'trainer-victory'}],30),false);assert.equal(C.guideDragonspiralReturnCue(run,route,target,[{...mark,scope:'wrong'}],30),false);assert.equal(C.guideDragonspiralReturnCue(run,route,target,[mark,{...mark,objective:'other',at:21}],30),false);
});

test('late Relic approach uses only the exact latest N summit story observation and selected reciprocal edge',()=>{
 const run=C.newRun({id:'relic-approach',name:'Relic',mode:'story',at:10},100),tower={id:'unova:dragonspiral-tower',name:'Dragonspiral Tower',region:'Unova'},source={id:'unova:route-4',name:'Route 4',region:'Unova',connections:[{name:'Desert Resort',direction:'west',requires:null}]},dest={id:'unova:desert-resort',name:'Desert Resort',region:'Unova',connections:[{name:'Route 4',direction:'SE entrance',requires:[]}]},target={handoff:dest,advisoryHandoff:true},goal=JSON.stringify([tower.id,'guide-action','dragonspiral-n']),action=C.guideActionTarget(tower,goal),mark={runId:run.id,areaId:tower.id,objective:goal,kind:'story-action',source:'manual-reviewed-observation',scope:action.scope,evidence:'Actual summit dialogue',at:20};
 assert.equal(C.guideRelicApproachCue(run,source,target,[tower,source,dest],[mark],30),'route4');
 for(const h of [[],[mark,mark],[{...mark,scope:'wrong'}],[{...mark,kind:'trainer-victory'}],[mark,{...mark,objective:'later',at:21}]])assert.equal(C.guideRelicApproachCue(run,source,target,[tower,source,dest],h,30),null);
 assert.equal(C.guideRelicApproachCue(run,source,{...target,travelHandoff:true},[tower,source,dest],[mark],30),null);assert.equal(C.guideRelicApproachCue(run,source,{...target,handoff:{...dest,connections:[]}},[tower,source,dest],[mark],30),null);
});

test('Relic Castle return requires the exact latest scoped confrontation rather than assumed battle',()=>{
 const run=C.newRun({id:'relic-return',name:'Relic',mode:'story',at:10},100),route={id:'unova:relic-castle',name:'Relic Castle',region:'Unova'},target={handoff:{id:'unova:desert-resort',name:'Desert Resort',region:'Unova'},advisoryHandoff:true},goal=JSON.stringify([route.id,'guide-action','relic-castle-confrontation']),action=C.guideActionTarget(route,goal),mark={runId:run.id,areaId:route.id,objective:goal,kind:'story-action',source:'manual-reviewed-observation',scope:action.scope,evidence:'Actual confrontation',at:20};
 assert.equal(C.guideRelicReturnCue(run,route,target,[mark],30),true);assert.equal(C.guideRelicReturnCue(run,route,target,[{...mark,kind:'trainer-victory'}],30),false);assert.equal(C.guideRelicReturnCue(run,route,target,[mark,{...mark,objective:'later',at:21}],30),false);
});

test('post-confrontation Desert Resort return selects its reverse road only after a scoped mark',()=>{
 const run=C.newRun({id:'desert-return',name:'Desert',mode:'story',at:10},100),castle={id:'unova:relic-castle',name:'Relic Castle',region:'Unova'},source={id:'unova:desert-resort',name:'Desert Resort',region:'Unova',connections:[{name:'Route 4',direction:'SE entrance',requires:[]}]},dest={id:'unova:route-4',name:'Route 4',region:'Unova',connections:[{name:'Desert Resort',direction:'west',requires:null}]},target={handoff:dest,advisoryHandoff:false},goal=JSON.stringify([castle.id,'guide-action','relic-castle-confrontation']),action=C.guideActionTarget(castle,goal),mark={runId:run.id,areaId:castle.id,objective:goal,kind:'story-action',source:'manual-reviewed-observation',scope:action.scope,evidence:'Actual confrontation',at:20};
 assert.equal(C.guideRelicApproachCue(run,source,target,[castle,source,dest],[mark],30),'desert-return');assert.equal(C.guideRelicApproachCue(run,source,{...target,advisoryHandoff:true},[castle,source,dest],[mark],30),null);assert.equal(C.guideRelicApproachCue(run,source,target,[castle,source,dest],[{...mark,source:'imported'}],30),null);
});

test('Tubeline and Route 9 selected road references require the latest Bianca victory',()=>{
 const run=C.newRun({id:'late-road',name:'Bridge',mode:'story',at:10},100),origin={id:'unova:route-8',name:'Route 8',region:'Unova',trainers:[{id:'npc:unova:route-8:rival-bianca'}]},source={id:'unova:tubeline-bridge',name:'Tubeline Bridge',region:'Unova',connections:[{name:'Route 9',direction:'east',requires:null}]},dest={id:'unova:route-9',name:'Route 9',region:'Unova',connections:[{name:'Tubeline Bridge',direction:'west',requires:null}]},target={handoff:dest,advisoryHandoff:true},goal=JSON.stringify([origin.id,'trainers','npc:unova:route-8:rival-bianca']),mark={runId:run.id,areaId:origin.id,objective:goal,kind:'trainer-victory',source:'manual-reviewed-observation',evidence:'Actual victory',at:20};
 assert.equal(C.guideLateUnovaRoadCue(run,source,target,[origin,source,dest],[mark],30),'bridge');assert.equal(C.guideLateUnovaRoadCue(run,source,target,[origin,source,dest],[{...mark,kind:'story-action'}],30),null);assert.equal(C.guideLateUnovaRoadCue(run,source,target,[origin,source,dest],[mark,{...mark,objective:'other',at:21}],30),null);
});

test('Opelucid arrival reference comes only from selected Route 9 handoff after actual Bianca victory',()=>{
 const run=C.newRun({id:'opelucid-arrival',name:'Opelucid',mode:'story',at:10},100),origin={id:'unova:route-8',name:'Route 8',region:'Unova',trainers:[{id:'npc:unova:route-8:rival-bianca'}]},source={id:'unova:route-9',name:'Route 9',region:'Unova',connections:[{name:'Opelucid City',direction:'east',requires:null}]},dest={id:'unova:opelucid-city',name:'Opelucid City',region:'Unova',connections:[{name:'Route 9',direction:'west',requires:null}]},routes=[origin,source,dest],goal=JSON.stringify([origin.id,'trainers','npc:unova:route-8:rival-bianca']),mark={runId:run.id,areaId:origin.id,objective:goal,kind:'trainer-victory',source:'manual-reviewed-observation',evidence:'Actual victory',at:20},key=JSON.stringify([source.id,'exits','handoff:'+dest.id]);
 const hint=C.guideLateUnovaArrivalHint(run,source,dest,routes,[mark],key,30);assert.equal(hint?.lateUnovaArrival,'route9');assert.deepEqual(C.guideMapArrivalReference(run,dest,routes,[mark],hint,40),{fromArea:'Route 9',key,navigationOnly:true,lateUnovaArrival:'route9'});assert.equal(C.guideLateUnovaArrivalHint(run,source,dest,routes,[mark],'wrong',30),null);
});

test('Route 10 badge-room guide uses only the selected Victory Road handoff after the latest Cheren battle',()=>{
 const run=C.newRun({id:'unova-badge-rooms',name:'Badge gates',mode:'story',at:10},100),source={id:'unova:route-10',name:'Route 10',region:'Unova',trainers:[{id:'npc:unova:route-10:rival-cheren'}],connections:[{name:'Victory Road',direction:'north; Badge Check Gates',requires:null}]},dest={id:'unova:victory-road',name:'Victory Road',region:'Unova',connections:[{name:'Route 10',direction:'south entrance',requires:null}]},target={handoff:dest,advisoryHandoff:true},goal=JSON.stringify([source.id,'trainers','npc:unova:route-10:rival-cheren']),mark={runId:run.id,areaId:source.id,objective:goal,kind:'trainer-victory',source:'manual-reviewed-observation',evidence:'Actual victory',at:20};
 assert.equal(C.guideLateUnovaRoadCue(run,source,target,[source,dest],[mark],30),'route10');
 assert.equal(C.guideLateUnovaRoadCue(run,source,target,[source,dest],[{...mark,kind:'story-action'}],30),null);
 assert.equal(C.guideLateUnovaRoadCue(run,source,target,[source,dest],[mark,{...mark,objective:'other',at:21}],30),null);
});

test('temporary castle Zekrom capture maps N’s original scene without inventing a trainer victory',()=>{
 const r={id:'unova:n-s-castle',region:'Unova',name:"N's Castle",trainers:[{id:'npc:unova:n-s-castle:n',name:'N'}]},k=JSON.stringify([r.id,'story','n-castle-story-zekrom']),m=JSON.stringify([r.id,'npcs','interaction:unova:n-s-castle:n-zekrom-story']);
 assert.equal(C.guideMapObjectiveKey(r,k),m);assert.equal(C.guideMapObjectiveKey({...r,trainers:[]},k),null);assert.equal(C.guideMapObjectiveKey(r,JSON.stringify([r.id,'story','unrelated'])),null);assert.equal(C.guideMapStepKey(r,{done:false,keys:[k],action:{kind:'story-capture',key:k}}),m);
});

test('Collector exposes only eligible optional pickup actions, unlike Story/Rush and Full Completion on the same Route 9',()=>{
 const fs=require('node:fs'),R=require('../v5-route-tools.js'),Q=require('../v5-map-npc-card.js'),S=fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'),routes=JSON.parse(S.trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,'')),r=routes.find(x=>x.id==='unova:route-9');
 // A synthetic allowed optional battle proves mode behavior without promoting any unresolved Route 9 trainer.
 r.trainers.push({id:'synthetic-optional-battle',name:'Synthetic optional battle',requires:[]});
 const k=(kind,id)=>JSON.stringify([r.id,kind,id]),fling=k('items','baseball-fling'),lemonade=k('items','mall-lemonade'),hp=k('items','hp-up'),battle=k('trainers','synthetic-optional-battle');
 const available=mode=>{const run=make(mode);return C.guideCompletionSteps(run,r,C.areaObjectives(run,r,{},R,[]),R);};
 for(const mode of ['story','rush'])assert.deepEqual(available(mode),[]);
 assert.deepEqual(available('collector').map(x=>x.action?.key),[fling,lemonade]);
 assert.deepEqual(available('completion').map(x=>x.action?.key),[battle,fling,lemonade]);
 const run=make('collector'),checks={[fling]:true},done=C.guideCompletionSteps(run,r,C.areaObjectives(run,r,checks,R,[]),R);
 assert.equal(done[0].done,true);assert.equal(done[0].action,null);assert.equal(done[1].action.key,lemonade);
 assert.ok(!done.some(x=>x.keys.includes(hp)||x.keys.includes(battle)));
 const blocked=C.guideCompletionSteps(run,r,C.areaObjectives(run,r,{},R,[]),R,new Set(),new Set([fling]));assert.equal(blocked[0].action,null);
 const index=require('../beta-npc-references.cjs').createReferenceIndex(S)('Route 9','Unova');
 assert.equal(Q.guideObjectiveDescriptor(index,fling).key,'348:actor:8');assert.equal(Q.guideObjectiveDescriptor(index,lemonade).key,'348:interactable:5');
});
