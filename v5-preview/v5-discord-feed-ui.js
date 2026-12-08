/* Optional shared read-only Discord reports. No direct requests to Discord. */
(function(){
'use strict';
const kinds=[['alpha','Alphas'],['swarm','Swarms'],['pheno','Phenomena'],['rotation','Rotations']];
let snapshot=null,busy=false,lastAttempt=0,error='',lastPaint='',refreshQueued=false,refreshCompletedAt=0;
const areas=()=>typeof V5Routes!=='undefined'?V5Routes:[];
const completed=()=>V().drafts.discordCompletedV5??={};
const opt=()=>V().ui.discordFeedEnabledV5!==false;
const relevant=()=>['Overview','Sightings'].includes(sub);
const calendarDialogOpen=()=>!!document.querySelector('.calendar-timeline-dialog[open]');
const source='https://alpha.pokemmotools.org/';
const diagnosticLabels={'server-disabled':'Server feed not enabled — Railway configuration required','configuration-invalid':'Server feed configuration invalid','bot-credential-rejected':'Discord bot credential rejected','channel-permission-denied':'Bot cannot read channel — check permissions','channel-not-found':'Discord channel not found','rate-limited':'Discord rate limited — waiting for next refresh','provider-unavailable':'Discord read failed','no-matching-reports':'Messages received but none matched the approved webhook and format','components-format-unrecognized':'Components V2 received; report layout not recognized','trusted-no-embeds':'Trusted messages received without embeds — check Discord Message Content Intent or provider message format','channel-empty':'Channel is empty','not-configured':'Channel/webhook pair not configured','not-fetched':'Not fetched','unsupported':'Unsupported · awaiting validated payload','phenomena-format-pending':'Trusted notifications received · format validation pending'};
function statusLabel(s,kind,{now=Date.now(),error='',enabled=true}={}){
 const label=s?.code&&diagnosticLabels[s.code];
 const details=kind==='pheno'&&s?.configured&&s?.code==='phenomena-format-pending'? ' · '+s.trusted+' matching webhook messages':Number.isInteger(s?.received)?' · '+s.accepted+' / '+s.received+' accepted':'';
 // Never present a successful historical fetch as a current result. Preserve failure reasons.
 const cached=!!s?.last&&['reports-received','no-matching-reports','channel-empty','phenomena-format-pending','trusted-no-embeds','components-format-unrecognized'].includes(s.code);
 if(cached&&(error||s.stale||now-s.last>240000))return 'Stale · check source'+(label?' · Last result: '+label+details:' · Last fetched '+timeText(s.last));
 if(label)return label+details;
 if(error||s?.stale&&s?.last)return 'Stale · check source';
 return s?.last?'Fetched '+timeText(s.last):enabled?'Waiting for feed check':'Automatic refresh paused';
}
function status(kind){return statusLabel(snapshot?.status?.[kind],kind,{error,enabled:opt()})}
function fresh(kind){const s=snapshot?.status?.[kind];return s?.supported!==false&&s?.configured!==false&&!!s?.last&&!s.stale&&Date.now()-s.last<=240000&&!error}
// Compact references persist only for this browser tab and character, not in app backups.
const recentProfiles=new Map();
function latest(){
 const owner=state.current,key='v5:last-community-reports:'+owner,now=Date.now();
 let prior=recentProfiles.get(owner);
 if(!prior){try{prior=JSON.parse(sessionStorage.getItem(key)||'{}')}catch{prior={}}}
 const rows=snapshot?.enabled===false?[]:snapshot?.reports||[];
 const next=V5LatestWorldReports.choose(rows,prior,now);
 recentProfiles.set(owner,next);
 if(JSON.stringify(prior)!==JSON.stringify(next))try{sessionStorage.setItem(key,JSON.stringify(next))}catch{}
 return Object.fromEntries(Object.entries(next).map(([kind,r])=>[kind,rows.find(x=>x.kind===kind&&x.id===r.id&&x.observedAt===r.observedAt)||r]));
}
function displayedReports(){
 const live=snapshot?.reports||[],seen=new Set(live.map(x=>x.id));
 return [...live,...Object.values(latest()).filter(x=>!seen.has(x.id))];
}
function isCurrent(r){
 return opt()&&fresh(r.kind)&&(snapshot?.reports||[]).some(x=>x.kind===r.kind&&x.id===r.id&&x.observedAt===r.observedAt);
}
function exactArea(r){const norm=x=>typeof x==='string'?x.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase():'';const region=norm(r.region),area=norm(r.area);if(!region||!area)return null;const a=areas().filter(x=>norm(x.region)===region&&norm(x.name)===area);return a.length===1?a[0]:null}
function reportLink(r,label='Original Discord report'){return typeof r.messageUrl==='string'&&/^https:\/\/discord\.com\/channels\/\d{17,20}\/\d{17,20}\/\d{17,20}$/.test(r.messageUrl)&&r.messageUrl.endsWith('/'+r.id)?L(r.messageUrl,label):''}
function navigationDraft(r,old,graph,all){
 const area=exactArea(r);if(!area||!graph)return null;
 const manual=Array.isArray(old?.manual)?old.manual:[],node=graph.key(area.region,area.name);
 if(!graph.graph(all,manual).nodes.some(n=>n.id===node))return null;
 return {...old,manual,includeManual:old?.includeManual!==false,from:'',to:node,unlocked:[],zones:[],wikiDestination:{id:area.id,floor:'',kind:'workspace'}};
}
// Completion belongs to the exact message and encounter identity, never the species alone.
function eventIdentity(r){return JSON.stringify([r.id,r.kind,r.species,r.region,r.area,r.observedAt])}
function completionState(records,r){const saved=records[r.id];return saved===true?'legacy':saved?.identity===eventIdentity(r)?'done':saved?'changed':'open'}
function toggleCompletion(records,r,now){
 if(!['alpha','swarm'].includes(r.kind)||!/^\d{17,20}$/.test(r.id)||!Number.isFinite(now))return false;
 if(completionState(records,r)==='done')delete records[r.id];
 else {
  if(!Object.hasOwn(records,r.id)&&Object.keys(records).length>=500)delete records[Object.keys(records)[0]];
  records[r.id]={identity:eventIdentity(r),completedAt:now};
 }
 return true;
}
function reportState(r,records,isFresh,now){
 const completion=completionState(records,r);
 const timing=Number.isFinite(r.expiresAt)&&r.expiresAt<=now?'expired':!isFresh?'stale':Number.isFinite(r.expiresAt)?'window':'unknown';
 return {completion,timing,history:timing==='expired'||(completion==='done'&&(r.kind!=='alpha'||timing==='stale'))};
}
function splitReports(rows,kind,records,isFresh,now){
 const live=[],history=[];
 for(const r of rows.filter(x=>x.kind===kind).sort((a,b)=>b.observedAt-a.observedAt)){
  const state=reportState(r,records,isFresh,now);
  (state.history?history:live).push({r,state});
 }
 const rank={window:0,unknown:1,stale:2,expired:3};
 live.sort((a,b)=>Number(a.state.completion==='done')-Number(b.state.completion==='done')||rank[a.state.timing]-rank[b.state.timing]||b.r.observedAt-a.r.observedAt);
 return {live,history};
}
// Use the existing exact-region area record. A reference connection is not a verified route to a spawn.
function encounterAccess(r,area){
 const hm=typeof r.hm==='string'&&r.hm.trim()?r.hm.trim():'Not reported';
 const connections=(area?.connections||[]).filter(x=>typeof x.name==='string'&&x.name.trim()).slice(0,12);
 const link=area?.map?.url||area?.source?.url;
 const sourceLink=typeof link==='string'&&/^https:\/\/(?:pokemmo\.shoutwiki\.com|pokemmo\.wiki)\//i.test(link)?L(link,'Area reference'):'';
 const routes=connections.length?'<details class="discord-access"><summary>Area approaches ('+connections.length+')</summary>'+connections.map(x=>'<small>'+esc(x.name+(x.direction?' · '+x.direction:''))+(x.requires?.length?' · '+esc(x.requires.join(', ')):'')+(x.note?' · '+esc(x.note):'')+'</small>').join('')+'<small>Source-listed connections only; actual access and encounter tile are unverified.</small>'+sourceLink+'</details>':sourceLink;
 return '<small data-discord-hm>Reported HMs: '+esc(hm)+'</small>'+routes;
}
function row(r,featured=false,embedded=false){
 const ref=V5ArtworkSources.officialReference(r.species,typeof names==='undefined'?[]:names,r.kind==='alpha'?'alpha':'normal');
 const art=V().ui.externalArtworkV5!==false?V5ArtworkSources.markup(ref,88,{captions:false}):'';
 const area=exactArea(r),state=reportState(r,completed(),featured?isCurrent(r):fresh(r.kind),Date.now()),done=state.completion==='done',active=state.timing==='window';
 const stateLabel={stale:featured?'Last reported · current status unverified':'Source stale',unknown:'Expiry unknown',window:'Within estimated window',expired:featured?'Last reported · estimated window ended':'Past estimated expiry'}[state.timing];
 const completionNotice=state.completion==='changed'?'Report changed since completion — review again':state.completion==='legacy'?'Previously marked; confirm this exact report':'';
 const next=r.nextAlphaWindow,window=next&&Number.isFinite(next.from)&&Number.isFinite(next.to)&&next.to>next.from?'<small>Reported next Alpha window: '+esc(timeText(next.from)+' – '+timeText(next.to))+' · '+(fresh(r.kind)&&next.to>Date.now()?'estimate only':'historical estimate')+'</small>':'';
 const gallery=V5ArtworkSources.gallery(r.species),hunt=area&&typeof globalThis.v5OpenHuntingTask==='function'&&ref?'<button type="button" data-discord-hunt="'+esc(r.id)+'">Hunting</button>':'';
 const detail=[r.ability?'Ability: '+r.ability:'',r.eggGroup?'Egg group: '+r.eggGroup:'',Number.isFinite(r.maleRatio)?'Male ratio: '+r.maleRatio+'%':'',r.notes,r.shinyTier!==''&&r.shinyTier!=null?'Shiny tier: '+r.shinyTier:''].filter(Boolean);
 const mapButton=area&&!embedded?'<button type="button" data-discord-area="'+esc(area.id)+'" data-discord-area-mode="'+(r.kind==='swarm'?'compact':'overview')+'">'+(r.kind==='swarm'?'Area map':'Map')+'</button>':'';
 const reportedImage=r.hasRouteIllustration||r.hasReportMedia?reportLink(r,'Original illustration'):'';
 const location='<aside class="discord-spot-preview" data-discord-spot="area-only"><b>Reported location</b><span>'+esc(r.area)+'</span>'+
  '<small>Exact spot not verified</small>'+(r.approach?'<small>Reported approach: '+esc(r.approach)+'</small>':'')+
  encounterAccess(r,area)+'<div class="discord-spot-actions">'+mapButton+reportedImage+'</div>'+(area?'<button type="button" data-discord-local-preview="'+esc(area.id)+'" aria-expanded="false">Preview local map</button><div class="discord-local-map" hidden aria-live="polite"></div>':'')+'</aside>';
 const fullDetails='<details class="discord-report-details"'+(embedded?' open':'')+'><summary>Report details</summary><small>'+esc(stateLabel)+' · '+esc(timeText(r.observedAt))+'</small>'+
  detail.map(x=>'<small>'+esc(x)+'</small>').join('')+
  (r.moves?.length?'<small>Reported moveset</small><ul>'+r.moves.map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul>':'')+window+
  ((r.hasRouteIllustration||r.hasReportMedia)?'<small>The original may include provider artwork. It is not copied or treated as verified tile data.</small>':'')+
  reportLink(r)+(gallery?'<small>'+L(gallery,'External official artwork gallery')+'</small>':'')+
  (art?'<small>Artwork © The Pokémon Company · PokéAPI'+(r.kind==='alpha'?' · Illustrative Alpha aura':'')+'</small>':'')+'</details>';
 return '<article class="discord-encounter" data-discord-report="'+esc(r.id)+'"><div class="discord-encounter-main"><div class="discord-encounter-summary">'+
  '<div class="discord-encounter-art">'+art+'<div><b>'+V5ReferenceIcons.icon(r.kind)+esc(r.title)+'</b><small>'+esc(r.region+' · '+r.area)+'</small>'+(featured?'<small>Reported '+esc(timeText(r.observedAt))+'</small>':'')+
  (done?'<span class="discord-completed" role="status">✓ Completed</span>':'<small>'+esc(stateLabel)+'</small>')+(completionNotice?'<small>'+esc(completionNotice)+'</small>':'')+
  (active&&!done?clockMarkup(r.expiresAt):'')+'</div></div></div>'+location+'</div>'+(embedded?'':'<div class="discord-card-actions">'+hunt+
  (area?'<button type="button" data-discord-travel="'+esc(r.id)+'">'+(r.kind==='swarm'?'Navigate to area':'Navigate')+'</button>':'')+
  '<button type="button" data-discord-done="'+esc(r.id)+'">'+(done?'Undo completion':state.completion==='legacy'?'Confirm completion':'Mark done')+'</button></div>')+fullDetails+'</article>';
}
function rotation(r){return '<div class="vrow"><div><b>Latest reported rotations</b><small>'+esc(timeText(r.observedAt))+' · '+esc(isCurrent(r)&&r.expiresAt>Date.now()?'Current report; expiry estimated':'Last reported · current rotation unverified')+'</small>'+r.sections.filter(s=>sub!=='Overview'||s.name!=='Legendary Roamers').map(s=>'<p><b>'+esc(s.name)+'</b><small>'+esc(s.undiscovered?'Undiscovered':s.value)+'</small></p>').join('')+(isCurrent(r)&&r.expiresAt>Date.now()?'<small>Reported next feed rotation: '+clockMarkup(r.expiresAt)+'</small>':'')+reportLink(r)+'</div></div>'}
function paintSignature(){return JSON.stringify([kinds.map(([kind])=>status(kind)),(snapshot?.reports||[]).map(r=>[r.id,fresh(r.kind),Number.isFinite(r.expiresAt)&&r.expiresAt<=Date.now(),r.nextAlphaWindow?.to<=Date.now()])])}
function queueRefresh(){
 if(refreshQueued||busy||snapshot?.enabled===false||!opt()||!relevant()||document.hidden||Date.now()-lastAttempt<120000)return;
 refreshQueued=true;queueMicrotask(()=>{refreshQueued=false;refresh()});
}
function phenoRow(r){
 const expires=Number.isFinite(r.expiresAt)&&r.expiresAt<=Date.now();
 const current=!r.local&&isCurrent(r)&&Number.isFinite(r.expiresAt)&&!expires;
 return '<article class="discord-last-phenomenon"><b>'+esc(r.title)+'</b><small>'+esc(r.region+' · '+r.area)+'</small>'+
  '<small>'+esc((r.local?'Local observation · ':'Reported ')+timeText(r.observedAt)+(expires?' · estimated window ended':current?' · estimated window active':' · current status unverified'))+'</small>'+
  (current?clockMarkup(r.expiresAt):'')+reportLink(r)+'</article>';
}
const localKind={alpha:'Alpha',swarm:'Swarm',pheno:'Phenomenon'};
function localSighting(kind){
 const pool=V().drafts.eventHubV5?.reports||[];
 return pool.filter(x=>x.kind===localKind[kind]&&x.observedAt<=Date.now()).reduce((a,b)=>!a||b.observedAt>=a.observedAt?b:a,null);
}
function localReportTools(kind){
 const rotation=kind==='rotation',name=localKind[kind],report=rotation?V5Rotations.latest(V().drafts.rotationsObservedV5?.rows||[])[0]:localSighting(kind);
 const label=rotation?'Add rotation sighting':'Add '+name.toLowerCase()+' sighting';
 const summary=!report?'':rotation?'<small><b>Latest local observation:</b> '+esc(report.label+' · '+V5Rotations.siteInfo(report.site).name+' · '+report.area+' · '+timeText(report.at))+'<br>'+esc(V5Rotations.status(report))+'</small>':
  '<small><b>Latest local sighting:</b> '+esc(report.label+' · '+report.region+' · '+report.area+' · '+timeText(report.observedAt))+'<br>'+esc(V5Events.status(report))+'</small>'+(!report.endedAt&&report.expiresAt>Date.now()?clockMarkup(report.expiresAt):'');
 const form=rotation?window.v5LocalRotationForm?.():window.v5LocalSightingForm?.(name);
 return '<div data-local-sighting-kind="'+kind+'">'+summary+(form?details(label,'<p><small>Saved only for this character. Nothing is posted to the community feed.</small></p>'+form,'world-local-report-'+kind):'')+'</div>';
}
function reportGroup(rows,kind,title,newest){
 const matches=rows.filter(r=>r.kind===kind),overview=sub==='Overview';
 const header='<h3>'+title+'</h3>'+(!overview?'<small>'+esc(status(kind))+'</small>':'')+localReportTools(kind);
 const featured=body=>'<div data-discord-latest="'+kind+'">'+body+'</div>';
 if(kind==='pheno')return header+(newest?featured(phenoRow(newest)):'<p><small>No location-bearing community phenomenon report yet. The feed format still needs verification.</small></p>');
 if(kind==='rotation')return header+(newest?featured(rotation(newest)):'<p><small>No accepted community rotation report yet.</small></p>');
 if(overview)return header+(newest?featured(row(newest,true)):'<p><small>No accepted community sighting yet.</small></p>');
 const q=splitReports(matches,kind,completed(),fresh(kind),Date.now());
 // Pin the latest only when the existing active list would otherwise hide it.
 const pinned=newest&&!q.live.some(e=>e.r.id===newest.id)?newest:null;
 const history=q.history.filter(x=>x.r.id!==pinned?.id);
 const open=q.live.filter(x=>x.state.timing==='window'&&x.state.completion!=='done').length,uncertain=q.live.filter(x=>x.state.timing!=='window'&&x.state.completion!=='done').length;
 const swarmNote=kind==='swarm'?'<details class="discord-coverage"><summary>Feed coverage</summary><small data-discord-swarm-coverage>'+open+' open estimated '+(open===1?'window':'windows')+' · '+uncertain+' uncertain or stale · '+q.history.length+' past or completed. Based on the latest 20 notifications available in this feed, not every swarm in the game.</small></details>':'';
 return header+swarmNote+(pinned?featured(row(pinned,true)):'')+
  (q.live.length?q.live.slice(0,20).map(x=>row(x.r)).join(''):pinned?'':'<p><small>No accepted sighting yet.</small></p>')+
  (history.length?'<details data-discord-history="'+kind+'"><summary>'+(kind==='alpha'?'Past or stale completed reports':'Completed / past estimated windows')+' ('+history.length+')</summary>'+history.slice(0,20).map(x=>row(x.r)).join('')+'</details>':'');
}
window.v5CalendarCommunityWindows=()=>{
 queueRefresh();lastPaint=paintSignature();
 if(!opt())return [];
 const now=Date.now(),newest=latest(),active=(snapshot?.reports||[]).filter(r=>
  ['alpha','swarm','pheno'].includes(r.kind)&&fresh(r.kind)&&Number.isFinite(r.observedAt)&&r.observedAt<=now&&Number.isFinite(r.expiresAt)&&r.expiresAt>now);
 const rows=active.map(r=>[r,true]);
 for(const [kind] of kinds){
  const r=newest[kind];
  // Only the latest in each category survives a stale or unknown window that is no longer in the feed.
  if(r&&!active.some(x=>x.kind===kind&&x.id===r.id&&x.observedAt===r.observedAt))rows.push([r,isCurrent(r)&&r.expiresAt>now]);
 }
 const category={alpha:'Alpha',swarm:'Swarm',pheno:'Phenomenon',rotation:'Rotation'};
 return rows.map(([r,current])=>({name:r.title||r.species||(r.kind==='rotation'?'Reported rotations':r.area),kind:'sighting',at:r.observedAt,
  until:current?r.expiresAt:undefined,community:true,report:r,category:category[r.kind],current}));
};
window.v5CalendarCommunityReportLink=reportLink;
function panel(){
 queueRefresh();lastPaint=paintSignature();
 const rows=snapshot?.reports||[],recent=latest();
 return card('Community world reports','<p><small>Source: '+L(source,'Alphapedia')+' · Community reports, not verified game state. No reports do not prove no encounters. Completion is a manual character record, not a spawn timer.</small></p><div class="flex"><button type="button" data-discord-toggle>'+ (opt()?'Disable':'Enable')+' refresh</button><button type="button" data-discord-refresh'+(busy?' disabled':'')+'>'+(busy?'Refreshing…':'Refresh now')+'</button></div><small data-discord-refresh-status role="status" aria-live="polite">'+esc(busy?'Checking feed…':refreshCompletedAt?'Last checked '+timeText(refreshCompletedAt)+(error?' · Check failed':' · '+rows.length+' accepted reports in snapshot'):'Not checked yet')+'</small>'+(error?'<p class="danger">'+esc(error)+'</p>':'')+kinds.map(([kind,title])=>reportGroup(rows,kind,title,recent[kind])).join('')+(sub==='Overview'?btn('go','All sightings','World|Sightings','quiet'):''));
}
async function refresh(manual=false){
 if(busy||(!manual&&(snapshot?.enabled===false||!opt()||!relevant()||document.hidden))||(!manual&&Date.now()-lastAttempt<120000))return;
 busy=true;lastAttempt=Date.now();
 for(const b of document.querySelectorAll('[data-discord-refresh]')){b.disabled=true;b.textContent='Refreshing…'}
 for(const el of document.querySelectorAll('[data-discord-refresh-status]'))el.textContent='Checking feed…';
 try{const res=await fetch('/api/discord-world-feed',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(40000)});if(!res.ok)throw Error(res.status===401?'Beta authentication required':res.status===404?'Feed route not available in this build':'Feed endpoint unavailable');const x=await res.json();if(!Array.isArray(x.reports)||!x.status)throw Error('Invalid feed response');snapshot=x;error='';latest()}
 catch(e){error=(e?.message==='Beta authentication required'||e?.message==='Feed route not available in this build'?e.message:'Discord feed unavailable')+'; any cached reports are stale.'}
 finally{busy=false;refreshCompletedAt=Date.now();for(const b of document.querySelectorAll('[data-discord-refresh]')){b.disabled=false;b.textContent='Refresh now'}for(const el of document.querySelectorAll('[data-discord-refresh-status]'))el.textContent='Last checked '+timeText(refreshCompletedAt)+(error?' · Check failed':' · '+(snapshot?.reports||[]).length+' accepted reports in snapshot');if(relevant()&&!calendarDialogOpen()&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))rerender()}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-discord-refresh],[data-discord-toggle],[data-discord-done],[data-discord-area],[data-discord-travel],[data-discord-hunt],[data-discord-local-preview]');if(!b)return;if(b.dataset.discordLocalPreview){const target=b.nextElementSibling;if(!target?.classList.contains('discord-local-map'))return;const opened=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',String(!opened));b.textContent=opened?'Preview local map':'Hide local map';target.hidden=opened;if(opened){target.replaceChildren();return}if(displayedReports().some(r=>exactArea(r)?.id===b.dataset.discordLocalPreview))window.v5ShowLocalAreaImage?.(b.dataset.discordLocalPreview,target);return}if(b.hasAttribute('data-discord-refresh')){refresh(true);return}if(b.hasAttribute('data-discord-toggle')){V().ui.discordFeedEnabledV5=!opt();save();rerender();if(opt())refresh(true);return}if(b.dataset.discordDone){const r=displayedReports().find(r=>r.id===b.dataset.discordDone&&r.kind!=='rotation');if(!r)return;const records=completed();if(!toggleCompletion(records,r,Date.now()))return;save();rerender();
 const control=document.querySelector('[data-discord-done="'+r.id+'"]'),history=control?.closest('[data-discord-history]');
 if(history)history.open=true;
 control?.focus({preventScroll:!history});return}if(b.dataset.discordHunt){const r=displayedReports().find(x=>x.id===b.dataset.discordHunt&&['alpha','swarm'].includes(x.kind));const a=r&&exactArea(r);if(a)window.v5OpenHuntingTask?.(r.species,a.id);return}if(b.dataset.discordTravel){const r=displayedReports().find(x=>x.id===b.dataset.discordTravel&&['alpha','swarm'].includes(x.kind));if(!r)return;const next=navigationDraft(r,V().drafts.pathGraphV5||{},typeof V5PathGraph==='undefined'?null:V5PathGraph,areas());if(!next)return;V().drafts.pathGraphV5=next;save();go('Adventure','Map connections');return}if(b.dataset.discordArea&&displayedReports().some(r=>exactArea(r)?.id===b.dataset.discordArea)){const u=V().ui.atlasV5??={layers:{},zoom:100,mode:'none'};u.areaDestination={id:b.dataset.discordArea,returnMode:b.dataset.discordAreaMode==='compact'?'compact':'overview'};u.areaPending=true;u.wikiDestination=null;u.wikiPending=false;u.mobileFocus=true;u.mode='none';save();go('Adventure','Map atlas')}});
