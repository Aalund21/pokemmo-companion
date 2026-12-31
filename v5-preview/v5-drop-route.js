(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5DropRoute=factory();})(globalThis,function routeFactory(){
 const norm=s=>String(s).normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
 const num=(v,label,min=0,max=1e9,integer=false)=>{if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>max||(integer&&!Number.isSafeInteger(v)))throw Error("Invalid "+label);return v;};
 function edgeKey(e){return JSON.stringify([e.from,e.to,e.direction,[...e.requires].map(norm).sort(),e.authority]);}
 function build(graph,timings,unlocked){
  if(!Array.isArray(graph?.nodes)||!Array.isArray(graph?.edges)||!Array.isArray(timings)||!Array.isArray(unlocked))throw Error("Invalid route inputs");
  const nodes=new Set(graph.nodes.map(n=>n.id)),allowed=new Set(unlocked.map(norm)),times=new Map(),adj=new Map(),cache=new Map();
  for(const row of timings){if(typeof row.key!=="string"||times.has(row.key))throw Error("Invalid or duplicate travel timing");times.set(row.key,{seconds:num(row.seconds,"travel seconds",.001),cost:num(row.cost,"travel cost")});}
  for(const e of graph.edges){if(e.authority!=="reviewed"||e.requirementsUnknown===true||!nodes.has(e.from)||!nodes.has(e.to)||!e.requires.every(r=>allowed.has(norm(r))))continue;const t=times.get(edgeKey(e));if(!t)continue;if(!adj.has(e.from))adj.set(e.from,[]);adj.get(e.from).push({...e,...t});}
  function path(from,to){
   if(!nodes.has(from)||!nodes.has(to))throw Error("Unknown area ID");
   const k=JSON.stringify([from,to]);if(cache.has(k))return cache.get(k);
   const d=new Map([[from,0]]),costs=new Map([[from,0]]),prev=new Map(),done=new Set();
   while(true){let at=null,best=Infinity;for(const [id,value] of d)if(!done.has(id)&&(value<best||(value===best&&at!==null&&costs.get(id)<costs.get(at)))){at=id;best=value;}if(at===null)break;if(at===to)break;done.add(at);
    for(const e of adj.get(at)||[]){const v=best+e.seconds,c=costs.get(at)+e.cost;if(v<(d.get(e.to)??Infinity)||(v===d.get(e.to)&&c<costs.get(e.to))){d.set(e.to,v);costs.set(e.to,c);prev.set(e.to,e);}}
   }
   let result=null;if(d.has(to)){const steps=[];for(let at=to;at!==from;){const e=prev.get(at);steps.unshift(e);at=e.from;}result={seconds:d.get(to),cost:costs.get(to),steps};}
   cache.set(k,result);return result;
  }
  return {nodes,path};
 }
 function validate(input){
  const net=build(input.graph,input.timings,input.unlocked);
  if(!net.nodes.has(input.start)||!Array.isArray(input.sites)||!input.sites.length||input.sites.length>6)throw Error("Choose start and 1–6 farming sites");
  const sites=new Map();for(const s of input.sites){if(typeof s.id!=="string"||!s.id||sites.has(s.id)||!net.nodes.has(s.node))throw Error("Invalid or duplicate site");sites.set(s.id,s);num(s.attempts,"attempts",1,1000,true);num(s.secondsPerAttempt,"attempt seconds",.001);num(s.supplyCost,"site supply cost");num(s.healUnits,"healing units",0,1000000,true);if(s.readyAfter!==null)num(s.readyAfter,"initial ready time");if(s.cooldown!==null)num(s.cooldown,"respawn cooldown");if(s.probability!==null)num(s.probability,"rate",0,1);if(s.itemsPerSuccess!==null)num(s.itemsPerSuccess,"yield",1);}
  num(input.cycles,"cycles",1,20,true);
  if(!["center","field","items","none"].includes(input.healing?.mode))throw Error("Choose a healing mode");
  const h=input.healing;num(h.capacity,"healing capacity",1,1000000,true);num(h.initial,"initial capacity",0,h.capacity,true);
  if(h.mode==="items"){num(h.seconds,"item healing duration");num(h.cost,"item healing cost");}
  if(h.mode==="center"||h.mode==="field"){
   if(!Array.isArray(h.centers)||h.mode==="center"&&!h.centers.length)throw Error("Provide reviewed center locations");
   for(const c of h.centers){if(!net.nodes.has(c.node)||c.reviewed!==true)throw Error("Center must be reviewed");num(c.seconds,"center healing duration");}
   if(h.mode==="field"){if(!Array.isArray(h.fieldStops)||!h.centers.length&&!h.fieldStops.length)throw Error("Provide reviewed field healing stops");const seen=new Set();for(const c of h.fieldStops){if(!net.nodes.has(c.node)||c.reviewed!==true||typeof c.id!=="string"||!c.id||seen.has(c.id)||typeof c.label!=="string"||!c.label)throw Error("Invalid reviewed field healer");seen.add(c.id);num(c.seconds,"field healing duration");num(c.cost,"field healing cost");}}
  }
  if(input.unitPrice!==null)num(input.unitPrice,"unit price");num(input.saleFeeRate,"sale fee",0,1);
  let stops;
  const healingStops=()=>stops??=[...h.centers.map(c=>({...c,kind:"heal-center",cost:0})),...(h.mode==="field"?h.fieldStops.map(c=>({...c,kind:"heal-field"})):[])];
  return {net,sites,healingStops};
 }
 function bestHealingStop(stops,net,from,to,time,due){
  let best=null;
  for(const c of stops){
   const inbound=net.path(from,c.node),outbound=net.path(c.node,to);
   if(!inbound||!outbound)continue;
   const seconds=inbound.seconds+c.seconds+outbound.seconds;
   const visitAt=Math.max(due,time+seconds),expense=inbound.cost+c.cost+outbound.cost;
   // Arrive first, then prefer cheaper and shorter detours. Keep the first exact tie.
   if(!best||(visitAt-best.visitAt||expense-best.expense||seconds-best.seconds)<0){
    best={c,inbound,seconds,visitAt,expense};
   }
  }
  return best;
 }
 function simulate(input,order){
  const prepared=validate(input);
  if(!Array.isArray(order)||order.length!==prepared.sites.size||new Set(order).size!==order.length||order.some(id=>!prepared.sites.has(id)))throw Error("Order must include every selected site once");
  return simulateOrder(input,order,prepared);
 }
 function simulateOrder(input,order,{net,sites,healingStops}){
  let at=input.start,time=0,cost=0,items=0,known=true,budget=input.healing.initial;
  const steps=[],ready=new Map(),h=input.healing;
  for(const [id,site] of sites)ready.set(id,site.readyAfter);
  const fail=(reason,site)=>({status:"unresolved",reason,site,order:[...order],steps,totalSeconds:time,cost});
  function travel(to,p){if(p===null)return false;if(p.steps.length){steps.push({kind:"travel",from:at,to,start:time,end:time+p.seconds,cost:p.cost,edges:p.steps.map(edgeKey)});time+=p.seconds;cost+=p.cost;}at=to;return true;}
  for(let cycle=0;cycle<input.cycles;cycle++)for(const id of order){
   const s=sites.get(id),due=ready.get(id);
   if(due===null)return fail("Resource readiness or respawn unknown",id);
   if(s.healUnits>h.capacity)return fail("Site exceeds full healing capacity; split the visit",id);
   if(budget<s.healUnits){
    if(h.mode==="none")return fail("Insufficient remaining healing capacity",id);
    if(h.mode==="items"){steps.push({kind:"heal-items",node:at,start:time,end:time+h.seconds,cost:h.cost});time+=h.seconds;cost+=h.cost;budget=h.capacity;}
    else {
     // A healing detour that fits inside a known cooldown wait costs no additional farming time.
     const x=bestHealingStop(healingStops(),net,at,s.node,time,due);if(!x)return fail(h.mode==="field"?"No reachable reviewed and timed healing detour":"No reachable reviewed and timed Pokémon Center detour",id);
     travel(x.c.node,x.inbound);steps.push({kind:x.c.kind,node:at,start:time,end:time+x.c.seconds,cost:x.c.cost,...(x.c.kind==="heal-field"?{healerId:x.c.id,label:x.c.label}:{})});time+=x.c.seconds;cost+=x.c.cost;budget=h.capacity;
    }
   }
   if(!travel(s.node,net.path(at,s.node)))return fail("No reviewed, unlocked and timed path",id);
   if(time<due){steps.push({kind:"wait",site:id,start:time,end:due});time=due;}
   const duration=s.attempts*s.secondsPerAttempt;steps.push({kind:"farm",site:id,node:at,start:time,end:time+duration,attempts:s.attempts,cost:s.supplyCost});time+=duration;cost+=s.supplyCost;budget-=s.healUnits;
   ready.set(id,s.cooldown===null?null:time+s.cooldown);
   if(s.probability===null||s.itemsPerSuccess===null)known=false;else items+=s.attempts*s.probability*s.itemsPerSuccess;
  }
  if(input.returnToStart&&!travel(input.start,net.path(at,input.start)))return fail("No reviewed, unlocked and timed return path",null);
  const expectedItems=known?items:null,netProfit=known&&input.unitPrice!==null?items*input.unitPrice*(1-input.saleFeeRate)-cost:null;
  return {status:"planned",order:[...order],steps,totalSeconds:time,cost,expectedItems,itemsPerHour:known?items*3600/time:null,netProfit,netPerHour:netProfit===null?null:netProfit*3600/time,remainingHealing:budget};
 }
 function optimize(input){
  const prepared=validate(input),ids=[...prepared.sites.keys()];let best=null,tried=0,feasible=0,failures=new Map();
  function score(r){return r.netPerHour??r.itemsPerHour??-r.totalSeconds;}
  function visit(prefix,left){if(left.length){for(const id of left)visit([...prefix,id],left.filter(x=>x!==id));return;}tried++;const r=simulateOrder(input,prefix,prepared);if(r.status!=="planned"){failures.set(r.reason,(failures.get(r.reason)||0)+1);return;}feasible++;if(!best||score(r)>score(best)||(score(r)===score(best)&&r.totalSeconds<best.totalSeconds))best=r;}
  visit([],ids);return {best,tried,feasible,failures:Object.fromEntries(failures),objective:input.sites.every(s=>s.probability!==null&&s.itemsPerSuccess!==null)?input.unitPrice!==null?"net-per-hour":"items-per-hour":"shortest-time",scope:"fixed visit sizes and repeated order; fastest timed paths and greedy healing stop selection"};
 }
 return {edgeKey,simulate,optimize};
});
