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


test('all five starter selections record only exact advisory run evidence, not catches or gates',()=>{
 const Actual=require('../v5-challenge.js'),T=require('../v5-route-tools.js'),R=require('../reference/challenge-reference.json');
 const areas=['kanto:pallet-town','johto:new-bark-town','hoenn:route-101','sinnoh:route-201','unova:nuvema-town'].map(id=>require('../routes/'+id.replace(':','-')+'.json'));
 const active=Actual.newRun({id:'starter-guide',name:'Starter guide',at:start},now);
 for(const r of areas){
  const q=Actual.guideActionOptions(r).find(x=>x.result==='starter-selected');assert.ok(q);assert.equal(Actual.guideActionOptions(r).filter(x=>x.result==='starter-selected').length,1);assert.equal(R.storyReviewCandidates.find(x=>x.id===q.id).classification,'unknown');
  const event={kind:'story-action',objective:q.key,at:now-1000,confirmed:true,actionCompleted:true,result:'starter-selected',evidence:'Synthetic actual starter choice'};
  const state=(h,rr=active)=>Actual.storyGuideStatus(rr,r,h,now).find(x=>x.id===q.id).state;
  assert.equal(state([]),'awaiting-observation');
  for(const patch of [{confirmed:false},{actionCompleted:false},{result:null},{result:'capture'},{at:start-1},{objective:JSON.stringify([r.id,'guide-action','unrelated'])}])assert.throws(()=>A.record([],active,r,T,Actual,{...event,...patch},now));
  const h=A.record([],active,r,T,Actual,event,now);assert.equal(state(h),'observed');assert.equal(state(h,{...active,id:'other'}),'awaiting-observation');
  assert.equal(state([{...h[0],scope:'wrong'}]),'awaiting-observation');assert.equal(state([{...h[0],source:'reviewed-league-attempt'}]),'awaiting-observation');assert.equal(state([h[0],h[0]]),'reference-review');
  assert.equal(A.record(h,active,r,T,Actual,event,now),h);assert.deepEqual(A.checks(h,active),{});assert.deepEqual(A.reviewedRun(h,active).storyReviews,[]);assert.deepEqual(A.reviewedRun(h,active).catches,[]);
  assert.deepEqual(Actual.areaObjectives(A.reviewedRun(h,active),r,{},T,null),Actual.areaObjectives(A.reviewedRun([],active),r,{},T,null));
  assert.equal(Actual.storySequenceEvidence(active,r.region,areas,h,null,null,now).find(x=>x.id===q.id).evidenceState,'observed');
 }
 assert.deepEqual(Actual.guideActionOptions({id:'johto:route-35'}),[]);
});


test('starter outcome cannot be applied to a mandatory story action or ordinary item',()=>{
 for(const objective of [story,item,trainer])assert.throws(()=>A.record([],run,route,tools,C,{...input,kind:objective===item?'item-collected':'story-action',objective,actionCompleted:true,result:'starter-selected'},now),/exact advisory starter objective/);
});


