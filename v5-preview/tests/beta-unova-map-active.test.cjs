'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib'),crypto=require('node:crypto');
const {parsePointer,archiveKey,createActiveUnova}=require('../beta-unova-map-active.cjs');
const {signGet}=require('../beta-map-storage.cjs'),{createServer}=require('../beta-server.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function fixture(name,image,source=null){
 const d=source||{zoneDirectory:[{name,zone:1,regional:[[0,2,3]]}],matrices:{0:[{x:2,y:3,location:name}]},stitchedImages:{'0_2_3':'terrain.png'}},html='<script>const D='+JSON.stringify(d)+';const $=id=>document.getElementById(id);</script>';
 const local=[],central=[];let offset=0;
 for(const [name,value] of [['unova_overview.html',html],['terrain.png',image]]){
  const n=Buffer.from(name),b=Buffer.from(value),c=zlib.deflateRawSync(b),h=Buffer.alloc(30),q=Buffer.alloc(46);
  h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(8,8);h.writeUInt32LE(c.length,18);h.writeUInt32LE(b.length,22);h.writeUInt16LE(n.length,26);
  q.writeUInt32LE(0x02014b50);q.writeUInt16LE(20,4);q.writeUInt16LE(20,6);q.writeUInt16LE(8,10);q.writeUInt32LE(c.length,20);q.writeUInt32LE(b.length,24);q.writeUInt16LE(n.length,28);q.writeUInt32LE(offset,42);
  local.push(h,n,c);central.push(q,n);offset+=h.length+n.length+c.length;
 }
 const dir=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(2,8);end.writeUInt16LE(2,10);end.writeUInt32LE(dir.length,12);end.writeUInt32LE(offset,16);
 const buffer=Buffer.concat([...local,dir,end]),pin={sha256:sha(buffer),bytes:buffer.length,kind:'unova-zip'};return {buffer,pin,raw:Buffer.from(JSON.stringify(pin))};
}
const a=fixture('Synthetic town','old'),b=fixture('New synthetic town','new');
test('strict canonical Unova pointer and fixed digest archive path',()=>{
 assert.deepEqual(parsePointer(a.raw),a.pin);
 for(const raw of [Buffer.from(' '+a.raw),Buffer.from(JSON.stringify({...a.pin,kind:'index'})),Buffer.from(JSON.stringify({...a.pin,bytes:100*1048576+1})),Buffer.from(JSON.stringify({...a.pin,extra:1})),Buffer.from(JSON.stringify({...a.pin,sha256:'../secret'})),Buffer.from('x'.repeat(513))])assert.equal(parsePointer(raw),null);
 assert.equal(archiveKey(a.pin.sha256),'maps/v1/unova/archives/'+a.pin.sha256+'.zip');
 assert.throws(()=>archiveKey('../secret'));
 const cfg={bucket:'fixture-bucket',endpoint:'https://t3.storageapi.dev',region:'auto',accessKey:'fixture-key',secretKey:'fixture-secret'};
 assert.match(signGet(cfg,archiveKey(a.pin.sha256)).url,/\/maps\/v1\/unova\/archives\//);
 assert.match(signGet(cfg,'maps/v1/unova/active.json').url,/unova\/active\.json$/);
 assert.throws(()=>signGet(cfg,'maps/v1/inbox/approved.json'));
});
test('coalesces refresh and retains verified fallback/last good release on bad archives',async()=>{
 let clock=0,ptr=null,data=null,reads=0,fall=0;
 const read=createActiveUnova({readPointer:async()=>{reads++;return ptr},readArchive:async()=>data,readFallback:async()=>{fall++;return a.buffer},fallbackPin:a.pin,now:()=>clock,refreshMs:1000});
 const [one,two]=await Promise.all([read(),read()]);assert.equal(one,two);assert.equal(one.release,a.pin.sha256);assert.equal(reads,1);assert.equal(fall,1);
 clock=1001;ptr=b.raw;data=a.buffer;assert.equal((await read()).release,a.pin.sha256);
 clock=2002;data=b.buffer;const next=await read();assert.equal(next.release,b.pin.sha256);assert.equal(JSON.parse(next.catalog).areas[0].name,'New synthetic town');assert.equal((await next.index.image(0)).data.toString(),'new');
 clock=3003;ptr=null;assert.equal(await read(),next);assert.equal(fall,1);
});
test('authenticated current endpoints reject mixed image releases and never expose source paths',async t=>{
 let clock=0,current=a,fetches=0;
 const password='synthetic-test-password-123',headers={Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')};
 const server=createServer({password,unovaAutoActivate:true,unovaPointerRead:async()=>{fetches++;return current.raw},unovaReleaseRead:async()=>current.buffer,now:()=>clock});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r))});
 const base='http://127.0.0.1:'+server.address().port+'/api/unova-map/current';
 assert.equal((await fetch(base+'/catalog')).status,401);assert.equal(fetches,0);
 assert.equal((await fetch(base+'/image/0',{headers})).status,400);assert.equal(fetches,0);
 const result=await fetch(base+'/catalog',{headers});assert.equal(result.status,200);const catalog=await result.json();assert.equal(catalog.release,a.pin.sha256);assert.doesNotMatch(JSON.stringify(catalog),/terrain\.png/);
 assert.equal(await (await fetch(base+'/image/0?release='+catalog.release,{headers})).text(),'old');
 current=b;clock=31000;
 const meta=await (await fetch(base+'/release',{headers})).json();assert.equal(meta.release,b.pin.sha256);
 assert.equal((await fetch(base+'/image/0?release='+catalog.release,{headers})).status,409);
 assert.equal(await (await fetch(base+'/image/0?release='+meta.release,{headers})).text(),'new');
 assert.equal((await fetch(base+'/image/0?release='+meta.release+'&key=secret',{headers})).status,400);
 assert.equal((await fetch(base+'/release',{headers,method:'POST'})).status,405);
});
test('opt-in current endpoint is not offered for normal pinned hosting',async t=>{
 let calls=0;const password='synthetic-test-password-123',headers={Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')};
 const server=createServer({password,unovaPointerRead:async()=>{calls++;return a.raw},unovaReleaseRead:async()=>a.buffer});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r))});
 const url='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(url+'/api/unova-map/current/catalog',{headers})).status,404);assert.equal(calls,0);
});

