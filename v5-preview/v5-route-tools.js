/* Route data validation and exact-name item acquisition index. */
const V5RouteTools=(function routeTools(){
const norm=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
function validate(routes){const ids=new Set();for(const r of routes){if(ids.has(r.id)||!r.region||!r.name||!r.source?.url||!r.source?.licenseUrl)throw Error('Invalid route');ids.add(r.id);for(const kind of ['items','trainers']){const seen=new Set();for(const x of r[kind]){if(seen.has(x.id)||!x.name)throw Error('Duplicate checkpoint');seen.add(x.id);if(kind==='items'&&x.quantity!==null&&(!Number.isInteger(x.quantity)||x.quantity<1))throw Error('Invalid quantity');if(kind==='trainers'&&x.listedReward!==null&&(!Number.isInteger(x.listedReward)||x.listedReward<0))throw Error('Invalid reward')}}}return routes}
function acquisition(routes,itemName){return routes.flatMap(r=>r.items.filter(x=>norm(x.name)===norm(itemName)).map(x=>({route:r,item:x})))}
function summary(routes,checks){let out={items:0,trainers:0,itemsDone:0,trainersDone:0};for(const r of routes)for(const k of ['items','trainers'])for(const x of r[k]){out[k]++;if(checks[JSON.stringify([r.id,k,x.id])]===true)out[k+'Done']++}return out}
function connections(routes){
 const areaKey=(region,name)=>JSON.stringify([String(region),norm(name)]),byArea=new Map(),edges=[],missing=new Map(),byId=new Map(routes.map(r=>[r.id,r]));
 for(const r of routes){const k=areaKey(r.region,r.name),a=byArea.get(k)||[];a.push(r);byArea.set(k,a)}
 for(const r of routes)for(const c of r.connections||[]){
  const region=c.region||r.region,key=areaKey(region,c.name),targets=byArea.get(key)||[],target=targets.length===1?targets[0]:null;
  const edge={from:r.id,to:target?.id??null,region,name:c.name,direction:c.direction||'Unknown',requires:Array.isArray(c.requires)?[...new Set(c.requires)]:null,source:r.source?.revision||r.source?.url||null,status:target?'Source-listed':targets.length?'Ambiguous destination':'Destination not in library'};
  edges.push(edge);if(!target){const gap=missing.get(key)||{region,name:c.name,status:edge.status,from:[]};gap.from.push({id:r.id,name:r.name,direction:edge.direction});missing.set(key,gap)}
 }
 return {byId,edges,missing:[...missing.values()].sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name))};
}
function referencePath(routes,from,to,{available=null}={}){
 const g=connections(routes);if(!g.byId.has(from)||!g.byId.has(to))throw Error('Choose sourced start and destination areas');
 if(available!==null&&!Array.isArray(available))throw Error('Invalid field access selection');
 const access=available===null?null:new Set(available),adj=new Map();
 for(const e of g.edges){if(!e.to||access&&(e.requires===null||e.requires.some(x=>!access.has(x))))continue;const a=adj.get(e.from)||[];a.push(e);adj.set(e.from,a)}
 const seen=new Set([from]),queue=[{id:from,steps:[]}];
 for(let i=0;i<queue.length;i++){const cur=queue[i];if(cur.id===to)return {status:'Source-listed chain',steps:cur.steps,required:[...new Set(cur.steps.flatMap(e=>e.requires||[]))],unknownRequirements:cur.steps.some(e=>e.requires===null)};for(const e of adj.get(cur.id)||[]){if(seen.has(e.to))continue;seen.add(e.to);queue.push({id:e.to,steps:[...cur.steps,e]})}}
 return {status:'No sourced chain',steps:[],required:[],unknownRequirements:false};
}
return {validate,acquisition,summary,connections,referencePath};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5RouteTools;