test('starter review UI saves only the exact advisory observation and rejects stale area or duplicate submissions',()=>{
 const fs=require('node:fs'),path=require('node:path'),Actual=require('../v5-challenge.js'),T=require('../v5-route-tools.js');
 const routes=[require('../routes/kanto-pallet-town.json'),require('../routes/kanto-viridian-city.json')];
 const active=Actual.newRun({id:'starter-ui',name:'Starter UI',at:start},now),state={drafts:{challengeV5:{area:routes[0].id,run:active},storyEvidenceV5:[]},routeChecksV5:{existing:true}},handlers=[],alerts=[];
 let saves=0,renders=0;
 const document={addEventListener:(type,fn)=>{if(type==='submit')handlers.push(fn)}};
 const ui=fs.readFileSync(path.join(__dirname,'../v5-story-evidence-ui.js'),'utf8');
 new Function('V5StoryEvidence','V5Challenge','V5RouteTools','V5Routes','V','sub','renderers','document','formData','alert','save','rerender',ui)(A,Actual,T,routes,()=>state,'Playthrough',{},document,x=>x.data,x=>alerts.push(x),()=>saves++,()=>renders++);
 const q=Actual.guideActionOptions(routes[0])[0],input={objective:q.key,outcome:'guide-starter',at:now-1000,confirmed:true,evidence:'Synthetic starter choice'};
 const submit=data=>{for(const fn of handlers)fn({target:{dataset:{v5StoryEvidence:'1'},data},preventDefault(){}})};
 submit({...input,confirmed:false});assert.equal(saves,0);
 state.drafts.challengeV5.area=routes[1].id;submit(input);assert.equal(saves,0);
 state.drafts.challengeV5.area=routes[0].id;submit(input);assert.equal(saves,1);assert.equal(renders,1);assert.equal(state.drafts.challengeV5.run,active);assert.deepEqual(state.routeChecksV5,{existing:true});assert.equal(state.drafts.storyEvidenceV5.length,1);
 submit(input);assert.equal(saves,1);assert.equal(alerts.at(-1),'Already recorded');
});


test('six advisory actions require matching outcomes and later Jasmine visit chronology',()=>{
 const C=require('../v5-challenge.js'),T=require('../v5-route-tools.js');
 const active=C.newRun({id:'dialogue-guide',name:'Dialogue guide',at:start},now);
 const routes=['johto-new-bark-town','johto-glitter-lighthouse','hoenn-route-104','sinnoh-oreburgh-mine','sinnoh-sunyshore-city'].map(id=>require('../routes/'+id+'.json'));
 let total=0;
 for(const r of routes)for(const q of C.guideActionOptions(r).filter(x=>x.result!=='starter-selected')){
  total++;const event={kind:'story-action',objective:q.key,result:q.result,at:now-1000,confirmed:true,actionCompleted:true,evidence:'Synthetic completed exact action'};
  const state=(run,h)=>C.storyGuideStatus(run,r,h,now).find(x=>x.id===q.id).state;
  let current=active;
  if(q.visitStage){assert.equal(state(active,[]),'later-visit');assert.throws(()=>A.record([],active,r,T,C,event,now),/later story visit/);current=C.recordStoryGuideVisit(active,r,{stage:q.visitStage.id,confirmed:true,at:now-2000,evidence:'Synthetic actual return'},now);assert.throws(()=>A.record([],current,r,T,C,{...event,at:now-3000},now),/later story visit/);}
  assert.equal(state(current,[]),'awaiting-observation');
  for(const patch of [{actionCompleted:false},{result:'starter-selected'},{result:'capture'},{confirmed:false},{objective:JSON.stringify([r.id,'guide-action','unrelated'])}])assert.throws(()=>A.record([],current,r,T,C,{...event,...patch},now));
  const h=A.record([],current,r,T,C,event,now);assert.equal(state(current,h),'observed');assert.equal(state({...current,id:'other'},h),q.visitStage?'visit-review':'awaiting-observation');assert.deepEqual(A.checks(h,current),{});assert.deepEqual(A.reviewedRun(h,current).storyReviews,[]);
  assert.deepEqual(C.areaObjectives(A.reviewedRun(h,current),r,{},T,null),C.areaObjectives(A.reviewedRun([],current),r,{},T,null));
  if(q.id==='lighthouse-medicine-delivery')assert.equal(C.storyGuideStatus(current,r,h,now).find(x=>x.id==='lighthouse-jasmine').state,'awaiting-observation');
 }
 assert.equal(total,6);
});


