(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-farm-pp.js'));else root.V5PPRecovery=factory(root.V5FarmPP);})(globalThis,function factory(pp){
 const source="https://pokemmo.fandom.com/wiki/Medicine",items=[{id:"leppa",name:"Leppa Berry",target:"move",amount:10,source:"https://www.pikammo.fr/Pokemmo/en/items/leppa-berry"},{id:"ether",name:"Ether",target:"move",amount:10,source},{id:"max-ether",name:"Max Ether",target:"move",amount:"full",source},{id:"elixir",name:"Elixir",target:"member",amount:10,source},{id:"max-elixir",name:"Max Elixir",target:"member",amount:"full",source}];
 const n=(x,k,min=0,max=1e9)=>{if(typeof x!=="number"||!Number.isFinite(x)||x<min||x>max)throw Error("Invalid "+k);return x;};
 const integer=(x,k,min=0,max=100000)=>{n(x,k,min,max);if(!Number.isSafeInteger(x))throw Error("Invalid "+k);return x;};
 function simulate(input,policy){
  const b=pp.budget({moves:input.moves});if(b.status!=="modeled")return {status:"unresolved",reason:"Known, feasible fixed PP consumption required"};
  const attempts=integer(input.attempts,"attempts",1,10000),seconds=n(input.secondsPerAttempt,"attempt duration",.001),supply=n(input.supplyCostPerAttempt,"supply cost"),revenue=input.revenuePerAttempt===null?null:n(input.revenuePerAttempt,"revenue per attempt");
  const pools=b.rows.map(r=>({...r,remaining:r.current})),stock=policy.mode==="item"?integer(policy.stock,"item stock"):0;
  let item=null,healSeconds=0,healCost=0;
  if(policy.mode==="item"){item=items.find(i=>i.id===policy.item);if(!item||policy.effectConfirmed!==true)throw Error("Confirm the listed item effect for current patch");healSeconds=n(policy.seconds,"seconds per item");healCost=n(policy.cost,"cost per item");}
  else if(policy.mode==="center"){if(policy.reviewed!==true)throw Error("Confirm accessible repeatable full PP recovery");healSeconds=n(policy.seconds,"complete healing detour seconds");healCost=n(policy.cost,"detour cost");}
  else if(policy.mode!=="none")throw Error("Unknown recovery policy");
  let done=0,uses=0,wastedPP=0,restoredPP=0;
  function restore(targets,amount){for(const p of targets){const gain=amount==="full"?p.max-p.remaining:Math.min(amount,p.max-p.remaining);p.remaining+=gain;restoredPP+=gain;if(amount!=="full")wastedPP+=amount-gain;}}
  let reason=null;
  while(done<attempts){
   const short=pools.find(p=>p.remaining<p.uses);
   if(short){
    if(policy.mode==="none"){reason="PP exhausted";break;}
    if(policy.mode==="item"&&uses>=stock){reason="Consumable stock exhausted";break;}
    if(policy.mode==="center")restore(pools,"full");
    else restore(item.target==="move"?[short]:pools.filter(p=>p.member===short.member),item.amount);
    uses++;continue;
   }
   for(const p of pools)p.remaining-=p.uses;done++;
  }
  const totalSeconds=done*seconds+uses*healSeconds,cost=done*supply+uses*healCost,net=revenue===null?null:done*revenue-cost;
  return {status:done===attempts?"complete":"partial",reason,completedAttempts:done,targetAttempts:attempts,recoveryUses:uses,restoredPP,wastedPP,remainingStock:item?stock-uses:null,totalSeconds,cost,net,netPerHour:net===null||totalSeconds===0?null:net*3600/totalSeconds,attemptsPerHour:totalSeconds===0?null:done*3600/totalSeconds,remaining:pools.map(p=>({member:p.member,move:p.move,pp:p.remaining})),scope:"Fixed PP routine, recovery only when needed; no held-item triggers or other battle effects."};
 }
 function compare(input,policies){if(!Array.isArray(policies)||!policies.length||policies.length>20)throw Error("Choose 1–20 policies");return policies.map(p=>({label:p.label,...simulate(input,p)})).sort((a,b)=>(b.status==="complete")-(a.status==="complete")||(b.netPerHour??b.attemptsPerHour??-Infinity)-(a.netPerHour??a.attemptsPerHour??-Infinity));}
 return {items:()=>items.map(i=>({...i})),simulate,compare};
});