test('startup verification prewarms the active Unova snapshot rather than fetching the unused fallback',async t=>{
 let pointers=0,archives=0,fallbackFetches=0;
 const password='synthetic-test-password-123',headers={Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')};
 const server=createServer({password,unovaAutoActivate:true,verifyMapOnStart:true,mapBucketConfig:{bucket:'fixture-bucket',endpoint:'https://t3.storageapi.dev',region:'auto',accessKey:'fixture-key',secretKey:'fixture-secret'},mapFetch:async()=>{fallbackFetches++;throw Error('unused fallback')},unovaPointerRead:async()=>{pointers++;return a.raw},unovaReleaseRead:async()=>{archives++;return a.buffer}});
 assert.equal(pointers,1);
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r))});
 const base='http://127.0.0.1:'+server.address().port+'/api/unova-map/current';
 const result=await fetch(base+'/catalog',{headers});assert.equal(result.status,200);assert.equal((await result.json()).release,a.pin.sha256);
 assert.equal(pointers,1);assert.equal(archives,1);assert.equal(fallbackFetches,0);
});

test('active Unova catalog negotiates cached gzip without changing its digest-bound data or auth',async t=>{
 let archives=0;
 const password='synthetic-test-password-123',auth='Basic '+Buffer.from('beta:'+password).toString('base64');
 const server=createServer({password,unovaAutoActivate:true,unovaPointerRead:async()=>a.raw,unovaReleaseRead:async()=>{archives++;return a.buffer}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r))});
 const base='http://127.0.0.1:'+server.address().port+'/api/unova-map/current';
 const request=(path,encoding,extra={},method='GET')=>new Promise((resolve,reject)=>{
  const req=require('node:http').request(base+path,{method,headers:{Authorization:auth,'Accept-Encoding':encoding,...extra}},res=>{const parts=[];res.on('data',b=>parts.push(b));res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(parts)}));res.on('error',reject)});req.on('error',reject);req.end();
 });
 const identity=await request('/catalog','gzip;q=0'),gzip=await request('/catalog','gzip');
 assert.equal(identity.status,200);assert.equal(identity.headers['content-encoding'],undefined);assert.equal(gzip.status,200);assert.equal(gzip.headers['content-encoding'],'gzip');
 assert.equal(gzip.headers.vary,'Authorization, Accept-Encoding');assert.equal(identity.headers.vary,gzip.headers.vary);
 assert.match(gzip.headers['cache-control'],/private, no-cache, must-revalidate/);
 assert.deepEqual(zlib.gunzipSync(gzip.body),identity.body);assert.ok(gzip.body.length<identity.body.length);
 assert.equal(Number(gzip.headers['content-length']),gzip.body.length);assert.notEqual(gzip.headers.etag,identity.headers.etag);
 const hash=body=>require('node:crypto').createHash('sha256').update(body).digest('hex');
 assert.equal(identity.headers.etag,'"identity-'+hash(identity.body)+'"');
 assert.equal(gzip.headers.etag,'"gzip-'+hash(gzip.body)+'"');
 const obsolete='"sha256-'+a.pin.sha256+'-catalog5-catalog"';
 const revalidated=await request('/catalog','identity',{'If-None-Match':obsolete});
 assert.equal(revalidated.status,200);assert.deepEqual(revalidated.body,identity.body);
 const same=await request('/catalog','identity',{'If-None-Match':identity.headers.etag});
 assert.equal(same.status,304);assert.equal(same.body.length,0);
 const matched=await request('/catalog','gzip',{'If-None-Match':gzip.headers.etag});assert.equal(matched.status,304);
 const mismatch=await request('/catalog','identity',{'If-None-Match':gzip.headers.etag});assert.equal(mismatch.status,200);
 const head=await request('/catalog','gzip',{},'HEAD');assert.equal(head.status,200);assert.equal(head.headers['content-length'],gzip.headers['content-length']);assert.equal(head.body.length,0);
 assert.equal((await request('/catalog','gzip',{Authorization:'invalid'})).status,401);
 const image=await request('/image/0?release='+a.pin.sha256,'gzip');assert.equal(image.status,200);assert.equal(image.headers['content-encoding'],undefined);assert.equal(image.body.toString(),'old');
 assert.equal(archives,1);
});

