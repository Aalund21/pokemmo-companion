(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5EVItinerary=factory();})(globalThis,function factory(){
 const integer=(v,label,min=0,max=1000000)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw Error("Invalid "+label);return v;};
 const str=(v,label)=>{if(typeof v!=="string"||!v.trim()||v.length>160)throw Error("Invalid "+label);return v.trim();};
 const finite=(v,label,min=0)=>{if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>1e9)throw Error("Invalid "+label);return v;};
 function simulate(input){
  if(!Array.isArray(input.pools)||!input.pools.length||input.pools.length>24||!Array.isArray(input.configurations)||!input.configurations.length||input.configurations.length>20||!Array.isArray(input.stages)||!input.stages.length||input.stages.length>3060)throw Error("Invalid itinerary size");
  const ids=new Set(),pools=input.pools.map(p=>{const id=str(p.id,"pool ID");if(ids.has(id))throw Error("Duplicate pool");ids.add(id);const max=integer(p.max,"maximum PP",1,999);return {id,max,initial:integer(p.initial,"current PP",0,max)};});
  const configs=new Map();for(const c of input.configurations){const id=str(c.id,"configuration");if(configs.has(id)||!Array.isArray(c.uses)||c.uses.length!==pools.length)throw Error("Duplicate configuration or missing pool consumption");configs.set(id,{id,seconds:finite(c.seconds,"battle time",.001),uses:c.uses.map(n=>integer(n,"PP consumption",0,999)),reviewed:c.reviewed===true});}
  const start=str(input.start,"start");if(configs.has(start))throw Error("Start must have distinct ID");
  if(!Array.isArray(input.transitions)||input.transitions.length>420)throw Error("Invalid transitions");
  const edges=new Map();for(const t of input.transitions){if(!(t.from===start||configs.has(t.from))||!configs.has(t.to)||t.from===t.to)throw Error("Invalid directional transition");const key=JSON.stringify([t.from,t.to]);if(edges.has(key))throw Error("Duplicate transition");edges.set(key,{seconds:finite(t.seconds,"travel/setup time"),cost:finite(t.cost,"travel cost"),reviewed:t.reviewed===true});}
  const policy=input.policy;if(!policy||!["none","center","item"].includes(policy.mode))throw Error("Choose recovery policy");
  const recovery=new Map();if(!Array.isArray(policy.stops)||policy.stops.length>20)throw Error("Invalid recovery stops");for(const s of policy.stops){if(!configs.has(s.at)||recovery.has(s.at))throw Error("Invalid or duplicate recovery stop");recovery.set(s.at,{seconds:finite(s.seconds,"recovery time"),cost:finite(s.cost,"recovery cost"),reviewed:s.reviewed===true});}
  if(policy.mode==="center"&&[...recovery.values()].some(s=>s.cost!==0))throw Error("Center recovery direct fee must be zero; include travel in time.");
  const item=policy.mode==="item"?{stock:integer(policy.stock,"item stock",0,100000),restore:integer(policy.restore,"PP restored",1,999),confirmed:policy.effectConfirmed===true}:null;
  const pp=pools.map(p=>p.initial),timeline=[];let at=start,time=0,cost=0,battles=0,consumed=0;
  const result=(status,reason)=>({status,reason,battles,seconds:time,cost,itemsConsumed:consumed,endingPP:pools.map((p,i)=>({id:p.id,pp:pp[i]})),timeline,gameAction:false});
  for(const s of input.stages){const c=configs.get(s.id),n=integer(s.battles,"stage battles",1,3060);if(!c)throw Error("Unknown stage configuration");if(battles+n>3060)throw Error("Total battle limit exceeded");if(!c.reviewed)return result("review","Configuration not reviewed: "+s.id);
   if(at!==c.id){const t=edges.get(JSON.stringify([at,c.id]));if(!t?.reviewed)return result("missing-transition","Unreviewed directional transition "+at+" → "+c.id);time+=t.seconds;cost+=t.cost;timeline.push({kind:"travel",from:at,to:c.id,seconds:t.seconds,cost:t.cost});at=c.id;}
   if(c.uses.some((u,i)=>u>pools[i].max))return result("insufficient-max-pp","A move cannot support one battle at full PP.");
   for(let b=0;b<n;b++){
    while(c.uses.some((u,i)=>u>pp[i])){
     const stop=recovery.get(at);if(policy.mode==="none"||!stop?.reviewed)return result("recovery-required","No reviewed recovery for "+at);
     if(policy.mode==="center"){for(let i=0;i<pp.length;i++)pp[i]=pools[i].max;time+=stop.seconds;timeline.push({kind:"center",at,seconds:stop.seconds,cost:0});}
     else {if(!item.confirmed)return result("review","Item effect not confirmed");if(consumed>=item.stock)return result("out-of-items","Recovery stock exhausted");const i=c.uses.findIndex((u,i)=>u>pp[i]);pp[i]=Math.min(pools[i].max,pp[i]+item.restore);consumed++;time+=stop.seconds;cost+=stop.cost;timeline.push({kind:"item",at,pool:pools[i].id,seconds:stop.seconds,cost:stop.cost});}
    }
    for(let i=0;i<pp.length;i++)pp[i]-=c.uses[i];time+=c.seconds;battles++;
    const last=timeline[timeline.length-1];if(last?.kind==="battle"&&last.at===at){last.battles++;last.seconds+=c.seconds;}else timeline.push({kind:"battle",at,battles:1,seconds:c.seconds});
   }
  }
  return result("complete","Fixed itinerary replayed with reviewed travel and PP recovery; HP/status not modeled.");
 }
 return {simulate};
});
