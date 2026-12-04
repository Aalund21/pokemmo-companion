(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-evolution-guard.js'));else root.V5BuildPlanning=factory(root.V5EvolutionGuard);})(globalThis,function factory(guard){
 const norm=x=>typeof x==="string"?x.trim().toLowerCase():"";
 const str=(x,k)=>{if(!norm(x)||x.length>160)throw Error("Invalid "+k);return x.trim();};
 const num=(x,k,min=0,max=1e12)=>{if(typeof x!=="number"||!Number.isFinite(x)||x<min||x>max)throw Error("Invalid "+k);return x;};
 function knownHazards(from,to){
  if(!norm(from)||!norm(to)||norm(from)===norm(to))return [];
  return guard.list().filter(x=>norm(x.from)===norm(from)&&norm(x.to)===norm(to)).map(x=>({...x,requiredName:x.move??x.ability}));
 }
 function hasPendingRequirement(v){
  return Boolean(norm(v?.name)||v?.kind==="ability"||(v?.outcome&&v.outcome!=="unknown")||v?.learned===true||v?.learned==="on"||v?.reviewed===true||v?.reviewed==="on");
 }
 function evolution(input){
  const from=str(input.from,"current species"),to=str(input.to,"evolved species");if(norm(from)===norm(to))throw Error("Choose distinct stages");
  if(!Array.isArray(input.requirements)||!input.requirements.length||input.requirements.length>12)throw Error("Enter 1–12 required moves or abilities");
  const seen=new Set(),checks=[];
  for(const r of input.requirements){
   if(!["move","ability"].includes(r.kind)||!["retained","available-after","learn-before","lost","unknown"].includes(r.outcome))throw Error("Invalid requirement outcome");
   if(r.kind==="ability"&&(r.outcome==="learn-before"||r.learned===true))throw Error("Abilities cannot use move-learning review fields");
   const name=str(r.name,"requirement"),key=r.kind+":"+norm(name);if(seen.has(key))throw Error("Duplicate requirement");seen.add(key);
   const rule=guard.list().find(x=>norm(x.from)===norm(from)&&norm(x.to)===norm(to)&&((r.kind==="move"&&norm(x.move)===norm(name))||(r.kind==="ability"&&norm(x.ability)===norm(name))));
   let status="review",reason="Verify post-evolution availability and current ability slot.";
   if(rule?.kind==="retain-ability"||r.outcome==="lost"){status="must-cancel";reason="Required "+name+" would be lost.";}
   else if(rule?.kind==="move-before-evolution"&&r.learned!==true||r.outcome==="learn-before"&&r.learned!==true){status="must-cancel";reason="Learn "+name+" before evolving.";}
   else if(input.patchReviewed===true&&r.reviewed===true&&["retained","available-after","learn-before"].includes(r.outcome)){status="cleared";reason="Manually reviewed for current patch.";}
   checks.push({kind:r.kind,name,status,reason,source:rule?.source??null});
  }
  return {status:checks.some(r=>r.status==="must-cancel")?"must-cancel":checks.some(r=>r.status==="review")?"hold-for-review":"manually-cleared",checks,gameAction:false};
 }
 function hasPendingCost(v){const filled=x=>x!=null&&String(x).trim()!=="";return Boolean(filled(v.label)||filled(v.unitCost)||(filled(v.state)&&v.state!=="needed")||(filled(v.currency)&&v.currency!=="pokeyen")||String(v.quantity??"1").trim()!=="1");}
 function costs(input){
  if(!Array.isArray(input.lines)||!input.lines.length||input.lines.length>60)throw Error("Enter 1–60 preparation requirements");
  const seen=new Set();let cash=0,bp=0,cashUnknown=0,bpUnknown=0;
  const lines=input.lines.map(r=>{
   const label=str(r.label,"requirement"),id=norm(label);if(seen.has(id))throw Error("Duplicate requirement label");seen.add(id);
   if(!["owned","needed","unknown"].includes(r.state)||!["pokeyen","bp"].includes(r.currency))throw Error("Invalid cost row");
   const quantity=num(r.quantity,"quantity",1,1000000);if(!Number.isSafeInteger(quantity))throw Error("Quantity must be whole");
   const value=r.unitCost===null?null:num(r.unitCost,"unit cost");
   const total=r.state==="owned"?0:r.state==="unknown"||value===null?null:quantity*value;
   if(r.currency==="pokeyen"){if(total===null)cashUnknown++;else cash+=total;}else{if(total===null)bpUnknown++;else bp+=total;}
   return {label,state:r.state,currency:r.currency,quantity,total};
  });
  const base=input.baselineNetPerHour===null?null:num(input.baselineNetPerHour,"baseline net/hour",-1e12),upgraded=input.upgradedNetPerHour===null?null:num(input.upgradedNetPerHour,"upgraded net/hour",-1e12),hours=input.preparationHours===null?null:num(input.preparationHours,"preparation hours");
  const gain=input.comparable===true&&base!==null&&upgraded!==null?upgraded-base:null;
  const cashComplete=!cashUnknown,bpComplete=!bpUnknown,remainingCash=cashComplete?cash:null,remainingBP=bpComplete?bp:null;
  const cashPaybackHours=cashComplete&&gain!==null&&gain>0?cash/gain:null;
  const opportunityCost=hours!==null&&base!==null&&input.comparable===true?hours*Math.max(0,base):null;
  const totalPaybackHours=cashPaybackHours!==null&&opportunityCost!==null?(cash+opportunityCost)/gain:null;
  return {lines,knownCash:cash,knownBP:bp,remainingCash,remainingBP,cashUnknown,bpUnknown,incrementalNetPerHour:gain,cashPaybackHours,totalPaybackHours,opportunityCost,bpExcludedFromPayback:bp>0||bpUnknown>0,scope:"Incremental profit versus comparable baseline; owned items excluded from remaining cash; BP not converted to Pokéyen. No market prices inferred."};
 }
 return {evolution,costs,knownHazards,hasPendingRequirement,hasPendingCost};
});
