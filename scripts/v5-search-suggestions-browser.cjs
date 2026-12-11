/* Synthetic/local only. Usage: node script.cjs BASELINE_SOURCE OPTIMIZED_SOURCE HOST_DIR */
'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const [before,after,host]=process.argv.slice(2);
function matcher(file){
 const source=fs.readFileSync(file,'utf8'),end=source.indexOf('const done=');
 a.ok(end>0);
 return source.slice(0,end)+'return matches;})();';
}
(async()=>{
 const legacy=matcher(before),fast=matcher(after),password='synthetic-search-suggestions';
 const {createServer}=require(path.join(path.resolve(host),'beta-server.cjs'));
 const server=createServer({password});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const url='http://127.0.0.1:'+server.address().port,b=await chromium.launch();
 try{for(const width of [320,390,1280]){
  const c=await b.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,httpCredentials:{username:'beta',password}});
  try{
   const p=await c.newPage(),errors=[];p.setDefaultTimeout(6500);p.on('pageerror',e=>errors.push(e.message));
   await c.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
   await p.goto(url);await p.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
   const comparison=await p.evaluate(([legacy,fast])=>{
    const old=(0,eval)(legacy),next=(0,eval)(fast);
    const routes=V5Routes.map(r=>({value:r.id,label:r.region+' · '+r.name,search:r.name}));
    const dex=names.map((n,i)=>({id:i+1,value:n,label:n+' · #'+(i+1),search:n+' '+(i+1)}));
    const examples=[
     [routes,[...'abcdefghijklmnopqrstuvwxyz0123456789','route','route 1','unova route','unova route 1','pókemón league','dragonspiral','safari','Nuvema','absent probe']],
     [dex,[...'abcdefghijklmnopqrstuvwxyz0123456789','pika','pikachu','ee','farfetch','nidoran','25','#25','PÍKÁCHU','  pikachu  ','','absent probe']],
     [[{value:'b',label:'Route 2'},{value:'a',label:'Route 2'},{value:'x',label:'Route 12'},{value:'z',label:'Café · stop'}],['route','cafe','stop','2']],
    ];
    let queries=0;for(const [rows,qs] of examples)for(const q of qs){
     queries++;if(JSON.stringify(old(rows,q))!==JSON.stringify(next(rows,q).slice(0,12)))throw Error('ranking parity mismatch: '+q);
    }
    const workload=[[routes,'route'],[routes,'unova route'],[routes,'route 1'],[dex,'a'],[dex,'p'],[dex,'pika']];
    const samples=[[],[]];
    for(let i=-4;i<21;i++)for(const j of i%2?[1,0]:[0,1]){
     const fn=[old,next][j],start=performance.now();
     for(const [rows,q] of workload)fn(rows,q);
     if(i>=0)samples[j].push(performance.now()-start);
    }
    const median=ns=>ns.sort((x,y)=>x-y)[Math.floor(ns.length/2)];
    return {queries,routeRows:routes.length,dexRows:dex.length,oldMedianMs:median(samples[0]),optimizedMedianMs:median(samples[1])};
   },[legacy,fast]);
   console.log(width,'matcher',JSON.stringify(comparison)); const dexBefore=await p.evaluate(()=>JSON.stringify(p().dex));
   await p.evaluate(()=>go('Adventure','Find Pokémon'));
   const form=p.locator('form[data-starter-dex]');
   const input=form.locator('[name=query]');
   await input.fill('pika');
   const suggested=p.getByRole('button',{name:'View Pikachu details',exact:true});
   await suggested.waitFor();
   if(width<500)await suggested.tap();else await suggested.press('Enter');
   await p.waitForFunction(()=>document.querySelector('#starter-dex-detail')?.textContent.includes('Pikachu'));
   a.equal(await p.evaluate(()=>JSON.stringify(p().dex)),dexBefore);
   const routeProgress=await p.evaluate(()=>JSON.stringify(V().routeChecksV5??{}));
   await p.evaluate(()=>go('Adventure','Route library'));
   const lookup=p.locator('form[data-route-library] input[name=q]');
   await p.locator('form[data-route-library] [name=region]').selectOption('Unova');
   await lookup.fill('Route 10');
   const route=p.locator('form[data-route-library]').getByRole('button',{name:'Unova · Route 10',exact:true});
   await route.waitFor();if(width<500)await route.tap();else await route.click();
   await p.locator('[data-area-atlas="unova:route-10"]').waitFor();
   a.equal(await p.evaluate(()=>JSON.stringify(V().routeChecksV5??{})),routeProgress);
   a.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
   a.deepEqual(errors,[]);
   console.log(width,JSON.stringify(comparison));
  }finally{await c.close()}
 }}finally{await b.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
