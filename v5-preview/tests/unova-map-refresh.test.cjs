'use strict';const test=require('node:test'),assert=require('node:assert/strict');
const {createClient,imageUrl,validate,watch}=require('../v5-unova-map-refresh.js');
const a='a'.repeat(64),b='b'.repeat(64),c='c'.repeat(64),catalog=release=>({version:'v122',...(release?{release}:{}),areas:[],regional:[]});
const response=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'content-type':'application/json'}});
const read=r=>r.json();
test('current catalog is preferred and every dynamic image request binds the archive digest',async()=>{
 const calls=[],client=createClient(async(url,opts)=>{calls.push([url,opts]);return response(catalog(a))},read);
 const x=await client.initial();assert.equal(x.release,a);assert.equal(calls.length,1);assert.equal(calls[0][0],'/api/unova-map/current/catalog');assert.equal(calls[0][1].credentials,'same-origin');assert.equal(calls[0][1].redirect,'error');
 assert.equal(imageUrl(x,2999),'/api/unova-map/current/image/2999?release='+a);
 assert.equal(imageUrl(catalog(),0),'/api/unova-map/v122/image/0');
 for(const x of [-1,3000,'0',1.5])assert.throws(()=>imageUrl(catalog(a),x));assert.throws(()=>imageUrl(catalog('../'),1));
});
test('pinned fallback only on absent/unavailable current endpoint, not permissions or malformed response',async()=>{
 for(const code of [404,503,401,403,429]){
  const calls=[],client=createClient(async url=>{calls.push(url);return url.includes('/current/')?response({},code):response(catalog())},read);
  if(code===404||code===503){assert.equal((await client.initial()).release,undefined);assert.equal(calls.length,2)}
  else{await assert.rejects(client.initial());assert.equal(calls.length,1)}
 }
 const client=createClient(async()=>response(catalog('invalid')),read);await assert.rejects(client.initial(),/Invalid Unova release/);
 assert.throws(()=>validate({...catalog(a),areas:[{name:'Bad'}]},true));
 assert.throws(()=>validate({...catalog(a),regional:[{matrix:'0',cells:[]}]},true));
});
test('poll skips hidden tab, detects inconsistent release, and retries without replacing a good view',async()=>{
 let clock=0,visible=false,next=b,cat=c,changes=[],calls=0;
 const w=watch({release:a,client:{async release(){calls++;return next},async catalog(){return catalog(cat)}},visible:()=>visible,now:()=>clock,pollMs:0,onChange:x=>changes.push(x.release)});
 assert.equal(await w.refresh(),false);assert.equal(calls,0);
 visible=true;assert.equal(await w.refresh(),false);assert.deepEqual(changes,[]);
 cat=b;clock=1001;assert.equal(await w.refresh(),true);assert.deepEqual(changes,[b]);
 clock=2002;assert.equal(await w.refresh(),false);assert.deepEqual(changes,[b]);
 w.dispose();next=c;clock=4000;assert.equal(await w.refresh(),false);
});
test('watch coalesces calls and cannot replace a disposed view',async()=>{
 let resolve,signal,calls=0,changes=0;
 const w=watch({release:a,client:{release(s){signal=s;calls++;return new Promise(r=>{resolve=r})},async catalog(){throw Error('must not fetch')}},pollMs:0,onChange(){changes++}});
 const first=w.refresh(),second=w.refresh();assert.equal(first,second);assert.equal(calls,1);w.dispose();assert.equal(signal.aborted,true);resolve(b);assert.equal(await first,false);assert.equal(changes,0);
});
test('a pinned fallback watches for an exact available active release without discarding the fallback',async()=>{
 let clock=0,unavailable=true,next=b,cat=c,changes=[];
 const w=watch({release:undefined,client:{async release(){return next},async catalog(){if(unavailable)throw Error('not yet available');return catalog(cat)}},now:()=>clock,pollMs:0,onChange:x=>changes.push(x.release)});
 assert.equal(await w.refresh(),false);assert.deepEqual(changes,[]);
 unavailable=false;clock=1001;assert.equal(await w.refresh(),false);assert.deepEqual(changes,[]);
 cat=b;clock=2002;assert.equal(await w.refresh(),true);assert.deepEqual(changes,[b]);
 clock=3003;assert.equal(await w.refresh(),false);assert.deepEqual(changes,[b]);
 w.dispose();next=c;clock=4004;assert.equal(await w.refresh(),false);
 assert.throws(()=>watch({release:null}),/Invalid Unova release/);
});
