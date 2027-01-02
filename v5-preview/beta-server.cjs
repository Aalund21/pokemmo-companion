/* Static, local-first beta host. No profile data, upload API, or game access. */
'use strict';
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname;
const DiscordFeed=require('./beta-discord-feed.cjs');
const MapStorage=require('./beta-map-storage.cjs');
const IncrementalMap=require('./beta-incremental-map-api.cjs');
const ActiveMap=require('./beta-incremental-map-active.cjs'),ActiveUnova=require('./beta-unova-map-active.cjs');
const MapArchive=require('./beta-map-archive.cjs'),MapCatalog=require('./beta-map-catalog.cjs');
const NpcReferences=require('./beta-npc-references.cjs');
const Regions=require('./beta-region-identity.cjs');
let npcIndexPromise;function readNpcReferences(){return npcIndexPromise??=fs.readFile(path.join(root,'v5-route-data.js'),'utf8').then(NpcReferences.createReferenceIndex).catch(e=>{npcIndexPromise=null;throw e})}
const asset=/^\/(?:index\.html|v5-[a-z0-9-]+\.js|icon-(?:192|512)\.png)$/;
// Explicit reviewed beta tools; never allow arbitrary HTML, exports, or nested paths.
const toolPages=new Set(["/build-alternatives.html","/build-planning.html","/drop-route-planner.html","/ev-optimizer.html","/ev-party.html","/ev-preparation.html","/farm-roles.html","/farm-sustain.html","/item-drop-review.html","/resource-readiness.html","/rock-evidence.html","/unova-local-review.html"]);
const farmModules=new Set(["/farm-patch-preview-adapter.mjs","/farm-planning-preview.mjs","/farm-schedule-adapter.mjs","/farm-candidate-optimizer.mjs","/farm-economics-reference.mjs","/farm-portfolio-reference.mjs"]);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.png':'image/png'};
const digest=x=>crypto.createHash('sha256').update(x).digest();
function encodingPreferences(header){
 const values=String(header||'').toLowerCase().split(',').map(v=>v.trim().split(';').map(p=>p.trim()));
 const quality=parts=>{const q=parts.slice(1).find(x=>/^q\s*=/.test(x));if(q===undefined)return 1;const v=q.slice(q.indexOf('=')+1).trim();if(!v||! /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(v))return 0;return Number(v)};
 const weight=name=>{const exact=values.filter(v=>v[0]===name),matched=exact.length?exact:values.filter(v=>v[0]==='*');return Math.max(0,...matched.map(quality))};
 return ['br','gzip'].map(name=>({name,q:weight(name)})).filter(x=>x.q>0).sort((a,b)=>b.q-a.q).map(x=>x.name);
}
function acceptsGzip(header){return encodingPreferences(header).includes('gzip')}
// Immutable shipped assets and source-reference bodies only: bound buffers and pending loads.
// No user data, credentials, denied responses, or untrusted paths are cached.
function createAssetReader({maxBytes=0,maxEntries=512,maxEntryBytes=maxBytes,read=fs.readFile}={}){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<0||maxBytes>32*1048576||!Number.isSafeInteger(maxEntries)||maxEntries<1||maxEntries>1024||!Number.isSafeInteger(maxEntryBytes)||maxEntryBytes<0||maxEntryBytes>maxBytes)throw Error('Invalid asset cache limits');
 const cache=new Map(),pending=new Map();let bytes=0;
 return async file=>{
  if(cache.has(file))return cache.get(file);
  if(pending.has(file))return pending.get(file);
  const load=Promise.resolve().then(()=>read(file)).then(data=>{
   if(Buffer.isBuffer(data)&&maxBytes&&data.length<=maxEntryBytes&&bytes+data.length<=maxBytes&&cache.size<maxEntries){cache.set(file,data);bytes+=data.length}
   return data;
  });
  if(maxBytes&&pending.size<maxEntries){pending.set(file,load);load.then(()=>pending.delete(file),()=>pending.delete(file))}
  return load;
 };
}