test('pinned fallback catalog revalidates rendered JSON, not the immutable archive',async t=>{
 const archive=require('../beta-map-archive.cjs'),read=archive.createArchiveReader;
 // Only replace the archive input; exercise the real catalog builder and HTTP handler.
 t.mock.method(archive,'createArchiveReader',()=>read(async()=>a.buffer));
 const password='synthetic-test-password-123',Authorization='Basic '+Buffer.from('beta:'+password).toString('base64');
 const server=createServer({password});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r))});
 const url='http://127.0.0.1:'+server.address().port+'/api/unova-map/v122';
 const img=await fetch(url+'/image/0',{headers:{Authorization}});
 assert.equal(img.status,200);
 const legacy=img.headers.get('etag').replace(/-0"$/,'-catalog"');
 const fresh=await fetch(url+'/catalog',{headers:{Authorization,'If-None-Match':legacy}});
 assert.equal(fresh.status,200);
 const bytes=Buffer.from(await fresh.arrayBuffer()),tag=fresh.headers.get('etag');
 assert.equal(tag,'"identity-'+require('node:crypto').createHash('sha256').update(bytes).digest('hex')+'"');
 assert.equal(JSON.parse(bytes).areas[0].name,'Synthetic town');
 assert.equal((await fetch(url+'/catalog',{headers:{Authorization,'If-None-Match':tag}})).status,304);
 assert.equal((await fetch(url+'/image/0',{headers:{Authorization,'If-None-Match':img.headers.get('etag')}})).status,304);
});


