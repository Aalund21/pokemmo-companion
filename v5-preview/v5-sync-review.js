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

// Breeding is a connected local ledger: never restore duplicate consumption or conflicting active reservations.
function auditBreeding(d,O){
 const issues=[],add=(code,count)=>{if(count)issues.push({code,count})},projects=d.savedBreedingPlansV5??[],eggs=d.eggHatchesV5??[],approvals=d.rareParentApprovalsV5??[];
 if(!Array.isArray(projects)||projects.length>20){add('Invalid breeding project collection',1);return issues}
 const map=recordMap(projects);if(!map){add('Invalid or duplicate breeding project IDs',1);return issues}
 let invalid=0,duplicateConsumption=0,duplicateOffspring=0,conflicts=0;const used=new Set(),offspring=new Set(),market=new Set(),valid=[];
 for(const p of projects){try{
  const progress=O.stepProgress(p),by=new Map(progress.rows.map(x=>[x.id,x])),ev=p.intermediateEvolutionsV5??[];
  if(!Number.isFinite(p.at)||p.at<=0||!Number.isFinite(p.cost)||p.cost<0||!Array.isArray(ev)||ev.length>p.steps||new Set(ev.map(e=>e.stepId)).size!==ev.length)throw Error('Invalid project');
  for(const e of ev){const r=by.get(e.stepId),log=r?.record;if(!r?.node.beforeReuseEvolution||!log?.matches||e.offspringId!==log.offspring.id||e.speciesId!==r.node.beforeReuseEvolution.to||!Number.isFinite(e.at)||e.at<log.at||!Number.isSafeInteger(e.cash)||e.cash<0)throw Error('Invalid evolution checkpoint')}
  for(const r of progress.rows){const l=r.record;if(!l)continue;
   if(typeof l.matches!=='boolean'||!Number.isFinite(l.at)||l.at<p.at||!Number.isSafeInteger(l.cash)||l.cash<0||!Array.isArray(l.parentIds)||l.parentIds.length!==2||new Set(l.parentIds).size!==2||l.parentIds.some(id=>typeof id!=='string'||!id)||typeof l.offspring?.id!=='string'||!l.offspring.id||l.parentIds.includes(l.offspring.id))throw Error('Invalid breeding history');
   r.parents.forEach((parent,i)=>{if(parent.kind==='owned'&&parent.id!==l.parentIds[i])throw Error('Changed owned parent identity');if(parent.kind==='step'){const dep=by.get(parent.id),e=ev.find(x=>x.stepId===parent.id);if(!dep?.record?.matches||dep.record.offspring.id!==l.parentIds[i]||dep.record.at>l.at||dep.node.beforeReuseEvolution&&(!e||e.at>l.at))throw Error('Invalid prerequisite history')}});
  }
  valid.push(p);
  for(const r of progress.rows){const l=r.record;if(!l)continue;if(offspring.has(l.offspring.id))duplicateOffspring++;offspring.add(l.offspring.id);for(const id of l.parentIds){if(used.has(id))duplicateConsumption++;used.add(id)}for(const parent of r.parents)if(parent.kind==='market'){if(market.has(parent.id))duplicateConsumption++;market.add(parent.id)}}
 }catch{invalid++}}
 const reserved=O.reservationIndex(valid);for(const [id,rows] of reserved.owned)if(rows.length>1||used.has(id))conflicts++;for(const [id,rows] of reserved.market)if(rows.length>1||market.has(id))conflicts++;
 add('Invalid breeding project history or evolution checkpoints',invalid);add('Duplicate recorded parent consumption',duplicateConsumption);add('Duplicate recorded offspring identities',duplicateOffspring);add('Conflicting breeding reservations',conflicts);
 if(!Array.isArray(eggs)||eggs.length>50||!recordMap(eggs))add('Invalid or duplicate egg tracker identities',1);
 else {const slots=new Set(),links=new Set();let bad=0,dups=0,missing=0;
 for(const e of eggs){if(!Number.isFinite(e.start)||e.start<=0||!Number.isFinite(e.minutes)||e.minutes<=0||e.minutes>10080||e.slot!==undefined&&(!Number.isInteger(e.slot)||e.slot<1||e.slot>58)||e.collectedAt&&!e.hatchedAt){bad++;continue}
 if(e.slot&&!e.collectedAt){if(slots.has(e.slot))dups++;slots.add(e.slot)}
 if(e.projectId&&!e.hatchedAt){const p=map.get(e.projectId),key=JSON.stringify([e.projectId,e.stepId]);if(links.has(key))dups++;links.add(key);try{if(!p||!O.projectSteps(p).some(x=>x.id===e.stepId))missing++}catch{missing++}}
 }add('Invalid egg tracker timing or slot',bad);add('Duplicate occupied incubator or active egg link',dups);add('Active egg links without matching breeding step',missing)}
 if(!Array.isArray(approvals)||approvals.length>100||!recordMap(approvals)||approvals.some(a=>!['alpha','shiny','combined'].includes(a.mode)||typeof a.fingerprint!=='string'||typeof a.ot!=='boolean'))add('Invalid rare parent approval records',1);
 return issues;
}
function auditMerge(payload){
 P.validate(payload);const issues=[],add=(code,count)=>{if(count)issues.push({code,count})},v=payload.profile.v4||{},d=v.drafts||{},plot=d.plotReviewV5;
 if(d.recordedMapReviewsV5!==undefined){try{(typeof module!=='undefined'&&module.exports?require('./v5-atlas.js'):V5Atlas).validateReviewDecisions(d.recordedMapReviewsV5)}catch{add('Invalid or duplicate recorded map review decisions',1)}}
 issues.push(...auditBreeding(d,typeof module!=='undefined'&&module.exports?require('./v5-optimizer.js'):V5Optimizer));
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
// Backup age is not evidence of eligible game time. Freeze running estimates at the backup boundary.
function prepareBreedingRestore(payload,now=Date.now()){
 P.validate(payload);if(!Number.isFinite(now)||now<=0)throw Error('Invalid restore time');
 const next=clone(payload),d=next.profile.v4?.drafts;if(!d)return next;
 const exported=Date.parse(next.createdAt);
 if(!Number.isFinite(exported)||exported>now)throw Error('Backup timestamp is in the future; check device clocks');
 if(Array.isArray(d.eggHatchesV5)){
  d.eggHatchesV5=d.eggHatchesV5.map(e=>{
   if(e.hatchedAt||e.pausedAt)return e;
   const freeze=Math.max(e.start,e.observationV5?.at??e.start,exported);
   if(freeze>now)throw Error('Egg timer checkpoint is in the future; review backup');
   return {...e,pausedAt:freeze,pauseReason:'restore-review',restoredAtV5:now};
  });
 }
 if(d.incubationSettingsV5||d.eggHatchesV5?.length)d.incubationSettingsV5={...(d.incubationSettingsV5||{}),state:'uncertain'};
 if(Array.isArray(d.rareParentApprovalsV5))d.rareParentApprovalsV5=d.rareParentApprovalsV5.map(a=>({...a,restoreReviewRequired:true}));
 if(d.optimizerV5)d.optimizerV5={...d.optimizerV5,recoveryPendingV5:true};
 return next;
}
function restorePreflight(payload){
 P.validate(payload);const v=payload.profile.v4||{},issues=auditMerge(payload),add=(code,count)=>{if(count)issues.push({code,count})};
 add('Invalid Pokédex flag records',Object.values(payload.profile.dex).filter(x=>!x||typeof x!=='object'||Array.isArray(x)).length);
 add('Legacy crop records missing watering schedule',(v.crops||[]).filter(x=>!x||!Array.isArray(x.water)||x.water.some(h=>!Number.isFinite(h)||h<0)||x.watered!==undefined&&!Array.isArray(x.watered)).length);
 const shotRows=v.recognitionV5?.screenshots,shotLinks=v.drafts?.screenshotMapLinksV5,advisories=[];if(shotRows!==undefined&&!Array.isArray(shotRows))add('Invalid screenshot review collection',1);if(shotLinks!==undefined&&!Array.isArray(shotLinks))add('Invalid screenshot map link collection',1);
 const shots=Array.isArray(shotRows)?shotRows:[],links=Array.isArray(shotLinks)?shotLinks:[],shotKeys=new Set();let invalid=0;for(const x of shots){if(!x||typeof x.key!=='string'||!x.key||shotKeys.has(x.key)||x.method!=='Manually reviewed still screenshot')invalid++;else shotKeys.add(x.key)}add('Invalid or duplicate screenshot review identities',invalid);const linkKeys=new Set();invalid=0;for(const x of links){if(!x||typeof x.reviewKey!=='string'||!x.reviewKey||typeof x.mapId!=='string'||!x.mapId||linkKeys.has(x.reviewKey))invalid++;else linkKeys.add(x.reviewKey)}add('Invalid or duplicate screenshot map link identities',invalid);if(links.length)advisories.push({code:'Screenshot map links require matching atlas restore after profile restore',count:links.length});const missing=links.filter(x=>x&&!shotKeys.has(x.reviewKey)).length;if(missing)advisories.push({code:'Screenshot links missing source review; retained for resolution',count:missing});
 const activeEggs=(Array.isArray(v.drafts?.eggHatchesV5)?v.drafts.eggHatchesV5:[]).filter(e=>e&&!e.hatchedAt&&!e.pausedAt).length;
 if(activeEggs)advisories.push({code:'Running incubation estimates will pause at backup time; reconcile in-game remaining time before manually resuming',count:activeEggs});
 const approvals=Array.isArray(v.drafts?.rareParentApprovalsV5)?v.drafts.rareParentApprovalsV5.length:0;
 if(approvals)advisories.push({code:'Rare parent approvals retained for review, not active permission on the restored device',count:approvals});
 const mapReviews=Array.isArray(v.drafts?.recordedMapReviewsV5)?v.drafts.recordedMapReviewsV5.length:0;
 if(mapReviews)advisories.push({code:'Map review notes are retained; matching private atlas imagery must be restored separately before map-specific evidence can be evaluated',count:mapReviews});
 const counts={mapReviews,breedingProjects:Array.isArray(v.drafts?.savedBreedingPlansV5)?v.drafts.savedBreedingPlansV5.length:0,eggTrackers:Array.isArray(v.drafts?.eggHatchesV5)?v.drafts.eggHatchesV5.length:0,rareApprovals:Array.isArray(v.drafts?.rareParentApprovalsV5)?v.drafts.rareParentApprovalsV5.length:0,screenshots:shots.length,screenshotMapLinks:links.length,storyChecks:Object.values(payload.profile.checks).filter(Boolean).length,dexEntries:Object.keys(payload.profile.dex).length,tasks:(v.tasks||[]).length,legacyCrops:(v.crops||[]).length,careBatches:Array.isArray(v.farmCareV5)?v.farmCareV5.length:0,owned:payload.official.owned?.data.records.length??0,encounterSnapshot:Object.hasOwn(payload.official,'encounters')};
 return {trainer:payload.trainer,createdAt:payload.createdAt,counts,issues,advisories};
}
return {prepareBreedingRestore,auditBreeding,fingerprint,compare,plan,mergeSections,buildMerge,recordMergeSections,buildRecordMerge,auditMerge,restorePreflight};
})(typeof module!=='undefined'&&module.exports?require('./v5-portable.js'):V5Portable);
if(typeof module!=='undefined'&&module.exports)module.exports=V5SyncReview;
