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
function coverage(index){const rows=[...index.values()];return {national:rows.length,imported:rows.filter(x=>x.imported).length,namedEncounters:rows.filter(x=>x.locations.some(l=>l.location_name_full||l.location_name)||x.hints.length).length,withoutLocalLocations:rows.filter(x=>!x.locations.some(l=>l.location_name_full||l.location_name)&&!x.hints.length).length}}
return {build,search,coverage,sourceURL,wiki,norm};
});