// Process-wide, constant-memory quotas: do not trust client-supplied forwarding headers.
function quota(limit,windowMs,now=Date.now){
 if(!Number.isSafeInteger(limit)||limit<1||!Number.isSafeInteger(windowMs)||windowMs<1)throw Error('Invalid beta quota');
 let start=now(),used=0;
 return amount=>{const t=now();if(t<start||t-start>=windowMs){start=t;used=0}
 if(!Number.isSafeInteger(amount)||amount<0)throw Error('Invalid quota charge');
 if(amount>limit-used)return {allowed:false,retryAfter:Math.max(1,Math.ceil((windowMs-(t-start))/1000))};
 used+=amount;return {allowed:true,retryAfter:0}};
}
function hostingLimits(env=process.env){
 const integer=(key,fallback,max)=>{const v=env[key]===undefined?fallback:Number(env[key]);if(!Number.isSafeInteger(v)||v<1||v>max)throw Error('Invalid '+key);return v};
 return {unauthorizedPerMinute:integer('BETA_UNAUTHORIZED_PER_MINUTE',120,10000),requestsPerMinute:integer('BETA_REQUESTS_PER_MINUTE',6000,100000),bytesPerHour:integer('BETA_EGRESS_MIB_PER_HOUR',128,4096)*1048576};
}
// Strong representation validators; weak comparison for If-None-Match on GET/HEAD.
function matchesETag(header,tag){
 if(typeof header!=='string'||!tag)return false;
 if(header.trim()==='*')return true;
 return header.split(',').some(v=>v.trim().replace(/^W\//,'')===tag);
}
// Hosted checkpoint is a fixed, separately provisioned private artifact, never a Git asset.
const UNOVA_PIN=Object.freeze({bytes:65971279,sha:'d3c4a7052ca0d1180ce1e63c083f2e5697ff13f9ebf04265f22fe8bb67758db7'});
const REGION_PIN=Object.freeze({bytes:19622499,sha:'6bf0cf7dad4d2379f6f9ebd661c55a587b6f6c8d1221d41bbea29c58a8447d40'});
const REGION_FALLBACK_PIN=Object.freeze({bytes:15097383,sha:'aaa52909e2f51cb82157bc958b38f3de2d7bac5603b19d3215f8b93b175dda48'});
function createUnovaReader(filePath,pin=UNOVA_PIN){
 let pending=null;
 return async()=>{
  if(!filePath||!path.isAbsolute(filePath))return null;
  if(!pending)pending=(async()=>{
   const file=await fs.open(filePath,'r');
   try{
    const stat=await file.stat();
    if(!stat.isFile()||stat.size!==pin.bytes)return null;
    const data=Buffer.alloc(pin.bytes);let offset=0;
    while(offset<data.length){const {bytesRead}=await file.read(data,offset,data.length-offset,offset);if(!bytesRead)return null;offset+=bytesRead}
    if((await file.stat()).size!==pin.bytes||digest(data).toString('hex')!==pin.sha)return null;
    return data;
   }finally{await file.close()}
  })().catch(()=>null);
  const result=await pending;if(!result)pending=null;return result;
 };
}
function createServer({password='',username='beta',precompressed=false,assetCacheBytes=0,revalidateAssets=false,limits=null,now=Date.now,discordConfig=null,discordConfigError=false,discordFetch=fetch,discordStatus=()=>{},unovaArchivePath='',regionPackPath='',regionFallbackPath='',incrementalRoot=null,incrementalRead=null,incrementalAutoActivate=false,incrementalPointerRead=null,unovaAutoActivate=false,unovaPointerRead=null,unovaReleaseRead=null,mapBucketConfig=null,mapFetch=fetch,mapStatus=()=>{},verifyMapOnStart=false,readerLiveEnabled=false,readerDesktopHtml=null}={}){
 if(password&&(typeof password!=='string'||password.length<20||password.length>256||/[\r\n]/.test(password)||typeof username!=='string'||!username||username.includes(':')))throw Error('Beta password must be 20–256 characters; valid username required');
 const expected=password?digest('Basic '+Buffer.from(username+':'+password).toString('base64')):null;
 // Reuse immutable serialized source bodies across map visits, not player data.
 // Keep exact requested area aliases and collections separate; never retain misses.
 const readNpcBody=createAssetReader({maxBytes:expected?2*1048576:0,maxEntries:128,maxEntryBytes:expected?1048576:0,read:async key=>{
  const [collectibles,region,area]=JSON.parse(key),index=await readNpcReferences(),ref=collectibles?index.collectibles(area):index(area,region);
  return ref?Buffer.from(JSON.stringify(ref)):null;
 }});
 const liveBridge=expected&&readerLiveEnabled===true&&Buffer.isBuffer(readerDesktopHtml)&&readerDesktopHtml.length>0&&readerDesktopHtml.length<=8*1024*1024?require('./beta-live-reader-bridge.cjs').createLiveReaderBridge({now}):null;
 const discordFeed=expected&&discordConfig?DiscordFeed.createReader(discordConfig,{fetcher:discordFetch,now,onStatus:discordStatus}):null;
 const readLocalUnova=createUnovaReader(unovaArchivePath),readBucketUnova=MapStorage.createBucketReader(mapBucketConfig,{key:'unova_overview_v122.zip',pin:UNOVA_PIN,fetcher:mapFetch,now,report:mapStatus});
 const readUnova=mapBucketConfig?readBucketUnova:readLocalUnova;
 const readRegions=mapBucketConfig?MapStorage.createBucketReader(mapBucketConfig,{key:'four_region_v69.html',pin:REGION_PIN,fetcher:mapFetch,now,report:code=>mapStatus('regions-'+code)}):createUnovaReader(regionPackPath,REGION_PIN);
 const readFallbackRegions=mapBucketConfig?MapStorage.createBucketReader(mapBucketConfig,{key:'four_region_v30.html',pin:REGION_FALLBACK_PIN,fetcher:mapFetch,now,report:code=>mapStatus('regions-fallback-'+code)}):createUnovaReader(regionFallbackPath,REGION_FALLBACK_PIN);
 const objectRead=incrementalRead||(mapBucketConfig?async(key,bytes)=>MapStorage.createBucketReader(mapBucketConfig,{key,pin:{bytes,sha:key.split('/').at(-1)},fetcher:mapFetch,now,report:code=>{if(code!=='object-verified')mapStatus('incremental-'+code)}})():null);
 const pointerRead=incrementalPointerRead||(mapBucketConfig?()=>MapStorage.readActivePointer(mapBucketConfig,{fetcher:mapFetch,now,report:code=>mapStatus('incremental-'+code)}):null);
 const incrementalApi=incrementalAutoActivate&&objectRead&&pointerRead?ActiveMap.createActiveMapApi({fallbackRoot:incrementalRoot,readObject:objectRead,readPointer:pointerRead,now,report:mapStatus}):IncrementalMap.createMapApi(incrementalRoot,objectRead);
 const readIndex=MapArchive.createArchiveReader(readUnova),readCatalog=MapCatalog.createCatalogReader(readIndex);
 const unovaPointer=unovaPointerRead||(mapBucketConfig?()=>MapStorage.readActivePointer(mapBucketConfig,{key:'maps/v1/unova/active.json',fetcher:mapFetch,now,report:code=>mapStatus('unova-'+code)}):null);
 const unovaRelease=unovaReleaseRead||(mapBucketConfig?pin=>MapStorage.createBucketReader(mapBucketConfig,{key:ActiveUnova.archiveKey(pin.sha256),pin:{bytes:pin.bytes,sha:pin.sha256},fetcher:mapFetch,now,report:code=>{if(code!=='object-verified')mapStatus('unova-archive-'+code)}})():null);
 const readActiveUnova=unovaAutoActivate&&unovaPointer&&unovaRelease?ActiveUnova.createActiveUnova({readPointer:unovaPointer,readArchive:unovaRelease,readFallback:readUnova,fallbackPin:{bytes:UNOVA_PIN.bytes,sha256:UNOVA_PIN.sha},now,report:mapStatus}):null;
 // Opt-in one-time startup verification shares the same bounded, verified-only cache as requests.
 if(expected&&mapBucketConfig&&verifyMapOnStart){
  // Prewarm the same release snapshot the authenticated viewer will use,
  // rather than downloading only the legacy fallback and then doing it again.
  void (readActiveUnova?readActiveUnova():readUnova());
  if(incrementalAutoActivate&&objectRead&&pointerRead)void incrementalApi('/api/incremental-map/v1/release','');
 }
 const readAsset=createAssetReader({maxBytes:assetCacheBytes}),validators=new WeakMap();
 const validator=(data,encoding)=>{let tag=validators.get(data);if(!tag){tag='"'+(encoding||'identity')+'-'+digest(data).toString('hex')+'"';validators.set(data,tag)}return tag};
 const denied=limits?quota(limits.unauthorizedPerMinute,60000,now):null,requests=limits?quota(limits.requestsPerMinute,60000,now):null,egress=limits?quota(limits.bytesPerHour,3600000,now):null;
 return http.createServer(async(req,res)=>{
 const requestPath=String(req.url||'').split('?')[0],livePage=requestPath==='/reader-live.html',liveView=requestPath==='/reader-live-viewer.html',liveAsset=requestPath==='/v5-live-reader-viewer.js';
 const appPage=['/','/index.html','/api/discord-world-feed','/unova-local-review.html'].includes(requestPath)||!!liveBridge&&(livePage||liveView);
 const mapQuery=new URLSearchParams(String(req.url||'').split('?')[1]);
 const guideMap=String(req.url||'').split('?')[0]==='/unova-local-review.html'&&(mapQuery.get('guide')==='1'||mapQuery.get('map')==='1');
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':guideMap?'SAMEORIGIN':'DENY','Content-Security-Policy':"connect-src "+(liveBridge&&livePage?"'self' blob: data:":discordFeed||expected&&appPage?"'self'":"'none'")+"; object-src 'none'; base-uri 'none'; frame-ancestors "+(guideMap?"'self'":"'none'")+"; form-action 'none'"};
 const send=(code,body='',extra={})=>{res.writeHead(code,{...headers,'Content-Type':'text/plain; charset=utf-8',...extra});res.end(req.method==='HEAD'?undefined:body)};
 const limited=q=>send(429,'Beta request budget reached. Try again later.',{'Retry-After':String(q.retryAfter)});
 try{
 // Health checks remain cheap and independent of visitor quotas.
 const p=String(req.url||'').split('?')[0],readMethod=['GET','HEAD'].includes(req.method);
 if(p==='/healthz'&&readMethod)return send(200,'ok');
 const authenticated=!!expected&&crypto.timingSafeEqual(digest(String(req.headers.authorization||'')),expected);
 if(p.startsWith('/api/reader/live/v1/')){
  if(!liveBridge)return send(404,'Not found');
  const q=requests?.(1);if(q&&!q.allowed)return limited(q);
  const response=await liveBridge.handle(req,{authenticated});
  const body=JSON.stringify(response.body),allowance=egress?.(Buffer.byteLength(body));if(allowance&&!allowance.allowed)return limited(allowance);
  return send(response.code,body,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'private, no-store',...(response.body.error==='beta-access-required'?{'WWW-Authenticate':'Basic realm="PokeMMO Companion beta", charset="UTF-8"'}:{})});
 }
 if((livePage||liveView||liveAsset)&&!liveBridge)return send(404,'Not found');
 if(expected&&!authenticated){
  const q=denied?.(1);if(q&&!q.allowed)return limited(q);
  return send(401,'Beta access required',{'WWW-Authenticate':'Basic realm="PokeMMO Companion beta", charset="UTF-8"'});
 }
 const q=requests?.(1);if(q&&!q.allowed)return limited(q);
 if(!readMethod)return send(405,'Method not allowed',{'Allow':'GET, HEAD'});
 if(livePage||liveView){
  const data=livePage?readerDesktopHtml:await readAsset(path.join(root,'reader-live-viewer.html'));
  const allowance=egress?.(req.method==='HEAD'?0:data.length);if(allowance&&!allowance.allowed)return limited(allowance);
  res.writeHead(200,{...headers,'Cache-Control':'private, no-store','Content-Type':'text/html; charset=utf-8','Content-Length':data.length});return res.end(req.method==='HEAD'?undefined:data);
 }
 if(p==='/api/discord-world-feed'&&expected){if(req.method==='HEAD')return send(200,'',{'Content-Type':'application/json; charset=utf-8'});const disabledCode=discordConfigError?'configuration-invalid':'server-disabled';const body=JSON.stringify(discordFeed?await discordFeed():{enabled:false,code:disabledCode,reports:[],status:Object.fromEntries(['alpha','swarm','pheno','rotation'].map(kind=>[kind,{supported:kind!=='pheno',configured:false,last:0,stale:true,code:disabledCode}]))});const allowance=egress?.(Buffer.byteLength(body));if(allowance&&!allowance.allowed)return limited(allowance);return send(200,body,{'Content-Type':'application/json; charset=utf-8'})}
 if(p==='/api/unova-map/collectibles'||p==='/api/unova-map/v122/npc-references'||p==='/api/map-npc-references'){
  if(!expected)return send(404,'Not found');
  const params=new URL(req.url,'http://localhost').searchParams,area=params.get('area'),collectibles=p==='/api/unova-map/collectibles',region=p==='/api/map-npc-references'?params.get('region'):'Unova';
  if(!area||area.length>100||!Regions.liveRegionByLabel(region)||params.getAll('region').length>1||(p!=='/api/map-npc-references'&&params.has('region')&&params.get('region')!=='Unova'))return send(400,'Invalid region or area');
  const data=await readNpcBody(JSON.stringify([collectibles,region,area]));if(!data)return send(404,'No reviewed references for this area');
  if(data.length>1024*1024)return send(503,'NPC reference exceeds limit');
  const allowance=egress?.(req.method==='HEAD'?0:data.length);if(allowance&&!allowance.allowed)return limited(allowance);
  return send(200,data,{'Content-Type':'application/json; charset=utf-8','Content-Length':data.length,'Cache-Control':'private, no-store','Vary':'Authorization'});
 }
 const currentImage=/^\/api\/unova-map\/current\/image\/(0|[1-9][0-9]{0,3})$/.exec(p);
 if(p==='/api/unova-map/current/release'||p==='/api/unova-map/current/catalog'||currentImage){
  if(!expected||!readActiveUnova)return send(404,'Not found');
  const params=new URL(req.url,'http://localhost').searchParams,requested=params.get('release');
  if(currentImage?(!requested||!(/^[a-f0-9]{64}$/).test(requested)||params.size!==1):params.size!==0)return send(400,'Invalid release request');
  const snapshot=await readActiveUnova(currentImage?requested:null);if(!snapshot)return send(503,'Verified Unova release unavailable');
  if(currentImage&&requested!==snapshot.release)return send(409,'Map release changed');
  const image=currentImage?await snapshot.index.image(Number(currentImage[1])):null;
  const catalog=p.endsWith('/catalog'),compressed=catalog&&snapshot.catalogGzip&&acceptsGzip(req.headers['accept-encoding']);
  const data=currentImage?image?.data:catalog?(compressed?snapshot.catalogGzip:snapshot.catalog):Buffer.from(JSON.stringify({release:snapshot.release}));
  if(!data)return send(404,'Not found');
  const etag=catalog?validator(data,compressed?'gzip':'identity'):'"sha256-'+snapshot.release+'-catalog5-'+(currentImage?currentImage[1]:p.split('/').at(-1))+'"',extra={'Cache-Control':'private, no-cache, must-revalidate','Vary':catalog?'Authorization, Accept-Encoding':'Authorization','ETag':etag,'Content-Type':currentImage?image.mime:'application/json; charset=utf-8',...(compressed?{'Content-Encoding':'gzip'}:{})};
  if(matchesETag(req.headers['if-none-match'],etag)){res.writeHead(304,{...headers,...extra});return res.end()}
  const allowance=egress?.(req.method==='HEAD'?0:data.length);if(allowance&&!allowance.allowed)return limited(allowance);
  return send(200,data,{...extra,'Content-Length':data.length});
 }
 const imageMatch=/^\/api\/unova-map\/v122\/image\/(0|[1-9][0-9]{0,3})$/.exec(p);
 if(p==='/api/unova-map/v122/catalog'||imageMatch){
  if(!expected)return send(404,'Not found');
  const catalog=p==='/api/unova-map/v122/catalog',id=imageMatch?Number(imageMatch[1]):null;
  const index=await readIndex();if(!index)return send(503,'Hosted Unova checkpoint is not provisioned.');
  const image=catalog?null:await index.image(id),data=catalog?await readCatalog():image?.data;
  if(!data)return send(404,'Not found');
  const etag=catalog?validator(data,'identity'):'"sha256-'+UNOVA_PIN.sha+'-catalog5-'+id+'"',extra={'Cache-Control':'private, no-cache, must-revalidate','Vary':'Authorization','ETag':etag,'Content-Type':catalog?'application/json; charset=utf-8':image.mime};
  if(matchesETag(req.headers['if-none-match'],etag)){res.writeHead(304,{...headers,...extra});return res.end()}
  const allowance=egress?.(req.method==='HEAD'?0:data.length);if(allowance&&!allowance.allowed)return limited(allowance);
  res.writeHead(200,{...headers,...extra,'Content-Length':data.length});return res.end(req.method==='HEAD'?undefined:data);
 }
 if(p.startsWith('/api/incremental-map/v1/')){
  if(!expected)return send(404,'Not found');
  const result=await incrementalApi(p,String(req.url||'').split('?').slice(1).join('?'));
  if(!result||result.status!==200)return send(result?.status||404,result?.message||'Not found',result?.status===429?{'Retry-After':'2'}:{});
  const encoded=result.gzip&&acceptsGzip(req.headers['accept-encoding']);
  const {data,etag}=encoded?result.gzip:result;
  const extra={'Cache-Control':'private, no-cache, must-revalidate','Vary':result.gzip?'Authorization, Accept-Encoding':'Authorization','Content-Type':'application/json; charset=utf-8','ETag':etag,...(encoded?{'Content-Encoding':'gzip'}:{})};
  if(matchesETag(req.headers['if-none-match'],etag)){res.writeHead(304,{...headers,...extra});return res.end()}
  const allowance=egress?.(req.method==='HEAD'?0:data.length);if(allowance&&!allowance.allowed)return limited(allowance);
  return send(200,data,{...extra,'Content-Length':data.length});
 }
 if(p==='/api/private-region-pack/v69'||p==='/api/private-region-pack/v30'){
  if(!expected)return send(404,'Not found');
  const fallback=p.endsWith('/v30'),pin=fallback?REGION_FALLBACK_PIN:REGION_PIN;
  const data=await (fallback?readFallbackRegions:readRegions)();if(!data)return send(503,'Hosted regional preview is not provisioned.');
  const etag='"sha256-'+pin.sha+'"',extra={'Cache-Control':'private, no-cache, must-revalidate','Vary':'Authorization','ETag':etag,'Content-Type':'application/octet-stream','Content-Disposition':'attachment; filename="four_region_'+(fallback?'v30':'v69')+'.html"'};
  if(matchesETag(req.headers['if-none-match'],etag)){res.writeHead(304,{...headers,...extra});return res.end()}
  const allowance=egress?.(req.method==='HEAD'?0:data.length);if(allowance&&!allowance.allowed)return limited(allowance);
  return send(200,data,{...extra,'Content-Length':data.length});
 }
 if(p==='/api/unova-checkpoint/v122'){
  if(!expected)return send(404,'Not found');
  const data=await readUnova();if(!data)return send(503,'Hosted Unova checkpoint is not provisioned.');
  const etag='"sha256-'+UNOVA_PIN.sha+'"',extra={'Cache-Control':'private, no-cache, must-revalidate','Vary':'Authorization','ETag':etag,'Content-Type':'application/zip'};
  if(matchesETag(req.headers['if-none-match'],etag)){res.writeHead(304,{...headers,...extra});return res.end()}
  const allowance=egress?.(req.method==='HEAD'?0:data.length);if(allowance&&!allowance.allowed)return limited(allowance);
  res.writeHead(200,{...headers,...extra,'Content-Length':data.length});return res.end(req.method==='HEAD'?undefined:data);
 }
 // Only literal allowlisted paths: no decoding, normalization or traversal.
 const filename=p==='/'?'/index.html':p;
 if(!asset.test(filename)&&!toolPages.has(filename)&&!farmModules.has(filename))return send(404,'Not found');
 const ext=path.extname(filename),file=path.join(root,filename.slice(1)),textAsset=ext==='.html'||ext==='.js'||ext==='.mjs';let data,encoding;
 if(precompressed&&textAsset){for(const candidate of encodingPreferences(req.headers['accept-encoding'])){try{data=await readAsset(file+(candidate==='br'?'.br':'.gz'));encoding=candidate;break}catch(e){if(e.code!=='ENOENT')throw e}}}
 if(!data){try{data=await readAsset(file)}catch(e){if(e.code==='ENOENT')return send(404,'Not found');throw e}}
 // Only shipped JS/icons may be retained by a private browser cache. HTML and errors remain no-store.
 // Authorization and request limits have already been checked; each reuse requires revalidation.
 const cacheable=revalidateAssets&&(ext==='.js'||ext==='.mjs'||ext==='.png'),etag=cacheable?validator(data,encoding):null;
 const representation={...headers,...(cacheable?{'Cache-Control':'private, no-cache, must-revalidate','ETag':etag,'Vary':textAsset&&precompressed?'Authorization, Accept-Encoding':'Authorization'}:precompressed&&textAsset?{'Vary':'Accept-Encoding'}:{}),...(encoding?{'Content-Encoding':encoding}:{}),'Content-Type':mime[ext]};
 if(etag&&matchesETag(req.headers['if-none-match'],etag)){res.writeHead(304,representation);res.end();return}
 const allowance=egress?.(req.method==='HEAD'?0:data.length);if(allowance&&!allowance.allowed)return limited(allowance);
 res.writeHead(200,{...representation,'Content-Length':data.length});res.end(req.method==='HEAD'?undefined:data);
 }catch{if(!res.headersSent)send(500,'Server error');else res.destroy()}
 });
}
if(require.main===module){const port=Number(process.env.PORT||8765),host=process.env.HOST||'127.0.0.1',password=process.env.BETA_PASSWORD||'';if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');if(host!=='127.0.0.1'&&host!=='::1'&&!password)throw Error('Set BETA_PASSWORD before binding a non-loopback address');let discordConfig=null,discordConfigError=false;try{discordConfig=DiscordFeed.config()}catch(e){discordConfigError=true;console.warn('Discord feed configuration invalid; beta remains available with feed disabled.');if(e?.code==='DISCORD_CONFIGURATION_INVALID'&&Array.isArray(e.safeProblems))for(const problem of e.safeProblems)console.warn('Discord setup: '+problem)}if(discordConfig){console.info('Discord feed configuration accepted: '+discordConfig.pairs.map(p=>p.kind).join(', '));for(const warning of discordConfig.warnings||[])console.warn('Discord setup: '+warning)}createServer({password,unovaArchivePath:process.env.BETA_UNOVA_ARCHIVE||'',regionPackPath:process.env.BETA_REGION_PACK||'',regionFallbackPath:process.env.BETA_REGION_FALLBACK_PACK||'',incrementalRoot:IncrementalMap.parseRoot(process.env.BETA_INCREMENTAL_MAP_ROOT||''),incrementalAutoActivate:process.env.BETA_INCREMENTAL_MAP_AUTO_ACTIVATE==='1',unovaAutoActivate:process.env.BETA_UNOVA_MAP_AUTO_ACTIVATE==='1',mapBucketConfig:MapStorage.config(process.env,code=>console.info('Private map configuration: '+code)),mapStatus:code=>console.info('Private map storage: '+code),verifyMapOnStart:process.env.BETA_MAP_VERIFY_ON_START==='1',discordConfig,discordConfigError,discordStatus:s=>console.info('Discord feed status: '+JSON.stringify(s)),username:process.env.BETA_USERNAME||'beta',precompressed:process.env.BETA_PRECOMPRESSED==='1',assetCacheBytes:process.env.BETA_IMMUTABLE_ASSETS==='1'?12*1048576:0,revalidateAssets:process.env.BETA_IMMUTABLE_ASSETS==='1'&&process.env.BETA_BROWSER_REVALIDATION!=='0',limits:host==='127.0.0.1'||host==='::1'?null:hostingLimits()}).listen(port,host,()=>console.log('Local-first beta listening on '+host+':'+port))}
module.exports={createServer,createUnovaReader,acceptsGzip,encodingPreferences,createAssetReader,matchesETag,quota,hostingLimits};