test('advisory starter observations establish a prior visit for return suggestions, never an access grant',()=>{
 const C=require('../v5-challenge.js'),T=require('../v5-route-tools.js');
 const pallet=require('../routes/kanto-pallet-town.json'),viridian=require('../routes/kanto-viridian-city.json'),active=C.newRun({id:'return-guide',name:'Return guide',at:start},now);
 const q=C.guideActionOptions(pallet).find(x=>x.result==='starter-selected'),event={kind:'story-action',objective:q.key,result:q.result,at:now-3000,confirmed:true,actionCompleted:true,evidence:'Synthetic selection'};
 const h=A.record([],active,pallet,T,C,event,now),parcel={runId:active.id,areaId:viridian.id,objective:JSON.stringify([viridian.id,'items','oak-parcel']),kind:'item-collected',at:now-1000,evidence:'Synthetic actual Parcel receipt',source:'manual-reviewed-observation'};
 const returns=history=>C.storyGuideReturns(active,[pallet,viridian],history,viridian.id,now).find(x=>x.areaId===pallet.id);
 assert.equal(returns([]),undefined);assert.equal(returns(h).state,'waiting-evidence');assert.equal(returns([...h,parcel]).state,'review-return');
 assert.equal(returns([{...h[0],scope:'wrong'},parcel]),undefined);assert.equal(returns([{...h[0],runId:'other'},parcel]),undefined);assert.equal(returns([h[0],h[0],parcel]),undefined);
 assert.deepEqual(A.checks(h,active),{});assert.deepEqual(A.reviewedRun(h,active).storyReviews,[]);
});


test('advisory dialogue, delivery and transport UI submits exact outcomes and preserves chronology',()=>{
 const fs=require('node:fs'),path=require('node:path'),C=require('../v5-challenge.js'),T=require('../v5-route-tools.js');
 const routes=[require('../routes/johto-glitter-lighthouse.json'),require('../routes/hoenn-route-104.json')];
 const active=C.newRun({id:'guide-ui',name:'Guide UI',at:start},now),state={drafts:{challengeV5:{area:routes[0].id,run:active},storyEvidenceV5:[]},routeChecksV5:{existing:true}},handlers=[],alerts=[];let saves=0,renders=0;
 const document={addEventListener:(type,fn)=>{if(type==='submit')handlers.push(fn)}};
 new Function('V5StoryEvidence','V5Challenge','V5RouteTools','V5Routes','V','sub','renderers','document','formData','alert','save','rerender',fs.readFileSync(path.join(__dirname,'../v5-story-evidence-ui.js'),'utf8'))(A,C,T,routes,()=>state,'Playthrough',{},document,x=>x.data,x=>alerts.push(x),()=>saves++,()=>renders++);
 const [first,second]=['lighthouse-jasmine','lighthouse-medicine-delivery'].map(id=>C.guideActionOptions(routes[0]).find(x=>x.id===id));
 const event=(q,at)=>({objective:q.key,outcome:'guide-'+q.result,at,confirmed:true,evidence:'Synthetic observed event'});
 const submit=data=>{for(const fn of handlers)fn({target:{dataset:{v5StoryEvidence:'1'},data},preventDefault(){}})};
 submit(event(second,now-4000));assert.equal(saves,0);
 submit({...event(first,now-5000),outcome:'guide-delivery-completed'});assert.equal(saves,0);
 submit(event(first,now-5000));assert.equal(saves,1);
 const returned=C.recordStoryGuideVisit(active,routes[0],{stage:'medicine-return',confirmed:true,at:now-3000,evidence:'Synthetic return'},now);state.drafts.challengeV5.run=returned;
 submit(event(second,now-4000));assert.equal(saves,1);submit(event(second,now-2000));assert.equal(saves,2);submit(event(second,now-2000));assert.equal(saves,2);
 const status=C.storyGuideStatus(returned,routes[0],state.drafts.storyEvidenceV5,now);assert.equal(status.find(x=>x.id===first.id).state,'observed');assert.equal(status.find(x=>x.id===second.id).state,'observed');
 state.drafts.challengeV5.area=routes[1].id;const boat=C.guideActionOptions(routes[1]).find(x=>x.result==='transport-arranged');submit({...event(boat,now-1000),outcome:'guide-dialogue-completed'});assert.equal(saves,2);submit(event(boat,now-1000));assert.equal(saves,3);
 assert.equal(renders,3);assert.equal(state.drafts.challengeV5.run,returned);assert.deepEqual(state.routeChecksV5,{existing:true});assert.equal(state.drafts.storyEvidenceV5.length,3);
});


