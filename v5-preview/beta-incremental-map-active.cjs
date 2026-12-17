'use strict';
// Poll the trusted private bucket pointer only when explicitly enabled. Preserve the
// last verified release on missing/corrupt pointers or unavailable dependencies.
const {parseRoot,createMapApi}=require('./beta-incremental-map-api.cjs');
const {createReader}=require('./beta-incremental-map-reader.cjs');
const regions=['IPKE','CPUE','BPEE','BPRE'];
function createActiveMapApi({fallbackRoot=null,readObject,readPointer,now=Date.now,refreshMs=30000,report=()=>{}}={}){
 if(typeof readObject!=='function'||typeof readPointer!=='function'||!Number.isSafeInteger(refreshMs)||refreshMs<1000)throw Error('Invalid active map configuration');
 let current=fallbackRoot?createMapApi(fallbackRoot,readObject):createMapApi(null,null),root=fallbackRoot,pending=null,next=0;
 async function refresh(){
  if(pending)return pending;
  if(now()<next)return;
  pending=(async()=>{
   try{
    const raw=await readPointer();if(!Buffer.isBuffer(raw)||raw.length<1||raw.length>512)throw Error('Pointer unavailable');
    const candidate=parseRoot(raw.toString('utf8'));if(!candidate||JSON.stringify(candidate)!==raw.toString('utf8'))throw Error('Invalid pointer');
    if(root&&root.sha256===candidate.sha256&&root.bytes===candidate.bytes)return;
    const reader=createReader(candidate,readObject);
    await Promise.all(regions.map(region=>reader.directory(region)));
    current=createMapApi(candidate,readObject,{verifiedReader:reader});root=candidate;report('active-release-verified');
   }catch{report('active-release-unavailable')}
   finally{next=now()+refreshMs}
  })();
  try{await pending}finally{pending=null}
 }
 return async (path,search)=>{await refresh();return current(path,search)};
}
module.exports={createActiveMapApi};
