/* Actual native landmark cards with synthetic geometry and original source identities. */
'use strict';
const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const rows=[
 ['Sinnoh','CPUE','342','Route 201',{key:'o4',type:'object',script:7,graphics:94,x:151,z:843,role:'Directional signpost · native object'},'Sign to Sandgem Town',[4,26,5,27],32,'not a verified exit or walking path'],
 ['Kanto','BPRE','1_0','Viridian Forest',{key:'background3',type:'background',script:'unresolved',kind:0,x:6,z:12,role:'Background interaction — role unverified'},'Exit sign',[0,0,54,69],1,'current PokeMMO wording'],
 ['Hoenn','BPEE','0_0','Petalburg City',{key:'background1',type:'background',script:'unresolved',kind:1,x:26,z:12,role:'Background interaction — role unverified'},'Poké Mart sign',[0,0,30,30],1,'current PokeMMO wording'],
 ['Johto','IPKE','33','Route 29',{key:'b0',type:'background',script:5,native_type:1,x:581,z:397,role:'Background interaction — role unverified'},'Directional signpost',[18,12,21,13],32,'not a verified exit or walking path'],
 ['Kanto','BPRE','10_5','Celadon City',{key:'background1',type:'background',script:'unresolved',kind:0,x:10,z:3,role:'Background interaction — role unverified'},'Vending machine',[0,0,19,14],1,'Fresh Water']
];
(async()=>{const browser=await chromium.launch({headless:true});try{
 for(const width of [390,1280]){
  const ctx=await browser.newContext({viewport:{width,height:844}});try{
   const page=await ctx.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>r.request().url()==='http://fixture.local/'?r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main></main>'}):r.abort());
   await page.goto('http://fixture.local/');
   for(const name of ['v5-native-map-landmark-data.js','v5-map-wiki-reference-data.js','v5-map-wiki-resolver.js','v5-map-story-reference-data.js','v5-map-crossing-reference-data.js','v5-map-npc-card.js','v5-map-request.js','v5-guide-arrival-references.js','v5-incremental-map-viewer.js'])await page.addScriptTag({path:path.join(__dirname,'..',name)});
   for(const [region,code,section,area,marker,title,bounds,unit,expected] of rows){
    await page.evaluate(({region,code,section,area,marker,bounds,unit})=>{
     window.landmarkView?.dispose();const api=V5IncrementalMapViewer,release='a'.repeat(64),directory={names:{[section]:area},groups:{[area]:[section]},unit};
     const [x,z,x1,z1]=bounds,json=data=>new Response(JSON.stringify(data),{status:200,headers:{'content-type':'application/json'}});
     const client=api.createClient(async url=>url.endsWith('/release')?json({schema:1,release,regions:Object.values(api.codes)}):json({schema:1,release,region:code,sectionId:section,payload:{sectionId:section,region:code,section:{bounds,complete_terrain:true,cells:[{x,z,w:x1-x,h:z1-z}],markers:[marker]},images:{}}}));
     window.landmarkView=api.mount({host:document.querySelector('main'),regionName:region,release,directory,client,onBack:()=>{},onLegacy:()=>{}});return landmarkView.open(section);
    },{region,code,section,area,marker,bounds,unit});
    await page.getByRole('button',{name:'Inspect '+title,exact:true}).click();const modal=page.locator('dialog[open]');
    await modal.getByText(new RegExp(expected,'i')).first().waitFor();
    a.equal(await modal.getByText(/Loading interaction reference|Reference data unavailable/).count(),0);
    a.equal(await page.locator('[data-guide-reference-path]').count(),0);
    await page.keyboard.press('Escape');
   }
   a.deepEqual(errors,[]);console.log(width+' PASS native signs and service cards across four regional renderers');
  }finally{await ctx.close()}
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
