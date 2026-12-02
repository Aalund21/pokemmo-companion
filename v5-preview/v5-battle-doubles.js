/* Reviewed four-slot doubles evidence. Slot identity is not species identity. */
const V5BattleDoubles=(function(){
'use strict';
const slots=['player-left','player-right','opponent-left','opponent-right'];
const norm=x=>typeof x==='string'?x.normalize('NFKC').replace(/[’‘]/g,"'").trim().replace(/\s+/g,' '):'';
function scope(x){const recordingRef=norm(x?.recordingRef),gameVersion=norm(x?.gameVersion);if(!recordingRef||recordingRef.length>100||!gameVersion||gameVersion.length>160)throw Error('Enter exact recording reference and game version');return {recordingRef,gameVersion}}
const same=(a,b)=>a?.recordingRef===b.recordingRef&&a?.gameVersion===b.gameVersion;
const messageKey=m=>JSON.stringify([m.recordingRef,m.gameVersion,m.seconds,m.text,m.event]);
function event(x){
 const w=scope(x),{seconds,slot,kind}=x,label=norm(x.label),individual=norm(x.individual),note=norm(x.note);
 if(x.confirmed!==true||!Number.isFinite(seconds)||seconds<0||!slots.includes(slot)||!['enter','leave','faint','gap'].includes(kind)||!note||note.length>500||label.length>100||individual.length>100)throw Error('Confirm slot, timestamp and evidence note');
 if(kind!=='gap'&&(!label||!individual))throw Error('Provide exact visible label and unique reviewed individual identifier');
 return {...w,seconds,slot,kind,label:label||null,individual:individual||null,note,method:'Manually reviewed doubles slot event'};
}
function history(input,events){
 const w=scope(input);if(!Array.isArray(events)||events.length>500)throw Error('Invalid slot history');
 const rows=events.filter(e=>same(e,w)).sort((a,b)=>a.seconds-b.seconds),state=Object.fromEntries(slots.map(k=>[k,{state:'unknown',label:null,individual:null,since:null}])),snapshots=[],issues=[];
 for(let i=0;i<rows.length;){let j=i+1;while(j<rows.length&&rows[j].seconds===rows[i].seconds)j++;const batch=rows.slice(i,j),time=rows[i].seconds;
  const next=JSON.parse(JSON.stringify(state)),bad=new Map();
  for(const raw of batch)try{
   const e=event({...raw,confirmed:raw.method==='Manually reviewed doubles slot event'}),old=state[e.slot];
   if(batch.filter(b=>b.slot===e.slot).length!==1)throw Error('Ambiguous simultaneous events for same slot');
   if(e.kind==='enter')next[e.slot]={state:'active',label:e.label,individual:e.individual,since:time};
   else if(e.kind==='gap')next[e.slot]={state:'unknown',label:null,individual:null,since:time};
   else{if(old.state!=='active'||old.individual!==e.individual||old.label!==e.label)throw Error('Leaving or fainting individual conflicts with active identity');next[e.slot]={state:e.kind==='faint'?'fainted':'empty',label:e.label,individual:e.individual,since:time}}
  }catch(err){bad.set(raw.slot,err.message)}
  for(const slot of slots){const q=next[slot];if(q.state==='active'&&slots.some(k=>k!==slot&&next[k].state==='active'&&next[k].individual===q.individual))bad.set(slot,'One individual cannot occupy two active slots')}
  for(const [slot,reason] of bad){if(slots.includes(slot))next[slot]={state:'unknown',label:null,individual:null,since:time};issues.push({seconds:time,slot,reason})}
  Object.assign(state,next);snapshots.push({seconds:time,state:JSON.parse(JSON.stringify(state))});i=j;
 }
 return {scope:w,state,snapshots,issues};
}
function at(h,seconds){return h.snapshots.filter(s=>s.seconds<=seconds).at(-1)?.state??Object.fromEntries(slots.map(k=>[k,{state:'unknown',label:null,individual:null,since:null}]))}
function review(input,events,messages,moves,T){
 const w=scope(input),{before,after,actorSlot}=input,note=norm(input.note);
 if(input.confirmed!==true||!slots.includes(actorSlot)||!Number.isFinite(before)||before<0||!Number.isFinite(after)||after<=before||after-before>120||!note||note.length>500||!Array.isArray(input.targets)||input.targets.length<1||input.targets.length>4)throw Error('Confirm move interval, actor slot, targets and evidence note');
 if(!Array.isArray(messages)||messages.length>300||!Array.isArray(moves)||moves.length>20000)throw Error('Invalid reviewed reference collection');
 const h=history(w,events),start=at(h,before),actor=start[actorSlot];
 if(actor.state!=='active'||h.issues.some(x=>x.seconds<=after))throw Error('Resolve slot history and establish actor identity first');
 const m=messages.find(m=>messageKey(m)===input.messageKey);
 if(!m||!same(m,w)||m.method!=='Manually confirmed visible battle message'||m.seconds<before||m.seconds>after||m.event?.kind!=='move'||m.event.actor!==actor.label||!Number.isInteger(m.event.move?.id)||!moves.some(x=>x.id===m.event.move.id&&x.name===m.event.move.name))throw Error('Select matching reviewed move message and imported move reference');
 if(messages.some(x=>x!==m&&same(x,w)&&x.seconds>=before&&x.seconds<=after&&x.event?.kind==='move'))throw Error('Multiple move messages in interval; isolate reviewed action');
 const targetSlots=input.targets.map(t=>t.slot);
 if(new Set(targetSlots).size!==targetSlots.length||targetSlots.some(s=>!slots.includes(s)))throw Error('Choose distinct target slots');
 const moveRef=moves.find(x=>x.id===m.event.move.id&&x.name===m.event.move.name);
 if(input.targets.some(t=>t.slot===actorSlot&&t.outcome==='hit'))throw Error('Self damage requires separate reviewed HP sequence, not direct attack damage');
 if(moveRef.skill_damage_type==='Status'&&input.targets.some(t=>t.outcome==='hit'))throw Error('Use support or healing outcomes for non-damaging moves');
 const involved=new Set([actorSlot,...targetSlots]);
 if(events.some(e=>same(e,w)&&involved.has(e.slot)&&e.seconds>=before&&e.seconds<=after))throw Error('Slot transition at or within attack interval; review separate endpoints');
 const targets=input.targets.map(t=>{
  const mon=start[t.slot];if(mon.state!=='active')throw Error('Target slot identity not established');
  if(!['hit','miss','immune','protected','unknown','support','healed','failed'].includes(t.outcome))throw Error('Choose reviewed outcome per target');
  let measurement=null;
  if(t.outcome==='hit'&&t.measurement){const q=T.battleHPObservation(t.measurement);if(t.measurement.isolated!==true||!q.damagePercent||q.netLossPercent.max<=0)throw Error('Require isolated positive loss measurement for each measured hit');measurement={values:{...t.measurement},lossPercent:q.damagePercent,approxHP:q.damageHP,faintCensored:t.measurement.afterFainted===true}}
  else if(t.outcome==='healed'&&t.measurement){
   const v=t.measurement,q=T.battleHPObservation(v);
   if(v.isolated!==true||v.afterFainted===true||v.beforeFull===true||v.after<=v.before||q.netLossPercent.min>=0)throw Error('Require isolated observed HP gain, no initial full HP or final faint');
   const gain={min:Math.max(0,-q.netLossPercent.max),max:Math.max(0,-q.netLossPercent.min)};
   measurement={values:{...v},gainPercent:gain,approxHP:v.maxHP==null?null:{min:Math.floor(gain.min*v.maxHP/100+1e-9),max:Math.min(v.maxHP,Math.ceil(gain.max*v.maxHP/100-1e-9))},unresolved:gain.min===0};
  }else if(t.measurement)throw Error('Only reviewed successful hits or healing may carry isolated HP measurements');
  return {slot:t.slot,individual:mon.individual,label:mon.label,outcome:t.outcome,measurement};
 });
 if(input.battleActivity!==undefined&&!['story','wild','pvp','repeat','unknown'].includes(input.battleActivity))throw Error('Invalid battle activity');
 return {schema:1,...w,...(input.battleActivity===undefined?{}:{battleActivity:input.battleActivity}),before,after,actorSlot,actor:{label:actor.label,individual:actor.individual},move:{...m.event.move},messageKey:messageKey(m),targets,note,method:'Manually reviewed doubles action',notice:'Per-target reviewed outcomes and isolated HP estimates only. No spread modifier, target legality, automatic attribution, turn simulation or cross-target damage aggregation.'};
}
return {slots,scope,event,history,at,messageKey,review};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleDoubles;
