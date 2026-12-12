/* Private manual puzzle-guide session. No game inputs, automatic position
 * detection, trusted competitive receipt, or story completion writes. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-puzzle-solutions.js'):root.V5PuzzleSolutions);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5PuzzleSession=a})(globalThis,function(P){
'use strict';
const token=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,120}$/.test(v);
const stamp=(t,now)=>Number.isSafeInteger(t)&&t>0&&t<=now;
const phases=['first-visit','revisit'];
const maxHistory=500;
// Product safeguard, not an in-game reset timer.
const maxObservationAge=5*60*1000;
function context(model,profile,visit){
 P.validate(model);
 if(!token(profile?.id)||!token(profile.progressRevision)||!token(visit?.id)||visit.profileId!==profile.id||visit.areaId!==model.areaId||!phases.includes(visit.phase)||model.phase!==visit.phase||!token(visit.mapRevision)||model.mapRevision!==visit.mapRevision)throw Error('Exact character, puzzle phase, visit and map revision required');
 return {profileId:profile.id,progressRevision:profile.progressRevision,visitId:visit.id,phase:visit.phase,areaId:model.areaId,puzzleId:model.id,revision:model.revision,rulesVersion:model.rulesVersion,mapRevision:visit.mapRevision};
}
function start(model,profile,visit,goalId,now=Date.now()){
 const keys=context(model,profile,visit);
 if(!model.goals.includes(goalId)||!stamp(now,now))throw Error('Choose an exact reviewed goal');
 return {...keys,goalId,startedAt:now,lastAt:now,history:[],current:null,guide:null,complete:false,status:'observe-current-state',competitive:false,automatic:false};
}
function check(session,model,profile,visit){
 const keys=context(model,profile,visit);
 if(!session||Object.keys(keys).some(k=>session[k]!==keys[k])||!model.goals.includes(session.goalId)||!Array.isArray(session.history)||session.history.length>maxHistory)throw Error('Puzzle session context changed; start a fresh reviewed visit');
}
function observe(session,model,profile,visit,input,now=Date.now()){
 check(session,model,profile,visit);
 if(input?.confirmed!==true||!token(input.id)||!stamp(input.at,now)||input.at<session.startedAt||input.at<session.lastAt||!(input.configuration===null||token(input.configuration)))throw Error('Confirm an actual current configuration and observation time');
 const prior=session.history.find(x=>x.id===input.id);
 if(prior){if(prior.at===input.at&&prior.configuration===input.configuration)return session;throw Error('Conflicting observation replay')}
 if(session.history.length&&input.at===session.lastAt)throw Error('Conflicting simultaneous observation');
 if(session.history.length>=maxHistory)throw Error('Observation limit; start a fresh session');
 const previous=session.guide?.steps?.[0]||session.guide?.alternatives?.[0]?.steps?.[0]||null;
 const q=P.solve(model,{profileId:profile.id,progressRevision:profile.progressRevision,puzzleId:model.id,revision:model.revision,rulesVersion:model.rulesVersion,areaId:model.areaId,configuration:input.configuration,reviewStatus:'accepted',evidenceId:input.id,checkedAt:input.at},profile,now,session.goalId);
 // "accepted" here is a personal manual observation against the reviewed
 // model, not independent approval or proof of game activity.
 const state=q.stateId??null,expected=previous?.expectedState??null;
 const history=[...session.history,{id:input.id,at:input.at,configuration:input.configuration,stateId:state,expectedState:expected,matchedExpected:expected===null?null:state===expected}];
 return {...session,lastAt:input.at,history,current:state,guide:q,complete:q.status==='solved',status:q.status,replanned:expected!==null&&state!==expected,competitive:false,automatic:false};
}
function changeGoal(session,model,profile,visit,goalId,now=Date.now()){
 check(session,model,profile,visit);
 if(!model.goals.includes(goalId)||!stamp(now,now)||now<session.lastAt)throw Error('Choose a reviewed goal and reconfirm your location');
 return {...session,goalId,lastAt:now,current:null,guide:null,complete:false,status:'observe-current-state',replanned:false};
}
function next(session,model,profile,visit,now=Date.now()){
 check(session,model,profile,visit);
 const last=session.history.at(-1);
 if(!session.guide||session.complete||!last||last.at!==session.lastAt||!stamp(last.at,now)||now-last.at>maxObservationAge)return null;
 // Only one action is displayed as ready. Every action requires a fresh
 // manual observation; clicking "done" never advances configuration.
 const verified=P.solve(model,{profileId:profile.id,progressRevision:profile.progressRevision,puzzleId:model.id,revision:model.revision,rulesVersion:model.rulesVersion,areaId:model.areaId,configuration:last.configuration,reviewStatus:'accepted',evidenceId:last.id,checkedAt:last.at},profile,now,session.goalId);
 const step=verified.steps?.[0]||verified.alternatives?.[0]?.steps?.[0]||null;
 return step?{...step,requiresObservation:true,automatic:false}:null;
}
// Default guide view: a conditional reference sequence, not live position.
// It stays readable after the last observation ages; only the claim that
// the first action matches the player's CURRENT state becomes stale.
function walkthrough(session,model,profile,visit,now=Date.now()){
 check(session,model,profile,visit);
 const last=session.history.at(-1),base={tracking:'manual-only',positionKnown:false,observedCompletion:false,steps:[],alternatives:[],lockedSteps:[],automatic:false};
 if(!session.guide||!last||last.at!==session.lastAt||!stamp(last.at,now))return {...base,status:'choose-current-configuration',requiresObservation:true};
 const q=P.solve(model,{profileId:profile.id,progressRevision:profile.progressRevision,puzzleId:model.id,revision:model.revision,rulesVersion:model.rulesVersion,areaId:model.areaId,configuration:last.configuration,reviewStatus:'accepted',evidenceId:last.id,checkedAt:last.at},profile,now,session.goalId);
 const stale=now-last.at>maxObservationAge;
 const annotate=steps=>steps.map((s,i)=>({...s,number:i+1,execution:'not-observed',requiresObservationAfter:s.observeBeforeContinuing===true}));
 return {...base,status:q.status,lastObservedState:q.stateId??null,lastObservedAt:last.at,staleObservation:stale,observedCompletion:q.status==='solved',steps:annotate(q.steps||[]),alternatives:(q.alternatives||[]).map(a=>({steps:annotate(a.steps),possibleStates:a.possibleStates})),lockedSteps:annotate(q.lockedSteps||[]),requiresObservation:q.status==='observe-current-state'||stale,notice:'Reference from last manually confirmed configuration. Follow in game; confirm actual state if you deviate, reach a variable outcome, or want to record completion. No live movement is detected.'};
}
return {start,observe,changeGoal,next,walkthrough};
});
