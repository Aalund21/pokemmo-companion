/* Actual Wiki → original-map reference, with synthetic terrain & existing exact source metadata. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),{createServer}=require('../beta-server.cjs'),Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs');
const pw=require('playwright'),{release,image}=require('./guide-arrival-expansion-fixtures.cjs');
const refs=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
function marker(code,section,key){
 const hits=[...L.regionalRecords,...L.regionalActorRecords].filter(r=>r.code===code&&r.section===section&&r.key===key);assert.equal(hits.length,1);
 const r=hits[0];return L.regionalMarkerAnnotation(code,section,{...r,...(r.originalName?{nativeItemName:r.originalName}:{})});
}
function room(bounds,markers){const [x,z,x1,z1]=bounds,w=x1-x,h=z1-z;return {bounds,complete_terrain:true,walkGridUnit:32,walkGrid:Buffer.alloc(w*h*1024,3).toString('base64'),cells:[{x,z,w,h,image:'terrain'}],markers}}
const hiker=marker('CPUE','258','o10'),curtis=marker('CPUE','258','o1');
const pc={unit:32,names:{258:'Oreburgh Gate · 1F',259:'Oreburgh Gate · B1F',350:'Route 206',209:'Mt. Coronet · 3F',293:'Iron Island · B2F left room'},groups:{'Oreburgh Gate':['258','259'],'Route 206':['350'],'Mt. Coronet':['209'],'Iron Island':['293']}};
const pg={unit:32,names:{95:'Route 41',96:'National Park',487:'National Park · section 487',124:'Victory Road · 1F',178:'Victory Road · 2F',179:'Victory Road · 3F'},groups:{'Route 41':['95'],'National Park':['96','487'],'Victory Road':['124','178','179']}};
const pk={unit:32,names:{'3_44':'Route 25'},groups:{'Route 25':['3_44']}};
const ph={unit:1,names:{'26_13':'Safari Zone · Southeast'},groups:{'Safari Zone':['26_13']}};
const sections={BPEE:{'26_13':room([0,0,1,1],[])},BPRE:{'3_44':room([0,0,1,1],[])},CPUE:{258:room([0,0,1,1],[hiker,curtis]),259:room([0,0,1,1],[]),350:room([0,0,1,1],[]),209:room([0,0,1,1],[]),293:{...room([0,0,1,1],[]),complete_terrain:false}},IPKE:{95:room([0,0,1,1],[marker('IPKE','95','b3'),marker('IPKE','95','b4')]),96:room([2,1,3,2],[marker('IPKE','96','o1')]),487:room([2,1,3,2],[marker('IPKE','487','o1')]),179:room([0,0,1,1],[])}};
const mom=L.records.find(r=>r.area==='Nuvema Town'&&r.id==='xtransceiver'),actor={key:mom.key,type:mom.type,script:mom.script,x:6.5/32,y:5.5/32,sprite:147,sw:16,sh:16,...L.markerAnnotation(mom.area,mom.key,mom.type,{kind:mom.type,script:mom.script,sprite:mom.sprite,anchor:mom.anchor})};
assert(Q.guideObjectiveMarker(Q.guideObjectiveDescriptor(refs('Nuvema Town','Unova'),JSON.stringify(['unova:nuvema-town','items','xtransceiver'])),'390',[actor]));
const unova={version:'v122',release,areas:[{name:'Nuvema Town',views:[{label:'Outdoor',kind:'native',zone:389,matrix:'0',w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers:[]},{label:'Section 390',kind:'native',zone:390,w:1,h:1,cells:[{x:0,y:0,id:1,size:1}],markers:[actor]},{label:'Player’s room · 2F',kind:'native',zone:391,w:1,h:1,cells:[{x:0,y:0,id:2,size:1}],markers:[]}]}],regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:'Nuvema Town'}],labels:[{name:'Nuvema Town',x:5.5,y:5.5}],access:[]}]};
async function check(browser,origin,password,width){
 const context=await browser.newContext({viewport:{width,height:844},httpCredentials:{username:'beta',password}}),page=await context.newPage(),errors=[];let unavailable=false,wrong=false,duplicate=false,duplicateUnova=false,referenceUnavailable=false;
 page.on('pageerror',e=>errors.push(e.stack));
 await page.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/api/map-npc-references')return unavailable||referenceUnavailable?r.fulfill({status:503,body:'fixture unavailable'}):r.fulfill({json:refs(u.searchParams.get('area'),u.searchParams.get('region'))});
  if(u.pathname==='/api/unova-map/v122/npc-references')return r.fulfill({json:refs(u.searchParams.get('area'),'Unova')});
  if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['CPUE','IPKE','BPRE','BPEE']}});
  const code=u.pathname.match(/^\/api\/incremental-map\/v1\/current\/([A-Z]+)$/)?.[1];
  if(code&&['CPUE','IPKE','BPRE','BPEE'].includes(code))return unavailable?r.fulfill({status:503,body:'fixture unavailable'}):r.fulfill({json:{schema:1,release,region:code,payload:code==='CPUE'?(wrong?{...pc,names:{258:'Other Area · 1F',259:'Oreburgh Gate · B1F'},groups:{'Other Area':['258'],'Oreburgh Gate':['259']}}:pc):code==='IPKE'?pg:code==='BPEE'?ph:pk}});
  const m=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/([A-Z]+)\/sections\/([0-9_]+)$/);
  if(m&&sections[m[1]]?.[m[2]]){
   let s=sections[m[1]][m[2]];if(duplicate&&m[1]==='CPUE'&&m[2]==='258')s={...s,markers:[...s.markers,hiker]};
   return r.fulfill({json:{schema:1,region:m[1],release,sectionId:m[2],payload:{region:m[1],sectionId:m[2],section:s,images:{terrain:image},sprites:{}}}});
  }
  if(/\/api\/unova-map\/(?:current|v122)\/catalog$/.test(u.pathname))return r.fulfill({json:duplicateUnova?{...unova,areas:[{...unova.areas[0],views:[...unova.areas[0].views,{...unova.areas[0].views[1],label:'Alternate player house'}]}]}:unova});
  if(/\/api\/unova-map\/(?:current|v122)\/image\//.test(u.pathname))return r.fulfill({contentType:'image/png',body:Buffer.from(image.split(',')[1],'base64')});
  if(u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
  if(u.pathname.startsWith('/api/')&&unavailable)return r.fulfill({status:503,body:'fixture unavailable'});
  return r.continue();
 });
 const lookup=page.locator('[data-wiki-map-lookup]'),pin=page.locator('[data-wiki-location-pin]'),line=page.locator('[data-guide-reference-path],#guideReferenceCorridor');
 async function fit(){assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no horizontal overflow');assert.equal(await line.count(),0,'lookup must never present a walking route');}
 async function wiki(areaId,searchText,kind,query,exactId){
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');await page.evaluate(()=>go('Adventure','Companion wiki'));
  await page.getByRole('button',{name:'Find an area',exact:true}).click();const root=page.locator('[data-area-browser]');
  await root.locator('#ab-search').fill(searchText);await root.locator('[data-ab-action=open][data-ab-value="'+areaId+'"]').click();
  if(kind==='items'){await root.getByRole('button',{name:'Items & gifts',exact:true}).click();await root.getByRole('searchbox',{name:'Find item or gift'}).fill(query);}
  else if(kind==='npcs'){await root.getByRole('button',{name:'NPCs',exact:true}).click();await root.getByRole('searchbox',{name:'Find NPC or service'}).fill(query);await root.locator('[data-ab-npc] summary').click();}
  else{await root.getByRole('button',{name:'Trainers',exact:true}).click();await root.getByRole('searchbox',{name:'Find trainer'}).fill(query);await root.locator('[data-ab-trainer-results] [data-ab-action=trainer]').click();}
  const a=(exactId?root.locator('[data-ab-item-row="'+exactId+'"]'):root).getByRole('link',{name:'Find on map',exact:true});assert.equal(await a.count(),1);
  assert.ok(await a.evaluate(el=>{el.scrollIntoView({block:'center'});const b=el.getBoundingClientRect();const hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);return (hit===el||el.contains(hit))&&b.height>=44;}),'tappable map lookup');
  const href=new URL(await a.getAttribute('href'),origin);assert.equal(href.searchParams.get('locate'),'1');
  await a.click();await page.waitForURL(/locate=1/);return href.href;
 }
 try{
  const item=await wiki('sinnoh:oreburgh-gate','Sinnoh Oreburgh Gate','items','rock smash');await pin.waitFor();assert.match(await lookup.innerText(),/HM - Rock Smash.*west entrance.*Marked original-map reference/s);assert.equal(await pin.getAttribute('cx'),'7.5');await fit();
  await page.getByLabel('Browse sections in this area').selectOption('259');await page.getByRole('heading',{name:/Oreburgh Gate · B1F/}).waitFor();assert.equal(await pin.count(),0);assert.match(await lookup.innerText(),/No individual marker shown/);
  await page.getByLabel('Browse sections in this area').selectOption('258');await pin.waitFor();
  console.log(width,'Wiki item opens exact floor; section browsing clear/restore');
  await wiki('sinnoh:oreburgh-gate','Sinnoh Oreburgh Gate','trainers','Curtis');await pin.waitFor();assert.equal(await pin.getAttribute('cx'),'17.5');assert.match(await lookup.innerText(),/Camper Curtis.*Marked original-map reference/s);await fit();console.log(width,'Wiki trainer opens exact original actor');
  const npc=await wiki('sinnoh:oreburgh-gate','Sinnoh Oreburgh Gate','npcs','Hiker');await pin.waitFor();assert.equal(await pin.getAttribute('cx'),'7.5');assert.match(await lookup.innerText(),/Hiker.*Marked original-map reference/s);await fit();
  await wiki('unova:nuvema-town','Unova Nuvema Town','npcs','Looker');await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});await page.waitForFunction(()=>document.querySelector('[data-wiki-map-lookup]')?.textContent.includes('Original reference room only'));assert.match(await lookup.innerText(),/Looker.*Original reference room only/s);assert.equal(await pin.count(),0);await fit();
  console.log(width,'NPC card opens exact gift giver and automatic dialogue room');
  await wiki('kanto:route-25','Kanto Route 25','items','S.S. Ticket');
  assert.equal(new URL(page.url()).searchParams.get('area'),'Route 25');
  await page.waitForFunction(()=>document.querySelector('[data-wiki-map-lookup]')?.textContent.includes('Help Bill restore his normal form in Sea Cottage'));
  assert.match(await lookup.innerText(),/S\.S\. Ticket.*Help Bill restore his normal form in Sea Cottage.*No individual marker shown/s);
  assert.equal(await pin.count(),0);await fit();console.log(width,'Story reward retains exact source location without a fake pickup pin');
  for(const [area,search,item,id] of [['sinnoh:route-206','Sinnoh Route 206','PP Up','pp'],['sinnoh:mt-coronet','Sinnoh Mt. Coronet','Super Repel','3f-super-repel-1'],['hoenn:safari-zone','Hoenn Safari Zone','Nugget','nugget-hidden'],['johto:route-41','Johto Route 41','Stardust','dust-ne']]){
   // Filter by canonical full item name or unique source location to avoid same-name pickups.
   const query=area==='sinnoh:mt-coronet'?'NW rock':area==='hoenn:safari-zone'?'Near hidden PP Up':item;
   await wiki(area,search,'items',query,id);
   await page.locator('[data-wiki-location-room]').waitFor({state:'attached'});
   assert.match(await lookup.innerText(),/Original reference room only/);assert.equal(await pin.count(),0);await fit();
   console.log(width,item,'reviewed room only, no false pickup pin');
  }


  if(width===390){
   referenceUnavailable=true;await page.goto(npc);await page.getByRole('heading',{name:/Oreburgh Gate · 1F/}).waitFor();assert.match(await lookup.innerText(),/Hiker.*west entrance.*No individual marker shown/s);assert.equal(await pin.count(),0);await fit();referenceUnavailable=false;
   duplicate=true;await page.goto(npc);await page.getByRole('heading',{name:/Oreburgh Gate · 1F/}).waitFor();assert.equal(await pin.count(),0);await fit();duplicate=false;
   await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');await page.evaluate(()=>go('Adventure','Companion wiki'));await page.getByRole('button',{name:'Find an area',exact:true}).click();const root=page.locator('[data-area-browser]');await root.locator('#ab-search').fill('Unova Route 3');await root.locator('[data-ab-action=open][data-ab-value="unova:route-3"]').click();await root.getByRole('button',{name:'NPCs',exact:true}).click();await root.getByRole('searchbox',{name:'Find NPC or service'}).fill('Breeder Adelaide');await root.locator('[data-ab-npc] summary').click();assert.equal(await root.getByRole('link',{name:'Find on map',exact:true}).count(),0);assert.match(await root.locator('[data-ab-npc]').innerText(),/Item-derived lead/);
   console.log(width,'NPC reference-only fallback, duplicate marker rejection and derived card exclusion');
  }
  await wiki('johto:national-park','Johto National Park','items','Soothe Bell');const choose=page.getByLabel('Choose section',{exact:true});await choose.waitFor();assert.equal(await pin.count(),0);assert.equal(await choose.locator('option').count(),2);
  await choose.selectOption('487');await page.getByRole('button',{name:'Open area',exact:true}).click();await pin.waitFor();assert.match(await lookup.innerText(),/Soothe Bell.*Marked original-map reference/s);await fit();console.log(width,'Ambiguous original states preserve explicit section chooser');
  const unovaLink=await wiki('unova:nuvema-town','Unova Nuvema Town','items','Xtransceiver');await pin.waitFor();assert.match(await lookup.innerText(),/Xtransceiver.*Marked original-map reference/s);await fit();console.log(width,'Unova exact floor opens selected item');
  if(width===390){
   duplicateUnova=true;await page.goto(unovaLink);
   await page.getByLabel('Map section',{exact:true}).waitFor();assert.equal(await page.getByLabel('Map section',{exact:true}).locator('option').count(),4);assert.equal(await pin.count(),0);await fit();duplicateUnova=false;
   await wiki('johto:victory-road','Johto Victory Road','trainers','Silver');await page.locator('[data-wiki-location-room]').waitFor();assert.match(await lookup.innerText(),/Rival Silver.*Original reference room only/s);assert.equal(await pin.count(),0);await fit();console.log(width,'Moving NPC room and duplicate Unova views remain unpinned');
   // Existing area planner keeps start blank, never guesses player position.
   await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>v5ReadState.status==='ready');await page.evaluate(()=>go('Adventure','Companion wiki'));await page.getByRole('button',{name:'Find an area',exact:true}).click();const root=page.locator('[data-area-browser]');await root.locator('#ab-search').fill('Sinnoh Oreburgh Gate');await root.locator('[data-ab-action=open][data-ab-value="sinnoh:oreburgh-gate"]').click();await root.getByRole('button',{name:'Exits & access',exact:true}).click();await root.getByRole('button',{name:'Review all approach routes and regional access',exact:true}).click();
   assert.deepEqual(await page.evaluate(()=>({from:V().drafts.pathGraphV5.from,to:V().drafts.pathGraphV5.to})),{from:'',to:JSON.stringify(['sinnoh','oreburgh gate'])});
   console.log(width,'Area-level directions planner opens exact destination without a guessed start');
  }
  // Deliberately wrong/duplicate native identity must never become a target pin.
  if(width===390){for(const mode of ['wrong','duplicate']){
    wrong=mode==='wrong';duplicate=mode==='duplicate';
    await page.goto(item);await page.getByRole('heading',{name:wrong?/Other Area · 1F/:/Oreburgh Gate · 1F/}).waitFor();assert.equal(await pin.count(),0);assert.match(await lookup.innerText(),/No individual marker shown/);await fit();
   }wrong=duplicate=false;}
  unavailable=true;await page.goto(item);await page.locator('[data-reference-fallback="Sinnoh"]').waitFor({timeout:30000});assert.match(await lookup.innerText(),/HM - Rock Smash.*west entrance.*No individual marker shown/s);assert.equal(await pin.count(),0);await fit();console.log(width,'No native map fallback retains source directions only');
  assert.deepEqual(errors,[]);console.log(width,'PASS');
 }finally{await context.close()}
}
(async()=>{const password='synthetic-wiki-lookup-12345',server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){if(name==='WebKit'&&!exe)continue;
 const browser=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});try{for(const width of process.env.LOOKUP_WIDTH?[Number(process.env.LOOKUP_WIDTH)]:[320,390,1280]){await check(browser,origin,password,width);console.log(name,width,'PASS')}}finally{await browser.close()}
 }}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
