/* Strict push subscription registration prototype; no network or provider configuration. */
'use strict';
const crypto=require('node:crypto');
// Deliberately narrow prototype allowlist. Other provider hosts require review.
const hosts=new Set(['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com']);
function b64(v,n){if(typeof v!=='string'||!/^[A-Za-z0-9_-]+$/.test(v)||v.length!==Math.ceil(n*8/6))throw Error('Invalid push key');const b=Buffer.from(v,'base64url');if(b.length!==n||b.toString('base64url')!==v)throw Error('Invalid push key');return b}
function exact(o,keys){return o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))}
function validate(s,now=Date.now()){
 if(!exact(s,['endpoint','expirationTime','keys'])||!exact(s.keys,['p256dh','auth'])||typeof s.endpoint!=='string'||s.endpoint.length>2048||/[\x00-\x20\x7f]/.test(s.endpoint))throw Error('Invalid subscription');
 let u;try{u=new URL(s.endpoint)}catch{throw Error('Invalid push endpoint')}
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash||u.search||!hosts.has(u.hostname)||u.pathname==='/'||u.href!==s.endpoint)throw Error('Push endpoint not supported');
 if(s.expirationTime!==null&&(!Number.isSafeInteger(s.expirationTime)||s.expirationTime<=now))throw Error('Expired subscription');
 const pub=b64(s.keys.p256dh,65);if(pub[0]!==4)throw Error('Invalid public key');try{crypto.ECDH.convertKey(pub,'prime256v1',undefined,undefined,'uncompressed')}catch{throw Error('Invalid public key')}
 b64(s.keys.auth,16);
 return {endpoint:s.endpoint,expirationTime:s.expirationTime,keys:{p256dh:s.keys.p256dh,auth:s.keys.auth}};
}
module.exports={validate};
