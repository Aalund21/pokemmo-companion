/* node v5-map-reference-perf-browser.cjs BASELINE_HOST OPTIMIZED_HOST */
'use strict';
const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const password='synthetic-map-layer-only';
async function listen(folder){
 const {createServer}=require(path.join(path.resolve(folder),'beta-server.cjs')),server=createServer({password});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 return {server,url:'http://127.0.0.1:'+server.address().port};
}
async function exercise(browser,url,width){
 const c=await browser.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,httpCredentials:{username:'beta',password}});
 try {
  await c.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
  const p=await c.newPage(),errors=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);await p.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
  await p.evaluate(()=>{
   const counts=window.mapPerfCounts={};
   for(const [obj,keys] of [[V5BuiltInAreaMaps,['activeRoom','referenceLayers','itemEvidence','sectionOverview']],[V5CommunityHistoricalReference,['alphaAreaIndex']]])for(const k of keys){
    const f=obj[k];obj[k]=function(...args){counts[k]=(counts[k]||0)+1;return f.apply(this,args)};
   }
   go('Adventure','Route library');
  });
  const state=()=>p.evaluate(()=>JSON.stringify(V().routeChecksV5??{})),initial=await state();
  const click=async l=>width<500?l.tap():l.click(),output=[],stats=[];
  for(const id of ['unova:route-8','unova:dragonspiral-tower']){
   await click(p.locator('[data-library-map-open="'+id+'"]'));
   for(const layer of ['none','trainers','items','both','alpha','none']){
    await click(p.locator('[data-map-reference-layer="'+layer+'"]'));
    const d=await p.evaluate(()=>{
     const g=document.querySelector('[aria-label="Map reference layers"]'),main=g.closest('.card');
     for(const k of Object.keys(window.mapPerfCounts))delete window.mapPerfCounts[k];
     const samples=[];
     for(let i=-3;i<9;i++){const start=performance.now();rerender();if(i>=0)samples.push(performance.now()-start)}
     samples.sort((x,y)=>x-y);
     const markup=document.querySelector('[aria-label="Map reference layers"]').closest('.card').innerHTML;
     return {counts:{...window.mapPerfCounts},samples:samples.length+3,median:samples[4],markup,stable:markup===main.innerHTML};
    });
    a.ok(d.stable);
    const layerCard=p.getByRole('group',{name:'Map reference layers'}).locator('xpath=ancestor::div[contains(@class,"card")][1]');
    if(id.endsWith('route-8')&&layer==='alpha')a.match(await layerCard.textContent(),/Jynx/);
    if(layer==='both'){
     await layerCard.getByRole('heading',{name:'Trainer references'}).waitFor();
     await layerCard.getByRole('heading',{name:'Collectible references'}).waitFor();
     const floor=layerCard.locator('[data-map-reference-floor]');
     if(await floor.count()){
      await click(floor);a.equal(await floor.getAttribute('aria-pressed'),'true');
      output.push(await layerCard.innerHTML());await click(floor);
     }
    }
    a.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
    a.equal(await state(),initial);
    output.push(d.markup);stats.push({id,layer,counts:d.counts,median:d.median,samples:d.samples});
   }
   await click(p.locator('[data-library-browse]'));
  }
  a.deepEqual(errors,[]);
  return {output,stats};
 }finally{await c.close()}
}
(async()=>{
 const h=await Promise.all(process.argv.slice(2).map(listen));let b;
 try{
  a.equal(h.length,2);b=await chromium.launch();
  for(const width of [320,390,1280]){
   const x=await exercise(b,h[0].url,width),y=await exercise(b,h[1].url,width);
   a.deepEqual(y.output,x.output,'visible reference markup and floor filters');
   for(let i=0;i<x.stats.length;i++){
    const o=x.stats[i],n=y.stats[i];
    a.equal(o.counts.alphaAreaIndex,o.samples);
    a.equal(n.counts.alphaAreaIndex??0,n.layer==='alpha'?n.samples:0);
    a.equal(n.counts.referenceLayers??0,['trainers','items','both'].includes(n.layer)?n.samples:0);
    a.equal(n.counts.itemEvidence??0,['items','both'].includes(n.layer)?n.samples:0);
    a.equal(n.counts.sectionOverview,n.samples);
   }
   const mapOnly=s=>s.filter(x=>x.layer==='none').reduce((n,x)=>n+x.median,0)/4;
   console.log(width,JSON.stringify({identicalMarkupCases:x.output.length,baselineMapOnlyMeanOfMedians:mapOnly(x.stats),optimizedMapOnlyMeanOfMedians:mapOnly(y.stats),baselineIndexCalls:x.stats.reduce((n,x)=>n+x.counts.alphaAreaIndex,0),optimizedIndexCalls:y.stats.reduce((n,x)=>n+(x.counts.alphaAreaIndex??0),0)}));
  }
 }finally{if(b)await b.close();await Promise.all(h.map(x=>new Promise(r=>x.server.close(r))))}
})().catch(e=>{console.error(e);process.exitCode=1});
