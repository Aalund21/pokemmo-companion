const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-doubles-damage.js'),T=require('../v5-team-tools.js'),P=require('../v5-planner.js');
const r=value=>({value}),mon=(label,ability='none')=>({state:'active',label,conditions:{stages:Object.fromEntries(['attack','defense','spAttack','spDefense','speed','accuracy','evasion'].map(k=>[k,[0,0]])),status:r('clear'),item:r('none'),ability:r(ability),suppression:r('not suppressed')}});
const screen={reflect:r('inactive'),lightScreen:r('inactive')},move={id:1,name:'Test spread',type:'WATER',skill_damage_type:'Special'};
const action={recordingRef:'clip',gameVersion:'build',move:{id:1,name:'Test spread'},actorSlot:'player-left',targets:[{slot:'opponent-left',label:'Target',outcome:'hit',measurement:{lossPercent:{min:28,max:32},values:{beforeFull:true,afterFainted:false,maxHP:200}}},{slot:'opponent-right',label:'Other',outcome:'immune'}]};
const context={warnings:[],changes:[],actor:mon('Actor'),targets:[{slot:'opponent-left',individual:mon('Target'),sideEffects:screen},{slot:'opponent-right',individual:mon('Other'),sideEffects:screen}],otherSlots:[{slot:'player-right',individual:mon('Partner')}],field:{weather:r('none'),fieldEffects:{},sideEffects:{player:screen,opponent:screen}}};
const input={confirmed:true,note:'Independent stats and reviewed conditions',targetSlot:'opponent-left',attacker:{types:['WATER'],stats:[150,100,100,100,100,100],level:50,hp:150},target:{types:['FIRE'],stats:[200,100,100,100,100,100]},power:60,spreadFactor:.75,critical:false};
const run=(i=input,c=context,a=action)=>A.calculate(a,c,move,i,T,P);
test('explicit spread factor reduces each successful target estimate without deriving from successful hit count',()=>{
 const q=run(),full=run({...input,spreadFactor:1});assert.equal(q.comparable,true);assert.ok(q.predicted.max<full.predicted.max);assert.ok(q.factors.some(f=>f.name==='Explicit spread scenario'&&f.value===.75));assert.equal(q.overlap,true);assert.equal(full.overlap,false);
 assert.equal(run({...input,target:{...input.target,stats:[201,100,100,100,100,100]}}).comparable,false);
});
test('unknown stages, suppressed abilities, unsupported partner effects, ambiguous context and incorrect target selection block replay',()=>{
 assert.throws(()=>run({...input,confirmed:false}));assert.throws(()=>run({...input,targetSlot:'opponent-right'}));assert.throws(()=>run(input,context,{...action,targets:action.targets.slice(0,1)}));assert.throws(()=>run(input,{...context,warnings:['stale']}));
 assert.throws(()=>run(input,{...context,actor:{...context.actor,conditions:{...context.actor.conditions,suppression:r('suppressed')}}}));
 assert.throws(()=>run(input,{...context,actor:{...context.actor,conditions:{...context.actor.conditions,stages:{...context.actor.conditions.stages,spAttack:[-6,6]}}}}));
 assert.throws(()=>run(input,{...context,field:{...context.field,fieldEffects:{gravity:r('active')}}}));
 assert.throws(()=>run(input,{...context,actor:mon('Actor','unmodeled ability')}));
});
