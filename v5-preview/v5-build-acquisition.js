(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-path-graph.js'),require('./v5-farm-roles.js'));else root.V5BuildAcquisition=factory(V5PathGraph,root.V5FarmRoles);})(globalThis,function factory(graphApi,roles){
 const norm=x=>typeof x==="string"?x.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
 const itemKey=x=>norm(x).replace(/^tm\s*[-–:]\s*/,"");
 const leads=[["breloom","Shroomish","hoenn:petalburg-woods"],["smeargle","Smeargle","hoenn:artisan-cave"],["banette","Shuppet","hoenn:mt-pyre"],["banette","Banette","hoenn:sky-pillar"]];
 function build(routes,presetId){
  const preset=roles.list().find(r=>r.id===presetId);if(!preset)throw Error("Unknown farming preset");
  const targets=new Set([...preset.moves,preset.held].filter(Boolean).map(x=>itemKey(x.replace(/ \(candidate\)$/i,""))));
  const results=[];
  for(const a of routes){
   const source=a.source?.revision||a.source?.url;if(!source||!a.id)continue;
   for(const i of a.items||[]){if(!targets.has(itemKey(i.name)))continue;
    results.push({id:JSON.stringify([a.id,i.id]),areaId:a.id,region:a.region,area:a.name,target:i.name,kind:"listed-item",location:i.location||"",floor:i.floor||null,note:i.note||"",requires:Array.isArray(i.requires)?[...i.requires]:null,requirementsUnknown:i.requirementsUnknown===true||!Array.isArray(i.requires),source,confirmed:false});
   }
   for(const [p,s,areaId] of leads){if(p===presetId&&areaId===a.id)results.push({id:JSON.stringify([a.id,s]),areaId:a.id,region:a.region,area:a.name,target:s,kind:"encounter-lead",location:"",floor:null,note:"Existing build acquisition lead; verify against current locally imported encounter data.",requires:null,requirementsUnknown:true,source,confirmed:false});}
  }
  return results.sort((a,b)=>a.target.localeCompare(b.target)||a.region.localeCompare(b.region)||a.area.localeCompare(b.area));
 }
 function paths(routes,startId,rows,unlocked=[]){
  const start=routes.find(r=>r.id===startId);if(!start)throw Error("Choose a canonical starting area");
  // The general path graph treats null requirements as empty. Never use those edges as evidence of confirmed access.
  const safe=routes.filter(r=>r.region===start.region).map(r=>({...r,connections:(r.connections||[]).filter(c=>Array.isArray(c.requires)&&c.requirementsUnknown!==true)}));
  const graph=graphApi.graph(safe),startNode=graphApi.key(start.region,start.name),gates=new Set(unlocked.map(norm));
  return rows.map(r=>{
   const missing=(r.requires||[]).filter(x=>!gates.has(norm(x)));let status="other-region",path=[],pathMissing=[];
   if(r.region===start.region){const target=graphApi.key(r.region,r.area);if(graph.nodes.some(n=>n.id===target)){const p=graphApi.find(graph,startNode,target,unlocked,false);status=p.status==="connected"?"listed-path-review":p.status==="gated"?"listed-path-gated":"no-known-gate-path";path=p.steps;pathMissing=p.missing;}else status="no-known-gate-path";}
   return {...r,pathStatus:status,pathMissing,itemMissing:missing,path,confirmed:false,routeEligible:false};
  });
 }
 return {build,paths};
});
