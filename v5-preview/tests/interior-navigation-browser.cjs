/* Actual companion Wiki + Map, synthetic authenticated/native directory responses only. */
'use strict';
const a=require('node:assert/strict'),path=require('node:path');
let pw;try{pw=require('playwright')}catch{pw=require('playwright-core')}
const root=path.resolve(process.argv[2]||path.join(__dirname,'..')),{createServer}=require(path.join(root,'beta-server.cjs')),I=require(path.join(root,'v5-map-interior-references.js')),R=require(path.join(root,'v5-route-tools.js')),fs=require('node:fs');
const routes=fs.readdirSync(path.join(root,'routes')).filter(n=>n.endsWith('.json')).map(n=>require(path.join(root,'routes',n)));
const graph=R.connections(routes),refs=graph.edges.map(e=>[e,I.connectionInteriorReference(e)]).filter(([,r])=>r),rooms=I.roomReferences(graph.edges);
const release='a'.repeat(64),codes={Kanto:'BPRE',Johto:'IPKE',Sinnoh:'CPUE'},dirs={};
for(const [region,name,id,group,label,display] of I.interiorViews){
 const dir=dirs[codes[region]]??={unit:region==='Kanto'?1:32,names:{},groups:{}};
 dir.names[id]=label;(dir.groups[group]??=[]).push(id);
}
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
function section(unit){return {bounds:[0,0,1,1],cells:[{x:0,z:0,w:1,h:1,image:'terrain'}],complete_terrain:true,walkGridUnit:unit,walkGrid:Buffer.alloc(unit*unit,1).toString('base64'),markers:[]}}
(async()=>{
 const password='synthetic-interior-map-12345',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
 try{
  for(const [engine,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
   if(engine==='WebKit'&&!exe)continue;
   const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
   try{
    for(const width of process.env.INTERIOR_WIDTH?[Number(process.env.INTERIOR_WIDTH)]:[320,390,1280]){
     const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];
     page.on('pageerror',e=>errors.push(e.message));
     await page.route('**/*',r=>{
      const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
      const start=u.pathname.match(/^\/api\/incremental-map\/v1\/current\/([A-Z]+)$/);
      if(start&&dirs[start[1]])return r.fulfill({json:{schema:1,release,region:start[1],payload:dirs[start[1]]}});
      if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['BPRE','IPKE','CPUE','BPEE']}});
      const s=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/([A-Z]+)\/sections\/([A-Za-z0-9_]+)$/);
      if(s&&Object.hasOwn(dirs[s[1]]?.names||{},s[2]))return r.fulfill({json:{schema:1,release,region:s[1],sectionId:s[2],payload:{sectionId:s[2],region:s[1],section:section(dirs[s[1]].unit),images:{terrain:image},sprites:{}}}});
      return r.continue();
     });
     let baseline=null;
     const flags=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5||{},challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
     const app=async()=>{await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});await page.waitForFunction(()=>v5ReadState.status==='ready',undefined,{timeout:30000});};
     const fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     const openNative=async(room,link)=>{
      const target=new URL(await link.getAttribute('href'),origin);
      a.equal(target.searchParams.get('region'),room.region);a.equal(target.searchParams.get('area'),room.mapName);a.equal(target.searchParams.has('goal'),false);
      await link.click();
      const view=I.interiorViews.find(v=>v[0]===room.region&&v[2]===room.section);
      await page.getByRole('heading',{name:view[5]+' · '+room.section,exact:true}).waitFor({timeout:20000}).catch(async err=>{console.log('diagnostic',page.url(),room,await page.locator('body').innerText(),errors);throw err});
      a.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);await fit();
     };
     for(const [edge,ref] of refs){
      await app();baseline??=await flags();a.equal(await flags(),baseline);
      // Existing Route library retains its exact entry link.
      await page.evaluate(id=>window.v5OpenAreaReference(id),edge.from);
      await page.locator('[data-library-focus="travel"]').click();
      const old=page.locator('[data-library-interior-map="'+ref.entrySection+'"]').first();await old.waitFor();
      const target=new URL(await old.getAttribute('href'),origin);a.equal(target.searchParams.get('region'),ref.region);a.equal(target.searchParams.get('area'),ref.mapName);a.match(await old.locator('..').innerText(),/access unverified/);
      // The compact Adventure/Wiki view no longer requires that detour.
      await page.evaluate(id=>window.v5OpenCompactArea(id),edge.from);
      const root=page.locator('[data-area-browser]');await root.getByRole('button',{name:'Exits & access',exact:true}).click();
      const group=root.locator('[data-ab-interior-map="'+ref.entrySection+'"]');await group.waitFor();a.match(await group.innerText(),/access unverified/);
      a.equal(await root.locator('[data-ab-exits] [data-ab-interior-room]').count(),0);
      a.equal(await group.locator('[data-ab-action="open"]').count(),0);
      const matches=rooms.filter(r=>r.from===edge.from&&r.building===ref.name);
      a.equal(await group.locator('[data-ab-interior-room]').count(),matches.length);
      for(const room of matches){
       const link=group.locator('[data-ab-interior-room="'+room.section+'"]'),url=new URL(await link.getAttribute('href'),origin);
       a.equal(url.searchParams.get('area'),room.mapName);a.equal(url.searchParams.get('region'),room.region);a.equal(url.searchParams.has('goal'),false);
      }
      await fit();a.equal(await flags(),baseline);
      const entry=matches.find(r=>r.entry);await openNative(entry,group.locator('[data-ab-interior-room="'+entry.section+'"]'));
     }
     // No false interior links for special areas with unresolved access.
     await app();
     for(const id of ['hoenn:route-105','hoenn:route-111','hoenn:route-120','sinnoh:route-224','sinnoh:route-228']){
      await page.evaluate(id=>window.v5OpenCompactArea(id),id);
      const root=page.locator('[data-area-browser]');await root.getByRole('button',{name:'Exits & access',exact:true}).click();
      a.equal(await root.locator('[data-ab-interior-room]').count(),0);a.equal(await flags(),baseline);
     }
     // Global Quick search uses exact source map identity, not a fuzzy
     // canonical area or route-library alias. All 30 rooms are searchable.
     const quick=async()=>{await page.locator('#v5-open-reference-finder').click();const d=page.locator('#v5-reference-finder');await d.getByLabel('Filter by type').selectOption('interior');return d};
     let dialog=await quick();
     const searchable=width===390?rooms:[rooms[0],rooms.find(r=>r.section==='200')];
     for(const room of searchable){
      await dialog.getByLabel('Search references').fill(room.region+' '+room.name);
      const hit=dialog.getByText(room.name,{exact:true});await hit.waitFor();
      a.equal(await hit.count(),1);a.match(await hit.locator('..').innerText(),/Interior map reference.*access unverified/s);
     }
     await dialog.getByLabel('Search references').fill('Hoenn Desert Ruins');a.equal(await dialog.locator('[data-v5-find-result]').count(),0);
     a.equal(await flags(),baseline);await dialog.getByRole('button',{name:'Close',exact:true}).click();
     // Test direct native opening from Quick search for one floor per building,
     // including the warehouse basement (not the first floor).
     const direct=width===390?refs.map(([e,ref])=>{const group=rooms.filter(r=>r.from===e.from&&r.building===ref.name);return group.at(-1)}):[rooms.find(r=>r.section==='200')];
     for(const room of direct){
      await app();dialog=await quick();await dialog.getByLabel('Search references').fill(room.region+' '+room.name);
      await dialog.getByText(room.name,{exact:true}).click();
      const viewed=I.interiorViews.find(v=>v[0]===room.region&&v[2]===room.section);
      await page.getByRole('heading',{name:viewed[5]+' · '+room.section,exact:true}).waitFor({timeout:20000});
      a.equal(new URL(page.url()).searchParams.get('area'),room.mapName);a.equal(await page.locator('[data-guide-objective-pin],[data-guide-reference-path]').count(),0);await fit();
     }
     await app();a.equal(await flags(),baseline);
     a.deepEqual(errors,[]);await context.close();console.log(engine,width,'six compact interior entry links, 30 room lookups, Quick search native handoffs and no false paths');
    }
   }finally{await browser.close()}
  }
 }finally{await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
