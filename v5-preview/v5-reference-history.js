/* Local selected-field reference archive. No network, game access or live import replacement. */
const V5ReferenceHistory=(function(A){
'use strict';
const DB='v5-reference-history',STORE='archives',MAX=5,LIMIT=40*1024*1024;
const kinds=['species','moves','items'];
function normalize(s){
 if(s?.schema!==1||typeof s.version!=='string'||!s.records)throw Error('Invalid reference snapshot');
 const tables={};
 for(const k of kinds){if(!Array.isArray(s.records[k]))throw Error('Missing reference table');tables[k]=s.records[k].map(r=>{if(!r||!r.fields||Array.isArray(r.fields)||typeof r.fields!=='object')throw Error('Invalid snapshot record');return {...r.fields,id:r.id}})}
 return A.snapshot(s.version,tables);
}
function add(history,input,at){
 const snapshot=normalize(input);if(typeof at!=='string'||!Number.isFinite(Date.parse(at)))throw Error('Invalid capture time');
 const rows=history||[];if(!Array.isArray(rows)||rows.length>MAX)throw Error('Invalid history');
 const prior=rows.find(x=>x.snapshot.version===snapshot.version);
 if(prior){if(JSON.stringify(prior.snapshot)===JSON.stringify(snapshot))return {history:rows,added:false};throw Error('This version already has different reference data; use a distinct hotfix identifier')}
 if(rows.length>=MAX)throw Error('Archive full; export and explicitly remove a saved version first');
 const next=[...rows,{snapshot,at,counts:Object.fromEntries(kinds.map(k=>[k,snapshot.records[k].length]))}];
 if(new TextEncoder().encode(JSON.stringify(next)).length>LIMIT)throw Error('Archive exceeds 40 MB; export and remove an older version first');
 return {history:next,added:true};
}
function remove(history,version){if(!history.some(x=>x.snapshot.version===version))throw Error('Unknown archived version');return history.filter(x=>x.snapshot.version!==version)}
function compare(history,before,after){
 if(before===after)throw Error('Choose two distinct versions');
 const a=history.find(x=>x.snapshot.version===before),b=history.find(x=>x.snapshot.version===after);if(!a||!b)throw Error('Archived version missing');
 return A.diff(a.snapshot,b.snapshot);
}
function recordDetail(history,before,after,kind,id){
 if(!kinds.includes(kind)||!Number.isInteger(id))throw Error('Invalid reference record');
 const a=history.find(x=>x.snapshot.version===before),b=history.find(x=>x.snapshot.version===after);if(!a||!b)throw Error('Archived version missing');
 const old=a.snapshot.records[kind].find(x=>x.id===id)?.fields??null,next=b.snapshot.records[kind].find(x=>x.id===id)?.fields??null;if(!old&&!next)throw Error('Record missing');
 return {kind,id,before:old,after:next};
}
function open(factory){return new Promise((resolve,reject)=>{
 if(!factory)return reject(Error('IndexedDB unavailable'));const req=factory.open(DB,1);let blocked=false;
 req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};
 req.onerror=()=>reject(req.error||Error('Archive open failed'));req.onblocked=()=>{blocked=true;reject(Error('Archive blocked by another tab'))};
 req.onsuccess=()=>{if(blocked){req.result.close();return}req.result.onversionchange=()=>req.result.close();resolve(req.result)};
})}
async function access(factory,key,operation,input,at){
 if(typeof key!=='string'||!key.trim()||key.length>256)throw Error('Invalid local profile scope');
 const db=await open(factory);try{return await new Promise((resolve,reject)=>{
 const tx=db.transaction(STORE,operation==='read'?'readonly':'readwrite'),store=tx.objectStore(STORE),req=store.get(key);let result,error;
 req.onsuccess=()=>{try{const history=req.result??[];if(operation==='read'){result=history;return}
 if(operation==='add'){result=add(history,input,at);if(result.added)store.put(result.history,key)}
 else if(operation==='remove'){result={history:remove(history,input)};store.put(result.history,key)}
 else throw Error('Unknown archive operation');
 }catch(e){error=e;tx.abort()}};
 tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error||tx.error||Error('Archive transaction aborted'));tx.onerror=()=>reject(error||tx.error||Error('Archive transaction failed'));
 })}finally{db.close()}
}
return {normalize,add,remove,compare,recordDetail,read:(db,key)=>access(db,key,'read'),save:(db,key,snapshot,at)=>access(db,key,'add',snapshot,at),deleteVersion:(db,key,version)=>access(db,key,'remove',version)};
})(typeof module!=='undefined'&&module.exports?require('./v5-patch-review.js'):V5PatchReview);
if(typeof module!=='undefined'&&module.exports)module.exports=V5ReferenceHistory;
