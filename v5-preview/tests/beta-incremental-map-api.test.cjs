'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs');
const {parseRoot,createMapApi}=require('../beta-incremental-map-api.cjs');
const {createServer}=require('../beta-server.cjs');
const {signGet}=require('../beta-map-storage.cjs');
const prefix='/api/incremental-map/v1',sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function fixture(){const objects=new Map();const save=(kind,value)=>{const raw=Buffer.from(JSON.stringify(value)),sha256=sha(raw);objects.set('maps/v1/objects/'+sha256.slice(0,2)+'/'+sha256,raw);return {sha256,bytes:raw.length,kind}};const idx=children=>save('index',{schema:1,children}),data=v=>save('data',v);const root=idx({regions:idx({BPRE:idx({index:data({names:{'1':'Example'},groups:{}}),sections:idx({'1':idx({layout:data({cells:[{image:'a'}]}),markers:data([])})})})}),shared:idx({images:idx({a:data('fixture image')})})});return {root,objects,read:async k=>objects.get(k)}}
async function open(api){const x=await api(prefix+'/release','');assert.equal(x.status,200);return JSON.parse(x.data).release}
test('root pin is strict and release ID matches canonical descriptor',async()=>{const f=fixture(),r=parseRoot(JSON.stringify(f.root));assert.deepEqual(r,f.root);assert.equal(parseRoot(''),null);for(const bad of ['{}','null','[]',JSON.stringify({...r,bytes:-1}),JSON.stringify({...r,sha256:'../bad'})])assert.throws(()=>parseRoot(bad));assert.equal(await open(createMapApi(r,f.read)),sha(JSON.stringify(r)))});
test('valid directory and section responses share a release; stable ETag',async()=>{const f=fixture(),api=createMapApi(f.root,f.read),release=await open(api),q='release='+release;const dir=await api(prefix+'/regions/BPRE',q);assert.equal(dir.status,200);assert.equal(JSON.parse(dir.data).payload.names['1'],'Example');const path=prefix+'/regions/BPRE/sections/1',section=await api(path,q);assert.equal(section.status,200);assert.equal(JSON.parse(section.data).payload.images.a,'fixture image');assert.equal(section.etag,(await api(path,q)).etag)});
test('strict paths, queries, stale version and unknown areas fail closed',async()=>{const f=fixture(),api=createMapApi(f.root,f.read),q='release='+await open(api);assert.equal(await api('/other',''),null);for(const path of ['/objects/1','/regions/UNOVA','/regions/BPRE/sections/../1','/regions/BPRE/sections/%31'])assert.equal((await api(prefix+path,q)).status,404);assert.equal((await api(prefix+'/regions/BPRE/sections/999',q)).status,404);for(const bad of ['',q+'&release='+q.slice(8),q+'&extra=1'])assert.equal((await api(prefix+'/regions/BPRE',bad)).status,400);assert.equal((await api(prefix+'/regions/BPRE','release='+'0'.repeat(64))).status,409)});
test('unprovisioned or corrupt maps fail closed; response cap enforced',async()=>{const f=fixture();assert.equal((await createMapApi(null,null)(prefix+'/release','')).status,503);const api=createMapApi(f.root,async()=>Buffer.from('bad')),q='release='+await open(api);assert.equal((await api(prefix+'/regions/BPRE',q)).status,503);const bounded=createMapApi(f.root,f.read,{maxBytes:1});assert.equal((await bounded(prefix+'/regions/BPRE',q)).status,503)});
test('concurrency cap and recovery',async()=>{const f=fixture();let unblock;const gate=new Promise(r=>unblock=r);const api=createMapApi(f.root,async k=>{await gate;return f.read(k)},{maxConcurrent:1}),q='release='+await open(api),p=prefix+'/regions/BPRE';const first=api(p,q);assert.equal((await api(p,q)).status,429);unblock();assert.equal((await first).status,200);assert.equal((await api(p,q)).status,200)});
test('actual recovered four-region sample responses',{skip:!process.env.MAP_API_FIXTURE},async()=>{const f=JSON.parse(fs.readFileSync(process.env.MAP_API_FIXTURE,'utf8'));let reads=0,bytes=0;const api=createMapApi(f.root,async k=>{const b=Buffer.from(f.objects[k.split('/').at(-1)],'ascii');reads++;bytes+=b.length;return b}),q='release='+await open(api);for(const [r,id] of [['BPRE','0_0'],['BPEE','0_0'],['IPKE','33'],['CPUE','3']]){const path=prefix+'/regions/'+r+'/sections/'+id,result=await api(path,q);assert.equal(result.status,200);const x=JSON.parse(result.data);assert.equal(x.region,r);assert.equal(x.sectionId,id);assert.ok(Object.keys(x.payload.images).length);const before=reads;assert.equal((await api(path,q)).etag,result.etag);assert.equal(reads,before);console.log(r,id,result.data.length,'response bytes')}console.log('total verified storage reads',reads,'bytes',bytes)});
test('signed storage keys must be content hashes with matching shard prefix',()=>{const cfg={bucket:'fixture-bucket',endpoint:'https://t3.storageapi.dev',region:'auto',accessKey:'fixture-key',secretKey:'fixture-secret'},h='a'.repeat(64);assert.match(signGet(cfg,'maps/v1/objects/aa/'+h).url,/\/aa\/a{64}$/);for(const k of ['maps/v1/objects/bb/'+h,'maps/v1/objects/aa/../secret','maps/v1/releases/'+h+'.json'])assert.throws(()=>signGet(cfg,k))});
test('HTTP routes enforce auth, read-only, release identity and private revalidation',async t=>{const f=fixture(),password='synthetic-test-password-123',auth='Basic '+Buffer.from('beta:'+password).toString('base64');let reads=0;const server=createServer({password,incrementalRoot:f.root,incrementalRead:async k=>{reads++;return f.read(k)}});await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve))});const url='http://127.0.0.1:'+server.address().port+prefix,headers={Authorization:auth};assert.equal((await fetch(url+'/release')).status,401);assert.equal((await fetch(url+'/release',{headers,method:'POST'})).status,405);assert.equal(reads,0);const release=(await (await fetch(url+'/release',{headers})).json()).release;const p=url+'/regions/BPRE/sections/1?release='+release;const response=await fetch(p,{headers});assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/private/);assert.equal(response.headers.get('vary'),'Authorization');assert.equal((await response.json()).payload.images.a,'fixture image');const before=reads;assert.equal((await fetch(p,{headers:{...headers,'If-None-Match':response.headers.get('etag')}})).status,304);assert.equal(reads,before);assert.equal((await fetch(p)).status,401);assert.equal((await fetch(p,{headers,method:'POST'})).status,405)});

