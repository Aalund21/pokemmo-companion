/* Static, local-first beta host. No profile data, upload API, or game access. */
'use strict';
const http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),crypto=require('node:crypto');
const root=__dirname;
const DiscordFeed=require('./beta-discord-feed.cjs');
const ReportDelivery=require('./beta-report-delivery.cjs');
const asset=/^\/(?:index\.html|v5-[a-z0-9-]+\.js|icon-(?:192|512)\.png)$/;
// Explicit reviewed beta tools; never allow arbitrary HTML, exports, or nested paths.
const toolPages=new Set(["/build-alternatives.html","/build-planning.html","/drop-route-planner.html","/ev-optimizer.html","/ev-party.html","/ev-preparation.html","/farm-roles.html","/farm-sustain.html","/item-drop-review.html","/resource-readiness.html","/rock-evidence.html"]);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.png':'image/png'};
const digest=x=>crypto.createHash('sha256').update(x).digest();
function encodingPreferences(header){
 const values=String(header||'').toLowerCase().split(',').map(v=>v.trim().split(';').map(p=>p.trim()));
 const quality=parts=>{const q=parts.slice(1).find(x=>/^q\s*=/.test(x));if(q===undefined)return 1;const v=q.slice(q.indexOf('=')+1).trim();if(!v||! /^(?:0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/.test(v))return 0;return Number(v)};
 const weight=name=>{const exact=values.filter(v=>v[0]===name),matched=exact.length?exact:values.filter(v=>v[0]==='*');return Math.max(0,...matched.map(quality))};
 return ['br','gzip'].map(name=>({name,q:weight(name)})).filter(x=>x.q>0).sort((a,b)=>b.q-a.q).map(x=>x.name);
}
function acceptsGzip(header){return encodingPreferences(header).includes('gzip')}
// Immutable hosted image only: bound cached response buffers and concurrent load bookkeeping.
// No user data, credentials, denied responses, or untrusted paths are cached.
function createAssetReader({maxBytes=0,maxEntries=512,read=fs.readFile}={}){
 if(!Number.isSafeInteger(maxBytes)||maxBytes<0||maxBytes>32*1048576||!Number.isSafeInteger(maxEntries)||maxEntries<1||maxEntries>1024)throw Error('Invalid asset cache limits');
 const cache=new Map(),pending=new Map();let bytes=0;
 return async file=>{
  if(cache.has(file))return cache.get(file);
  if(pending.has(file))return pending.get(file);
  const load=Promise.resolve().then(()=>read(file)).then(data=>{
   if(maxBytes&&data.length<=maxBytes&&bytes+data.length<=maxBytes&&cache.size<maxEntries){cache.set(file,data);bytes+=data.length}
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
function createServer({password='',username='beta',precompressed=false,assetCacheBytes=0,revalidateAssets=false,limits=null,now=Date.now,discordConfig=null,discordConfigError=false,discordFetch=fetch,discordStatus=()=>{},reportConfig=null,reportFetch=fetch}={}){
 if(password&&(typeof password!=='string'||password.length<20||password.length>256||/[\r\n]/.test(password)||typeof username!=='string'||!username||username.includes(':')))throw Error('Beta password must be 20–256 characters; valid username required');
 const expected=password?digest('Basic '+Buffer.from(username+':'+password).toString('base64')):null;
 const discordFeed=expected&&discordConfig?DiscordFeed.createReader(discordConfig,{fetcher:discordFetch,now,onStatus:discordStatus}):null;
 const reportDelivery=expected&&reportConfig?ReportDelivery.createReporter(reportConfig,{fetcher:reportFetch,now}):null;
 const readAsset=createAssetReader({maxBytes:assetCacheBytes}),validators=new WeakMap();
 const validator=(data,encoding)=>{let tag=validators.get(data);if(!tag){tag='"'+(encoding||'identity')+'-'+digest(data).toString('hex')+'"';validators.set(data,tag)}return tag};
 const denied=limits?quota(limits.unauthorizedPerMinute,60000,now):null,requests=limits?quota(limits.requestsPerMinute,60000,now):null,egress=limits?quota(limits.bytesPerHour,3600000,now):null;
 return http.createServer(async(req,res)=>{
 const appPage=['/','/index.html','/api/discord-world-feed'].includes(String(req.url||'').split('?')[0]);
 const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Content-Security-Policy':"connect-src "+(discordFeed||expected&&appPage?"'self'":"'none'")+"; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"};
 const send=(code,body='',extra={})=>{res.writeHead(code,{...headers,'Content-Type':'text/plain; charset=utf-8',...extra});res.end(req.method==='HEAD'?undefined:body)};
 const limited=q=>send(429,'Beta request budget reached. Try again later.',{'Retry-After':String(q.retryAfter)});
 try{
 // Health checks remain cheap and independent of visitor quotas.
 const p=String(req.url||'').split('?')[0],readMethod=['GET','HEAD'].includes(req.method);
 if(p==='/healthz'&&readMethod)return send(200,'ok');
 if(expected&&!crypto.timingSafeEqual(digest(String(req.headers.authorization||'')),expected)){
  const q=denied?.(1);if(q&&!q.allowed)return limited(q);
  return send(401,'Beta access required',{'WWW-Authenticate':'Basic realm="PokeMMO Companion beta", charset="UTF-8"'});
 }
 const q=requests?.(1);if(q&&!q.allowed)return limited(q);
 if(p==='/api/problem-reports'&&expected){const json=(code,body)=>send(code,JSON.stringify(body),{'Content-Type':'application/json; charset=utf-8'});if(req.method!=='POST')return send(405,'Method not allowed',{'Allow':'POST'});if(!reportDelivery)return json(503,{error:'Development submission not configured; export locally instead.'});const result=await reportDelivery(req);return json(result.status,result.body)}
 if(!readMethod)return send(405,'Method not allowed',{'Allow':'GET, HEAD'});
 if(p==='/api/discord-world-feed'&&expected){if(req.method==='HEAD')return send(200,'',{'Content-Type':'application/json; charset=utf-8'});const disabledCode=discordConfigError?'configuration-invalid':'server-disabled';const body=JSON.stringify(discordFeed?await discordFeed():{enabled:false,code:disabledCode,reports:[],status:Object.fromEntries(['alpha','swarm','pheno','rotation'].map(kind=>[kind,{supported:kind!=='pheno',configured:false,last:0,stale:true,code:disabledCode}]))});const allowance=egress?.(Buffer.byteLength(body));if(allowance&&!allowance.allowed)return limited(allowance);return send(200,body,{'Content-Type':'application/json; charset=utf-8'})}
 // Only literal allowlisted paths: no decoding, normalization or traversal.
 const filename=p==='/'?'/index.html':p;
 if(!asset.test(filename)&&!toolPages.has(filename))return send(404,'Not found');
 const ext=path.extname(filename),file=path.join(root,filename.slice(1)),textAsset=ext==='.html'||ext==='.js';let data,encoding;
 if(precompressed&&textAsset){for(const candidate of encodingPreferences(req.headers['accept-encoding'])){try{data=await readAsset(file+(candidate==='br'?'.br':'.gz'));encoding=candidate;break}catch(e){if(e.code!=='ENOENT')throw e}}}
 if(!data){try{data=await readAsset(file)}catch(e){if(e.code==='ENOENT')return send(404,'Not found');throw e}}
 // Only shipped JS/icons may be retained by a private browser cache. HTML and errors remain no-store.
 // Authorization and request limits have already been checked; each reuse requires revalidation.
 const cacheable=revalidateAssets&&(ext==='.js'||ext==='.png'),etag=cacheable?validator(data,encoding):null;
 const representation={...headers,...(cacheable?{'Cache-Control':'private, no-cache, must-revalidate','ETag':etag,'Vary':textAsset&&precompressed?'Authorization, Accept-Encoding':'Authorization'}:precompressed&&textAsset?{'Vary':'Accept-Encoding'}:{}),...(encoding?{'Content-Encoding':encoding}:{}),'Content-Type':mime[ext]};
 if(etag&&matchesETag(req.headers['if-none-match'],etag)){res.writeHead(304,representation);res.end();return}
 const allowance=egress?.(req.method==='HEAD'?0:data.length);if(allowance&&!allowance.allowed)return limited(allowance);
 res.writeHead(200,{...representation,'Content-Length':data.length});res.end(req.method==='HEAD'?undefined:data);
 }catch{if(!res.headersSent)send(500,'Server error');else res.destroy()}
 });
}
if(require.main===module){const port=Number(process.env.PORT||8765),host=process.env.HOST||'127.0.0.1',password=process.env.BETA_PASSWORD||'';if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT');if(host!=='127.0.0.1'&&host!=='::1'&&!password)throw Error('Set BETA_PASSWORD before binding a non-loopback address');let discordConfig=null,discordConfigError=false;try{discordConfig=DiscordFeed.config()}catch(e){discordConfigError=true;console.warn('Discord feed configuration invalid; beta remains available with feed disabled.');if(e?.code==='DISCORD_CONFIGURATION_INVALID'&&Array.isArray(e.safeProblems))for(const problem of e.safeProblems)console.warn('Discord setup: '+problem)}if(discordConfig){console.info('Discord feed configuration accepted: '+discordConfig.pairs.map(p=>p.kind).join(', '));for(const warning of discordConfig.warnings||[])console.warn('Discord setup: '+warning)}let reportConfig=null;try{reportConfig=ReportDelivery.config()}catch{console.warn('Problem report delivery configuration invalid; local reports remain available.')}createServer({password,reportConfig,discordConfig,discordConfigError,discordStatus:s=>console.info('Discord feed status: '+JSON.stringify(s)),username:process.env.BETA_USERNAME||'beta',precompressed:process.env.BETA_PRECOMPRESSED==='1',assetCacheBytes:process.env.BETA_IMMUTABLE_ASSETS==='1'?12*1048576:0,revalidateAssets:process.env.BETA_IMMUTABLE_ASSETS==='1'&&process.env.BETA_BROWSER_REVALIDATION!=='0',limits:host==='127.0.0.1'||host==='::1'?null:hostingLimits()}).listen(port,host,()=>console.log('Local-first beta listening on '+host+':'+port))}
module.exports={createServer,acceptsGzip,encodingPreferences,createAssetReader,matchesETag,quota,hostingLimits};
