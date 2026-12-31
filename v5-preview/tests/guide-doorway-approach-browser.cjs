/* Real embedded native map viewer, synthetic geometry only. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright'),Q=require('../v5-map-npc-card.js'),L=require('../beta-map-content-links.cjs');
const read=require('../beta-npc-references.cjs').createReferenceIndex(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')),ref=read('Nuvema Town','Unova'),release='a'.repeat(64),base='http://127.0.0.1:9875';
const key=(kind,id)=>JSON.stringify([ref.routeId,kind,id]),prior=key('items','xtransceiver'),goal=key('npcs','interaction:unova:nuvema-town:bianca-house-dialogue');
const mark=id=>{
 const n=L.records.find(r=>r.area==='Nuvema Town'&&r.key===id),m={key:n.key,type:n.type,script:n.script,x:(n.anchor[2]+.5)/32,y:(n.anchor[3]+.5)/32,...L.markerAnnotation(n.area,n.key,n.type,{kind:n.type,script:n.script,sprite:n.sprite,anchor:n.anchor})};
 return m;
};
const mom=mark('390:actor:0'),bianca=mark('392:actor:2');
const billRef=read('Route 25','Kanto'),billKey=JSON.stringify([billRef.routeId,'rooms','bill-ticket']),bill=Q.guideObjectiveDescriptor(billRef,billKey),billOutside='9_9',middle='9_10';
const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=';
const bDoor=(key,x,z,target,arrival)=>({key,x,z,target,arrival,type:'warp',status:'linked',footprint:[1,1]});
const bRoom=markers=>({bounds:[0,0,20,20],complete_terrain:true,walkGridUnit:1,walkGrid:Buffer.alloc(400,3).toString('base64'),cells:[{x:0,z:0,w:20,h:20,image:'terrain'}],markers});
const billDir={unit:1,names:{[billOutside]:'Route 25',[middle]:'Route 25 · Entry corridor',[bill.section]:bill.label},groups:{'Route 25':[billOutside,middle,bill.section]}};
const billSections={
 [billOutside]:bRoom([bDoor('w0',8,5,middle,[2,9])]),
 [middle]:bRoom([bDoor('w0',2,9,billOutside,[8,5]),bDoor('w1',8,4,bill.section,[4,10])]),
 [bill.section]:bRoom([bDoor('w0',4,10,middle,[8,4]),{key:bill.appearanceKey,type:'object',script:bill.appearanceScript,graphics:bill.appearanceGraphics,x:bill.appearanceX,z:bill.appearanceZ}])
};
assert.equal(Q.guideObjectiveMarker(Q.guideObjectiveDescriptor(ref,prior),390,[mom]),mom);
assert.equal(Q.guideObjectiveMarker(Q.guideObjectiveDescriptor(ref,goal),392,[bianca]),bianca);
function fixture(bad=false){
 const door=(key,x,y,zone,matrix,back,bx,by,box)=>({key,type:'warp',x:x/32,y:y/32,label:'Door',arrivalKey:back,destination:{name:'Nuvema Town',zone,matrix,arrival:[bx/32,by/32]},...(box?{hitbox:box.map(v=>v/32)}:{})});
 const home=door('390:0',4.5,10.5,389,'0','389:0',14.5,12.5);
 const outsideHome=door('389:0',14.5,12.5,390,null,'390:0',4.5,10.5,[11,9,18,14]);
 const outsideBianca=door('389:1',8.5,21.5,392,null,'392:0',4.5,11.5,[6,18,13,23]);
 const insideBianca=door('392:0',4.5,11.5,389,'0','389:1',8.5,21.5);
 if(bad)outsideHome.conditional=true;
 const view=(zone,label,matrix,markers,referenceWalks=[])=>({zone,label,kind:'native',matrix,w:1,h:1,cells:[{id:0,x:0,y:0,size:1}],markers,referenceWalks});
 return {version:'v122',release,areas:[{name:'Nuvema Town',views:[view(389,'Outdoor map','0',[outsideHome,outsideBianca]),view(390,'Section 390',null,[home,mom],[{from:mom.key,to:home.key,points:[[5.5,5.5],[5.5,6.5],[5.5,7.5],[5.5,8.5],[5.5,9.5],[5.5,10.5]]}]),view(392,'Bianca’s home',null,[insideBianca,bianca],[{from:insideBianca.key,to:bianca.key,points:[[4.5,10.5],[4.5,9.5],[4.5,8.5],[4.5,7.5],[4.5,6.5]]}])]}],regional:[{matrix:'0',season:'Standard',cells:[{x:5,y:5,id:0,size:1,name:'Nuvema Town'}],labels:[{name:'Nuvema Town',x:5.5,y:5.5}],access:[]}]};
}
(async()=>{
 const browser=await chromium.launch();
 try{for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:844}}),errors=[];let bad=false;page.on('pageerror',e=>errors.push(e.message));
  await page.route(base+'/**',r=>{const u=new URL(r.request().url());
   if(u.pathname==='/host')return r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><iframe style="width:100%;height:700px;border:0"></iframe>'});
   if(u.pathname==='/api/unova-map/v122/npc-references')return r.fulfill({json:ref});
   if(u.pathname==='/api/map-npc-references')return r.fulfill({json:billRef});
   if(u.pathname==='/api/incremental-map/v1/current/BPRE')return r.fulfill({json:{schema:1,region:'BPRE',release,payload:billDir}});
   if(u.pathname==='/api/incremental-map/v1/release')return r.fulfill({json:{schema:1,release,regions:['BPRE']}});
   const section=u.pathname.match(/^\/api\/incremental-map\/v1\/regions\/BPRE\/sections\/([A-Za-z0-9_]+)$/);
   if(section&&billSections[section[1]])return r.fulfill({json:{schema:1,region:'BPRE',release,sectionId:section[1],payload:{region:'BPRE',sectionId:section[1],section:billSections[section[1]],images:{terrain:png},sprites:{BPRE:{[bill.appearanceGraphics]:{src:png,w:16,h:24}}}}}});
   if(/\/api\/unova-map\/(current|v122)\/catalog$/.test(u.pathname))return r.fulfill({json:fixture(bad)});
   if(u.pathname==='/api/unova-map/current/release')return r.fulfill({json:{release}});
   if(/\/api\/unova-map\/(current|v122)\/image\//.test(u.pathname))return r.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="green"/></svg>'});
   if(/^\/(?:unova-local-review\.html|[\w.-]+\.js)$/.test(u.pathname)){const f=path.join(__dirname,'..',u.pathname.slice(1));if(fs.existsSync(f))return r.fulfill({contentType:u.pathname.endsWith('.js')?'text/javascript':'text/html',body:fs.readFileSync(f)});}
   return r.fulfill({status:404,body:'not found'});
  });
  await page.goto(base+'/host');
  const open=async()=>{await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Unova',area:'Nuvema Town',guide:'1',goal,fromGoal:prior,hasPrior:'1',approach:'bianca-house'}));const f=page.frameLocator('iframe');await f.locator('#hostedMapCanvas').waitFor();return f};
  let f=await open();const select=f.getByLabel('Map section');
  await f.locator('[data-guide-doorway-approach]').waitFor();
  assert.equal(await select.inputValue(),'1','start beside the previous completed objective, not outside or inside destination');
  await f.locator('#guideReferenceCorridor').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Outdoor map/);
  await f.locator('[data-connection-pin="390:0"]').click();await f.locator('[data-guide-doorway-approach]').waitFor();assert.equal(await select.inputValue(),'0');await f.locator('#guideReferenceCorridor').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Bianca/);
  await f.locator('[data-connection-pin="389:1"]').click();await f.locator('[data-guide-objective-pin]').waitFor();assert.equal(await select.inputValue(),'2');await f.locator('#guideReferenceCorridor').waitFor();assert.equal(await f.locator('[data-guide-doorway-approach]').count(),0);
  // A stale/conditional reciprocal door must not produce a fabricated chain.
  bad=true;await page.goto(base+'/host');f=await open();await f.getByText(/rendered pixels/).waitFor({state:'attached'});assert.equal(await f.locator('[data-guide-doorway-approach],#guideReferenceCorridor').count(),0);
  console.log(width,'Nuvema previous floor → outdoor doorway → Bianca room; conditional door rejected');
  await page.goto(base+'/host');await page.locator('iframe').evaluate((f,url)=>f.src=url,base+'/unova-local-review.html?'+new URLSearchParams({region:'Kanto',area:'Route 25',guide:'1',goal:billKey}));
  f=page.frameLocator('iframe');await f.locator('[data-guide-doorway-approach]').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/Entry corridor/);assert.equal(await f.locator('[data-guide-reference-path]').count(),0);
  await f.locator('[data-native-exit]').click();await f.locator('[data-guide-doorway-approach]').waitFor();assert.match(await f.locator('[data-guide-doorway-approach]').getAttribute('aria-label'),/section 30_0/);await f.locator('[data-guide-reference-path]').waitFor();
  await f.locator('[data-native-exit]').last().click();await f.locator('[data-guide-room-reference]').waitFor({state:'attached'});assert.equal(await f.locator('[data-guide-doorway-approach]').count(),0);
  assert.deepEqual(errors,[]);await page.close();console.log(width,'Kanto outdoor approach → intermediate doorway corridor → Bill room');
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
