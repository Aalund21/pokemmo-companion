'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {config,signGet,createBucketReader}=require('../beta-map-storage.cjs');
const {createServer}=require('../beta-server.cjs');
const env={BETA_MAP_BUCKET_ENDPOINT:'https://t3.storageapi.dev',BETA_MAP_BUCKET_NAME:'fixture-bucket',BETA_MAP_BUCKET_REGION:'auto',BETA_MAP_BUCKET_READ_KEY:'fixture-key',BETA_MAP_BUCKET_READ_SECRET:'fixture-secret'};
const cfg=config(env),key='unova_overview_v122.zip';
const data=Buffer.from('synthetic map fixture'),pin={bytes:data.length,sha:crypto.createHash('sha256').update(data).digest('hex')};
const date=new Date('2026-12-15T16:00:00Z');
test('config fails closed; signing matches independent fixed SigV4 fixture',()=>{
 assert.equal(config({}),null);
 for(const patch of [{BETA_MAP_BUCKET_ENDPOINT:'https://other.test'},{BETA_MAP_BUCKET_NAME:'x/../foo'},{BETA_MAP_BUCKET_REGION:'invalid'},{BETA_MAP_BUCKET_READ_KEY:''}])assert.equal(config({...env,...patch}),null);
 const req=signGet(cfg,key,date);
 assert.equal(req.url,'https://fixture-bucket.t3.storageapi.dev/'+key);
 assert.match(req.headers.Authorization,/Credential=fixture-key\/20261215\/auto\/s3\/aws4_request/);
 assert.match(req.headers.Authorization,/Signature=f940ca27db87953862524ff12a4024a8f85b1ca19a4c5807f3c88b18e6aeea87$/);
 assert.throws(()=>signGet(cfg,'../private.zip',date));
});
test('reader checks length and SHA, backs off failures, coalesces and caches only verified data',async()=>{
 let clock=+date,calls=0;
 const cases=[new Response('missing',{status:404}),new Response(Buffer.alloc(pin.bytes,1),{headers:{'content-length':String(pin.bytes)}}),new Response(Buffer.alloc(pin.bytes+1),{headers:{'content-length':String(pin.bytes)}}),new Response(data,{headers:{'content-length':String(pin.bytes)}})];
 const read=createBucketReader(cfg,{key,pin,now:()=>clock,retryMs:10,fetcher:async(url,opts)=>{assert.equal(url,'https://fixture-bucket.t3.storageapi.dev/'+key);assert.equal(opts.method,'GET');assert.equal(opts.redirect,'error');return cases[calls++]}});
 for(let i=0;i<3;i++){assert.equal(await read(),null);assert.equal(await read(),null);assert.equal(calls,i+1);clock+=11}
 const [a,b]=await Promise.all([read(),read()]);assert.deepEqual(a,data);assert.equal(a,b);assert.equal(await read(),a);assert.equal(calls,4);
});
test('unauthenticated and nonallowlisted requests never fetch bucket objects',async t=>{
 let calls=0;const password='synthetic-test-password-123',auth='Basic '+Buffer.from('beta:'+password).toString('base64');
 const server=createServer({password,mapBucketConfig:cfg,mapFetch:async()=>{calls++;return new Response('missing',{status:404})}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve))});
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(url+'/api/unova-checkpoint/v122')).status,401);
 assert.equal((await fetch(url+'/api/unova-checkpoint/v123',{headers:{Authorization:auth}})).status,404);
 assert.equal(calls,0);
 const r=await fetch(url+'/api/unova-checkpoint/v122',{headers:{Authorization:auth}});assert.equal(r.status,503);assert.equal(calls,1);assert.doesNotMatch(await r.text(),/fixture-key|fixture-secret|storageapi/);
});
