/* Pure notification eligibility planner. No delivery, network, timer or background process. */
'use strict';
const E=require('./v5-events.js');
const MIN=60000;
function communityEligibility(r,prefs,now=Date.now()){
 if(!prefs||prefs.enabled!==true)return {eligible:false,reason:'disabled'};
 if(!r||typeof r.eventId!=='string'||!/^[0-9a-f]{64}$/.test(r.eventId)||!E.TYPES.includes(r.kind)||!E.REGIONS.includes(r.region)||!Number.isSafeInteger(now)||!Number.isSafeInteger(r.observedAt)||r.observedAt<=0||r.observedAt>now||!Number.isSafeInteger(r.reportCount)||r.reportCount<1||!Array.isArray(r.flags)||r.flags.some(f=>!f||!Number.isInteger(f.count)||f.count<1))return {eligible:false,reason:'invalid report'};
 if(!Array.isArray(prefs.kinds)||!prefs.kinds.includes(r.kind)||!Array.isArray(prefs.regions)||!prefs.regions.includes(r.region))return {eligible:false,reason:'not subscribed'};
 if(now-r.observedAt>5*MIN)return {eligible:false,reason:'observation too old for alert'};
 if(r.reportCount<2)return {eligible:false,reason:'insufficient corroboration'};
 if(r.flags.length)return {eligible:false,reason:'disputed sighting'};
 if(r.expiryDisagreement!==false||!Number.isSafeInteger(r.expiresAt)||r.expiresAt-now<2*MIN)return {eligible:false,reason:'unknown or imminent expiry'};
 return {eligible:true,reason:'recent corroborated report; not verified',key:'community:'+r.eventId,expiresAt:Math.min(r.expiresAt-2*MIN,r.observedAt+5*MIN)};
}
function planCommunity(rows,prefs,delivered=[],now=Date.now()){
 if(!Array.isArray(rows)||rows.length>200||!Array.isArray(delivered)||delivered.length>10000)throw Error('Invalid notification planner input');
 const seen=new Set(delivered),out=[];for(const r of rows){const e=communityEligibility(r,prefs,now);if(!e.eligible||seen.has(e.key))continue;seen.add(e.key);out.push({key:e.key,kind:r.kind,region:r.region,expiresAt:e.expiresAt,reason:e.reason})}return out;
}
module.exports={communityEligibility,planCommunity};
