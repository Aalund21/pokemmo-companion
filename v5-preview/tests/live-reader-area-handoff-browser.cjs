'use strict';
// Test only: continuous synthetic canvas MediaStream and synthetic map tiles.
// LIVE_READER_HTML must point at the reviewed hosted desktop reader build.
// No capture of the real game, recording, external network or personal data.
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),{createServer}=require('../beta-server.cjs');
const readerHtml=process.env.LIVE_READER_HTML;if(!readerHtml)throw Error('Set LIVE_READER_HTML to the reviewed hosted reader HTML');
const password='synthetic-live-map-reader',server=createServer({password,readerLiveEnabled:true,readerDesktopHtml:fs.readFileSync(readerHtml)});
const mapAreas={Kanto:['BPRE','Route 1'],Johto:['IPKE','New Bark Town'],Hoenn:['BPEE','Littleroot Town'],Sinnoh:['CPUE','Twinleaf Town']};
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=',release='a'.repeat(64);
const unova={version:'v122',regional:[{matrix:'0',season:'Standard',cells:[{x:8,y:10,id:0,size:1,name:'Nuvema Town'},{x:9,y:10,id:1,size:1,name:'Route 1'}],labels:[{name:'Nuvema Town',x:8.5,y:10.5},{name:'Route 1',x:9.5,y:10.5}]}],areas:['Nuvema Town','Route 1'].map((name,i)=>({name,views:[{label:'Outdoor map',kind:'native',zone:i+1,w:1,h:1,cells:[{x:0,y:0,id:i,size:1}],markers:[]}]}))};
async function fixture(writer){
 await writer.evaluate(()=>{
  const c=document.createElement('canvas'),video=document.getElementById('video');c.width=1200;c.height=800;const g=c.getContext('2d');let lines=['Nuvema Town','Pikachu Lv. 15'],moved=false,withhold=false,timer,track;
  const original=video.requestVideoFrameCallback.bind(video);video.requestVideoFrameCallback=cb=>original((...args)=>{if(!withhold)cb(...args)});
  function paint(){g.fillStyle='white';g.fillRect(0,0,c.width,c.height);g.fillStyle='black';g.font='36px sans-serif';lines.forEach((s,i)=>g.fillText(s,moved?550:50,(moved?410:60)+70*i));}
  Object.defineProperty(navigator.mediaDevices,'getDisplayMedia',{configurable:true,value:async()=>{
   const stream=c.captureStream(0);track=stream.getVideoTracks()[0];const settings=track.getSettings.bind(track);Object.defineProperty(track,'getSettings',{value:()=>({...settings(),displaySurface:'window'})});
   clearInterval(timer);withhold=false;paint();track.requestFrame();timer=setInterval(()=>{if(track.readyState==='live'){paint();track.requestFrame()}},250);return stream;
  }});
  window.liveAreaFixture={show:(v,move)=>{lines=v;moved=move;paint()},withhold:v=>withhold=v,close:()=>{clearInterval(timer);track?.stop()}};
 });
}
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch({headless:true});
 try{
  const context=await browser.newContext({viewport:{width:Number(process.env.LIVE_VIEW_WIDTH||390),height:844},httpCredentials:{username:'beta',password}}),errors=[],external=[],opened=[];
  let decision='accept',dialogMessages=[],blockedStaticArt=0;
  context.on('page',p=>{opened.push(p);p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>{dialogMessages.push(d.message());return decision==='accept'?d.accept():d.dismiss()})});
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());if(u.origin!==origin){
    if(['blob:','data:'].includes(u.protocol))return route.continue();
    // The preexisting normal dashboard can request decorative static sprites.
    // Block them, and distinguish those exact non-reader GETs from any
    // unexpected external request (especially reader/viewer traffic).
    const req=route.request(),from=new URL(req.frame().url());
    if(from.origin===origin&&['/','/index.html'].includes(from.pathname)&&req.method()==='GET'&&req.resourceType()==='image'&&u.origin==='https://raw.githubusercontent.com'&&/^\/PokeAPI\/sprites\/master\/sprites\/pokemon\/other\/official-artwork\/\d+\.png$/.test(u.pathname)&&!u.search)blockedStaticArt++;
    else external.push(u.href);
    return route.abort();
   }
   if(u.pathname==='/api/unova-map/v122/catalog')return route.fulfill({json:unova});
   if(/^\/api\/unova-map\/v122\/image\/[01]$/.test(u.pathname))return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#729d88"/></svg>'});
   for(const [name,[code,area]] of Object.entries(mapAreas)){
    if(u.pathname==='/api/incremental-map/v1/current/'+code)return route.fulfill({json:{schema:1,region:code,release,payload:{unit:32,names:{1:area},groups:{[area]:['1']}}}});
    if(u.pathname==='/api/incremental-map/v1/regions/'+code+'/sections/1')return route.fulfill({json:{schema:1,region:code,release,sectionId:'1',payload:{region:code,sectionId:'1',section:{bounds:[0,0,1,1],complete_terrain:true,cells:[{x:0,z:0,w:1,h:1,image:'terrain'}],markers:[]},images:{terrain:png},sprites:{}}}});
   }
   return route.continue();
  });
  // Establish a normal saved (synthetic) run before pairing. Read only the
  // actual run/progress snapshot, not UI position, when checking side effects.
  const seed=await context.newPage();await seed.goto(origin+'/index.html');await seed.waitForFunction(()=>typeof v5ReadState!=='undefined'&&v5ReadState.status==='ready');
  await seed.evaluate(()=>{V().drafts.challengeV5={run:V5Challenge.newRun({id:'reader-test',name:'Reader test',at:Date.now()-60000}),area:'unova:nuvema-town',quickStart:true};save()});
  const stamp=p=>p.evaluate(()=>JSON.stringify([V().drafts.challengeV5.run,V().drafts.storyEvidenceV5||[],V().routeChecksV5||{},V().drafts.manualNavigationV5||null,p().checks,p().dex]));
  // 'p' parameter is outside the page closure; the actual page p() helper is used above.
  const baseline=await stamp(seed);await seed.close();
  const view=await context.newPage(),writer=await context.newPage();
  await view.goto(origin+'/reader-live-viewer.html');await writer.goto(origin+'/reader-live.html');await fixture(writer);
  assert.equal(await view.locator('#areaActions').isVisible(),false);
  await view.locator('#pair').click();await view.locator('#codeBox').waitFor();const code=await view.locator('#code').textContent();
  await writer.locator('#share').click();await writer.waitForFunction(()=>!document.querySelector('#begin').disabled);await writer.locator('#begin').click();
  await writer.waitForFunction(()=>document.querySelector('#status').textContent.includes('Reading selected window'));
  await writer.locator('#livePairCode').fill(code);await writer.locator('#livePair').click();
  const waitArea=async label=>{await view.waitForFunction(l=>document.querySelector('#area').textContent===l&&!document.querySelector('#openAreaMap').disabled,label,{timeout:30000});assert.ok(await view.locator('#areaActions').isVisible());assert.ok(await view.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))};
  const waitDialog=async n=>{for(let i=0;i<100&&dialogMessages.length<n;i++)await new Promise(r=>setTimeout(r,100));assert.equal(dialogMessages.length,n,'Expected explicit Guide navigation confirmation')};
  const open=async id=>{const [page]=await Promise.all([context.waitForEvent('page'),view.locator(id).click()]);return page};
  const map=async(region,name)=>{const page=await open('#openAreaMap');await page.waitForURL(u=>u.pathname==='/unova-local-review.html'&&u.searchParams.get('region')===region&&u.searchParams.get('area')===name);
   if(region==='Unova'){await page.locator('#hostedAreaViewport:not([hidden]) canvas').waitFor({timeout:15000});assert.match(await page.locator('#hostedPlayerMap h2').first().textContent(),new RegExp(name))}
   else{await page.getByRole('region',{name:region+' map'}).waitFor({timeout:15000});await page.getByRole('heading',{name:name+' · 1',exact:true}).waitFor({timeout:15000});await page.waitForFunction(([region,name])=>document.querySelector('#status')?.textContent===name+' · '+region,[region,name],{timeout:15000})}
   assert.equal(new URL(page.url()).searchParams.has('goal'),false);assert.equal(new URL(page.url()).searchParams.has('arrivalFrom'),false);await page.close()};
  await waitArea('Unova · Nuvema Town');await map('Unova','Nuvema Town');
  // Moved label is resolved by content. Same Route 1 text must stay regional.
  await writer.locator('#region').selectOption('Unova');await writer.evaluate(()=>liveAreaFixture.show(['Location: Route 1','Gotcha! Pikachu was caught!'],true));await waitArea('Unova · Route 1');await map('Unova','Route 1');
  decision='dismiss';const dialogsBefore=dialogMessages.length;let guide=await open('#openAreaGuide');await guide.waitForFunction(()=>typeof v5ReadState!=='undefined'&&v5ReadState.status==='ready');await guide.waitForFunction(()=>location.hash==='');await waitDialog(dialogsBefore+1);
  assert.equal(dialogMessages.length,dialogsBefore+1);assert.match(dialogMessages.at(-1),/Reader reference: Unova · Route 1.*does not mark any objective done/);assert.equal(await guide.evaluate(()=>V().drafts.challengeV5.area),'unova:nuvema-town');assert.equal(await stamp(guide),baseline);await guide.close();
  decision='accept';guide=await open('#openAreaGuide');await guide.locator('.guide-play').waitFor({timeout:20000});
  assert.equal(await guide.evaluate(()=>V().drafts.challengeV5.area),'unova:route-1');assert.equal(await stamp(guide),baseline);assert.equal(await guide.evaluate(()=>location.hash),'');
  assert.equal(await guide.evaluate(()=>sessionStorage.getItem('mmo-companion-guide-arrival-v1')),null);
  assert.match(dialogMessages.at(-1),/not a verified player position/);await guide.close();
  console.log('Fresh live Unova area opens native-map entry and explicit Guide context; cancel preserves run; accept changes view only.');
  for(const [region,[,name]] of Object.entries(mapAreas)){
   await writer.locator('#region').selectOption(region);await writer.evaluate(v=>liveAreaFixture.show(['Location: '+v,'Pikachu Lv. 15'],true),name);await waitArea(region+' · '+name);await map(region,name);
  }
  console.log('All five regions resolved from moved live labels, including two distinct Route 1 records; synthetic native maps mounted with exact area.');
  await writer.locator('#region').selectOption('Unova');await writer.evaluate(()=>liveAreaFixture.show(['Nuvema Town','Accumula Town'],true));
  await view.waitForFunction(()=>document.querySelector('#area').textContent==='Area unknown'&&document.querySelector('#openAreaMap').disabled);assert.equal(await view.locator('#areaActions').isVisible(),false);
  await writer.evaluate(()=>liveAreaFixture.show(['Location: Nuvema Town'],true));await waitArea('Unova · Nuvema Town');
  // Privacy stop revokes the session. Resume only by starting a new capture
  // and pairing again, not by silently resuming the stopped source.
  await writer.evaluate(()=>liveAreaFixture.show(['Global Trade Link','Your listings'],true));
  await writer.waitForFunction(()=>document.querySelector('#status').textContent.includes('Sensitive screen detected'));
  await view.waitForFunction(()=>document.querySelector('#areaActions').classList.contains('hide')&&!document.querySelector('#pair').disabled);
  await view.locator('#pair').click();await view.locator('#codeBox').waitFor();const nextCode=await view.locator('#code').textContent();
  await writer.evaluate(()=>liveAreaFixture.show(['Location: Nuvema Town'],true));
  await writer.locator('#share').click();await writer.waitForFunction(()=>!document.querySelector('#begin').disabled);await writer.locator('#begin').click();
  await writer.waitForFunction(()=>document.querySelector('#status').textContent.includes('Reading selected window'));
  await writer.locator('#livePairCode').fill(nextCode);await writer.locator('#livePair').click();await waitArea('Unova · Nuvema Town');
  await view.route(origin+'/api/reader/live/v1/feed',async route=>{await new Promise(r=>setTimeout(r,12000));await route.abort().catch(()=>{})});
  await writer.evaluate(()=>liveAreaFixture.withhold(true));await view.waitForFunction(()=>document.querySelector('#areaActions').classList.contains('hide'),null,{timeout:15000});
  const count=opened.length;await view.locator('#openAreaMap').evaluate(b=>b.click());assert.equal(opened.length,count);
  await writer.evaluate(()=>liveAreaFixture.close());
  // No stale fragment may open or modify the normal Guide.
  const expired=await context.newPage();const previousDialogs=dialogMessages.length;
  await expired.goto(origin+'/index.html#'+new URLSearchParams({readerGuide:'kanto:route-1',captured:new Date(Date.now()-12000).toISOString()}));await expired.waitForFunction(()=>typeof v5ReadState!=='undefined'&&v5ReadState.status==='ready'&&location.hash==='');
  assert.equal(dialogMessages.length,previousDialogs);assert.equal(await expired.evaluate(()=>V().drafts.challengeV5.area),'unova:route-1');assert.equal(await stamp(expired),baseline);await expired.close();
  // Fresh reference with no saved run opens the normal menu without creating a run.
  const emptyContext=await browser.newContext({viewport:{width:1280,height:900},httpCredentials:{username:'beta',password}}),empty=await emptyContext.newPage();let noRunPrompt='';
  empty.on('dialog',d=>{noRunPrompt=d.message();return d.accept()});
  await emptyContext.route('**/*',r=>new URL(r.request().url()).origin===origin?r.continue():r.abort());
  await empty.goto(origin+'/index.html#'+new URLSearchParams({readerGuide:'kanto:route-1',captured:new Date().toISOString()}));
  await empty.waitForFunction(()=>typeof v5ReadState!=='undefined'&&v5ReadState.status==='ready'&&currentModule==='Adventure'&&sub==='Playthrough');
  assert.match(noRunPrompt,/No active run for this trainer/);assert.equal(await empty.evaluate(()=>V().drafts.challengeV5?.run||null),null);assert.equal(await empty.evaluate(()=>Object.keys(state.profiles).length),1);await emptyContext.close();
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  console.log('Unknown/ambiguous, connection loss, privacy stop, stale direct URL, no-run menu: no stale action and no progress changes.');
  console.log('No unexpected external requests; '+blockedStaticArt+' preexisting Dashboard static sprite requests blocked, no reader traffic left origin.');
  await context.close();
 }finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exit(1)});
