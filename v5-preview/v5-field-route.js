(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5FieldRoute=factory();})(globalThis,function adapterFactory(){
 function prepare(input,{healers,routes,graphApi,scope,patch,resource,reviews=[]}={}){
  if(input.healing?.mode!=="field")return {input,diagnostics:[]};
  if(!healers||typeof healers.list!=="function"||typeof healers.assess!=="function"||!graphApi||!Array.isArray(routes)||!Array.isArray(reviews))throw Error("Field-healer reference module and reviewed records required");
  if(typeof scope!=="string"||!scope.trim()||typeof patch!=="string"||!patch.trim()||!["hp","pp","status","revive"].includes(resource))throw Error("Explicit character scope, patch and recovery resource required");
  const reviewMap=new Map();for(const v of reviews){if(!v?.healerId||reviewMap.has(v.healerId))throw Error("Duplicate or invalid healer review");reviewMap.set(v.healerId,v);}
  const areas=new Map(routes.map(a=>[a.id,a])),nodes=new Set(input.graph.nodes.map(n=>n.id)),fieldStops=[],diagnostics=[];
  for(const row of healers.list()){
   const check=reviewMap.get(row.id),area=areas.get(row.areaId),node=area?graphApi.key(area.region,area.name):null;
   let status=healers.assess(row,{policy:"include-reviewed-field",scope,patch,resource,check});
   if(status==="eligible"&&(!node||!nodes.has(node)))status="outside-graph";
   if(status==="eligible"&&(!Number.isFinite(check.seconds)||check.seconds<0||check.seconds>1e9||!Number.isFinite(check.cost)||check.cost<0||check.cost>1e9||check.fullRestoreOfResource!==true))status="missing-measurement";
   if(status==="eligible")fieldStops.push({id:row.id,label:row.label,node,reviewed:true,seconds:check.seconds,cost:check.cost});
   diagnostics.push({id:row.id,areaId:row.areaId,label:row.label,status});
  }
  return {input:{...input,healing:{...input.healing,fieldStops}},diagnostics};
 }
 function optimize(input,deps,routeApi){const p=prepare(input,deps);if(p.input.healing.mode==="field"&&!p.input.healing.fieldStops.length&&!(p.input.healing.centers||[]).length)return {result:null,diagnostics:p.diagnostics,reason:"No reviewed healing stops available"};return {result:routeApi.optimize(p.input),diagnostics:p.diagnostics};}
 return {prepare,optimize};
});
