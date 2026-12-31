'use strict';
// Poll the trusted private bucket pointer only when explicitly enabled. Preserve the
// last verified release on missing/corrupt pointers or unavailable dependencies.
const {parseRoot,createMapApi,releaseId}=require('./beta-incremental-map-api.cjs');
const {createReader}=require('./beta-incremental-map-reader.cjs');
const regions=['IPKE','CPUE','BPEE','BPRE'];
function createActiveMapApi({fallbackRoot=null,readObject,readPointer,now=Date.now,refreshMs=30000,report=()=>{}}={}){
 if(typeof readObject!=='function'||typeof readPointer!=='function'||!Number.isSafeInteger(refreshMs)||refreshMs<1000)throw Error('Invalid active map configuration');
 let current=fallbackRoot?createMapApi(fallbackRoot,readObject):createMapApi(null,null),root=fallbackRoot,pending=null,next=0,initialized=false;
 async function refresh(){
  if(pending)return pending;
  if(now()<next)return;
  pending=(async()=>{
   let phase='pointer-read';
   try{
    const raw=await readPointer();if(raw==null){phase='pointer-unavailable';throw Error('Pointer unavailable')}
    phase='pointer-invalid';
    if(!Buffer.isBuffer(raw)||raw.length<1||raw.length>512)throw Error('Invalid pointer');
    const candidate=parseRoot(raw.toString('utf8'));if(!candidate||JSON.stringify(candidate)!==raw.toString('utf8'))throw Error('Invalid pointer');
    if(root&&root.sha256===candidate.sha256){
     // A digest identifies one byte sequence. Never re-fetch it on a
     // contradictory length, or silently accept that pointer.
     if(root.bytes!==candidate.bytes){phase='pointer-conflict';throw Error('Conflicting pointer length')}
     return;
    }
    phase='directory-verification';
    const reader=createReader(candidate,readObject);
    await Promise.all(regions.map(region=>reader.directory(region)));
    current=createMapApi(candidate,readObject,{verifiedReader:reader});root=candidate;report('active-release-verified');
   }catch{
    report('active-release-unavailable');
    // Fixed phase labels only; never print storage paths, error messages or credentials.
    report('active-release-'+phase+(root?'-retained-root':'-no-root'));
   }
   finally{next=now()+refreshMs;initialized=true}
  })();
  try{await pending}finally{pending=null}
 }
 return async (path,search)=>{
  // A request pinned to the last announced release should not wait on a
  // slow storage pointer (or a candidate's directory verification). Capture
  // the handler before starting refresh so the response cannot mix releases.
  // Discovery and unknown pins still wait for the normal verification.
  const requested=new URLSearchParams(search).get('release');
  if(initialized&&root&&requested===releaseId(root)){
   const pinned=current;void refresh().catch(()=>{});return pinned(path,search);
  }
  await refresh();return current(path,search);
 };
}
module.exports={createActiveMapApi};
