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
