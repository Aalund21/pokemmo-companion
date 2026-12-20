(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-ev-preparation.js'));else root.V5EVOptimizer=factory(root.V5EVPreparation);})(globalThis,function factory(ev){
 const sum=a=>a.reduce((s,v)=>s+v,0),same=(a,b)=>a.every((v,i)=>v===b[i]),gainOK=a=>Array.isArray(a)&&a.length===6&&a.every(v=>Number.isSafeInteger(v)&&v>=0&&v<=252);
 const text=(v,k)=>{if(typeof v!=="string"||!v.trim()||v.length>160)throw Error("Invalid "+k);return v.trim();};
 const number=(v,k,min)=>{if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>1e8)throw Error("Invalid "+k);return v;};
 function optimize(input){
  if(!Array.isArray(input.members)||!input.members.length||input.members.length>6||!Array.isArray(input.options)||!input.options.length||input.options.length>20)throw Error("Choose 1–6 members and 1–20 configurations");
  const ids=new Set(),members=input.members.map(m=>{const id=text(m.id,"member ID");if(ids.has(id))throw Error("Duplicate member");ids.add(id);return {id,label:text(m.label,"member"),...ev.deficits(m.current,m.target)};});
  const optIds=new Set(),options=input.options.map(o=>{const id=text(o.id,"configuration ID");if(optIds.has(id))throw Error("Duplicate configuration");optIds.add(id);if(!Array.isArray(o.gains)||o.gains.length!==members.length)throw Error("Each configuration must cover every member");const g=new Map();for(const r of o.gains){if(!ids.has(r.id)||g.has(r.id)||!gainOK(r.yield))throw Error("Invalid or duplicate recipient gain");g.set(r.id,{yield:[...r.yield],confirmed:r.confirmed===true});}return {id,label:text(o.label,"configuration"),seconds:number(o.seconds,"battle seconds",.001),setup:number(o.setup,"configuration setup seconds",0),reviewed:o.reviewed===true&&[...g.values()].every(x=>x.confirmed),gains:members.map(m=>g.get(m.id).yield)};});
  const cap=input.stateLimit??20000;if(!Number.isSafeInteger(cap)||cap<1||cap>50000)throw Error("Invalid search limit");
  const start=members.map(m=>m.current),target=members.map(m=>m.target),remaining=state=>state.reduce((s,a,i)=>s+a.reduce((t,v,j)=>t+target[i][j]-v,0),0);
  const result=(status,reason,node=null,explored=0)=>{
   const path=[],stages=[];
   for(let x=node;x?.prev;x=x.prev)path.push(x);
   // Retain only displayed stage endpoints, summing battle costs in their original order.
   for(let i=path.length-1;i>=0;i--){
    const x=path[i],option=options[x.last],seconds=x.cost-x.prev.cost;
    const last=stages[stages.length-1];
    if(last?.id===option.id){last.battles++;last.seconds+=seconds;}
    else stages.push({id:option.id,label:option.label,battles:1,seconds,after:null});
    if(i===0||path[i-1].last!==x.last)stages[stages.length-1].after=x.state.map(v=>[...v]);
   }
   return {status,reason,explored,seconds:node?.cost??null,battles:path.length,stages,remaining:node?remaining(node.state):null,members:members.map((m,i)=>({id:m.id,label:m.label,after:node?.state[i]??m.current,target:m.target})),gameAction:false};
  };
  if(members.some(m=>m.minimumRemoval))return result("reduce-excess-first","Remove unwanted EVs before optimizing.");
  const startRemaining=remaining(start);
  if(startRemaining===0)return result("optimal-modeled","Already complete.",{state:start,cost:0,last:-1});
  const usable=options.map((o,i)=>o.reviewed?i:-1).filter(i=>i>=0);if(!usable.length)return result("review","No fully reviewed configurations.");
  // Dijkstra over exact EV states and last configuration; setup cost is paid on entry, including first.
  const heap=[],push=n=>{let i=heap.length;heap.push(n);while(i){const p=(i-1)>>1;if(heap[p].cost<=n.cost)break;heap[i]=heap[p];i=p;}heap[i]=n;},pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1].cost<heap[j].cost)j++;if(heap[j].cost>=last.cost)break;heap[i]=heap[j];i=j;}heap[i]=last;}return top;};
  const key=(state,last)=>JSON.stringify([state,last]),root={state:start,cost:0,last:-1,prev:null},dist=new Map([[key(start,-1),0]]);push(root);let explored=0,best=root,bestRemaining=startRemaining;
  while(heap.length&&explored<cap){const n=pop(),k=key(n.state,n.last);if(dist.get(k)!==n.cost)continue;explored++;
   const missing=remaining(n.state);
   if(missing<bestRemaining||missing===bestRemaining&&n.cost<best.cost){best=n;bestRemaining=missing;}
   if(missing===0)return result("optimal-modeled","Fastest exact spread among reviewed configurations and entered timings.",n,explored);
   for(const i of usable){const o=options[i],next=n.state.map((v,j)=>v.map((x,s)=>Math.min(252,x+o.gains[j][s])));
    if(next.some((v,j)=>v.some((x,s)=>x>target[j][s])||sum(v)>510)||next.every((v,j)=>same(v,n.state[j])))continue;
    const cost=n.cost+o.seconds+(n.last===i?0:o.setup),nk=key(next,i);if(cost>=(dist.get(nk)??Infinity))continue;
    // Bound discovered states as well as expanded states. No claim of optimality after truncation.
    if(!dist.has(nk)&&dist.size>=cap)return result("search-limit","Search bounded; best settled partial plan only. Narrow configurations or targets.",best,explored);
    dist.set(nk,cost);push({state:next,last:i,cost,prev:n});
   }
  }
  return result(heap.length?"search-limit":"no-exact-plan",heap.length?"Search bounded; best settled partial plan only.":"No exact target path using reviewed configurations. Best settled partial plan shown.",best,explored);
 }
 return {optimize};
});
