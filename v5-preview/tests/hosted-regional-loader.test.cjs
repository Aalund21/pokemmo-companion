const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const src=fs.readFileSync(process.env.REGION_LOADER_SOURCE||require('node:path').join(__dirname,'../unova-local-review.html'),'utf8');
const start=src.indexOf('async function readHostedRegionPack(response'),end=src.indexOf('async function restorePrivateRegion(',start);
assert.ok(start>=0&&end>start);const code=src.slice(start,end);
const make=(fetch,verifyRegionPack)=>new Function('fetch','verifyRegionPack','V5MapRequest',code+';return {readHostedRegionPack,loadHostedRegionPack,cancelHostedRegionPack}')(fetch,verifyRegionPack,require('../v5-map-request.js'));
const body=(n)=>new Response(new Uint8Array(n),{headers:{'content-type':'application/octet-stream'}});
const missing=()=>new Response('missing',{status:503});
test('coalesces concurrent downloads; uses older fallback only when preferred unavailable',async()=>{
 const calls=[],api=make(async url=>{calls.push(url);return url.endsWith('v69')?missing():body(15097383)},async b=>{assert.equal(b.size,15097383);return 'verified'});
 const a=api.loadHostedRegionPack(),b=api.loadHostedRegionPack();assert.equal(a,b);assert.deepEqual(await a,{html:'verified',version:'v30'});assert.deepEqual(calls,['/api/private-region-pack/v69','/api/private-region-pack/v30']);
});
test('auth and rate failures never trigger fallback; failure retries',async()=>{
 for(const status of [401,403,429]){let calls=0;const api=make(async()=>{calls++;return new Response('denied',{status})},()=>assert.fail());assert.deepEqual(await api.loadHostedRegionPack(),{limited:true});assert.equal(calls,1);assert.deepEqual(await api.loadHostedRegionPack(),{limited:true});assert.equal(calls,2)}
});
test('wrong MIME, short bytes and oversized body never reach verifier',async()=>{
 const api=make(()=>assert.fail(),()=>assert.fail());assert.equal(await api.readHostedRegionPack(new Response('<html>error</html>')),null);await assert.rejects(api.readHostedRegionPack(body(1),true),/incomplete/);await assert.rejects(api.readHostedRegionPack(body(15097384),true),/exceeds/);
});
test('cancelled request cannot clear replacement request or start fallback',async()=>{
 let calls=0,release;const api=make(async(url,opts)=>{calls++;if(calls===1)return new Promise(resolve=>{release=()=>resolve(missing());assert.equal(opts.signal.aborted,false)});return body(19622499)},async()=> 'verified');const a=api.loadHostedRegionPack();api.cancelHostedRegionPack();const b=api.loadHostedRegionPack();assert.notEqual(a,b);release();assert.equal(await a,null);assert.deepEqual(await b,{html:'verified',version:'v69'});assert.equal(calls,2)
});
test('actual private fallback verifies exact bytes before returning HTML',{skip:!process.env.REGION_FALLBACK_FIXTURE},async()=>{
 const bytes=fs.readFileSync(process.env.REGION_FALLBACK_FIXTURE),sha='aaa52909e2f51cb82157bc958b38f3de2d7bac5603b19d3215f8b93b175dda48';const api=make(async url=>url.endsWith('v69')?missing():new Response(bytes,{headers:{'content-type':'application/octet-stream'}}),async b=>{const data=Buffer.from(await b.arrayBuffer());assert.equal(crypto.createHash('sha256').update(data).digest('hex'),sha);return new TextDecoder('utf-8',{fatal:true}).decode(data)});const result=await api.loadHostedRegionPack();assert.equal(result.version,'v30');assert.match(result.html,/id="kanto"/);assert.match(result.html,/id="johto"/);assert.match(result.html,/id="hoenn"/);assert.match(result.html,/id="sinnoh"/)
});

test('actual fixture same-length corruption cannot open any region',{skip:!process.env.REGION_FALLBACK_FIXTURE},async()=>{
 const bytes=fs.readFileSync(process.env.REGION_FALLBACK_FIXTURE),expected='aaa52909e2f51cb82157bc958b38f3de2d7bac5603b19d3215f8b93b175dda48';
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),expected);
 const bad=Buffer.from(bytes);bad[bad.length-2]^=1;let verified=0;
 const api=make(async url=>url.endsWith('v69')?missing():new Response(bad,{headers:{'content-type':'application/octet-stream'}}),async b=>{
  verified++;const actual=crypto.createHash('sha256').update(Buffer.from(await b.arrayBuffer())).digest('hex');
  if(actual!==expected)throw Error('Private preview integrity check failed');return 'unexpected';
 });
 assert.equal(await api.loadHostedRegionPack(),null);assert.equal(verified,1);
});