function wideCatalogFixture(zones,actorsPerZone){
 const source={zoneDirectory:[],matrices:{},interiorArtwork:{zones:{}},nativeEntities:{zones:{},records:{}}};
 for(let i=0;i<zones;i++){
  const zone=1000+i,name='Synthetic area '+i;
  source.zoneDirectory.push({zone,name});source.interiorArtwork.zones[zone]={'0_0':{path:'terrain.png'}};
  source.nativeEntities.zones[zone]=[];
  for(let j=0;j<actorsPerZone;j++){
   const key=zone+':actor:'+j;source.nativeEntities.zones[zone].push(key);
   source.nativeEntities.records[key]={kind:'actor',id:j,sprite:12,anchor:[0,0,j%32,Math.floor(j/32)],script:1};
  }
 }
 return fixture('Synthetic area 0','synthetic',source);
}

test('grown active and fallback catalogs remain available while oversized decoded catalogs fail closed',async()=>{
 const grown=wideCatalogFixture(110,90),huge=wideCatalogFixture(400,120);
 const build=require('../beta-map-catalog.cjs').buildCatalog,index=require('../beta-map-archive.cjs').indexArchive;
 const grownBytes=Buffer.byteLength(JSON.stringify({...await build(index(grown.buffer)),release:grown.pin.sha256}));
 const hugeBytes=Buffer.byteLength(JSON.stringify({...await build(index(huge.buffer)),release:huge.pin.sha256}));
 assert(grownBytes>1048576&&grownBytes<4*1048576,'fixture must reproduce production size regression: '+grownBytes);
 assert(hugeBytes>4*1048576,'oversize fixture: '+hugeBytes);
 const events=[];let now=0,current=grown;
 const read=createActiveUnova({readPointer:async()=>current.raw,readArchive:async()=>current.buffer,readFallback:async()=>grown.buffer,fallbackPin:grown.pin,now:()=>now,refreshMs:1000,report:x=>events.push(x)});
 const initial=await read();assert(initial,'grown catalog should activate');assert.equal(initial.release,grown.pin.sha256);assert.equal(initial.catalog.length,grownBytes);
 assert.equal((await initial.index.image(0)).data.toString(),'synthetic');
 current=huge;now=1001;assert.equal(await read(),initial);assert(events.includes('unova-active-release-unavailable'));assert(events.includes('unova-active-release-catalog-size-retained-snapshot'));
 const fallback=createActiveUnova({readPointer:async()=>null,readArchive:async()=>null,readFallback:async()=>grown.buffer,fallbackPin:grown.pin});
 assert.equal((await fallback()).release,grown.pin.sha256);
 const rejected=createActiveUnova({readPointer:async()=>huge.raw,readArchive:async()=>huge.buffer,readFallback:async()=>huge.buffer,fallbackPin:huge.pin});
 assert.equal(await rejected(),null);
});

test('browser streaming reader accepts the grown map catalog without relaxing ordinary reference limits',async()=>{
 const fs=require('node:fs'),vm=require('node:vm'),html=fs.readFileSync(require.resolve('../unova-local-review.html'),'utf8');
 const start=html.indexOf('async function readHostedCatalog('),end=html.indexOf('function mountHostedCatalog(',start);
 assert(start>=0&&end>start,'reader must remain isolated and independently testable');
 const context=vm.createContext({TextDecoder});vm.runInContext(html.slice(start,end),context);
 const response=n=>new Response(JSON.stringify({padding:'x'.repeat(n)}),{headers:{'Content-Type':'application/json'}});
 const read=context.readUnovaHostedCatalog||context.readHostedCatalog;
 assert.equal((await read(response(1109315))).padding.length,1109315);
 await assert.rejects(context.readHostedCatalog(response(1109315)),/size limit/);
 await assert.rejects(context.readUnovaHostedCatalog(response(4*1048576)),/size limit/);
 await assert.rejects(context.readUnovaHostedCatalog(new Response('not json',{headers:{'Content-Type':'text/html'}})),/Unexpected/);
});

