/* Local-only synchronization comparison and conflict planning. No network, secrets or writes. */
const V5SyncReview=(function(P){
'use strict';
const validDigest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
function canonical(x){if(x===null||typeof x!=='object')return JSON.stringify(x);if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}'}
async function digest(x,c=globalThis.crypto){P.guard(x);if(!c?.subtle)throw Error('Secure context required');const data=new TextEncoder().encode(canonical(x));if(data.length>P.maxBytes)throw Error('Comparison exceeds backup limit');return Array.from(new Uint8Array(await c.subtle.digest('SHA-256',data)),b=>b.toString(16).padStart(2,'0')).join('')}
async function fingerprint(p,c){P.validate(p);return digest({trainer:p.trainer,profile:p.profile,official:p.official},c)}
async function compare(local,remote,c){P.validate(local);P.validate(remote);if(local.trainer!==remote.trainer)throw Error('Compare matching trainer identities only');const sections=[];for(const k of [...new Set([...Object.keys(local.profile),...Object.keys(remote.profile)])].sort()){if(k==='v4'){if(Object.hasOwn(local.profile,k)!==Object.hasOwn(remote.profile,k))sections.push(['profile.v4 (presence)',Object.hasOwn(local.profile,k)?true:undefined,Object.hasOwn(remote.profile,k)?true:undefined]);const a=local.profile.v4||{},b=remote.profile.v4||{};for(const j of [...new Set([...Object.keys(a),...Object.keys(b)])].sort())sections.push(['profile.v4.'+j,a[j],b[j]])}else sections.push(['profile.'+k,local.profile[k],remote.profile[k]])}for(const k of ['owned','encounters'])sections.push(['official.'+k,local.official[k],remote.official[k]]);const rows=[];for(const [section,a,b] of sections){const status=a===undefined?(b===undefined?'unchanged':'remote only'):b===undefined?'local only':await digest(a,c)===await digest(b,c)?'unchanged':'different';rows.push({section,status})}return {same:await fingerprint(local,c)===await fingerprint(remote,c),rows}}
function plan({baseline=null,local,remoteVersion,remote,remoteDeleted=false}){if(!validDigest(local)||!Number.isSafeInteger(remoteVersion)||remoteVersion<0||typeof remoteDeleted!=='boolean'||(remote===null?!((remoteVersion===0&&!remoteDeleted)||(remoteVersion>0&&remoteDeleted)):!validDigest(remote)||remoteVersion===0||remoteDeleted))throw Error('Invalid sync comparison');if(baseline!==null&&(!Number.isSafeInteger(baseline.version)||baseline.version<1||baseline.version>remoteVersion||!validDigest(baseline.digest)))throw Error('Invalid baseline');if(baseline&&baseline.version===remoteVersion&&baseline.digest!==remote)throw Error('Remote version integrity mismatch');if(remote===local)return 'matching';if(remoteDeleted)return 'review-deletion';if(remoteVersion===0)return 'initial-upload-review';if(!baseline)return 'review-first-sync';if(local===baseline.digest)return 'review-remote-update';if(remote===baseline.digest)return 'review-local-update';return 'review-conflict'}

// Section-level choices only. Never infer array identity, merge counters, or resurrect deleted records.
function mergeInputs(local,remote,baseline){for(const p of [local,remote,...(baseline===null?[]:[baseline])]){P.validate(p);if(p.trainer!==local.trainer)throw Error('Merge matching trainer identities only');if(Object.keys(p).some(k=>!['format','version','trainer','createdAt','profile','official'].includes(k)))throw Error('Unsupported backup fields; retain the original files')} }
const clone=x=>JSON.parse(JSON.stringify(x));
const equal=(a,b)=>a===undefined||b===undefined?a===b:canonical(a)===canonical(b);
function mergeSections(local,remote,baseline=null){
 mergeInputs(local,remote,baseline);
 const profiles=[local.profile,remote.profile,...(baseline?[baseline.profile]:[])],paths=[];
 for(const k of [...new Set(profiles.flatMap(p=>Object.keys(p)))].sort()){
 if(k==='v4'&&profiles.every(p=>Object.hasOwn(p,'v4'))){for(const j of [...new Set(profiles.flatMap(p=>Object.keys(p.v4)))].sort())paths.push(['profile','v4',j]);}
 else paths.push(['profile',k]);
 }
 for(const k of ['owned','encounters'])paths.push(['official',k]);
 if(paths.length>1000)throw Error('Too many profile sections for review');
 const get=(p,path)=>path.reduce((x,k)=>x!==undefined&&Object.hasOwn(x,k)?x[k]:undefined,p);
 return paths.map(path=>{const l=get(local,path),r=get(remote,path),b=baseline===null?undefined:get(baseline,path),same=equal(l,r),status=same?'unchanged':l===undefined?'remote only':r===undefined?'local only':'different';let suggestion=null;if(!same&&baseline!==null){if(equal(l,b))suggestion='remote';else if(equal(r,b))suggestion='local'}return {id:JSON.stringify(path),path,label:path.join(' / '),status,suggestion,localPresent:l!==undefined,remotePresent:r!==undefined};});
}
function buildMerge(local,remote,choices,{baseline=null,confirmed=false,now=Date.now()}={}){
 if(confirmed!==true||!Array.isArray(choices)||!Number.isSafeInteger(now))throw Error('Explicitly confirm all differing section choices');
 const rows=mergeSections(local,remote,baseline),different=rows.filter(r=>r.status!=='unchanged'),map=new Map();
 for(const c of choices){if(!c||typeof c.id!=='string'||!['local','remote'].includes(c.side)||map.has(c.id)||Object.keys(c).length!==2)throw Error('Invalid or duplicate section choice');map.set(c.id,c.side)}
 if(map.size!==different.length||different.some(r=>!map.has(r.id)))throw Error('Choose a copy for every differing section');
 const result={format:local.format,version:local.version,trainer:local.trainer,createdAt:new Date(now).toISOString(),profile:{},official:{}};
 for(const row of rows){const src=map.get(row.id)==='remote'?remote:local;let val=src,parent=result;for(const k of row.path.slice(0,-1)){val=Object.hasOwn(val,k)?val[k]:undefined;if(val===undefined)break;if(!Object.hasOwn(parent,k))parent[k]={};parent=parent[k]}const k=row.path.at(-1);if(val!==undefined&&Object.hasOwn(val,k))parent[k]=clone(val[k]);}
 // A present but empty v4 is meaningful, including when both copies have no child keys.
 if(!Object.hasOwn(result.profile,'v4')&&Object.hasOwn(local.profile,'v4')&&Object.hasOwn(remote.profile,'v4')&&rows.every(r=>r.path.length!==2||r.path[1]!=='v4'))result.profile.v4={};
 P.validate(result);if(new TextEncoder().encode(JSON.stringify(result)).length>P.maxBytes)throw Error('Merged backup exceeds limit');return result;
}

const recordPaths=new Set(['["profile","v4","tasks"]','["profile","v4","crops"]','["profile","v4","farmCareV5"]']);
const getPath=(p,path)=>path.reduce((x,k)=>x!==undefined&&Object.hasOwn(x,k)?x[k]:undefined,p);
function recordMap(rows){if(!Array.isArray(rows)||rows.length>2000)return null;const m=new Map();for(const r of rows){if(!r||typeof r!=='object'||Array.isArray(r)||typeof r.id!=='string'||!r.id.trim()||r.id.length>100||/[\x00-\x1f\x7f]/.test(r.id)||m.has(r.id))return null;m.set(r.id,r)}return m}
function detailedPlan(local,remote,baseline=null){
 const sections=mergeSections(local,remote,baseline),rows=[],splits=[];
 for(const s of sections){
 const a=recordPaths.has(s.id)&&s.status!=='unchanged'?recordMap(getPath(local,s.path)):null,b=a?recordMap(getPath(remote,s.path)):null,c=b&&baseline?recordMap(getPath(baseline,s.path)):null;
 if(!a||!b||baseline&&!c){rows.push(s);continue}
 const ids=[...new Set([...a.keys(),...b.keys()])];if(ids.length>2000)throw Error('Too many records for individual review');
 const children=ids.map(id=>{const l=a.get(id),r=b.get(id),old=c?.get(id),same=equal(l,r);return {id:JSON.stringify([...s.path,'record',id]),path:s.path,recordId:id,label:s.label+' / '+String(l?.name??r?.name??id).slice(0,120)+' ['+id+']',status:same?'unchanged':l===undefined?'remote only':r===undefined?'local only':'different',suggestion:!same&&baseline?(equal(l,old)?'remote':equal(r,old)?'local':null):null,localPresent:l!==undefined,remotePresent:r!==undefined}});
 // Even if record content is identical, splitting preserves local ordering and appends remote-only IDs.
 splits.push({section:s,children,a,b});rows.push(...children);
 }
 if(rows.length>5000)throw Error('Too many sections or records for review');return {rows,splits,sections};
}
function recordMergeSections(local,remote,baseline=null){return detailedPlan(local,remote,baseline).rows}
function buildRecordMerge(local,remote,choices,{baseline=null,confirmed=false,now=Date.now()}={}){
 if(confirmed!==true||!Array.isArray(choices))throw Error('Confirm all record and section choices');
 const p=detailedPlan(local,remote,baseline),different=p.rows.filter(r=>r.status!=='unchanged'),map=new Map();
 for(const c of choices){if(!c||Object.keys(c).length!==2||typeof c.id!=='string'||!['local','remote'].includes(c.side)||map.has(c.id))throw Error('Invalid or duplicate choice');map.set(c.id,c.side)}
 if(map.size!==different.length||different.some(r=>!map.has(r.id)))throw Error('Choose a copy for every differing record or section');
 const splitIds=new Set(p.splits.map(x=>x.section.id)),result=buildMerge(local,remote,p.sections.filter(s=>s.status!=='unchanged').map(s=>({id:s.id,side:splitIds.has(s.id)?'local':map.get(s.id)})),{baseline,confirmed:true,now});
 for(const s of p.splits){const records=[];for(const r of s.children){const v=(map.get(r.id)==='remote'?s.b:s.a).get(r.recordId);if(v!==undefined)records.push(clone(v))}let parent=result;for(const k of s.section.path.slice(0,-1))parent=parent[k];parent[s.section.path.at(-1)]=records}
 P.validate(result);if(new TextEncoder().encode(JSON.stringify(result)).length>P.maxBytes)throw Error('Merged backup exceeds limit');return result;
}

function auditMerge(payload){
 P.validate(payload);const issues=[],add=(code,count)=>{if(count)issues.push({code,count})},v=payload.profile.v4||{},d=v.drafts||{},plot=d.plotReviewV5;
 for(const k of ['tasks','crops','farmCareV5'])if(v[k]!==undefined&&recordMap(v[k])===null)add('Invalid or duplicate '+k+' record IDs',1);
 if(plot!==undefined){
 if(!plot||typeof plot!=='object'||Array.isArray(plot)||!Array.isArray(plot.plots)||!Array.isArray(plot.observations)){add('Invalid plot review collections',1);return issues}
 const plots=recordMap(plot.plots);if(!plots){add('Invalid or duplicate plot IDs',1);return issues}
 const obs=plot.observations,cycle=x=>JSON.stringify([x?.plotId,x?.cycle]),known=new Set(obs.filter(x=>x&&plots.has(x.plotId)&&typeof x.cycle==='string'&&['Planted','Growing','Mature'].includes(x.stage)).map(cycle));
 add('Plot observations without registered plots',obs.filter(x=>!x||!plots.has(x.plotId)).length);
 const harvests=d.harvestReviewsV5??[];if(!Array.isArray(harvests)){add('Invalid harvest review collection',1);return issues}
 const hkeys=new Set(harvests.filter(x=>x&&typeof x.session==='string'&&typeof x.event==='string').map(x=>JSON.stringify([x.session,x.event])));
 const closed=new Set(),used=new Set();
 for(const k of ['links','losses','care','completeCare']){
 const rows=plot[k]??[];if(!Array.isArray(rows)){add('Invalid plot '+k+' collection',1);continue}
 add('Plot '+k+' without registered plot or observed planting cycle',rows.filter(x=>!x||!plots.has(x.plotId)||!known.has(cycle(x))).length);
 if(k==='links')add('Harvest links without matching reviewed harvest',rows.filter(x=>!hkeys.has(x?.harvestKey)).length);
 if(k==='links'||k==='losses'){let duplicates=0;for(const x of rows){const c=cycle(x);if(closed.has(c))duplicates++;closed.add(c);if(k==='links'){if(used.has(x?.harvestKey))duplicates++;used.add(x?.harvestKey)}}add('Conflicting or duplicate closed plot cycles/harvest links',duplicates)}
 }
 }
 return issues;
}
function restorePreflight(payload){
 P.validate(payload);const v=payload.profile.v4||{},issues=auditMerge(payload),add=(code,count)=>{if(count)issues.push({code,count})};
 add('Invalid Pokédex flag records',Object.values(payload.profile.dex).filter(x=>!x||typeof x!=='object'||Array.isArray(x)).length);
 add('Legacy crop records missing watering schedule',(v.crops||[]).filter(x=>!x||!Array.isArray(x.water)||x.water.some(h=>!Number.isFinite(h)||h<0)||x.watered!==undefined&&!Array.isArray(x.watered)).length);
 const shotRows=v.recognitionV5?.screenshots,shotLinks=v.drafts?.screenshotMapLinksV5,advisories=[];if(shotRows!==undefined&&!Array.isArray(shotRows))add('Invalid screenshot review collection',1);if(shotLinks!==undefined&&!Array.isArray(shotLinks))add('Invalid screenshot map link collection',1);
 const shots=Array.isArray(shotRows)?shotRows:[],links=Array.isArray(shotLinks)?shotLinks:[],shotKeys=new Set();let invalid=0;for(const x of shots){if(!x||typeof x.key!=='string'||!x.key||shotKeys.has(x.key)||x.method!=='Manually reviewed still screenshot')invalid++;else shotKeys.add(x.key)}add('Invalid or duplicate screenshot review identities',invalid);const linkKeys=new Set();invalid=0;for(const x of links){if(!x||typeof x.reviewKey!=='string'||!x.reviewKey||typeof x.mapId!=='string'||!x.mapId||linkKeys.has(x.reviewKey))invalid++;else linkKeys.add(x.reviewKey)}add('Invalid or duplicate screenshot map link identities',invalid);if(links.length)advisories.push({code:'Screenshot map links require matching atlas restore after profile restore',count:links.length});const missing=links.filter(x=>x&&!shotKeys.has(x.reviewKey)).length;if(missing)advisories.push({code:'Screenshot links missing source review; retained for resolution',count:missing});
 const counts={screenshots:shots.length,screenshotMapLinks:links.length,storyChecks:Object.values(payload.profile.checks).filter(Boolean).length,dexEntries:Object.keys(payload.profile.dex).length,tasks:(v.tasks||[]).length,legacyCrops:(v.crops||[]).length,careBatches:Array.isArray(v.farmCareV5)?v.farmCareV5.length:0,owned:payload.official.owned?.data.records.length??0,encounterSnapshot:Object.hasOwn(payload.official,'encounters')};
 return {trainer:payload.trainer,createdAt:payload.createdAt,counts,issues,advisories};
}
return {fingerprint,compare,plan,mergeSections,buildMerge,recordMergeSections,buildRecordMerge,auditMerge,restorePreflight};
})(typeof module!=='undefined'&&module.exports?require('./v5-portable.js'):V5Portable);
if(typeof module!=='undefined'&&module.exports)module.exports=V5SyncReview;
