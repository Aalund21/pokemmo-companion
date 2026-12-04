(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5BuildAlternatives=factory();})(globalThis,function factory(){
 const clean=(v,k)=>{if(typeof v!=="string"||!v.trim()||v.length>160)throw Error("Invalid "+k);return v.trim();};
 const amount=(v,k)=>{if(v===null)return null;if(typeof v!=="number"||!Number.isFinite(v)||v<0||v>1e12)throw Error("Invalid "+k);return v;};
 const key=v=>clean(v,"identifier").toLowerCase();
 function pending(kind,v){
  const filled=x=>x!=null&&String(x).trim()!=="";
  if(kind==="step")return Boolean(filled(v.label)||filled(v.gate)||filled(v.cash)||filled(v.bp)||filled(v.hours)||(filled(v.access)&&v.access!=="unknown"));
  if(kind==="option")return Boolean(filled(v.label)||(filled(v.compatibility)&&v.compatibility!=="unknown")||(filled(v.evolution)&&v.evolution!=="unknown")||filled(v.upgraded)||v.comparable==="on"||v.comparable===true);
  throw Error("Invalid draft type");
 }
 function requireClear(kind,v){if(pending(kind,v))throw Error("Add or clear the unfinished "+(kind==="step"?"acquisition step":"build alternative")+" first.");}
 function payback(row,input){
  const rate=(v,k)=>{if(v==null)return null;if(typeof v!=="number"||!Number.isFinite(v)||Math.abs(v)>1e12)throw Error("Invalid "+k);return v;};
  const baseline=rate(input.baseline,"baseline net/hour"),upgraded=rate(input.upgraded,"upgraded net/hour");
  const gain=input.comparable===true&&baseline!==null&&upgraded!==null?upgraded-baseline:null;
  const total=(v,k)=>{if(v===null)return null;if(typeof v!=="number"||!Number.isFinite(v)||v<0||v>40e12)throw Error("Invalid "+k);return v;};
  const ready=row.status==="within-entered-budgets",cash=total(row.remainingCash,"remaining cash"),hours=total(row.remainingHours,"preparation time"),bp=total(row.remainingBP,"remaining BP");
  const cashHours=ready&&gain!==null&&gain>0&&cash!==null?cash/gain:null;
  const lostIncome=ready&&input.comparable===true&&baseline!==null&&hours!==null?hours*Math.max(0,baseline):null;
  const farmingHours=cashHours!==null&&lostIncome!==null?(cash+lostIncome)/gain:null;
  return {status:!ready?"build-not-ready":gain===null?"income-review":gain<=0?"no-improvement":cashHours===null?"cost-review":"modeled",gain,cashHours,lostIncome,farmingHours,elapsedHours:farmingHours!==null&&hours!==null?hours+farmingHours:null,bpExcluded:bp===null||bp>0};
 }
 function compare(input){
  const cash=amount(input.cash,"Pokéyen budget"),bp=amount(input.bp,"BP budget"),hours=amount(input.hours,"preparation time budget");
  if(!Array.isArray(input.options)||!input.options.length||input.options.length>40)throw Error("Enter 1–40 complete build options");
  const ids=new Set(),results=[];
  for(const opt of input.options){
   const label=clean(opt.label,"build label"),id=key(opt.id);if(ids.has(id))throw Error("Duplicate option");ids.add(id);
   if(!Array.isArray(opt.steps)||!opt.steps.length||opt.steps.length>40)throw Error("Enter 1–40 acquisition steps");
   if(!["reviewed","unknown","incompatible"].includes(opt.compatibility)||!["cleared","unknown","must-cancel","not-needed"].includes(opt.evolution))throw Error("Invalid build review");
   const blocked=[],unknown=[],stepIds=new Set();let totalCash=0,totalBP=0,totalHours=0,cashKnown=true,bpKnown=true,timeKnown=true;
   if(opt.compatibility==="incompatible")blocked.push("Build does not meet the selected target's requirements");
   else if(opt.compatibility==="unknown")unknown.push("Target compatibility not reviewed");
   if(opt.evolution==="must-cancel")blocked.push("MUST CANCEL unsafe evolution; revise acquisition plan");
   else if(opt.evolution==="unknown")unknown.push("Evolution review missing");
   for(const s of opt.steps){
    const name=clean(s.label,"step"),k=key(s.id);if(stepIds.has(k))throw Error("Duplicate step");stepIds.add(k);
    if(!["owned","accessible","locked","unknown"].includes(s.access))throw Error("Invalid access state");
    const c=amount(s.cash,"step Pokéyen"),b=amount(s.bp,"step BP"),t=amount(s.hours,"step hours");
    if(s.access==="owned")continue;
    if(s.access==="locked")blocked.push(name+": "+(s.gate?clean(s.gate,"gate"):"Progression requirement not met"));
    if(s.access==="unknown")unknown.push(name+": access not reviewed");
    if(c===null){cashKnown=false;unknown.push(name+": Pokéyen unknown");}else totalCash+=c;
    if(b===null){bpKnown=false;unknown.push(name+": BP unknown");}else totalBP+=b;
    if(t===null){timeKnown=false;unknown.push(name+": time unknown");}else totalHours+=t;
   }
   const limits=[["Pokéyen",totalCash,cash],["BP",totalBP,bp],["Preparation hours",totalHours,hours]];
   for(const [name,total,budget] of limits){if(budget!==null&&total>budget)blocked.push(name+" budget exceeded by at least "+(total-budget));else if(budget===null&&total>0)unknown.push(name+" budget not entered");}
   const status=blocked.length?"blocked":unknown.length?"review":"within-entered-budgets";
   results.push({id:opt.id,label,status,blocked,unknown,remainingCash:cashKnown?totalCash:null,remainingBP:bpKnown?totalBP:null,remainingHours:timeKnown?totalHours:null,knownCash:totalCash,knownBP:totalBP,knownHours:totalHours});
  }
  const ready=results.filter(r=>r.status==="within-entered-budgets");
  const dominates=(a,b)=>a.remainingCash<=b.remainingCash&&a.remainingBP<=b.remainingBP&&a.remainingHours<=b.remainingHours&&(a.remainingCash<b.remainingCash||a.remainingBP<b.remainingBP||a.remainingHours<b.remainingHours);
  const frontier=ready.filter(r=>!ready.some(a=>a!==r&&dominates(a,r))).map(r=>r.id);
  return {results,frontier,scope:"Manual same-target complete build alternatives; non-dominated options minimize remaining Pokéyen, BP and preparation time without converting currencies. Not a performance or route approval."};
 }
 return {compare,pending,requireClear,payback};
});
