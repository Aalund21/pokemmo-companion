/* Conditional doubles damage comparison; never modifies retained evidence. */
const V5DoublesDamage=(function(){
'use strict';
function calculate(action,context,move,input,T,P,interactionEvidence=null){
 const scope=T.storyBattleScope(action?.battleActivity);if(!scope.eligible)throw Error(scope.reason);
 if(input?.confirmed!==true||typeof input.note!=='string'||!input.note.trim()||input.note.length>500)throw Error('Confirm numerical stats, fixed single hit, spread scenario, all partner effects and evidence note');
 if(!action||!context||context.warnings.length||context.changes.length)throw Error('Resolve pre-action context warnings and interval changes first');
 if(!move||move.id!==action.move.id||move.name!==action.move.name)throw Error('Imported move reference changed');
 if(action.targets.some(t=>t.slot===action.actorSlot||['healed','support','failed'].includes(t.outcome)))throw Error('Mixed or self-targeted action requires separate damage sequence modeling');
 const target=action.targets.find(t=>t.slot===input.targetSlot),tc=context.targets.find(t=>t.slot===input.targetSlot);
 if(!target||target.outcome!=='hit'||!tc)throw Error('Select reviewed successful target');
 if(input.spreadFactor===.75&&action.targets.length<2)throw Error('Reduced spread scenario requires at least two reviewed targets; do not infer from hit count');
 const a=context.actor.conditions,d=tc.individual.conditions,physical=move.skill_damage_type==='Physical',value=r=>r?.value??null;
 if([a,d].some(c=>value(c.suppression)==='suppressed'))throw Error('Suppressed ability outside supported model');
 const stage=(c,k)=>{const x=c.stages[k];if(!x||x[0]!==x[1])throw Error('Exact reviewed '+k+' stage required');return x[0]};
 const field=context.field;
 if([...Object.values(field.fieldEffects),...Object.values(field.sideEffects.player),...Object.values(field.sideEffects.opponent)].some(r=>r.value==='active'&&!['reflect','lightScreen'].some(k=>r===field.sideEffects.player[k]||r===field.sideEffects.opponent[k])))throw Error('Additional active effects outside conditional model');
 const screenState=k=>tc.sideEffects[k]?.value;
 if(!['active','inactive'].includes(screenState('reflect'))||!['active','inactive'].includes(screenState('lightScreen')))throw Error('Review both target-side screens');
 const screen=screenState('reflect')==='active'?(screenState('lightScreen')==='active'?'both':'reflect'):screenState('lightScreen')==='active'?'light screen':'none';
 const others=[{slot:action.actorSlot,individual:context.actor},...context.targets,...context.otherSlots],side=input.targetSlot.split('-')[0];
 if(screen!=='none'&&others.filter(x=>x.slot.startsWith(side+'-')&&x.individual.state==='active').length!==2)throw Error('Screen reduction with only one confirmed active Pokémon is outside this reference model');
 const gate=interactionEvidence?interactionEvidence.I.damageGate(action,interactionEvidence.records,interactionEvidence.slotEvents,interactionEvidence.D,context,input.targetSlot):{blocking:[],modifiers:[]};
 if(gate.blocking.length)throw Error(gate.blocking.map(x=>x.reason).join('; '));
 const q=T.doublesDamageReference({revision:T.battleRulesRevision,attacker:input.attacker,target:input.target,move,power:input.power,weather:value(field.weather),status:value(a.status),ability:value(a.ability),item:value(a.item),defAbility:value(d.ability),defItem:value(d.item),attackStage:stage(a,physical?'attack':'spAttack'),defenseStage:stage(d,physical?'defense':'spDefense'),accuracyStage:stage(a,'accuracy'),evasionStage:stage(d,'evasion'),critical:input.critical,screen,spreadFactor:input.spreadFactor,partnerModifiers:gate.modifiers.map(x=>x.name),confirmed:true},P);
 const observed=target.measurement?.lossPercent??null,v=target.measurement?.values,comparable=!!(observed&&v?.beforeFull===true&&v.afterFainted!==true&&v.maxHP===input.target.stats[0]),predicted={min:q.estimate.minPercent,max:q.estimate.maxPercent},overlap=comparable?predicted.min<=observed.max&&observed.min<=predicted.max:null;
 return {schema:1,recordingRef:action.recordingRef,gameVersion:action.gameVersion,move:action.move,targetSlot:target.slot,target:target.label,predicted,observed,comparable,overlap,factors:q.factors,partnerEvidence:gate.modifiers,warnings:q.warnings,assumptions:{...input,note:input.note.trim(),screen,weather:value(field.weather)},notice:'Conditional reference only. Spread factor explicitly selected, not inferred from targets hit. Helping Hand and Friend Guard use provisional numerical reference factors only when linked to current reviewed interaction evidence. Other partner and unknown effects must be reviewed manually. No comparison for partial starting HP, fainted targets or unverified maximum HP. Original evidence unchanged.'};
}
return {calculate};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5DoublesDamage;
