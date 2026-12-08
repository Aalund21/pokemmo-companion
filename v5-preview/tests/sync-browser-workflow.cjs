/* Real Chromium against disposable loopback account database. */
'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{openSync}=require('../sync-sqlite.cjs'),{createSyncHttp}=require('../sync-http.cjs');
// Retry only a documented transport failure before any credential is entered.
const bootPaths=new Set(['/test','/v5-core.js','/v5-portable.js','/v5-sync-review.js','/v5-events.js','/v5-callouts.js','/v5-reminder-plan.js','/v5-sync-client.js','/sync-browser-test.js']);
// ERR_NETWORK_CHANGED observed in hosted-image CI before any credential was entered.
const transientBootErrors=new Set(['net::ERR_CONNECTION_RESET','net::ERR_CONNECTION_CLOSED','net::ERR_CONNECTION_REFUSED','net::ERR_EMPTY_RESPONSE','net::ERR_NETWORK_CHANGED']);
async function bootstrapSyncPage(page,origin,errors,outside,log=console.warn){
 const failed=[],httpFailures=[];
 const onFailed=r=>{const u=new URL(r.url());if(u.origin===origin)failed.push({path:u.pathname,method:r.method(),error:r.failure()?.errorText||'unknown'});};
 const onResponse=r=>{const u=new URL(r.url());if(u.origin===origin&&r.status()>=400&&bootPaths.has(u.pathname))httpFailures.push({path:u.pathname,status:r.status()});};
 page.on('requestfailed',onFailed);page.on('response',onResponse);
 const firstErrors=errors.length,firstOutside=outside.length;
 const describe=()=>[...failed.map(r=>r.path+' '+r.error),...httpFailures.map(r=>r.path+' HTTP '+r.status)].join(', ')||'none recorded';
 try{
  for(let attempt=1;attempt<=2;attempt++){
   failed.length=0;httpFailures.length=0;
   try{
    await page.goto(origin+'/test',{waitUntil:'load'});
    await page.waitForFunction(()=>typeof window.createTestClient==='function'&&typeof document.querySelector('#attach')?.onclick==='function'&&typeof window.V5SyncClient?.localClient==='function');
    if(!failed.length&&!httpFailures.length&&errors.length===firstErrors&&outside.length===firstOutside)return;
    throw Error('Bootstrap reported resource, page or external request failures');
   }catch(e){
    const detail='Disposable sync harness scripts not ready; attempt '+attempt+'; local resource failures: '+describe()+'; page error count: '+(errors.length-firstErrors)+'; external request count: '+(outside.length-firstOutside);
    const retry=attempt===1&&failed.length>0&&failed.every(r=>r.method==='GET'&&bootPaths.has(r.path)&&transientBootErrors.has(r.error))&&!httpFailures.length&&errors.length===firstErrors&&outside.length===firstOutside;
    if(!retry)throw Error(detail,{cause:e});
    log(detail+'; retrying initial read-only navigation once');
   }
  }
 }finally{page.off('requestfailed',onFailed);page.off('response',onResponse);}
}
async function syncBrowserWorkflow(browser){
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'v5-browser-account-')),db=openSync(path.join(dir,'db.sqlite')),server=createSyncHttp(db,{browserTest:true});let x,y;
try{await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,seed=db.provision('Synthetic PC');
x=await browser.newContext({viewport:{width:1280,height:900}});y=await browser.newContext({viewport:{width:390,height:844}});
const pc=await x.newPage(),phone=await y.newPage(),errors=[],outside=[];
for(const c of [x,y])await c.route('**/*',route=>{if(!route.request().url().startsWith(origin+'/')){outside.push(route.request().url());return route.abort()}return route.continue()});
for(const p of [pc,phone]){
 p.on('pageerror',e=>errors.push(e.message));
 await bootstrapSyncPage(p,origin,errors,outside);
}
const wait=async(p,text)=>{try{return await p.waitForFunction(t=>document.querySelector('#status')?.textContent.includes(t),text)}catch(e){const status=await p.locator('#status').textContent().catch(()=>null);const safeStatus=String(status||'Unavailable').replace(/[A-Za-z0-9_-]{24,}/g,'[redacted]');throw Error('Disposable sync harness expected status: '+text+'; observed: '+safeStatus.slice(0,160)+'; page error count: '+errors.length,{cause:e})}};
await pc.locator('#token').fill(seed.token);await pc.locator('#attach').click();await wait(pc,'Connected test device');a.equal(await pc.locator('#token').inputValue(),'');
await pc.locator('#invite').click();await wait(pc,'Test invitation generated');const code=await pc.locator('#invitation').textContent();
await phone.locator('#invite-input').fill(code);await phone.locator('#link').click();await wait(phone,'Linked new test device');a.equal(await phone.locator('#invite-input').inputValue(),'');
await pc.locator('#refresh').click();await wait(pc,'Device list refreshed');a.equal(await pc.locator('#devices li').count(),2);
await pc.locator('#review').click();await wait(pc,'Synthetic snapshot reviewed');a.match(await pc.locator('#review-status').textContent(),/initial-upload-review/);
await phone.locator('#review').click();await wait(phone,'Synthetic snapshot reviewed');
await pc.locator('#upload').click();await wait(pc,'version 1');
await phone.locator('#upload').click();await wait(phone,'409');
await phone.locator('#review').click();await wait(phone,'Synthetic snapshot reviewed');a.match(await phone.locator('#review-status').textContent(),/matching/);
await pc.locator('#schedule-read').click();await wait(pc,'Shared schedule reviewed');await phone.locator('#schedule-read').click();await wait(phone,'Shared schedule reviewed');
pc.once('dialog',d=>d.accept());await pc.locator('#schedule-add').click();await wait(pc,'Synthetic watering reminder scheduled');a.match(await pc.locator('#schedule-status').textContent(),/Version 1/);
phone.once('dialog',d=>d.accept());await phone.locator('#schedule-cancel').click();await wait(phone,'409');await phone.locator('#pending-read').click();await wait(phone,'Due reminders reviewed');a.equal(await phone.locator('#pending-status').textContent(),'1 due reminder(s)');
pc.once('dialog',d=>d.accept());await pc.locator('#preference-on').click();await wait(pc,'Device preference reviewed');a.equal(await pc.locator('#preference-status').textContent(),'Test preference enabled');
await phone.locator('#preference-read').click();await wait(phone,'Device preference reviewed');a.equal(await phone.locator('#preference-status').textContent(),'Test preference disabled');
await phone.locator('#schedule-read').click();await wait(phone,'Shared schedule reviewed');phone.once('dialog',d=>d.accept());await phone.locator('#schedule-cancel').click();await wait(phone,'Shared reminders cancelled');await pc.locator('#pending-read').click();await wait(pc,'Due reminders reviewed');a.equal(await pc.locator('#pending-status').textContent(),'0 due reminder(s)');
await pc.locator('#devices button').click();await wait(pc,'Test device revoked');
await phone.locator('#refresh').click();await wait(phone,'401');a.equal(await phone.locator('#devices li').count(),0);
await pc.locator('#invite').click();await wait(pc,'Test invitation generated');const oldInvite=await pc.locator('#invitation').textContent();
pc.once('dialog',d=>d.accept());await pc.locator('#rotate').click();await wait(pc,'Test credential rotated');a.throws(()=>db.get(seed.token),{code:'UNAUTHORIZED'});
await phone.locator('#invite-input').fill(oldInvite);await phone.locator('#link').click();await wait(phone,'401');
pc.once('dialog',d=>d.accept());await pc.locator('#issue-recovery').click();await wait(pc,'Test recovery code generated');const recovery=await pc.locator('#recovery-code').textContent();await phone.locator('#recovery-input').fill(recovery);phone.once('dialog',d=>d.accept());await phone.locator('#recover').click();await wait(phone,'Test account recovered');a.notEqual(await phone.locator('#recovery-code').textContent(),recovery);a.equal(await phone.locator('#recovery-input').inputValue(),'');a.equal(await phone.locator('#devices li').count(),1);
await pc.locator('#refresh').click();await wait(pc,'401');await phone.locator('#review').click();await wait(phone,'Synthetic snapshot reviewed');a.match(await phone.locator('#review-status').textContent(),/matching.*version 1/);await phone.locator('#clear-secrets').click();a.equal(await phone.locator('#recovery-code').textContent(),'');
const independent=db.provision('Independent synthetic reporter');
await pc.locator('#token').fill(independent.token);await pc.locator('#attach').click();await wait(pc,'Connected test device');
await phone.locator('#community-preview').click();await wait(phone,'Synthetic sighting reviewed');phone.once('dialog',d=>d.accept());await phone.locator('#community-publish').click();await wait(phone,'Synthetic sighting submitted');
await pc.locator('#community-refresh').click();await wait(pc,'Community test feed refreshed');a.match(await pc.locator('#community-feed').textContent(),/1 reporting account/);a.equal(await pc.locator('.community-withdraw').count(),0);
pc.once('dialog',d=>d.accept());await pc.locator('.community-flag').click();await wait(pc,'Test concern submitted');a.match(await pc.locator('#community-feed').textContent(),/No longer present: 1/);
await phone.locator('#community-refresh').click();await wait(phone,'Community test feed refreshed');a.match(await phone.locator('#community-feed').textContent(),/No longer present: 1/);a.equal(await phone.locator('.community-withdraw').count(),1);
phone.once('dialog',d=>d.accept());await phone.locator('.community-withdraw').click();await wait(phone,'Own test report withdrawn');await pc.locator('#community-refresh').click();await wait(pc,'Community test feed refreshed');a.equal(await pc.locator('#community-feed li').count(),0);
const P=require('../v5-portable.js'),fixture={format:'pokemmo-v5-profile',version:1,trainer:'Synthetic file trainer',createdAt:'2026-01-01T00:00:00Z',profile:{checks:{example:true},dex:{},custom:[]},official:{}},phrase='synthetic file test passphrase',encrypted=await P.encrypt(fixture,phrase);
await pc.locator('#backup-file').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(encrypted))});await pc.locator('#backup-pass').fill(phrase);await pc.locator('#backup-review').click();await wait(pc,'Encrypted test file reviewed');a.equal(await pc.locator('#backup-pass').inputValue(),'');a.match(await pc.locator('#backup-status').textContent(),/initial-upload-review/);
pc.once('dialog',d=>d.accept());await pc.locator('#backup-upload').click();await wait(pc,'Encrypted test file uploaded');a.deepEqual(db.get(independent.token).snapshot,encrypted);
await pc.locator('#backup-pass').fill('wrong synthetic passphrase');pc.once('dialog',d=>d.accept());await pc.locator('#backup-download').click();await wait(pc,'Wrong passphrase');
await pc.locator('#backup-pass').fill(phrase);pc.once('dialog',d=>d.accept());const downloadPromise=pc.waitForEvent('download');await pc.locator('#backup-download').click();const download=await downloadPromise;await wait(pc,'Encrypted test backup retrieved');a.deepEqual(JSON.parse(fs.readFileSync(await download.path(),'utf8')),encrypted);
a.equal(await pc.evaluate(()=>localStorage.length+sessionStorage.length),0);a.equal(await phone.evaluate(()=>localStorage.length+sessionStorage.length),0);a.deepEqual(errors,[]);a.deepEqual(outside,[]);
console.log('Connected browser harness: real independent device enrollment, encrypted CAS conflict, revocation and memory-only credentials passed');
}finally{await x?.close();await y?.close();await new Promise(r=>server.close(r));db.close();fs.rmSync(dir,{recursive:true,force:true})}}
module.exports={syncBrowserWorkflow,bootstrapSyncPage};
