'use strict';
// A read-only, release-pinned API. No client-supplied storage keys or writes.
const crypto=require('node:crypto');
const {createReader}=require('./beta-incremental-map-reader.cjs');
const gzip=require('node:util').promisify(require('node:zlib').gzip);
const regionCodes=['IPKE','CPUE','BPEE','BPRE'];
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const prefix='/api/incremental-map/v1';
function parseRoot(raw){
 if(!raw)return null;
 if(typeof raw!=='string'||raw.length>512)throw Error('Invalid incremental map root');
 const r=JSON.parse(raw);
 if(!r||Array.isArray(r)||Object.keys(r).length!==3||r.kind!=='index'||typeof r.sha256!=='string'||!/^[a-f0-9]{64}$/.test(r.sha256)||!Number.isSafeInteger(r.bytes)||r.bytes<1||r.bytes>1048576)throw Error('Invalid incremental map root');
 return Object.freeze({sha256:r.sha256,bytes:r.bytes,kind:'index'});
}
function releaseId(root){return root?hash(JSON.stringify({sha256:root.sha256,bytes:root.bytes,kind:root.kind})):null}
function createMapApi(root,read,{maxConcurrent=4,maxBytes=8*1048576,verifiedReader=null}={}){
 if(!Number.isSafeInteger(maxConcurrent)||maxConcurrent<1||maxConcurrent>16||!Number.isSafeInteger(maxBytes)||maxBytes<1||maxBytes>32*1048576)throw Error('Invalid API limits');
 const reader=root&&read?(verifiedReader||createReader(root,read)):null;
 const release=releaseId(root);
 // Only five keys per verified release. Coalesce concurrent cold-start requests.
 // Keep terrain and marker payloads out of the cross-region name index.
 const summaries=new Map();
 async function summary(region){
  if(summaries.has(region))return summaries.get(region);
  const build=(async()=>{
   let result;
   if(region){
    const d=await reader.directory(region);
    const {names,groups,unit,overview}=d;
    result={region,payload:{names,groups,unit,overview}};
   }else{
    const rows=await Promise.all(regionCodes.map(async code=>[code,await reader.directory(code)]));
    result={places:Object.fromEntries(rows.map(([code,d])=>[code,d.names])),groups:Object.fromEntries(rows.map(([code,d])=>[code,d.groups]))};
   }
   const data=Buffer.from(JSON.stringify({schema:1,release,...result}));
   if(data.length>Math.min(maxBytes,2*1048576))throw Error('Map index too large');
   const response={status:200,data,etag:'"sha256-'+hash(data)+'"'};
   try{
    const encoded=await gzip(data,{level:4});
    if(encoded.length<data.length)response.gzip={data:encoded,etag:'"gzip-'+hash(encoded)+'"'};
   }catch{} // Identity remains usable.
   return response;
  })();
  summaries.set(region,build);
  try{return await build}catch(e){summaries.delete(region);throw e}
 }
 let active=0;
 const failure=(status,message)=>({status,message});
 return async function handle(path,search){
  if(path!==prefix+'/release'&&!path.startsWith(prefix+'/'))return null;
  const match=/^\/api\/incremental-map\/v1\/regions\/(IPKE|CPUE|BPEE|BPRE)(?:\/sections\/([A-Za-z0-9_-]{1,128}))?$/.exec(path);
  const tileMatch=/^\/api\/incremental-map\/v1\/regions\/(IPKE|CPUE|BPEE|BPRE)\/overview\/(0|[1-9][0-9]{0,2})\/tiles$/.exec(path);
  const start=/^\/api\/incremental-map\/v1\/current\/(IPKE|CPUE|BPEE|BPRE)$/.exec(path);
  const index=path===prefix+'/places'||!!start;
  if(path!==prefix+'/release'&&!match&&!tileMatch&&!index)return failure(404,'Unknown map path');
  const params=new URLSearchParams(search);
  if(path===prefix+'/release'){
   if([...params].length)return failure(400,'Invalid map query');
   if(!reader)return failure(503,'Incremental maps not provisioned');
   const data=Buffer.from(JSON.stringify({schema:1,release,regions:['IPKE','CPUE','BPEE','BPRE']}));return {status:200,data,etag:'"sha256-'+hash(data)+'"'};
  }
  if(index&&params.size)return failure(400,'Invalid map query');
  if(!index&&([...params].length!==(tileMatch?2:1)||params.getAll('release').length!==1||!/^[a-f0-9]{64}$/.test(params.get('release'))))return failure(400,'Release required');
  const ids=tileMatch?params.get('ids')?.split(','):null;
  if(tileMatch&&(!ids||ids.length<1||ids.length>12||new Set(ids).size!==ids.length||ids.some(id=>!/^[a-f0-9]{64}$/.test(id))))return failure(400,'Invalid overview tile IDs');
  if(!reader)return failure(503,'Incremental maps not provisioned');
  if(!index&&params.get('release')!==release)return failure(409,'Map release changed');
  if(active>=maxConcurrent)return failure(429,'Map reader busy');
  active++;
  try{
   if(index)return await summary(start?.[1]||'');
   if(tileMatch){
    const [,region,componentText]=tileMatch,component=Number(componentText),directory=await reader.directory(region),cells=directory.overview?.components?.[component]?.cells;
    if(!Array.isArray(cells)||ids.some(id=>!cells.some(c=>c.image===id)))return failure(404,'Unknown overview tile');
    const payload=await reader.overviewTiles(region,component,ids),data=Buffer.from(JSON.stringify({schema:1,release,region,component,payload}));
    if(data.length>maxBytes)return failure(503,'Map response exceeds limit');
    return {status:200,data,etag:'"sha256-'+hash(data)+'"'};
   }
   const [,region,id]=match, directory=await reader.directory(region);
   if(id&&!Object.hasOwn(directory.names,id))return failure(404,'Unknown map section');
   const payload=id?await reader.section(region,id):directory;
   const data=Buffer.from(JSON.stringify({schema:1,release,region,...(id?{sectionId:id}:{}),payload}));
   if(data.length>maxBytes)return failure(503,'Map response exceeds limit');
   return {status:200,data,etag:'"sha256-'+hash(data)+'"'};
  }catch{return failure(503,'Map data unavailable or invalid')}finally{active--}
 };
}
module.exports={parseRoot,createMapApi,releaseId};
