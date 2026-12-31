'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),pw=require('playwright'),{createServer}=require('../beta-server.cjs'),Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs'),{release,image}=require('./guide-arrival-expansion-fixtures.cjs');
const password='synthetic-chamber-context-12345',server=createServer({password}),refs=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'));
const items=L.records.filter(r=>r.area==='Guidance Chamber'),markers=items.map(r=>({key:r.key,type:r.type,script:r.script,x:(r.anchor[2]+.5)/32,y:(r.anchor[3]+.5)/32,sprite:r.sprite||110,sw:16,sh:16,...L.markerAnnotation(r.area,r.key,r.type,{kind:r.type,script:r.script,sprite:r.sprite,anchor:r.anchor})}));
for(const r of items)a.ok(Q.guideObjectiveMarker(Q.guideObjectiveDescriptor(refs('Guidance Chamber','Unova'),JSON.stringify(['unova:mistralton-cave','items',r.id])),'335',markers));
const view=(zone,markers=[])=>({label:'Original room reference',kind:'native',zone,matrix:'0',w:1,h:1,cells:[{x:0,y:0,id:0,size:1}],markers});
const fixture={version:'v122',release,regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:'Guidance Chamber'}],labels:[{name:'Guidance Chamber',x:5.5,y:5.5}]}],areas:[{name:'Guidance Chamber',views:[view(335,markers)]},{name:'Trial Chamber',views:[view(336)]}]};
// Trial's synthetic zone is only a fixture; no production section claim.
async function check(page,origin){
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let refUnavailable=false,duplicate=false;const requests=[];
 await page.route('**/*',r=>{
  const u=new URL(r.request().url());if(u.origin!==origin)return r.abort();
  if(u.pathname==='/api/unova-map/v122/npc-references'){requests.push(u.searchParams.get('area'));return refUnavailable?r.fulfill({status:503,body:'fixture unavailable'}):r.fulfill({json:refs(u.searchParams.get('area'),'Unova')})}
  if(/\/api\/unova-map\/(?:current|v122)\/catalog$/.test(u.pathname))return r.fulfill({json:duplicate?{...fixture,areas:[{...fixture.areas[0],views:[view(335,[...markers,markers[0]])]},fixture.areas[1]]}:fixture});
  if(/\/api\/unova-map\/(?:current|v122)\/image\//.test(u.pathname))return r.fulfill({contentType:'image/png',body:Buffer.from(image.split(',')[1],'base64')});
  if(u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
  return r.continue();
 });
 await page.goto(origin,{waitUntil:'domcontentloaded',timeout:60000});
 await page.waitForFunction(()=>v5ReadState.owner===state.current&&v5ReadState.status==='ready',null,{timeout:30000});
 await page.evaluate(()=>{V().ui.externalArtworkV5=false});
 const flags=()=>page.evaluate(()=>JSON.stringify({owner:state.current,checks:V().routeChecksV5,challenge:V().challengeV5,progress:p().checks,dex:p().dex,inventory:V().inventory}));
 const before=await flags(),root=page.locator('[data-area-browser]'),panel=root.locator('[data-ab-chamber-reference]');
 const fit=async()=>a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no overflow');
 const mapURLs=[];
 const open=async id=>{a.equal(await page.evaluate(id=>window.v5OpenCompactArea(id),id),true);await root.waitFor()};
 for(const [name,parent,parentId,id] of [['Guidance Chamber','Mistralton Cave','unova:mistralton-cave','reference:unova:guidance-chamber'],['Trial Chamber','Victory Road','unova:victory-road','reference:unova:trial-chamber']]){
  await open(parentId);await root.getByRole('button',{name:'Pokémon',exact:true}).click();
  await panel.getByRole('button',{name:new RegExp(name)}).click();await root.getByRole('heading',{name,exact:true}).waitFor();
  a.equal(await page.evaluate(()=>V().ui.compactAreasV5.id),id);
  const url=new URL(await panel.getByRole('link',{name:'Open named map'}).getAttribute('href'),origin);
  a.equal(url.searchParams.get('area'),name);a.equal(url.searchParams.get('region'),'Unova');a.equal(url.searchParams.has('goal'),false);mapURLs.push([name,url.href]);
  a.match(await panel.innerText(),/unverified/);await fit();
  await panel.getByRole('button',{name:parent,exact:true}).click();await root.getByRole('heading',{name:parent,exact:true}).waitFor();
  await root.getByRole('button',{name:'Exits & access',exact:true}).click();
  a.equal(await root.locator('[data-ab-exits]').getByRole('button',{name:new RegExp(name)}).count(),0);
  await panel.getByRole('button',{name:new RegExp(name)}).click();await root.getByRole('heading',{name,exact:true}).waitFor();
  if(name==='Trial Chamber')a.equal(await panel.getByRole('button',{name:/Chamber items/}).count(),0);
 }
 await open('reference:sinnoh:honey-tree');a.equal(await panel.count(),0);
 await open('reference:unova:guidance-chamber');
 await panel.getByRole('button',{name:'Chamber items (5)',exact:true}).click();
 await root.getByRole('heading',{name:'Mistralton Cave',exact:true}).waitFor();
 a.equal(await root.getByLabel('Recorded floor').inputValue(),'Guidance Chamber');
 a.equal(await root.locator('[data-ab-item-row]').count(),5);
 const linkUrls=[];
 for(const id of ['revive','dusk','rare','carbos','great-guidance']){
  const row=root.locator('[data-ab-item-row="'+id+'"]'),link=row.getByRole('link',{name:'Find on map',exact:true});
  const url=new URL(await link.getAttribute('href'),origin);
  a.equal(url.searchParams.get('area'),'Guidance Chamber');a.deepEqual(JSON.parse(url.searchParams.get('goal')),['unova:mistralton-cave','items',id]);linkUrls.push(url.href);
 }
 a.equal(await flags(),before);
 const lookup=page.locator('[data-wiki-map-lookup]'),pin=page.locator('[data-wiki-location-pin]'),line=page.locator('[data-guide-reference-path],#guideReferenceCorridor');
 // Follow the actual rendered Wiki link into the separately named original map.
 await root.locator('[data-ab-item-row="revive"]').getByRole('link',{name:'Find on map',exact:true}).click();
 await pin.waitFor({timeout:30000});a.match(await lookup.innerText(),/Revive.*Guidance Chamber.*Marked original-map reference/s);
 a.equal(await line.count(),0);await fit();a.ok(requests.includes('Guidance Chamber'));
 for(const url of linkUrls.slice(1)){await page.goto(url);await pin.waitFor({timeout:30000});a.match(await lookup.innerText(),/Guidance Chamber.*Marked original-map reference/s);a.equal(await line.count(),0);await fit();}
 if(page.viewportSize().width===390){
  duplicate=true;await page.goto(linkUrls[0]);await lookup.getByText(/No individual marker shown/).waitFor();a.equal(await pin.count(),0);a.match(await lookup.innerText(),/Revive.*Guidance Chamber/s);duplicate=false;
  refUnavailable=true;await page.goto(linkUrls[0]);await lookup.getByText(/Revive.*No individual marker shown/s).waitFor();a.equal(await pin.count(),0);a.equal(await line.count(),0);await fit();refUnavailable=false;
  const wrong=new URL(linkUrls[0]);wrong.searchParams.set('goal',JSON.stringify(['unova:mistralton-cave','items','repel']));
  await page.goto(wrong.href);await lookup.getByText(/No individual marker shown/).waitFor();a.doesNotMatch(await lookup.innerText(),/Super Repel/);a.equal(await pin.count(),0);
 }
 for(const [name,url] of mapURLs){
  await page.goto(url);await page.getByRole('heading',{name,exact:true}).waitFor({timeout:30000});
  a.equal(await line.count(),0);a.equal(await pin.count(),0);await fit();
 }
 a.deepEqual(errors,[]);
}
(async()=>{await new Promise((res,rej)=>{server.once('error',rej);server.listen(0,'127.0.0.1',res)});const origin='http://127.0.0.1:'+server.address().port;
 try{for(const [name,type,exe] of [['Chromium',pw.chromium,undefined],['WebKit',pw.webkit,process.env.WEBKIT_EXECUTABLE]]){
  if(name==='WebKit'&&!exe)continue;const b=await type.launch({headless:true,...(exe?{executablePath:exe}:{})});
  try{for(const width of process.env.CHAMBER_WIDTH?[Number(process.env.CHAMBER_WIDTH)]:[320,390,1280]){const page=await b.newPage({viewport:{width,height:844},httpCredentials:{username:'beta',password}});page.setDefaultTimeout(12000);try{await check(page,origin);console.log(name,width+'px two chamber contexts, five exact original marker lookups and identity checks passed')}finally{await page.close()}}}
  finally{await b.close()}
 }}finally{server.closeAllConnections();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
