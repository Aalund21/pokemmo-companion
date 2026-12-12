const test=require('node:test'),assert=require('node:assert/strict'),D=require('../v5-story-dialogue.js'),S=require('../v5-story-sequences.js');
const now=100000,run={id:'run-1',startedAt:1000};
const rule={id:'synthetic-complete',areaId:'test:area',speakerId:'test-npc',locale:'en',stringId:'s-1',objective:'objective-1',sourceRef:'synthetic-fixture',sourceKind:'reviewed-observation',kind:'story-action',phase:'action-complete',text:'Synthetic action complete.',reviewed:true};
const obs={areaId:rule.areaId,speakerId:rule.speakerId,locale:rule.locale,stringId:rule.stringId,text:rule.text,at:5000};
test('exact NPC, area, locale, string and text identify a reviewed completion candidate',()=>{
 assert.equal(D.match([rule],obs).status,'completion-candidate');
 for(const patch of [{areaId:'other'},{speakerId:'other'},{locale:'fr'},{stringId:'s-2'},{text:'Synthetic action complete?'}])assert.equal(D.match([rule],{...obs,...patch}).status,'unresolved');
 assert.equal(D.match([rule,{...rule,id:'second'}],obs).status,'ambiguous');
 assert.equal(D.match([rule],{...obs,text:' Synthetic  action complete. '}).status,'completion-candidate');
 const c=D.candidate([rule],obs,{confirmed:true,actionCompleted:true},run,now);
 assert.equal(c.objective,rule.objective);assert.equal(c.at,5000);assert.ok(!JSON.stringify(c).includes(rule.text));
});
test('instructions, repeat dialogue and battle-start observations do not complete an action',()=>{
 for(const phase of ['instruction','repeat','battle-start','unknown']){
  assert.equal(D.match([{...rule,phase}],obs).status,'context-only');
  assert.throws(()=>D.candidate([{...rule,phase}],obs,{confirmed:true,actionCompleted:true},run,now));
 }
 for(const patch of [{confirmed:false},{actionCompleted:false}])assert.throws(()=>D.candidate([rule],obs,{confirmed:true,actionCompleted:true,...patch},run,now));
 assert.throws(()=>D.rule({...rule,reviewed:false}));
 assert.throws(()=>D.candidate([rule],{...obs,at:999},{confirmed:true,actionCompleted:true},run,now));
});
test('ordered story chains require all stages in order; late review uses observation time',()=>{
 for(const chain of S.chains.filter(c=>c.ordered)){
  const row=(objective,at)=>({runId:run.id,areaId:chain.areaId,objective,at});
  const a=row(chain.stages[0][0],2000),b=row(chain.stages[1][0],3000);
  assert.equal(S.evaluate(chain,[b],run).ready,false);
  assert.equal(S.evaluate(chain,[b,a],run).ready,true);
  assert.equal(S.evaluate(chain,[{...a,at:4000},b],run).ready,false);
  assert.equal(S.evaluate(chain,[a,{...b,runId:'other'}],run).ready,false);
 }
});
test('Dreamyard requires both separately identified grunts without inventing their order',()=>{
 const chain=S.chains.find(c=>c.id==='dreamyard-grunts'),rows=chain.stages[0].map((objective,i)=>({runId:run.id,areaId:chain.areaId,objective,at:4000-i*1000}));
 assert.equal(S.evaluate(chain,[rows[0]],run).ready,false);
 assert.equal(S.evaluate(chain,rows,run).ready,true);
});

test('ordered story prerequisites block future targets only until earlier run evidence exists',()=>{
 for(const chain of S.chains.filter(c=>c.ordered)){
  const route={id:chain.areaId},a=chain.stages[0][0],b=chain.stages[1][0],win={runId:run.id,areaId:route.id,objective:a,at:2000};
  assert.deepEqual(S.blockedObjectives([],run,route).map(x=>[x.key,x.requires]),[[b,[a]]]);
  assert.deepEqual(S.blockedObjectives([win],run,route),[]);
  assert.equal(S.blockedObjectives([win],{...run,id:'new'},route).length,1);
  assert.equal(S.blockedObjectives([{...win,at:999}],run,route).length,1);
 }
 const unordered=S.chains.find(c=>!c.ordered);
 assert.deepEqual(S.blockedObjectives([],run,{id:unordered.areaId}),[]);
});
