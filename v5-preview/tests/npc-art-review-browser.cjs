/* Local Chromium regression: a review authorizes only the exact unedited appearance draft. */
const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer(),path='sprites/trainersprites/987.png',other='sprites/trainersprites/988.png';
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch();try{
for(const width of [390,1280]){
const p=await b.newPage({viewport:{width,height:844}});p.setDefaultTimeout(6500);
const errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));const origin='http://127.0.0.1:'+server.address().port;const speciesArtwork=/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/other\/official-artwork\/\d+\.png$/;
await p.route('**/*',route=>{const url=route.request().url();if(speciesArtwork.test(url))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24"/></svg>'});if(/^https?:/.test(url)&&!url.startsWith(origin)){external.push(url);return route.abort();}return route.continue();});
await p.goto(origin);await p.evaluate(()=>go('Adventure','Route library'));
const lookup=p.locator('[data-library-lookup]');async function open(form){const s=form.locator('xpath=ancestor::details[1]/summary');if(!await s.evaluate(e=>e.parentElement.open))await s.click();}
await open(lookup);await lookup.locator('[name=text]').fill('Rival Bianca');await lookup.locator('[name=region]').selectOption('Unova');await lookup.getByRole('button',{name:'Find trainer'}).click();await open(lookup);
await p.locator('[data-library-lookup-open]').locator('xpath=..').filter({hasText:'Route 8'}).getByRole('button',{name:'Open trainer'}).click();
await p.evaluate(async path=>{
const canvas=document.createElement('canvas');canvas.width=4;canvas.height=4;canvas.getContext('2d').fillRect(0,0,4,4);
const blob=await new Promise(resolve=>canvas.toBlob(resolve));
await new Promise((resolve,reject)=>{const r=indexedDB.open('mmo-private-assets-v5-preview',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction('files','readwrite');for(const name of [path,'sprites/trainersprites/988.png'])t.objectStore('files').put({kind:'image',blob},name);t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>reject(t.error);}});
},path);
const art=p.locator('form[data-npc-art]').first();await open(art);
const check=art.getByRole('checkbox'),field=art.locator('[name=path]');
const submit=art.getByRole('button',{name:'Save appearance association'});
await field.fill(path);
await art.locator('[name=evidence]').fill('Synthetic sprite test only');await submit.click();
a.equal(await p.evaluate(()=>Object.keys(V().drafts.npcSpriteLinksV5||{}).length),0);
await check.check();await field.fill(other);
a.equal(await check.isChecked(),false,'Manual path edits must invalidate confirmation');
await check.check();await art.locator('[name=evidence]').fill('Revised synthetic evidence');
a.equal(await check.isChecked(),false,'Evidence edits must invalidate confirmation');
await check.check();
await art.evaluate(f=>{
 f.requestSubmit(f.querySelector('button[type=submit]'));
 const evidence=f.elements.namedItem('evidence');
 evidence.value='Edited after submitting';
 evidence.dispatchEvent(new Event('input',{bubbles:true}));
});
await p.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('mmo-private-assets-v5-preview',1);r.onerror=()=>reject(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction('files');t.objectStore('files').getAllKeys();t.oncomplete=()=>{d.close();resolve()}}}));
a.equal(await p.evaluate(()=>Object.keys(V().drafts.npcSpriteLinksV5||{}).length),0,'An in-flight edit must not save the previous review');
await field.fill(path);await check.check();await submit.click();
await p.waitForFunction(x=>Object.values(V().drafts.npcSpriteLinksV5||{}).some(m=>m.path===x),path);
const saved=await p.evaluate(()=>Object.values(V().drafts.npcSpriteLinksV5||{}));
a.equal(saved.length,1);a.equal(saved[0].evidence,'Edited after submitting');
await p.reload();await p.waitForFunction(x=>Object.values(V().drafts.npcSpriteLinksV5||{}).some(m=>m.path===x),path);
a.deepEqual(errors,[]);a.deepEqual(external,[]);
a.equal(await p.evaluate(()=>document.scrollingElement.scrollWidth-document.scrollingElement.clientWidth),0);
console.log(width+'px: manual edits and in-flight edits require new review; exact confirmed link survives reload');await p.close();
}
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
