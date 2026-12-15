'use strict';
// Read-only, server-side access to the separately provisioned private Railway map bucket.
// No credentials, arbitrary keys, or unverified map bytes are returned to the browser.
const crypto=require('node:crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const hmac=(key,value)=>crypto.createHmac('sha256',key).update(value).digest();
function config(env=process.env){
 const {BETA_MAP_BUCKET_ENDPOINT:endpoint,BETA_MAP_BUCKET_NAME:bucket,BETA_MAP_BUCKET_REGION:region,BETA_MAP_BUCKET_READ_KEY:accessKey,BETA_MAP_BUCKET_READ_SECRET:secretKey}=env;
 if(![endpoint,bucket,region,accessKey,secretKey].some(Boolean))return null;
 if(endpoint!=='https://t3.storageapi.dev'||!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket||'')||region!=='auto'||!accessKey||!secretKey||/[\r\n]/.test(accessKey+secretKey))return null;
 return {endpoint,bucket,region,accessKey,secretKey};
}
function signGet(cfg,key,date=new Date()){
 if(!/^unova_overview_v[0-9]+\.zip$/.test(key))throw Error('Map key not allowlisted');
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
function createBucketReader(cfg,{key,pin,fetcher=fetch,now=Date.now,retryMs=15000}={}){
 let pending=null,nextRetry=0;
 return async()=>{
  if(!cfg)return null;
  if(!pending&&now()<nextRetry)return null;
  if(!pending)pending=(async()=>{
   const signed=signGet(cfg,key,new Date(now()));
   const response=await fetcher(signed.url,{method:'GET',headers:signed.headers,redirect:'error',signal:AbortSignal.timeout(60000)});
   if(!response.ok||Number(response.headers.get('content-length'))!==pin.bytes||!response.body){await response.body?.cancel().catch(()=>{});return null}
   const reader=response.body.getReader(),data=Buffer.alloc(pin.bytes);let offset=0;
   try{
    for(;;){const {done,value}=await reader.read();if(done)break;if(offset+value.length>data.length)return null;data.set(value,offset);offset+=value.length}
    if(offset!==pin.bytes||sha(data)!==pin.sha)return null;
    return data;
   }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
  })().catch(()=>null);
  const result=await pending;if(!result){pending=null;nextRetry=now()+retryMs}return result;
 };
}
module.exports={config,signGet,createBucketReader};
