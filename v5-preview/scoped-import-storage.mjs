import { createScopedImportQueue } from './scoped-import-queue.mjs';
// Local IndexedDB adapter. Entire per-installation state (pending normalized payloads, scoped payloads and checkpoints) shares one readwrite transaction and revision check. No cloud/network sync or filesystem access. Caller must establish reviewed local owner and trustworthy source/identity/digest context; storage is private to the browser origin, not encrypted or an OS-user authentication boundary. Real browser testing required.
export function createScopedImportStorage(dbFactory){
 const queue=createScopedImportQueue(),DB="v5-private-scoped-imports",STORE="installation-states";
 const authorized=ctx=>ctx?.localOwnerReviewed===true&&typeof ctx.owner==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(ctx.owner);
 function open(){
   return new Promise((resolve,reject)=>{
     if(!dbFactory)return reject(Error("Local browser storage unavailable"));
     const req=dbFactory.open(DB,1);let abandoned=false;
     req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE)};
     req.onblocked=()=>{abandoned=true;reject(Error("Local import database blocked"))};
     req.onerror=()=>reject(req.error||Error("Cannot open import storage"));
     req.onsuccess=()=>{if(abandoned){req.result.close();return}req.result.onversionchange=()=>req.result.close();resolve(req.result)};
   });
 }
 async function access(ctx,operation,action){
   if(!authorized(ctx))throw Error("Review local installation owner");
   const db=await open();
   try{return await new Promise((resolve,reject)=>{
     const tx=db.transaction(STORE,operation==="transition"?"readwrite":"readonly"),store=tx.objectStore(STORE),req=store.get(ctx.owner);let result,failure;
     req.onsuccess=()=>{try{
       const state=req.result??queue.initial(ctx.owner);
       if(state.owner!==ctx.owner)throw Error("Local storage owner mismatch");
       if(operation==="read")result=state;
       else{
         const next=queue.transition(state,action,{...ctx,atomicStoreAuthorized:true});
         if(!next.ok){result=next;return}
         store.put(next.state,ctx.owner);result=next;
       }
     }catch(e){failure=e;tx.abort()}};
     tx.oncomplete=()=>resolve(result);
     tx.onabort=()=>reject(failure||tx.error||Error("Import transaction aborted"));
     tx.onerror=()=>reject(failure||tx.error||Error("Import transaction failed"));
   })}finally{db.close()}
 }
 return {read:ctx=>access(ctx,"read"),transition:(ctx,action)=>access(ctx,"transition",action)};
}
