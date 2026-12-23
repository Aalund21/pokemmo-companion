'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createReader,objectKey}=require('../beta-incremental-map-reader.cjs');
function fixture(){
 const objects=new Map(),save=(kind,value)=>{const raw=Buffer.from(JSON.stringify(value)),sha256=crypto.createHash('sha256').update(raw).digest('hex');objects.set(objectKey(sha256),raw);return {kind,sha256,bytes:raw.length}},data=v=>save('data',v),index=children=>save('index',{schema:1,children});
 const layout=data({cells:[{image:'tile'}]}),markers=data([{type:'object',graphics:5,nativeInitialFacing:'north'},{type:'object',graphics:5,nativeInitialFacing:'south'}]),collision=data({walkGrid:'test'}),image=data('fixture image'),base=data({src:'base'}),face=data({north:{src:'north'},west:{src:'unused'}}),dir=data({names:{'1':'Example'},groups:{}});
 const root=index({regions:index({BPRE:index({index:dir,sections:index({'1':index({layout,markers,collision})})})}),shared:index({images:index({tile:image}),sprites:index({BPRE:index({'5':base})}),facingSprites:index({BPRE:index({'5':face})})})});
 return {root,objects,base,read:async key=>objects.get(key)};
}
test('hydrates selected map and exact facing fallback, not unrelated directions',async()=>{const f=fixture(),r=createReader(f.root,f.read),h=JSON.parse(JSON.stringify(await r.section('BPRE','1')));assert.deepEqual(h.images,{tile:'fixture image'});assert.deepEqual(h.sprites,{BPRE:{'5':{src:'base'}}});assert.deepEqual(h.facingSprites,{BPRE:{'5':{north:{src:'north'}}}});assert.equal(h.section.walkGrid,'test');assert.deepEqual(await r.directory('BPRE'),{names:{'1':'Example'},groups:{}})});
test('coalesces reads and reuses verified data',async()=>{const f=fixture();let n=0;const r=createReader(f.root,async key=>{n++;return f.read(key)});const [a,b]=await Promise.all([r.section('BPRE','1'),r.section('BPRE','1')]);assert.deepEqual(a,b);assert.equal(n,r.stats().requests);await r.section('BPRE','1');assert.equal(n,r.stats().requests)});
test('rejects corruption, missing referenced sprites, and invalid paths',async()=>{const f=fixture(),bad=createReader(f.root,async()=>Buffer.from('bad'));await assert.rejects(bad.section('BPRE','1'),/integrity/);f.objects.delete(objectKey(f.base.sha256));const r=createReader(f.root,f.read);await assert.rejects(r.section('BPRE','1'),/integrity/);await assert.rejects(r.section('BPRE','../1'),/Invalid segment/);await assert.rejects(r.directory('unknown'),/Invalid region/);assert.throws(()=>objectKey('../bad'))});
test('sprite-free section omits sprite payload reads',async()=>{const f=fixture();f.objects.delete(objectKey(f.base.sha256));const r=createReader(f.root,f.read);const h=await r.section('BPRE','1',{sprites:false});assert.equal(Object.keys(h.sprites.BPRE).length,0);assert.equal(Object.keys(h.facingSprites.BPRE).length,0)});

test('cold overview tile reads use bounded shared concurrency and deterministic output order',async()=>{
 const objects=new Map(),save=(kind,value)=>{const raw=Buffer.from(JSON.stringify(value)),sha256=crypto.createHash('sha256').update(raw).digest('hex');objects.set(objectKey(sha256),raw);return {kind,sha256,bytes:raw.length}},data=v=>save('data',v),index=children=>save('index',{schema:1,children});
 const ids=Array.from({length:12},(_,i)=>i.toString(16).padStart(64,'0'));
 const images=Object.fromEntries(ids.map((id,i)=>[id,data('synthetic tile '+i)]));
 const directory=data({names:{'1':'Synthetic'},groups:{},overview:{schema:1,unit:1,components:[{cells:ids.map(id=>({image:id}))}]}});
 const root=index({regions:index({BPRE:index({index:directory})}),shared:index({images:index(images)})});
 let active=0,peak=0,reads=0;const reader=createReader(root,async key=>{reads++;peak=Math.max(peak,++active);try{await new Promise(resolve=>setTimeout(resolve,4));return objects.get(key)}finally{active--}},{maxReadConcurrent:3});
 // Two independent clients share the verified object cache and underlying read cap.
 const [a,b]=await Promise.all([reader.overviewTiles('BPRE',0,ids),reader.overviewTiles('BPRE',0,[...ids].reverse())]);
 assert.equal(peak,3);assert.equal(active,0);assert.equal(reads,objects.size);
 assert.deepEqual(Object.keys(a.images),ids);assert.deepEqual(Object.keys(b.images),[...ids].reverse());
 for(const [i,id] of ids.entries())assert.equal(a.images[id],'synthetic tile '+i);
 const n=reads;await reader.overviewTiles('BPRE',0,ids);assert.equal(reads,n);
});

test('a failed bounded read releases the slot; valid retry is not poisoned',async()=>{
 const f=fixture();let first=true;
 const r=createReader(f.root,async key=>{if(first){first=false;throw Error('temporary read failure')}return f.read(key)},{maxReadConcurrent:1});
 await assert.rejects(r.directory('BPRE'),/temporary read failure/);assert.equal((await r.directory('BPRE')).names['1'],'Example');
 assert.throws(()=>createReader(f.root,f.read,{maxReadConcurrent:0}),/Invalid reader config/);
});

test('verified regional marker objects receive only identity-matched annotations after digest validation',async()=>{
 const objects=new Map(),save=(kind,value)=>{const raw=Buffer.from(JSON.stringify(value)),sha256=crypto.createHash('sha256').update(raw).digest('hex');objects.set(objectKey(sha256),raw);return {kind,sha256,bytes:raw.length}},data=v=>save('data',v),index=children=>save('index',{schema:1,children});
 const m={key:'b4',type:'background',role:'Hidden item interaction',script:8000,x:682,z:391};
 const markers=data([m,{...m,x:681}]),layout=data({cells:[]});
 const root=index({regions:index({IPKE:index({sections:index({'60':index({layout,markers})})})})});
 const reader=createReader(root,async key=>objects.get(key));
 const first=await reader.section('IPKE','60',{sprites:false});
 assert.equal(first.section.markers[0].nativeItemName,'Potion');assert.equal(first.section.markers[0].itemRefId,'silver-potion');
 assert.deepEqual(first.section.markers[1],{...m,x:681});
 assert.equal(JSON.parse(objects.get(objectKey(markers.sha256)))[0].nativeItemName,undefined);
 assert.deepEqual(await reader.section('IPKE','60',{sprites:false}),first);
 const bad=createReader(root,async key=>key===objectKey(markers.sha256)?Buffer.from('corrupt'):objects.get(key));
 await assert.rejects(bad.section('IPKE','60',{sprites:false}),/integrity/);
});
