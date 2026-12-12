/* Local beta verification checklist. No access to game data or personal profile identifiers. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5Beta=api})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const build='0.316';
const checks=Object.freeze([
 ['startup','Startup and navigation','Open each main tab, reload and confirm navigation is restored.'],
 ['imports','Official game exports','Import reference, owned Pokémon and encounter exports; check counts and duplicate handling.'],
 ['profiles','Trainer separation','Create a disposable test trainer; switch between trainers and verify private records do not leak.'],
 ['backup','Backup and recovery','Export a backup and restore as a new test trainer; verify progress, official data and separate atlas backup.'],
 ['dex','Pokédex and items','Search Pokémon, moves, items and encounter locations; compare with the game.'],
 ['breeding','Breeding and costs','Plan a breeding chain, compare parents, gender, IVs and costs; never consume real parents for a test.'],
 ['builds','Builds and EV training','Create a build and EV goal; compare moves, abilities, EV spots and item requirements.'],
 ['farming','Berry farming','Plan around online hours; check plot layout, watering, harvest and withering warnings.'],
 ['activities','Activities and calendar','Record a battle or task and verify timers, calendar and planned routes.'],
 ['atlas','Maps and field access','Compare directions, terrain, HM access and entrance links; mark unknown details rather than guessing.'],
 ['recognition','Video and recognition','Review a short recording locally; verify uncertain results require correction.'],
 ['mobile','Mobile usability','Check scrolling, controls, safe areas and storage on an actual mobile device.'],
["resource-zip","Private asset ZIP","Import original story XML and sprite ZIP in Private assets; verify resource counts."],
["resource-image","Sprite preview","Open a battle, trainer and overworld sprite; preview should appear near the top."],
["resource-xml","Story XML preview","Open a string archive and search for an exact known phrase or ID."],
["reload","Hard refresh","Reload the same origin; verify reference, owned and resource counts persist."],
["restart","Browser restart","Close and reopen browser; verify imported resources remain accessible."],
["dex-owned","Owned species history","Review current owned species and compare personal completion flags; do not infer original trainer."],
["dex-search","Official Dex search","Search by name and exact ID; compare types, stats, abilities and learnsets."],
["dex-encounter","Encounter counters","Compare each category to the actual in-game tracker; zero is not proof of import failure."],
["berry-belue","Belue growth","In-game item description should show 42h growth and 8h wilt."],
["berry-rowap","Rowap growth","In-game item description should show 44h growth and 8h wilt."],
["berry-water","Berry watering","Record actual planting and watering times and displayed moisture; do not assume maximum yield."],
["berry-harvest","Harvest and salvage","Compare actual yield and seed recovery to estimates."],
["berry-bed","12-plot bed","Verify both rows of six and exterior interaction positions."],
["battle-log","Battle log sample","Manually select a redacted generated log and review candidate events; no continuous monitoring."],
["map-weather","Weather and maps","Compare same location under different weather or seasons without changing zoom."],
["map-hm","Field obstacles","Capture before and after a field move and verify passability and reset."],
["map-portals","Area transitions","Record both sides of each entrance or exit."],
["raid","Raid prerequisites","Verify reward cooldown and recapture eligibility separately."],
["safari","Rotating encounters","Record exact area, observed species, timestamp and reset evidence."],
["swarm","Swarm report","Record observed location and time; do not assume report time equals spawn time."],
["alpha","Alpha report","Verify species, region and remaining duration against game."],
["lure","Legendary Lure","Compare current item description with referenced modifiers."],
["dowsing","Hidden item radar","Record the visible radar and item collection notification."],
["recognition-pc","PC recording","Check stable crop and resolution for frame matching."],
["recognition-mobile","Mobile recording","Test a separate crop/layout from desktop footage."],
["flow-journey","Playthrough: next objective to exit","Start a disposable challenge run; choose an area with reviewed markers. Follow next required objective, confirm its actual completion, update position and request the next path. Confirm missing evidence or locked access never offers a false exit."],
["flow-choices","Playthrough: choices and deferrals","On a disposable run, select a reviewed mutually exclusive reward and confirm one actual pickup. Verify the other choice is excluded, not required. Defer a verified optional locked stop; check that it reappears when access is available and is not counted as completed."],
["flow-catch","Playthrough: catch and collection","Use imported encounter reference; review coverage and one exact method. Record a confirmed catch in its actual area. Verify the same species in another area remains incomplete in area mode, and global OT mode is distinct. Check changed encounter conditions require new coverage review."],
["flow-shiny","Playthrough: shiny eligibility","Using a disposable run and synthetic review records only, check unknown variant/origin, starter exceptions, traded/evolved members and party changes. Verify reaching a hunt zone alone never satisfies a shiny catch."],
["flow-evidence","Reviewed evidence to trackers","Manually review a redacted sample in the evidence tools. Apply a confirmed catch or individual victory to the appropriate tracker; retry the same event, then review an older victory. Confirm no double credit or newer timer overwrite, and no other trainer's data changes."],
["flow-farm","Farm plan to actual harvest","On a disposable trainer, plan around real online hours and reserved calendar visits. Review planting, actual moisture check and harvest outcome; compare updated deadlines, recorded yield and reminders. A modeled wilt deadline alone must not record a loss."],
["flow-rematch","Rematch and calendar workflow","Record an actual individual victory or use a synthetic disposable-trainer record; compare cooldown and regional eligibility in the timers and calendar. Verify multi-opponent unlock requirements and do not treat a partial Elite Four attempt as a completed sequence."],
["flow-routing","Navigation: alternatives and blocked access","Compare all reviewed alternatives before and after an HM/story unlock. Verify early entry is distinct from crossing through, one-way paths are respected, and unreviewed geometry stays labeled. Recheck on a map with many targets."],
["flow-persistence","Resume an active gameplay session","With a disposable trainer, select an area, record an objective, add a farm check and save a reviewed party. Reload, then switch trainers and return. Confirm selected area and records persist without exposing another trainer's data."],
["flow-permissions","Offline and permission boundaries","With the game closed or offline, open local tools and import a synthetic or authorized redacted sample. Verify no live log monitoring, external score submission or GTL feed activates. Mark permission-dependent features blocked rather than passed."]
].map(x=>Object.freeze(x)));
const statuses=Object.freeze(['untested','pass','issue','blocked']);
function clean(value){const input=value&&typeof value==='object'?value:{};const rows=Object.create(null);for(const [id] of checks){const x=Object.hasOwn(input,id)?input[id]:null;if(x&&statuses.includes(x.status)){rows[id]={status:x.status,note:typeof x.note==='string'?x.note.slice(0,1000):''}}}return rows}
function change(value,id,status,note){if(!checks.some(x=>x[0]===id)||!statuses.includes(status))throw Error('Invalid test result');const rows=clean(value);rows[id]={status,note:typeof note==='string'?note.slice(0,1000):''};return rows}
function summary(value){const rows=clean(value),counts={untested:0,pass:0,issue:0,blocked:0};for(const [id] of checks)counts[rows[id]?.status||'untested']++;return counts}
function report(value,at=new Date().toISOString()){const d=clean(value);return {format:'pokemmo-v5-beta-feedback-v1',build,at,results:checks.map(([id,label])=>({id,label,status:d[id]?.status||'untested',note:d[id]?.note||''}))}}

const groups=Object.freeze({
 'PC startup and data':['startup','imports','profiles','backup','resource-zip','resource-image','resource-xml','reload','restart','dex-owned','dex-search','dex-encounter','recognition-pc'],
 'Companion tools':['dex','breeding','builds','farming','activities','atlas','recognition'],
 'Integrated gameplay workflows':["flow-journey","flow-choices","flow-catch","flow-shiny","flow-evidence","flow-farm","flow-rematch","flow-routing","flow-persistence","flow-permissions"],
 'Mobile and gameplay evidence':['mobile','berry-belue','berry-rowap','berry-water','berry-harvest','berry-bed','battle-log','map-weather','map-hm','map-portals','raid','safari','swarm','alpha','lure','dowsing','recognition-mobile']
});
function current(value){return clean(value&&Object.hasOwn(value,build)?value[build]:null)}
function update(value,id,status,note){return {...(value&&typeof value==='object'&&!Array.isArray(value)?value:{}),[build]:change(current(value),id,status,note)}}
function filtered(value,{group='all',status='all',query=''}={}){
 if(group!=='all'&&!Object.hasOwn(groups,group)||status!=='all'&&!statuses.includes(status))throw Error('Invalid beta filter');
 const d=clean(value),q=String(query).trim().toLowerCase();
 return checks.filter(([id,label,description])=>(group==='all'||groups[group].includes(id))&&(status==='all'||(d[id]?.status||'untested')===status)&&(!q||[label,description].join(' ').toLowerCase().includes(q)));
}
function groupSummary(value){return Object.entries(groups).map(([group,ids])=>{const d=clean(value),counts={untested:0,pass:0,issue:0,blocked:0};for(const id of ids)counts[d[id]?.status||'untested']++;return {group,total:ids.length,...counts}})}


// A report is explicitly assembled for manual sharing; no profile state or uploads.
const reportLimits=Object.freeze({screenshots:3,screenshotBytes:4*1024*1024,
 clipSeconds:30,clipBytes:12*1024*1024,totalBytes:16*1024*1024,links:5});
const reportTypes=Object.freeze({
 'image/png':['screenshot','png'],'image/jpeg':['screenshot','jpg'],'image/webp':['screenshot','webp'],
 'video/mp4':['clip','mp4'],'video/quicktime':['clip','mov'],'video/webm':['clip','webm']
});
function reportField(v,max,required=false){
 if(v==null&&!required)return '';
 if(typeof v!=='string'||(required&&!v.trim())||v.length>max||/[\u0000-\u0008\u000b-\u000c\u000e-\u001f\u007f]/.test(v))throw Error('Check the report text and length.');
 return v.trim();
}
function reportLinks(value){
 const raw=reportField(value,8192),links=[];
 for(const text of raw.split(/\r?\n/).map(v=>v.trim()).filter(Boolean)){
  if(text.length>1500||!/^https:\/\//i.test(text)||/\s/.test(text))throw Error('Use HTTPS reference links, one per line.');
  let url;try{url=new URL(text)}catch{throw Error('Enter a valid HTTPS reference link.')}
  if(url.protocol!=='https:'||!url.hostname||url.username||url.password)throw Error('Reference links must not include sign-in credentials.');
  if(!links.includes(url.href))links.push(url.href);
 }
 if(links.length>reportLimits.links)throw Error('Add at most five reference links.');
 return links;
}
function reportAttachment(file,kind,duration=null){
 const type=file?.type,ext=Object.hasOwn(reportTypes,type)?reportTypes[type]:null,size=file?.size;
 if(!ext||ext[0]!==kind)throw Error('Use PNG, JPEG or WebP screenshots, or MP4, MOV or WebM video.');
 if(!Number.isSafeInteger(size)||size<=0||size>(kind==='clip'?reportLimits.clipBytes:reportLimits.screenshotBytes))throw Error('File too large or empty. Use screenshots up to 4 MiB and clips up to 12 MiB.');
 if(kind==='clip'&&duration!==null&&(!Number.isFinite(duration)||duration<=0||duration>reportLimits.clipSeconds))throw Error('Use a video clip of 30 seconds or less.');
 return {type,extension:ext[1],bytes:size};
}
function composeIssueReport(input={},files=[],at=new Date().toISOString()){
 if(!Array.isArray(files)||files.length>reportLimits.screenshots+1||!Number.isFinite(Date.parse(at)))throw Error('Invalid report packet.');
 let screenshots=0,clips=0,total=0;
 const attachments=files.map(x=>{
  const meta=reportAttachment(x.file,x.kind,x.duration??null);
  const n=x.kind==='clip'?++clips:++screenshots;
  if(clips>1||screenshots>reportLimits.screenshots)throw Error('Choose up to three screenshots and one clip.');
  total+=meta.bytes;
  if(total>reportLimits.totalBytes)throw Error('Report attachments exceed 16 MiB combined.');
  const result={kind:x.kind,type:meta.type,bytes:meta.bytes,file:x.kind+'-'+n+'.'+meta.extension};
  if(x.kind==='clip'){
   if(!Number.isFinite(x.duration)||x.duration<=0)throw Error('The clip duration could not be verified.');
   result.seconds=x.duration;
  }
  return result;
 });
 return {format:'pokemmo-v5-issue-report-v1',build,at:new Date(at).toISOString(),
  title:reportField(input.title,120,true),location:reportField(input.location,120),
  description:reportField(input.description,4000,true),links:reportLinks(input.links),attachments};
}
function evidenceSignature(bytes,type){
 const ascii=(offset,s)=>[...s].every((v,i)=>bytes[offset+i]===v.charCodeAt(0));
 if(type==='image/png')return [137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b);
 if(type==='image/jpeg')return bytes[0]===255&&bytes[1]===216&&bytes[2]===255;
 if(type==='image/webp')return ascii(0,'RIFF')&&ascii(8,'WEBP');
 if(type==='video/webm')return [26,69,223,163].every((b,i)=>bytes[i]===b);
 return ascii(4,'ftyp')||type==='video/quicktime'&&(ascii(4,'moov')||ascii(4,'mdat')||ascii(4,'wide'));
}
const reportCrcTable=Uint32Array.from({length:256},(_,n)=>{
 let c=n;for(let k=0;k<8;k++)c=(c>>>1)^((c&1)?0xedb88320:0);return c>>>0;
});
function reportCrc(bytes){
 let c=0xffffffff;for(const b of bytes)c=(c>>>8)^reportCrcTable[(c^b)&255];return (c^0xffffffff)>>>0;
}
// Small uncompressed ZIP with generated names. Never put user filenames in archive paths.
async function issueReportZip(input,files,reviewed,at){
 if(reviewed!==true)throw Error('Preview the packet and confirm it is safe to share.');
 const manifest=composeIssueReport(input,files,at),encoder=new TextEncoder();
 const entries=[['report.json',new Blob([JSON.stringify(manifest,null,2)+'\n'])],
  ...manifest.attachments.map((a,i)=>[a.file,files[i].file])];
 const locals=[],central=[];let offset=0,directorySize=0;
 for(const [i,[path,blob]] of entries.entries()){
  if(!(blob instanceof Blob))throw Error('Select the attachment again.');
  const bytes=new Uint8Array(await blob.arrayBuffer()),name=encoder.encode(path),check=reportCrc(bytes);
  if(i&&!evidenceSignature(bytes,manifest.attachments[i-1].type))throw Error('That attachment does not match its reported media type.');
  const a=new Uint8Array(30+name.length),b=new Uint8Array(46+name.length);
  const v=new DataView(a.buffer),w=new DataView(b.buffer);
  v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(12,33,true);v.setUint32(14,check,true);v.setUint32(18,bytes.length,true);v.setUint32(22,bytes.length,true);v.setUint16(26,name.length,true);a.set(name,30);
  w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(14,33,true);w.setUint32(16,check,true);w.setUint32(20,bytes.length,true);w.setUint32(24,bytes.length,true);w.setUint16(28,name.length,true);w.setUint32(42,offset,true);b.set(name,46);
  locals.push(a,bytes);central.push(b);offset+=a.length+bytes.length;directorySize+=b.length;
 }
 const end=new ArrayBuffer(22),v=new DataView(end);
 v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,directorySize,true);v.setUint32(16,offset,true);
 return new Blob([...locals,...central,end],{type:'application/zip'});
}

return {build,checks,statuses,clean,change,summary,report,groups,current,update,filtered,groupSummary,reportLimits,reportAttachment,composeIssueReport,issueReportZip};
});