test('overview batches are restricted to tiles in the requested component',async()=>{
 const objects=new Map(),save=(kind,value)=>{const raw=Buffer.from(JSON.stringify(value)),sha256=sha(raw);objects.set('maps/v1/objects/'+sha256.slice(0,2)+'/'+sha256,raw);return {sha256,bytes:raw.length,kind}},idx=children=>save('index',{schema:1,children}),data=v=>save('data',v);
 const id='a'.repeat(64),other='b'.repeat(64),overview={schema:1,unit:1,components:[{name:'Main',cells:[{id:'1',x:0,z:0,image:id}]},{name:'Other',cells:[{id:'2',x:0,z:0,image:other}]}]},root=idx({regions:idx({BPRE:idx({index:data({names:{'1':'Example','2':'Other'},groups:{},overview})})}),shared:idx({images:idx({[id]:data('fixture image'),[other]:data('other image')})})});
 let reads=0;const api=createMapApi(root,async key=>{reads++;return objects.get(key)}),release=await open(api),q='release='+release+'&ids=',p=prefix+'/regions/BPRE/overview/0/tiles';
 const valid=await api(p,q+id);assert.equal(valid.status,200);assert.deepEqual(JSON.parse(valid.data).payload,{component:0,images:{[id]:'fixture image'}});const before=reads;assert.equal((await api(p,q+id)).etag,valid.etag);assert.equal(reads,before);
 assert.equal((await api(p,q+other)).status,404);assert.equal((await api(p,q+id+','+id)).status,400);assert.equal((await api(p,q+'../bad')).status,400);assert.equal((await api(p.replace('/0/','/2/'),q+id)).status,404);assert.equal((await api(p,'release='+'0'.repeat(64)+'&ids='+id)).status,409);
});

test('the one-step private map index supports scoped, variant-safe revalidation, including HEAD',async t=>{
 const f=fixture(),password='synthetic-test-password-123',Authorization='Basic '+Buffer.from('beta:'+password).toString('base64');
 let reads=0;
 const server=createServer({password,incrementalRoot:f.root,incrementalRead:async key=>{reads++;return f.read(key)}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r))});
 const base='http://127.0.0.1:'+server.address().port+prefix,path=base+'/current/BPRE';
 for(const url of [path,base+'/places']){
  assert.equal((await fetch(url)).status,401);assert.equal((await fetch(url,{headers:{Authorization},method:'POST'})).status,405);
 }
 assert.equal(reads,0);
 const headers={Authorization,'Accept-Encoding':'gzip'},res=await fetch(path,{headers});
 assert.equal(res.status,200);assert.equal(res.headers.get('content-encoding'),'gzip');
 assert.match(res.headers.get('cache-control'),/private/);assert.equal(res.headers.get('vary'),'Authorization, Accept-Encoding');
 const x=await res.json();assert.equal(x.payload.names['1'],'Example');
 const etag=res.headers.get('etag');
 assert.equal((await fetch(path,{headers:{...headers,'If-None-Match':etag}})).status,304);
 const identity=await fetch(path,{headers:{Authorization,'Accept-Encoding':'identity','If-None-Match':etag}});
 assert.equal(identity.status,200);assert.notEqual(identity.headers.get('etag'),etag);assert.deepEqual(await identity.json(),x);
 const head=await fetch(path,{headers,method:'HEAD'});assert.equal(head.headers.get('content-length'),res.headers.get('content-length'));assert.equal(await head.text(),'');
});

test('global search summary preserves exact names and groups, not terrain or markers',async()=>{
 const f=fixture(),codes=['BPRE','BPEE','IPKE','CPUE'],calls=[];
 const directories=Object.fromEntries(codes.map((code,i)=>[code,{names:{[i]:code},groups:{[code]:[String(i)]},overview:{private:'not in search'},markers:[{x:3,z:4}],unit:32}]));
 const api=createMapApi(f.root,f.read,{verifiedReader:{async directory(code){calls.push(code);return directories[code]}}});
 const [a,b]=await Promise.all([api(prefix+'/places',''),api(prefix+'/places','')]);
 assert.equal(a.status,200);assert.equal(a.etag,b.etag);assert.equal(calls.length,4);
 const x=JSON.parse(a.data);assert.deepEqual(x,{schema:1,release:await open(api),places:Object.fromEntries(codes.map(code=>[code,directories[code].names])),groups:Object.fromEntries(codes.map(code=>[code,directories[code].groups]))});
 assert.equal((await api(prefix+'/places','extra=1')).status,400);
});
