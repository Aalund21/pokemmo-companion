'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),zlib=require('node:zlib');
const {indexArchive,createArchiveReader}=require('../beta-map-archive.cjs');
// Synthetic ZIP with the same central-directory structure; no private assets.
function zip(entries){
 const chunks=[],central=[];let offset=0;
 for(const [name,value,method=8] of entries){const n=Buffer.from(name),b=Buffer.from(value),c=method===0?b:zlib.deflateRawSync(b);const h=Buffer.alloc(30),d=Buffer.alloc(46);
 h.writeUInt32LE(0x04034b50);h.writeUInt16LE(20,4);h.writeUInt16LE(method,8);h.writeUInt32LE(c.length,18);h.writeUInt32LE(b.length,22);h.writeUInt16LE(n.length,26);
 d.writeUInt32LE(0x02014b50);d.writeUInt16LE(20,4);d.writeUInt16LE(20,6);d.writeUInt16LE(method,10);d.writeUInt32LE(c.length,20);d.writeUInt32LE(b.length,24);d.writeUInt16LE(n.length,28);d.writeUInt32LE(offset,42);
 chunks.push(h,n,c);central.push(d,n);offset+=h.length+n.length+c.length;}
 const cd=Buffer.concat(central),e=Buffer.alloc(22);e.writeUInt32LE(0x06054b50);e.writeUInt16LE(entries.length,8);e.writeUInt16LE(entries.length,10);e.writeUInt32LE(cd.length,12);e.writeUInt32LE(offset,16);return Buffer.concat([...chunks,cd,e]);
}
const entries=[['unova_overview.html','<html>fixture</html>'],['maps/z.webp','image-z'],['maps/a.png','image-a',0],['private.csv','not served']];
test('fixed numeric image index, raw compressed viewer, deterministic names and MIME',async()=>{
 const a=indexArchive(zip(entries));assert.deepEqual(a.manifest,{'maps/a.png':0,'maps/z.webp':1});assert.equal(a.imageCount,2);assert.equal(zlib.inflateRawSync(a.viewer.data).toString(),'<html>fixture</html>');assert.equal(a.viewer.plainBytes,20);
 assert.deepEqual(await a.image(0),{data:Buffer.from('image-a'),mime:'image/png'});assert.deepEqual(await a.image(1),{data:Buffer.from('image-z'),mime:'image/webp'});for(const id of [-1,2,0.5,'0',NaN])assert.equal(await a.image(id),null);
});
test('rejects malformed directories, duplicate names, unsupported methods and unsafe paths',()=>{
 for(const b of [Buffer.alloc(20),zip([...entries,['maps/a.png','dup']]),zip([...entries,['../evil.png','bad']]),zip([...entries,['/evil.png','bad']]),zip([...entries,['bad\\file.png','bad']]),zip([...entries,['bad.png','bad',9]]),zip(entries.slice(1))])assert.throws(()=>indexArchive(b));
 const mismatch=zip(entries);mismatch[30]^=1;assert.throws(()=>indexArchive(mismatch));
 const truncated=zip(entries).subarray(0,-1);assert.throws(()=>indexArchive(truncated));
});
test('verified buffer index reused; missing source remains retryable',async()=>{let b=null;const read=createArchiveReader(async()=>b);assert.equal(await read(),null);b=zip(entries);const a=await read();assert.equal(await read(),a);b=zip(entries);assert.notEqual(await read(),a)});
