'use strict';
const a=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const host=createServer(),source='https://forums.pokemmo.com/index.php?/topic/202544-changelog-december-31st-2026/';
(async()=>{await new Promise(r=>host.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+host.address().port;let browser;
 try{browser=await chromium.launch();for(const width of [320,390,1280]){
  const page=await browser.newPage({viewport:{width,height:812},hasTouch:width<500,isMobile:width<500}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));try{
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   await page.goto(origin+'/');await page.waitForFunction(()=>v5ReadState.status==='ready');
   await page.evaluate(()=>go('Adventure','Find Pokémon'));
   const search=page.locator('[data-starter-dex] [name=query]'),find=async(id,name)=>{await search.fill(name);return page.locator('[data-starter-select="'+id+'"]');};
   const open=async(id,name)=>{const row=await find(id,name);await row.locator('[data-starter-card-open]').click();const p=page.getByRole('dialog',{name:name+' details',exact:true});await p.locator('[data-dex-detail-jump="moves"]').click();return p;};
   const close=p=>p.getByRole('button',{name:'Close Pokémon details'}).click();
   const card=(p,name,group='level')=>p.locator('[data-dex-move-group="'+group+'"] [data-dex-move-card]').filter({has:page.getByText(name,{exact:true})}).first();
   let p=await open(1,'Bulbasaur');
   a.match(await card(p,'Growth').innerText(),/Grass/i);a.equal(await p.getByRole('link',{name:'Dec 31 balance update'}).getAttribute('href'),source);await close(p);
   p=await open(526,'Gigalith');const rock=card(p,'Rock Slide');
   a.match(await rock.innerText(),/Accuracy\s*95.*Flinch chance 20%/s);a.ok(await rock.evaluate(n=>n.scrollWidth<=n.clientWidth+1));await close(p);
   const z=await find(335,'Zangoose');await z.locator('[data-dex-compact-ability]').click();const dialog=page.getByRole('dialog',{name:'Toxic Boost',exact:true});
   a.match(await dialog.innerText(),/Doubles physical move power/);a.equal(await dialog.getByRole('link',{name:'Dec 31 balance update'}).getAttribute('href'),source);
   await dialog.getByRole('button',{name:'Close hidden ability'}).click();
   await page.evaluate(async()=>{
    const s={id:526,name:'Gigalith',obtainable:true,stats:{hp:85},yields:{},types:['ROCK'],egg_groups:['Mineral'],moves:[{id:157,name:'Rock Slide',type:'level',level:30}],abilities:[],locations:[]};
    await v5Write({species:[s],moves:[{id:157,name:'Rock Slide',type:'ROCK',skill_damage_type:'PHYSICAL',base_power:75,base_accuracy:90,base_pp:10}]},state.current);await v5Refresh(state.current);go('Adventure','Find Pokémon');
   });
   p=await open(526,'Gigalith');const imported=card(p,'Rock Slide');
   a.match(await imported.innerText(),/Accuracy\s*90.*Current Dec 31 patch: Accuracy 95.*Flinch chance 20%/s);a.match(await p.locator('[data-dex-learnset]').innerText(),/Imported stats retained/);
   a.equal(await page.evaluate(()=>v5Data('moves')[0].base_accuracy),90);
   a.ok(await imported.evaluate(n=>n.scrollWidth<=n.clientWidth+1));a.deepEqual(errors,[]);
   console.log(width+'px: official current card values, ability effect, private import preservation passed');
  }finally{await page.close()}
 }}finally{if(browser)await browser.close();host.closeAllConnections();host.close()}})().catch(e=>{console.error(e);host.closeAllConnections();host.close();process.exitCode=1});
