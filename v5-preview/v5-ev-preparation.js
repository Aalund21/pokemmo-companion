(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5EVPreparation=factory();})(globalThis,function factory(){
 const names=["HP","Attack","Defense","Sp. Atk","Sp. Def","Speed"],keys=["hp","attack","defense","sp_attack","sp_defense","speed"];
 const vec=(v,max,label)=>{if(!Array.isArray(v)||v.length!==6||v.some(x=>!Number.isSafeInteger(x)||x<0||x>max))throw Error("Invalid "+label);return [...v];};
 const sum=v=>v.reduce((a,b)=>a+b,0);
 function deficits(current,target){
  const c=vec(current,252,"current EVs"),t=vec(target,252,"target EVs");if(sum(c)>510||sum(t)>510)throw Error("EV total exceeds 510");
  const missing=t.map((x,i)=>Math.max(0,x-c[i])),excess=c.map((x,i)=>Math.max(0,x-t[i]));
  return {current:c,target:t,missing,excess,remainingCapacity:510-sum(c),minimumRemoval:sum(excess),status:sum(excess)?"reduce-excess-first":sum(missing)?"training-needed":"complete"};
 }
 function plan(input){
  const d=deficits(input.current,input.target),y=vec(input.yield,252,"observed recipient EV gain per encounter");
  if(d.status==="reduce-excess-first")return {...d,battles:null,reason:"Remove unwanted EVs and recheck before training."};
  if(d.status==="complete")return {...d,battles:0,final:[...d.current],reason:"Exact target already met."};
  if(input.recipientConfirmed!==true||input.conditionsConfirmed!==true)return {...d,status:"review",battles:null,reason:"Confirm actual recipient and repeatable encounter yield under selected conditions."};
  if(!sum(y))return {...d,status:"no-gain",battles:null};
  const c=[...d.current];let battles=0;
  while(battles<510){
   if(c.every((x,i)=>x===d.target[i]))return {...d,status:"modeled",battles,final:c,yield:y};
   const next=c.map((v,i)=>Math.min(252,v+y[i]));
   if(next.some((x,i)=>x>d.target[i])||sum(next)>510)return {...d,status:"would-overshoot",battles:null,safeBattles:battles,afterSafe:c,reason:"This encounter would exceed the requested spread. Choose a smaller or different yield for the final EVs."};
   if(next.every((x,i)=>x===c[i]))break;
   c.splice(0,6,...next);battles++;
  }
  return {...d,status:"partial",battles:null,safeBattles:battles,afterSafe:c,reason:"This encounter alone cannot complete the target."};
 }
 function spots(species,stat,region=""){
  if(!Number.isInteger(stat)||stat<0||stat>5||!Array.isArray(species))throw Error("Choose a valid stat and imported species reference");
  const out=[];
  for(const p of species){if(p.obtainable!==true||!p.yields)continue;const base=keys.map(k=>p.yields["ev_"+k]);if(base.some(x=>!Number.isInteger(x)||x<0||x>252)||!base[stat])continue;
   for(const l of p.locations||[]){if(region&&l.region_name!==region)continue;for(const size of [1,...(l.is_horde_3x===true?[3]:[]),...(l.is_horde_5x===true?[5]:[])])out.push({species:p.name,region:l.region_name??null,area:l.location_name_full||l.location_name||null,method:l.type??null,season:l.season??null,size,baseYield:base.map(x=>x*size),pure:base.every((x,i)=>i===stat||!x),status:"reference-only",recipientYield:null});}
  }
  return out.sort((a,b)=>Number(b.pure)-Number(a.pure)||b.baseYield[stat]-a.baseYield[stat]||String(a.species).localeCompare(String(b.species)));
 }
 return {names,deficits,plan,spots};
});