test('eight obstruction and scene observations never grant access, ordinary victories or catches',()=>{
 const C=require('../v5-challenge.js'),T=require('../v5-route-tools.js');
 const active=C.newRun({id:'scene-guide',name:'Scene guide',at:start},now);
 const ids=['johto-route-36','kanto-route-16','hoenn-fortree-city','unova-route-6','johto-burned-tower','hoenn-sky-pillar','unova-celestial-tower','unova-dragonspiral-tower'];
 let count=0;
 for(const id of ids){const r=require('../routes/'+id+'.json');for(const q of C.guideActionOptions(r).filter(x=>['obstruction-cleared','scene-completed'].includes(x.result))){
  count++;const e={kind:'story-action',objective:q.key,result:q.result,at:now-1000,confirmed:true,actionCompleted:true,evidence:'Synthetic completed exact event'},status=h=>C.storyGuideStatus(active,r,h,now).find(x=>x.id===q.id).state;
  assert.equal(status([]),'awaiting-observation');
  for(const patch of [{result:'capture'},{result:'victory'},{result:'dialogue-completed'},{result:q.result==='scene-completed'?'obstruction-cleared':'scene-completed'},{actionCompleted:false},{confirmed:false},{at:start-1},{objective:JSON.stringify([r.id,'guide-action','unrelated'])}])assert.throws(()=>A.record([],active,r,T,C,{...e,...patch},now));
  const h=A.record([],active,r,T,C,e,now);assert.equal(status(h),'observed');assert.equal(status([{...h[0],scope:'wrong'}]),'awaiting-observation');assert.equal(status([h[0],h[0]]),'reference-review');
  assert.deepEqual(A.checks(h,active),{});assert.deepEqual(A.reviewedRun(h,active).storyReviews,[]);assert.deepEqual(A.reviewedRun(h,active).catches,[]);assert.deepEqual(C.areaObjectives(A.reviewedRun(h,active),r,{},T,null),C.areaObjectives(A.reviewedRun([],active),r,{},T,null));
 }}assert.equal(count,8);
});


test('quick walkthrough confirmation records just-completed events without mandatory checklist changes',()=>{
 const fs=require('node:fs'),path=require('node:path'),C=require('../v5-challenge.js'),T=require('../v5-route-tools.js');
 const routes=[require('../routes/kanto-route-16.json'),require('../routes/hoenn-sky-pillar.json'),require('../routes/johto-glitter-lighthouse.json')];
 const active=C.newRun({id:'quick-guide',name:'Quick guide',at:Date.now()-60000}),state={drafts:{challengeV5:{area:routes[0].id,run:active},storyEvidenceV5:[]},routeChecksV5:{existing:true}},handlers=[],alerts=[];let saves=0,renders=0,confirmed=false,prompts=0;
 const document={addEventListener:(type,fn)=>{if(type==='click')handlers.push(fn)}};
 new Function('V5StoryEvidence','V5Challenge','V5RouteTools','V5Routes','V','sub','renderers','document','alert','save','rerender','confirm',fs.readFileSync(path.join(__dirname,'../v5-story-evidence-ui.js'),'utf8'))(A,C,T,routes,()=>state,'Playthrough',{},document,x=>alerts.push(x),()=>saves++,()=>renders++,()=>{prompts++;return confirmed});
 const click=(r,q,patch={})=>{for(const fn of handlers)fn({target:{closest:s=>s==='[data-v5-guide-now]'?{dataset:{v5GuideNow:q.key,run:active.id,area:r.id,...patch}}:null}})};
 const q=C.guideActionOptions(routes[0])[0];click(routes[0],q);assert.equal(prompts,1);assert.equal(saves,0);confirmed=true;
 click(routes[0],q,{run:'other'});assert.equal(prompts,1);assert.equal(saves,0);
 click(routes[0],q);assert.equal(saves,1);click(routes[0],q);assert.equal(saves,1);assert.equal(prompts,2);
 state.drafts.challengeV5.area=routes[1].id;click(routes[0],q);assert.equal(saves,1);
 const scene=C.guideActionOptions(routes[1])[0];click(routes[1],scene);assert.equal(saves,2);
 state.drafts.challengeV5.area=routes[2].id;const medicine=C.guideActionOptions(routes[2]).find(x=>x.id==='lighthouse-medicine-delivery');click(routes[2],medicine);assert.equal(saves,2);assert.equal(prompts,3);
 assert.equal(renders,2);assert.equal(state.drafts.challengeV5.run,active);assert.deepEqual(state.routeChecksV5,{existing:true});assert.equal(state.drafts.storyEvidenceV5.length,2);assert.ok(state.drafts.storyEvidenceV5.every(x=>x.source==='manual-reviewed-observation'&&x.kind==='story-action'));assert.deepEqual(A.reviewedRun(state.drafts.storyEvidenceV5,active).storyReviews,[]);assert.deepEqual(A.checks(state.drafts.storyEvidenceV5,active),{});
});


