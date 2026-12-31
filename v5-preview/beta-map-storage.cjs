'use strict';
// Read-only, server-side access to the separately provisioned private Railway map bucket.
// No credentials, arbitrary keys, or unverified map bytes are returned to the browser.
const crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const hmac=(key,value)=>crypto.createHmac('sha256',key).update(value).digest();
// Log only bounded diagnostic codes, never credential values or signed URLs.
function config(env=process.env,report=()=>{}){
 const {BETA_MAP_BUCKET_ENDPOINT:endpoint,BETA_MAP_BUCKET_NAME:bucket,BETA_MAP_BUCKET_REGION:region,BETA_MAP_BUCKET_READ_KEY:accessKey,BETA_MAP_BUCKET_READ_SECRET:secretKey}=env;
 if(![endpoint,bucket,region,accessKey,secretKey].some(Boolean)){report('not-configured');return null}
 if(!/^https:\/\/t3\.storageapi\.dev\/?$/.test(endpoint||'')){report('invalid-endpoint');return null}
 if(!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket||'')){report('invalid-bucket-name');return null}
 if(region!=='auto'){report('invalid-region');return null}
 if(!accessKey||!secretKey){report('missing-read-credentials');return null}
 if(/[\r\n]/.test(accessKey+secretKey)||accessKey.includes('${{')||secretKey.includes('${{')){report('invalid-read-credentials');return null}
 report('configured');return {endpoint:'https://t3.storageapi.dev',bucket,region,accessKey,secretKey};
}
function signGet(cfg,key,date=new Date()){
 if(!/^unova_overview_v[0-9]+\.zip$/.test(key)&&!['four_region_v69.html','four_region_v30.html'].includes(key)&&!['maps/v1/active.json','maps/v1/unova/active.json'].includes(key)&&!/^maps\/v1\/unova\/archives\/[a-f0-9]{64}\.zip$/.test(key)&&!/^maps\/v1\/objects\/([a-f0-9]{2})\/\1[a-f0-9]{62}$/.test(key))throw Error('Map key not allowlisted');
 const host=cfg.bucket+'.'+new URL(cfg.endpoint).hostname,uri='/'+key;
 const stamp=date.toISOString().replace(/[:-]|\.\d{3}/g,''),day=stamp.slice(0,8),empty=sha('');
 const headers='host:'+host+'\nx-amz-content-sha256:'+empty+'\nx-amz-date:'+stamp+'\n';
 const signed='host;x-amz-content-sha256;x-amz-date';
 const canonical=['GET',uri,'',headers,signed,empty].join('\n');
 const scope=day+'/'+cfg.region+'/s3/aws4_request';
 const sts=['AWS4-HMAC-SHA256',stamp,scope,sha(canonical)].join('\n');
 const k=hmac(hmac(hmac(hmac('AWS4'+cfg.secretKey,day),cfg.region),'s3'),'aws4_request');
 const signature=hmac(k,sts).toString('hex');
 return {url:'https://'+host+uri,headers:{'x-amz-content-sha256':empty,'x-amz-date':stamp,Authorization:'AWS4-HMAC-SHA256 Credential='+cfg.accessKey+'/'+scope+', SignedHeaders='+signed+', Signature='+signature}};
}
async function readActivePointer(cfg,{fetcher=fetch,now=Date.now,key='maps/v1/active.json',report=()=>{}}={}){
 if(!cfg)return null;
 if(!['maps/v1/active.json','maps/v1/unova/active.json'].includes(key))throw Error('Pointer key not allowlisted');
 try{
  const signed=signGet(cfg,key,new Date(now()));
  const response=await fetcher(signed.url,{method:'GET',headers:signed.headers,redirect:'error',signal:AbortSignal.timeout(10000)});
  const length=response.headers.get('content-length');
  if(!response.ok){
   report('pointer-http-'+(Number.isInteger(response.status)&&response.status>=100&&response.status<=599?response.status:'unknown'));
   await response.body?.cancel().catch(()=>{});return null;
  }
  if(!response.body||(length!==null&&(!/^\d+$/.test(length)||Number(length)<1||Number(length)>512))){
   report('pointer-length-invalid');await response.body?.cancel().catch(()=>{});return null;
  }
  const reader=response.body.getReader(),data=Buffer.alloc(512);let offset=0;
  try{
   for(;;){const {done,value}=await reader.read();if(done)break;if(offset+value.length>512){report('pointer-length-invalid');return null}data.set(value,offset);offset+=value.length}
   if(offset<1||length!==null&&Number(length)!==offset){report('pointer-incomplete');return null}
   return data.subarray(0,offset);
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 }catch(e){report('pointer-fetch-failed');throw e}
}
function createBucketReader(cfg,{key,pin,fetcher=fetch,now=Date.now,retryMs=15000,report=()=>{}}={}){
 let pending=null,nextRetry=0;
 return async()=>{
  if(!cfg)return null;
  if(!pending&&now()<nextRetry)return null;
  if(!pending)pending=(async()=>{
   const signed=signGet(cfg,key,new Date(now()));
   const response=await fetcher(signed.url,{method:'GET',headers:signed.headers,redirect:'error',signal:AbortSignal.timeout(60000)});
   if(!response.ok){report('storage-http-'+response.status);await response.body?.cancel().catch(()=>{});return null}
   const length=response.headers.get('content-length');
   if((length!==null&&(!/^\d+$/.test(length)||Number(length)!==pin.bytes))||!response.body){report('unexpected-object-length');await response.body?.cancel().catch(()=>{});return null}
   const reader=response.body.getReader(),data=Buffer.alloc(pin.bytes);let offset=0;
   try{
    for(;;){const {done,value}=await reader.read();if(done)break;if(offset+value.length>data.length){report('object-too-large');return null}data.set(value,offset);offset+=value.length}
    if(offset!==pin.bytes){report('incomplete-object');return null}
    if(sha(data)!==pin.sha){report('object-digest-mismatch');return null}
    report('object-verified');return data;
   }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
  })().catch(()=>{report('storage-fetch-failed');return null});
  const request=pending,result=await request;if(!result&&pending===request){pending=null;nextRetry=now()+retryMs}return result;
 };
}
module.exports={config,signGet,createBucketReader,readActivePointer};
