'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),crypto=require('node:crypto');
const {createServer,createUnovaReader}=require('../beta-server.cjs');
const password='synthetic-test-password-123';
const auth='Basic '+Buffer.from('beta:'+password).toString('base64');
test('private checkpoint verifies size and digest, rejects wrong data, and retries missing files',async t=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'unova-pin-'));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const file=path.join(dir,'map.zip'),data=Buffer.from('synthetic-map-not-game-assets');
 const pin={bytes:data.length,sha:crypto.createHash('sha256').update(data).digest('hex')};
 const read=createUnovaReader(file,pin);
 assert.equal(await read(),null);
 await fs.writeFile(file,Buffer.alloc(data.length,1));assert.equal(await read(),null);
 await fs.writeFile(file,Buffer.alloc(data.length+1));assert.equal(await read(),null);
 await fs.writeFile(file,data);const [a,b]=await Promise.all([read(),read()]);assert.deepEqual(a,data);assert.equal(a,b);
 assert.equal(await createUnovaReader('relative.zip',pin)(),null);
});
async function start(t,options){
 const server=createServer(options);
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve))});
 return 'http://127.0.0.1:'+server.address().port;
}
test('Unova route is private, allowlisted, read-only and fails closed when unprovisioned',async t=>{
 const url=await start(t,{password});
 const get=(p,options={})=>fetch(url+p,options);
 assert.equal((await get('/unova-local-review.html')).status,401);
 assert.equal((await get('/api/unova-checkpoint/v122')).status,401);
 const page=await get('/unova-local-review.html',{headers:{Authorization:auth}});
 assert.equal(page.status,200);assert.match(page.headers.get('content-security-policy'),/connect-src 'self'/);
 const html=await page.text();assert.match(html,/openHosted\(\)/);assert.match(html,/\/api\/unova-checkpoint\/v122/);
 assert.match(html,/Offline fallback/);assert.match(html,/frame\.setAttribute\('sandbox','allow-scripts'\)/);
 const missing=await get('/api/unova-checkpoint/v122',{headers:{Authorization:auth}});
 assert.equal(missing.status,503);assert.equal(missing.headers.get('cache-control'),'no-store');
 assert.equal((await get('/api/unova-checkpoint/v122',{method:'POST',headers:{Authorization:auth}})).status,405);
 assert.equal((await get('/api/unova-checkpoint/v121',{headers:{Authorization:auth}})).status,404);
 assert.equal((await get('/unova_overview_v122.zip',{headers:{Authorization:auth}})).status,404);
 const open=await start(t,{});assert.equal((await fetch(open+'/api/unova-checkpoint/v122')).status,404);
});
test('only authenticated embedded Guide and Map views permit same-origin framing',async t=>{
 const url=await start(t,{password}),headers={Authorization:auth};
 for(const [path,xfo,csp] of [['/','DENY',"'none'"],['/unova-local-review.html','DENY',"'none'"],['/unova-local-review.html?guide=1','SAMEORIGIN',"'self'"],['/unova-local-review.html?map=1','SAMEORIGIN',"'self'"]]){
  const r=await fetch(url+path,{headers});
  assert.equal(r.status,200);
  assert.equal(r.headers.get('x-frame-options'),xfo);
  assert.ok(r.headers.get('content-security-policy').includes('frame-ancestors '+csp));
 }
 assert.equal((await fetch(url+'/unova-local-review.html?guide=1')).status,401);
 assert.equal((await fetch(url+'/unova-local-review.html?map=1')).status,401);
});
test('Docker explicitly ships the standalone viewer, not the private archive',async()=>{
 const docker=await fs.readFile(path.join(__dirname,'../Dockerfile'),'utf8');
 assert.match(docker,/COPY[^\n]* unova-local-review\.html \.\//);
 assert.doesNotMatch(docker,/COPY[^\n]*(?:unova_overview|\.zip)/);
});

test('indexed player endpoints remain private, read-only, exact-path and fail closed without archive',async t=>{
 const url=await start(t,{password}),headers={Authorization:auth};
 for(const route of ['/api/unova-map/v122/catalog','/api/unova-map/v122/image/0']){
  assert.equal((await fetch(url+route)).status,401);
  assert.equal((await fetch(url+route,{headers})).status,503);
  assert.equal((await fetch(url+route,{headers,method:'POST'})).status,405);
 }
 for(const route of ['/api/unova-map/v122/image/01','/api/unova-map/v122/image/-1','/api/unova-map/v122/image/private.csv','/api/unova-map/v123/catalog'])assert.equal((await fetch(url+route,{headers})).status,404);
 const open=await start(t,{});assert.equal((await fetch(open+'/api/unova-map/v122/catalog')).status,404);
});

test('catalog loader accepts missing Content-Length but bounds actual decoded bytes',async()=>{
 const html=await fs.readFile(path.join(__dirname,'../unova-local-review.html'),'utf8');
 const start=html.indexOf('async function readHostedCatalog(response,limit=1024*1024){'),end=html.indexOf('async function openHosted(){',start);
 assert.ok(start>=0&&end>start);
 const [read,readUnova]=new Function(html.slice(start,end)+';return [readHostedCatalog,readUnovaHostedCatalog];')();
 const payload=JSON.stringify({version:'v122',areas:[{name:'Café'}]});
 const headers={'content-type':'application/json; charset=utf-8'};
 const response=new Response(payload,{headers});
 assert.equal(response.headers.get('content-length'),null);
 assert.deepEqual(await read(response),JSON.parse(payload));
 const bytes=Buffer.from(payload),split=bytes.indexOf(Buffer.from('é'))+1;
 const stream=new ReadableStream({start(c){c.enqueue(bytes.subarray(0,split));c.enqueue(bytes.subarray(split));c.close()}});
 assert.deepEqual(await read(new Response(stream,{headers})),JSON.parse(payload));
 assert.deepEqual(await read(new Response(payload,{headers:{...headers,'content-length':'9','content-encoding':'gzip'}})),JSON.parse(payload));
 await assert.rejects(read(new Response('x'.repeat(1024*1024+1),{headers})),/size limit/);
 const expanded={version:'v122',padding:'x'.repeat(1024*1024+1)};
 assert.deepEqual(await readUnova(new Response(JSON.stringify(expanded),{headers})),expanded);
 await assert.rejects(readUnova(new Response('x'.repeat(4*1024*1024+1),{headers})),/size limit/);
 await assert.rejects(read(new Response('',{headers})),/Empty map catalog/);
 await assert.rejects(read(new Response('<html>proxy error</html>',{headers:{'content-type':'text/html'}})),/response type/);
 await assert.rejects(read(new Response('{broken',{headers})),SyntaxError);
});

test('NPC references endpoint is private, read-only, and exact-area scoped',async t=>{
 const url=await start(t,{password}),headers={Authorization:auth},endpoint='/api/unova-map/v122/npc-references';
 assert.equal((await fetch(url+endpoint+'?area=Shopping%20Mall')).status,401);
 assert.equal((await fetch(url+endpoint+'?area=Shopping%20Mall',{headers,method:'POST'})).status,405);
 assert.equal((await fetch(url+endpoint,{headers})).status,400);
 assert.equal((await fetch(url+endpoint+'?area='+encodeURIComponent('../beta-server.cjs'),{headers})).status,404);
 const response=await fetch(url+endpoint+'?area=Shopping%20Mall',{headers});
 assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');
 const ref=await response.json();assert.equal(ref.area,'Shopping Mall Nine');
 assert.equal(ref.trainers.find(t=>t.id===ref.scriptLinks['3097']).name,'Waiter Bert');assert.equal(ref.shops.length,5);
 const open=await start(t,{});assert.equal((await fetch(open+endpoint+'?area=Shopping%20Mall')).status,404);
});

test('regional map NPC endpoint enforces authentication, methods and exact region scope',async t=>{
 const url=await start(t,{password}),headers={Authorization:auth},endpoint='/api/map-npc-references';
 assert.equal((await fetch(url+endpoint+'?region=Kanto&area=Route%203')).status,401);
 assert.equal((await fetch(url+endpoint+'?region=Kanto&area=Route%203',{headers,method:'POST'})).status,405);
 assert.equal((await fetch(url+endpoint+'?area=Route%203',{headers})).status,400);
 assert.equal((await fetch(url+endpoint+'?region=__proto__&area=Route%203',{headers})).status,400);
 assert.equal((await fetch(url+endpoint+'?region=Kanto&area=Route%20202',{headers})).status,404);
 for(const [region,area,name] of [['Kanto','Route 3','Lass Janice'],['Hoenn','Route 102','Youngster Calvin'],['Johto','Route 30','Youngster Joey'],['Sinnoh','Route 202','Youngster Tristan']]){
  const response=await fetch(url+endpoint+'?'+new URLSearchParams({region,area}),{headers});
  assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');
  const ref=await response.json();assert.equal(ref.region,region);assert.equal(ref.area,area);assert.ok(ref.trainers.some(t=>t.name===name));assert.deepEqual(ref.scriptLinks,{});
 }
 const open=await start(t,{});assert.equal((await fetch(open+endpoint+'?region=Kanto&area=Route%203')).status,404);
});

test('Unova map item references use the exact area and retain floor and requirements without tile claims',async t=>{
 const url=await start(t,{password}),headers={Authorization:auth},endpoint='/api/unova-map/collectibles';
 const query=area=>endpoint+'?'+new URLSearchParams({area});
 assert.equal((await fetch(url+query('Mistralton Cave'))).status,401);
 assert.equal((await fetch(url+query('Mistralton Cave'),{method:'POST',headers})).status,405);
 assert.equal((await fetch(url+query('Mistralton'),{headers})).status,404);
 assert.equal((await fetch(url+query('Route 202'),{headers})).status,404);
 const caveResponse=await fetch(url+query('Mistralton Cave'),{headers});
 assert.equal(caveResponse.status,200);assert.equal(caveResponse.headers.get('cache-control'),'private, no-store');
 const cave=await caveResponse.json();
 assert.deepEqual(Object.keys(cave),['area','requestedArea','items']);
 assert.equal(cave.items.length,13);
 const hyper=cave.items.find(i=>i.name==='Hyper Potion');
 assert.deepEqual(hyper.requires,['Strength']);assert.equal(hyper.floor,'1F');
 assert.equal(cave.items.find(i=>i.name==='Super Repel').requires,null);
 assert.ok(cave.items.every(i=>!('x' in i)&&!('y' in i)&&!('tile' in i)));
 const road=await (await fetch(url+query('Route 9'),{headers})).json();
 assert.equal(road.items.filter(i=>i.name==='TM Fling'&&i.kind==='gift').length,1);
 assert.equal(road.items.filter(i=>i.name==='Lemonade'&&i.kind==='hidden').length,1);
 const guides=require('../reference/challenge-reference.json').collectionGuides;
 for(const [area,id] of [['Route 7','route-7'],['Twist Mountain','twist-mountain'],['Icirrus City','icirrus-city'],['Dragonspiral Tower','dragonspiral-tower'],['Route 4','route-4'],['Desert Resort','desert-resort'],['Relic Castle','relic-castle'],['Nimbasa City','nimbasa-city'],['Anville Town','anville-town'],['Route 16','route-16'],['Route 5','route-5'],['Castelia City','castelia-city'],['Nacrene City','nacrene-city'],['Driftveil Drawbridge','driftveil-drawbridge'],['Driftveil City','driftveil-city'],['Cold Storage','cold-storage']]){
  const response=await fetch(url+query(area),{headers});
  assert.equal(response.status,200);
  const ref=await response.json(),canonical=require('../routes/unova-'+id+'.json');
  assert.deepEqual(ref.guide,guides['unova:'+id]);
  assert.deepEqual(ref.items.map(i=>i.name),canonical.items.filter(i=>i.reportedUnavailable!==true).map(i=>i.name),'guidance must not create or duplicate active pickup rows');
  for(const i of canonical.items.filter(i=>i.reportedUnavailable===true))assert(!ref.items.some(x=>x.id===i.id));
  assert.ok(ref.items.every(i=>!('x' in i)&&!('y' in i)&&!('tile' in i)));
  if(id==='cold-storage')assert.deepEqual(ref.items.filter(i=>i.name==='Super Potion').map(i=>[i.kind,i.floor]),[['hidden','Exterior'],['item','Storage Building']]);
  if(id==='dragonspiral-tower'){
   assert.equal(ref.items.filter(i=>i.floor==='5F'&&i.name==='Stardust').length,2);
   assert.deepEqual(ref.items.filter(i=>i.requires?.includes('Surf')).map(i=>i.name),['Heart Scale','TM - Embargo']);
  }
 }
 const open=await start(t,{});assert.equal((await fetch(open+query('Route 9'))).status,404);
});


// Approved exact portal geometry; blank synthetic terrain, no game artwork.
test('reviewed Guide gate chains require both reciprocal three-tile door pairs',async()=>{
 const html=await fs.readFile(path.join(__dirname,'../unova-local-review.html'),'utf8');
 const start=html.indexOf(' function reviewedGuideGate('),end=html.indexOf(' function guideExitMarks(',start);
 assert.ok(start>=0&&end>start);
 const gate=new Function('window',html.slice(start,end)+';return reviewedGuideGate;')({V5GuideArrivalReferences:require('../v5-guide-arrival-references.js')});
 const endpoints=[
  ['Route 3',321,'0','321:0',6.5,54.5],['Nacrene Gate',27,null,'27:0',15.5,4.5],['Nacrene Gate',27,null,'27:1',1.5,4.5],['Nacrene City',16,'0','16:10',63.5,22.5],
  ['Accumula Town',397,'0','397:5',.5,7.5],['Accumula Gate',320,null,'320:0',15.5,4.5],['Accumula Gate',320,null,'320:1',1.5,4.5],['Route 2',319,'0','319:0',25.5,39.5]
 ];
 const make=()=>{
  const areas=[];
  endpoints.forEach(([name,zone,matrix,key,x,y],i)=>{
   let a=areas.find(a=>a.name===name);
   if(!a){a={name,views:[{kind:'native',zone,matrix,w:2,h:2,cells:[{x:0,y:0,size:2}],markers:[]}]};areas.push(a);}
   const [bn,bz,bm,bk,bx,by]=endpoints[i^1];
   a.views[0].markers.push({key,type:'warp',x:x/32,y:y/32,footprint:[1,3],arrivalKey:bk,destination:{name:bn,zone:bz,matrix:bm,arrival:[bx/32,by/32]}});
  });return {version:'v122',areas};
 };
 for(const [i,j] of [[0,3],[3,0],[4,7],[7,4]]){
  const c=make(),r=gate(c,endpoints[i][0],endpoints[j][0]);
  assert.equal(r.first.m.key,endpoints[i][3]);assert.equal(r.second.m.key,endpoints[j^1][3]);
 }
 const from='Accumula Town',to='Route 2';
 assert.equal(gate(make(),from,'Nacrene City'),null);
 for(const mutate of [
  c=>{c.version='v123'},
  c=>{c.areas.find(a=>a.name==='Accumula Gate').views[0].markers[1].oneWay=true},
  c=>{c.areas.find(a=>a.name==='Accumula Gate').views[0].markers[1].conditional=true},
  c=>{c.areas.find(a=>a.name==='Accumula Gate').views[0].markers[1].destination.arrival[1]=0},
  c=>{c.areas.find(a=>a.name==='Accumula Gate').views[0].markers[1].arrivalKey='other'},
  c=>{c.areas.find(a=>a.name==='Accumula Gate').views[0].markers[0].footprint=[1,1]},
  c=>{c.areas.find(a=>a.name==='Accumula Gate').views[0].markers[0].x+=1/32},
  c=>{c.areas.find(a=>a.name==='Accumula Gate').views[0].cells=[{x:0,y:0,size:5/32}]},
  c=>{const a=c.areas.find(a=>a.name==='Accumula Gate');a.views[0].markers.push({...a.views[0].markers[0]})},
  c=>{const a=c.areas.find(a=>a.name==='Accumula Gate');a.views.push({...a.views[0]})},
  c=>{c.areas=c.areas.filter(a=>a.name!=='Route 2')}
 ]){const c=make();mutate(c);assert.equal(gate(c,from,to),null);}
});

test('repeated source map bodies remain byte-identical, region/alias scoped and private',async t=>{
 const url=await start(t,{password}),headers={Authorization:auth};
 const query=(region,area)=>'/api/map-npc-references?'+new URLSearchParams({region,area});
 const legacy='/api/unova-map/v122/npc-references?area=Shopping+Mall',items='/api/unova-map/collectibles?area=Shopping+Mall';
 const paths=[query('Kanto','Route 3'),query('Unova','Route 3'),query('Unova','Shopping Mall'),query('Unova','Shopping Mall Nine'),legacy,items];
 const bodies=await Promise.all(paths.map(async p=>{
  const r=await fetch(url+p,{headers});assert.equal(r.status,200,p);assert.equal(r.headers.get('cache-control'),'private, no-store');assert.equal(r.headers.get('vary'),'Authorization');
  const body=await r.text();assert.equal(Number(r.headers.get('content-length')),Buffer.byteLength(body));return body;
 }));
 assert.equal(JSON.parse(bodies[0]).region,'Kanto');assert.equal(JSON.parse(bodies[1]).region,'Unova');
 assert.equal(JSON.parse(bodies[2]).requestedArea,'Shopping Mall');assert.equal(JSON.parse(bodies[3]).requestedArea,'Shopping Mall Nine');
 assert.equal(bodies[2],bodies[4]);assert.ok(Array.isArray(JSON.parse(bodies[5]).items));assert.notEqual(bodies[5],bodies[4]);
 for(const [i,p] of paths.entries()){
  const warm=await fetch(url+p,{headers});assert.equal(warm.status,200);assert.equal(await warm.text(),bodies[i]);
  const head=await fetch(url+p,{headers,method:'HEAD'});assert.equal(head.status,200);assert.equal(Number(head.headers.get('content-length')),Buffer.byteLength(bodies[i]));assert.equal(await head.text(),'');
  assert.equal((await fetch(url+p)).status,401);
 }
 for(let i=0;i<2;i++){
  assert.equal((await fetch(url+query('Unova','nonexistent'),{headers})).status,404);
  assert.equal((await fetch(url+query('Unova 2','Route 3'),{headers})).status,400);
 }
 // The same warm reference still consumes the original byte quota each GET;
 // HEAD remains free, and no unapproved region is exposed by a cache key.
 const bytes=Buffer.byteLength(bodies[0]),quotaUrl=await start(t,{password,limits:{unauthorizedPerMinute:10,requestsPerMinute:100,bytesPerHour:2*bytes}});
 assert.equal(await(await fetch(quotaUrl+paths[0],{headers})).text(),bodies[0]);
 const head=await fetch(quotaUrl+paths[0],{headers,method:'HEAD'});assert.equal(head.status,200);
 assert.equal(await(await fetch(quotaUrl+paths[0],{headers})).text(),bodies[0]);
 assert.equal((await fetch(quotaUrl+paths[0],{headers})).status,429);
});