test('ten regional story interactions accept only exact advisory outcomes and preserve later disguise chronology',()=>{
 const C=require('../v5-challenge.js'),T=require('../v5-route-tools.js');
 const active=C.newRun({id:'regional-guide',name:'Regional guide',at:start},now);
 const entries=[['johto-azalea-town','azalea-kurt'],['kanto-pokemon-tower','tower-ghost'],['sinnoh-lake-acuity','acuity-barry'],['hoenn-granite-cave','granite-letter'],['hoenn-slateport-city','slateport-goods'],['hoenn-cave-of-origin','origin-wallace'],['hoenn-sootopolis-city','sootopolis-resolution'],['johto-goldenrod-city','radio-disguise'],['unova-opelucid-city','opelucid-dialogue'],['sinnoh-canalave-city','canalave-library-meeting']];
 for(const [area,id] of entries){const r=require('../routes/'+area+'.json'),q=C.guideActionOptions(r).find(x=>x.id===id);assert.ok(q,id);
  const e={kind:'story-action',objective:q.key,result:q.result,at:now-1000,confirmed:true,actionCompleted:true,evidence:'Synthetic completed exact event'};
  let current=active;const status=(run,h)=>C.storyGuideStatus(run,r,h,now).find(x=>x.id===q.id).state;
  if(q.visitStage){assert.equal(status(active,[]),'later-visit');assert.throws(()=>A.record([],active,r,T,C,e,now),/later story visit/);current=C.recordStoryGuideVisit(active,r,{stage:q.visitStage.id,confirmed:true,at:now-2000,evidence:'Synthetic actual later visit'},now);assert.throws(()=>A.record([],current,r,T,C,{...e,at:now-3000},now),/later story visit/);}
  assert.equal(status(current,[]),'awaiting-observation');
  for(const patch of [{result:'capture'},{result:'victory'},{result:q.result==='scene-completed'?'delivery-completed':'scene-completed'},{actionCompleted:false},{confirmed:false},{at:start-1},{objective:JSON.stringify([r.id,'guide-action','unrelated'])}])assert.throws(()=>A.record([],current,r,T,C,{...e,...patch},now));
  const h=A.record([],current,r,T,C,e,now);assert.equal(status(current,h),'observed');assert.equal(status(current,[{...h[0],scope:'wrong'}]),'awaiting-observation');assert.equal(status(current,[h[0],h[0]]),'reference-review');assert.deepEqual(A.checks(h,current),{});assert.deepEqual(A.reviewedRun(h,current).storyReviews,[]);assert.deepEqual(A.reviewedRun(h,current).catches,[]);assert.deepEqual(C.areaObjectives(A.reviewedRun(h,current),r,{},T,null),C.areaObjectives(A.reviewedRun([],current),r,{},T,null));
 }
});


