'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {config,signGet,createBucketReader,readActivePointer}=require('../beta-map-storage.cjs');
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

test('diagnostics identify configuration, permission, size and integrity failures without secrets',async()=>{
 const status=[];
 assert.equal(config({...env,BETA_MAP_BUCKET_READ_KEY:''},x=>status.push(x)),null);
 assert.equal(config({...env,BETA_MAP_BUCKET_READ_KEY:'${{bucket.READ_ONLY_ACCESS_KEY_ID}}'},x=>status.push(x)),null);
 assert.ok(config({...env,BETA_MAP_BUCKET_ENDPOINT:'https://t3.storageapi.dev/'},x=>status.push(x)));
 assert.deepEqual(status,['missing-read-credentials','invalid-read-credentials','configured']);
 const responses=[new Response('denied',{status:403}),new Response('x',{headers:{'content-length':'1'}}),new Response(Buffer.alloc(pin.bytes,2),{headers:{'content-length':String(pin.bytes)}}),new Response(data,{headers:{'content-length':String(pin.bytes)}})];
 let n=0,clock=+date;const read=createBucketReader(cfg,{key,pin,now:()=>clock,retryMs:1,report:x=>status.push(x),fetcher:async()=>responses[n++]});
 for(let i=0;i<3;i++){assert.equal(await read(),null);clock+=2}
 assert.deepEqual(await read(),data);
 assert.deepEqual(status.slice(3),['storage-http-403','unexpected-object-length','object-digest-mismatch','object-verified']);
 assert.doesNotMatch(status.join(' '),/fixture-key|fixture-secret/);
});
test('startup verification is opt-in and cannot fetch when authentication is absent',async()=>{
 let calls=0;const mapFetch=async()=>{calls++;return new Response('denied',{status:403})};
 const open=createServer({mapBucketConfig:cfg,mapFetch,verifyMapOnStart:true});assert.equal(calls,0);open.close();
 const passive=createServer({password:'synthetic-test-password-123',mapBucketConfig:cfg,mapFetch});assert.equal(calls,0);passive.close();
 const active=createServer({password:'synthetic-test-password-123',mapBucketConfig:cfg,mapFetch,verifyMapOnStart:true});assert.equal(calls,1);active.close();
});

test('storage verifies bounded streamed bytes even without Content-Length',async()=>{
 let calls=0,clock=+date;const codes=[];
 const streamed=bytes=>new Response(new ReadableStream({start(c){c.enqueue(bytes.subarray(0,5));c.enqueue(bytes.subarray(5));c.close()}}));
 const cases=[streamed(data.subarray(0,-1)),streamed(Buffer.concat([data,Buffer.from('x')])),streamed(Buffer.alloc(pin.bytes,2)),streamed(data)];
 const read=createBucketReader(cfg,{key,pin,now:()=>clock,retryMs:1,report:x=>codes.push(x),fetcher:async()=>cases[calls++]});
 for(let i=0;i<3;i++){assert.equal(await read(),null);clock+=2}
 assert.deepEqual(await read(),data);assert.equal(calls,4);
 assert.deepEqual(codes,['incomplete-object','object-too-large','object-digest-mismatch','object-verified']);
});
test('invalid explicit length is not treated as an absent header',async()=>{
 const codes=[];const read=createBucketReader(cfg,{key,pin,report:x=>codes.push(x),fetcher:async()=>new Response(data,{headers:{'content-length':'invalid'}})});
 assert.equal(await read(),null);assert.deepEqual(codes,['unexpected-object-length']);
});

test('four-region pack uses only the exact private object and requires authentication',async t=>{
 const password='synthetic-test-password-123',auth='Basic '+Buffer.from('beta:'+password).toString('base64'),calls=[];
 assert.equal(signGet(cfg,'four_region_v69.html',date).url,'https://fixture-bucket.t3.storageapi.dev/four_region_v69.html');
 assert.throws(()=>signGet(cfg,'four_region_v70.html',date));
 const server=createServer({password,mapBucketConfig:cfg,mapFetch:async url=>{calls.push(url);return new Response('missing',{status:404})}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve))});
 const base='http://127.0.0.1:'+server.address().port,route='/api/private-region-pack/v69',headers={Authorization:auth};
 assert.equal((await fetch(base+route)).status,401);
 assert.equal((await fetch(base+route,{headers,method:'POST'})).status,405);
 assert.equal((await fetch(base+'/api/private-region-pack/v70',{headers})).status,404);
 assert.equal(calls.length,0);
 const missing=await fetch(base+route,{headers});assert.equal(missing.status,503);
 assert.equal(missing.headers.get('cache-control'),'no-store');
 assert.deepEqual(calls,['https://fixture-bucket.t3.storageapi.dev/four_region_v69.html']);
 assert.equal((await fetch(base+'/api/private-region-pack/v30')).status,401);
 assert.equal((await fetch(base+'/api/private-region-pack/v30',{headers})).status,503);
 assert.deepEqual(calls,['https://fixture-bucket.t3.storageapi.dev/four_region_v69.html','https://fixture-bucket.t3.storageapi.dev/four_region_v30.html']);
});

