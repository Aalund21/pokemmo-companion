'use strict';
// Actual hosted scripts and UI, exclusively synthetic local reference/owned fixtures.
const assert=require('node:assert/strict'),path=require('node:path'),{webkit,chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright'),crypto=require('node:crypto');
async function host(dir){
 const {createServer}=require(path.join(path.resolve(dir),'beta-server.cjs')),server=createServer();
 await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r)});
 return {server,origin:'http://127.0.0.1:'+server.address().port}
}
(async()=>{
 const dirs=process.argv.slice(2),hosts=dirs.length===2?[['base',await host(dirs[0])],['candidate',await host(dirs[1])]]:[['candidate',await host(dirs[0]||path.resolve(__dirname,'..'))]];let browser;
 try{
 const engine=process.env.V5_TRACKER_TEST_ENGINE==='webkit'?webkit:chromium;browser=await engine.launch(engine===webkit&&process.env.WEBKIT_EXECUTABLE?{executablePath:process.env.WEBKIT_EXECUTABLE}:{});
 for(const width of [320,390,1280]){
 const outcomes=[];
 for(const [name,h] of hosts){
 const ctx=await browser.newContext({viewport:{width,height:844},isMobile:width<500,hasTouch:width<500});
 try{
 await ctx.route('**/*',r=>r.request().url().startsWith(h.origin+'/')||r.request().url().startsWith('blob:')?r.continue():r.abort());
 const page=await ctx.newPage(),errors=[],dialogs=[];page.setDefaultTimeout(20000);page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{dialogs.push({type:d.type(),message:d.message()});void d.accept()});
 await page.goto(h.origin);await page.waitForFunction(()=>v5ReadState.status==='ready'&&v5Owner===state.current);
 const engineResults=await page.evaluate(()=>{
 const A=V5TeamTools,P=V5Planner,types=['FIRE','WATER','GRASS','NORMAL','GROUND','FLYING'];
 const stats={hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80};
 const species=types.map((type,i)=>({id:i+1,name:'Fixture '+type,types:[type],stats,moves:[{id:i+1},{id:4}],obtainable:true}));
 const moves=types.map((type,i)=>({id:i+1,name:'Fixture '+type+' hit',type,skill_damage_type:'Special',base_power:80,base_accuracy:100,max_pp:15}));
 const records=Array.from({length:24},(_,i)=>({object_id:'fixture-'+i,species_id:i%6+1,species_name:species[i%6].name,form_id:0,level:15+i,location:i<2?'party':'pc',slot:i,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:i%6+1},{move_id:4}]}));
 const slots=[{speciesId:1,moveIds:[1,4]},{speciesId:2,moveIds:[2,4]},null,null,null,null],trainer={team:[{species:species[0].name,level:22},{species:species[2].name,level:25},{species:'Unknown fixture',level:21}]},stages=types.slice(0,4).map((t,i)=>({id:'stage-'+i,name:t,trainer:{team:[{species:species[i].name,level:22+i},{species:'Unknown fixture',level:21}]}}));
 const cases=[];
 for(const cap of [20,30,null])for(const scenario of [false,true]){
 const opts={cap,scenario,consumedIds:['fixture-3'],reservedIds:['fixture-4']};
 cases.push(A.ownedTrainerCounters(trainer,'',records,species,moves,P,opts),A.leagueTeam(stages,'',records,species,moves,P,opts),A.ownedPartySwaps(records,species,moves,opts),(()=>{const settings={...opts,scenario:false};if(A.suggestOwnedCounterTeam)return A.suggestOwnedCounterTeam(trainer,'',records,species,moves,P,settings);const first=A.ownedTrainerCounters(trainer,'',records,species,moves,P,settings),ids=new Set(first.rows.flatMap(x=>x.candidates.map(c=>c.id)));const narrowed=A.ownedTrainerCounters(trainer,'',records.filter(x=>ids.has(x.object_id)),species,moves,P,{...settings,candidateLimit:Math.min(480,Math.max(1,ids.size))});return A.suggestCounterTeam(narrowed,{size:6,partyOnly:false})})(),A.teammateCandidates(slots,species,moves,{ownedIds:scenario?[1,2,3,4]:null}));
 }
 // The tested profile is a fresh browser context. Load strictly synthetic in-memory references;
 // no game client or real import data. Exercise real renderer and submit handler.
 v5Loaded.species={data:species};v5Loaded.moves={data:moves};v5Loaded.owned={data:{records}};
 V().drafts.coverageV5={slots,edit:2};
 V().drafts.partyReadinessV5={region:'Unova',caps:{Unova:30}};
 go('Workshop','Team coverage');
 return cases;
 });
 assert.equal(engineResults.length,30);
 const match=page.locator('form[data-teamtools="matchups"]'),swap=page.locator('form[data-teamtools="ownedSwaps"]');
 await match.waitFor({state:'attached'});await swap.waitFor({state:'attached'});
 await match.evaluate(f=>f.requestSubmit());
 await page.getByRole('heading',{name:'Potential additional teammates'}).waitFor();
 const matchPanel=await page.locator('[data-team-candidate]').evaluateAll(xs=>xs.map(x=>[Number(x.dataset.teamCandidate),x.parentElement.textContent]));
 assert.ok(matchPanel.length>0);
 await swap.evaluate(f=>{for(let d=f.closest('details');d;d=d.parentElement.closest('details'))d.open=true});
 await swap.locator('[name=region]').selectOption('Unova');
 await swap.locator('[name=slot]').selectOption('0');
 await swap.evaluate(f=>f.requestSubmit());
 const swapRows=await page.locator('[data-owned-swap]').evaluateAll(xs=>xs.map(x=>[JSON.parse(x.dataset.ownedSwap),x.closest('details').textContent]));
 assert.ok(swapRows.length>0);assert.ok(swapRows.every(x=>x[0][1]===0));
 const first=page.locator('[data-owned-swap]').first();
 await first.evaluate(e=>{for(let d=e.closest('details');d;d=d.parentElement.closest('details'))d.open=true;e.click()});
 await page.waitForFunction(()=>V().drafts.coverageV5.edit===0&&V().drafts.coverageV5.slots[0]);
 const planned=await page.evaluate(()=>V().drafts.coverageV5.slots);
 assert.equal(dialogs.length,1);assert.equal(dialogs[0].type,'confirm');assert.match(dialogs[0].message,/No game changes/);
 const viewport=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,options:[...document.querySelectorAll('form[data-teamtools="ownedSwaps"] select[name=slot] option')].map(x=>x.textContent),columns:getComputedStyle(document.querySelector('form[data-teamtools="ownedSwaps"] .vgrid')).gridTemplateColumns}));
 assert.ok(viewport.options.some(x=>x==='Replace Fixture FIRE · Lv 15'),'complete native option label retained');
 if(width===390)assert.equal(viewport.columns.split(' ').length,2,'retain side-by-side filter');
 if(name==='candidate')assert.ok(viewport.scroll<=viewport.width+1,JSON.stringify(viewport));
 console.log('LAYOUT',JSON.stringify({name,...viewport}));
 assert.deepEqual(errors,[]);
 const result={engineResults,matchPanel,swapRows,planned,dialogs,columns:viewport.columns,optionLabels:viewport.options};
 outcomes.push(result);console.log(JSON.stringify({width,name,engineOutputs:engineResults.length,teammates:matchPanel.length,swaps:swapRows.length,preview:planned[0],sha256:crypto.createHash('sha256').update(JSON.stringify(result)).digest('hex')}));
 }finally{await ctx.close()}
 }
 if(outcomes.length===2){assert.deepEqual(outcomes[0],outcomes[1]);console.log(JSON.stringify({width,identical:true}));}
 }
 }finally{await browser?.close();for(const [,h] of hosts){h.server.closeAllConnections();h.server.close()}}
})().catch(e=>{console.error(e);process.exitCode=1})
