/* Actual embedded native Guide, synthetic pinned source-reference data. */
'use strict';
const assert=require('node:assert/strict'),{createServer}=require('../beta-server.cjs'),{cases,fixture,release,image}=require('./guide-arrival-expansion-fixtures.cjs');
let pw;try{pw=require('playwright')}catch{pw=require('playwright-core')}
async function check(browser,origin,password,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];let current;
 page.on('pageerror',e=>errors.push(e.stack));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/synthetic-guide-host.html')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}iframe{width:100%;height:80vh;border:0}</style><main></main>'});
  if(current){const region=current.args.region;
   if(u.pathname==='/api/incremental-map/v1/current/'+region)return r.fulfill({json:{schema:1,region,release,payload:current.directory}});
   if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
   const m=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/([A-Z]+)\/sections\/([A-Za-z0-9_]+)$/);
   if(m&&m[1]===region&&current.sections[m[2]])return r.fulfill({json:{schema:1,region,release,sectionId:m[2],payload:{region,sectionId:m[2],section:current.sections[m[2]],images:{terrain:image},sprites:{}}}});
  }
  return r.continue();
 });
 async function open(c,objective,wrong=false){
  current=fixture(c,objective);
  if(wrong==='moving'){const section=current.sections[c.to];current.sections[c.to]={...section,markers:[current.arrival.reciprocal,current.mark({movement:3})]};}
  else if(wrong==='partial'){current.sections[c.from]={...current.sections[c.from],complete_terrain:false};}
  else if(wrong){const section=current.sections[c.to];current.sections[c.to]={...section,markers:[{...current.arrival.reciprocal,conditional:true},current.target]};}
  const url=new URL('/unova-local-review.html',origin);Object.entries({region:c.region,area:c.toArea,guide:'1',goal:current.targetKey,arrivalFrom:c.fromArea,arrivalGoal:current.key,hasPrior:'1'}).forEach(([k,v])=>url.searchParams.set(k,v));
  await page.evaluate(url=>{const f=document.createElement('iframe');f.title='Synthetic Guide map';f.src=url;document.querySelector('main').replaceChildren(f)},url.href);
  const frame=page.frameLocator('iframe');await frame.locator('[data-guide-objective-pin]').waitFor({timeout:20000});
  const path=frame.locator('[data-guide-reference-path]');
  if(wrong)assert.equal(await path.count(),0,c.src+' bad reciprocal');
  else {await path.waitFor({timeout:20000});assert.match(await path.getAttribute('aria-label'),/documented arrival from/);assert.ok((await path.locator('polyline').first().getAttribute('points')).split(' ').length>1)}
  assert.ok(await frame.locator('html').evaluate(e=>e.scrollWidth<=e.ownerDocument.defaultView.innerWidth+1));
 }
 try{
  await page.goto(origin+'/synthetic-guide-host.html');
  const chosen=width===390?cases:cases.filter((_,i)=>i===0||i===5||i===9);
  for(const c of chosen){const goal=c.goals[0];await open(c,goal);console.log(width,c.fromArea,'→',c.toArea,'visible');}
  // A bad reciprocal portal must retain the exact destination pin but not draw a line.
  for(const c of [cases[0],cases[1]])await open(c,c.goals[0],true);
  if(width===390){for(const c of [cases[0],cases[1],cases[4],cases[9]]){const objective=c.goals.find(([kind,id])=>kind==='trainers'||id==='worker-super'||id==='taunt');await open(c,objective);await open(c,objective,'moving');}await open(cases[0],cases[0].goals[0],'partial');}
  assert.deepEqual(errors,[]);console.log(width,'negative portal tests passed');
 }finally{await context.close()}
}
(async()=>{const password='synthetic-guide-arrival-12345',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of [320,390,1280]){await check(browser,origin,password,width);console.log(name,width,'PASS')}}finally{await browser.close()}}}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
