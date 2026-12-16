'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {createReferenceLoader}=require('../v5-map-npc-card.js');
const empty=()=>({trainers:[],npcs:[],gifts:[],shops:[],trades:[],randomRewards:[]});
const ok=data=>({ok:true,status:200,data});
const read=async r=>r.data;
test('NPC reference loader caches valid and missing areas, and bounds entries by recency',async()=>{
 const calls=[];
 const load=createReferenceLoader(async name=>{calls.push(name);return name==='missing'?{status:404,ok:false}:ok(empty())},read,2);
 await load('A');assert.equal(await load('missing'),null);
 await load('A');await load('B');await load('A');
 assert.equal(await load('missing'),null);
 assert.equal(await load('missing'),null);
 assert.deepEqual(calls,['A','missing','B','missing']);
});
test('NPC reference loader retries transient and malformed responses instead of caching them',async()=>{
 let calls=0;
 const load=createReferenceLoader(async()=>[++calls===1?{status:503,ok:false}:calls===2?ok({trainers:[]}):ok(empty())][0],read);
 await assert.rejects(load('A'),/unavailable/);
 await assert.rejects(load('A'),/Invalid/);
 assert.deepEqual(await load('A'),empty());
 await load('A');assert.equal(calls,3);
});
test('NPC reference loader does not cache a canceled request even if transport resolves',async()=>{
 let release,calls=0;
 const load=createReferenceLoader(async()=>{calls++;return calls===1?new Promise(resolve=>release=resolve):ok(empty())},read);
 const ctrl=new AbortController(),old=load('A',ctrl.signal);ctrl.abort();release(ok(empty()));
 await assert.rejects(old,{name:'AbortError'});
 await load('A');assert.equal(calls,2);
});
test('NPC reference loader rejects cancellation during JSON parsing without poisoning cache',async()=>{
 let release,calls=0;
 const load=createReferenceLoader(async()=>{calls++;return ok(empty())},async r=>calls===1?new Promise(resolve=>release=resolve):r.data);
 const ctrl=new AbortController(),old=load('A',ctrl.signal);await Promise.resolve();ctrl.abort();release(empty());
 await assert.rejects(old,{name:'AbortError'});
 await load('A');assert.equal(calls,2);
});
test('NPC reference loader keeps area identities separate and honors already aborted cache hits',async()=>{
 const load=createReferenceLoader(async name=>ok({...empty(),area:name}),read);
 assert.equal((await load('Route 1')).area,'Route 1');
 assert.equal((await load('Route 10')).area,'Route 10');
 const ctrl=new AbortController();ctrl.abort();
 await assert.rejects(load('Route 1',ctrl.signal),{name:'AbortError'});
});

test('NPC loader rejects incorrect region and map identity without caching; exact echoed aliases remain valid',async()=>{
 const responses=[{...empty(),region:'Kanto',area:'Route 1',requestedArea:'Shopping Mall'},{...empty(),region:'Unova',area:'Route 1',requestedArea:'Route 1'},{...empty(),area:'Route 10'},{...empty(),region:'Unova',area:'Shopping Mall Nine',requestedArea:'Shopping Mall'}];
 let calls=0;const load=createReferenceLoader(async()=>ok(responses[calls++]),read);
 for(let i=0;i<3;i++)await assert.rejects(load('Shopping Mall'),/Mismatched/);
 assert.equal((await load('Shopping Mall')).area,'Shopping Mall Nine');
 assert.equal((await load('Shopping Mall')).requestedArea,'Shopping Mall');assert.equal(calls,4);
});
