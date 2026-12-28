'use strict';
// Private Unova releases have a distinct ZIP format. Never execute archive HTML.
// A snapshot binds its numeric image IDs to the exact verified archive digest.
const crypto=require('node:crypto'),{promisify}=require('node:util'),gzip=promisify(require('node:zlib').gzip);
const {indexArchive}=require('./beta-map-archive.cjs'),{buildCatalog}=require('./beta-map-catalog.cjs');
const DIGEST=/^[a-f0-9]{64}$/,MAX_ARCHIVE=100*1048576,MAX_CATALOG=4*1048576;
function parsePointer(raw){
 if(!Buffer.isBuffer(raw)||raw.length<1||raw.length>512)return null;
 try{
  const x=JSON.parse(raw.toString('utf8'));
  if(!x||typeof x!=='object'||Array.isArray(x)||!DIGEST.test(x.sha256)||typeof x.sha256!=='string'||!Number.isSafeInteger(x.bytes)||x.bytes<22||x.bytes>MAX_ARCHIVE||x.kind!=='unova-zip')return null;
  const canonical={sha256:x.sha256,bytes:x.bytes,kind:'unova-zip'};
  return Buffer.from(JSON.stringify(canonical)).equals(raw)?canonical:null;
 }catch{return null}
}
function archiveKey(sha){if(typeof sha!=='string'||!DIGEST.test(sha))throw Error('Invalid Unova release digest');return 'maps/v1/unova/archives/'+sha+'.zip'}
async function snapshot(buffer,pin){
 if(!Buffer.isBuffer(buffer)||buffer.length!==pin.bytes||crypto.createHash('sha256').update(buffer).digest('hex')!==pin.sha256)throw Error('Unova archive integrity mismatch');
 const index=indexArchive(buffer),catalog=await buildCatalog(index);
 if(!Array.isArray(catalog.areas)||catalog.areas.length<1||catalog.areas.length>500||!catalog.areas.some(a=>a.views?.length)||!Array.isArray(catalog.regional))throw Error('Invalid Unova player catalog');
 const data=Buffer.from(JSON.stringify({...catalog,release:pin.sha256}));if(data.length>MAX_CATALOG)throw Error('Unova catalog exceeds client limit');
 // This is immutable, bounded, verified map reference JSON, not player data.
 // Prepare one compressed representation per release, off the request path.
 // If compression fails or increases size, retain the usable identity payload.
 let catalogGzip=null;try{const compressed=await gzip(data,{level:4});if(compressed.length<data.length)catalogGzip=compressed}catch{}
 return Object.freeze({release:pin.sha256,index,catalog:data,catalogGzip});
}
function createActiveUnova({readPointer,readArchive,readFallback,fallbackPin,now=Date.now,refreshMs=30000,report=()=>{}}){
 if(typeof readPointer!=='function'||typeof readArchive!=='function'||typeof readFallback!=='function'||!Number.isSafeInteger(refreshMs)||refreshMs<1000)throw Error('Invalid Unova release configuration');
 let current=null,pending=null,next=0;
 async function refresh(){
  try{
   const pin=parsePointer(await readPointer());if(!pin)throw Error('Unavailable pointer');
   if(current?.release===pin.sha256)return;
   const verified=await snapshot(await readArchive(pin),pin);
   current=verified;report('unova-active-release-verified');
  }catch{
   report('unova-active-release-unavailable');
   if(!current)try{current=await snapshot(await readFallback(),fallbackPin)}catch{report('unova-fallback-unavailable')}
  }finally{next=now()+refreshMs}
 }
 return async()=>{
  if(pending){await pending;return current}
  if(now()<next)return current;
  pending=refresh();try{await pending;return current}finally{pending=null}
 };
}
module.exports={parsePointer,archiveKey,snapshot,createActiveUnova};
