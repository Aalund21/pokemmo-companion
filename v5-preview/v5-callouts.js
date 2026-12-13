/* Reviewed local callouts. No automated publishing or game input. */
(function(root,factory){const A=factory(typeof module==='object'&&module.exports?require('./v5-events.js'):V5Events);if(typeof module==='object'&&module.exports)module.exports=A;else root.V5Callouts=A})(globalThis,function(E){
'use strict';
function plain(v,max){if(typeof v!=='string'||!v.trim()||v.length>max||/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(v))throw Error('Callout must be a short single-line label');return v.trim()}
function format(r,now=Date.now()){if(!E.TYPES.includes(r?.kind)||!E.REGIONS.includes(r.region))throw Error('Invalid report');if(r.endedAt||Number.isFinite(r.expiresAt)&&r.expiresAt<=now)throw Error('Ended or expired reports cannot be formatted as active callouts');const a=[r.kind+': '+plain(r.label,100),r.region+', '+plain(r.area,120)];if(r.channel!==null&&r.channel!==undefined){if(!Number.isInteger(r.channel)||r.channel<1||r.channel>999)throw Error('Invalid channel');a.push('CH '+r.channel)}else a.push('CH unknown');if(!Number.isFinite(r.observedAt)||r.observedAt<=0||r.observedAt>now)throw Error('Invalid observed timestamp');if(now-r.observedAt>30*60000)throw Error('Observation older than 30 minutes; review a fresh sighting before copying');a.push('Observed '+new Date(r.observedAt).toISOString().replace('T',' ').slice(0,16)+' UTC');if(Number.isFinite(r.expiresAt))a.push((r.expirySource==='directly-entered'?'Reported ends ':'Est. ends ')+new Date(r.expiresAt).toISOString().replace('T',' ').slice(0,16)+' UTC');else a.push('Expiry unknown');return a.join(' | ')}
function filter(rows,{kind='all',region='all',status='open'}={},now=Date.now()){return rows.filter(r=>(kind==='all'||r.kind===kind)&&(region==='all'||r.region===region)&&(status==='all'||status==='open'&&!r.endedAt&&!(Number.isFinite(r.expiresAt)&&r.expiresAt<=now)||status==='closed'&&(r.endedAt||Number.isFinite(r.expiresAt)&&r.expiresAt<=now))).sort((a,b)=>b.observedAt-a.observedAt)}
function share(r,now=Date.now()){format(r,now);if(r.expirySource==='directly-entered'&&r.expiresAt!=null)throw Error('Use copy text for a directly reported expiry; v1 export requires known spawn and duration');return validatePacket({format:'pokemmo-callout-v1',kind:r.kind,region:r.region,area:plain(r.area,120),label:plain(r.label,100),channel:r.channel??null,observedAt:r.observedAt,spawnAt:r.spawnAt??null,durationMinutes:r.durationMinutes??null,expiresAt:r.expiresAt??null},now)}
// Shared report input is a strict allowlist, never a personal profile or a raw log.
function validatePacket(v,now){
 const keys=['format','kind','region','area','label','channel','observedAt','spawnAt','durationMinutes','expiresAt'];
 if(!v||typeof v!=='object'||Array.isArray(v)||Object.keys(v).length!==keys.length||keys.some(k=>!Object.hasOwn(v,k))||v.format!=='pokemmo-callout-v1')throw Error('Invalid callout format');
 if(!Number.isSafeInteger(v.observedAt)||v.observedAt<=0||v.observedAt>now||v.spawnAt!==null&&(!Number.isSafeInteger(v.spawnAt)||v.spawnAt<=0)||v.channel!==null&&!Number.isInteger(v.channel)||v.durationMinutes!==null&&(!Number.isFinite(v.durationMinutes)||v.durationMinutes<1||v.durationMinutes>1440)||v.expiresAt!==null&&!Number.isSafeInteger(v.expiresAt))throw Error('Invalid callout values');
 const r=E.report({...v,area:plain(v.area,120),label:plain(v.label,100),confirmed:true},now);
 if(r.expiresAt!==v.expiresAt||r.spawnAt!==v.spawnAt||r.channel!==v.channel)throw Error('Inconsistent callout timing or channel');
 if(r.expiresAt!==null&&r.expiresAt<=now)throw Error('Report already expired');
 if(now-r.observedAt>30*60000)throw Error('Observation older than 30 minutes; do not publish as recent');
 return {...v,area:r.area,label:r.label};
}
function incoming(v,now=Date.now()){return validatePacket(v,now)}
function eventKey(r){const n=x=>x.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();return JSON.stringify([r.kind,r.region,n(r.area),n(r.label),r.channel,r.spawnAt===null?'observation':'spawn',r.spawnAt??r.observedAt]);}
return {format,filter,share,incoming,eventKey};
});
