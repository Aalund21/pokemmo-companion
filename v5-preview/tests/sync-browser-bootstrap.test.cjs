'use strict';
const test=require('node:test'),a=require('node:assert/strict'),{EventEmitter}=require('node:events'),{bootstrapSyncPage}=require('./sync-browser-workflow.cjs');
const origin='http://127.0.0.1:45678';
function fixture(attempts){
 const errors=[],outside=[],logs=[],page=new EventEmitter();let calls=0;
 page.goto=async(url,opts)=>{a.equal(url,origin+'/test');a.deepEqual(opts,{waitUntil:'load'});const t=attempts[calls++];a.ok(t,'unexpected retry');for(const r of t.failed||[])page.emit('requestfailed',{url:()=>origin+r.path,method:()=>r.method||'GET',failure:()=>({errorText:r.error})});for(const r of t.http||[])page.emit('response',{url:()=>origin+r.path,status:()=>r.status});if(t.pageError)errors.push('synthetic JS error');if(t.external)outside.push('synthetic outside request');if(t.gotoError)throw Error('navigation failed');};
 page.waitForFunction=async()=>{if(attempts[calls-1].notReady)throw Error('not ready');};
 return {page,errors,outside,logs,calls:()=>calls,run:()=>bootstrapSyncPage(page,origin,errors,outside,x=>logs.push(x))};
}
const reset={path:'/v5-sync-client.js',error:'net::ERR_CONNECTION_RESET'};
test('sync bootstrap retries a transient loopback script GET once before credentials',async()=>{const x=fixture([{failed:[reset],notReady:true},{}]);await x.run();a.equal(x.calls(),2);a.equal(x.logs.length,1);a.match(x.logs[0],/ERR_CONNECTION_RESET/);a.equal(x.page.listenerCount('requestfailed'),0);a.equal(x.page.listenerCount('response'),0);});
test('sync bootstrap does not retry persistent transport failure more than once',async()=>{const x=fixture([{failed:[reset],notReady:true},{failed:[reset],notReady:true}]);await a.rejects(x.run(),/attempt 2.*ERR_CONNECTION_RESET/);a.equal(x.calls(),2);});
test('sync bootstrap fails immediately for HTTP, JS, external, unknown or non-GET failures',async()=>{for(const t of [{http:[{path:'/v5-sync-client.js',status:404}],notReady:true},{failed:[reset],pageError:true,notReady:true},{failed:[reset],external:true,notReady:true},{failed:[{...reset,error:'net::ERR_ABORTED'}],notReady:true},{failed:[{...reset,method:'POST'}],notReady:true},{notReady:true}]){const x=fixture([t]);await a.rejects(x.run(),/attempt 1/);a.equal(x.calls(),1);a.equal(x.logs.length,0);a.equal(x.page.listenerCount('requestfailed'),0);}});
test('sync bootstrap accepts clean readiness without retry',async()=>{const x=fixture([{}]);await x.run();a.equal(x.calls(),1);a.equal(x.logs.length,0);});