test('authenticated HTTP catalog and image endpoints serve the expanded Unova reference',async t=>{
 const grown=wideCatalogFixture(110,90),archive=require('../beta-map-archive.cjs'),read=archive.createArchiveReader;
 t.mock.method(archive,'createArchiveReader',()=>read(async()=>grown.buffer));
 const password='synthetic-test-password-123',Authorization='Basic '+Buffer.from('beta:'+password).toString('base64');
 const server=createServer({password,unovaAutoActivate:true,unovaPointerRead:async()=>grown.raw,unovaReleaseRead:async()=>grown.buffer});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{server.closeAllConnections();return new Promise(r=>server.close(r))});
 const base='http://127.0.0.1:'+server.address().port+'/api/unova-map';
 assert.equal((await fetch(base+'/current/catalog')).status,401);
 for(const version of ['current','v122']){
  const result=await fetch(base+'/'+version+'/catalog',{headers:{Authorization}});
  assert.equal(result.status,200);const data=await result.text();assert(Buffer.byteLength(data)>1048576&&Buffer.byteLength(data)<4*1048576);
  const catalog=JSON.parse(data);assert.equal(catalog.areas.length,110);
  assert.equal(catalog.release,version==='current'?grown.pin.sha256:undefined);
  const img=await fetch(base+'/'+version+'/image/0'+(version==='current'?'?release='+grown.pin.sha256:''),{headers:{Authorization}});
  assert.equal(img.status,200);assert.equal(await img.text(),'synthetic');
 }
});

