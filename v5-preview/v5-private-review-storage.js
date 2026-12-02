(function(root){
'use strict';
const DB='v5-private-map-review',STORE='imports',LIMIT=32*1024*1024;
function scope(hash){
 const name=new URLSearchParams(String(hash||'').replace(/^#/,'')).get('profile');
 if(name===null)return {key:'standalone',label:'Standalone viewer'};
 if(!name.trim()||name.length>256)throw Error('Invalid trainer profile');
 return {key:'profile:'+name,label:name};
}
function validKey(key){return key==='standalone'||typeof key==='string'&&key.startsWith('profile:')&&key.length>8&&key.length<=264}
function record(blob,revision,name){
 if(!(blob instanceof Blob)||blob.size<1||blob.size>LIMIT||typeof revision!=='string'||!revision||revision.length>100)throw Error('Invalid private review backup');
 return {blob,revision,name:typeof name==='string'&&name.length<=255?name:'private-map-review-import-v1.json'};
}
function checked(r){
 if(!r)return null;return record(r.blob,r.revision,r.name);
}
function open(dbFactory){
 return new Promise((resolve,reject)=>{
  if(!dbFactory)return reject(Error('Local browser storage unavailable'));
  const req=dbFactory.open(DB,1);let abandoned=false;
  req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};
  req.onerror=()=>reject(req.error||Error('Cannot open local review storage'));
  req.onblocked=()=>{abandoned=true;reject(Error('Local review storage blocked by another tab'))};
  req.onsuccess=()=>{if(abandoned){req.result.close();return}req.result.onversionchange=()=>req.result.close();resolve(req.result)};
 });
}
async function access(dbFactory,key,operation,expected,next){
 if(!validKey(key))throw Error('Invalid private review scope');
 const db=await open(dbFactory);
 try{return await new Promise((resolve,reject)=>{
  const tx=db.transaction(STORE,operation==='read'?'readonly':'readwrite'),s=tx.objectStore(STORE),req=s.get(key);let out,failure;
  req.onsuccess=()=>{try{
   const previous=checked(req.result);
   if(operation==='read'){out=previous;return}
   if((previous?.revision||null)!==expected)throw Error('Saved copy changed in another tab; reopen before replacing it');
   if(operation==='save'){out=checked(next);if(!out)throw Error('Missing review backup');s.put(out,key)}
   else if(operation==='clear'){s.delete(key);out=null}
   else throw Error('Invalid local storage operation');
  }catch(e){failure=e;tx.abort()}};
  tx.oncomplete=()=>resolve(out);tx.onabort=()=>reject(failure||tx.error||Error('Local review transaction aborted'));tx.onerror=()=>reject(failure||tx.error||Error('Local review transaction failed'));
 })}finally{db.close()}
}
const api={scope,record,checked,read:(db,key)=>access(db,key,'read'),save:(db,key,revision,next)=>access(db,key,'save',revision,next),clear:(db,key,revision)=>access(db,key,'clear',revision)};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5PrivateReviewStorage=api;
})(globalThis);
