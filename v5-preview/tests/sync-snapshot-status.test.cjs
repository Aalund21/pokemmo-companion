'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createMemorySync}=require('../sync-protocol.cjs'),{openSync}=require('../sync-sqlite.cjs'),{createSyncHttp}=require('../sync-http.cjs'),{localClient}=require('../v5-sync-client.js');
const snapshot={format:'pokemmo-v5-encrypted',version:1,kdf:'PBKDF2-SHA256-310000',cipher:'AES-256-GCM',salt:Buffer.alloc(16).toString('base64'),iv:Buffer.alloc(12).toString('base64'),ciphertext:Buffer.alloc(16).toString('base64')};
function checkStorage(storage){
 const a=storage.provision('A'),b=storage.provision('B');
 assert.deepEqual(storage.snapshotStatus(a.token),{version:0,updatedAt:null,hasSnapshot:false});
 storage.write(a.token,0,snapshot);
 assert.deepEqual(storage.snapshotStatus(a.token),{version:1,updatedAt:1234,hasSnapshot:true});
 assert.deepEqual(storage.snapshotStatus(b.token),{version:0,updatedAt:null,hasSnapshot:false});
 storage.write(a.token,1,null);
 assert.deepEqual(storage.snapshotStatus(a.token),{version:2,updatedAt:1234,hasSnapshot:false});
 assert.throws(()=>storage.snapshotStatus('a'.repeat(43)),e=>e.code==='UNAUTHORIZED');
 const rotated=storage.rotate(a.token);
 assert.throws(()=>storage.snapshotStatus(a.token),e=>e.code==='UNAUTHORIZED');
 assert.equal(storage.snapshotStatus(rotated.token).version,2);
}
test('memory metadata respects account scope and tombstones',()=>checkStorage(createMemorySync({clock:()=>1234})));
test('SQLite metadata respects account scope and tombstones',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'companion-status-'));fs.chmodSync(dir,0o700);
 const s=openSync(path.join(dir,'test.db'),{clock:()=>1234});
 try{checkStorage(s)}finally{s.close();fs.rmSync(dir,{recursive:true,force:true})}
});
test('authenticated loopback status does not return ciphertext',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'companion-status-http-'));fs.chmodSync(dir,0o700);
 const s=openSync(path.join(dir,'test.db'),{clock:()=>1234});
 const server=createSyncHttp(s);
 try{
  const a=s.provision('A');s.write(a.token,0,snapshot);
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const origin='http://127.0.0.1:'+server.address().port,client=localClient(origin,{token:a.token});
  assert.deepEqual(await client.snapshotStatus(),{version:1,updatedAt:1234,hasSnapshot:true});
  const res=await fetch(origin+'/v1/snapshot/status');assert.equal(res.status,401);
  s.write(a.token,1,null);assert.equal((await client.snapshotStatus()).hasSnapshot,false);
 }finally{await new Promise(resolve=>server.close(resolve));s.close();fs.rmSync(dir,{recursive:true,force:true})}
});
test('client rejects malformed metadata and unexpected ciphertext',async()=>{
 let response={version:1,updatedAt:1234,hasSnapshot:true};
 const client=localClient('http://127.0.0.1:8765',{token:'a'.repeat(43),fetcher:async()=>({ok:true,status:200,json:async()=>({result:response})})});
 assert.equal((await client.snapshotStatus()).version,1);
 for(const bad of [{version:0,updatedAt:null,hasSnapshot:true},{version:1,updatedAt:null,hasSnapshot:false},{version:1,updatedAt:1,hasSnapshot:true,snapshot:'unexpected'}]){
  response=bad;await assert.rejects(client.snapshotStatus(),e=>e.code==='INVALID');
 }
 client.disconnect();await assert.rejects(client.snapshotStatus(),e=>e.code==='UNAUTHORIZED');
});

test('matching session preflight uses only metadata and cannot authorize upload',async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'companion-preflight-'));fs.chmodSync(dir,0o700);
 const s=openSync(path.join(dir,'test.db'),{clock:()=>1234}),server=createSyncHttp(s);
 const p={format:'pokemmo-v5-profile',version:1,trainer:'Synthetic',createdAt:'2026-01-01T00:00:00Z',profile:{checks:{},dex:{},custom:[]},official:{}},pass='synthetic test passphrase';
 try{
  const root=s.provision('A');
  await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
  const origin='http://127.0.0.1:'+server.address().port,calls=[];
  const c=localClient(origin,{token:root.token,fetcher:(url,opts)=>{calls.push(new URL(url).pathname);return fetch(url,opts)}});
  assert.deepEqual(await c.checkReviewedSnapshot(p),{state:'full-review-required',reason:'no-matching-review'});assert.equal(calls.length,0);
  const initial=await c.review(p,pass);await c.upload(p,pass,initial,true);
  const matched=await c.review(p,pass);assert.equal(matched.plan,'matching');
  calls.length=0;
  const result=await c.checkReviewedSnapshot(p);
  assert.deepEqual(result,{state:'matching-at-check',version:1});
  assert.deepEqual(calls,['/v1/snapshot/status']);
  await assert.rejects(c.upload(p,pass,result,true),{code:'INVALID'});
  const changed={...p,profile:{...p.profile,checks:{new:true}}};calls.length=0;
  assert.deepEqual(await c.checkReviewedSnapshot(changed),{state:'full-review-required',reason:'local-changed'});
  assert.equal(calls.length,0);
  s.write(root.token,1,null);
  assert.deepEqual(await c.checkReviewedSnapshot(p),{state:'full-review-required',reason:'remote-changed',version:2});
  assert.deepEqual(await c.checkReviewedSnapshot(p),{state:'full-review-required',reason:'no-matching-review'});
  c.disconnect();await assert.rejects(c.checkReviewedSnapshot(p),{code:'UNAUTHORIZED'});
 }finally{await new Promise(resolve=>server.close(resolve));s.close();fs.rmSync(dir,{recursive:true,force:true})}
});
