/* Real browser regression with synthetic delivery errors; no private map bytes. */
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
let pw;try{pw=require('playwright')}catch{pw=require('playwright-core')}
const root=path.join(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file));
(async()=>{
 const files=new Set(['unova-local-review.html','v5-native-map-landmark-data.js','v5-map-wiki-reference-data.js','v5-map-wiki-resolver.js','v5-map-story-reference-data.js','v5-map-crossing-reference-data.js','v5-map-npc-card.js','v5-raid-reference.js','v5-map-request.js','v5-guide-arrival-references.js','v5-incremental-map-viewer.js','v5-unova-map-refresh.js','v5-route-data.js','v5-directional-sketch-data.js','v5-honey-tree-references.js','v5-directional-sketch.js','v5-map-reference-fallback.js']);
 const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://localhost'),name=u.pathname.slice(1);
  if(u.pathname==='/map-fixture'){res.setHeader('Content-Type','text/html');return res.end('<style>body{margin:0}iframe{width:100%;height:760px;border:0}</style><iframe src="unova-local-review.html?map=1&amp;region=Johto&amp;area=New+Bark+Town"></iframe>')}
  if(u.pathname==='/guide-fixture'){res.setHeader('Content-Type','text/html');return res.end('<iframe src="unova-local-review.html?guide=1&amp;region=Kanto&amp;area=Pallet+Town"></iframe>')}
  if(u.pathname==='/guide-unova-fixture'){res.setHeader('Content-Type','text/html');return res.end('<iframe src="unova-local-review.html?guide=1&amp;region=Unova&amp;area=Nuvema+Town"></iframe>')}

  if(files.has(name)){res.setHeader('Content-Type',name.endsWith('.html')?'text/html':'text/javascript');return res.end(read(name))}
  res.writeHead(503,{'Content-Type':'application/json'});res.end('{}');
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
 try{
  const engines=[['Chromium',pw.chromium,process.env.V5_CHROMIUM_PATH]];
  if(process.env.WEBKIT_EXECUTABLE)engines.push(['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]);
  for(const [engine,type,exe] of engines){
   const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
   try{
    for(const width of [320,390,1280]){
     const context=await browser.newContext({viewport:{width,height:844}}),page=await context.newPage(),errors=[],requests=[];
     page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(new URL(r.url()).pathname));
     await page.goto(base+'/unova-local-review.html');
     await page.locator('[data-map-mode="world"]').waitFor();
     a.ok(!requests.includes('/v5-route-data.js'),'reference catalog stays lazy on initial world map');
     const homes={Kanto:'Pallet Town',Johto:'New Bark Town',Hoenn:'Littleroot Town',Sinnoh:'Twinleaf Town'};
     for(const [region,home] of Object.entries(homes)){
      await page.locator('[data-world-region="'+region+'"]').press('Enter');
      const fallback=page.locator('[data-reference-fallback="'+region+'"]');
      await fallback.getByRole('heading',{name:home+' · Reference map',exact:true}).waitFor();
      a.ok(await fallback.getByText(/not terrain, exact floors, or verified walking paths/).isVisible());
      a.ok(await fallback.locator('[data-starter-map]').isVisible());
      a.equal(await page.locator('[data-guide-reference-path], [data-guide-objective-pin]').count(),0);
      a.equal(await page.locator('#mapOptions').evaluate(x=>x.open),false);
      a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no mobile width overflow');
      await fallback.getByRole('button',{name:'Zoom in',exact:true}).click();
      a.ok(await fallback.locator('[data-starter-viewport-overview]').isVisible());
      await fallback.getByRole('button',{name:'Reset view',exact:true}).click();
      a.equal(await fallback.locator('[data-starter-viewport-overview]').count(),0);
      await fallback.getByRole('button',{name:'↑ World map',exact:true}).click();
      await page.locator('[data-map-mode="world"]').waitFor();
     }
     a.equal(requests.filter(x=>x==='/v5-route-data.js').length,1,'reuse one canonical catalog across regions');
     await page.goto(base+'/unova-local-review.html?region=Kanto&area=Route+1');
     let f=page.locator('[data-reference-fallback="Kanto"]');
     await f.getByRole('heading',{name:'Route 1 · Reference map',exact:true}).waitFor();
     await f.getByRole('combobox',{name:'Choose reference area'}).selectOption('kanto:pallet-town');
     await f.getByText('Source-listed connections',{exact:true}).click();
     await f.getByRole('button',{name:'Route 21 · south · Surf',exact:true}).click();
     await f.getByRole('heading',{name:'Route 21 · Reference map',exact:true}).waitFor();
     const oldPanel=await f.elementHandle();
     await f.getByRole('button',{name:'Retry native map',exact:true}).click();
     await page.waitForFunction(e=>!e.isConnected,oldPanel);
     await f.getByRole('heading',{name:'Route 21 · Reference map',exact:true}).waitFor();
     await page.goto(base+'/unova-local-review.html?region=Kanto&area=One+Island');
     f=page.locator('[data-reference-fallback="Kanto"]');
     await f.getByRole('heading',{name:'One Island · Reference map',exact:true}).waitFor();
     a.equal(await f.locator('[data-starter-map]').count(),0);
     await f.getByText('Source-listed connections',{exact:true}).click();
     await f.getByRole('button',{name:'Treasure Beach · south; water approach',exact:true}).click();
     await f.getByRole('heading',{name:'Treasure Beach · Reference map',exact:true}).waitFor();
     await f.getByText('Source-listed connections',{exact:true}).click();
     await f.getByRole('button',{name:'One Island · north; water approach',exact:true}).click();
     await f.getByRole('heading',{name:'One Island · Reference map',exact:true}).waitFor();
     await page.goto(base+'/unova-local-review.html?region=Kanto&area=Tanoby+Ruins');
     f=page.locator('[data-reference-fallback="Kanto"]');
     const tanoby=()=>f.getByRole('heading',{name:'Tanoby Ruins · Reference map',exact:true}).waitFor();
     await tanoby();
     for(const name of ['Monean','Liptoo','Weepth','Dilford','Scufib','Rixy','Viapois']){
      await f.getByText('Source-listed connections',{exact:true}).click();
      await f.getByRole('button',{name:name+' Chamber · chamber entrance',exact:true}).click();
      await f.getByRole('heading',{name:name+' Chamber · Reference map',exact:true}).waitFor();
      a.equal(await f.locator('[data-starter-map], [data-guide-reference-path], [data-guide-objective-pin]').count(),0);
      a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await f.getByText('Source-listed connections',{exact:true}).click();
      await f.getByRole('button',{name:'Tanoby Ruins · chamber exit',exact:true}).click();
      await tanoby();
     }
     // The aggregate Hoenn Underwater area is not a physical route.
     await page.goto(base+'/unova-local-review.html?region=Hoenn&area=Underwater');
     f=page.locator('[data-reference-fallback="Hoenn"]');
     await f.getByRole('heading',{name:'Underwater · Reference map',exact:true}).waitFor();
     await f.getByText('Source-listed connections',{exact:true}).click();
     a.equal(await f.getByRole('button',{name:/ · Area context only$/}).count(),9);
     a.equal(await f.locator('[data-guide-reference-path], [data-guide-objective-pin]').count(),0);
     await f.getByRole('button',{name:'Route 126 · Area context only',exact:true}).click();
     await f.getByRole('heading',{name:'Route 126 · Reference map',exact:true}).waitFor();
     a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     for(const [region,area,target] of [['Johto','Battle Frontier','Route 40'],['Hoenn','Lavaridge Town','Jagged Pass']]){
      await page.goto(base+'/unova-local-review.html?region='+region+'&area='+encodeURIComponent(area));
      f=page.locator('[data-reference-fallback="'+region+'"]');
      await f.getByRole('heading',{name:area+' · Reference map',exact:true}).waitFor();
      await f.getByText('Source-listed connections',{exact:true}).click();
      const link=f.getByRole('button',{name:target+' · Area context only',exact:true});
      await link.click();await f.getByRole('heading',{name:target+' · Reference map',exact:true}).waitFor();
      a.equal(await f.locator('[data-guide-reference-path], [data-guide-objective-pin]').count(),0);
     }
     // Sinnoh Honey Tree records are separate unpositioned room choices.
     await page.goto(base+'/unova-local-review.html?region=Sinnoh&area=Route+205');
     f=page.locator('[data-reference-fallback="Sinnoh"]');
     await f.getByRole('heading',{name:'Route 205 · Reference map',exact:true}).waitFor();
     for(const sector of ['north','south']){
      await f.locator('[data-builtin-room="starter-honey-tree-'+sector+'"]').click();
      a.equal(await f.locator('[data-builtin-room="starter-honey-tree-'+sector+'"]').getAttribute('aria-pressed'),'true');
      a.equal(await f.locator('[data-starter-landmark="starter-honey-tree-'+sector+'"]').count(),0);
      a.equal(await f.locator('[data-guide-reference-path], [data-guide-objective-pin]').count(),0);
      a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     }
     await page.goto(base+'/unova-local-review.html?region=Sinnoh&area=Route+218');
     f=page.locator('[data-reference-fallback="Sinnoh"]');
     await f.getByRole('heading',{name:'Route 218 · Reference map',exact:true}).waitFor();
     const tree=f.locator('[data-builtin-room="starter-tree"]');a.equal(await tree.count(),1);await tree.click();
     a.equal(await tree.getAttribute('aria-pressed'),'true');a.equal(await f.locator('[data-starter-landmark="starter-tree"]').count(),0);
     await page.goto(base+'/unova-local-review.html?region=Kanto&area=New+Bark+Town');
     f=page.locator('[data-reference-fallback="Kanto"]');
     await f.getByText(/No exact bundled area matches New Bark Town/).waitFor();
     a.equal(await f.locator('[data-starter-map]').count(),0);
     await page.goto(base+'/map-fixture');
     const embed=page.frameLocator('iframe');
     const embedded=embed.locator('[data-reference-fallback="Johto"]');
     await embedded.getByRole('heading',{name:'New Bark Town · Reference map',exact:true}).waitFor();
     a.ok(await embedded.locator('[data-starter-map]').isVisible());
     a.equal(await embed.locator('main > header').isVisible(),false);
     a.equal(await embed.locator('#mapOptions').isVisible(),false);
     a.ok(await embedded.evaluate(e=>e.ownerDocument.documentElement.scrollWidth<=e.ownerDocument.defaultView.innerWidth+1));
     await embedded.getByRole('button',{name:'Offline map options',exact:true}).click();
     a.equal(await embed.locator('#mapOptions').isVisible(),true);
     for(const [fixture,region,area] of [['guide-fixture','Kanto','Pallet+Town'],['guide-unova-fixture','Unova','Nuvema+Town']]){
      await page.goto(base+'/'+fixture);
      const guide=page.frameLocator('iframe');
      await guide.getByText('Area map unavailable. Open the full area map to retry.',{exact:true}).waitFor();
      a.equal(await guide.locator('[data-reference-fallback],#worldMapStage,[data-guide-reference-path],[data-guide-objective-pin]').count(),0);
      a.equal(await guide.locator('#mapOptions').evaluate(el=>el.open),false);
      a.equal(await guide.locator('#mapOptions').isVisible(),false);
      a.equal(new URL(await guide.locator('#guideMapFallback').getAttribute('href')).search,'?region='+region+'&area='+area);
     }
     await page.route('**/api/incremental-map/v1/current/BPRE',r=>r.fulfill({status:403,body:'denied'}));
     await page.goto(base+'/unova-local-review.html?region=Kanto');
     await page.getByText('Map access is limited. Please try again later.').waitFor();
     a.equal(await page.locator('[data-reference-fallback]').count(),0);
     await page.unroute('**/api/incremental-map/v1/current/BPRE');
     const before=requests.filter(x=>x==='/api/private-region-pack/v30').length;
     await page.route('**/api/private-region-pack/v69',r=>r.fulfill({status:429,body:'limited'}));
     await page.goto(base+'/unova-local-review.html?region=Kanto');
     await page.getByText(/Choose the verified four-region HTML preview/).waitFor();
     a.equal(requests.filter(x=>x==='/api/private-region-pack/v30').length,before,'rate-limited hosted response must not request another pack');
     a.equal(await page.locator('[data-reference-fallback]').count(),0);
     a.deepEqual(errors,[]);
     console.log(engine+' no-import fallback passed at '+width+'px (four regions, deep links, connections, zoom, retry, unavailable and access gates)');
     await context.close();
    }
   }finally{await browser.close()}
  }
 }finally{server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
