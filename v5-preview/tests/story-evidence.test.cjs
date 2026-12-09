const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-story-evidence.js');
const now=Date.UTC(2026,11,3,12),start=now-60000,run={id:'run-1',startedAt:start},route={id:'kanto:test',name:'Test',trainers:[{id:'trainer',name:'Trainer'},{id:'ambiguous',name:'Unknown stage',stageUnresolved:true}],items:[{id:'gift',name:'Gift'},{id:'repeat',name:'Repeat',repeat:true}]};
const key=(kind,id)=>JSON.stringify([route.id,kind,id]),trainer=key('trainers','trainer'),item=key('items','gift'),story=key('story','unlock');
const tools={checkpoint:(routes,k)=>{const v=JSON.parse(k),r=routes.find(r=>r.id===v[0]),entry=r?.[v[1]]?.find(x=>x.id===v[2]);return entry?{route:r,kind:v[1],entry}:null},completion:()=>({conflict:false,excluded:false})};
const C={areaObjectives:(r,area,checks)=>{const rows=[{key:trainer,kind:'trainers',name:'Trainer',state:checks[trainer]?'done':'selected'},{key:item,kind:'items',name:'Gift',state:checks[item]?'done':'selected'},{key:story,kind:'story',name:'Unlock',state:r.storyReviews?.some(x=>x.key===story)?'done':'story-review'}];return {rows,selected:rows.filter(x=>x.state==='selected'),unresolved:rows.filter(x=>x.state==='story-review')}},
areaGate:()=>({allowed:true,rows:[]}),progressSummary:(r,o)=>({total:o.rows.length,done:o.rows.filter(x=>x.state==='done').length,remaining:o.rows.filter(x=>x.state!=='done').length}),reviewedTeam:()=>({allowed:true})};
const input={kind:'trainer-victory',objective:trainer,at:now-1000,confirmed:true,evidence:'Reviewed outcome',result:'victory',stage:'story'};
test('exact story victories count only in the current challenge run',()=>{
 const history=A.record([],run,route,tools,C,input,now);
 assert.deepEqual(A.checks(history,run),{[trainer]:true});
 assert.deepEqual(A.checks(history,{...run,id:'other'}),{});
 assert.equal(A.record(history,run,route,tools,C,input,now),history);
 assert.throws(()=>A.record(history,run,route,tools,C,{...input,evidence:'Changed'},now),/already recorded/);
});
test('challenge starts, losses, rematches and ambiguous battle stages are rejected',()=>{
 for(const patch of [{result:'start'},{result:'loss'},{stage:'rematch'},{objective:key('trainers','ambiguous')},{at:start-1},{confirmed:false}])assert.throws(()=>A.record([],run,route,tools,C,{...input,...patch},now));
});
test('NPC dialogue requires a completed story action and items require actual collection',()=>{
 let h=A.record([],run,route,tools,C,input,now);
 const s={...input,kind:'story-action',objective:story,actionCompleted:false};
 assert.throws(()=>A.record(h,run,route,tools,C,s,now),/Dialogue alone/);
 h=A.record(h,run,route,tools,C,{...s,actionCompleted:true},now);
 assert.equal(A.reviewedRun(h,run).storyReviews[0].key,story);
 assert.equal(A.readiness(h,run,route,{}, {},tools,C,null,now).ready,false);
 assert.throws(()=>A.record(h,run,route,tools,C,{...input,kind:'item-collected',objective:item},now));
 h=A.record(h,run,route,tools,C,{...input,kind:'item-collected',objective:item,actionCompleted:true},now);
 assert.equal(A.readiness(h,run,route,{}, {},tools,C,null,now).ready,true);
 assert.equal(A.readiness(h,{...run,id:'other'},route,{}, {},tools,C,null,now).ready,false);
});
test('unknown requirements, deferrals or unmet team eligibility cannot certify area readiness',()=>{
 const empty={...C,areaObjectives:()=>({rows:[],selected:[],unresolved:[]})};
 assert.equal(A.readiness([],run,route,{}, {},tools,empty,null,now).ready,false);
 const deferred={...C,progressSummary:()=>({total:1,remaining:1,done:0}),areaObjectives:()=>({rows:[{state:'deferred'}],selected:[],unresolved:[]})};
 assert.equal(A.readiness([],run,route,{}, {},tools,deferred,null,now).ready,false);
});

test('completion proposal requires complete run objectives and explicit coverage and exit evidence',()=>{
 const finish={at:now,confirmed:true,coverageConfirmed:true,storyExitConfirmed:true,evidence:'Actual area completion'};
 assert.throws(()=>A.completionCandidate([],run,route,{}, {},tools,C,null,finish,now),/not all complete/);
 let h=A.record([],run,route,tools,C,input,now);
 h=A.record(h,run,route,tools,C,{...input,kind:'story-action',objective:story,actionCompleted:true},now);
 h=A.record(h,run,route,tools,C,{...input,kind:'item-collected',objective:item,actionCompleted:true},now);
 for(const patch of [{coverageConfirmed:false},{storyExitConfirmed:false},{confirmed:false},{at:now-2000}])assert.throws(()=>A.completionCandidate(h,run,route,{}, {},tools,C,null,{...finish,...patch},now));
 assert.deepEqual(A.completionCandidate(h,run,route,{}, {},tools,C,null,{...finish,confirmOpen:true},now),{kind:'area',targetId:route.id,at:now,confirmed:true,confirmOpen:true,evidence:'Actual area completion'});
 assert.throws(()=>A.completionCandidate(h,{...run,catches:[{routeId:route.id,at:now}]},route,{}, {},tools,C,null,{...finish,at:now-500},now),/catch evidence/);
});