test('warm pinned Unova images remain responsive during a blocked archive refresh',async t=>{
 let now=0,reads=0,unblock,started;
 const blocked=new Promise(r=>unblock=r),entered=new Promise(r=>started=r);
 const password='synthetic-test-password-123',Authorization='Basic '+Buffer.from('beta:'+password).toString('base64');
 const server=createServer({password,unovaAutoActivate:true,now:()=>now,unovaPointerRead:async()=>now?b.raw:a.raw,unovaReleaseRead:async()=>{reads++;if(now){started();await blocked;return b.buffer}return a.buffer}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{unblock();server.closeAllConnections();return new Promise(r=>server.close(r))});
 const url='http://127.0.0.1:'+server.address().port+'/api/unova-map/current';
 const get=p=>fetch(url+p,{headers:{Authorization}}),img='/image/0?release=';
 const initial=await (await get('/catalog')).json();assert.equal(initial.release,a.pin.sha256);
 now=31000;const refresh=get('/release');await entered;
 let timer;try{
  const image=await Promise.race([get(img+a.pin.sha256),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Pinned image waited for blocked archive')),500)})]);
  assert.equal(image.status,200);assert.equal(await image.text(),'old');assert.equal(reads,2);
 }finally{clearTimeout(timer);unblock()}
 const next=await (await refresh).json();assert.equal(next.release,b.pin.sha256);
 assert.equal((await get(img+a.pin.sha256)).status,409);assert.equal(await (await get(img+b.pin.sha256)).text(),'new');
});

test('first matching Unova pin begins background verification and unknown pin waits',async()=>{
 let now=0,reads=0,unblock;const blocked=new Promise(r=>unblock=r);
 const read=createActiveUnova({now:()=>now,refreshMs:1000,readPointer:async()=>now?b.raw:a.raw,readArchive:async()=>{reads++;if(now){await blocked;return b.buffer}return a.buffer},readFallback:async()=>a.buffer,fallbackPin:a.pin});
 const old=await read();now=1001;let timer;
 try{
  const pinned=await Promise.race([read(a.pin.sha256),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Matching pin blocked on archive')),500)})]);
  assert.equal(pinned,old);assert.equal(reads,2);
  const candidate=read(b.pin.sha256);let finished=false;candidate.then(()=>{finished=true});await new Promise(r=>setImmediate(r));assert.equal(finished,false);
  unblock();assert.equal((await candidate).release,b.pin.sha256);assert.equal(reads,2);
 }finally{clearTimeout(timer);unblock()}
});

test('Unova release diagnostics retain last verified bytes and reject a conflicting same-digest pointer without downloading',async()=>{
 const events=[];let clock=0,ptr=null,archive=null,fallback=null,downloads=0;
 const read=createActiveUnova({readPointer:async()=>{if(ptr instanceof Error)throw ptr;return ptr},
  readArchive:async()=>{downloads++;if(archive instanceof Error)throw archive;return archive},
  readFallback:async()=>fallback,fallbackPin:a.pin,now:()=>clock,refreshMs:1000,report:x=>events.push(x)});
 const check=async (codes,snapshot)=>{assert.equal(await read(),snapshot);assert.deepEqual(events.splice(0),codes);clock+=1001};
 await check(['unova-active-release-unavailable','unova-active-release-pointer-unavailable-no-snapshot','unova-fallback-unavailable','unova-fallback-archive-unavailable-no-snapshot'],null);
 fallback=a.buffer;
 const initial=await read();assert.equal(initial.release,a.pin.sha256);
 assert.deepEqual(events.splice(0),['unova-active-release-unavailable','unova-active-release-pointer-unavailable-no-snapshot','unova-fallback-verified']);clock+=1001;
 ptr=Buffer.from(JSON.stringify({...a.pin,bytes:a.pin.bytes+1}));
 const n=downloads;
 await check(['unova-active-release-unavailable','unova-active-release-pointer-conflict-retained-snapshot'],initial);
 assert.equal(downloads,n,'same digest with conflicting length must not fetch archive bytes');
 ptr=Buffer.from('{}');
 await check(['unova-active-release-unavailable','unova-active-release-pointer-invalid-retained-snapshot'],initial);
 ptr=Error('signed-url fixture-secret');
 await check(['unova-active-release-unavailable','unova-active-release-pointer-read-retained-snapshot'],initial);
 ptr=b.raw;archive=Error('fixture-secret');
 await check(['unova-active-release-unavailable','unova-active-release-archive-read-retained-snapshot'],initial);
 archive=null;
 await check(['unova-active-release-unavailable','unova-active-release-archive-unavailable-retained-snapshot'],initial);
 archive=a.buffer;
 await check(['unova-active-release-unavailable','unova-active-release-archive-integrity-retained-snapshot'],initial);
 const bad=Buffer.alloc(40),pin={sha256:sha(bad),bytes:bad.length,kind:'unova-zip'};
 ptr=Buffer.from(JSON.stringify(pin));archive=bad;
 await check(['unova-active-release-unavailable','unova-active-release-archive-index-retained-snapshot'],initial);
 ptr=b.raw;archive=b.buffer;
 const next=await read();assert.equal(next.release,b.pin.sha256);assert.deepEqual(events,['unova-active-release-verified']);
});

test('map publisher CI stages the same trusted reader dependencies as its container',()=>{
 const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'../..');
 const docker=fs.readFileSync(path.join(root,'tools/private-map-publisher/Dockerfile'),'utf8');
 const workflow=fs.readFileSync(path.join(root,'.github/workflows/private-map-publisher.yml'),'utf8');
 const readerLine=docker.split('\n').find(line=>line.startsWith('COPY ')&&line.endsWith(' /app/reader/'));
 const preflight=workflow.match(/cp v5-preview\/\{([^}]+)\} "\$stage\/reader\//);
 assert.ok(readerLine&&preflight,'both isolated reader copy declarations must exist');
 const containerFiles=readerLine.split(/\s+/).filter(x=>x.startsWith('v5-preview/')).map(x=>x.slice('v5-preview/'.length)).sort();
 const preflightFiles=preflight[1].split(',').sort();
 assert.deepEqual(preflightFiles,containerFiles);
 assert.ok(containerFiles.includes('v5-guide-arrival-references.js'),'catalog requires the shared arrival registry');
 for(const name of containerFiles){
  assert.ok(fs.existsSync(path.join(root,'v5-preview',name)),name);
  assert.equal(workflow.split("'v5-preview/"+name+"'").length-1,2,name+' must trigger both publisher checks');
 }
});
