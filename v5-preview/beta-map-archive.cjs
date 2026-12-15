'use strict';
// An already SHA-256 verified ZIP is the sole source. Never extract to disk or expose paths.
const zlib=require('node:zlib');
const {promisify}=require('node:util');
const inflate=promisify(zlib.inflateRaw);
const MIME=Object.freeze({png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg'});
function indexArchive(buffer){
 if(!Buffer.isBuffer(buffer)||buffer.length<22||buffer.length>100*1024*1024)throw Error('Invalid archive size');
 const u16=o=>buffer.readUInt16LE(o),u32=o=>buffer.readUInt32LE(o);let end=-1;
 for(let i=buffer.length-22;i>=Math.max(0,buffer.length-65557);i--)if(u32(i)===0x06054b50&&i+22+u16(i+20)===buffer.length){end=i;break}
 if(end<0||u16(end+4)||u16(end+6)||u16(end+8)!==u16(end+10))throw Error('Invalid archive directory');
 const count=u16(end+10),start=u32(end+16),size=u32(end+12);
 if(!count||count>5000||start+size!==end)throw Error('Unsupported archive directory');
 const entries=new Map();const decoder=new TextDecoder('utf-8',{fatal:true});let pos=start,total=0;
 for(let i=0;i<count;i++){
  if(pos+46>end||u32(pos)!==0x02014b50)throw Error('Invalid central entry');
  const flags=u16(pos+8),method=u16(pos+10),compressed=u32(pos+20),plain=u32(pos+24),nl=u16(pos+28),xl=u16(pos+30),cl=u16(pos+32),offset=u32(pos+42),next=pos+46+nl+xl+cl;
  if(next>end||offset+30>start||flags&1||![0,8].includes(method)||plain>40*1024*1024||(method===0&&plain!==compressed))throw Error('Unsupported archive entry');
  const name=decoder.decode(buffer.subarray(pos+46,pos+46+nl));
  if(!name||name.startsWith('/')||/[\\\x00-\x1f\x7f]/.test(name)||name.split('/').some(x=>x==='..'||x==='.')||entries.has(name))throw Error('Invalid archive name');
  if(u32(offset)!==0x04034b50||u16(offset+8)!==method||u16(offset+6)!==flags)throw Error('Invalid local header');
  const localNameLength=u16(offset+26),begin=offset+30+localNameLength+u16(offset+28);
  if(begin+compressed>start||decoder.decode(buffer.subarray(offset+30,offset+30+localNameLength))!==name)throw Error('Archive entry mismatch');
  total+=plain;if(total>180*1024*1024)throw Error('Archive exceeds expanded size limit');
  entries.set(name,{method,begin,compressed,plain});pos=next;
 }
 if(pos!==end)throw Error('Unexpected archive directory data');
 const viewer=entries.get('unova_overview.html');if(!viewer||viewer.method!==8||!viewer.plain||viewer.plain>24*1024*1024)throw Error('Missing compatible map viewer');
 const images=[...entries.keys()].filter(n=>Object.hasOwn(MIME,n.split('.').at(-1).toLowerCase())).sort();
 if(!images.length||images.length>3000)throw Error('Invalid map image count');
 const manifest=Object.fromEntries(images.map((name,id)=>[name,id]));
 // Numeric IDs come from a deterministic sorted index, not caller-controlled ZIP paths.
 async function image(id){
  if(!Number.isSafeInteger(id)||id<0||id>=images.length)return null;
  const name=images[id],e=entries.get(name);if(e.plain<=0||e.plain>4*1024*1024)return null;
  const compressed=buffer.subarray(e.begin,e.begin+e.compressed);
  const data=e.method===0?compressed:await inflate(compressed,{maxOutputLength:e.plain});
  if(data.length!==e.plain)throw Error('Image length mismatch');
  return {data,mime:MIME[name.split('.').at(-1).toLowerCase()]};
 }
 return Object.freeze({imageCount:images.length,manifest:Object.freeze(manifest),viewer:Object.freeze({data:buffer.subarray(viewer.begin,viewer.begin+viewer.compressed),plainBytes:viewer.plain}),image});
}
// Share one immutable index per verified buffer; missing/invalid data is never cached.
function createArchiveReader(readVerified){let prior=null,index=null;return async()=>{const buffer=await readVerified();if(!buffer)return null;if(buffer!==prior){const next=indexArchive(buffer);prior=buffer;index=next}return index}};
module.exports={indexArchive,createArchiveReader};
