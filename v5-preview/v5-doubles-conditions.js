/* Independent reviewed conditions for four active doubles slots. */
const V5DoublesConditions=(function(){
'use strict';
const norm=x=>typeof x==='string'?x.normalize('NFKC').replace(/[’‘]/g,"'").trim().replace(/\s+/g,' '):'';
const same=(a,b)=>a?.recordingRef===b.recordingRef&&a?.gameVersion===b.gameVersion;
function event(input,D,S,E,messages){
 const w=D.scope(input),{slot,seconds,kind}=input,label=norm(input.label),individual=norm(input.individual),note=norm(input.note);
 if(input.confirmed!==true||!D.slots.includes(slot)||!Number.isFinite(seconds)||seconds<0||!label||label.length>100||!individual||individual.length>100||!note||note.length>500||!['checkpoint','change','status','item','ability','suppression','gap'].includes(kind))throw Error('Confirm slot, individual, time and evidence note');
 const r={...w,slot,seconds,kind,label,individual,note,method:'Manually reviewed doubles condition'};
 if(kind==='checkpoint'||kind==='change'){
  const q=S.event({...input,...w,side:'player',label,seconds,kind,confirmed:true},messages);
  if(kind==='checkpoint')r.stages=q.stages;
  else Object.assign(r,{stat:q.stat,delta:q.delta,messageKey:q.messageKey});
 }else if(kind==='suppression'){
  if(!['unknown','suppressed','not suppressed'].includes(input.value))throw Error('Choose observed suppression state');r.value=input.value;
 }else if(kind!=='gap'){
  const q=E.event({...input,...w,side:'player',label,seconds,kind,confirmed:true});r.value=q.value;
 }
 return r;
}
function reconstruct(input,slotEvents,conditions,messages,D,S,E){
 const w=D.scope(input),until=input.until??Infinity;
 if(!Array.isArray(conditions)||conditions.length>500||!Array.isArray(messages)||messages.length>300||!(until===Infinity||Number.isFinite(until)&&until>=0))throw Error('Invalid doubles conditions or review time');
 const h=D.history(w,slotEvents),rows=conditions.filter(x=>same(x,w)&&x.seconds<=until).sort((a,b)=>a.seconds-b.seconds);
 const blank=()=>({stages:Object.fromEntries(S.stats.map(k=>[k,[-6,6]])),status:null,item:null,ability:null,suppression:null,observedAt:null});
 const state=Object.fromEntries(D.slots.map(k=>[k,{identity:null,...blank()}])),issues=[],used=new Set(),seen=new Set();
 function synchronize(time){
  const slots=D.at(h,time);for(const k of D.slots){
   const q=slots[k],key=q.state==='active'?JSON.stringify([q.individual,q.label,q.since]):null;
   if(state[k].identity!==key)state[k]={identity:key,...blank()};
  }return slots;
 }
 for(const raw of rows){
  const slots=synchronize(raw.seconds),k=raw.slot;try{
   const e=event({...raw,confirmed:raw.method==='Manually reviewed doubles condition'},D,S,E,messages),mon=slots[k];
   if(mon.state!=='active'||mon.individual!==e.individual||mon.label!==e.label||mon.since===e.seconds)throw Error('Condition does not establish continuity after the active slot entry');
   if(rows.some(x=>x!==raw&&x.slot===k&&x.seconds===e.seconds&&(x.kind===e.kind||['gap','checkpoint'].includes(x.kind)||['gap','checkpoint'].includes(e.kind)||['ability','suppression'].includes(x.kind)&&['ability','suppression'].includes(e.kind))))throw Error('Ambiguous same-slot condition ordering');
   const key=JSON.stringify([k,e.seconds,e.kind]);if(seen.has(key))throw Error('Duplicate condition');seen.add(key);
   const s=state[k];
   if(e.kind==='gap')state[k]={identity:s.identity,...blank()};
   else if(e.kind==='checkpoint')s.stages=Object.fromEntries(S.stats.map(k=>[k,e.stages[k]===null?[-6,6]:[e.stages[k],e.stages[k]]]));
   else if(e.kind==='change'){if(used.has(e.messageKey))throw Error('Reviewed stat message already used');used.add(e.messageKey);s.stages[e.stat]=s.stages[e.stat].map(n=>Math.max(-6,Math.min(6,n+e.delta)))}
   else {s[e.kind]={value:e.value,observedAt:e.seconds};if(e.kind==='ability')s.suppression=null}
   state[k].observedAt=e.seconds;
  }catch(err){if(state[k])state[k]={identity:state[k].identity,...blank()};issues.push({slot:k,seconds:raw.seconds,reason:err.message})}
 }
 const end=until===Infinity?Math.max(0,...h.snapshots.map(s=>s.seconds),...rows.map(r=>r.seconds)):until,slots=synchronize(end);
 return {scope:w,until:until===Infinity?null:until,slots:Object.fromEntries(D.slots.map(k=>[k,{...slots[k],conditions:state[k]}])),issues:[...h.issues.filter(x=>x.seconds<=end),...issues],notice:'Last-reviewed individual conditions, not continuous game state. Slot entries, switches and gaps invalidate prior conditions, including re-entry by the same individual. No doubles damage simulation.'};
}
return {event,reconstruct};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5DoublesConditions;
