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
 // Emerald uses the low-tide event bank while switching the two room layouts.
// These exact source-reviewed sites are map references, never extra checklist
// quantities or proof of current PokeMMO tide, collection, access or reset.
// https://github.com/pret/pokeemerald/tree/master/data/maps/ShoalCave_LowTideInnerRoom
const tideSites=Object.freeze({
 '24_46':{label:'Shoal Cave · Low tide entrance',high:'24_50',highLabel:'Shoal Cave · High tide entrance',folder:'ShoalCave_LowTideEntranceRoom',sites:[['object0',30,3,'Stardust','stardust','High',1,1,'Big Pearl']]},
 '24_47':{label:'Shoal Cave · Low tide inner room',high:'24_51',highLabel:'Shoal Cave · High tide inner room',folder:'ShoalCave_LowTideInnerRoom',sites:[
  ['object0',26,14,'Rare Candy','rare-candy','High',1,1,'Rare Candy'],
  ['background0',31,8,'Shoal Salt','shoal-salt','Low',1,4],
  ['background1',14,26,'Shoal Salt','shoal-salt','Low',2,4],
  ['background2',41,20,'Shoal Shell','shoal-shell','High',1,4],
  ['background3',41,10,'Shoal Shell','shoal-shell','High',2,4],
  ['background4',6,9,'Shoal Shell','shoal-shell','High',3,4],
  ['background5',16,13,'Shoal Shell','shoal-shell','High',4,4]
 ]},
 '24_48':{label:'Shoal Cave · Low tide stairs',folder:'ShoalCave_LowTideStairsRoom',sites:[['background0',11,11,'Shoal Salt','shoal-salt','Low',3,4]]},
 '24_49':{label:'Shoal Cave · Low tide lower room',folder:'ShoalCave_LowTideLowerRoom',sites:[['background0',18,2,'Shoal Salt','shoal-salt','Low',4,4]]}
});
const highTideSources=Object.fromEntries(Object.entries(tideSites).filter(([,r])=>r.high).map(([id,r])=>[r.high,id]));
function tideTile(s,x,z){
 return s?.complete_terrain===true&&Array.isArray(s.bounds)&&s.bounds.length===4&&s.bounds.every(Number.isSafeInteger)&&x>=s.bounds[0]&&z>=s.bounds[1]&&x<s.bounds[2]&&z<s.bounds[3]&&Array.isArray(s.cells)&&s.cells.some(c=>x>=c.x&&z>=c.z&&x<c.x+(c.w||1)&&z<c.z+(c.h||1));
}
function tideMarker(m,row){
 const [key,x,z]=row,original=row[8];
 return m?.key===key&&m.x===x&&m.z===z&&m.script==='unresolved'&&(original?m.type==='object'&&m.role==='Item ball appearance'&&m.graphics===59&&m.nativeItemName===original:m.type==='background'&&m.role==='Background interaction — role unverified'&&m.kind===0);
}
async function applyTideSites(region,id,layout,markers){
 if(region!=='BPEE'||!own(tideSites,id)&&!own(highTideSources,id))return markers;
 const from=highTideSources[id]||id,review=tideSites[from],high=from!==id;
 const dir=await directory(region),groups=dir.groups['Shoal Cave'];
 const uniqueGroup=s=>Object.values(dir.groups).filter(ids=>Array.isArray(ids)&&ids.map(String).includes(s)).length===1;
 if(dir.names[from]!==review.label||dir.names[id]!==(high?review.highLabel:review.label)||!Array.isArray(groups)||!groups.map(String).includes(id)||!groups.map(String).includes(from)||!uniqueGroup(id)||!uniqueGroup(from))return markers;
 // Never merge projections into an updated layout with its own native records.
 if(high&&markers?.length)return markers;
 const source=high?await Promise.all([optional('regions/'+region+'/sections/'+from+'/layout'),optional('regions/'+region+'/sections/'+from+'/markers')]):[layout,markers];
 if(!Array.isArray(source[1])||source[1].length>10000||!source[0]||!Array.isArray(source[0].bounds)||!Array.isArray(layout.bounds)||JSON.stringify(source[0].bounds)!==JSON.stringify(layout.bounds))return markers;
 const additions=new Map();
 for(const row of review.sites){
  const [key,x,z,name,itemRefId,tide,index,total]=row,matches=source[1].filter(m=>m.key===key);
  if(matches.length!==1||!tideMarker(matches[0],row)||!tideTile(source[0],x,z)||!tideTile(layout,x,z)||source[1].filter(m=>m.x===x&&m.z===z).length!==1)continue;
  if(high&&tide!=='High')continue;
  if(!high&&tide==='High'){additions.set(key,{...matches[0],referenceInactiveTide:true});continue}
  additions.set(key,{...matches[0],role:'Tidal collectible',nativeItemName:name,referenceCandidate:true,referenceKind:'item',itemRefId,referenceArea:'Shoal Cave',referenceMapOnly:true,
   referenceTideSite:{tide,index,total,source:'https://github.com/pret/pokeemerald/blob/master/data/maps/'+review.folder+'/map.json',scriptSource:'https://github.com/pret/pokeemerald/blob/master/data/maps/'+review.folder+'/scripts.inc'},
   referenceSource:'https://pikammo.fr/Pokemmo/en/locations/shoal-cave',referenceEvidence:'Original event-site reference'+(high?' on its scripted high-tide layout':' on the low-tide layout')+'; PokeMMO location and tide source-listed.'+(row[8]&&row[8]!==name?' Original pickup: '+row[8]+'; PokeMMO lists '+name+' at the corresponding ledge.':'')+' Current placement, access and collection reset are unverified.'});
 }
 return high?[...additions.values()]:(markers||[]).map(m=>additions.get(m.key)||m);
}
async function section(region,id,{sprites=true}={}){
  if(!regions.has(region))throw Error('Invalid region');segment(id);const p='regions/'+region+'/sections/'+id;
  const [layout,markers,collision]=await Promise.all([value(p+'/layout'),optional(p+'/markers'),optional(p+'/collision')]);
  if(!dict(layout)||!Array.isArray(layout.cells)||layout.cells.length>1024||markers!==undefined&&(!Array.isArray(markers)||markers.length>10000)||collision!==undefined&&!dict(collision))throw Error('Invalid section');
  const tideMarkers=await applyTideSites(region,id,layout,markers);
  const s={...layout,...collision,...(tideMarkers===undefined?{}:{markers:tideMarkers.map(m=>regionalMarkerAnnotation(region,id,m))})},images=Object.create(null),base=Object.create(null),faces=Object.create(null);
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
