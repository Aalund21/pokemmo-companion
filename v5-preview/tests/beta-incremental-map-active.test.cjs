'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createActiveMapApi}=require('../beta-incremental-map-active.cjs');
const prefix='/api/incremental-map/v1',hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function fixture(){
 const objects=new Map(),save=(kind,value)=>{const raw=Buffer.from(JSON.stringify(value)),sha256=hash(raw);objects.set(sha256,raw);return {sha256,bytes:raw.length,kind}},idx=children=>save('index',{schema:1,children}),data=v=>save('data',v);
 const root=(label,codes=['IPKE','CPUE','BPEE','BPRE'])=>idx({regions:idx(Object.fromEntries(codes.map(code=>[code,idx({index:data({names:{'1':label},groups:{}})})]))) });
 const a=root('Old'),b=root('New'),incomplete=root('Incomplete',['BPRE']);let time=0,reads=0,objectReads=0,pointer=null;const api=createActiveMapApi({fallbackRoot:a,readObject:async key=>{objectReads++;return objects.get(key.split('/').at(-1))},readPointer:async()=>{reads++;return pointer},now:()=>time,refreshMs:1000});
 return {a,b,incomplete,api,objects,advance:()=>{time+=1001},set:r=>{pointer=r?Buffer.from(JSON.stringify(r)):null},setRaw:r=>{pointer=r},reads:()=>reads,objectReads:()=>objectReads};
}
const release=async f=>JSON.parse((await f.api(prefix+'/release','')).data).release;
const id=r=>hash(JSON.stringify(r));
test('missing pointer preserves configured fallback; valid pointer activates without restart',async()=>{const f=fixture();assert.equal(await release(f),id(f.a));f.set(f.b);f.advance();assert.equal(await release(f),id(f.b));assert.equal((await f.api(prefix+'/regions/BPRE','release='+id(f.a))).status,409);assert.equal(JSON.parse((await f.api(prefix+'/regions/BPRE','release='+id(f.b))).data).payload.names['1'],'New')});
test('rollback selects prior immutable release',async()=>{const f=fixture();f.set(f.b);assert.equal(await release(f),id(f.b));f.set(f.a);f.advance();assert.equal(await release(f),id(f.a))});
test('invalid or missing dependency never replaces last good release',async()=>{const f=fixture();f.set(f.b);await release(f);f.set(f.incomplete);f.advance();assert.equal(await release(f),id(f.b));f.setRaw(Buffer.from('{}'));f.advance();assert.equal(await release(f),id(f.b));f.set(null);f.advance();assert.equal(await release(f),id(f.b))});
test('polling coalesces concurrent requests and respects refresh interval',async()=>{const f=fixture();f.set(f.b);assert.deepEqual(await Promise.all(Array.from({length:10},()=>release(f))),Array(10).fill(id(f.b)));assert.equal(f.reads(),1);await release(f);assert.equal(f.reads(),1);f.advance();await release(f);assert.equal(f.reads(),2)});

test('activation hands its verified directory cache to the serving API without a second storage traversal',async()=>{
 const f=fixture();f.set(f.b);const current=await release(f),before=f.objectReads();assert.ok(before>0);
 for(const region of ['IPKE','CPUE','BPEE','BPRE'])assert.equal((await f.api(prefix+'/regions/'+region,'release='+current)).status,200);
 assert.equal(f.objectReads(),before);
});