const timingPath=require('node:path').join(__dirname,'../v5-playthrough-timing.js');
test('reviewed area completion feeds the actual split engine without counting offline gaps',{skip:!require('node:fs').existsSync(timingPath)&&'Requires timing PR #30'},()=>{
 const T=require(timingPath),fullRun={...run,name:'Reviewed run',rules:{mode:'story',trainers:'required',items:'required',catchMode:'off',shinyMode:'off',progression:'strict'}},area={...route,region:'Kanto'};
 let h=A.record([],fullRun,area,tools,C,{...input,at:start+10000},now);
 h=A.record(h,fullRun,area,tools,C,{...input,kind:'story-action',objective:story,actionCompleted:true,at:start+15000},now);
 h=A.record(h,fullRun,area,tools,C,{...input,kind:'item-collected',objective:item,actionCompleted:true,at:now-1000},now);
 const finish={at:now,confirmed:true,coverageConfirmed:true,storyExitConfirmed:true,evidence:'Reviewed completed area'};
 const candidate=A.completionCandidate(h,fullRun,area,{}, {},tools,C,null,finish,now);
 const sessions=[{loginAt:start,logoutAt:start+20000},{loginAt:start+40000,logoutAt:now}];
 const splits=T.recordSplit([],fullRun,[area],candidate,now,sessions);
 assert.equal(splits[0].elapsedMs,40000);
 assert.equal(splits[0].segmentMs,40000);
 assert.equal(splits[0].ranked,false);
 assert.equal(T.recordSplit(splits,fullRun,[area],candidate,now,sessions),splits);
});

test('unbound mandatory battle and temporary capture require the actual outcome',()=>{
 const observed={...input,kind:'story-action',objective:story,actionCompleted:true,result:null,stage:null};
 const battle={...C,sourceNotes:()=>({objectives:[{id:'unlock',kind:'battle'}]})};
 assert.throws(()=>A.record([],run,route,tools,battle,observed,now),/actual required story victory/);
 assert.equal(A.record([],run,route,tools,battle,{...observed,result:'victory',stage:'story'},now).length,1);
 const capture={...C,sourceNotes:()=>({objectives:[{id:'unlock',kind:'temporary-capture'}]})};
 assert.throws(()=>A.record([],run,route,tools,capture,observed,now),/temporary story capture/);
 assert.equal(A.record([],run,route,tools,capture,{...observed,result:'capture'},now).length,1);
});

test('exact unbound story scope survives evidence replay and explicit scope re-review',()=>{
 const Actual=require('../v5-challenge.js');
 const r={id:'unova:dreamyard',name:'Dreamyard',region:'Unova',items:[],trainers:[{id:'npc:unova:dreamyard:grunt-1',name:'Grunt 1'}]},other={...r,trainers:[{id:'npc:unova:dreamyard:grunt-2',name:'Grunt 2'}]};
 const active=Actual.newRun({id:'scope-run',name:'Scope test',at:start},now);
 const T={...tools,objectiveAccess:()=>({status:'Not evaluated',allowed:false})};
 const row=(h,area)=>Actual.areaObjectives(A.reviewedRun(h,active),area,A.checks(h,active),T,null).rows.find(x=>x.kind==='story');
 const event={kind:'story-action',objective:row([],r).key,at:now-2000,confirmed:true,evidence:'Observed missing grunt victory',result:'victory',stage:'story',actionCompleted:true};
 const h=A.record([],active,r,T,Actual,event,now);
 assert.equal(typeof h[0].scope,'string');
 assert.equal(row(h,r).state,'done');
 assert.equal(row(h,other).state,'story-review');
 assert.equal(A.record(h,active,r,T,Actual,event,now),h);
 assert.throws(()=>A.record(h,active,other,T,Actual,{...event,at:now-1000},now),/already recorded/);
 assert.throws(()=>A.record(h,active,other,T,Actual,{...event,replaceScope:true,at:now-3000},now));
 const replaced=A.record(h,active,other,T,Actual,{...event,replaceScope:true,at:now-1000},now);
 assert.equal(replaced.length,1);
 assert.equal(row(replaced,other).state,'done');
 assert.equal(row(replaced,r).state,'story-review');
 const legacy=h.map(({scope,...x})=>x);
 assert.equal(row(legacy,r).state,'story-review');
 assert.equal(row(A.record(legacy,active,r,T,Actual,{...event,replaceScope:true},now),r).state,'done');
});
