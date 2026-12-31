/* Source-listed Sinnoh tree sites. Facts stay in canonical route records;
 * no encounter pool copy, timers, graph edges, objective, or native geometry. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5HoneyTreeReferences=api})(globalThis,function(){
 'use strict';
 const poolId='reference:sinnoh:honey-tree';
 const source='https://forums.pokemmo.com/index.php?/topic/109212-honey-tree-mechanic-and-locations/';
 const timingSource='https://forums.pokemmo.com/index.php?/topic/198462-honey-tree-location-guide/';
 const faq='https://forums.pokemmo.com/index.php?/topic/107222-sinnoh-faqs/&do=findComment&comment=1662462';
 const isPool=r=>r?.id===poolId&&r.region==='Sinnoh'&&r.name==='Honey Tree'&&r.referenceOnly===true;
 const label=s=>typeof s==='string'&&s.trim()===s&&s.length>0&&s.length<=240&&!/[\x00-\x1f\x7f]/.test(s);
 function areaSites(r){
  if(r?.region!=='Sinnoh'||r.referenceOnly===true||!/^sinnoh:[a-z0-9-]+$/.test(r.id)||!label(r.name)||!Array.isArray(r.honeyTrees)||r.honeyTrees.length<1||r.honeyTrees.length>2)return [];
  const seen=new Set(),sectors=new Set(),out=[];
  for(const site of r.honeyTrees){
   if(!site||!/^honey-tree-[a-z0-9-]+$/.test(site.id)||seen.has(site.id)||!label(site.sector)||sectors.has(site.sector)||!label(site.landmark)||!(site.approach===''||label(site.approach))||site.source!==source||site.access!=='unverified')return [];
   seen.add(site.id);sectors.add(site.sector);
   out.push({key:r.id+'|'+site.id,areaId:r.id,areaName:r.name,sector:site.sector,landmark:site.landmark,approach:site.approach,source:site.source,access:site.access,id:site.id});
  }
  return out;
 }
 function directory(routes){
  const list=Array.isArray(routes)?routes:[],byId=new Map(),byName=new Map();
  for(const r of list){
   if(!r?.id||typeof r.name!=='string')continue;
   byId.set(r.id,(byId.get(r.id)||0)+1);
   const k=JSON.stringify([r.region,r.name]);byName.set(k,(byName.get(k)||0)+1);
  }
  return list.flatMap(r=>r?.region==='Sinnoh'&&byId.get(r.id)===1&&byName.get(JSON.stringify([r.region,r.name]))===1?areaSites(r):[]);
 }
 function resolve(routes,key){
  if(typeof key!=='string'||key.length>160)return null;
  const hits=directory(routes).filter(x=>x.key===key);
  return hits.length===1?hits[0]:null;
 }
 function forArea(rows,r){
  if(r?.region!=='Sinnoh'||r.referenceOnly===true)return [];
  return rows.filter(x=>x.areaId===r.id&&x.areaName===r.name);
 }
 // Old Route 218 sketch selection keeps its exact saved ID. All tree
 // references are unpositioned, no matter what extra fields an import has.
 function sketchRows(r){
  return areaSites(r).map(s=>[r.id==='sinnoh:route-218'&&s.id==='honey-tree-land'?'tree':s.id,'Honey Tree · '+s.sector,null,null,[s.landmark,s.approach,'Historical source; exact current location and access unverified.'].filter(Boolean).join(' ')]);
 }
 return {poolId,isPool,source,timingSource,faq,areaSites,directory,resolve,forArea,sketchRows};
});