test('eight remaining story milestones require the exact completed outcome without inferring sub-battles, badge or access credit',()=>{
 const C=require('../v5-challenge.js'),T=require('../v5-route-tools.js');
 const active=C.newRun({id:'milestone-guide',name:'Milestone guide',at:start},now);
 const entries=[['unova-cold-storage','cold-storage-plasma'],['unova-relic-castle','relic-castle-confrontation'],['johto-lake-of-rage','rage-lance'],['johto-team-rocket-hq','hq-passwords'],['johto-team-rocket-hq','hq-signal'],['johto-dragon-s-den','dragon-den-trial'],['unova-wellspring-cave','wellspring-rescue'],['johto-cherrygrove-city','cherrygrove-tour']];
 for(const [area,id] of entries){const r=require('../routes/'+area+'.json'),q=C.guideActionOptions(r).find(x=>x.id===id);assert.ok(q,id);
  const e={kind:'story-action',objective:q.key,result:q.result,at:now-1000,confirmed:true,actionCompleted:true,evidence:'Synthetic completed exact event'},status=h=>C.storyGuideStatus(active,r,h,now).find(x=>x.id===q.id).state;
  assert.equal(status([]),'awaiting-observation');
  for(const patch of [{result:'capture'},{result:'victory'},{result:q.result==='scene-completed'?'sequence-completed':'scene-completed'},{actionCompleted:false},{confirmed:false},{at:start-1},{objective:JSON.stringify([r.id,'guide-action','unrelated'])}])assert.throws(()=>A.record([],active,r,T,C,{...e,...patch},now));
  const h=A.record([],active,r,T,C,e,now);assert.equal(status(h),'observed');assert.equal(status([{...h[0],scope:'wrong'}]),'awaiting-observation');assert.equal(status([h[0],h[0]]),'reference-review');assert.deepEqual(A.checks(h,active),{});assert.deepEqual(A.reviewedRun(h,active).storyReviews,[]);assert.deepEqual(A.reviewedRun(h,active).catches,[]);assert.deepEqual(C.areaObjectives(A.reviewedRun(h,active),r,{},T,null),C.areaObjectives(A.reviewedRun([],active),r,{},T,null));
  if(id==='hq-passwords'||id==='hq-signal'){const other=id==='hq-passwords'?'hq-signal':'hq-passwords';assert.equal(C.storyGuideStatus(active,r,h,now).find(x=>x.id===other).state,'awaiting-observation');}
 }
});


