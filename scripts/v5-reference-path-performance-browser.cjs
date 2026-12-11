/* node script.cjs BASELINE_HOST OPTIMIZED_HOST */
'use strict';
const a=require('node:assert/strict'),path=require('node:path'),{chromium}=require('playwright');
const password='synthetic-route-performance';
async function host(folder){
 const {createServer}=require(path.join(path.resolve(folder),'beta-server.cjs')),server=createServer({password});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));return {server,url:'http://127.0.0.1:'+server.address().port};
}
async function exercise(b,url,width,optimized){
 const c=await b.newContext({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500,httpCredentials:{username:'beta',password}});
 try{
  await c.route('**/*',r=>r.request().url().startsWith(url+'/')?r.continue():r.abort());
  const p=await c.newPage(),errors=[];p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url);await p.waitForFunction(()=>v5Owner===state.current&&v5ReadState.status==='ready');
  const perf=await p.evaluate(optimized=>{
   const A=V5RouteTools,pairs=[];
   for(const region of ['Kanto','Johto','Hoenn','Sinnoh','Unova']){
    const ids=V5Routes.filter(r=>r.region===region).map(r=>r.id),skip=Math.floor(ids.length/7);
    for(let j=0;j<8;j++)pairs.push([ids[j*skip%ids.length],ids[(ids.length-1-j*3+ids.length)%ids.length]]);
   }
   pairs.push(['hoenn:petalburg-city','hoenn:rustboro-city'],['unova:route-1','unova:striaton-city'],['unova:striaton-city','unova:striaton-city'],['kanto:pallet-town','unova:route-1']);
   const opts=[{}, {available:[]},{available:['Surf','Cut','Strength','Rock Smash','Waterfall','Bike','Dive'],avoidUnreviewedThrough:true}];
   const find=(from,to,q)=>{const g=A.connections(V5Routes);return optimized?A.referencePathFromConnections(g,from,to,q):A.referencePath(V5Routes,from,to,q)};
   const results=pairs.flatMap(([x,y])=>opts.map(z=>find(x,y,z))),samples=[];
   for(let i=-4;i<21;i++){
    const start=performance.now();
    for(const [x,y] of pairs.slice(0,8))find(x,y,{});
    if(i>=0)samples.push(performance.now()-start);
   }
   return {results,medianMs:samples.sort((x,y)=>x-y)[10]};
  },optimized);
  await p.evaluate(()=>go('Adventure','Route library'));
  const form=p.locator('[data-library-travel]');
  await form.evaluate(f=>{for(let x=f.closest('details');x;x=x.parentElement.closest('details'))x.open=true});
  const actual=[];
  const progress=()=>p.evaluate(()=>JSON.stringify(V().routeChecksV5??{})),prior=await progress();
  for(const [from,to,strict] of [['unova:route-1','unova:striaton-city',false],['hoenn:petalburg-city','hoenn:rustboro-city',false],['kanto:pallet-town','unova:route-1',true]]){
   // Rerender may rebuild surrounding details. Make the form visible before interacting.
   await form.evaluate(f=>{for(let x=f.closest('details');x;x=x.parentElement.closest('details'))x.open=true});
   await form.locator('[name=from]').selectOption(from);await form.locator('[name=to]').selectOption(to);
   await form.locator('[name=strict]').setChecked(strict);
   const submit=form.getByRole('button',{name:'Find source-listed chain'});
   if(width<500)await submit.tap();else await submit.click();
   const rendered=await form.evaluate(f=>{
    const text=[];for(let n=f.nextElementSibling;n&&n.tagName!=='DETAILS';n=n.nextElementSibling)text.push(n.textContent);
    return text.join('\n');
   });
   a.match(rendered,/Source-listed chain|No sourced chain/);
   actual.push(rendered);
   a.equal(await progress(),prior);
   a.equal(await p.evaluate(()=>document.documentElement.scrollWidth-document.documentElement.clientWidth),0);
  }
  a.match(actual[1],/Split-area warning/);a.match(actual[2],/No sourced chain/);a.deepEqual(errors,[]);
  return {perf,actual};
 }finally{await c.close()}
}
(async()=>{
 const hosts=await Promise.all(process.argv.slice(2).map(host));let b;
 try{a.equal(hosts.length,2);b=await chromium.launch();
  for(const width of [320,390,1280]){
   const old=await exercise(b,hosts[0].url,width,false),next=await exercise(b,hosts[1].url,width,true);
   a.deepEqual(next.perf.results,old.perf.results);a.deepEqual(next.actual,old.actual);
   console.log(width,JSON.stringify({cases:old.perf.results.length,flowCases:old.actual.length,originalMedian:old.perf.medianMs,optimizedMedian:next.perf.medianMs}));
  }
 }finally{if(b)await b.close();await Promise.all(hosts.map(h=>new Promise(r=>h.server.close(r))))}
})().catch(e=>{console.error(e);process.exitCode=1});
