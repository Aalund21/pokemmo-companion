'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {withDeadline,throwIfAborted,mapVisible,observeMapVisibility}=require('../v5-map-request.js');
const V=require('../v5-incremental-map-viewer.js'),U=require('../v5-unova-map-refresh.js');
const old='a'.repeat(64),next='b'.repeat(64),tick=()=>new Promise(r=>setImmediate(r));
const defer=()=>{let resolve,reject;const promise=new Promise((r,j)=>{resolve=r;reject=j});return {promise,resolve,reject}};
test('deadline works without AbortSignal.any, timeout or throwIfAborted',async()=>{
 const before=[Object.getOwnPropertyDescriptor(AbortSignal,'any'),Object.getOwnPropertyDescriptor(AbortSignal,'timeout'),Object.getOwnPropertyDescriptor(AbortSignal.prototype,'throwIfAborted')];
 try{
  delete AbortSignal.any;delete AbortSignal.timeout;delete AbortSignal.prototype.throwIfAborted;
  const parent=new AbortController();assert.equal(await withDeadline(parent.signal,100,async signal=>{throwIfAborted(signal);return 42}),42);
  const catalog={schema:1,release:old,region:'BPRE',sectionId:'1',payload:{region:'BPRE',sectionId:'1',section:{cells:[],bounds:[0,0,1,1]},images:{}}};
  let calls=0;const client=V.createClient(async()=>{calls++;return new Response(JSON.stringify(catalog),{headers:{'content-type':'application/json'}})});
  const first=await withDeadline(parent.signal,100,s=>client.section('BPRE','1',old,s));
  assert.equal(first.sectionId,'1');assert.equal((await client.section('BPRE','1',old,parent.signal)).sectionId,'1');assert.equal(calls,1);
  parent.abort();await assert.rejects(client.section('BPRE','1',old,parent.signal),e=>e.name==='AbortError');assert.equal(calls,1);
 }finally{for(const [i,[o,k]] of [[AbortSignal,'any'],[AbortSignal,'timeout'],[AbortSignal.prototype,'throwIfAborted']].entries())if(before[i])Object.defineProperty(o,k,before[i])}
});
test('pre-aborted parent never starts work; parent abort beats late and synchronous resolution',async()=>{
 const stopped=new AbortController();stopped.abort();let calls=0;
 await assert.rejects(withDeadline(stopped.signal,100,()=>{calls++}));assert.equal(calls,0);
 const parent=new AbortController(),pending=defer();let child;
 const r=withDeadline(parent.signal,100,s=>{child=s;return pending.promise});parent.abort();assert.equal(child.aborted,true);await assert.rejects(r);
 pending.resolve('late');await tick();
 const sync=new AbortController();await assert.rejects(withDeadline(sync.signal,100,()=>{sync.abort();return 'wrong'}));
});
test('deadline rejects an adapter that ignores abort; successful requests remove listeners and timers',async()=>{
 let child;
 await assert.rejects(withDeadline(null,10,s=>{child=s;return new Promise(()=>{})}),e=>e.name==='TimeoutError');
 assert.equal(child.aborted,true);
 const parent=new AbortController();
 let adds=0,removes=0;const a=parent.signal.addEventListener.bind(parent.signal),r=parent.signal.removeEventListener.bind(parent.signal);
 parent.signal.addEventListener=(...args)=>{adds++;return a(...args)};
 parent.signal.removeEventListener=(...args)=>{removes++;return r(...args)};
 let completed;assert.equal(await withDeadline(parent.signal,20,s=>{completed=s;return Promise.resolve('ok')}),'ok');
 assert.equal(adds,1);assert.equal(removes,1);
 await new Promise(r=>setTimeout(r,30));parent.abort();assert.equal(completed.aborted,false);
});
test('both regional and Unova watchers discard results after view becomes invisible',async()=>{
 for(const type of ['regional','unova']){
  let visible=true,changes=0;const pending=defer();let called=0;
  const client={release:async()=>next,directory:()=>{called++;return pending.promise},catalog:()=>{called++;return pending.promise}};
  const watch=type==='regional'?V.watchRelease({client,region:'BPRE',release:old,visible:()=>visible,pollMs:0,onChange:()=>{changes++}}):U.watch({client,release:old,visible:()=>visible,pollMs:0,onChange:()=>{changes++}});
  const r=watch.refresh();await tick();assert.equal(called,1);visible=false;pending.resolve({release:next,names:{},groups:{}});
  assert.equal(await r,false);assert.equal(changes,0);watch.dispose();
 }
});
test('both release watchers cancel hidden in-flight reads and immediately refresh on reveal',async()=>{
 for(const type of ['regional','unova']){
  const doc=new EventTarget();doc.hidden=false;
  const pending=defer(),signals=[],mounts=[];
  let reads=0;
  const client={release:async()=>next,directory:(_region,_release,signal)=>read(signal),catalog:signal=>read(signal)};
  function read(signal){signals.push(signal);return ++reads===1?pending.promise:Promise.resolve({release:next,names:{},groups:{}})}
  const opts={client,release:old,doc,pollMs:0,visible:()=>!doc.hidden,onChange:(...args)=>mounts.push(type==='regional'?args[0]:args[0].release)};
  const watcher=type==='regional'?V.watchRelease({...opts,region:'BPRE'}):U.watch(opts);
  const first=watcher.refresh();await tick();assert.equal(reads,1);
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(signals[0].aborted,true,type+' hidden map aborts the active read');
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(await first,false);
  await tick();await tick();
  assert.equal(reads,2,type+' resumes without waiting a full interval');
  assert.deepEqual(mounts,[next]);
  pending.resolve({release:next});await tick();assert.deepEqual(mounts,[next],'late canceled result cannot remount');
  watcher.dispose();doc.dispatchEvent(new Event('visibilitychange'));await tick();assert.equal(reads,2);
 }
});
test('ancestor visibility and disclosure state gate map work without waking on unrelated changes',()=>{
 const doc=new EventTarget();doc.hidden=false;
 const owner=new EventTarget();let shown=true,visibility='visible',observer,disconnected=false;
 owner.getComputedStyle=()=>({visibility});
 owner.MutationObserver=class{constructor(fn){this.fn=fn;this.nodes=[];observer=this}observe(node,opts){this.nodes.push([node,opts])}disconnect(){disconnected=true}};
 const disclosure={tagName:'DETAILS',open:true,children:[],parentElement:null},card={parentElement:disclosure,hidden:false};
 const frame={parentElement:card,hidden:false,isConnected:true,ownerDocument:{defaultView:owner},getClientRects:()=>shown?[{}]:[]};
 doc.defaultView={frameElement:frame};
 let calls=0;const stop=observeMapVisibility(doc,()=>calls++);
 assert.equal(mapVisible(doc),true);assert.equal(observer.nodes.length,3);
 disclosure.open=false;assert.equal(mapVisible(doc),false);observer.fn();assert.equal(calls,1);
 observer.fn();assert.equal(calls,1);disclosure.open=true;observer.fn();assert.equal(calls,2);
 card.hidden=true;assert.equal(mapVisible(doc),false);observer.fn();assert.equal(calls,3);
 card.hidden=false;shown=false;observer.fn();assert.equal(calls,3);shown=true;owner.dispatchEvent(new Event('resize'));assert.equal(calls,4);
 visibility='hidden';observer.fn();assert.equal(calls,5);visibility='visible';observer.fn();assert.equal(calls,6);
 frame.hidden=true;observer.fn();assert.equal(calls,7);frame.hidden=false;observer.fn();assert.equal(calls,8);
 doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(calls,9);
 stop();assert.equal(disconnected,true);doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(calls,9);
});
test('regional watcher does not mount a result after disposal even if adapter ignores abort',async()=>{
 const pending=defer();let changes=0;const watcher=V.watchRelease({client:{release:async()=>next,directory:()=>pending.promise},region:'BPRE',release:old,pollMs:0,onChange:()=>{changes++}});
 const r=watcher.refresh();await tick();watcher.dispose();assert.equal(await r,false);pending.resolve({});await tick();assert.equal(changes,0);
});
test('regional refresh awaits a deduplicated asynchronous Guide plan and aborts it on disposal',async()=>{
 for(const disposed of [false,true]){
  const plan=defer();let calls=0,mounted=0,signal;
  const watcher=V.watchRelease({client:{release:async()=>next,directory:async()=>({})},region:'BPRE',release:old,pollMs:0,onChange:async(_release,_directory,s)=>{calls++;signal=s;await plan.promise;if(!s.aborted)mounted++}});
  const first=watcher.refresh();await tick();assert.equal(calls,1);assert.equal(watcher.refresh(),first);assert.equal(mounted,0);
  if(disposed){watcher.dispose();assert.equal(await first,false);assert.equal(signal.aborted,true);plan.resolve();await tick();assert.equal(mounted,0)}
  else{plan.resolve();assert.equal(await first,true);assert.equal(mounted,1);watcher.dispose()}
 }
});
test('tile request works without modern AbortSignal helpers and ignores delayed result after dispose',async()=>{
 const methods=[AbortSignal.any,AbortSignal.timeout];delete AbortSignal.any;delete AbortSignal.timeout;
 try{
  const pending=defer(),calls=[],paint=[];const s=V.streamTiles({request:(ids,signal)=>{calls.push({ids,signal});return pending.promise},cache:V.tileCache(),paint:id=>paint.push(id),progress(){},stale:assert.fail});
  s.update([{id:'1',x:0,y:0,width:1,height:1}],{x:0,y:0,w:1,h:1});assert.equal(calls.length,1);
  s.dispose();assert.equal(calls[0].signal.aborted,true);pending.resolve({'1':'data:image/png;base64,AAAA'});await tick();assert.deepEqual(paint,[]);
 }finally{if(methods[0])AbortSignal.any=methods[0];if(methods[1])AbortSignal.timeout=methods[1]}
});
test('world map loads helper first and all inline syntax compiles; no unsupported combinators remain',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../unova-local-review.html'),'utf8');
 const helper=html.indexOf('src="./v5-map-request.js"'),viewer=html.indexOf('src="./v5-incremental-map-viewer.js"'),unova=html.indexOf('src="./v5-unova-map-refresh.js"');
 assert(helper>=0&&helper<viewer&&helper<unova);assert.doesNotMatch(html,/AbortSignal\.(?:any|timeout)/);
 for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
});
test('browser-script branch initializes in declared order even without modern signal helpers',async()=>{
 const context={AbortController,AbortSignal:{},setTimeout,clearTimeout,setInterval,clearInterval,Error,Promise,Date,Response,TextDecoder};
 vm.createContext(context);
 for(const name of ['v5-map-request.js','v5-guide-arrival-references.js','v5-incremental-map-viewer.js','v5-unova-map-refresh.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),context);
 assert.equal(await context.V5MapRequest.withDeadline(null,200,()=>Promise.resolve('ok')),'ok');
 assert.equal(typeof context.V5IncrementalMapViewer.createClient,'function');assert.equal(typeof context.V5UnovaMapRefresh.watch,'function');
});
