const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const source=fs.readFileSync(__dirname+'/../v5-atlas-ui.js','utf8'),start=source.indexOf('const atlasImageBytes='),end=source.indexOf('async function db(',start);
const {prepareAtlasBlob,hydrateAtlasRecord,storedAtlasRecord}=new Function(source.slice(start,end)+'return {prepareAtlasBlob,hydrateAtlasRecord,storedAtlasRecord}')();
test('Byte-backed atlas storage preserves exact image bytes, MIME, owner and metadata; legacy records still load',async()=>{
 const blob=new Blob([Uint8Array.of(137,80,78,71)],{type:'image/png'}),legacy={id:'test',owner:'a',blob,markers:[{x:.5,y:.5}]};
 assert.equal(hydrateAtlasRecord(legacy),legacy);
 await prepareAtlasBlob(blob);
 const stored=storedAtlasRecord(legacy);assert.ok(!('blob' in stored));assert.ok(stored.imageBytesV1 instanceof ArrayBuffer);assert.equal(stored.imageMimeV1,'image/png');
 const row=hydrateAtlasRecord(structuredClone(stored));assert.equal(row.owner,'a');assert.deepEqual(row.markers,legacy.markers);assert.deepEqual(new Uint8Array(await row.blob.arrayBuffer()),Uint8Array.of(137,80,78,71));assert.equal(row.blob.type,'image/png');assert.ok(!('imageBytesV1' in row));
 assert.deepEqual(storedAtlasRecord({...row,markers:[]}).imageBytesV1,stored.imageBytesV1);
 assert.throws(()=>hydrateAtlasRecord({...stored,imageMimeV1:'text/html'}));assert.throws(()=>hydrateAtlasRecord({...stored,imageBytesV1:new ArrayBuffer(0)}));assert.throws(()=>storedAtlasRecord({...legacy,blob:new Blob(['x'],{type:'image/png'})}));
});

test('Mixed legacy and byte-backed images roundtrip through existing encrypted backup format',async()=>{
 const {webcrypto}=require('node:crypto'),A=require('../v5-atlas.js'),T=require('../v5-tile-path.js'),B=require('../v5-atlas-backup.js'),P=require('../v5-portable.js');
 const map=(id,value)=>({id,owner:'trainer',title:'Cave',region:'Hoenn',floor:'1F',source:'Synthetic',width:2,height:2,markers:[],path:[],blob:new Blob([Uint8Array.of(value,value+1)],{type:'image/png'})});
 const legacy=map('a',7),modern=map('b',9);
 await prepareAtlasBlob(modern.blob);
 const loaded=hydrateAtlasRecord(structuredClone(storedAtlasRecord(modern)));
 const encrypted=await B.sealLarge([hydrateAtlasRecord(legacy),loaded],[],['b'],'private atlas phrase',T,A,P,webcrypto);
 const opened=await B.openLarge(encrypted,'private atlas phrase',T,A,P,webcrypto);
 for(const [id,bytes] of [['a',[7,8]],['b',[9,10]]]){
  const blob=opened.blobs.get(id);assert.deepEqual([...new Uint8Array(await blob.arrayBuffer())],bytes);assert.equal(blob.type,'image/png');
 }
 let n=0;const restored=B.remap(opened.bundle,'other',()=>String(++n),T,A);
 assert.equal(restored.maps.length,2);assert.deepEqual(restored.flyMaps,['2']);
 for(const [index,row] of restored.maps.entries()){
  const blob=opened.blobs.get(opened.bundle.maps[index].id);await prepareAtlasBlob(blob);
  const {image,mime,...rest}=row,encoded=storedAtlasRecord({...rest,blob});
  assert.equal(hydrateAtlasRecord(encoded).owner,'other');
  assert.ok(!('blob' in encoded));
 }
});
