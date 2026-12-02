/* Reviewed battle effects and explicit item/ability transitions; no live state. */
const V5BattleEffects=(function(){
'use strict';
const norm=x=>typeof x==='string'?x.normalize('NFKC').replace(/[’‘]/g,"'").trim().replace(/\s+/g,' '):'';
const sides=['player','opponent'],statuses=['clear','burn','poison','toxic','paralysis','sleep','freeze'],weather=['none','sun','rain','sand','hail','other'],effects=['reflect','lightScreen','tailwind','safeguard','mist','trickRoom','gravity','other'];
const sideEffects=effects.slice(0,5),fieldEffects=effects.slice(5),choices=['active','inactive','unknown'],itemActions=['item-activate','item-consume','item-remove','item-receive'],abilityActions=['ability-activate','ability-suppress','ability-restore','ability-replace'];
const itemKinds=['item',...itemActions],abilityKinds=['ability',...abilityActions],named=x=>{const v=norm(x);return v&&v.length<=120&&!['none','unknown'].includes(v.toLowerCase())?v:null},equal=(a,b)=>norm(a).toLowerCase()===norm(b).toLowerCase();
function scope(x){const recordingRef=norm(x?.recordingRef),gameVersion=norm(x?.gameVersion);if(!recordingRef||recordingRef.length>100||!gameVersion||gameVersion.length>160)throw Error('Enter exact recording reference and game version');return {recordingRef,gameVersion}}
function event(x){
 const w=scope(x),{seconds,turn,side,kind}=x,label=norm(x.label),note=norm(x.note);
 if(x.confirmed!==true||!Number.isFinite(seconds)||seconds<0||turn!==null&&turn!==undefined&&(!Number.isInteger(turn)||turn<1||turn>999)||![...sides,'field','all'].includes(side)||!['switch','status','ability','item','effect','weather','gap','turn',...itemActions,...abilityActions].includes(kind)||label.length>100||note.length>500)throw Error('Confirm valid event, side, timestamp and evidence');
 const r={...w,seconds,turn:turn??null,side,kind,label:label||null,note,method:'Manually reviewed battle effect'};
 if(kind==='gap')return r;
 if(kind==='turn'){if(side!=='field'||r.turn===null||!note)throw Error('Record a reviewed field turn number and evidence note');return r}
 if(kind==='weather'){if(side!=='field'||!['unknown',...weather].includes(x.value))throw Error('Choose field weather or unknown');r.value=x.value}
 else if(kind==='effect'){
  if(!(side==='field'?fieldEffects:sides.includes(side)?sideEffects:[]).includes(x.effect)||!choices.includes(x.value))throw Error('Choose valid field or side effect state');
  r.effect=x.effect;r.value=x.value;
 }else{
  if(!sides.includes(side)||!label)throw Error('Identify active Pokémon and side');
  if(kind==='status'){if(!['unknown',...statuses].includes(x.value))throw Error('Choose confirmed status');r.value=x.value}
  if(kind==='ability'||kind==='item'){const v=norm(x.value);if(!v||v.length>120)throw Error('Enter observed name, none (item only) or unknown');if(kind==='ability'&&v.toLowerCase()==='none')throw Error('Use unknown for unconfirmed ability');r.value=v}
  if(itemActions.includes(kind)||abilityActions.includes(kind)){const v=named(x.value);if(!v||!note)throw Error('Enter the exact observed item or ability and an evidence note');r.value=v;if(kind==='ability-replace'){const old=named(x.previousValue);if(!old||equal(old,v))throw Error('Identify distinct previous and replacement abilities');r.previousValue=old}}
 }
 if(kind==='effect'||kind==='weather'){
  const mode=x.durationMode??'unknown';if(!['unknown','set','extend'].includes(mode))throw Error('Invalid duration review mode');
  if(mode!=='unknown'){
   if(r.turn===null||!Number.isInteger(x.firstInactiveTurn)||x.firstInactiveTurn<=r.turn||x.firstInactiveTurn>1000||!note||!(kind==='effect'?r.value==='active':!['none','unknown','other'].includes(r.value)))throw Error('Duration needs active effect, reviewed turn, later first inactive turn and evidence note');
   r.durationMode=mode;r.firstInactiveTurn=x.firstInactiveTurn;
  }
 }
 return r;
}
const unknownEffects=keys=>Object.fromEntries(keys.map(k=>[k,{value:'unknown',observedAt:null,observedTurn:null}]));
const value=(v,e)=>({value:v,observedAt:e.seconds,observedTurn:e.turn});
function durationStatus(record,turn){
 if(!record||!Number.isInteger(record.firstInactiveTurn)||!Number.isInteger(turn))return null;
 return {firstInactiveTurn:record.firstInactiveTurn,turnsUntilExpectedInactive:Math.max(0,record.firstInactiveTurn-turn),overdue:turn>=record.firstInactiveTurn,source:record.durationSource};
}
function timedValue(prior,e){
 const r=value(e.value,e);
 if(e.durationMode==='extend'){
  if(!prior||prior.value!==e.value||!Number.isInteger(prior.firstInactiveTurn)||e.turn>=prior.firstInactiveTurn||e.firstInactiveTurn<=prior.firstInactiveTurn)throw Error('Extension requires matching active effect and a later reviewed expiry before original deadline');
 }
 if(e.durationMode==='set'||e.durationMode==='extend'){r.firstInactiveTurn=e.firstInactiveTurn;r.durationSource=e.note;r.durationMode=e.durationMode}
 return r;
}
const blankMon=()=>({label:null,status:null,ability:null,item:null,abilitySuppression:null,lastAbilityEvent:null,lastItemEvent:null});
function reconstruct(events,input){
 const w=scope(input);if(!Array.isArray(events)||events.length>500)throw Error('Invalid effect history');
 const until=input.until??Infinity;if(until!==Infinity&&(!Number.isFinite(until)||until<0))throw Error('Invalid review time');
 const rows=events.filter(e=>e.recordingRef===w.recordingRef&&e.gameVersion===w.gameVersion&&e.seconds<=until).sort((a,b)=>a.seconds-b.seconds);
 const state={player:blankMon(),opponent:blankMon(),weather:null,sideEffects:Object.fromEntries(sides.map(k=>[k,unknownEffects(sideEffects)])),fieldEffects:unknownEffects(fieldEffects)};
 const issues=[],snapshots=[],seen=new Set();let lastTurn=null;
 const ambiguous=new Set();for(let i=0;i<rows.length;i++){const a=rows[i];for(let j=i+1;j<rows.length&&rows[j].seconds===a.seconds;j++){const b=rows[j],overlap=a.side===b.side||a.side==='all'||b.side==='all';if(overlap&&(a.kind==='gap'||b.kind==='gap'||a.kind==='switch'||b.kind==='switch'||itemKinds.includes(a.kind)&&itemKinds.includes(b.kind)||abilityKinds.includes(a.kind)&&abilityKinds.includes(b.kind))){ambiguous.add(a);ambiguous.add(b)}}}
 const invalidate=k=>{if(sides.includes(k)){state[k]=blankMon();state.sideEffects[k]=unknownEffects(sideEffects)}else if(k==='field'){state.weather=null;state.fieldEffects=unknownEffects(fieldEffects)}else for(const side of [...sides,'field'])invalidate(side)};
 for(const raw of rows){
  let e,error=null;try{
   e=event({...raw,confirmed:true});if(ambiguous.has(raw))throw Error('Switch, gap or item/ability transition shares an ambiguous timestamp; review event order');const key=JSON.stringify([e.seconds,e.side,e.kind,e.effect??null]);if(seen.has(key))throw Error('Duplicate event slot; ordering unresolved');seen.add(key);
   if(e.turn!==null&&lastTurn!==null&&e.turn<lastTurn)throw Error('Reviewed turn numbers decrease');if(e.turn!==null)lastTurn=e.turn;
   if(e.kind==='gap')invalidate(e.side);
   else if(e.kind==='turn'){/* Explicit clock checkpoint, no state mutation. */}
   else if(e.kind==='weather')state.weather=timedValue(state.weather,e);
   else if(e.kind==='effect'){const target=e.side==='field'?state.fieldEffects:state.sideEffects[e.side];target[e.effect]=timedValue(target[e.effect],e)}
   else if(e.kind==='switch'){state[e.side]={...blankMon(),label:e.label}}
   else{
    const mon=state[e.side];if(mon.label!==e.label)throw Error('Active Pokémon identity not established; record switch or identity checkpoint');
    const known=r=>r&&r.value.toLowerCase()!=='unknown',checkPrior=(r,v,what)=>{if(known(r)&&!equal(r.value,v))throw Error(what+' conflicts with last reviewed evidence; record a checkpoint or missing transition')};
    if(itemActions.includes(e.kind)){
     if(e.kind==='item-receive'){if(known(mon.item)&&!equal(mon.item.value,'none'))throw Error('Prior item still held; record its removal first')}
     else checkPrior(mon.item,e.value,'Item');
     mon.item=value(['item-consume','item-remove'].includes(e.kind)?'none':e.value,e);
     mon.lastItemEvent=value(e.kind+': '+e.value,e);
    }else if(abilityActions.includes(e.kind)){
     checkPrior(mon.ability,e.kind==='ability-replace'?e.previousValue:e.value,'Ability');
     if(e.kind==='ability-activate'&&mon.abilitySuppression?.value==='suppressed')throw Error('Ability was suppressed; review restoration before activation');
     mon.ability=value(e.value,e);
     mon.abilitySuppression=value(e.kind==='ability-suppress'?'suppressed':e.kind==='ability-replace'?'unknown':'not suppressed',e);
     mon.lastAbilityEvent=value(e.kind+': '+e.value,e);
    }else{
     mon[e.kind]=value(e.value,e);
     if(e.kind==='ability'){mon.abilitySuppression=value('unknown',e);mon.lastAbilityEvent=null}
     if(e.kind==='item')mon.lastItemEvent=null;
    }
   }
  }catch(err){error=err.message;invalidate(raw.side);issues.push({seconds:raw.seconds,side:raw.side,reason:error})}
  snapshots.push({seconds:raw.seconds,side:raw.side,kind:raw.kind,error,state:JSON.parse(JSON.stringify(state))});
 }
 const timing=[{label:'weather',record:state.weather},...sides.flatMap(side=>sideEffects.map(k=>({label:side+' '+k,record:state.sideEffects[side][k]}))),...fieldEffects.map(k=>({label:k,record:state.fieldEffects[k]}))].flatMap(x=>{const d=durationStatus(x.record,lastTurn);return d?[{label:x.label,...d}]:[]});
 return {scope:w,until:until===Infinity?null:until,lastTurn,state,snapshots,issues,timing,notice:'Last reviewed observations, not guaranteed currently active effects. Reviewed expected expiry turns are conditional; overdue effects remain last-observed until reviewed, never automatically inactive; explicit item consumption/removal records no held item, and suppression is tracked separately from ability identity. Switches clear individual evidence but retain side/field effects. Record observed expiry, gaps and changes; no effects are applied to damage predictions.'};
}
function elapsed(record,turn){if(!record||record.observedTurn===null||!Number.isInteger(turn)||turn<record.observedTurn)return null;return turn-record.observedTurn}
return {sides,statuses,weather,effects,sideEffects,fieldEffects,scope,event,reconstruct,elapsed,durationStatus};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleEffects;
