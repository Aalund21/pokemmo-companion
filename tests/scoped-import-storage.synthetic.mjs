import { createScopedImportStorage } from '../v5-preview/scoped-import-storage.mjs';
import core from '../v5-preview/v5-core.js';
async function storageTests(factory,core){
 // Minimal asynchronous IndexedDB test double; not a browser implementation or concurrency stress test.
 const rows=new Map(),clone=x=>x===undefined?undefined:JSON.parse(JSON.stringify(x));let rejectPut=false,closed=0;
 const db={objectStoreNames:{contains:()=>true},close(){closed++},transaction(name,mode){
   const tx={error:null,aborted:false,abort(){this.aborted=true;Promise.resolve().then(()=>this.onabort?.())}};
   let pending=null;
   const store={get(k){const req={};Promise.resolve().then(()=>{if(tx.aborted)return;req.result=clone(rows.get(k));req.onsuccess?.();Promise.resolve().then(()=>{if(tx.aborted)return;if(pending){if(rejectPut){tx.error=Error("quota");tx.abort();return}rows.set(pending.key,clone(pending.value))}tx.oncomplete?.()})});return req},put(value,key){if(mode!=="readwrite")throw Error("readonly");pending={value,key}}};
   tx.objectStore=()=>store;return tx;
 }};
 const mock={open(){const r={result:db};Promise.resolve().then(()=>r.onsuccess?.());return r}};
 const storage=factory(mock),owner="local",ctx={owner,now:2000,localOwnerReviewed:true,profiles:[{accountId:"a",characterId:"c",ownerReviewed:true}],sources:[{id:"folder",folderApproved:true,exportReadApproved:true}],importAuthorized:true,payloadDigestBindingReviewed:true};
 const normal=core.owned({pc:[{object_id:"p",species_id:132,species_name:"Ditto",ivs:"31/0/0/0/0/31",evs:"0/0/0/0/0/0"}],party:[],accountPC:[]});
 const digest="a".repeat(64),stage={type:"stage-owned",id:"q",expectedRevision:0,candidate:{sourceId:"folder",fileId:"f",digest,exportedAt:1000,completeReadReviewed:true,exportTimestampReviewed:true,readMode:"manual"},normalized:normal};
 let count=0;const check=(x,n)=>{if(!x)throw Error(n);count++},throws=async f=>{try{await f();return false}catch{return true}};
 check((await storage.read(ctx)).revision===0,"initial");
 check((await storage.transition(ctx,stage)).ok,"staged");
 check((await storage.read(ctx)).pending.length===1,"persisted");
 check(!(await storage.transition(ctx,stage)).ok,"stale CAS");
 check((await storage.read({...ctx,owner:"other"})).pending.length===0,"installation isolation");
 check(await throws(()=>storage.read({...ctx,localOwnerReviewed:false})),"authorization");
 const confirm={type:"confirm-owner",id:"q",digest,accountId:"a",characterId:"c",confirmed:true,expiresAt:5000,expectedRevision:1};
 check((await storage.transition(ctx,confirm)).ok,"confirm");
 rejectPut=true;check(await throws(()=>storage.transition(ctx,{type:"commit",id:"q",expectedRevision:2})),"write failure");
 const unchanged=await storage.read(ctx);check(unchanged.payloads.length===0&&unchanged.checkpoints.length===0&&unchanged.pending.length===1,"failure atomic");
 rejectPut=false;check((await storage.transition(ctx,{type:"commit",id:"q",expectedRevision:2})).ok,"commit");
 const state=await storage.read(ctx);check(state.payloads.length===2&&state.checkpoints.length===2&&state.pending.length===0,"payload checkpoint same transaction");
 check(closed>0,"closed");return count;
}
console.log('Scoped import storage: '+await storageTests(createScopedImportStorage,core)+' checks passed');
