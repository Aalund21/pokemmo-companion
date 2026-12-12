/* Private atlas bundle; validates geometry and remaps map identities on restore. */
const V5AtlasBackup=(function(){
'use strict';
const text=(v,max,required=false)=>{if(typeof v!=='string'||v.length>max||required&&!v.trim())throw Error('Invalid atlas text');return v};
const id=v=>text(v,160,true),types=['image/png','image/jpeg','image/webp'];
function validatePrivateCrop(m,T){
 const z=m.privateCrop;if(z===undefined)return;
 const sha=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),ints=a=>Array.isArray(a)&&a.every(Number.isSafeInteger);
 if(!z||!sha(z.sourceSha)||!sha(z.sha256)||!ints(z.bounds)||z.bounds.length!==4||z.bounds[0]<0||z.bounds[1]<0||z.bounds[2]!==m.width||z.bounds[3]!==m.height||!Number.isSafeInteger(z.size)||z.size<2||z.size>128||z.cols*z.size!==m.width||z.rows*z.size!==m.height||m.mime!=='image/png'||m.visualReference!==undefined)throw Error('Invalid private crop geometry');
 if(z.sourceFloor!==undefined){text(z.sourceFloor,120);if(m.floor!==((z.sourceFloor.slice(0,90)+' · cropped section').trim()))throw Error('Invalid cropped floor identity')}
 T.create(z.cols,z.rows);id(z.revision);text(z.key,2000,true);
 let k,src;try{k=JSON.parse(z.key);src=JSON.parse(k[0])}catch{throw Error('Invalid private crop source identity')}
 if(!Array.isArray(src)||src.length!==7||src[0]!==m.region||src[1]!==m.title||typeof src[2]!=='string'||!ints(src.slice(3))||src[3]<1||src[4]<1||z.bounds[0]+m.width>src[5]||z.bounds[1]+m.height>src[6]||JSON.stringify([JSON.stringify(src),z.sourceSha,...z.bounds,z.cols,z.rows,z.size])!==z.key)throw Error('Invalid private crop source identity');
}
function validate(bundle,T,A){
 if(!bundle||bundle.format!=='pokemmo-v5-atlas'||bundle.version!==1||!Number.isFinite(Date.parse(bundle.createdAt))||!Array.isArray(bundle.maps)||!bundle.maps.length||bundle.maps.length>A.atlasLimits.maps||!Array.isArray(bundle.links)||bundle.links.length>1000)throw Error('Invalid atlas bundle');
 const seen=new Set(),checkpointKeys=new Set();let encoded=0,tiles=0;for(const m of bundle.maps){id(m.id);if(seen.has(m.id))throw Error('Duplicate map identity');seen.add(m.id);text(m.title,120,true);if(!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(m.region))throw Error('Invalid map region');text(m.floor,120);text(m.source,500);if(!Number.isInteger(m.width)||!Number.isInteger(m.height)||m.width<1||m.height<1||m.width*m.height>40000000||!types.includes(m.mime)||typeof m.image!=='string'||!m.image.length||m.image.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(m.image))throw Error('Invalid map image metadata');encoded+=m.image.length;if(encoded>14*1024*1024)throw Error('Atlas images exceed bundle limit');
 if(!Array.isArray(m.markers)||m.markers.length>1000||!Array.isArray(m.path)||m.path.length>500)throw Error('Invalid annotations');for(const x of m.markers){A.marker(x,x.kind,x.label);A.validateVisualLandmark(m,x,T);A.validatePrivateLandmark(m,x,T);if(x.sightingId!==undefined){if(typeof x.sightingId==='string'&&x.sightingId.startsWith('dashboard-report:'))text(x.sightingId,1017,true);else id(x.sightingId);}if(x.videoEvidence!==undefined){const v=x.videoEvidence;if(!v||!['item','landmark'].includes(v.kind)||!Number.isFinite(v.seconds)||v.seconds<0||!Array.isArray(v.crop)||v.crop.length!==4||v.crop.some(n=>!Number.isFinite(n)||n<0||n>1)||v.crop[2]<.02||v.crop[3]<.02||v.crop[0]+v.crop[2]>1.00000001||v.crop[1]+v.crop[3]>1.00000001)throw Error('Invalid marker video evidence');text(v.key,500,true);text(v.sessionId,120,true);text(v.identity,200,true);if(v.revision!=null)id(v.revision)}if(x.candidateObjective!==undefined){const z=x.candidateObjective;if(!z||!Number.isInteger(z.markIndex)||z.markIndex<0||z.markIndex>399||!Number.isInteger(z.col)||!Number.isInteger(z.row)||z.col<0||z.row<0||!T.types.includes(z.terrain))throw Error('Invalid candidate objective evidence');id(z.revision);id(z.surfaceId);text(z.key,500,true)}if(x.routeCheckpoint!==undefined){text(x.routeCheckpoint,500,true);let k;try{k=JSON.parse(x.routeCheckpoint)}catch{throw Error('Invalid checkpoint link')}if(!Array.isArray(k)||k.length!==3||!k.every(v=>typeof v==='string'&&v.length>0&&v.length<=160)||!['items','trainers'].includes(k[1])||JSON.stringify(k)!==x.routeCheckpoint)throw Error('Invalid checkpoint link');if(checkpointKeys.has(x.routeCheckpoint))throw Error('Duplicate checkpoint link');checkpointKeys.add(x.routeCheckpoint)}for(const k of ['collected','required'])if(x[k]!==undefined&&typeof x[k]!=='boolean')throw Error('Invalid marker flags')}A.path(m.path);
 A.validateReconstruction(m);A.validateCandidateMap(m);A.validateVisualReference(m);A.validateVisualCalibration(m,T);validatePrivateCrop(m,T);A.validatePrivateTerrainEvidence(m,T);if(m.tileGrid){T.validate(m.tileGrid);tiles+=m.tileGrid.cells.length;if(tiles>A.atlasLimits.tiles)throw Error('Atlas exceeds storage tile limit')}
 for(const [key,limit] of [['encounterZones',1000],['plotLinks',1000]]){const rows=m[key]||[];if(!Array.isArray(rows)||rows.length>limit||rows.length&&!m.tileGrid)throw Error('Invalid '+key);for(const z of rows){const g=m.tileGrid,inside=(c,r)=>Number.isInteger(c)&&Number.isInteger(r)&&c>=0&&r>=0&&c<g.cols&&r<g.rows;if(!inside(z.accessCol,z.accessRow))throw Error('Invalid interaction tile');if(z.revision!==null&&z.revision!==undefined)id(z.revision);if(key==='plotLinks'){id(z.plotId);if(!inside(z.col,z.row)||Math.abs(z.col-z.accessCol)+Math.abs(z.row-z.accessRow)!==1)throw Error('Invalid plot geometry')}else{ text(z.key,500,true);text(z.label,100,true);if(!inside(z.left,z.top)||!inside(z.right,z.bottom)||z.left>z.right||z.top>z.bottom)throw Error('Invalid encounter zone')}}}
 }
 for(const l of bundle.links){if(!T.recordedWindowShape(l))throw Error('Invalid recorded passage provenance');for(const x of [l.from,l.to]){id(x.mapId);if(!Number.isInteger(x.col)||!Number.isInteger(x.row))throw Error('Invalid portal coordinate');text(x.kind,40,true);text(x.label,120,true);if(x.revision!=null)id(x.revision)}if(!Array.isArray(l.requires)||l.requires.length>20||l.requires.some(x=>typeof x!=='string'||!x.trim()||x.length>80))throw Error('Invalid connection requirements');if(l.passage!==undefined){const p=l.passage;if(!p||l.section||l.kind||!T.passageTypes.includes(p.type)||p.stateIndependent!==true||!Number.isFinite(p.first)||!Number.isFinite(p.last)||p.first<0||p.last<=p.first||p.last>86400||p.last-p.first>300)throw Error('Invalid reviewed passage');text(p.source,150,true);text(p.note,500,true);if(p.place!==undefined)text(p.place,120,true);if(p.recordingKey!==undefined){text(p.recordingKey,2500,true);let k;try{k=JSON.parse(p.recordingKey)}catch{throw Error('Invalid recording transition key')}if(!Array.isArray(k)||k.length!==3||k[0]!==p.source||!k.every((x,i)=>typeof x==='string'&&x.trim()&&x.length<=(i===0?120:500))||JSON.stringify(k)!==p.recordingKey)throw Error('Invalid recording transition key')}}if(l.section!==undefined){const s=l.section;if(!s||l.kind||l.routeReference||l.requires.length||!Number.isInteger(s.dx)||!Number.isInteger(s.dy)||s.dx!==l.from.col-l.to.col||s.dy!==l.from.row-l.to.row)throw Error('Invalid section bridge');text(s.note,500,true)}if(l.routeReference!==undefined){if(l.kind||!l.routeReference||typeof l.routeReference!=='object')throw Error('Invalid route reference confirmation');text(l.routeReference.key,2000,true);text(l.routeReference.note,500,true);let k;try{k=JSON.parse(l.routeReference.key)}catch{throw Error('Invalid route reference key')}if(!Array.isArray(k)||k.length!==6||!k.slice(0,4).every(x=>typeof x==='string')||k[4]!==null&&(!Array.isArray(k[4])||!k[4].every(x=>typeof x==='string'))||k[5]!==null&&typeof k[5]!=='string')throw Error('Invalid route reference key');const v=l.routeReference.video;if(v!==undefined){if(!v||!['Walk','Entrance / exit','Field move'].includes(v.kind)||!Number.isFinite(v.first)||!Number.isFinite(v.last)||v.first<0||v.last<=v.first||v.last-v.first>300)throw Error('Invalid recording evidence');text(v.sessionId,120,true);text(v.fromKey,500,true);text(v.toKey,500,true);text(v.note,500,true);for(const x of [v.from,v.to]){if(!x)throw Error('Invalid recording area');text(x.region,80,true);text(x.area,200,true)}}}if(l.sandDrop!==undefined){const s=l.sandDrop;if(!s||l.kind!=='Sand trap drop'||s.stateIndependent!==true||!['north','east','south','west'].includes(s.direction)||!Number.isFinite(s.first)||!Number.isFinite(s.last)||s.first<0||s.last<=s.first||s.last>86400||s.last-s.first>300||!Number.isInteger(s.trap?.col)||!Number.isInteger(s.trap?.row)||s.trap.col<0||s.trap.row<0||!T.types.includes(s.fromTerrain)||!T.types.includes(s.toTerrain))throw Error('Invalid sand trap evidence');text(s.source,150,true);id(s.fromRevision);id(s.toRevision)}if(l.surfaceCrossing!==undefined){const s=l.surfaceCrossing;if(!s||l.kind!=='Ledge jump'||s.stateIndependent!==true||!['north','east','south','west'].includes(s.direction)||!Number.isFinite(s.first)||!Number.isFinite(s.last)||s.first<0||s.last<=s.first||s.last>86400||s.last-s.first>300||!T.types.includes(s.fromTerrain)||!T.types.includes(s.toTerrain))throw Error('Invalid surface crossing evidence');text(s.source,150,true);for(const k of ['fromSurface','toSurface','fromRevision','toRevision'])id(s[k])}if(l.trajectory!==undefined){const t=l.trajectory;if(!t||!['Ice slide','Ledge jump'].includes(l.kind)||t.stateIndependent!==true||!Array.isArray(t.tiles)||t.tiles.length<3||t.tiles.length>202||!Number.isFinite(t.first)||!Number.isFinite(t.last)||t.first<0||t.last<=t.first||t.last>86400||t.last-t.first>300)throw Error('Invalid reviewed trajectory');text(t.source,150,true);if(t.revision!=null)id(t.revision);for(const v of t.tiles){if(!Number.isInteger(v.col)||!Number.isInteger(v.row)||!T.types.includes(v.terrain))throw Error('Invalid trajectory tile')}}if(l.kind)T.specialLink(l.from,l.to,l.kind,l.requires,l.note,l.encounter)}
 if(!Array.isArray(bundle.flyMaps)||bundle.flyMaps.length>1000||bundle.flyMaps.some(x=>typeof x!=='string'))throw Error('Invalid Fly records');return bundle;
}
function remap(bundle,owner,makeId,T,A){
 validate(bundle,T,A);const ids=new Map(bundle.maps.map(m=>[m.id,id(makeId())]));if(new Set(ids.values()).size!==ids.size)throw Error('Duplicate generated map ID');
 const by=new Map(bundle.maps.map(m=>[m.id,m])),links=[];let skipped=0,skippedRecorded=0;for(const l of bundle.links){let valid=true;for(const x of [l.from,l.to]){const m=by.get(x.mapId);try{const p=T.portalRef(m,x);if(p.revision!==x.revision||p.kind!==x.kind||p.label!==x.label)valid=false}catch{valid=false}}if(!valid||!T.sectionLinkValid(l,by.get(l.from.mapId),by.get(l.to.mapId))){skipped++;if(l.recordedWindow!==undefined)skippedRecorded++;continue}links.push({...l,from:{...l.from,mapId:ids.get(l.from.mapId)},to:{...l.to,mapId:ids.get(l.to.mapId)}})}
 const maps=bundle.maps.map(m=>{
  const next={...m,id:ids.get(m.id),owner},q=m.reconstruction,e=q?.expansion;if(!e)return next;
  const expansion={...e};for(const role of ['base','source']){
   const source=by.get(e[role+'Id']),r=source?.reconstruction,g=source?.tileGrid;
   if(source&&source.region===m.region&&source.title===m.title&&source.floor===m.floor&&r?.revision===e[role+'Revision']&&g?.revision===r.revision&&g.cols===e[role+'Cols']&&g.rows===e[role+'Rows']&&r.calibration.tileWidth===q.calibration.tileWidth&&r.calibration.tileHeight===q.calibration.tileHeight)expansion[role+'Id']=ids.get(source.id)
  }
  next.reconstruction={...q,expansion};A.validateReconstruction(next);return next;
 });
 return {idMap:Object.fromEntries(ids),maps,links,flyMaps:bundle.flyMaps.filter(x=>ids.has(x)).map(x=>ids.get(x)),skipped,skippedRecorded};
}

const evidenceKeys=['terrainExamplesV5','movementTracesV5','positionReviewsV5','trainerPatrolV5','obstacleEvidenceV5','screenshotMapLinksV5'];
function remapProfileEvidence(drafts,recognition,restored,A){
 if(!drafts||typeof drafts!=='object'||!restored||!Array.isArray(restored.maps)||!restored.idMap)throw Error('Invalid atlas evidence restore');
 const next={...drafts},by=new Map(restored.maps.map(m=>[m.id,m])),reviews=Array.isArray(recognition?.screenshots)?recognition.screenshots:[],counts={remapped:0,missingMap:0,staleGrid:0,missingSource:0,unversioned:0},sections=[];
 for(const k of evidenceKeys){
  if(!Object.hasOwn(drafts,k))continue;
  if(!Array.isArray(drafts[k])||drafts[k].length>5000)throw Error('Invalid profile map evidence collection: '+k);
  let mapped=0,unresolved=0;
  next[k]=drafts[k].map(x=>{
   if(!x||typeof x.mapId!=='string'||!x.mapId)throw Error('Invalid map evidence identity: '+k);
   const target=Object.hasOwn(restored.idMap,x.mapId)?restored.idMap[x.mapId]:null,m=target===null?null:by.get(target),g=m?.tileGrid;
   let reason=null;
   if(!m)reason='missingMap';
   else if(x.revision==null||g?.revision==null)reason='unversioned';
   else if(!g||x.revision!==g.revision)reason='staleGrid';
   else if(k==='screenshotMapLinksV5'){
    const audit=A.screenshotLinkAudit([{...x,mapId:target}],[m],reviews)[0];
    if(audit.status==='Source missing or changed')reason='missingSource';
    else if(audit.status!=='Reviewed association')reason='staleGrid';
   }
   if(reason){counts[reason]++;unresolved++;return {...x}}
   counts.remapped++;mapped++;return {...x,mapId:target};
  });
  sections.push({key:k,remapped:mapped,unresolved});
 }
 return {drafts:next,counts,sections,unresolved:counts.missingMap+counts.staleGrid+counts.missingSource+counts.unversioned};
}

// Version 2 is a bounded binary container. Each frame has its own GCM nonce,
// and the file header plus sequence index are authenticated with every frame.
const largeMagic='PMATLAS2',largeFileLimit=192*1024*1024,largeMetaLimit=8*1024*1024,largeChunk=4*1024*1024;
const utf8=s=>new TextEncoder().encode(s);
function largeU32(n){const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,n);return b}
function largeConcat(a,b){const r=new Uint8Array(a.length+b.length);r.set(a);r.set(b,a.length);return r}
function largeHeader(c){
 const h=new Uint8Array(32);h.set(utf8(largeMagic));h.set(c.getRandomValues(new Uint8Array(24)),8);return h
}
function largeHeaderValid(h){return h.length===32&&new TextDecoder().decode(h.subarray(0,8))===largeMagic}
function largeFrameContext(h,i){
 if(!largeHeaderValid(h)||!Number.isInteger(i)||i<0||i>=4096)throw Error('Invalid atlas frame sequence');
 const counter=largeU32(i);return {name:'AES-GCM',iv:largeConcat(h.subarray(24,32),counter),additionalData:largeConcat(h,counter),tagLength:128}
}
async function largeKey(c,phrase,h){
 if(!c?.subtle||typeof phrase!=='string'||phrase.length<12||phrase.length>1024||!largeHeaderValid(h))throw Error('Encrypted atlas requires a secure browser and 12–1024 character passphrase');
 const k=await c.subtle.importKey('raw',utf8(phrase),'PBKDF2',false,['deriveKey']);
 return c.subtle.deriveKey({name:'PBKDF2',salt:h.subarray(8,24),iterations:310000,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
function largeMetadata(rows,links,flyMaps,createdAt,A,T,P){
 if(!Array.isArray(rows)||!rows.length||rows.length>A.atlasLimits.maps)throw Error('Invalid atlas map count');
 const owner=rows[0].owner;if(rows.some(m=>m.owner!==owner))throw Error('Mixed atlas profiles');
 const usage=A.atlasUsage(rows,owner);if(usage.imageBytes>A.atlasLimits.imageBytes||usage.tiles>A.atlasLimits.tiles)throw Error('Atlas exceeds large transfer budget');
 const records=rows.map(m=>{const {blob,owner,...rest}=m;if(!(blob instanceof Blob)||!types.includes(blob.type)||!blob.size||blob.size>20*1024*1024)throw Error('Invalid atlas source image');return {...rest,mime:blob.type,image:'AAAA',imageBytes:blob.size}});
 const bundle={format:'pokemmo-v5-atlas',version:1,createdAt,maps:records,links,flyMaps};
 validate(bundle,T,A);
 for(const m of records)P.guard(m);
 return bundle;
}
async function sealLarge(rows,links,flyMaps,phrase,T,A,P,c=globalThis.crypto){
 if(!c?.subtle)throw Error('Encryption needs a secure browser context');
 const bundle=largeMetadata(rows,links,flyMaps,new Date().toISOString(),A,T,P),h=largeHeader(c),key=await largeKey(c,phrase,h),parts=[h];let sequence=0,total=h.length;
 async function frame(bytes){
  if(bytes.length>largeMetaLimit||!bytes.length)throw Error('Atlas frame exceeds size limit');
  const ct=new Uint8Array(await c.subtle.encrypt(largeFrameContext(h,sequence++),key,bytes));
  total+=4+ct.length;if(total>largeFileLimit)throw Error('Atlas transfer exceeds 192 MiB; reduce atlas size');
  parts.push(largeU32(ct.length),ct);
 }
 async function json(value){P.guard(value);await frame(utf8(JSON.stringify(value)))}
 await json({format:'pokemmo-v5-large-atlas',version:2,createdAt:bundle.createdAt,count:bundle.maps.length,links:bundle.links,flyMaps:bundle.flyMaps});
 for(let i=0;i<bundle.maps.length;i++){
  const {image,...meta}=bundle.maps[i];await json(meta);
  const blob=rows[i].blob;for(let offset=0;offset<blob.size;offset+=largeChunk)await frame(new Uint8Array(await blob.slice(offset,offset+largeChunk).arrayBuffer()));
 }
 return new Blob(parts,{type:'application/octet-stream'});
}
async function openLarge(file,phrase,T,A,P,c=globalThis.crypto){
 if(!(file instanceof Blob)||file.size<52||file.size>largeFileLimit)throw Error('Invalid large atlas file size');
 const h=new Uint8Array(await file.slice(0,32).arrayBuffer());if(!largeHeaderValid(h))throw Error('Unsupported large atlas file');
 const key=await largeKey(c,phrase,h);let offset=32,sequence=0,imageBytes=0;
 async function frame(max=largeMetaLimit){
  if(offset+4>file.size)throw Error('Truncated atlas frame');
  const n=new DataView(await file.slice(offset,offset+4).arrayBuffer()).getUint32(0);offset+=4;
  if(n<17||n>max+16||offset+n>file.size)throw Error('Invalid atlas frame length');
  const ct=await file.slice(offset,offset+n).arrayBuffer();offset+=n;
  try{return new Uint8Array(await c.subtle.decrypt(largeFrameContext(h,sequence++),key,ct))}catch{throw Error('Wrong passphrase, reordered or damaged atlas frame')}
 }
 const json=async()=>P.guard(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await frame())));
 const m=await json();
 if(m?.format!=='pokemmo-v5-large-atlas'||m.version!==2||!Number.isInteger(m.count)||m.count<1||m.count>A.atlasLimits.maps||!Array.isArray(m.links)||m.links.length>1000||!Array.isArray(m.flyMaps)||m.flyMaps.length>1000)throw Error('Invalid large atlas manifest');
 const records=[],blobs=new Map();
 for(let i=0;i<m.count;i++){
  const r=await json();
  if(!r||typeof r.id!=='string'||blobs.has(r.id)||!types.includes(r.mime)||!Number.isInteger(r.imageBytes)||r.imageBytes<1||r.imageBytes>20*1024*1024||(imageBytes+=r.imageBytes)>A.atlasLimits.imageBytes)throw Error('Invalid atlas image record');
  const parts=[];for(let remaining=r.imageBytes;remaining>0;){const length=Math.min(largeChunk,remaining),b=await frame(length);if(b.length!==length)throw Error('Atlas image chunk length differs');parts.push(b);remaining-=length}
  const {imageBytes:unused,...meta}=r;records.push({...meta,image:'AAAA'});blobs.set(r.id,new Blob(parts,{type:r.mime}));
 }
 if(offset!==file.size)throw Error('Unexpected extra atlas data');
 const bundle={format:'pokemmo-v5-atlas',version:1,createdAt:m.createdAt,maps:records,links:m.links,flyMaps:m.flyMaps};
 validate(bundle,T,A);return {bundle,blobs};
}

return {validate,remap,remapProfileEvidence,evidenceKeys,sealLarge,openLarge,largeHeaderValid,largeFileLimit,largeFrameContext};
})();if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasBackup;