test('active pointer transport diagnostics are bounded, omit signed URLs and distinguish transport failures',async()=>{
 const statuses=[];
 const report=x=>statuses.push(x),run=fetcher=>readActivePointer(cfg,{fetcher,report});
 const good=Buffer.from('{"schema":1}');
 assert.deepEqual(await run(async()=>new Response(good,{headers:{'content-length':String(good.length)}})),good);assert.deepEqual(statuses,[]);
 assert.equal(await run(async()=>new Response('fixture-secret',{status:403})),null);
 assert.equal(await run(async()=>new Response('x',{headers:{'content-length':'513'}})),null);
 assert.equal(await run(async()=>new Response(Buffer.alloc(513))),null);
 assert.equal(await run(async()=>new Response('x',{headers:{'content-length':'2'}})),null);
 await assert.rejects(run(async()=>{throw Error('https://fixture-secret.example/signed')}),/fixture-secret/);
 assert.deepEqual(statuses,['pointer-http-403','pointer-length-invalid','pointer-length-invalid','pointer-incomplete','pointer-fetch-failed']);
 assert.doesNotMatch(statuses.join(' '),/fixture-key|fixture-secret|https:/);
});
test('active map HTTP diagnostics identify pointer denial and verified-root dependency failure without changing response privacy',async t=>{
 const codes=[],calls=[],password='synthetic-test-password-123',Authorization='Basic '+Buffer.from('beta:'+password).toString('base64');
 const root={sha256:'a'.repeat(64),bytes:200,kind:'index'};
 const server=createServer({password,mapBucketConfig:cfg,incrementalAutoActivate:true,unovaAutoActivate:true,mapStatus:code=>codes.push(code),
  mapFetch:async url=>{
   calls.push(url);
   if(url.endsWith('/maps/v1/active.json'))return new Response(JSON.stringify(root));
   return new Response('fixture-secret',{status:403});
  }});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r))});
 const base='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(base+'/api/incremental-map/v1/release')).status,401);assert.deepEqual(calls,[]);
 for(const p of ['/api/incremental-map/v1/release','/api/unova-map/current/catalog']){
  const response=await fetch(base+p,{headers:{Authorization}});
  assert.equal(response.status,503);assert.doesNotMatch(await response.text(),/fixture-secret|fixture-key|storageapi|pointer-http|directory-verification/);
 }
 for(const code of ['incremental-storage-http-403','active-release-unavailable','active-release-directory-verification-no-root','unova-pointer-http-403','unova-active-release-pointer-unavailable-no-snapshot','storage-http-403','unova-fallback-archive-unavailable-no-snapshot'])assert(codes.includes(code),JSON.stringify(codes));
 assert.doesNotMatch(codes.join(' '),/fixture-secret|fixture-key|https:/);
});
test('Unova release object failure exposes only the fixed archive status and falls back',async t=>{
 const codes=[],calls=[],password='synthetic-test-password-123',Authorization='Basic '+Buffer.from('beta:'+password).toString('base64');
 const pin={sha256:'b'.repeat(64),bytes:128,kind:'unova-zip'};
 const server=createServer({password,mapBucketConfig:cfg,unovaAutoActivate:true,mapStatus:code=>codes.push(code),
  mapFetch:async url=>{
   calls.push(url);
   if(url.endsWith('/maps/v1/unova/active.json'))return new Response(JSON.stringify(pin));
   return new Response('fixture-secret',{status:503});
  }});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r))});
 const base='http://127.0.0.1:'+server.address().port+'/api/unova-map/current/catalog';
 const response=await fetch(base,{headers:{Authorization}});
 assert.equal(response.status,503);assert.doesNotMatch(await response.text(),/fixture-secret|fixture-key|storageapi|archive-unavailable/);
 assert.equal(calls.length,3);
 assert.deepEqual(codes,['unova-archive-storage-http-503','unova-active-release-unavailable','unova-active-release-archive-unavailable-no-snapshot','storage-http-503','unova-fallback-unavailable','unova-fallback-archive-unavailable-no-snapshot']);
});
