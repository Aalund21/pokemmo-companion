(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-path-graph.js'),require('./v5-drop-route.js'));else root.V5DropRouteBridge=factory(V5PathGraph,root.V5DropRoute);})(globalThis,function bridgeFactory(graphApi,routeApi){
 function regional(routes,region){
   if(!["Kanto","Johto","Hoenn","Sinnoh","Unova"].includes(region))throw Error("Choose one region");
   const rows=routes.filter(r=>r.region===region),counts=new Map();
   for(const r of rows){const k=graphApi.key(r.region,r.name);counts.set(k,(counts.get(k)||0)+1);}
   const canonical=new Set([...counts].filter(([,n])=>n===1).map(([k])=>k));
   const safe=rows.filter(r=>canonical.has(graphApi.key(region,r.name))).map(r=>({...r,connections:(r.connections||[]).filter(c=>c.referenceOnly!==true&&Array.isArray(c.requires)&&c.requirementsUnknown!==true&&c.requires.length<=20&&c.requires.every(x=>typeof x==="string"&&x.trim()&&x.trim().length<=80)&&typeof c.name==="string"&&c.name.trim()&&c.name.trim().length<=120&&canonical.has(graphApi.key(region,c.name))&&graphApi.key(region,c.name)!==graphApi.key(region,r.name))}));
   const g=graphApi.graph(safe);
   return {nodes:g.nodes,edges:g.edges.filter(e=>e.authority==="reviewed"),sites:g.nodes};
 }
 function diagnostics(graph,start,targets,timings,unlocked){
   const timed=new Set(timings.map(t=>t.key)),g={nodes:graph.nodes,edges:graph.edges.filter(e=>timed.has(routeApi.edgeKey(e)))};
   return targets.map(to=>{
    const path=graphApi.find(graph,start,to,unlocked,false),known=graphApi.find(g,start,to,unlocked,false);
    return {to,status:known.status==="connected"?"timed":path.status==="connected"?"missing-timing":path.status,missing:path.missing,untimed:path.status==="connected"?path.steps.filter(e=>!timed.has(routeApi.edgeKey(e))).map(e=>({key:routeApi.edgeKey(e),from:e.from,to:e.to,direction:e.direction})):[]};
   });
 }
 return {regional,diagnostics};
});
