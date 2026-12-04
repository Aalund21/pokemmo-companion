/* National-name fallback and sourced encounter hints. No private game export redistribution. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5StarterDex=api})(globalThis,function(){
'use strict';
const norm=v=>String(v??'').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/♀/g,'female').replace(/♂/g,'male').replace(/[^a-z0-9]/g,'');
const wiki='https://pokemmo.shoutwiki.com/wiki/Pok%C3%A9dex';
const gen=id=>id<=151?1:id<=251?2:id<=386?3:id<=493?4:5;
function sourceURL(name){return 'https://pokemmo.shoutwiki.com/w/index.php?title=Special%3ASearch&search='+encodeURIComponent(name.replace(/’/g,"'"));}
function build(names,imports,routes){
 if(!Array.isArray(names)||names.length!==649||names.some(n=>typeof n!=='string'||!n.trim())||new Set(names.map(norm)).size!==649)throw Error('National reference must contain 649 unique identities');
 const byId=new Map(),byName=new Map(),hints=new Map(),index=new Map();
 for(const p of Array.isArray(imports)?imports:[]){const k=norm(p?.name),a=byName.get(k)||[];a.push(p);byName.set(k,a);const b=byId.get(p?.id)||[];b.push(p);byId.set(p?.id,b)}
 // Only explicitly named sector records are usable; aggregate row counts are not species evidence.
 for(const r of Array.isArray(routes)?routes:[])for(const sector of r.encounterSectors||[])for(const x of sector.lure||[]){
  if(typeof x.species!=='string'||!x.species.trim())continue;
  const k=norm(x.species),a=hints.get(k)||[];
  a.push({routeId:r.id,region:r.region,area:r.name,sector:sector.name,method:x.method??null,level:x.level??null,condition:'Lure encounter; exact lure type not established',source:r.source?.revision||r.source?.url||null});hints.set(k,a);
 }
 for(const [i,name] of names.entries()){
  const id=i+1,k=norm(name),matches=byName.get(k)||[],p=matches.length===1&&byId.get(matches[0].id)?.length===1?matches[0]:null;
  // The national number is not presumed to be the game's internal form ID.
  index.set(id,{id,name,generation:gen(id),imported:p,sourceURL:sourceURL(name),hints:hints.get(k)||[],locations:Array.isArray(p?.locations)?p.locations:[],obtainable:typeof p?.obtainable==='boolean'?p.obtainable:null});
 }
 return index;
}
function search(index,{query='',generation='all',region='',method='',evidence='all'}={}){
 const q=String(query).trim(),numeric=/^#?\d+$/.test(q),key=norm(q);
 return [...index.values()].filter(p=>{
  if(generation!=='all'&&p.generation!==Number(generation))return false;
  if(q&&(numeric?p.id!==Number(q.replace(/^#/,'')):!norm(p.name).includes(key)))return false;
  if(evidence==='imported'&&!p.imported||evidence==='unresolved'&&(p.locations.length||p.hints.length)||evidence==='local'&&!(p.locations.length||p.hints.length))return false;
  if(region||method){const rows=[...p.locations.map(l=>({region:l.region_name,method:l.type})),...p.hints];if(!rows.some(l=>(!region||norm(l.region)===norm(region))&&(!method||norm(l.method).includes(norm(method)))))return false}
  return true;
 });
}
// Imported directed relationships only. Never infer a national ID, form, or breeding outcome.
function evolutionAcquisition(target,all,owned,dex={},options={},guard=null){
 const result={status:'unresolved',paths:[],roots:[],ownedSnapshot:Array.isArray(owned),truncated:false};
 if(!target||!Array.isArray(all)||all.length>20000)return result;
 const byId=new Map(),duplicates=new Set(),byName=new Map();
 for(const p of all){if(!Number.isInteger(p?.id)||p.id<=0||typeof p.name!=='string'||!p.name.trim())continue;if(byId.has(p.id))duplicates.add(p.id);else byId.set(p.id,p);const k=norm(p.name);byName.set(k,(byName.get(k)||0)+1);}
 const unique=p=>p&&byId.get(p.id)===p&&!duplicates.has(p.id)&&byName.get(norm(p.name))===1;
 if(!unique(target))return result;
 const incoming=new Map();
 for(const p of byId.values())if(unique(p))for(const e of Array.isArray(p.evolutions)?p.evolutions:[]){
  const to=byId.get(e?.id);if(!unique(to)||p.id===to.id||e.name&&norm(e.name)!==norm(to.name))continue;
  const k=JSON.stringify([p.id,to.id]),m=incoming.get(to.id)||new Map(),row=m.get(k)||{from:p.id,to:to.id,fromName:p.name,toName:to.name,methods:[]};
  const method={id:e.id,type:typeof e.type==='string'?e.type:null,val:['string','number'].includes(typeof e.val)?e.val:null,item_name:typeof e.item_name==='string'?e.item_name:null};
  if(!row.methods.some(x=>JSON.stringify(x)===JSON.stringify(method)))row.methods.push(method);
  m.set(k,row);incoming.set(to.id,m);
 }
 const seen=new Set(),records=Array.isArray(owned)&&owned.length<=100000?owned:[],ids=new Set(),dup=new Set();
 for(const p of records){if(typeof p?.object_id!=='string'||!p.object_id)continue;if(ids.has(p.object_id))dup.add(p.object_id);ids.add(p.object_id);}
 const consumed=new Set(options.consumedIds||[]),reserved=new Set(options.reservedIds||[]),protectedIds=new Set(options.protectedIds||[]),byOwned=new Map();
 for(const p of records){const ref=byId.get(p?.species_id);if(!unique(ref)||typeof p.object_id!=='string'||!p.object_id||dup.has(p.object_id)||consumed.has(p.object_id)||!['party','pc'].includes(p.location)||p.form_id!==0||norm(p.species_name)!==norm(ref.name))continue;
  const protectedRecord=reserved.has(p.object_id)||protectedIds.has(p.object_id)||p.shiny===true||p.secret_shiny===true||p.alpha===true||p.hidden_ability===true||p.location==='party'||p.locations?.includes('party')||p.capture_data?.fateful_encounter===true||p.ribbons?.length>0||p.particles?.length>0;
  const a=byOwned.get(ref.id)||[];a.push({level:Number.isInteger(p.level)?p.level:null,location:p.location,protected:!!protectedRecord});byOwned.set(ref.id,a);
 }
 const guards=guard?.list?.()||[],queue=[{id:target.id,steps:[],visited:[target.id]}],roots=new Set();
 for(let i=0;i<queue.length;i++){
  const node=queue[i],p=byId.get(node.id),edges=[...(incoming.get(node.id)?.values()||[])];
  if(!edges.length)roots.add(node.id);
  if(node.steps.length){
   const key=JSON.stringify(node.steps.map(s=>[s.from,s.to]));if(!seen.has(key)){seen.add(key);const candidates=byOwned.get(p.id)||[],warnings=node.steps.flatMap(s=>guards.filter(g=>norm(g.from)===norm(s.fromName)&&norm(g.to)===norm(s.toName)));
    result.paths.push({id:p.id,name:p.name,steps:node.steps,owned:candidates.slice(0,20),ownedCount:candidates.length,protectedCount:candidates.filter(x=>x.protected).length,ot:dex?.[p.id]?.ot===true,locations:Array.isArray(p.locations)?p.locations.filter(l=>l?.location_name_full||l?.location_name).length:0,warnings});}
  }
  for(const e of edges){if(node.visited.includes(e.from)){result.truncated=true;continue;}if(queue.length>=256||node.steps.length>=12){result.truncated=true;continue;}queue.push({id:e.from,steps:[e,...node.steps],visited:[...node.visited,e.from]});}
 }
 result.roots=[...roots].map(id=>{const p=byId.get(id),groups=Array.isArray(p.egg_groups)?p.egg_groups.filter(g=>typeof g==='string'&&g.trim()):[];return {id,name:p.name,groups,review:groups.length&&!groups.some(g=>['cannotbreed','ditto','undiscovered'].includes(norm(g)))?'preview-required':'special-case-or-unknown'};});
 result.paths.sort((a,b)=>Number(b.ownedCount>0)-Number(a.ownedCount>0)||a.steps.length-b.steps.length||a.name.localeCompare(b.name));result.status='reference-only';return result;
}
function coverage(index){const rows=[...index.values()];return {national:rows.length,imported:rows.filter(x=>x.imported).length,namedEncounters:rows.filter(x=>x.locations.some(l=>l.location_name_full||l.location_name)||x.hints.length).length,withoutLocalLocations:rows.filter(x=>!x.locations.some(l=>l.location_name_full||l.location_name)&&!x.hints.length).length}}
return {build,search,coverage,sourceURL,wiki,norm,evolutionAcquisition};
});