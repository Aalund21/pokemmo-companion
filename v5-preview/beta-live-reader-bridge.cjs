/* Explicit opt-in: short-lived isolated pairing, in-memory structured candidates only. */
'use strict';
const crypto=require('node:crypto');
const catalog=require('./reader-catalog.json');
const AreaHandoff=require('./v5-reader-area-handoff.js');
const Wire=require('./live-contract.js'),{ROOT,MAX_AGE}=Wire;
const areaLabels=new Map(catalog.areas.map(a=>[a.id,a.region+' · '+a.name]));
const contract=Wire.create(catalog);
const hex=(n)=>crypto.randomBytes(n).toString('hex');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const validToken=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const validCode=s=>typeof s==='string'&&/^[0-9a-f]{24}$/.test(s);
function exactKeys(v,keys){return v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k))}
const validateObservation=contract.valid;
function sameOrigin(req){try{const raw=req.headers.origin;if(typeof raw!=='string')return false;const u=new URL(raw);return u.host===req.headers.host&&(u.protocol==='https:'||u.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(u.hostname))&&u.pathname==='/'&&!u.search&&!u.hash&&!u.username&&!u.password}catch{return false}}
function noBody(req){return !req.headers['transfer-encoding']&&(!req.headers['content-length']||req.headers['content-length']==='0')}
function jsonBody(req,max=8192){
 return new Promise((resolve,reject)=>{if(!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(req.headers['content-type']||'')){reject(415);req.resume();return}
 const length=Number(req.headers['content-length']);if(Number.isFinite(length)&&length>max){reject(413);req.resume();return}
 let bytes=0,parts=[],done=false;const timer=setTimeout(()=>finish(408),5000);function finish(err,value){if(done)return;done=true;clearTimeout(timer);parts=[];err?reject(err):resolve(value)}
 req.on('data',c=>{if(done)return;bytes+=c.length;if(bytes>max){finish(413);return}parts.push(c)});
 req.on('end',()=>{if(done)return;try{finish(0,JSON.parse(Buffer.concat(parts).toString('utf8')))}catch{finish(400)}});
 req.on('error',()=>finish(400));req.on('aborted',()=>finish(400));});
}
function createLiveReaderBridge({now=Date.now,maxSessions=64,sessionMs=8*3600000,pairMs=5*60000}={}){
 const sessions=new Map(),codes=new Map(),readers=new Map(),writers=new Map();
 // All indexes contain hashes only. No packet, token, or pairing code is logged.
 let buckets={create:{start:now(),count:0},claim:{start:now(),count:0},device:{start:now(),count:0}};
 function charge(key,n){const b=buckets[key],t=now();if(t-b.start>=60000){b.start=t;b.count=0}if(b.count>=n)return false;b.count++;return true}
 function clearLatest(s){clearTimeout(s.expiryTimer);s.expiryTimer=null;s.latest=null}
 function remove(s){clearLatest(s);sessions.delete(s.id);codes.delete(s.codeHash);readers.delete(s.readHash);if(s.writeHash)writers.delete(s.writeHash)}
 function cleanup(){const t=now();for(const s of sessions.values()){if(s.expires<=t||!s.writeHash&&s.pairExpires<=t)remove(s);else if(s.latest&&!Wire.age(s.latest.capturedAt,t))clearLatest(s)}}
 function lookup(token,index){if(!validToken(token))return null;const id=index.get(hash(token));return id&&sessions.get(id)||null}
 function writer(req){const a=req.headers.authorization;return typeof a==='string'&&a.startsWith('Bearer ')?lookup(a.slice(7),writers):null}
 function reader(req){return lookup(req.headers['x-reader-token'],readers)}
 function result(code,body){return {code,body}}
 async function handle(req,{authenticated=false}={}){
  cleanup();const route=String(req.url||'').split('?')[0];if(!route.startsWith(ROOT))return null;
  if(String(req.url).includes('?'))return result(400,{error:'query-not-accepted'});
  const method=req.method,endpoint=route.slice(ROOT.length);
  // Browser endpoints always require the existing beta gate plus a same-origin request.
  if(['create','feed','revoke'].includes(endpoint)){
   if(!authenticated)return result(401,{error:'beta-access-required'});
   if(req.headers['x-companion-reader']!=='1'||req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')return result(403,{error:'same-origin-required'});
   if(method!=='POST'||!sameOrigin(req))return result(403,{error:'same-origin-post-required'});
   if(!noBody(req)){req.resume();return result(400,{error:'body-not-accepted'})}
   if(endpoint==='create'){
    if(!charge('create',40)||sessions.size>=maxSessions)return result(429,{error:'pairing-capacity'});
    const readToken=hex(32),pairCode=hex(12),id=crypto.randomUUID(),t=now(),s={id,readHash:hash(readToken),codeHash:hash(pairCode),expires:t+sessionMs,pairExpires:t+pairMs,writeHash:null,latest:null,expiryTimer:null,lastSequence:0,lastCapturedAt:-Infinity,fingerprint:null,lastSeen:null,lastWrite:0,readStart:0,readCount:0,paused:false};
    sessions.set(id,s);codes.set(s.codeHash,id);readers.set(s.readHash,id);
    return result(201,{pairCode,readToken,pairExpiresAt:s.pairExpires,expiresAt:s.expires});
   }
   const s=reader(req);if(!s)return result(410,{error:'reader-invalid-or-expired'});
   if(endpoint==='revoke'){remove(s);return result(200,{revoked:true})}
   const t=now();if(t-s.readStart>=60000){s.readStart=t;s.readCount=0}
   if(++s.readCount>40)return result(429,{error:'poll-rate'});
   if(s.latest&&!Wire.age(s.latest.capturedAt,t))clearLatest(s);
   const observation=s.paused||!s.latest?null:{...s.latest,areaNavigation:AreaHandoff.navigation(catalog.areas,s.latest,t)};
   return result(200,{paired:!!s.writeHash,paused:s.paused,lastSeen:s.lastSeen,expiresAt:s.expires,observation});
  }
  // Narrow selected-window writer endpoints; no Basic password is stored or sent by the app.
  if(!['claim','observe','pause','disconnect'].includes(endpoint)||method!=='POST')return result(404,{error:'not-found'});
  if(!charge(endpoint==='claim'?'claim':'device',endpoint==='claim'?100:3600))return result(429,{error:'rate-limit'});
  if(endpoint==='claim'){
   let b;try{b=await jsonBody(req)}catch(e){return result(e,{error:'invalid-body'})}
   if(!exactKeys(b,['pairCode'])||!validCode(b.pairCode))return result(400,{error:'invalid-code'});
   cleanup();const id=codes.get(hash(b.pairCode)),s=id&&sessions.get(id);if(!s||s.writeHash||s.pairExpires<=now())return result(403,{error:'code-invalid-or-expired'});
   codes.delete(s.codeHash);const writeToken=hex(32);s.writeHash=hash(writeToken);writers.set(s.writeHash,id);s.lastSeen=now();
   return result(200,{writeToken,expiresAt:s.expires});
  }
  let s=writer(req);if(!s)return result(403,{error:'writer-invalid-or-expired'});
  if(endpoint!=='observe'&&!noBody(req)){req.resume();return result(400,{error:'body-not-accepted'})}
  if(endpoint==='disconnect'){remove(s);return result(200,{revoked:true})}
  if(endpoint==='pause'){s.paused=true;s.lastSeen=now();clearLatest(s);return result(200,{paused:true})}
  // Only a catalog-validated structured packet, no arbitrary strings, is accepted.
  if(s.paused)return result(409,{error:'reader-paused-repair-required'});
  const t=now();if(t-s.lastWrite<900)return result(429,{error:'observation-rate'});s.lastWrite=t;
  let b;try{b=await jsonBody(req)}catch(e){return result(e,{error:'invalid-body'})}
  cleanup();s=writer(req);if(!s)return result(403,{error:'writer-invalid-or-expired'});
  if(s.paused)return result(409,{error:'reader-paused-repair-required'});
  if(!validateObservation(b,now()))return result(400,{error:'observation-invalid'});
  // A continuous session retains only its newest observation. A retry never
  // renews the capture timestamp or revives an expired display.
  const canonical=v=>Array.isArray(v)?v.map(canonical):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])])):v;
  const fingerprint=hash(JSON.stringify(canonical(b)));
  if(b.sequence<s.lastSequence)return result(409,{error:'observation-out-of-order'});
  if(b.sequence===s.lastSequence)return s.fingerprint===fingerprint?result(200,{accepted:true,duplicate:true}):result(409,{error:'sequence-conflict'});
  if(Date.parse(b.capturedAt)<s.lastCapturedAt)return result(409,{error:'capture-time-regression'});
  clearLatest(s);
  s.latest={...b,areaLabel:areaLabels.get(b.areaId)||null,receivedAt:now()};
  s.lastSequence=b.sequence;s.lastCapturedAt=Date.parse(b.capturedAt);s.fingerprint=fingerprint;s.lastSeen=now();
  const seq=b.sequence;
  s.expiryTimer=setTimeout(()=>{if(s.lastSequence===seq)clearLatest(s)},Math.max(0,s.lastCapturedAt+MAX_AGE-now()+1));
  s.expiryTimer.unref?.();
  return result(202,{accepted:true});
 }
 return {handle};
}
module.exports={ROOT,createLiveReaderBridge,validateObservation};
