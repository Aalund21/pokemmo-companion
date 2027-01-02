const test=require('node:test'),assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs');
test('static beta host limits files, methods and network permissions',async()=>{const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));try{const url='http://127.0.0.1:'+s.address().port;let r=await fetch(url+'/');assert.equal(r.status,200);assert.match(await r.text(),/PokeMMO Companion/);assert.match(r.headers.get('content-security-policy'),/connect-src 'none'/);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal((await fetch(url+'/v5-core.js')).status,200);assert.equal((await fetch(url+'/healthz')).status,200);for(const p of ['/tests/browser-smoke.cjs','/SYNC-DESIGN.md','/beta-server.cjs','/.gitignore','/routes/README.md','/%2e%2e%2findex.html'])assert.equal((await fetch(url+p)).status,404);assert.equal((await fetch(url+'/',{method:'POST',body:'synthetic'})).status,405);r=await fetch(url+'/index.html',{method:'HEAD'});assert.equal(r.status,200);assert.equal(await r.text(),'')}finally{await new Promise(r=>s.close(r))}});
test('optional beta password gates app assets but not health checks',async()=>{const password='synthetic-only-password-123';assert.throws(()=>createServer({password:'short'}));const s=createServer({password});await new Promise(r=>s.listen(0,'127.0.0.1',r));try{const url='http://127.0.0.1:'+s.address().port;assert.equal((await fetch(url+'/healthz')).status,200);assert.equal((await fetch(url+'/')).status,401);assert.equal((await fetch(url+'/v5-core.js')).status,401);assert.equal((await fetch(url+'/',{headers:{Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')}})).status,200)}finally{await new Promise(r=>s.close(r))}});

const toolPages=["/build-alternatives.html","/build-planning.html","/drop-route-planner.html","/ev-optimizer.html","/ev-party.html","/ev-preparation.html","/farm-roles.html","/farm-sustain.html","/item-drop-review.html","/resource-readiness.html","/rock-evidence.html"];
test('explicit farming tools are served with unchanged security headers and authenticated access',async()=>{const password='synthetic-tools-password-123';const s=createServer({password});await new Promise(r=>s.listen(0,'127.0.0.1',r));try{const url='http://127.0.0.1:'+s.address().port,headers={Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')};for(const p of toolPages){assert.equal((await fetch(url+p)).status,401,p);assert.equal((await fetch(url+p,{headers:{Authorization:'Basic invalid'}})).status,401,p);const r=await fetch(url+p,{headers});assert.equal(r.status,200,p);assert.match(r.headers.get('content-type'),/^text\/html/);assert.match(r.headers.get('content-security-policy'),/connect-src 'none'/);assert.match(r.headers.get('content-security-policy'),/form-action 'none'/);assert.equal(r.headers.get('cache-control'),'no-store');assert.equal(r.headers.get('x-frame-options'),'DENY');const body=await r.text();assert.match(body,/<html/i);for(const match of body.matchAll(/(?:src|href)="\.\/(v5-[a-z0-9-]+\.js|[a-z0-9-]+\.html)"/g)){const dep=await fetch(url+'/'+match[1],{headers});assert.equal(dep.status,200,p+' -> '+match[1]);await dep.arrayBuffer();}const head=await fetch(url+p,{headers,method:'HEAD'});assert.equal(head.status,200);assert.equal(await head.text(),'');assert.equal((await fetch(url+p,{headers,method:'POST',body:'synthetic'})).status,405);}const index=await(await fetch(url+'/',{headers})).text();for(const p of toolPages)assert.ok(index.includes('href=".'+p+'"'),p);for(const p of ['/unknown.html','/private.html','/exports/owned.json','/routes/hoenn-petalburg-woods.json','/tests/beta-server.test.cjs','/%66arm-roles.html','/farm-roles.html/','/nested/farm-roles.html'])assert.equal((await fetch(url+p,{headers})).status,404,p);}finally{await new Promise(r=>s.close(r))}});

test('hosting image includes every explicitly served standalone tool and excludes broad copies',()=>{
 const fs=require('node:fs'),path=require('node:path'),docker=fs.readFileSync(path.join(__dirname,'../Dockerfile'),'utf8'),copies=docker.split('\n').filter(l=>/^COPY\s/.test(l));
 for(const p of toolPages)assert.ok(copies.some(l=>l.split(/\s+/).includes(p.slice(1))),p+' missing from hosting image');
 assert.ok(copies.every(l=>!/(?:^|\s)(?:\.|\*|\*\.html)(?:\s|$)/.test(l.replace(/ \.\/$/,''))),'No wildcard directory or HTML copies');
});

test('gzip negotiation honors explicit exclusions and does not enable runtime compression by default',async()=>{
 const {acceptsGzip}=require('../beta-server.cjs');
 for(const [value,expected] of [[undefined,false],['gzip',true],['GZip;q=0.5',true],['br, gzip;q=0',false],['*;q=1',true],['gzip;q=0,*;q=1',false],['gzip;q=bogus',false],['identity',false]])assert.equal(acceptsGzip(value),expected);
 const s=createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));try{const r=await fetch('http://127.0.0.1:'+s.address().port+'/',{headers:{'Accept-Encoding':'gzip'}});assert.equal(r.headers.get('content-encoding'),null);assert.match(await r.text(),/PokeMMO Companion/)}finally{await new Promise(r=>s.close(r))}
});

test('hosted quotas are separate, bounded, reset after their windows and leave local defaults intact',async()=>{
 const {quota,hostingLimits}=require('../beta-server.cjs');
 let time=0;const q=quota(3,1000,()=>time);assert.equal(q(2).allowed,true);assert.deepEqual(q(2),{allowed:false,retryAfter:1});assert.equal(q(1).allowed,true);assert.equal(q(1).allowed,false);time=1000;assert.equal(q(3).allowed,true);
 assert.deepEqual(hostingLimits({}),{unauthorizedPerMinute:120,requestsPerMinute:6000,bytesPerHour:128*1048576});assert.throws(()=>hostingLimits({BETA_EGRESS_MIB_PER_HOUR:'0'}));
 const password='synthetic-quota-password-123',auth={Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')},s=createServer({password,limits:{unauthorizedPerMinute:2,requestsPerMinute:3,bytesPerHour:require('node:fs').statSync(require('node:path').join(__dirname,'../index.html')).size+1},now:()=>time});await new Promise(r=>s.listen(0,'127.0.0.1',r));
 try{const u='http://127.0.0.1:'+s.address().port,check=async(p,status,opts={})=>{const r=await fetch(u+p,opts);assert.equal(r.status,status,p);await r.arrayBuffer();return r};
 await check('/',401);await check('/',401,{headers:{'X-Forwarded-For':'192.0.2.10'}});const denied=await check('/',429,{headers:{'X-Forwarded-For':'192.0.2.11'}});assert.equal(denied.headers.get('retry-after'),'60');
 await check('/healthz',200);await check('/',200,{headers:auth});await check('/',429,{headers:auth});await check('/',200,{headers:auth,method:'HEAD'});await check('/',429,{headers:auth});await check('/healthz',200);
 time+=60000;await check('/',401);await check('/',429,{headers:auth});time+=3600000;await check('/',200,{headers:auth});
 }finally{await new Promise(r=>s.close(r))}
});

test('Brotli negotiation respects weights, explicit exclusions and fallback',()=>{
 const {encodingPreferences}=require('../beta-server.cjs');
 for(const [header,expected] of [['br, gzip',['br','gzip']],['br;q=0.4, gzip;q=1',['gzip','br']],['br;q=0, gzip;q=0.5, *;q=1',['gzip']],['*;q=0',[]],['br;q=1.001,gzip;q=bad',[]],['identity',[]]])assert.deepEqual(encodingPreferences(header),expected);
});
test('hosted static reader coalesces concurrent reads and never exceeds configured cache budget',async()=>{
 const {createAssetReader}=require('../beta-server.cjs');let calls=0;
 const reader=createAssetReader({maxBytes:4,maxEntries:2,read:async file=>{calls++;if(file==='missing')throw Error('missing');return Buffer.from(file)}});
 const rows=await Promise.all([reader('ab'),reader('ab'),reader('ab')]);assert.equal(calls,1);assert.equal(rows[0].toString(),'ab');
 await reader('cd');await reader('ab');assert.equal(calls,2);await reader('ef');await reader('ef');assert.equal(calls,4);
 await assert.rejects(reader('missing'));await assert.rejects(reader('missing'));assert.equal(calls,6);
 const uncached=createAssetReader({read:async()=>{calls++;return Buffer.from('x')}});await uncached('x');await uncached('x');assert.equal(calls,8);
});

test('hosted browser revalidation respects authentication, quotas and content identity',async()=>{
 const {matchesETag}=require('../beta-server.cjs');
 assert.equal(matchesETag('W/"a", "b"','"a"'),true);assert.equal(matchesETag('*','"a"'),true);assert.equal(matchesETag('"b"','"a"'),false);
 const password='synthetic-validator-password',headers={Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')},s=createServer({password,revalidateAssets:true,assetCacheBytes:1024*1024});await new Promise(r=>s.listen(0,'127.0.0.1',r));
 try{const url='http://127.0.0.1:'+s.address().port,asset=url+'/v5-core.js',first=await fetch(asset,{headers}),tag=first.headers.get('etag');assert.equal(first.status,200);assert.ok(tag);assert.equal(first.headers.get('cache-control'),'private, no-cache, must-revalidate');await first.arrayBuffer();
 const second=await fetch(asset,{headers:{...headers,'If-None-Match':tag}});assert.equal(second.status,304);assert.equal(await second.text(),'');assert.equal(second.headers.get('etag'),tag);
 const denied=await fetch(asset,{headers:{'If-None-Match':tag}});assert.equal(denied.status,401);assert.equal(denied.headers.get('cache-control'),'no-store');assert.equal(denied.headers.get('etag'),null);
 const stale=await fetch(asset,{headers:{...headers,'If-None-Match':'"old-version"'}});assert.equal(stale.status,200);await stale.arrayBuffer();
 const page=await fetch(url+'/',{headers:{...headers,'If-None-Match':'*'}});assert.equal(page.status,200);assert.equal(page.headers.get('cache-control'),'no-store');assert.equal(page.headers.get('etag'),null);await page.arrayBuffer();
 }finally{await new Promise(r=>s.close(r))}
});

test('authenticated disabled and misconfigured feed return safe diagnostic state without provider requests',async()=>{
 for(const invalid of [false,true]){
 const password='synthetic-diagnostics-password',s=createServer({password,discordConfigError:invalid,discordFetch:()=>{throw Error('unexpected provider read')}});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));
 try{const url='http://127.0.0.1:'+s.address().port,headers={Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')};
 assert.equal((await fetch(url+'/api/discord-world-feed')).status,401);
 const res=await fetch(url+'/api/discord-world-feed',{headers}),d=await res.json();
 assert.equal(res.status,200);assert.equal(d.enabled,false);assert.equal(d.code,invalid?'configuration-invalid':'server-disabled');
 assert.deepEqual(d.reports,[]);assert.equal(d.status.alpha.configured,false);
 assert.match((await fetch(url+'/',{headers})).headers.get('content-security-policy'),/connect-src 'self'/);
 }finally{await new Promise(r=>s.close(r))}
 }
});

test('farm preview modules are explicitly shipped, authenticated and served as JavaScript',async()=>{
 const modules=["farm-patch-preview-adapter.mjs","farm-planning-preview.mjs","farm-schedule-adapter.mjs","farm-candidate-optimizer.mjs","farm-economics-reference.mjs","farm-portfolio-reference.mjs"],password='synthetic-farm-module-password',headers={Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')},s=createServer({password,revalidateAssets:true});
 await new Promise(r=>s.listen(0,'127.0.0.1',r));try{
 const url='http://127.0.0.1:'+s.address().port;
 const docker=require('node:fs').readFileSync(require('node:path').join(__dirname,'../Dockerfile'),'utf8'),copy=docker.split('\n').find(l=>l.startsWith('COPY ')&&l.includes('farm-patch-preview-adapter.mjs'));
 assert.ok(copy);assert.ok(!copy.includes('*'));
 for(const name of modules){assert.ok(copy.split(' ').includes(name),name);assert.equal((await fetch(url+'/'+name)).status,401,name);const r=await fetch(url+'/'+name,{headers});assert.equal(r.status,200,name);assert.match(r.headers.get('content-type'),/^text\/javascript/);assert.equal(r.headers.get('x-content-type-options'),'nosniff');assert.match(r.headers.get('cache-control'),/private, no-cache/);const body=await r.text();for(const m of body.matchAll(/from ['"]\.\/([^'"]+)['"]/g))assert.ok(modules.includes(m[1]),m[1]);}
 for(const name of ['buyer-bulk-search.mjs','inventory-wealth-reference.mjs','tests/farm-planning-preview.synthetic.mjs','%66arm-planning-preview.mjs','farm-planning-preview.mjs.gz'])assert.equal((await fetch(url+'/'+name,{headers})).status,404,name);
 }finally{await new Promise(r=>s.close(r))}
});

test('bounded source body cache retains only successful buffers below both limits',async()=>{
 const {createAssetReader}=require('../beta-server.cjs'),calls=new Map();
 const read=createAssetReader({maxBytes:6,maxEntries:2,maxEntryBytes:4,read:async key=>{
  calls.set(key,(calls.get(key)||0)+1);return key==='unknown'?null:Buffer.from(key);
 }});
 await Promise.all([read('abc'),read('abc'),read('abc')]);
 assert.equal(calls.get('abc'),1);
 for(let i=0;i<2;i++){
  assert.equal(await read('unknown'),null);
  assert.equal((await read('large')).toString(),'large');
 }
 assert.equal(calls.get('unknown'),2);assert.equal(calls.get('large'),2);
 await read('def');await read('def');assert.equal(calls.get('def'),1);
 await read('x');await read('x');assert.equal(calls.get('x'),2);
 await read('abc');assert.equal(calls.get('abc'),1);
 assert.throws(()=>createAssetReader({maxBytes:1,maxEntryBytes:2}));
});