const style=document.createElement('style');
style.textContent=`
.discord-last-phenomenon small{display:block;color:var(--muted)}
.discord-encounter{border:1px solid var(--border);border-radius:10px;padding:8px;margin:7px 0;min-width:0}
.discord-encounter-main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,142px),1fr));gap:8px;align-items:start}
.discord-encounter-summary,.discord-spot-preview{min-width:0;overflow-wrap:anywhere}
.discord-encounter-art{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.discord-encounter-art [data-official-art]{width:min(54px,100%)}
.discord-encounter-art small,.discord-spot-preview small,.discord-report-details small{display:block;color:var(--muted)}
.discord-spot-preview{border:1px dashed var(--border);border-radius:8px;padding:6px;background:var(--input)}
.discord-spot-preview>b,.discord-spot-preview>span{display:block}
.discord-spot-actions,.discord-card-actions{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin-top:6px}
.discord-spot-actions button,.discord-card-actions button{white-space:normal;font-size:.8rem;min-height:36px;padding:3px 7px}
.discord-spot-actions a{font-size:.78rem}
.discord-spot-preview [data-discord-local-preview]{margin-top:5px;font-size:.8rem;min-height:36px;white-space:normal}
.discord-local-map{margin-top:5px;overflow-wrap:anywhere;font-size:.78rem}
.discord-local-map img{display:block;width:100%;max-height:220px;object-fit:contain;image-rendering:pixelated}
.discord-report-details,.discord-coverage{font-size:.78rem;margin:4px 0}
.discord-completed{display:inline-block;margin-top:3px;padding:2px 6px;border-radius:7px;background:#174937;color:#a3f5c4;font-size:.8rem;font-weight:700}
html[data-theme=light] .discord-completed{background:#d7f5e2;color:#14613a}
`;
document.head.append(style);
for(const name of ['Overview','Sightings']){const old=renderers[name];if(typeof old==='function')renderers[name]=()=>panel()+old()}
setInterval(()=>refresh(),120000);
setInterval(()=>{if(!snapshot||!relevant()||calendarDialogOpen()||document.hidden||['INPUT','TEXTAREA','SELECT','BUTTON','A','SUMMARY'].includes(document.activeElement?.tagName))return;if(lastPaint!==paintSignature())rerender()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
rerender();
})();
