/* Shared source-only canonical area identity rules. No browser UI dependencies. */
const V5CanonicalAreaRecords=(()=>{
 'use strict';
 const kinds=Object.freeze({trainers:'trainer',npcs:'npc',items:'collectible'});
 const validId=id=>typeof id==='string'&&id.length>0&&id.length<=200;
 const validArea=r=>r&&validId(r.id)&&typeof r.name==='string'&&r.name.trim()&&['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(r.region);
 const list=(r,k)=>Array.isArray(r?.[k])?r[k]:[];
 function idCounts(entries){const m=new Map();for(const x of entries)if(validId(x?.id))m.set(x.id,(m.get(x.id)||0)+1);return m;}
 function areaEntries(r){
  if(!validArea(r)||r.referenceOnly)return [];
  const keys=Object.keys(kinds),counts=idCounts(keys.flatMap(k=>list(r,k)));
  return keys.flatMap(k=>list(r,k).filter(x=>validId(x?.id)&&counts.get(x.id)===1&&typeof x.name==='string'&&x.name.trim()&&!x.identityUnknown&&!x.stageUnresolved&&!x.reportedUnavailable&&!x.derived&&
   (k!=='npcs'||typeof x.source==='string'&&x.source.startsWith('https://'))).map(record=>({kind:k,record})));
 }
 // Re-resolve in the current canonical directory before activating a result.
 // A name, row index, private data, or ambiguous identifier is never enough.
 function resolveAreaRecord(routes,key){
  if(!Array.isArray(routes)||typeof key!=='string'||key.length>500)return null;
  let a;try{a=JSON.parse(key);}catch{return null;}
  if(!Array.isArray(a)||a.length!==3||!validId(a[0])||!Object.hasOwn(kinds,a[1])||!validId(a[2])||JSON.stringify(a)!==key)return null;
  const hits=routes.filter(r=>r?.id===a[0]);if(hits.length!==1)return null;
  const area=hits[0],entry=areaEntries(area).find(x=>x.kind===a[1]&&x.record.id===a[2]);
  return entry?{area,...entry}:null;
 }
 return {kinds,validArea,idCounts,areaEntries,resolveAreaRecord};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5CanonicalAreaRecords;
