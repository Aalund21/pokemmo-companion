/* Loopback-only HTTP transport prototype. Not connected to the static beta or deployed.
 * No public registration; operator provisions accounts through the storage API.
 * No CORS, no cookies, no URL credentials, no request logging. */
'use strict';
const http=require('node:http'),crypto=require('node:crypto'),fs=require('node:fs/promises'),path=require('node:path');
const SMALL=8192,LARGE=23*1024*1024;
const digest=x=>crypto.createHash('sha256').update(x).digest('hex');
function limiter({clock=Date.now,windowMs=60000,maxKeys=2048}={}){
 if(typeof clock!=='function'||!Number.isSafeInteger(windowMs)||windowMs<1||!Number.isSafeInteger(maxKeys)||maxKeys<1)throw Error('Invalid rate limiter options');
 const buckets=new Map();let last=-1;
 return (key,limit)=>{
  const now=clock();
  if(!Number.isSafeInteger(now)||now<0||now<last||!Number.isSafeInteger(now+windowMs)||typeof key!=='string'||!key||!Number.isSafeInteger(limit)||limit<1)return false;
  last=now;
  // Fixed-duration windows are inserted in nondecreasing expiry order; never refresh on access.
  for(const [k,v] of buckets){if(v.until>now)break;buckets.delete(k)}
  let b=buckets.get(key);
  if(!b){if(buckets.size>=maxKeys)return false;b={count:0,until:now+windowMs};buckets.set(key,b)}
  if(b.count>=limit)return false;b.count++;return true;
 };
}
function createSyncHttp(storage,{clock=Date.now,ipLimit=120,credentialLimit=60,recoveryLimit=10,communityLimit=15,maxInflight=4,browserTest=false}={}){
 const allow=limiter({clock});let inflight=0;
 const routes={
 'POST /v1/community/flag':{auth:true,body:['eventId','reason','confirmed'],community:true,run:(t,b)=>storage.flagCallout(t,b.eventId,b.reason,b.confirmed)},
 'GET /v1/community/feed':{auth:true,run:t=>storage.communityFeed(t)},
 'POST /v1/community/publish':{auth:true,body:['report','confirmed'],community:true,run:(t,b)=>storage.publishCallout(t,b.report,b.confirmed)},
 'POST /v1/community/withdraw':{auth:true,body:['id','confirmed'],community:true,run:(t,b)=>{if(b.confirmed!==true)throw Object.assign(new Error('Confirm withdrawal'),{code:'INVALID'});if(typeof b.id!=='string'||!/^[0-9a-f-]{36}$/.test(b.id))throw Object.assign(new Error('Invalid report identity'),{code:'INVALID'});return storage.withdrawCallout(t,b.id)}},
 'GET /v1/push/status':{auth:true,run:t=>storage.pushStatus(t)},
 'POST /v1/push/register':{auth:true,body:['subscription','confirmed'],run:(t,b)=>storage.registerPush(t,b.subscription,b.confirmed)},
 'POST /v1/push/unregister':{auth:true,body:['confirmed'],run:(t,b)=>storage.unregisterPush(t,b.confirmed)},
 'GET /v1/reminders/preference':{auth:true,run:t=>storage.dispatchPreference(t)},
 'PUT /v1/reminders/preference':{auth:true,body:['enabled','confirmed'],run:(t,b)=>storage.setReminderDispatch(t,b.enabled,b.confirmed)},
 'GET /v1/reminders/schedule':{auth:true,run:t=>storage.reminderSchedule(t)},
 'PUT /v1/reminders/schedule':{auth:true,body:['expectedVersion','rows','confirmed'],limit:65536,run:(t,b)=>storage.replaceReminders(t,b.expectedVersion,b.rows,b.confirmed)},
 'GET /v1/reminders/pending':{auth:true,run:t=>storage.pendingReminders(t)},
 'POST /v1/reminders/acknowledge':{auth:true,body:['version','key','confirmed'],run:(t,b)=>storage.acknowledgeReminder(t,b.version,b.key,b.confirmed)},
 'GET /v1/snapshot/status':{auth:true,run:t=>storage.snapshotStatus(t)},
 'GET /v1/snapshot':{auth:true,run:t=>storage.get(t)},
 'PUT /v1/snapshot':{auth:true,body:['expectedVersion','snapshot'],large:true,run:(t,b)=>storage.write(t,b.expectedVersion,b.snapshot)},
 'GET /v1/devices':{auth:true,run:t=>storage.listDevices(t)},
 'POST /v1/devices/revoke':{auth:true,body:['deviceId'],run:(t,b)=>storage.revoke(t,b.deviceId)},
 'POST /v1/devices/rotate':{auth:true,body:[],run:t=>storage.rotate(t)},
 'POST /v1/enrollment':{auth:true,body:[],run:t=>storage.enrollment(t)},
 'POST /v1/enrollment/cancel':{auth:true,body:[],run:t=>storage.cancelEnrollments(t)},
 'POST /v1/enrollment/redeem':{body:['code','name'],sensitive:true,run:(_,b)=>storage.redeem(b.code,b.name)},
 'POST /v1/recovery/issue':{auth:true,body:[],run:t=>storage.issueRecovery(t)},
 'POST /v1/recovery/redeem':{body:['code','name','confirmed'],sensitive:true,run:(_,b)=>storage.recover(b.code,b.name,b.confirmed)}
 };
 const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"};
 const error=(code,message)=>Object.assign(new Error(message),{code});
 async function body(req,limit,keys){
 if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']||'')||req.headers['content-encoding'])throw error('INVALID','Expected uncompressed JSON');
 const n=req.headers['content-length'];if(n===undefined||!/^\d+$/.test(n))throw error('INVALID','Content-Length required');
 if(Number(n)>limit)throw error('TOO_LARGE','Request exceeds limit');
 const chunks=[];let size=0;for await(const c of req){size+=c.length;if(size>limit)throw error('TOO_LARGE','Request exceeds limit');chunks.push(c)}
 let b;try{b=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)))}catch{throw error('INVALID','Invalid JSON')}
 if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).length!==keys.length||keys.some(k=>!Object.hasOwn(b,k)))throw error('INVALID','Unexpected request fields');return b;
 }
 const server=http.createServer({requestTimeout:30000,headersTimeout:10000,maxHeaderSize:8192},async(req,res)=>{
 const send=(status,value)=>{if(res.destroyed)return;res.writeHead(status,{...headers,...(status===429?{'Retry-After':'60'}:{}),...(status>=400?{Connection:'close'}:{})});res.end(JSON.stringify(value))};
 let acquired=false;try{
 if(!['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress))return send(403,{error:'Loopback only'});
 if(!/^(?:127\.0\.0\.1|localhost|\[::1\])(?::[0-9]{1,5})?$/i.test(req.headers.host||''))return send(403,{error:'Loopback host required'});
 if(browserTest===true){
 const addr=server.address(),host='127.0.0.1:'+addr?.port,origin='http://'+host,site=req.headers['sec-fetch-site'];
 if(req.headers.host!==host||addr?.address!=='127.0.0.1'||(req.headers.origin&&req.headers.origin!==origin)||(site&&!['same-origin','none'].includes(site)))return send(403,{error:'Isolated same-origin loopback test only'});
 const files={'/test':'sync-browser-test.html','/v5-core.js':'v5-core.js','/v5-portable.js':'v5-portable.js','/v5-sync-review.js':'v5-sync-review.js','/v5-events.js':'v5-events.js','/v5-callouts.js':'v5-callouts.js','/v5-reminder-plan.js':'v5-reminder-plan.js','/v5-sync-client.js':'v5-sync-client.js','/sync-browser-test.js':'sync-browser-test.js'};
 if(req.method==='GET'&&Object.hasOwn(files,req.url)){const filename=files[req.url],data=await fs.readFile(path.join(__dirname,filename));res.writeHead(200,{...headers,'Content-Type':filename.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8','Content-Security-Policy':"default-src 'none'; script-src 'self'; connect-src 'self'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"});return res.end(data)}
 if(req.url?.startsWith('/v1/')&&(req.headers['x-v5-local-test']!=='1'||site&&site!=='same-origin'||(req.method!=='GET'&&site&&req.headers.origin!==origin)))return send(403,{error:'Explicit same-origin test request required'});
 }else if(req.headers.origin||req.headers['sec-fetch-site'])return send(403,{error:'Browser transport not enabled'});
 const ip=req.socket.remoteAddress;if(!allow('ip:'+ip,ipLimit))return send(429,{error:'Request limit reached'});
 if(req.method==='GET'&&req.url==='/healthz')return send(200,{ok:true});
 const route=routes[req.method+' '+req.url];if(!route)return send(404,{error:'Not found'});
 if(route.sensitive&&!allow('recovery:'+ip,recoveryLimit))return send(429,{error:'Request limit reached'});
 let token=null;
 if(route.auth){const m=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(req.headers.authorization||'');if(!m)return send(401,{error:'Unauthorized'});token=m[1];if(!allow('credential:'+digest(token),credentialLimit))return send(429,{error:'Request limit reached'});storage.authorize(token);if(route.community&&!allow('community:'+digest(token),communityLimit))return send(429,{error:'Request limit reached'})}
 if(inflight>=maxInflight)return send(429,{error:'Request limit reached'});inflight++;acquired=true;
 const b=route.body?await body(req,route.large?LARGE:route.limit??SMALL,route.body):null;
 if(!route.body&&(req.headers['transfer-encoding']||Number(req.headers['content-length']||0)!==0))return send(400,{error:'Unexpected request body'});
 const result=route.run(token,b);send(200,{result});
 }catch(e){const codes={INVALID:400,UNAUTHORIZED:401,FORBIDDEN:403,NOT_FOUND:404,CONFLICT:409,LIMIT:429,TOO_LARGE:413};const status=codes[e.code]||500;send(status,{error:status===500?'Internal error':e.code==='UNAUTHORIZED'?'Unauthorized':e.message})}finally{if(acquired)inflight--}
 });
 // Reject Expect: 100-continue rather than invite a body before authentication.
 server.on('checkContinue',(req,res)=>{res.writeHead(417,{...headers,Connection:'close'});res.end(JSON.stringify({error:'Expect not supported'}))});
 return server;
}
module.exports={createSyncHttp,limiter};