test('four final advisory observations preserve exact scopes and distinct Distortion World victories',()=>{
 const C=require('../v5-challenge.js'),T=require('../v5-route-tools.js');
 const active=C.newRun({id:'final-guide',name:'Final guide',at:start},now);
 const entries=[['sinnoh-veilstone-city','veilstone-hq-resolution'],['sinnoh-distortion-world','distortion-cyrus'],['sinnoh-distortion-world','distortion-giratina'],['unova-nacrene-city','nacrene-dark-stone']];
 for(const [area,id] of entries){const r=require('../routes/'+area+'.json'),q=C.guideActionOptions(r).find(x=>x.id===id);assert.ok(q,id);
 const e={kind:'story-action',objective:q.key,result:q.result,at:now-1000,confirmed:true,actionCompleted:true,evidence:'Synthetic completed exact event'},status=h=>C.storyGuideStatus(active,r,h,now).find(x=>x.id===q.id).state;
 assert.equal(status([]),'awaiting-observation');
 for(const patch of [{result:'capture'},{result:'victory'},{result:'item-collected'},{result:q.result==='sequence-completed'?'guide-battle-won':'sequence-completed'},{actionCompleted:false},{confirmed:false},{at:start-1},{objective:JSON.stringify([r.id,'guide-action','unrelated'])}])assert.throws(()=>A.record([],active,r,T,C,{...e,...patch},now));
 const h=A.record([],active,r,T,C,e,now);assert.equal(status(h),'observed');assert.equal(status([{...h[0],scope:'wrong'}]),'awaiting-observation');assert.equal(status([h[0],h[0]]),'reference-review');assert.deepEqual(A.checks(h,active),{});assert.deepEqual(A.reviewedRun(h,active).storyReviews,[]);assert.deepEqual(A.reviewedRun(h,active).catches,[]);assert.deepEqual(C.areaObjectives(A.reviewedRun(h,active),r,{},T,null),C.areaObjectives(A.reviewedRun([],active),r,{},T,null));
 if(id.startsWith('distortion-')){const other=id==='distortion-cyrus'?'distortion-giratina':'distortion-cyrus';assert.equal(C.storyGuideStatus(active,r,h,now).find(x=>x.id===other).state,'awaiting-observation');assert.equal(r.trainers.length,0);}
 if(id==='nacrene-dark-stone'){assert.equal(r.items.find(x=>x.id==='light').name,'Dark Stone');assert.match(q.name,/Dark Stone at Nacrene Museum/);assert.equal(q.result,'story-stone-received');}
 }
});

test('the guide and Lenora card share the Dark Stone name without creating a second pickup',()=>{
 const C=require('../v5-challenge.js'),T=require('../v5-route-tools.js');
 const r=require('../routes/unova-nacrene-city.json');
 const rows=T.npcInteractionCards(r).filter(n=>n.linked.some(i=>i.id==='light'));
 assert.equal(rows.length,1);
 const card=rows[0];
 assert.equal(card.name,'Lenora');
 assert.equal(card.linked.find(i=>i.id==='light').name,'Dark Stone');
 assert.match(card.location,/Nacrene Museum after the Relic Castle/);
 assert.match(card.source,/FQnWFZ_UYdY/);
 assert.equal(T.completion(r,'items',r.items.find(i=>i.id==='light'),{}).done,false);
 assert.match(C.guideActionOptions(r).find(i=>i.id==='nacrene-dark-stone').name,/Dark Stone/);
});

test('Undo removes only the exact manual mark in the current run and leaves it markable again',()=>{
 const h=A.record([],run,route,tools,C,input,now);
 const picked=A.record(h,run,route,tools,C,{...input,kind:'item-collected',objective:item,actionCompleted:true},now);
 const marked=A.record(picked,run,route,tools,C,{...input,kind:'story-action',objective:story,actionCompleted:true},now);
 const other={...run,id:'other'};
 const history=A.record(marked,other,route,tools,C,input,now);
 assert.equal(A.manualMark(history,run,route,trainer).at,input.at);
 for(const [kind,objective] of [['trainer-victory',trainer],['item-collected',item],['story-action',story]]){
  const undone=A.undoMark(history,run,route,objective,input.at);
  assert.equal(undone.length,history.length-1);
  assert.equal(A.manualMark(undone,run,route,objective),null);
  assert.equal(undone.some(x=>x.runId===other.id&&x.objective===trainer),true);
  assert.equal(A.record(undone,run,route,tools,C,{...input,kind,objective,actionCompleted:true},now).length,history.length);
 }
 assert.throws(()=>A.undoMark(history,run,route,trainer,input.at+1),/completion changed/);
 assert.throws(()=>A.undoMark(history,run,{...route,id:'kanto:other'},trainer,input.at),/completion changed/);
 assert.throws(()=>A.undoMark([...history,history[0]],run,route,trainer,input.at),/completion changed/);
 assert.throws(()=>A.undoMark([{...history[0],source:'reviewed-league-attempt'}],run,route,trainer,input.at),/completion changed/);
 assert.equal(A.checks(history,run)[trainer],true);
});
