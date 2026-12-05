/* Combined beta regression; synthetic fixtures only, not PokeMMO encounter claims. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs'),{fixtureZip}=require('./fixture-zip.cjs');
const species=(id,name,locations=[],evolutions=[],types=['NORMAL'])=>({id,name,obtainable:true,gender_ratio:127,egg_groups:['field'],evolutions,types,stats:{hp:60,attack:60,defense:60,sp_attack:60,sp_defense:60,speed:60},yields:{ev_attack:1},moves:[],abilities:[],locations,tiers:[]});
const loc=(area,season)=>({region_name:'Kanto',location_name:area,type:'grass',season,min_level:5,max_level:10});
const refs=[species(9001,'Eevee',[loc('Route 1','Summer'),loc('Route 2','Winter')],[{id:9002,name:'Vaporeon',type:'ITEM',val:99}]),species(9002,'Vaporeon',[],[],['WATER']),species(9003,'Breloom',[],[],['GRASS','FIGHTING'])],moves=[{id:9001,name:'False Swipe',type:'NORMAL',skill_damage_type:'Physical',base_power:40,base_accuracy:100},{id:9002,name:'Spore',type:'GRASS',skill_damage_type:'Status',base_power:0,base_accuracy:100}],items=[{id:9901,name:'Ultra Ball',desc:'Synthetic test',icon_id:0}],owned={pc:[],party:[{object_id:'synthetic-catcher',species_id:9003,species_name:'Breloom',form_id:0,gender:0,ivs:'31/0/0/0/0/0',evs:'0/0/0/0/0/0',level:30,moves:[{move_id:9001,move_name:'False Swipe'},{move_id:9002,move_name:'Spore'}]}],accountPC:[]};
async function workflow(page,origin){
 const errors=[],external=[];page.on('pageerror',e=>errors.push(e.message));
 await page.context().route('**/*',route=>{const url=route.request().url();if(!url.startsWith(origin+'/')&&!url.startsWith('blob:'+origin+'/')){external.push(url);return route.abort()}return route.continue()});
 await page.goto(origin+'/',{waitUntil:'load'});await page.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
 await page.evaluate(()=>go('Settings','Game exports'));page.once('dialog',d=>d.accept());
 await page.locator('#v5File').setInputFiles({name:'synthetic-itinerary.zip',mimeType:'application/zip',buffer:fixtureZip([['info/monsters.json',refs],['info/skills.json',moves],['info/items.json',items],['data/monsters.json',owned]])});
 await page.waitForFunction(()=>v5Data('owned')?.records.length===1&&v5Data('species')?.some(p=>p.id===9001));
 await page.evaluate(()=>{V().protectedV5=['synthetic-catcher'];save();go('Adventure','Find Pokémon')});
 const submit=(selector,values)=>page.locator(selector).evaluate((f,values)=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true;for(const [k,v] of Object.entries(values)){const el=f.elements.namedItem(k);if(!el)throw Error('Missing '+k);el.value=String(v)}f.requestSubmit(f.querySelector('button[type=submit]'))},values);
 const itinerary=page.locator('[data-vdetails="dex-regional-itinerary"]');
 await submit('form[data-dex-itinerary]',{region:'Kanto',windowMode:'reviewed-only',time:'day',season:'summer'});
 assert.match(await itinerary.textContent(),/1 of 1 tracked, marked-obtainable species/);
 assert.match(await itinerary.textContent(),/Route 1 · 1 assigned species/);
 assert.match(await itinerary.textContent(),/Excluded by selected encounter conditions/);
 const team=page.locator('[data-vdetails="dex-catching-team"]');
 assert.match(await team.textContent(),/HP reduction · 0 party \/ 0 PC \/ 1 review/);
 assert.match(await team.textContent(),/Protected \/ valuable/);
 await submit('form[data-dex-itinerary-prep]',{ballId:9901,throws:5});
 assert.match(await page.locator('[data-vdetails="dex-itinerary-prep"]').textContent(),/Ultra Ball × 5 planned maximum throws/);
 const before=await page.evaluate(()=>JSON.stringify(p().dex));
 await page.evaluate(()=>v5OpenRequestedSpecies('Vaporeon'));
 const detail=page.locator('#starter-dex-detail');assert.match(await detail.textContent(),/Evolution and breeding acquisition planning/);assert.match(await detail.textContent(),/Eevee/);
 assert.equal(await page.evaluate(()=>JSON.stringify(p().dex)),before);
 await page.reload({waitUntil:'load'});await page.waitForFunction(()=>v5Owner===state.current&&v5Data('owned')?.records.length===1);
 await page.evaluate(()=>go('Adventure','Find Pokémon'));
 assert.match(await itinerary.textContent(),/Route 1 · 1 assigned species/);
 assert.match(await team.textContent(),/Protected \/ valuable/);
 assert.equal(await page.evaluate(()=>JSON.stringify(p().dex)),before);
 assert.deepEqual(errors,[],'Uncaught browser exceptions');assert.deepEqual(external,[],'Unexpected external requests');
}
(async()=>{const server=createServer();let browser;try{await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});const origin='http://127.0.0.1:'+server.address().port;browser=await chromium.launch({headless:true});for(const viewport of [{width:390,height:844},{width:1280,height:900}]){const ctx=await browser.newContext({viewport});try{await workflow(await ctx.newPage(),origin);console.log(viewport.width+'px: synthetic imports, conditional itinerary, protected roster, supply budget, evolution handoff and reload passed');}finally{await ctx.close()}}}finally{if(browser)await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1});
