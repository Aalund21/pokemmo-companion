/* Real Chromium against disposable loopback account database. */
'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{openSync}=require('../sync-sqlite.cjs'),{createSyncHttp}=require('../sync-http.cjs');
async function syncBrowserWorkflow(browser){
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v5-browser-account-')),db=openSync(path.join(dir,'db.sqlite')),server=createSyncHttp(db,{browserTest:true});let x,y;
try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,seed=db.provision('Synthetic PC');
x=await browser.newContext({viewport:{width:1280,height:900}});y=await browser.newContext({viewport:{width:390,height:844}});
const pc=await x.newPage(),phone=await y.newPage(),errors=[],outside=[];
for(const c of [x,y])await c.route('**/*',route=>{if(!route.request().url().startsWith(origin+'/')){outside.push(route.request().url());return route.abort()}return route.continue()});
for(const p of [pc,phone]){p.on('pageerror',e=>errors.push(e.message));await p.goto(origin+'/test');}
const wait=(p,text)=>p.waitForFunction(t=>document.querySelector('#status')?.textContent.includes(t),text);
await pc.locator('#token').fill(seed.token);await pc.locator('#attach').click();await wait(pc,'Connected test device');a.equal(await pc.locator('#token').inputValue(),'');
await pc.locator('#invite').click();await wait(pc,'Test invitation generated');const code=await pc.locator('#invitation').textContent();
await phone.locator('#invite-input').fill(code);await phone.locator('#link').click();await wait(phone,'Linked new test device');a.equal(await phone.locator('#invite-input').inputValue(),'');
await pc.locator('#refresh').click();await wait(pc,'Device list refreshed');a.equal(await pc.locator('#devices li').count(),2);
await pc.locator('#review').click();await wait(pc,'Synthetic snapshot reviewed');a.match(await pc.locator('#review-status').textContent(),/initial-upload-review/);
await phone.locator('#review').click();await wait(phone,'Synthetic snapshot reviewed');
await pc.locator('#upload').click();await wait(pc,'version 1');
await phone.locator('#upload').click();await wait(phone,'409');
await phone.locator('#review').click();await wait(phone,'Synthetic snapshot reviewed');a.match(await phone.locator('#review-status').textContent(),/matching/);
await pc.locator('#devices button').click();await wait(pc,'Test device revoked');
await phone.locator('#refresh').click();await wait(phone,'401');a.equal(await phone.locator('#devices li').count(),0);
await pc.locator('#invite').click();await wait(pc,'Test invitation generated');const oldInvite=await pc.locator('#invitation').textContent();
pc.once('dialog',d=>d.accept());await pc.locator('#rotate').click();await wait(pc,'Test credential rotated');a.throws(()=>db.get(seed.token),{code:'UNAUTHORIZED'});
await phone.locator('#invite-input').fill(oldInvite);await phone.locator('#link').click();await wait(phone,'401');
pc.once('dialog',d=>d.accept());await pc.locator('#issue-recovery').click();await wait(pc,'Test recovery code generated');const recovery=await pc.locator('#recovery-code').textContent();await phone.locator('#recovery-input').fill(recovery);phone.once('dialog',d=>d.accept());await phone.locator('#recover').click();await wait(phone,'Test account recovered');a.notEqual(await phone.locator('#recovery-code').textContent(),recovery);a.equal(await phone.locator('#recovery-input').inputValue(),'');a.equal(await phone.locator('#devices li').count(),1);
await pc.locator('#refresh').click();await wait(pc,'401');await phone.locator('#review').click();await wait(phone,'Synthetic snapshot reviewed');a.match(await phone.locator('#review-status').textContent(),/matching.*version 1/);await phone.locator('#clear-secrets').click();a.equal(await phone.locator('#recovery-code').textContent(),'');
a.equal(await pc.evaluate(()=>localStorage.length+sessionStorage.length),0);a.equal(await phone.evaluate(()=>localStorage.length+sessionStorage.length),0);a.deepEqual(errors,[]);a.deepEqual(outside,[]);
console.log('Connected browser harness: real independent device enrollment, encrypted CAS conflict, revocation and memory-only credentials passed');
}finally{await x?.close();await y?.close();await new Promise(r=>server.close(r));db.close();fs.rmSync(dir,{recursive:true,force:true})}}
module.exports={syncBrowserWorkflow};
