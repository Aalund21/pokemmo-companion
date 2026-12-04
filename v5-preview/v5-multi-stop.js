/* Bounded multi-stop itinerary over confirmed directed area legs. */
(function(root){
'use strict';
function planMultiStop({engine,originId,stops,departureAccess,landings=[]}){
 if(!engine||typeof engine.plan!=='function'||!Array.isArray(engine.nodes)||!Array.isArray(stops)||stops.length>40||!Array.isArray(landings)||landings.length>12)throw Error('Invalid trip request');
 const nodes=new Map(engine.nodes.map(n=>[n.id,n])),origin=nodes.get(originId);
 if(!origin)throw Error('Choose a known starting area');
 const grouped=new Map();
 for(const s of stops){
  const n=nodes.get(s?.areaId);
  if(!n||n.region!==origin.region)throw Error('All trip stops must be exact areas in the starting region');
  if(typeof s.label!=='string'||!s.label.trim()||s.label.trim().length>120)throw Error('Enter a short activity label');
  if(!grouped.has(n.id))grouped.set(n.id,{node:n,activities:[]});
  const a=grouped.get(n.id).activities,label=s.label.trim();
  if(!a.includes(label))a.push(label);
 }
 if(grouped.size>8)throw Error('Plan up to eight distinct areas per trip');
 const initial=grouped.get(originId)||null;
 grouped.delete(originId);
 const targets=[...grouped.values()],n=targets.length,cache=new Map();
 let queries=0;
 function leg(from,to,first){
  const id=JSON.stringify([from,to,first]);
  if(cache.has(id))return cache.get(id);
  // Fly only from the explicitly confirmed initial departure, not from an assumed later stop.
  const result=engine.plan({from,to,departureAccess:first?departureAccess:undefined,landings:first&&departureAccess===true?landings:[]});
  queries++;
  const options=result.options.filter(x=>x.status==='available'&&Number.isInteger(x.walkingTransitions)&&x.walkingTransitions>=0&&(x.method==='walk'||first&&departureAccess===true&&x.method==='fly'));
  options.sort((a,b)=>a.walkingTransitions-b.walkingTransitions||Number(a.method==='fly')-Number(b.method==='fly'));
  const best=options[0]||null;
  const reasons=[...new Set(result.options.flatMap(x=>x.reasons?.map(r=>r.reason)||[]))].slice(0,8);
  const v={best,reasons};cache.set(id,v);return v;
 }
 // Held-Karp over bounded reviewed candidate legs. Optimize visit count first, then transitions.
 const dp=new Map(),seed={mask:0,last:-1,cost:0,order:[],legs:[]};
 dp.set('0:-1',seed);
 const better=(a,b)=>!b||a.cost<b.cost||a.cost===b.cost&&a.order.join(',')<b.order.join(',');
 for(let mask=0;mask<(1<<n);mask++){
  for(let last=-1;last<n;last++){
   const prev=dp.get(mask+':'+last);if(!prev)continue;
   for(let j=0;j<n;j++){
    if(mask&(1<<j))continue;
    const from=last<0?originId:targets[last].node.id,to=targets[j].node.id,l=leg(from,to,last<0).best;
    if(!l)continue;
    const next={mask:mask|(1<<j),last:j,cost:prev.cost+l.walkingTransitions,order:[...prev.order,j],legs:[...prev.legs,l]};
    const k=next.mask+':'+j;if(better(next,dp.get(k)))dp.set(k,next);
   }
  }
 }
 let best=seed;
 for(const v of dp.values())if(v.order.length>best.order.length||v.order.length===best.order.length&&better(v,best))best=v;
 const visits=(initial?[{...initial,leg:null}]:[]).concat(best.order.map((j,i)=>({...targets[j],leg:best.legs[i]})));
 const skipped=targets.filter((x,i)=>!(best.mask&(1<<i))).map(x=>{
  const from=best.last<0?originId:targets[best.last].node.id,l=leg(from,x.node.id,best.last<0);
  return {...x,reasons:l.reasons.length?l.reasons:['No confirmed continuation in the bounded route search.'],status:'Not included in confirmed trip'};
 });
 return {visits,skipped,walkingTransitions:best.cost,queries,complete:!skipped.length,notice:'Maximizes distinct requested areas, then minimizes recorded walking transitions among discovered legs. No travel-time estimate, tile path, activity completion or new unlock is inferred.'};
}
const api={planMultiStop};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5MultiStop=api;
})(globalThis);
