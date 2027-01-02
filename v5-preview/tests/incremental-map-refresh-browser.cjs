/* All map data is synthetic; no private assets or external requests. */
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
(async()=>{
 const browser=await chromium.launch(process.env.V5_CHROMIUM_PATH?{executablePath:process.env.V5_CHROMIUM_PATH}:{});
 try{for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.clock.install();await page.setContent('<div id="host"></div>');
  await page.addScriptTag({path:path.join(__dirname,'../v5-map-request.js')});
  await page.addScriptTag({path:path.join(__dirname,'../v5-guide-arrival-references.js')});
    await page.addScriptTag({path:path.join(__dirname,'../v5-incremental-map-viewer.js')});
  await page.evaluate(()=>{
   const api=window.V5IncrementalMapViewer,r=ch=>ch.repeat(64);
   const fixture=window.fixture={release:r('a'),name:'First Town',failDirectory:false,requests:0,remove:false,ambiguous:false};
   const directory=()=>({names:fixture.remove?{'2':'Other Town'}:{'1':fixture.name,'2':'Other Town',...(fixture.ambiguous?{'3':fixture.name}:{})},groups:{},unit:1});
   const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}});
   const client=api.createClient(async(url)=>{
    fixture.requests++;
    if(url.endsWith('/release'))return json({schema:1,release:fixture.release,regions:Object.values(api.codes)});
    const u=new URL(url,'https://fixture.invalid'),release=u.searchParams.get('release'),region='BPRE';
    if(release!==fixture.release)return json({},409);
    if(!u.pathname.includes('/sections/')){
     if(fixture.holdDirectory){await new Promise(resolve=>{fixture.finishDirectory=resolve});fixture.finishDirectory=null;}
     fixture.directoryRelease=release;return fixture.failDirectory?json({},503):json({schema:1,release,region,payload:directory()})
    }
    const sectionId=u.pathname.split('/').pop();fixture.sectionRelease=release;
    return json({schema:1,region,release,sectionId,payload:{sectionId,region,section:{cells:[],bounds:[0,0,10,10]},images:{}}});
   });
   window.openFixture=(target=null)=>api.mount({target,host:document.getElementById('host'),regionName:'Kanto',release:fixture.release,directory:directory(),client,onBack:()=>{},onLegacy:()=>{}});
   window.view=openFixture();
   return window.view.open('1');
  });
  await page.getByRole('heading',{name:'First Town · 1'}).waitFor();
  await page.evaluate(()=>{fixture.release='b'.repeat(64);fixture.name='Second Town';fixture.failDirectory=true});
  await page.clock.runFor(31000);
  assert.equal(await page.getByRole('heading',{name:'First Town · 1'}).count(),1,'failed refresh preserves old view');
  await page.evaluate(()=>{fixture.failDirectory=false});
  await page.clock.runFor(30000);
  await page.getByRole('heading',{name:'Second Town · 1'}).waitFor();
  await page.evaluate(()=>{fixture.release='c'.repeat(64);fixture.name='Third Town'});
  await page.clock.runFor(1001);
  // Old section requests receive a 409, and recover without waiting for the next poll.
  await page.evaluate(()=>view.open('1'));
  await page.getByRole('heading',{name:'Third Town · 1'}).waitFor();
  await page.evaluate(()=>{fixture.release='d'.repeat(64);fixture.remove=true});
  await page.clock.runFor(31000);
  await page.getByText('Kanto · 1 cataloged sections; choose an area.').waitFor();
  assert.equal(await page.getByRole('option',{name:'Other Town [2]'}).count(),1);
  const requests=await page.evaluate(()=>{view.dispose();return fixture.requests});
  await page.clock.runFor(61000);
  assert.equal(await page.evaluate(()=>fixture.requests),requests,'disposed viewer must not poll');
  for(const [mode,conflict,ids] of [['guide-embed','rename','ef12'],['sighting-embed','remove','3456']]){
   const [before,after,invalid,recovered]=[...ids].map(id=>id.repeat(64));
   await page.evaluate(async ({mode,before})=>{
    document.body.className=mode;fixture.remove=false;fixture.name='First Town';fixture.release=before;
    window.view=openFixture({name:'First Town',id:'1',release:fixture.release});
   },{mode,before});
   await page.getByRole('heading',{name:'First Town · 1'}).waitFor();
   await page.evaluate(after=>{fixture.release=after},after);
   await page.clock.runFor(31000);
   await page.waitForFunction(after=>fixture.sectionRelease===after,after);
   await page.getByRole('heading',{name:'First Town · 1'}).waitFor();
   await page.evaluate(({conflict,invalid})=>{fixture.release=invalid;if(conflict==='rename')fixture.name='Unrelated Town';else fixture.remove=true},{conflict,invalid});
   await page.clock.runFor(31000);
   await Promise.race([page.getByText(/selected map section is no longer available/i).waitFor(),page.getByRole('heading',{name:'Unrelated Town · 1'}).waitFor(),page.getByText('No matching native area map in this release.').waitFor()]);
   assert.equal(await page.getByRole('heading',{name:'Unrelated Town · 1'}).count(),0,'do not reuse a section ID with a different name in an embedded map');
   await page.getByText(/selected map section is no longer available/i).waitFor();
   assert.equal(await page.evaluate(()=>fixture.sectionRelease),after,'invalid replacement was never requested');
   await page.evaluate(recovered=>{fixture.release=recovered;fixture.name='First Town';fixture.remove=false},recovered);
   await page.clock.runFor(31000);
   await page.waitForFunction(recovered=>fixture.sectionRelease===recovered,recovered);
   await page.getByRole('heading',{name:'First Town · 1'}).waitFor();
   await page.evaluate(()=>view.dispose());
  }
  for(const [mode,ids] of [['guide-embed','789'],['sighting-embed','abc']]){
   // A name-only initial request can be missing before source delivery.
   // An ambiguous update must not open either candidate.
   const [before,ambiguous,recovered]=[...ids].map(x=>('0'+x).repeat(32));
   await page.evaluate(({mode,before})=>{
    document.body.className=mode;fixture.remove=true;fixture.ambiguous=false;fixture.name='First Town';fixture.release=before;fixture.sectionRelease=null;
    window.view=openFixture({name:'First Town'});
   },{mode,before});
   await page.getByText(/No matching native area map in this release/).waitFor();
   await page.evaluate(ambiguous=>{window.previousMapPanel=document.getElementById('host').firstElementChild;fixture.release=ambiguous;fixture.remove=false;fixture.ambiguous=true;fixture.holdDirectory=true},ambiguous);
   await page.clock.runFor(31000);
   // The same unavailable message is already visible before this refresh.
   // Wait for the actual ambiguous directory to replace the previous panel,
   // not merely for that stale message, before changing the mocked release.
   await page.waitForFunction(()=>typeof fixture.finishDirectory==='function');
   assert.equal(await page.evaluate(()=>window.previousMapPanel.isConnected),true,'old unavailable panel stays until the directory resolves');
   await page.evaluate(()=>{fixture.holdDirectory=false;fixture.finishDirectory()});
   await page.waitForFunction(ambiguous=>fixture.directoryRelease===ambiguous&&!window.previousMapPanel.isConnected,ambiguous);
   await page.getByText(/No matching native area map in this release/).waitFor();
   assert.equal(await page.evaluate(()=>fixture.sectionRelease),null,'ambiguous name never opens a candidate');
   await page.evaluate(recovered=>{fixture.release=recovered;fixture.ambiguous=false},recovered);
   // Poll callbacks can still be resolving when the fake time jumps. Advance
   // in bounded increments until automatic polling requests the exact release.
   for(let elapsed=0;elapsed<65000;elapsed+=1000){
    if(await page.evaluate(recovered=>fixture.sectionRelease===recovered,recovered))break;
    await page.clock.runFor(1000);
   }
   const observed=await page.evaluate(()=>({section:fixture.sectionRelease,directory:fixture.directoryRelease,requests:fixture.requests}));
   assert.equal(observed.section,recovered,'automatic recovery across two poll intervals: '+JSON.stringify(observed));
   await page.getByRole('heading',{name:'First Town · 1'}).waitFor({timeout:10000});
   await page.evaluate(()=>view.dispose());
  }
  assert.deepEqual(errors,[]);
  await page.close();console.log('Automatic map refresh passed at '+width+'px');
 }await require('./region-streaming-browser.cjs')(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
