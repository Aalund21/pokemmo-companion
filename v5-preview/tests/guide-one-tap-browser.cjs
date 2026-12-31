'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{chromium}=require('playwright');
const password='synthetic-guide-one-tap',server=createServer({password});
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{for(const width of [390,1280]){const ctx=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await ctx.newPage(),dialogs=[],errors=[];let allowUndo=false;
 page.on('dialog',async d=>{dialogs.push(d.message());if(allowUndo&&d.message().startsWith('Undo'))await d.accept();else await d.dismiss()});page.on('pageerror',e=>errors.push(e.message));
 try{await page.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:60000});
 await page.locator('#nav').getByRole('button',{name:/Adventure/}).click();await page.getByRole('button',{name:'New Game',exact:true}).click();await page.locator('#content').getByRole('button',{name:'Kanto',exact:true}).click();await page.locator('#content').getByRole('heading',{name:'Current area: Pallet Town',exact:true}).waitFor();
 const card=page.locator('[data-guide-step-tap]'),pages=page.getByRole('navigation',{name:'Walkthrough pages'}),count=()=>page.evaluate(()=>V().drafts.storyEvidenceV5?.length||0);
 assert.equal(await count(),0);assert.match(await card.getAttribute('aria-label'),/Starter selected/);assert.equal(await page.locator('[data-guide-confirm]').count(),1);
 await card.click();assert.equal(await count(),1);assert.match(await card.getAttribute('aria-label'),/Rival Gary/);assert.deepEqual(dialogs,[]);
 await pages.getByRole('button',{name:'Previous',exact:true}).click();assert.equal(await card.count(),0);assert.match(await page.getByRole('region',{name:'Current step'}).innerText(),/Done/);
 allowUndo=true;await pages.getByRole('button',{name:'Undo done',exact:true}).click();allowUndo=false;assert.equal(await count(),0);assert.equal(dialogs.length,1);assert.match(dialogs[0],/^Undo/);
 await card.focus();await page.keyboard.press('Enter');assert.equal(await count(),1);assert.equal(dialogs.length,1);
 await pages.getByRole('button',{name:'Mark done',exact:true}).click();assert.equal(await count(),2);assert.equal(dialogs.length,1);
 assert.match(await page.locator('.guide-next').innerText(),/Go to Route 1/);assert.equal(await card.count(),0);assert.deepEqual(errors,[]);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 console.log(width,'clickable step, keyboard, existing Mark done, undo and no completion dialog');
 }finally{await ctx.close()}}}finally{await browser.close();server.closeAllConnections();server.close()}
})().catch(e=>{console.error(e);server.closeAllConnections();server.close();process.exitCode=1});
