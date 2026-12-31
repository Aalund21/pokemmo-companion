'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createActiveMapApi}=require('../beta-incremental-map-active.cjs');
const {objectKey}=require('../beta-incremental-map-reader.cjs');
const {createServer}=require('../beta-server.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const fixture=(label,objects)=>{
 const put=(value,kind)=>{const data=Buffer.from(JSON.stringify(value)),hash=sha(data);objects.set(objectKey(hash),data);return {sha256:hash,bytes:data.length,kind}};
 const index=children=>put({schema:1,children},'index');
 const image=put(label,'data'),layout=put({cells:[{image:'tile'}]},'data');
 const region=index({index:put({names:{'1':label},groups:{[label]:['1']},unit:1},'data'),sections:index({'1':index({layout})})});
 const root=index({regions:index(Object.fromEntries(['IPKE','CPUE','BPEE','BPRE'].map(r=>[r,region]))),shared:index({images:index({tile:image})})});
 return {root,raw:Buffer.from(JSON.stringify(root)),release:sha(JSON.stringify(root))};
};
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve}};
async function responsive(p){
 let timer;try{return await Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Pinned read waited for blocked release check')),500)})])}finally{clearTimeout(timer)}
}
const path='/api/incremental-map/v1/regions/IPKE/sections/1',release='/api/incremental-map/v1/release';
test('warm regional pinned requests finish during blocked publication check; new release swaps atomically',async()=>{
 const objects=new Map(),a=fixture('Old synthetic map',objects),b=fixture('New synthetic map',objects);
 let now=0,pointer=a.raw,reads=0;
 const gate=deferred(),entered=deferred();
 const handle=createActiveMapApi({readObject:async k=>objects.get(k),readPointer:async()=>{reads++;if(pointer===null){entered.resolve();return gate.promise}return pointer},now:()=>now,refreshMs:1000});
 assert.equal(JSON.parse((await handle(release,'')).data).release,a.release);
 now=1001;pointer=null;const discovery=handle(release,'');await entered.promise;
 try{
  const results=await responsive(Promise.all(Array.from({length:3},()=>handle(path,'release='+a.release))));
  for(const result of results){assert.equal(result.status,200);const data=JSON.parse(result.data);assert.equal(data.release,a.release);assert.equal(data.payload.images.tile,'Old synthetic map')}
  assert.equal(reads,2);
 }finally{gate.resolve(b.raw)}
 assert.equal(JSON.parse((await discovery).data).release,b.release);
 assert.equal((await handle(path,'release='+a.release)).status,409);
 const next=JSON.parse((await handle(path,'release='+b.release)).data);
 assert.equal(next.payload.images.tile,'New synthetic map');assert.equal(next.release,b.release);
});
test('regional cold start still coalesces and verifies directories before serving a pin',async()=>{
 const objects=new Map(),a=fixture('Synthetic map',objects),gate=deferred();let reads=0;
 const handle=createActiveMapApi({readObject:async k=>objects.get(k),readPointer:async()=>{reads++;return gate.promise}});
 const one=handle(path,'release='+a.release),two=handle(release,'');
 assert.equal(reads,1);gate.resolve(a.raw);
 assert.equal((await one).status,200);assert.equal(JSON.parse((await two).data).release,a.release);assert.equal(reads,1);
});
test('failed regional refresh retains last release and does not retry until interval',async()=>{
 const objects=new Map(),a=fixture('Synthetic map',objects);let now=0,ptr=a.raw,reads=0;
 const handle=createActiveMapApi({readObject:async k=>objects.get(k),readPointer:async()=>{reads++;return ptr},now:()=>now,refreshMs:1000});
 await handle(release,'');now=1001;ptr=Buffer.from('bad');assert.equal((await handle(path,'release='+a.release)).status,200);
 assert.equal(JSON.parse((await handle(release,'')).data).release,a.release);
 assert.equal(reads,2);
 await handle(release,'');assert.equal(reads,2);
});
test('authenticated regional HTTP path continues serving pinned sections during publication checks',async t=>{
 const objects=new Map(),a=fixture('Synthetic map',objects),gate=deferred(),entered=deferred();let now=0,reads=0;
 const password='synthetic-test-password-123',Authorization='Basic '+Buffer.from('beta:'+password).toString('base64');
 const server=createServer({password,incrementalAutoActivate:true,incrementalRead:async k=>objects.get(k),incrementalPointerRead:async()=>{reads++;if(now){entered.resolve();return gate.promise}return a.raw},now:()=>now});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>{gate.resolve(null);server.closeAllConnections();return new Promise(r=>server.close(r))});
 const url='http://127.0.0.1:'+server.address().port;const get=p=>fetch(url+p,{headers:{Authorization}});
 assert.equal((await fetch(url+release)).status,401);assert.equal(reads,0);
 assert.equal((await get(release)).status,200);now=31000;const discovery=get(release);await entered.promise;
 try{const res=await responsive(get(path+'?release='+a.release));assert.equal(res.status,200);assert.equal((await res.json()).release,a.release)}finally{gate.resolve(null)}
 assert.equal((await discovery).status,200);assert.equal(reads,2);
});
test('first pinned request starts one background refresh; unknown pins await it',async()=>{
 const objects=new Map(),a=fixture('Old',objects),b=fixture('New',objects),gate=deferred();let now=0,reads=0;
 const handle=createActiveMapApi({readObject:async k=>objects.get(k),readPointer:async()=>{reads++;return now?gate.promise:a.raw},now:()=>now,refreshMs:1000});
 await handle(release,'');now=1001;
 try{
  assert.equal((await responsive(handle(path,'release='+a.release))).status,200);assert.equal(reads,2);
  const candidate=handle(path,'release='+b.release);let finished=false;candidate.then(()=>{finished=true});await new Promise(r=>setImmediate(r));assert.equal(finished,false);
  gate.resolve(b.raw);assert.equal((await candidate).status,200);assert.equal(reads,2);
 }finally{gate.resolve(null)}
 assert.equal((await handle(path,'release='+b.release+'&release='+a.release)).status,400);
});
