'use strict';
// Build a compact player catalog only from the verified archive, not from browser input.
const {promisify}=require('node:util');
const inflate=promisify(require('node:zlib').inflateRaw);
async function buildCatalog(index){
 const raw=await inflate(index.viewer.data,{maxOutputLength:index.viewer.plainBytes});
 if(raw.length!==index.viewer.plainBytes)throw Error('Viewer length mismatch');
 const html=new TextDecoder('utf-8',{fatal:true}).decode(raw),start=html.indexOf('const D=')+8,end=html.indexOf(';const $=id=>document.getElementById(id);',start);
 if(start<8||end<start)throw Error('Unsupported viewer data');
 const d=JSON.parse(html.slice(start,end));if(!Array.isArray(d.zoneDirectory)||!d.matrices)throw Error('Missing area data');
 const areas=new Map(),idFor=n=>typeof n==='string'&&Object.hasOwn(index.manifest,n)?index.manifest[n]:null;
 function cell(x,y,source,size=1){const id=idFor(source);return id!==null&&Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<256&&y<256?{x,y,id,size}:null}
 function add(a,label,kind,zone,cells){cells=cells.filter(Boolean);if(!cells.length)return;const x=Math.min(...cells.map(c=>c.x)),y=Math.min(...cells.map(c=>c.y)),w=Math.max(...cells.map(c=>c.x+c.size))-x,h=Math.max(...cells.map(c=>c.y+c.size))-y;if(w>32||h>32)return;const key=JSON.stringify(cells.map(c=>[c.x,c.y,c.id,c.size]));if(a.keys.has(key))return;a.keys.add(key);a.views.push({label,kind,zone,w,h,cells:cells.map(c=>({...c,x:c.x-x,y:c.y-y}))})}
 for(const z of d.zoneDirectory){if(typeof z.name!=='string'||!z.name.trim()||!Number.isInteger(z.zone))continue;let a=areas.get(z.name);if(!a){a={name:z.name,views:[],keys:new Set()};areas.set(z.name,a)}
  const rail=d.railTerrainReview?.zones?.[z.zone];
  if(rail&&idFor(rail.image)!==null){add(a,'Outdoor terrain preview','diagnostic',z.zone,[cell(0,0,rail.image,2)]);continue;}
  if(z.anville)add(a,'Town map','native',z.zone,[cell(0,0,d.pokemmoOverlay?.areas?.anville?.image,2)]);
  const regional=new Map();for(const [m,x,y] of z.regional||[]){const row=d.matrices[m]?.find(r=>r.x===x&&r.y===y),c=cell(x,y,d.stitchedImages?.[m+'_'+x+'_'+y]||d.propImages?.[row?.propImage]||d.assignedImages?.[row?.nativeImage]);if(c){if(!regional.has(m))regional.set(m,[]);regional.get(m).push(c)}}
  for(const [m,cells] of regional)add(a,'Outdoor map','native',z.zone,cells);
  if(!z.anville&&!regional.size){const cells=new Map();for(const [key,record] of Object.entries(d.interiorArtwork?.zones?.[z.zone]||{})){const [x,y]=key.split('_').map(Number),c=cell(x,y,record.path);if(c)cells.set(key,c)}for(const [key,record] of Object.entries(d.extraNativeMaps?.zones?.[z.zone]?.cells||{})){const [x,y]=key.split('_').map(Number),c=cell(x,y,record.path);if(c&&!cells.has(key))cells.set(key,c)}for(const [key,record] of Object.entries(d.overlayChunkRecovery?.review?.zones?.[z.zone]?.cells||{})){const [x,y]=record.chunk||key.split('_').map(Number),c=cell(x,y,record.image);if(c&&record.width===32)cells.set(key,c)}add(a,'Section '+z.zone,'native',z.zone,[...cells.values()]);}
 }
 const priority=v=>v.label==='Town map'||v.label==='Outdoor map'?0:v.kind==='diagnostic'?1:2;
 return {version:'v122',areas:[...areas.values()].sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true})).map(a=>({name:a.name,views:a.views.sort((a,b)=>priority(a)-priority(b)||a.zone-b.zone)}))};
}
function createCatalogReader(readIndex){let prior=null,pending=null;return async()=>{const index=await readIndex();if(!index)return null;if(index!==prior||!pending){prior=index;pending=buildCatalog(index).then(x=>Buffer.from(JSON.stringify(x))).catch(e=>{prior=null;pending=null;throw e})}return pending}}
module.exports={buildCatalog,createCatalogReader};
