'use strict';
const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const password='synthetic-catch-up-only';
(async()=>{
 const {createServer}=require(path.join(path.resolve(process.argv[2]),'beta-server.cjs'));
 const s=createServer({password});await new Promise(r=>s.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+s.address().port,b=await chromium.launch();
 try{for(const width of [320,390,1280]){
  const c=await b.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,httpCredentials:{username:'beta',password}});
  try{
   await c.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);await p.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
   const progress=()=>p.evaluate(()=>JSON.stringify(V().routeChecksV5??{}));
   const before=await progress();
   const action=async l=>width<500?l.tap():l.click();
   await p.evaluate(()=>go('Workshop','EV locations'));
   const more=p.locator('details[data-evq-more="attack"]');
   a.equal(await more.getAttribute('open'),null);
   await action(more.locator('summary'));
   a.equal(await more.locator('div > b').count(),8);
   a.equal(await more.getByText(/one step forward after entering 1F/).count(),2);
   await more.getByText(/Second inside floor/).waitFor();
   await more.getByText('Bouffalant · 10 EV',{exact:true}).waitFor();
   const attack=p.locator('.evq-row').filter({has:more});
   await attack.getByText('Patrat · 3 EV',{exact:true}).waitFor();
   await attack.getByText('Lillipup · 3 EV',{exact:true}).waitFor();
   await p.locator('.evq-row').getByText('Basculin · 10 EV',{exact:true}).waitFor();
   a.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
   await p.evaluate(()=>go('Dashboard','Reviewed events'));
   await action(p.getByText('Historical reported Alpha sightings · all regions',{exact:true}));
   await p.getByText(/251 linked by exact area name · 27 need review/).waitFor();
   const filter=p.locator('[data-historical-alpha-query]');
   await filter.locator('input').fill('Route 8 Jynx');
   await action(filter.locator('button'));
   const link=p.locator('[data-historical-alpha-area]');a.equal(await link.count(),1);
   await action(link);
   await p.waitForFunction(()=>sub==='Route library');
   a.equal(await progress(),before);
   a.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
   a.deepEqual(errors,[]);
   console.log(width,'EV floor notes, all ten Attack leads, Alpha report/map and unchanged route progress passed');
  }finally{await c.close()}
 }}finally{await b.close();await new Promise(r=>s.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
