/* Injected Web Push adapter. No credentials, dependency, external request or live runner supplied.
 * The supplied transport must enforce TLS, no redirects, bounded egress and timeouts before deployment. */
'use strict';
const validKey=k=>typeof k==='string'&&/^[0-9a-f]{64}$/.test(k);
const titles=new Set(['Check berry moisture','Check berry harvest','Check activity reset','Check battle eligibility','Check raid eligibility']);
function createPushAdapter(storage,transport,{clock=Date.now}={}){
 if(!storage||typeof storage.pushDestination!=='function'||typeof storage.invalidatePush!=='function'||typeof transport?.send!=='function')throw Error('Invalid push adapter configuration');
 return {async send(payload,{signal}={}){
 const now=clock();if(signal?.aborted)return {outcome:'transient'};
 if(!payload||typeof payload.deviceId!=='string'||!validKey(payload.key)||!titles.has(payload.title)||payload.body!=='Open the companion and verify in game.'||!Number.isSafeInteger(payload.expiresAt)||payload.expiresAt<=now)return {outcome:'permanent'};
 const destination=storage.pushDestination(payload.deviceId);if(!destination)return {outcome:'permanent'};
 const ttl=Math.min(3600,Math.floor((payload.expiresAt-now)/1000));if(ttl<1)return {outcome:'permanent'};
 const message=JSON.stringify({title:payload.title,body:payload.body,tag:payload.key,expiresAt:payload.expiresAt});
 let status;
 try{const response=await transport.send(destination.subscription,message,{ttl,signal});status=response?.statusCode}catch(e){status=e?.statusCode}
 if(status===404||status===410){storage.invalidatePush(payload.deviceId,destination.generation);return {outcome:'permanent'}}
 if(Number.isInteger(status)&&status>=200&&status<300)return {outcome:'accepted'};
 // Credential and configuration errors are not evidence that a subscription is invalid.
 if(status===400||status===413)return {outcome:'permanent'};
 return {outcome:'transient'};
 }};
}
module.exports={createPushAdapter};
