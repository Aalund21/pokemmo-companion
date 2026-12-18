'use strict';
/* Browser IndexedDB atlas adapter. Existing database, schema and byte-backed records are unchanged. */
const V5AtlasLocalStorage=function({A,getIndexedDB,isCurrent}){
const open=()=>new Promise((res,rej)=>{let r=getIndexedDB().open('mmo-atlas-v5-preview',1);r.onupgradeneeded=()=>{let s=r.result.createObjectStore('maps',{keyPath:'id'});s.createIndex('owner','owner')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
// IndexedDB Blob/File serialization can fail on WebKit, particularly ephemeral stores.
// Keep legacy Blob records readable; new writes store bytes and MIME, hydrated only in memory.
const atlasImageBytes=new WeakMap();
async function prepareAtlasBlob(blob){
 if(!(blob instanceof Blob)||!['image/png','image/jpeg','image/webp'].includes(blob.type)||!blob.size||blob.size>20*1024*1024)throw Error('Invalid local atlas image');
 if(!atlasImageBytes.has(blob))atlasImageBytes.set(blob,await blob.arrayBuffer());
 return blob;
}
function hydrateAtlasRecord(row){
 if(row?.blob instanceof Blob)return row;
 if(!(row?.imageBytesV1 instanceof ArrayBuffer)||!row.imageBytesV1.byteLength||row.imageBytesV1.byteLength>20*1024*1024||!['image/png','image/jpeg','image/webp'].includes(row.imageMimeV1))throw Error('Invalid stored atlas image');
 const {imageBytesV1,imageMimeV1,...rest}=row,blob=new Blob([imageBytesV1],{type:imageMimeV1});
 atlasImageBytes.set(blob,imageBytesV1);return {...rest,blob};
}
function storedAtlasRecord(row){
 const bytes=atlasImageBytes.get(row.blob);
 if(!bytes)throw Error('Atlas image bytes not prepared');
 const {blob,...rest}=row;return {...rest,imageBytesV1:bytes,imageMimeV1:blob.type};
}
async function db(mode,fn){const d=await open();try{return await new Promise((res,rej)=>{let t=d.transaction('maps',mode),r=fn(t.objectStore('maps')),value;r.onsuccess=()=>{try{value=Array.isArray(r.result)?r.result.map(hydrateAtlasRecord):r.result}catch(e){rej(e);t.abort()}};t.oncomplete=()=>res(value);t.onabort=()=>rej(t.error||Error('Storage transaction aborted'));t.onerror=()=>rej(t.error||Error('Storage error'))})}finally{d.close()}}
async function writeAtlasMaps(records,name,replace=false){
 for(const m of records)await prepareAtlasBlob(m.blob);
 if(!isCurrent(name))throw Error('Profile changed');
 const d=await open();let result;
 try{await new Promise((resolve,reject)=>{
  const tx=d.transaction('maps','readwrite'),s=tx.objectStore('maps'),q=s.index('owner').getAll(name);let failure;
  q.onsuccess=()=>{try{
   if(!isCurrent(name))throw Error('Profile changed');
   const rows=q.result.map(hydrateAtlasRecord),by=new Map(rows.map(x=>[x.id,x]));
   for(const m of records)if(replace?!by.has(m.id):by.has(m.id))throw Error('Map changed or duplicate identity');
   if(!replace){const keys=new Set(rows.filter(m=>m.privateCrop).map(m=>m.privateCrop.key));for(const m of records)if(m.privateCrop){if(keys.has(m.privateCrop.key))throw Error('Cropped section already exists');keys.add(m.privateCrop.key)}}
   A.atlasCapacity(rows,records,name);
   for(const m of records){const encoded=storedAtlasRecord(m),request=replace?s.put(encoded):s.add(encoded);request.onerror=()=>{failure=request.error||Error('Atlas record write failed')};by.set(m.id,m)}
   result=[...by.values()];
  }catch(e){failure=e;tx.abort()}};
  tx.oncomplete=resolve;tx.onabort=()=>reject(failure||tx.error||Error('Atlas write aborted'));tx.onerror=e=>reject(failure||e.target?.error||tx.error||Error('Atlas write failed'));
 })}finally{d.close()}return result;
}
// Fresh per-owner record plans are synchronous while the transaction is active.
// No image decoding or user interaction belongs inside this callback.
async function withFreshAtlasRows(name,plan,{abortMessage='Atlas write aborted',errorMessage='Atlas write failed',exposeFailure=true}={}){
 const d=await open();let result;
 try{await new Promise((resolve,reject)=>{
  const tx=d.transaction('maps','readwrite'),s=tx.objectStore('maps'),q=s.index('owner').getAll(name);let failure;
  const write=(row,replace=false,allowLegacy=false)=>{
   if(row.owner!==name)throw Error('Profile mismatch');
   const encoded=allowLegacy&&!atlasImageBytes.has(row.blob)?row:storedAtlasRecord(row);
   return replace?s.put(encoded):s.add(encoded);
  };
  q.onsuccess=()=>{try{
   if(!isCurrent(name))throw Error('Profile changed');
   const rows=q.result.map(hydrateAtlasRecord);
   result=plan(rows,{add:row=>write(row),putExisting:row=>write(row,true,true)});
   if(result&&typeof result.then==='function')throw Error('Atlas transaction plan must be synchronous');
  }catch(e){if(exposeFailure)failure=e;tx.abort()}};
  tx.oncomplete=resolve;tx.onabort=()=>reject(failure||tx.error||Error(abortMessage));tx.onerror=()=>reject(failure||tx.error||Error(errorMessage));
 })}finally{d.close()}return result;
}
async function insertEmptyAtlas(records,name){const d=await open();try{await new Promise((res,rej)=>{const tx=d.transaction('maps','readwrite'),s=tx.objectStore('maps'),q=s.index('owner').count(name);q.onsuccess=()=>{if(q.result!==0||!isCurrent(name)){tx.abort();return}for(const m of records)s.add(storedAtlasRecord(m))};tx.oncomplete=res;tx.onabort=()=>rej(tx.error||Error('Atlas restore aborted'));tx.onerror=()=>rej(tx.error||Error('Atlas restore failed'))})}finally{d.close()}}
async function deleteInsertedAtlas(ids){const d=await open();try{await new Promise((res,rej)=>{const tx=d.transaction('maps','readwrite');for(const id of ids)tx.objectStore('maps').delete(id);tx.oncomplete=res;tx.onabort=()=>rej(tx.error)})}finally{d.close()}}
return {open,db,prepareAtlasBlob,hydrateAtlasRecord,storedAtlasRecord,hasPreparedImage:blob=>atlasImageBytes.has(blob),writeAtlasMaps,withFreshAtlasRows,insertEmptyAtlas,deleteInsertedAtlas};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasLocalStorage;
