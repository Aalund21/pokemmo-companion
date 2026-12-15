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
