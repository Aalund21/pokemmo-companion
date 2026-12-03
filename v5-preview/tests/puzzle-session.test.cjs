const test=require('node:test'),assert=require('node:assert/strict'),S=require('../v5-puzzle-session.js');
const now=100000,profile={id:'char',progressRevision:'p1',unlocked:[]},visit={id:'visit1',profileId:'char',areaId:'gym',phase:'first-visit',mapRevision:'map1'};
const state=id=>({id,configuration:'cfg-'+id,description:id,reviewStatus:'accepted',evidenceId:'ev-'+id});
const action=(id,from,to,kind='deterministic')=>({id,from,to,kind,requires:[],instruction:id,reviewStatus:'accepted',evidenceId:'ev-'+id});
const model={id:'puzzle',areaId:'gym',title:'Synthetic exercise',revision:'r1',rulesVersion:'v1',phase:'first-visit',mapRevision:'map1',reviewStatus:'accepted',states:['a','b','c','other'].map(state),goals:['b','c'],actions:[action('one','a',['b']),action('two','b',['c']),action('recover','other',['b'])]};
const start=()=>S.start(model,profile,visit,'c',now-100);
const input=(id,configuration,at)=>({id,configuration,at,confirmed:true});
const observe=(s,i)=>S.observe(s,model,profile,visit,i,now);
test('one action at a time advances only from actual observed state toward selected goal',()=>{
 let s=start();assert.equal(S.next(s,model,profile,visit,now),null);
 s=observe(s,input('one','cfg-a',now-90));assert.equal(S.next(s,model,profile,visit,now).actionId,'one');
 s=observe(s,input('two','cfg-b',now-80));assert.equal(s.complete,false);assert.equal(S.next(s,model,profile,visit,now).actionId,'two');assert.equal(s.history[1].matchedExpected,true);
 s=observe(s,input('three','cfg-c',now-70));assert.equal(s.complete,true);assert.equal(s.competitive,false);assert.equal(S.next(s,model,profile,visit,now),null);
});
test('wrong configuration recovers; unknown configuration halts old instructions',()=>{
 let s=observe(start(),input('one','cfg-a',now-90));
 s=observe(s,input('two','cfg-other',now-80));assert.equal(s.replanned,true);assert.equal(S.next(s,model,profile,visit,now).actionId,'recover');
 s=observe(s,input('three',null,now-70));assert.equal(s.status,'observe-current-state');assert.equal(S.next(s,model,profile,visit,now),null);
});
test('changing target requires a fresh observation and prevents incorrect completion',()=>{
 let s=observe(start(),input('one','cfg-b',now-90));
 s=S.changeGoal(s,model,profile,visit,'b',now-80);
 assert.equal(s.complete,false);assert.equal(S.next(s,model,profile,visit,now),null);
 s=observe(s,input('two','cfg-b',now-70));assert.equal(s.complete,true);
});
test('character, visit, phase, map or progress revision changes invalidate cached instructions',()=>{
 const s=observe(start(),input('one','cfg-a',now-90));
 for(const v of [{...visit,id:'new'},{...visit,phase:'revisit'},{...visit,mapRevision:'map2'}])assert.throws(()=>S.next(s,model,profile,v));
 assert.throws(()=>S.next(s,model,{...profile,id:'other'},visit));
 assert.throws(()=>S.next(s,model,{...profile,progressRevision:'p2'},visit));
 assert.throws(()=>S.next(s,{...model,revision:'r2'},profile,visit));
});
test('unconfirmed, future, duplicate-conflicting and out-of-order observations rejected',()=>{
 const i=input('one','cfg-a',now-90),s=observe(start(),i);
 assert.equal(observe(s,i),s);
 for(const bad of [{...i,configuration:'cfg-b'},input('two','cfg-b',now-91),input('two','cfg-b',now-90),input('two','cfg-b',now+1),{...input('two','cfg-b',now-80),confirmed:false}])assert.throws(()=>observe(s,bad));
});
test('variable outcome never auto-selects configuration',()=>{
 const m={...model,actions:[action('switch','a',['b','other'],'observe-outcome'),action('two','b',['c']),action('recover','other',['b'])]};
 let s=S.start(m,profile,visit,'c',now-100);
 s=S.observe(s,m,profile,visit,input('one','cfg-a',now-90),now);
 assert.equal(s.status,'observe-outcome');assert.equal(S.next(s,m,profile,visit,now).observeBeforeContinuing,true);
 s=S.observe(s,m,profile,visit,input('two','cfg-other',now-80),now);
 assert.equal(S.next(s,m,profile,visit,now).actionId,'recover');
});

test('saved instructions expire and are recomputed instead of trusting stored guide text',()=>{
 const s=observe(start(),input('one','cfg-a',now-90));
 assert.equal(S.next(s,model,profile,visit,now).actionId,'one');
 assert.equal(S.next(s,model,profile,visit,now-91),null);
 assert.equal(S.next(s,model,profile,visit,now-90+300001),null);
 const tampered={...s,guide:{steps:[{actionId:'wrong',instruction:'Unreviewed action'}]}};
 assert.equal(S.next(tampered,model,profile,visit,now).actionId,'one');
 assert.equal(S.next({...s,lastAt:now},model,profile,visit,now),null);
 const fresh=S.observe(s,model,profile,visit,input('fresh','cfg-b',now+300001),now+300001);
 assert.equal(S.next(fresh,model,profile,visit,now+300001).actionId,'two');
});

test('default full walkthrough requires no per-step confirmation and never infers completion or current position',()=>{
 const s=observe(start(),input('one','cfg-a',now-90));
 const q=S.walkthrough(s,model,profile,visit,now);
 assert.equal(q.steps.length,2);
 assert.equal(q.steps[0].actionId,'one');assert.equal(q.steps[1].actionId,'two');
 assert.equal(q.steps.every(x=>x.execution==='not-observed'&&!x.requiresObservationAfter),true);
 assert.equal(q.positionKnown,false);assert.equal(q.observedCompletion,false);assert.equal(q.tracking,'manual-only');
 const stale=S.walkthrough(s,model,profile,visit,now+300001);
 assert.equal(stale.steps.length,2);assert.equal(stale.staleObservation,true);assert.equal(stale.requiresObservation,true);
 const finish=observe(s,input('done','cfg-c',now-10));
 assert.equal(S.walkthrough(finish,model,profile,visit,now).observedCompletion,true);
 assert.equal(S.walkthrough(finish,model,profile,visit,now).positionKnown,false);
});
test('walkthrough stops variable branches at actual observation and never presents cached instructions as observed',()=>{
 const m={...model,actions:[action('approach','a',['b']),action('switch','b',['other','c'],'observe-outcome'),action('recover','other',['c'])]};
 let s=S.start(m,profile,visit,'c',now-100);
 s=S.observe(s,m,profile,visit,input('one','cfg-a',now-90),now);
 const q=S.walkthrough(s,m,profile,visit,now);
 assert.equal(q.steps.length,0);assert.equal(q.alternatives[0].steps.length,2);
 assert.equal(q.alternatives[0].steps[0].requiresObservationAfter,false);
 assert.equal(q.alternatives[0].steps[1].requiresObservationAfter,true);
 assert.equal(q.alternatives[0].possibleStates.length,2);
 const changed=S.changeGoal(s,m,profile,visit,'b',now-80);
 assert.equal(S.walkthrough(changed,m,profile,visit,now).requiresObservation,true);
});
