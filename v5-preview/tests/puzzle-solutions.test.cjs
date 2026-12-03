const test=require('node:test'),assert=require('node:assert/strict'),P=require('../v5-puzzle-solutions.js');
const now=100000,profile={id:'char1',progressRevision:'p1',unlocked:[]};
const state=(id)=>({id,configuration:'config-'+id,description:'State '+id,reviewStatus:'accepted',evidenceId:'state-evidence-'+id});
const action=(id,from,to,requires=[],kind='deterministic')=>({id,from,to,requires,kind,instruction:'Review action '+id,reviewStatus:'accepted',evidenceId:'action-evidence-'+id});
const model={id:'synthetic-puzzle',title:'Synthetic switch exercise, not a game solution',areaId:'test-area',revision:'r1',rulesVersion:'v1',reviewStatus:'accepted',states:['a','b','c','goal','other'].map(state),goals:['goal'],actions:[action('shortcut','a',['goal'],['Surf']),action('switch1','a',['b']),action('switch2','b',['c']),action('switch3','c',['goal']),action('recover','other',['b'])]};
const obs=(id='a')=>({profileId:profile.id,progressRevision:profile.progressRevision,puzzleId:model.id,revision:model.revision,rulesVersion:model.rulesVersion,areaId:model.areaId,configuration:'config-'+id,reviewStatus:'accepted',evidenceId:'observation1',checkedAt:now});
test('shortest accessible solution uses actual reviewed state and skips locked shortcut',()=>{
 const r=P.solve(model,obs(),profile,now);
 assert.equal(r.status,'verified-solution');assert.equal(r.steps.map(x=>x.actionId).join(','),'switch1,switch2,switch3');
 assert.equal(P.solve(model,obs(),{...profile,unlocked:['Surf']},now).steps[0].actionId,'shortcut');
 assert.equal(P.solve(model,obs('goal'),profile,now).status,'solved');
});
test('unexpected actual configuration replans rather than advancing old instructions',()=>{
 const prev=P.solve(model,obs(),profile,now);
 const q=P.resume(model,prev,obs('other'),profile,now);
 assert.equal(q.replanned,true);assert.equal(q.steps[0].actionId,'recover');
 assert.equal(P.resume(model,prev,obs('b'),profile,now).replanned,false);
 assert.equal(P.resume(model,prev,obs('unknown'),profile,now).status,'observe-current-state');
});
test('random or changing puzzle results stop for actual observation and never promise a solution',()=>{
 const m={...model,actions:[action('approach','a',['b']),action('try-switch','b',['c','other'],[],'observe-outcome'),action('finish','c',['goal'])]};
 const q=P.solve(m,obs(),profile,now);
 assert.equal(q.status,'observe-outcome');assert.equal(q.steps.length,0);assert.equal(q.alternatives[0].steps[1].observeBeforeContinuing,true);assert.equal(q.alternatives[0].possibleStates.length,2);
 assert.equal(P.solve(m,obs('c'),profile,now).steps[0].actionId,'finish');
});
test('locked and incomplete puzzles show distinct statuses, not invented routes',()=>{
 const m={...model,actions:[model.actions[0]]};
 const q=P.solve(m,obs(),profile,now);
 assert.equal(q.status,'locked');assert.equal(q.lockedSteps[0].missing[0],'Surf');assert.equal(q.steps.length,0);
 assert.equal(P.solve({...m,actions:[]},obs(),profile,now).status,'solution-not-verified');
});
test('stale revision, mismatched character and invalid or ambiguous source graph fail closed',()=>{
 for(const patch of [{profileId:'other'},{revision:'r0'},{rulesVersion:'old'},{progressRevision:'old'},{areaId:'other'},{reviewStatus:'pending'},{checkedAt:now+1},{configuration:'unknown'}])assert.equal(P.solve(model,{...obs(),...patch},profile,now).status,'observe-current-state');
 for(const m of [{...model,states:[...model.states,{...state('x'),configuration:'config-a'}]},{...model,actions:[...model.actions,{...action('bad','a',['unknown'])}]},{...model,actions:[...model.actions,{...action('bad','a',['b','c'])}]},{...model,actions:[...model.actions,{...action('bad','a',['b']),reviewStatus:'pending'}]}])assert.throws(()=>P.validate(m));
});

test('separate puzzle goals can guide a player to the leader, an item or an exit without stopping at a different goal',()=>{
 const m={...model,goals:['b','goal'],actions:[...model.actions]};
 assert.equal(P.solve(m,obs(),profile,now).steps.length,1);
 assert.equal(P.solve(m,obs(),profile,now,'goal').steps.length,3);
 assert.equal(P.solve(m,obs('b'),profile,now,'goal').steps.length,2);
 assert.equal(P.solve(m,obs('b'),profile,now,'b').status,'solved');
 assert.equal(P.solve(m,obs(),profile,now,'other').status,'choose-reviewed-goal');
 assert.equal(P.resume(m,P.solve(m,obs(),profile,now,'goal'),obs('b'),profile,now,'goal').steps.length,2);
});

test('reviewed walking steps use four cardinal inputs and compress consecutive steps',()=>{
 const points=[{col:0,row:0},{col:1,row:0},{col:2,row:0},{col:2,row:1},{col:1,row:1},{col:1,row:0}];
 assert.equal(JSON.stringify(P.cardinalMoves(points)),JSON.stringify([{direction:'right',count:2},{direction:'down',count:1},{direction:'left',count:1},{direction:'up',count:1}]));
 for(const bad of [[{col:0,row:0},{col:1,row:1}],[{col:0,row:0},{col:2,row:0}],[{col:0,row:0},{col:0,row:0}],[{col:0,row:0},{col:-1,row:0}],[{col:0,row:0},{col:0,row:0.5}]])assert.throws(()=>P.cardinalMoves(bad));
});
test('structured puzzle walking must match reviewed states and one map revision; no invented diagonal detour',()=>{
 const position=(col,row)=>({mapId:'gym-map',mapRevision:'map1',col,row});
 const m={...model,states:model.states.map(s=>s.id==='a'?{...s,position:position(0,0)}:s.id==='goal'?{...s,position:position(1,1)}:s),actions:[{...action('walk','a',['goal']),movement:{kind:'walk',mapId:'gym-map',mapRevision:'map1',tiles:[{col:0,row:0},{col:1,row:0},{col:1,row:1}]}}]};
 const q=P.solve(m,obs(),profile,now);
 assert.equal(q.steps[0].movementVerified,true);
 assert.equal(JSON.stringify(q.steps[0].movement),JSON.stringify([{direction:'right',count:1},{direction:'down',count:1}]));
 for(const patch of [{tiles:[{col:0,row:0},{col:1,row:1}]},{mapRevision:'wrong'},{mapId:'other'},{tiles:[{col:1,row:0},{col:1,row:1}]},{kind:'warp'}]){
  assert.throws(()=>P.validate({...m,actions:[{...m.actions[0],movement:{...m.actions[0].movement,...patch}}]}));
 }
 assert.equal(P.solve(model,obs(),profile,now).steps[0].movementVerified,false);
 assert.equal(P.solve(model,obs(),profile,now).steps[0].movement,null);
});
