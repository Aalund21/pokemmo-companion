(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-path-graph.js'),require('./v5-farm-roles.js'));else root.V5BuildAcquisition=factory(V5PathGraph,root.V5FarmRoles);})(globalThis,function factory(graphApi,roles){
 const norm=x=>typeof x==="string"?x.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
 const itemKey=x=>norm(x).replace(/^tm\s*[-–:]\s*/,"");
 const knownRequirements=x=>Array.isArray(x.requires)&&x.requires.every(v=>typeof v==="string"&&norm(v)&&v.trim().length<=80)&&x.requires.length<=20&&x.requirementsUnknown!==true;
 const sourceOf=a=>a.source?.revision||a.source?.url;
 const validSource=x=>typeof x==="string"&&/^https:\/\//i.test(x)&&x.length<=500;
 const leads=[["breloom","Shroomish","hoenn:petalburg-woods"],["smeargle","Smeargle","hoenn:artisan-cave"],["banette","Shuppet","hoenn:mt-pyre"],["banette","Banette","hoenn:sky-pillar"]];
 function build(routes,presetId){
  const preset=roles.list().find(r=>r.id===presetId);if(!preset)throw Error("Unknown farming preset");
  const targets=new Set([...preset.moves,preset.held].filter(Boolean).map(x=>itemKey(x.replace(/ \(candidate\)$/i,""))));
  const results=[];
  for(const a of routes){
   const source=sourceOf(a);if(!validSource(source)||!a.id)continue;
   for(const i of a.items||[]){if(i.identityUnknown===true||!i.id||!targets.has(itemKey(i.name)))continue;
    results.push({id:JSON.stringify([a.id,i.id]),areaId:a.id,region:a.region,area:a.name,target:i.name,kind:"listed-item",location:i.location||"",floor:i.floor||null,note:i.note||"",requires:knownRequirements(i)?[...i.requires]:null,requirementsUnknown:!knownRequirements(i),source,confirmed:false});
   }
   for(const [p,s,areaId] of leads){if(p===(preset.evolutionPreset||presetId)&&areaId===a.id)results.push({id:JSON.stringify([a.id,s]),areaId:a.id,region:a.region,area:a.name,target:s,kind:"encounter-lead",location:"",floor:null,note:"Existing build acquisition lead; verify against current locally imported encounter data.",requires:null,requirementsUnknown:true,source,confirmed:false});}
  }
  return results.sort((a,b)=>a.target.localeCompare(b.target)||a.region.localeCompare(b.region)||a.area.localeCompare(b.area));
 }
 function paths(routes,startId,rows,unlocked=[]){
  if(!Array.isArray(routes)||!Array.isArray(rows)||!Array.isArray(unlocked)||unlocked.some(x=>typeof x!=="string"||!norm(x)||x.trim().length>120))throw Error("Invalid acquisition context");
  const starts=routes.filter(r=>r.id===startId);if(starts.length!==1)throw Error("Choose a unique canonical starting area");
  const start=starts[0],regional=routes.filter(r=>r.region===start.region),byName=new Map(),byId=new Map();
  for(const a of regional){const k=norm(a.name);if(!k||!a.id)continue;byName.set(k,[...(byName.get(k)||[]),a]);byId.set(a.id,[...(byId.get(a.id)||[]),a]);}
  const unique=a=>byName.get(norm(a.name))?.length===1&&byId.get(a.id)?.length===1;
  const startUnique=unique(start);
  // The name-based graph must not silently merge distinct area IDs or create phantom intermediate areas.
  const safe=regional.filter(unique).map(r=>({...r,connections:validSource(sourceOf(r))?(r.connections||[]).filter(c=>c.referenceOnly!==true&&knownRequirements(c)&&norm(c.name)!==norm(r.name)&&byName.get(norm(c.name))?.length===1&&unique(byName.get(norm(c.name))[0])):[]}));
  const graph=graphApi.graph(safe),startNode=graphApi.key(start.region,start.name),gates=new Set(unlocked.map(norm));
  const results=rows.map(r=>{
   const itemKnown=knownRequirements(r),missing=(Array.isArray(r.requires)?r.requires:[]).filter(x=>typeof x==="string"&&norm(x)&&!gates.has(norm(x)));
   const itemStatus=missing.length?"listed-item-gated":itemKnown?"listed-item-gates-met":"item-requirements-unknown";
   let status="other-region",path=[],pathMissing=[];
   if(r.region===start.region){
    const targets=byId.get(r.areaId)||[],target=targets[0];
    if(!startUnique||targets.length!==1||!unique(target)||norm(target.name)!==norm(r.area))status="canonical-area-unresolved";
    else {const p=graphApi.find(graph,startNode,graphApi.key(target.region,target.name),unlocked,false);status=p.status==="connected"?"listed-path-review":p.status==="gated"?"listed-path-gated":"no-known-gate-path";path=p.steps;pathMissing=p.missing;}
   }
   const priority=status==="listed-path-review"&&itemStatus==="listed-item-gates-met"?0:status==="listed-path-review"&&itemStatus==="item-requirements-unknown"?1:status==="listed-path-review"||status==="listed-path-gated"?2:status==="other-region"?4:3;
   return {...r,pathStatus:status,pathMissing,itemMissing:missing,itemStatus,priority,path,confirmed:false,routeEligible:false};
  });
  return results.sort((a,b)=>a.priority-b.priority||a.path.length-b.path.length);
 }
 return {build,paths};
});
