/* Shared doubles field history, isolated from singles records. */
const V5DoublesField=(function(){
'use strict';
const same=(a,b)=>a?.recordingRef===b.recordingRef&&a?.gameVersion===b.gameVersion;
function event(input,E){
 if(!['weather','effect','turn','gap'].includes(input?.kind)||input.confirmed!==true||typeof input.note!=='string'||!input.note.trim())throw Error('Confirm a shared field observation and evidence note');
 const r=E.event(input);return {...r,method:'Manually reviewed doubles field'};
}
function reconstruct(input,events,E){
 const w=E.scope(input);if(!Array.isArray(events)||events.length>500)throw Error('Invalid doubles field history');
 const rows=events.filter(x=>same(x,w)).map(x=>event({...x,confirmed:x.method==='Manually reviewed doubles field'},E));
 const q=E.reconstruct(rows,input);
 return {scope:w,until:q.until,weather:q.state.weather,sideEffects:q.state.sideEffects,fieldEffects:q.state.fieldEffects,lastTurn:q.lastTurn,timing:q.timing,issues:q.issues,notice:'Independent shared doubles field observations; switches do not clear side or field effects. Expected expiry is conditional, not observed inactivity.'};
}
function actionContext(action,slotEvents,conditions,fields,messages,D,C,S,E){
 if(!action||action.method!=='Manually reviewed doubles action'||!Number.isFinite(action.before)||!Number.isFinite(action.after)||action.after<=action.before)throw Error('Select retained reviewed doubles action');
 const w=D.scope(action),scope={...w,until:action.before},individual=C.reconstruct(scope,slotEvents,conditions,messages,D,S,E),field=reconstruct(scope,fields,E);
 const involved=[action.actorSlot,...action.targets.map(t=>t.slot)],warnings=[];
 const identities=[{slot:action.actorSlot,...action.actor},...action.targets];
 for(const i of identities){const actual=individual.slots[i.slot];if(!actual||actual.state!=='active'||actual.individual!==i.individual||actual.label!==i.label)warnings.push(i.slot+': retained action identity conflicts with current slot history')}
 if(individual.issues.length||field.issues.length)warnings.push('Resolve source reconstruction issues');
 const changes=[...slotEvents.map(x=>({...x,source:'slot'})),...conditions.map(x=>({...x,source:'condition'})),...fields.map(x=>({...x,source:'field'}))].filter(x=>same(x,w)&&x.seconds>=action.before&&x.seconds<=action.after).sort((a,b)=>a.seconds-b.seconds);
 if(changes.length)warnings.push('State evidence at or within action interval: pre-action context may differ during hit');
 if(field.timing.some(x=>x.overdue))warnings.push('Expected field expiry reached; verify actual state');
 const targetContexts=action.targets.map(t=>{const side=t.slot.startsWith('player-')?'player':'opponent';return {slot:t.slot,individual:individual.slots[t.slot],sideEffects:field.sideEffects[side],outcome:t.outcome}});
 const partners=D.slots.filter(k=>!involved.includes(k)).map(k=>({slot:k,individual:individual.slots[k]}));
 return {scope:w,move:action.move,before:action.before,after:action.after,actor:individual.slots[action.actorSlot],actorSideEffects:field.sideEffects[action.actorSlot.startsWith('player-')?'player':'opponent'],targets:targetContexts,otherSlots:partners,field,changes,warnings,notice:'Last-reviewed conditions at the before endpoint only. Other active slots may affect the move; no partner-ability, spread-damage, redirection or target legality inference.'};
}
return {event,reconstruct,actionContext};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5DoublesField;
