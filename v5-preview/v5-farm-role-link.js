(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-farm-roles.js'));else root.V5FarmRoleLink=factory(root.V5FarmRoles);})(globalThis,function factory(roles){
 const mapping={held:["held"],rockHeld:["held"],pickup:["pickup","money"],trainerPickup:["pickup"],rockDirect:[],headbutt:[],phenomenon:[],raid:[],event:[],repeatable:[],other:[]};
 const normalize=x=>typeof x==="string"?x.trim().toLowerCase().replace(/\s+/g," "):"";
 const valid=x=>typeof x==="string"&&x.trim()&&x.length<=200;
 function suggest(row){
  if(!row||!valid(row.method))throw Error("Choose a catalog reference");
  const kinds=mapping[row.method]??[];
  const candidates=roles.list().filter(r=>kinds.includes(r.role)).map(r=>({...r,reason:"Role matches acquisition method; target compatibility and character access unverified."}));
  return {method:row.method,region:row.region??null,area:row.area??null,item:row.item??null,species:row.species||null,status:candidates.length?"role-candidates":"no-specific-build",candidates,routeEligible:false};
 }
 function context(x){
  if(!x||![x.region,x.areaId,x.target,x.method,x.patch,x.conditions,x.unit].every(valid))throw Error("Exact location, target, method, patch, conditions and measurement unit required");
  if(!["battle","pokemon","ev","catch","money"].includes(x.unit))throw Error("Unsupported comparison unit");
  return JSON.stringify([x.region,x.areaId,x.target,x.method,x.patch,x.conditions,x.unit].map(normalize));
 }
 function compare(records,query){
  const key=context(query);if(!Array.isArray(records)||records.length>1000)throw Error("Invalid comparison records");
  const seen=new Set(),result=[];
  for(const r of records){if(!valid(r.id)||seen.has(r.id))throw Error("Duplicate or missing session identity");seen.add(r.id);if(context(r.context)!==key)continue;if(!valid(r.label))throw Error("Configuration label required");
   const m=roles.measure(r.measurements),metric={battle:m.battlesPerHour,pokemon:m.individualsPerHour,ev:m.evPerHour,catch:m.catchesPerHour,money:m.netPerHour}[query.unit];
   result.push({id:r.id,label:r.label,metric,measurements:m});
  }
  return result.sort((a,b)=>(a.metric===null)-(b.metric===null)||(b.metric??0)-(a.metric??0)||a.label.localeCompare(b.label));
 }
 return {suggest,compare};
});
