/* Manually reviewed singles stat-stage reconstruction. No live game state. */
const V5BattleStages=(function(){
'use strict';
const stats=['attack','defense','spAttack','spDefense','speed','accuracy','evasion'],sides=['player','opponent'],labels={'attack':'attack','defense':'defense','special attack':'spAttack','special defense':'spDefense','speed':'speed','accuracy':'accuracy','evasiveness':'evasion'};
const norm=x=>typeof x==='string'?x.normalize('NFKC').replace(/[’‘]/g,"'").trim().replace(/\s+/g,' '):'';
const bounds=v=>v===null?[-6,6]:[v,v],clamp=v=>Math.max(-6,Math.min(6,v));
function stageVector(v){
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).some(k=>!stats.includes(k)))throw Error('Invalid stat stage checkpoint');
 return Object.fromEntries(stats.map(k=>{const n=v[k]??null;if(n!==null&&(!Number.isInteger(n)||n< -6||n>6))throw Error('Stages must be whole numbers from -6 to +6 or unknown');return [k,n]}));
}
function scope(input){
 const recordingRef=norm(input?.recordingRef),gameVersion=norm(input?.gameVersion);
 if(!recordingRef||recordingRef.length>100||!gameVersion||gameVersion.length>160)throw Error('Enter exact recording reference and game version');
 return {recordingRef,gameVersion};
}
const messageIdentity=m=>JSON.stringify([m.recordingRef,m.gameVersion,m.seconds,m.text,m.event]);
function event(input,messages=[]){
 const w=scope(input),side=input.side,seconds=input.seconds,kind=input.kind;
 if(!sides.includes(side)||!Number.isFinite(seconds)||seconds<0||input.confirmed!==true||!['checkpoint','switch','change','gap','reset'].includes(kind))throw Error('Confirm valid side, timestamp and event');
 const label=norm(input.label),note=norm(input.note);
 if(note.length>500||label.length>100)throw Error('Label or note too long');
 const out={...w,side,seconds,kind,label:label||null,note,method:'Manually reviewed stat-stage event'};
 if(kind==='checkpoint'){if(!label)throw Error('Identify the active Pokémon');out.stages=stageVector(input.stages)}
 if(kind==='switch'){if(!label)throw Error('Identify the incoming Pokémon');if(!['zero','unknown'].includes(input.resetMode))throw Error('Confirm ordinary reset or leave incoming stages unknown');out.resetMode=input.resetMode}
 if(kind==='reset'){if(!label||input.resetMode!=='zero')throw Error('Confirm actual full stat reset and active Pokémon');out.resetMode='zero'}
 if(kind==='change'){
  if(!label||!stats.includes(input.stat)||!Number.isInteger(input.delta)||!input.delta||Math.abs(input.delta)>6)throw Error('Confirm actual signed stage change and active Pokémon');
  const m=messages.find(m=>messageIdentity(m)===input.messageKey);
  if(!m||m.method!=='Manually confirmed visible battle message'||m.recordingRef!==w.recordingRef||m.gameVersion!==w.gameVersion||m.seconds!==seconds||!['stat-rise','stat-fall'].includes(m.event?.kind)||norm(m.event.actor)!==label||labels[norm(m.event.stat).toLowerCase()]!==input.stat||Math.sign(input.delta)!==(m.event.kind==='stat-rise'?1:-1))throw Error('Select a matching reviewed stat message at this time; confirm its actual stage delta');
  out.stat=input.stat;out.delta=input.delta;out.messageKey=messageIdentity(m);out.message={text:m.text,event:m.event};
 }
 return out;
}
function reconstruct(events,messages,input){
 const w=scope(input);if(!Array.isArray(events)||events.length>500||!Array.isArray(messages)||messages.length>300)throw Error('Invalid stage evidence');
 const rows=events.filter(x=>x.recordingRef===w.recordingRef&&x.gameVersion===w.gameVersion).sort((a,b)=>a.seconds-b.seconds);
 const unknown=()=>Object.fromEntries(stats.map(k=>[k,[-6,6]])),state=Object.fromEntries(sides.map(k=>[k,{label:null,stages:unknown()}]));
 const snapshots=[],issues=[],used=new Set(),times=new Set();
 for(const e of rows){
  if(!sides.includes(e.side)||!Number.isFinite(e.seconds)||e.seconds<0)throw Error('Invalid saved event');
  let s=state[e.side],error=null;
  const tk=JSON.stringify([e.side,e.seconds]);if(times.has(tk))error='Multiple events at the same time for one side; order ambiguous';times.add(tk);
  if(!error)try{
   const checked=event({...e,confirmed:true},messages);
   if(e.kind==='change'&&used.has(e.messageKey))throw Error('Message already used for another stage change');
   if(e.kind==='checkpoint'){s.label=checked.label;s.stages=Object.fromEntries(stats.map(k=>[k,bounds(checked.stages[k])]))}
   else if(e.kind==='switch'){s.label=checked.label;s.stages=checked.resetMode==='zero'?Object.fromEntries(stats.map(k=>[k,[0,0]])):unknown()}
   else if(e.kind==='gap'){s.label=null;s.stages=unknown()}
   else{
    if(!s.label||s.label!==checked.label)throw Error('Active identity not established or changed; add a reviewed checkpoint or switch');
    if(e.kind==='reset')s.stages=Object.fromEntries(stats.map(k=>[k,[0,0]]));
    else {used.add(e.messageKey);s.stages[e.stat]=s.stages[e.stat].map(v=>clamp(v+e.delta))}
   }
  }catch(err){error=err.message}
  if(error){s.label=null;s.stages=unknown();issues.push({side:e.side,seconds:e.seconds,reason:error})}
  snapshots.push({seconds:e.seconds,side:e.side,kind:e.kind,label:s.label,stages:Object.fromEntries(stats.map(k=>[k,[...s.stages[k]]])),error});
 }
 return {scope:w,final:state,snapshots,issues,notice:'Reviewed singles stage ranges only. Unknown starts remain ranges; unreviewed events, copied stages, switches, ability interactions and incomplete recording can invalidate reconstruction. No automatic changes to battle predictions.'};
}
return {stats,sides,scope,messageIdentity,event,reconstruct};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5BattleStages;
