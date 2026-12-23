'use strict';
// Read-only immutable map tree. The caller supplies the trusted root and bounded object fetch.
const crypto=require('node:crypto');
const {regionalMarkerAnnotation}=require('./beta-map-content-links.cjs');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const MAX=32*1024*1024, regions=new Set(['IPKE','CPUE','BPEE','BPRE']);
const dict=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(x,k)=>dict(x)&&Object.hasOwn(x,k);
const segment=s=>{if(typeof s!=='string'||!/^[A-Za-z0-9_-]{1,128}$/.test(s))throw Error('Invalid segment');return s};
class MissingPath extends Error{}
function ref(x){if(!dict(x)||Object.keys(x).length!==3||!['sha256','bytes','kind'].every(k=>own(x,k))||typeof x.sha256!=='string'||!/^[a-f0-9]{64}$/.test(x.sha256)||!Number.isSafeInteger(x.bytes)||x.bytes<1||x.bytes>MAX||!['index','data'].includes(x.kind))throw Error('Invalid map reference');return x}
function objectKey(hash){if(typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash))throw Error('Invalid digest');return 'maps/v1/objects/'+hash.slice(0,2)+'/'+hash}
function createReader(root,read,{cacheBytes=8*1024*1024,maxReadConcurrent=6}={}){
 if(ref(root).kind!=='index'||typeof read!=='function'||!Number.isSafeInteger(cacheBytes)||cacheBytes<0||cacheBytes>64*1024*1024||!Number.isSafeInteger(maxReadConcurrent)||maxReadConcurrent<1||maxReadConcurrent>16)throw Error('Invalid reader config');
 const cache=new Map(),pending=new Map(),waiters=[];let cached=0,requests=0,bytes=0,reading=0;
 // One shared FIFO cap across parallel API requests and tree paths. A
 // waiting caller inherits a released slot; new callers cannot overtake it.
 async function boundedRead(key,size){
  if(reading<maxReadConcurrent)reading++;
  else await new Promise(resolve=>waiters.push(resolve));
  try{return await read(key,size)}
  finally{if(waiters.length)waiters.shift()();else reading--}
 }
 // Bound large sections as well as 12-tile overview batches. Preserve input
 // order independently of I/O completion order, keeping ETags deterministic.
 async function mapBatches(items,fn){
  const out=[];for(let i=0;i<items.length;i+=maxReadConcurrent)out.push(...await Promise.all(items.slice(i,i+maxReadConcurrent).map(fn)));return out;
 }
 async function get(r){ref(r);const h=r.sha256;let raw=cache.get(h);if(raw){cache.delete(h);cache.set(h,raw)}else{
  let p=pending.get(h);if(!p){requests++;p=(async()=>{const b=await boundedRead(objectKey(h),r.bytes);if(!Buffer.isBuffer(b)||b.length!==r.bytes||sha(b)!==h)throw Error('Map object integrity failure');bytes+=b.length;if(b.length<=cacheBytes){while(cached+b.length>cacheBytes){const [k,v]=cache.entries().next().value;cache.delete(k);cached-=v.length}cache.set(h,b);cached+=b.length}return b})();pending.set(h,p)}
  try{raw=await p}finally{if(pending.get(h)===p)pending.delete(h)}
 }if(raw.length!==r.bytes)throw Error('Conflicting map object size');return JSON.parse(raw.toString('utf8'))}
 async function child(r,name){segment(name);if(ref(r).kind!=='index')throw Error('Expected map index');let n=await get(r);if(!dict(n)||n.schema!==1||Object.keys(n).length!==2)throw Error('Invalid map index');if(own(n,'shards')){if(!dict(n.shards)||Object.keys(n.shards).length>256)throw Error('Invalid map shards');const k=sha(name).slice(0,2);if(!own(n.shards,k))throw new MissingPath(name);const shard=ref(n.shards[k]);if(shard.kind!=='index')throw Error('Invalid shard');n=await get(shard)}if(!dict(n)||n.schema!==1||Object.keys(n).length!==2||!dict(n.children))throw Error('Invalid child index');if(!own(n.children,name))throw new MissingPath(name);return ref(n.children[name])}
 async function value(path){const parts=path.split('/');if(parts.length>8)throw Error('Invalid path');let r=root;for(const name of parts)r=await child(r,name);if(r.kind!=='data')throw Error('Expected map data');return get(r)}
 async function optional(path){try{return await value(path)}catch(e){if(e instanceof MissingPath)return undefined;throw e}}
 async function directory(region){if(!regions.has(region))throw Error('Invalid region');const d=await value('regions/'+region+'/index');if(!dict(d)||!dict(d.names)||!dict(d.groups))throw Error('Invalid region directory');return d}
 async function section(region,id,{sprites=true}={}){
  if(!regions.has(region))throw Error('Invalid region');segment(id);const p='regions/'+region+'/sections/'+id;
  const [layout,markers,collision]=await Promise.all([value(p+'/layout'),optional(p+'/markers'),optional(p+'/collision')]);
  if(!dict(layout)||!Array.isArray(layout.cells)||layout.cells.length>1024||markers!==undefined&&(!Array.isArray(markers)||markers.length>10000)||collision!==undefined&&!dict(collision))throw Error('Invalid section');
  const s={...layout,...collision,...(markers===undefined?{}:{markers:markers.map(m=>regionalMarkerAnnotation(region,id,m))})},images=Object.create(null),base=Object.create(null),faces=Object.create(null);
  const imageIds=[...new Set(layout.cells.map(c=>c.image).filter(x=>typeof x==='string'))];
  for(const [id,image] of await mapBatches(imageIds,async id=>[segment(id),await value('shared/images/'+id)]))images[id]=image;
  if(sprites){const ids=new Map();for(const m of markers||[]){if(m.type!=='object'||m.kind||!Number.isSafeInteger(m.graphics))continue;const k=segment(String(m.graphics));if(!ids.has(k))ids.set(k,new Set());ids.get(k).add(m.nativeInitialFacing)}
   for(const [k,selected,b] of await mapBatches([...ids],async ([k,directions])=>{const group=[...directions].some(Boolean)?await optional('shared/facingSprites/'+region+'/'+k):undefined,selected=Object.create(null);if(group!==undefined&&!dict(group))throw Error('Invalid facing group');for(const d of directions)if(typeof d==='string'&&own(group,d)&&group[d])selected[d]=group[d];const b=[...directions].some(d=>!own(selected,d))?await optional('shared/sprites/'+region+'/'+k):undefined;return [k,selected,b]})){if(Object.keys(selected).length)faces[k]=selected;if(b!==undefined)base[k]=b}
  }
  const result={region,sectionId:id,section:s,images,sprites:{[region]:base},facingSprites:{[region]:faces}};
  if(region==='IPKE'&&own(s,'elevatorReference')){const art=await optional('shared/johtoElevatorArt');if(art!==undefined){if(!dict(art)||!Array.isArray(art.sections))throw Error('Invalid elevator art');if(art.sections.includes(Number(id)))result.johtoElevatorArt=art}}
  return result;
 }
 async function overviewTiles(region,component,ids){
  const dir=await directory(region),ov=dir.overview;
  if(!dict(ov)||ov.schema!==1||![1,32].includes(ov.unit)||!Array.isArray(ov.components)||!Number.isSafeInteger(component)||component<0||component>=ov.components.length)throw new MissingPath('overview');
  const cells=ov.components[component]?.cells;if(!Array.isArray(cells)||cells.length>4096)throw Error('Invalid overview cells');
  if(!Array.isArray(ids)||ids.length<1||ids.length>12||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id)))throw Error('Invalid overview tile IDs');
  const allowed=new Set(cells.map(c=>c.image));if(ids.some(id=>!allowed.has(id)))throw new MissingPath('tile');
  const images=Object.create(null);for(const [id,image] of await mapBatches(ids,async id=>[id,await value('shared/images/'+id)]))images[id]=image;
  return {component,images};
 }
 return {directory,section,overviewTiles,stats:()=>({requests,bytes,cacheBytes:cached})};
}
module.exports={createReader,objectKey};
