(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-ev-preparation.js'));else root.V5EVParty=factory(root.V5EVPreparation);})(globalThis,function factory(ev){
 const sum=a=>a.reduce((s,v)=>s+v,0),same=(a,b)=>a.every((v,i)=>v===b[i]);
 function validYield(y){return Array.isArray(y)&&y.length===6&&y.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=252)}
 function stage(input){
  if(!Array.isArray(input.members)||!input.members.length||input.members.length>6)throw Error("Select 1–6 distinct party members, including the battling Pokémon");
  const ids=new Set(),rows=input.members.map(m=>{
   if(typeof m.id!=="string"||!m.id.trim()||ids.has(m.id)||typeof m.label!=="string"||!m.label.trim())throw Error("Distinct member identity and label required");ids.add(m.id);
   const d=ev.deficits(m.current,m.target);
   if(!["active","no-gain","unknown"].includes(m.participation))throw Error("Review each member's EV participation");
   if(m.participation==="active"&&!validYield(m.yield))throw Error("Enter six observed gain values for "+m.label);
   if(m.participation==="no-gain"&&m.yield!=null&&(!validYield(m.yield)||sum(m.yield)!==0))throw Error("No-gain member cannot have a positive yield");
   return {id:m.id,label:m.label,current:d.current,target:d.target,yield:m.participation==="active"?[...m.yield]:[0,0,0,0,0,0],participation:m.participation,confirmed:m.confirmed===true,excess:d.minimumRemoval};
  });
  const state=rows.map(r=>[...r.current]);
  const output=(status,battles,reason,stopIds=[])=>({status,battles,reason,stopIds,members:rows.map((r,i)=>({id:r.id,label:r.label,after:[...state[i]],remaining:r.target.map((v,j)=>Math.max(0,v-state[i][j])),complete:same(state[i],r.target)})),gameAction:false});
  if(rows.some(r=>r.excess))return output("reduce-excess-first",0,"Remove unwanted EVs before training.",rows.filter(r=>r.excess).map(r=>r.id));
  if(rows.every(r=>same(r.current,r.target)))return output("complete",0,"All intended spreads already met.");
  if(input.conditionsConfirmed!==true||rows.some(r=>!r.confirmed||r.participation==="unknown"))return output("review",0,"Confirm every party member's participation and repeatable gain, including the battler.");
  if(!rows.some(r=>r.participation==="active"&&sum(r.yield)>0))return output("no-gain",0,"No positive gain confirmed.");
  for(let battles=0;battles<510;battles++){
   const next=rows.map((r,i)=>state[i].map((x,j)=>Math.min(252,x+r.yield[j])));
   const unsafe=rows.filter((r,i)=>next[i].some((v,j)=>v>r.target[j])||sum(next[i])>510);
   if(unsafe.length)return output("stop-before-overshoot",battles,"Next battle risks an unwanted EV or uncertain total-cap clipping. Change recipients or encounter.",unsafe.map(r=>r.id));
   if(next.every((v,i)=>same(v,state[i])))return output("partial",battles,"No further progress with this encounter.");
   const newly=rows.filter((r,i)=>!same(state[i],r.target)&&same(next[i],r.target));
   state.splice(0,state.length,...next);
   if(rows.every((r,i)=>same(state[i],r.target)))return output("complete",battles+1,"All modeled targets met; verify actual EVs.");
   if(newly.length)return output("recipient-completed",battles+1,"Recheck completed recipients and remove them from EV gain if needed before continuing.",newly.map(r=>r.id));
  }
  return output("partial",510,"Stage limit reached; recheck remaining EVs.");
 }
 return {stage};
});
