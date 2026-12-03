/* Reviewed local tile reports and a pure, server-side community confirmation policy.
 * No network, game access, private map export, or live ingestion. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-events.js'):V5Events);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5TileCallouts=a})(globalThis,function(E){
'use strict';
const valid=(v,n=120)=>typeof v==='string'&&v.trim().length>0&&v.length<=n&&!/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/.test(v);
const id=v=>typeof v==='string'&&/^[A-Za-z0-9:_-]{1,120}$/.test(v);
const clock=(v,now)=>{if(!Number.isSafeInteger(v)||v<=0||v>now)throw Error('Invalid observation time');return v};
function grid(g,p){
 if(!g||!Number.isInteger(g.cols)||!Number.isInteger(g.rows)||g.cols<1||g.rows<1||g.cols>200||g.rows>200||g.cols*g.rows>20000||!Number.isInteger(p?.col)||!Number.isInteger(p?.row)||p.col<0||p.row<0||p.col>=g.cols||p.row>=g.rows)throw Error('Choose an exact tile inside a reviewed grid');
 return {col:p.col,row:p.row};
}
function localReport(map,point,input,now=Date.now()){
 if(!map||!valid(map.id)||!valid(map.tileGrid?.revision)||input.confirmed!==true||!valid(input.label,100)||!id(input.id))throw Error('Confirm a sighting on a versioned local grid');
 const p=grid(map.tileGrid,point),r=E.report({...input,region:map.region,area:map.title},now);
 return {...r,id:input.id,tile:{mapId:map.id,revision:map.tileGrid.revision,floor:map.floor||'',...p},scope:'private-local'};
}
function canonical(report,binding,registry,now=Date.now()){
 if(!report||report.scope!=='private-local'||!binding||binding.reviewed!==true||binding.mapId!==report.tile?.mapId||binding.localRevision!==report.tile.revision)throw Error('Local map must be aligned to a reviewed canonical grid');
 const maps=registry.filter(x=>x.id===binding.gridId&&x.revision===binding.gridRevision&&x.approved===true);
 const m=maps[0];if(maps.length!==1||!id(m.id)||!id(m.revision)||!id(m.areaId)||m.region!==report.region||!valid(m.floor)||!Number.isInteger(binding.offsetCol)||!Number.isInteger(binding.offsetRow))throw Error('Canonical grid alignment is unresolved');
 const p=grid(m,{col:report.tile.col+binding.offsetCol,row:report.tile.row+binding.offsetRow});
 return publicReport({id:report.id,kind:report.kind,region:m.region,areaId:m.areaId,gridId:m.id,revision:m.revision,floor:m.floor,...p,label:report.label,channel:report.channel,observedAt:report.observedAt,expiresAt:report.expiresAt},registry,now);
}
function publicReport(r,registry,now=Date.now()){
 const fields=['id','kind','region','areaId','gridId','revision','floor','col','row','label','channel','observedAt','expiresAt'];
 if(!r||Object.keys(r).length!==fields.length||fields.some(k=>!Object.hasOwn(r,k))||!id(r.id)||!E.TYPES.includes(r.kind)||!E.REGIONS.includes(r.region)||!valid(r.label,100)||!Number.isInteger(r.channel)||r.channel<1||r.channel>999)throw Error('A shared sighting requires exact identity and known channel');
 const matches=registry.filter(x=>x.approved===true&&x.id===r.gridId&&x.revision===r.revision&&x.areaId===r.areaId&&x.region===r.region&&x.floor===r.floor);
 if(matches.length!==1)throw Error('Unknown canonical grid or revision');
 grid(matches[0],r);clock(r.observedAt,now);
 if(now-r.observedAt>30*60000||r.expiresAt!==null&&(!Number.isSafeInteger(r.expiresAt)||r.expiresAt<=now||r.expiresAt<r.observedAt))throw Error('Sighting stale or expired');
 return Object.fromEntries(fields.map(k=>[k,k==='label'?r[k].trim():r[k]]));
}
const locationKey=r=>JSON.stringify([r.kind,r.region,r.areaId,r.gridId,r.revision,r.floor,r.col,r.row,r.channel,r.label.normalize('NFKC').toLowerCase().replace(/\s+/g,' ')]);
const blank=()=>({groups:[],receipts:[]});
function submit(state,input,actor,registry,now=Date.now()){
 if(actor?.authenticated!==true||actor.botVerified!==true||!id(actor.subject))throw Error('Verified independent account required');
 const r=publicReport(input,registry,now),recent=state.receipts.filter(x=>now-x.at<86400000),subject=actor.subject,signature=JSON.stringify(r);
 const old=recent.find(x=>x.subject===subject&&x.id===r.id);
 if(old){if(old.signature!==signature)throw Error('Conflicting replay');return {state,groupId:old.groupId,replayed:true}}
 if(recent.filter(x=>x.subject===subject&&now-x.at<3600000).length>=10||recent.filter(x=>x.subject===subject).length>=40||recent.length>=10000)throw Error('Sighting rate limit reached');
 const key=locationKey(r),candidates=state.groups.filter(g=>g.key===key&&now-g.lastAt<=15*60000&&Math.abs(r.observedAt-g.firstAt)<=15*60000&&g.report.expiresAt!==null&&g.report.expiresAt>now);
 // Unknown expiry sightings can be independently confirmed by explicit group ID, not silently coalesced.
 const target=candidates.length===1?candidates[0]:null;
 if(!target&&state.groups.length>=5000)throw Error('Community group limit');
 const groupId=target?.id||'tile-'+(state.groups.length+1);
 const next=target?{...target,lastAt:Math.max(target.lastAt,r.observedAt),subjects:[...new Set([...target.subjects,subject])]}:{id:groupId,key,report:r,firstAt:r.observedAt,lastAt:r.observedAt,subjects:[subject],absent:[]};
 return {state:{groups:target?state.groups.map(g=>g===target?next:g):[...state.groups,next],receipts:[...recent,{subject,id:r.id,signature,at:now,groupId}]},groupId,replayed:false};
}
function confirm(state,groupId,input,actor,registry,now=Date.now()){
 if(actor?.authenticated!==true||actor.botVerified!==true||!id(actor.subject)||input.confirmed!==true||!['present','absent'].includes(input.result)||!id(input.id))throw Error('Independent reviewed confirmation required');
 const g=state.groups.find(x=>x.id===groupId);if(!g)throw Error('Unknown sighting');
 const at=clock(input.observedAt,now);if(at<g.firstAt||now-at>15*60000||now-g.lastAt>15*60000||g.report.expiresAt!==null&&g.report.expiresAt<=now)throw Error('Sighting needs a new observation');
 const expected=publicReport({...g.report,id:input.id,observedAt:at},registry,now);
 if(locationKey(input.location)!==locationKey(expected))throw Error('Confirm the same event, tile, revision and channel');
 const recent=state.receipts.filter(x=>now-x.at<86400000),subject=actor.subject,signature=JSON.stringify([groupId,input.result,at,locationKey(expected)]);
 const prior=recent.find(x=>x.subject===subject&&x.id===input.id);
 if(prior){if(prior.signature!==signature)throw Error('Conflicting replay');return state}
 if(recent.filter(x=>x.subject===subject&&now-x.at<3600000).length>=10||recent.filter(x=>x.subject===subject).length>=40||recent.length>=10000)throw Error('Confirmation rate limit reached');
 const n={...g,lastAt:input.result==='present'?Math.max(g.lastAt,at):g.lastAt,subjects:g.subjects.filter(x=>x!==subject),absent:g.absent.filter(x=>x!==subject)};
 (input.result==='present'?n.subjects:n.absent).push(subject);
 return {groups:state.groups.map(x=>x===g?n:x),receipts:[...recent,{subject,id:input.id,signature,at:now,groupId}]};
}
function summary(g,now=Date.now()){
 const stale=now-g.lastAt>15*60000||g.report.expiresAt!==null&&g.report.expiresAt<=now;
 return {id:g.id,report:g.report,confirmations:g.subjects.length,notFound:g.absent.length,status:stale?'stale':g.absent.length?'conflicting-observations':g.subjects.length>=2?'independently-reported':'single-report'};
}
// One source of truth for Callouts, Sightings and Rotating encounters.
function rotationRows(rows,now=Date.now()){
 return rows.filter(r=>r.scope==='private-local'&&Number.isSafeInteger(r.observedAt)&&r.observedAt<=now).slice().sort((a,b)=>b.observedAt-a.observedAt).map(r=>({report:r,status:r.endedAt?'ended':r.expiresAt!==null&&r.expiresAt<=now?'expired':now-r.observedAt>15*60000?'stale':r.expiresAt===null?'recent-sighting-expiry-unknown':'within-reported-window'}));
}
function chatText(r,now=Date.now()){
 const row=rotationRows([r],now)[0];
 if(!row||!['recent-sighting-expiry-unknown','within-reported-window'].includes(row.status)||!valid(r.label,100)||!valid(r.area)||!E.TYPES.includes(r.kind)||!E.REGIONS.includes(r.region)||r.tile.floor&&!valid(r.tile.floor))throw Error('Review a fresh sighting before copying');
 if(r.channel!==null&&(!Number.isInteger(r.channel)||r.channel<1||r.channel>999))throw Error('Invalid channel');
 // Private crop coordinates are not globally comparable. Use human-readable area/floor.
 return [r.kind+': '+r.label,r.region+' - '+r.area+(r.tile.floor?' ('+r.tile.floor+')':''),r.channel===null?'CH unknown':'CH '+r.channel,'Seen '+new Date(r.observedAt).toISOString().slice(11,16)+' UTC',r.expiresAt===null?'Expiry unknown':'Est. ends '+new Date(r.expiresAt).toISOString().slice(11,16)+' UTC'].join(' | ');
}
return {localReport,canonical,publicReport,locationKey,blank,submit,confirm,summary,rotationRows,chatText};
});
