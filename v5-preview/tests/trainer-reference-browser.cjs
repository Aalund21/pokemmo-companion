/* Local Chromium regression, only synthetic private artwork. */
const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer(),path='sprites/trainersprites/987.png';
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch();try{
for(const width of [390,1280]){
const p=await b.newPage({viewport:{width,height:844}});p.setDefaultTimeout(6500);
const errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));const origin='http://127.0.0.1:'+server.address().port;p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin))external.push(r.url())});
await p.goto(origin);await p.evaluate(()=>go('Adventure','Route library'));
const lookup=p.locator('[data-library-lookup]');async function open(form){const s=form.locator('xpath=ancestor::details[1]/summary');if(!await s.evaluate(e=>e.parentElement.open))await s.click();}
await open(lookup);await lookup.locator('[name=text]').fill('Rival Bianca');await lookup.locator('[name=region]').selectOption('Unova');await lookup.getByRole('button',{name:'Find trainer'}).click();await open(lookup);
await p.locator('[data-library-lookup-open]').locator('xpath=..').filter({hasText:'Route 8'}).getByRole('button',{name:'Open trainer'}).click();
const card=p.getByRole('heading',{name:'Battle preparation: Rival Bianca',exact:true}).locator('xpath=..');
const starter=card.locator('[data-regional-starter]');await starter.locator('[name=starter]').selectOption('Oshawott');await starter.getByRole('button',{name:'Save regional starter'}).click();
await card.getByText('Unova · Route 8',{exact:true}).waitFor();await card.getByText('Emboar · Lv 40',{exact:true}).first().waitFor();
const variant=card.locator('summary').filter({hasText:'Your starter-specific opponent team'});await variant.click();
const move=variant.locator('xpath=..').getByText('Heat Crash',{exact:true}).locator('xpath=..');
await move.getByText('Fire · Physical',{exact:true}).waitFor();a.equal(await move.evaluate(e=>getComputedStyle(e).borderInlineStartWidth),'4px');
await variant.locator('xpath=..').getByText('Water · Special',{exact:true}).first().waitFor();
await variant.locator('xpath=..').getByText('Normal · Status',{exact:true}).first().waitFor();
await p.evaluate(async path=>{
const canvas=document.createElement('canvas');canvas.width=4;canvas.height=4;canvas.getContext('2d').fillRect(0,0,4,4);
const blob=await new Promise(resolve=>canvas.toBlob(resolve));
await new Promise((resolve,reject)=>{const r=indexedDB.open('mmo-private-assets-v5-preview',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction('files','readwrite');t.objectStore('files').put({kind:'image',blob},path);t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>reject(t.error);}});
},path);
const art=p.locator('form[data-npc-art]').first();await open(art);await art.locator('[name=path]').fill(path);await art.locator('[name=evidence]').fill('Synthetic sprite test only');await art.getByRole('checkbox').check();await art.getByRole('button',{name:'Save appearance association'}).click();
await card.locator('img').first().waitFor();a.equal(await card.locator('img').first().evaluate(i=>i.src.startsWith('blob:')),true);
await card.locator('summary').filter({hasText:'Other story appearances'}).click();
await card.getByRole('button',{name:'Open Nuvema Town battle'}).click();
await card.getByText('Unova · Nuvema Town',{exact:true}).waitFor();a.equal(await card.locator('img').count(),0);
a.deepEqual(errors,[]);a.deepEqual(external,[]);
a.equal(await p.evaluate(()=>document.scrollingElement.scrollWidth-document.scrollingElement.clientWidth),0);
console.log(width+'px: unimported move tags, local exact-appearance sprite and distinct story battle navigation passed');await p.close();
}
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
