// Offline herb-run-style route planner. All nodes, edges, travel times, unlocks, plot availability and readiness supplied by reviewed local reference/profile adapters; no guessed paths. Directed shortest paths with deadline-first greedy stop order, not a globally optimal tour. No game control or log access. Fly requires both skill and destination gate; cross-region edges require reviewed travel access. Future-ready stops are excluded rather than waiting.
export function planBerryRun(input){
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x),int=x=>Number.isSafeInteger(x)&&x>=0;
 if(!input||!key(input.scope)||input.profileScope!==input.scope||!key(input.startNode)||!int(input.start)||!int(input.maxMinutes)||input.maxMinutes<1||input.maxMinutes>1440||!Array.isArray(input.nodes)||input.nodes.length>300||!Array.isArray(input.edges)||input.edges.length>2000||!Array.isArray(input.stops)||input.stops.length>300||!Array.isArray(input.enabledStopIds)||!Array.isArray(input.confirmedGates))throw Error("Invalid scoped berry run");
 const nodes=new Map(),gates=new Set(input.confirmedGates),enabled=new Set(input.enabledStopIds),ids=new Set(),adj=new Map();
 for(const n of input.nodes){if(!key(n?.id)||nodes.has(n.id)||!["Kanto","Johto","Hoenn","Sinnoh","Unova"].includes(n.region)||typeof n.name!=="string"||!n.name.trim())throw Error("Invalid travel node");nodes.set(n.id,n);}
 if(!nodes.has(input.startNode))throw Error("Unknown starting location");
 for(const e of input.edges){
   if(!key(e?.id)||ids.has(e.id)||!nodes.has(e.from)||!nodes.has(e.to)||e.from===e.to||!int(e.minutes)||e.minutes<1||!["walk","bike","fly","surf","captain","mom","other"].includes(e.method)||!Array.isArray(e.gates)||!e.gates.every(key)||!Array.isArray(e.steps)||!e.steps.length||!e.steps.every(s=>typeof s==="string"&&s.trim()&&s.length<=250))throw Error("Invalid travel edge");
   ids.add(e.id);
   const cross=nodes.get(e.from).region!==nodes.get(e.to).region;
   if(e.reviewed!==true||e.accessReviewed!==true||!e.gates.every(g=>gates.has(g))||cross&&(!["captain","mom"].includes(e.method)||e.interregionalReviewed!==true)||!cross&&["captain","mom"].includes(e.method)||e.method==="fly"&&(!e.gates.includes("fly")||!e.gates.includes("fly:"+e.to)))continue;
   if(!adj.has(e.from))adj.set(e.from,[]);adj.get(e.from).push(e);
 }
 function paths(from){
   const best=new Map([[from,{minutes:0,legs:[]}]]),done=new Set();
   while(true){
     const next=[...best].filter(([k])=>!done.has(k)).sort((a,b)=>a[1].minutes-b[1].minutes||a[0].localeCompare(b[0]))[0];
     if(!next)break;const [id,p]=next;done.add(id);
     for(const e of adj.get(id)||[]){const cost=p.minutes+e.minutes;if(!best.has(e.to)||cost<best.get(e.to).minutes)best.set(e.to,{minutes:cost,legs:[...p.legs,e]});}
   }return best;
 }
 const M=60000,limit=input.start+input.maxMinutes*M,remaining=[],omitted=[],stopIds=new Set(),targetIds=new Set();
 for(const s of input.stops){
   if(!key(s?.id)||stopIds.has(s.id)||!nodes.has(s.node)||!["plant","water","harvest","collect"].includes(s.action)||!Array.isArray(s.targetIds)||!s.targetIds.length||!s.targetIds.every(key)||new Set(s.targetIds).size!==s.targetIds.length||!int(s.minutes)||s.minutes<1||s.minutes>120||!int(s.readyAt)||s.deadline!==null&&(!int(s.deadline)||s.deadline<s.readyAt))throw Error("Invalid berry stop");
   stopIds.add(s.id);
   if(!enabled.has(s.id)){omitted.push({id:s.id,reason:"disabled"});continue;}
   if(s.accessReviewed!==true||s.available!==true||s.readinessReviewed!==true){omitted.push({id:s.id,reason:"access-or-readiness-unknown"});continue;}
   if(s.targetIds.some(t=>targetIds.has(t)))throw Error("Duplicate target across enabled visits");
   s.targetIds.forEach(t=>targetIds.add(t));
   if(s.readyAt>input.start){omitted.push({id:s.id,reason:"not-ready",readyAt:s.readyAt});continue;}
   if(s.deadline!==null&&s.deadline<=input.start){omitted.push({id:s.id,reason:"deadline-passed-review-in-game"});continue;}
   remaining.push(s);
 }
 if([...enabled].some(id=>!stopIds.has(id)))throw Error("Unknown enabled stop");
 const route=[];let current=input.startNode,clock=input.start;
 while(remaining.length){
   const p=paths(current),feasible=remaining.flatMap(s=>{
     const path=p.get(s.node);if(!path)return [];const arrive=clock+path.minutes*M,end=arrive+s.minutes*M;
     if(end>limit||s.deadline!==null&&end>s.deadline)return [];
     return [{s,path,arrive,end}];
   }).sort((a,b)=>(a.s.deadline??Infinity)-(b.s.deadline??Infinity)||a.path.minutes-b.path.minutes||a.s.id.localeCompare(b.s.id));
   if(!feasible.length){for(const s of remaining)omitted.push({id:s.id,reason:p.has(s.node)?"time-or-deadline":"no-reviewed-travel-path"});break;}
   const {s,path,arrive,end}=feasible[0];
   route.push({id:s.id,node:s.node,region:nodes.get(s.node).region,location:nodes.get(s.node).name,action:s.action,targetIds:[...s.targetIds],travelMinutes:path.minutes,arrive,end,legs:path.legs.map(e=>({from:e.from,to:e.to,method:e.method,minutes:e.minutes,steps:[...e.steps]}))});
   current=s.node;clock=end;remaining.splice(remaining.indexOf(s),1);
 }
 return {scope:input.scope,start:input.start,startNode:input.startNode,route,omitted,minutes:(clock-input.start)/M,selection:"deadline-first-then-shortest-reviewed-travel",automaticGameActions:false};
}
