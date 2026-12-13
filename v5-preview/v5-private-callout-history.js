/* Browser-local historical Alpha/Swarm callouts. Nothing fetched, uploaded or rendered. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5PrivateCalloutHistory=api;
})(globalThis,function(){
 'use strict';
 const FORMAT='pokemmo-private-callout-history-v1',DB='pokemmo-private-callouts-v1',STORE='profiles',LIMIT=25000;
 const SOURCES=Object.freeze({alpha:'https://alpha.pokemmotools.org/history',swarm:'https://alpha.pokemmotools.org/swarm-history'});
 const REGION=['Kanto','Johto','Hoenn','Sinnoh','Unova'],BASIS=['provider-approved-export','provider-approved-private-use'];
 const fail=message=>{throw new Error(message)}, norm=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 const exact=(v,keys,optional=[])=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&keys.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>keys.includes(k)||optional.includes(k));
 const rules=/^[\p{L}\p{N}\p{M} .,'’()/&:+\-\u2640\u2642]+$/u;
 function label(s,max){
  if(typeof s!=='string'||s.length>max||!s.trim()||!rules.test(s))fail('Invalid species or area label');
  return s.trim().replace(/ +/g,' ');
 }
 function timestamp(value){
  // Require a canonical UTC timestamp. The source display zone is not assumed.
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(value))fail('Require explicit UTC callout time');
  const d=new Date(value);
  if(!Number.isFinite(+d)||d.toISOString()!==value||+d<0)fail('Invalid callout time');
  return value;
 }
 function packet(raw,now=Date.now()){
  if(!exact(raw,['format','kind','source','basis','rows'])||raw.format!==FORMAT||!Object.hasOwn(SOURCES,raw.kind)||raw.source!==SOURCES[raw.kind]||!BASIS.includes(raw.basis)||!Array.isArray(raw.rows)||raw.rows.length>LIMIT)fail('Require a reviewed private source packet');
  return raw.rows.map(r=>{
   if(!exact(r,['reportedAt','species','region','area'],['subzone'])||!REGION.includes(r.region))fail('Invalid callout fields');
   const reportedAt=timestamp(r.reportedAt);if(!Number.isFinite(now)||Date.parse(reportedAt)>now)fail('Callout time cannot be in the future');
   return {kind:raw.kind,source:raw.source,basis:raw.basis,reportedAt,
     species:label(r.species,60),region:r.region,area:label(r.area,140),subzone:r.subzone===undefined||r.subzone===''?'':label(r.subzone,140)};
  });
 }
 const rowKey=r=>JSON.stringify([r.source,r.kind,r.reportedAt,norm(r.species),r.region,norm(r.area),norm(r.subzone)]);
 // Keep the largest number of extra identical rows observed in one input batch.
 // Replays and overlapping snapshots cannot accumulate copies.
 const copies=r=>Number.isSafeInteger(r.duplicateCopies)&&r.duplicateCopies>0&&r.duplicateCopies<LIMIT?r.duplicateCopies:0;
 function merge(existing,incoming){
  const map=new Map(),batch=new Map();for(const r of existing)map.set(rowKey(r),r);
  for(const r of incoming){const k=rowKey(r),g=batch.get(k);if(g)g.n++;else batch.set(k,{r,n:1})}
  let added=0,duplicateCopiesAdded=0;
  for(const [k,{r,n}] of batch){
   const prior=map.get(k),old=prior?copies(prior):0,extra=Math.max(old,n-1);
   if(!prior)added++;
   if(!prior||extra>old)map.set(k,{...(prior||r),duplicateCopies:extra});
   duplicateCopiesAdded+=extra-old;
  }
  if(map.size>LIMIT)fail('Private archive capacity reached');
  return {rows:[...map.values()].sort((a,b)=>a.reportedAt.localeCompare(b.reportedAt)||rowKey(a).localeCompare(rowKey(b))),added,duplicates:incoming.length-added,duplicateCopiesAdded};
 }
 function summarize(rows,routes=[]){
  const a=new Map(),known=new Map(),counts={alpha:0,swarm:0};
  for(const route of routes){
   if(!REGION.includes(route?.region)||typeof route.id!=='string'||!route.id||!norm(route.name))continue;
   const k=JSON.stringify([route.region,norm(route.name)]),options=known.get(k)||[];options.push(route.id);known.set(k,options);
  }
  for(const r of rows){
   const k=JSON.stringify([r.kind,norm(r.species),r.region,norm(r.area),norm(r.subzone)]);
   const list=known.get(JSON.stringify([r.region,norm(r.subzone||r.area)]))||[];
   const g=a.get(k)||{kind:r.kind,species:r.species,region:r.region,listedArea:r.area,listedSubzone:r.subzone,source:r.source,
     reportCount:0,duplicateCopies:0,earliest:null,latest:null,mapReferenceAreaId:list.length===1?list[0]:null,
     areaMatch:list.length===1?'exact-reference-area':list.length?'ambiguous-area':'unmatched-area',
     current:false,verifiedSpawnTile:false,routingEligible:false};
   g.reportCount++;g.duplicateCopies+=copies(r);counts[r.kind]++;
   if(g.earliest===null||r.reportedAt<g.earliest)g.earliest=r.reportedAt;
   if(g.latest===null||r.reportedAt>g.latest)g.latest=r.reportedAt;
   a.set(k,g);
  }
  return {counts,units:'distinct recorded callouts, not verified spawns',groups:[...a.values()]};
 }
 // Validate persisted data before any read or write; do not silently replace corrupt history.
 function validateArchive(rows){
  if(!Array.isArray(rows)||rows.length>LIMIT)fail('Invalid local archive');
  const seen=new Set();
  for(const r of rows){
   if(!exact(r,['kind','source','basis','reportedAt','species','region','area','subzone'],['duplicateCopies'])||!Object.hasOwn(SOURCES,r.kind)||r.source!==SOURCES[r.kind]||!BASIS.includes(r.basis)||!REGION.includes(r.region))fail('Invalid local archive record');
   timestamp(r.reportedAt);
   if(label(r.species,60)!==r.species||label(r.area,140)!==r.area||(r.subzone!==''&&label(r.subzone,140)!==r.subzone))fail('Invalid local archive label');
   if(Object.hasOwn(r,'duplicateCopies')&&(!Number.isSafeInteger(r.duplicateCopies)||r.duplicateCopies<0||r.duplicateCopies>=LIMIT))fail('Invalid local archive copy count');
   const k=rowKey(r);if(seen.has(k))fail('Duplicate local archive record');seen.add(k);
  }
  return rows;
 }
 function profileKey(key){
  if(typeof key!=='string'||!/^[a-zA-Z0-9_-]{16,128}$/.test(key))fail('An opaque local profile ID is required');
  return key;
 }
 function open(dbFactory){
  return new Promise((resolve,reject)=>{
   if(!dbFactory)return reject(new Error('Private browser storage unavailable'));
   const q=dbFactory.open(DB,1);let blocked=false;
   q.onupgradeneeded=()=>{if(!q.result.objectStoreNames.contains(STORE))q.result.createObjectStore(STORE)};
   q.onblocked=()=>{blocked=true;reject(new Error('Private browser storage is blocked'))};
   q.onerror=()=>reject(q.error||new Error('Private browser storage failed'));
   q.onsuccess=()=>{if(blocked){q.result.close();return}q.result.onversionchange=()=>q.result.close();resolve(q.result)};
  });
 }
 async function access(dbFactory,key,mode,fn){
  const p=profileKey(key),db=await open(dbFactory);
  try{return await new Promise((resolve,reject)=>{
   const tx=db.transaction(STORE,mode),s=tx.objectStore(STORE),q=s.get(p);let result,reason;
   q.onsuccess=()=>{try{const rows=validateArchive(q.result===undefined?[]:q.result);result=fn(rows,s,p)}catch(e){reason=e;tx.abort()}};
   tx.oncomplete=()=>resolve(result);
   tx.onabort=()=>reject(reason||tx.error||new Error('Private callout transaction failed'));
   tx.onerror=()=>reject(reason||tx.error||new Error('Private callout transaction failed'));
  })}finally{db.close()}
 }
 async function importPacket(dbFactory,key,value,{approved=false}={}){
  // Authorization is checked by the caller outside this module, not by the file.
  if(approved!==true)fail('Explicit review is required before retaining history');
  const incoming=packet(value);
  return access(dbFactory,key,'readwrite',(old,s,p)=>{
   const next=merge(old,incoming);if(next.added||next.duplicateCopiesAdded)s.put(next.rows,p);
   return {total:next.rows.length,added:next.added,duplicates:next.duplicates,duplicateCopiesAdded:next.duplicateCopiesAdded};
  });
 }
 const statistics=(dbFactory,key,routes)=>access(dbFactory,key,'readonly',rows=>summarize(rows,routes));
 async function clear(dbFactory,key,{confirmed=false}={}){
  if(confirmed!==true)fail('Confirm clearing the local callout archive');
  return access(dbFactory,key,'readwrite',(rows,s,p)=>{s.delete(p);return {removed:rows.length}});
 }
 return {FORMAT,LIMIT,SOURCES,packet,merge,summarize,validateArchive,importPacket,statistics,clear};
});
