/* Local Chromium regression, only synthetic private artwork. */
const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const server=createServer(),path='sprites/trainersprites/987.png';
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const b=await chromium.launch();try{
for(const width of [390,1280]){
const p=await b.newPage({viewport:{width,height:844}});p.setDefaultTimeout(6500);
const errors=[],external=[];p.on('pageerror',e=>errors.push(e.message));const origin='http://127.0.0.1:'+server.address().port;
// Stub only the approved species-art URL shape; no real network image request or private asset upload.
const speciesArtwork=/^https:\/\/raw\.githubusercontent\.com\/PokeAPI\/sprites\/master\/sprites\/pokemon\/other\/official-artwork\/\d+\.png$/;
await p.route('**/*',route=>{const url=route.request().url();if(speciesArtwork.test(url))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"><rect width="24" height="24"/></svg>'});if(/^https?:/.test(url)&&!url.startsWith(origin)){external.push(url);return route.abort();}return route.continue();});
await p.goto(origin);await p.evaluate(()=>go('Adventure','Route library'));
const lookup=p.locator('[data-library-lookup]');async function open(form){const s=form.locator('xpath=ancestor::details[1]/summary');if(!await s.evaluate(e=>e.parentElement.open))await s.click();}
await open(lookup);await lookup.locator('[name=text]').fill('Rival Bianca');await lookup.locator('[name=region]').selectOption('Unova');await lookup.getByRole('button',{name:'Find trainer'}).click();await open(lookup);
await p.locator('[data-library-lookup-open]').locator('xpath=..').filter({hasText:'Route 8'}).getByRole('button',{name:'Open trainer'}).click();
const card=p.getByRole('heading',{name:'Battle preparation: Rival Bianca',exact:true}).locator('xpath=..');
const starter=card.locator('[data-regional-starter]');await starter.locator('[name=starter]').selectOption('Oshawott');await starter.getByRole('button',{name:'Save regional starter'}).click();
await card.getByText('Unova · Route 8',{exact:true}).waitFor();
const variant=card.locator('summary').filter({hasText:'Your starter-specific opponent team'});if(!await variant.evaluate(e=>e.parentElement.open))await variant.click();
await variant.locator('xpath=..').getByText('Emboar · Lv 40',{exact:true}).waitFor();
const move=variant.locator('xpath=..').getByText('Heat Crash',{exact:true}).locator('xpath=..');
await move.getByText('Fire · Physical',{exact:true}).waitFor();a.equal(await move.evaluate(e=>getComputedStyle(e).borderInlineStartWidth),'4px');
await variant.locator('xpath=..').getByText('Water · Special',{exact:true}).first().waitFor();
await variant.locator('xpath=..').getByText('Normal · Status',{exact:true}).first().waitFor();
await p.evaluate(async path=>{
const canvas=document.createElement('canvas');canvas.width=4;canvas.height=4;canvas.getContext('2d').fillRect(0,0,4,4);
const blob=await new Promise(resolve=>canvas.toBlob(resolve));
await new Promise((resolve,reject)=>{const r=indexedDB.open('mmo-private-assets-v5-preview',1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onerror=()=>reject(r.error);r.onsuccess=()=>{const d=r.result,t=d.transaction('files','readwrite');t.objectStore('files').put({kind:'image',blob},path);t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>reject(t.error);}});
},path);
const art=p.locator('form[data-npc-art]').first();await open(art);await art.locator('[name=path]').fill(path);await art.locator('[name=evidence]').fill('Synthetic sprite test only');await art.getByRole('checkbox').check();
await art.getByRole('button',{name:'Browse local sprites'}).click();
const picker=art.locator('[data-npc-art-picker]');
await picker.getByLabel('Sprite category').selectOption('overworld');
await picker.getByText('No matching local sprites',{exact:true}).waitFor();
await picker.getByLabel('Sprite category').selectOption('trainer');
await picker.getByLabel('Filter sprite filenames').fill('987.PNG');
await picker.getByText(path,{exact:true}).waitFor();
a.equal(await picker.getByRole('button',{name:'Use this path'}).count(),1);
const image=picker.locator('img');await image.waitFor();await image.evaluate(i=>i.decode());a.equal(await image.evaluate(i=>i.src.startsWith('blob:')&&i.naturalWidth===4),true);
await picker.getByRole('button',{name:'Use this path'}).click();a.equal(await art.locator('[name=path]').inputValue(),path);a.equal(await art.getByRole('checkbox').isChecked(),false);
await art.getByRole('checkbox').check();await art.locator('[name=evidence]').fill('Updated synthetic evidence only');a.equal(await art.getByRole('checkbox').isChecked(),false);
await art.getByRole('button',{name:'Close sprite browser'}).click();a.equal(await picker.isVisible(),false);
await art.getByRole('checkbox').check();await art.getByRole('button',{name:'Save appearance association'}).click();
// Compact art loads near the viewport, so return to the battle heading after the association form rerenders.
await p.waitForFunction(path=>Object.values(V().drafts.npcSpriteLinksV5||{}).some(x=>x.path===path&&x.routeId==='unova:route-8'),path);
await card.getByRole('heading',{name:'Battle preparation: Rival Bianca',exact:true}).scrollIntoViewIfNeeded();
const portrait=card.locator('img').first();await portrait.waitFor();await portrait.evaluate(i=>i.decode());a.equal(await portrait.evaluate(i=>i.src.startsWith('blob:')&&i.naturalWidth===4),true);
await card.locator('summary').filter({hasText:'Other story appearances'}).click();
await card.getByRole('button',{name:'Open Nuvema Town battle'}).click();
await card.getByText('Unova · Nuvema Town',{exact:true}).waitFor();a.equal(await card.locator('img').count(),0);
// Hosted roster backlog: use the actual trainer lookup and switch to a source-listed doubles rotation.
await open(lookup);await lookup.locator('[name=text]').fill('Gym Leader Brock');await lookup.locator('[name=region]').selectOption('Kanto');await lookup.getByRole('button',{name:'Find trainer'}).click();await open(lookup);
await p.locator('[data-library-lookup-open]').locator('xpath=..').filter({hasText:'Pewter City'}).getByRole('button',{name:'Open trainer'}).click();
const brock=p.getByRole('heading',{name:'Battle preparation: Gym Leader Brock',exact:true}).locator('xpath=..');
await brock.getByText('Kanto · Pewter City',{exact:true}).waitFor();
const roster=brock.locator('summary').filter({hasText:'Source-listed opposing roster'});
if(!await roster.evaluate(e=>e.parentElement.open))await roster.click();
await roster.locator('xpath=..').getByText('Geodude · Lv 10',{exact:true}).waitFor();
await roster.locator('xpath=..').getByText('Onix · Lv 12',{exact:true}).waitFor();
const stageForm=brock.locator('[data-library-stage]');
await stageForm.locator('[name=stage]').selectOption({label:'Gym rotation team 1'});
await stageForm.getByRole('button',{name:'Select stage'}).click();
await brock.getByText('Format: doubles',{exact:true}).waitFor();
await brock.getByText('Trainer items: Full Restore × 2',{exact:true}).waitFor();
if(!await roster.evaluate(e=>e.parentElement.open))await roster.click();
await roster.locator('xpath=..').getByText('Aerodactyl · Lv 54–82 (listed range)',{exact:true}).waitFor();
await roster.locator('xpath=..').getByText('Held item: Focus Sash',{exact:true}).first().waitFor();
await roster.locator('xpath=..').getByText('Steelix · Lv 55–83 (listed range)',{exact:true}).waitFor();
a.equal(await brock.getByRole('button',{name:'Edit planned team',exact:true}).count(),0,'Doubles must not present singles counter planning');
// Initial story location must be visible on the actual preparation card, not only the map endpoint.
await open(lookup);await lookup.locator('[name=text]').fill('Team Aqua Grunt (Devon Goods)');
await lookup.locator('[name=region]').selectOption('Hoenn');await lookup.getByRole('button',{name:'Find trainer'}).click();await open(lookup);
await p.locator('[data-library-lookup-open]').locator('xpath=..').filter({hasText:'Rusturf Tunnel'}).getByRole('button',{name:'Open trainer'}).click();
const rusturf=p.getByRole('heading',{name:'Battle preparation: Team Aqua Grunt (Devon Goods)',exact:true}).locator('xpath=..');
a.match(await rusturf.locator('[data-trainer-story-location]').innerText(),/Route 116.*Devon Goods.*Rock Smash/s);
a.doesNotMatch(await rusturf.innerText(),/Poochyena|¥220/);
// Review a synthetic single-cell sheet, then delete its source through the real asset UI.
await p.evaluate(()=>go('Settings','Artwork coverage'));
const sheet=p.locator('form[data-sheet-review]');await sheet.locator('[name=path]').fill(path);
await sheet.locator('[name=columns]').fill('1');await sheet.locator('[name=rows]').fill('1');
await sheet.getByRole('button',{name:'Preview grid'}).click();
await p.getByLabel('Choose display frame',{exact:true}).selectOption('0');
await p.locator('summary').filter({hasText:'Review optional facing frames'}).click();
await p.getByLabel('south facing frame',{exact:true}).selectOption('0');
p.once('dialog',d=>d.accept());await p.getByRole('button',{name:'Confirm displayed grid and frame'}).click();
await p.waitForFunction(path=>V().drafts.spriteSheetLayoutsV5?.[path]?.directions?.south===0,path);
await p.evaluate(()=>go('Settings','Private assets'));
const search=p.locator('form[data-assets-v5="browse"]');await search.locator('[name=q]').fill(path);await search.getByRole('button',{name:'Search',exact:true}).click();
await p.locator('[data-assets-open="'+path+'"]').click();await p.locator('#v5-local-sprite').waitFor();
p.once('dialog',d=>d.accept());await p.locator('#v5-asset-remove').click();
await p.waitForFunction(path=>V().drafts.spriteSheetLayoutsV5?.[path]?.needsReview===true&&Object.values(V().drafts.npcSpriteLinksV5||{}).some(x=>x.path===path&&x.needsReview===true),path);
await p.reload();await p.waitForFunction(path=>V().drafts.spriteSheetLayoutsV5?.[path]?.needsReview===true&&Object.values(V().drafts.npcSpriteLinksV5||{}).some(x=>x.path===path&&x.needsReview===true),path);
await p.evaluate(()=>go('Settings','Artwork coverage'));
await p.getByText('Changed or deleted resource — revalidate (1)',{exact:true}).waitFor();
a.deepEqual(errors,[]);a.deepEqual(external,[]);
a.equal(await p.evaluate(()=>document.scrollingElement.scrollWidth-document.scrollingElement.clientWidth),0);
console.log(width+'px: unimported move tags, local exact-appearance sprite, directional review, deletion invalidation and distinct story battle navigation passed');await p.close();
}
}finally{await b.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});
