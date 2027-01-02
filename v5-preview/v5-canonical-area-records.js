/* Shared source-only canonical area identity rules. No browser UI dependencies. */
const V5CanonicalAreaRecords=(()=>{
 'use strict';
 const kinds=Object.freeze({trainers:'trainer',npcs:'npc',items:'collectible'});
 const validId=id=>typeof id==='string'&&id.length>0&&id.length<=200;
 const validArea=r=>r&&validId(r.id)&&typeof r.name==='string'&&r.name.trim()&&['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(r.region);
 const list=(r,k)=>{const rows=r?.[k];return Array.isArray(rows)?rows:[];};
 function idCounts(entries){const m=new Map();for(const x of entries)if(validId(x?.id))m.set(x.id,(m.get(x.id)||0)+1);return m;}
 function areaEntries(r){
  if(!validArea(r)||r.referenceOnly)return [];
  const groups=Object.keys(kinds).map(k=>[k,list(r,k)]),counts=idCounts(groups.flatMap(([,rows])=>rows));
  return groups.flatMap(([k,rows])=>rows.filter(x=>validId(x?.id)&&counts.get(x.id)===1&&typeof x.name==='string'&&x.name.trim()&&!x.identityUnknown&&!x.stageUnresolved&&!x.reportedUnavailable&&!x.derived&&
   (k!=='npcs'||typeof x.source==='string'&&x.source.startsWith('https://'))).map(record=>({kind:k,record})));
 }
 // Re-resolve in the current canonical directory before activating a result.
 // A name, row index, private data, or ambiguous identifier is never enough.
 function parseAreaKey(key){
  if(typeof key!=='string'||key.length>500)return null;
  let a;try{a=JSON.parse(key);}catch{return null;}
  return Array.isArray(a)&&a.length===3&&validId(a[0])&&Object.hasOwn(kinds,a[1])&&validId(a[2])&&JSON.stringify(a)===key?a:null;
 }
 // A resolver is scoped to one synchronous card render or activation.
 // Resolve the trainer first, then reuse its exact area entries for rewards.
 // Never retain this closure across renders or imported-data changes.
 function createAreaRecordResolver(routes){
  const areas=new Map();
  return key=>{
   const a=parseAreaKey(key);if(!a||!Array.isArray(routes))return null;
   if(!areas.has(a[0])){
    const hits=routes.filter(r=>r?.id===a[0]),area=hits[0];
    areas.set(a[0],hits.length===1?{area,entries:new Map(areaEntries(area).map(e=>[JSON.stringify([e.kind,e.record.id]),e]))}:null);
   }
   const hit=areas.get(a[0]),entry=hit?.entries.get(JSON.stringify([a[1],a[2]]));
   return entry?{area:hit.area,...entry}:null;
  };
 }
 function resolveAreaRecords(routes,keys){
  if(!Array.isArray(keys)||!keys.length)return [];
  if(keys.length===1)return [resolveAreaRecord(routes,keys[0])];
  return keys.map(createAreaRecordResolver(routes));
 }
 function resolveAreaRecord(routes,key){
  const a=parseAreaKey(key);if(!Array.isArray(routes)||!a)return null;
  const hits=routes.filter(r=>r?.id===a[0]);if(hits.length!==1)return null;
  const area=hits[0],entry=areaEntries(area).find(x=>x.kind===a[1]&&x.record.id===a[2]);
  return entry?{area,...entry}:null;
 }
 return {kinds,validArea,idCounts,areaEntries,resolveAreaRecord,resolveAreaRecords,createAreaRecordResolver};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5CanonicalAreaRecords;
