/* Optional shared read-only Discord reports. No direct requests to Discord. */
(function(){
'use strict';
const kinds=[['alpha','Alphas'],['swarm','Swarms'],['pheno','Phenomena'],['rotation','Rotations']];
let snapshot=null,busy=false,lastAttempt=0,error='',lastPaint='',refreshQueued=false,refreshCompletedAt=0,reportFingerprint='',reportRevision=0;
const areas=()=>typeof V5Routes!=='undefined'?V5Routes:[];
const completed=()=>V().drafts.discordCompletedV5??={};
const opt=()=>V().ui.discordFeedEnabledV5!==false;
const relevant=()=>currentModule==='Dashboard'&&sub==='Overview';
const calendarDialogOpen=()=>!!document.querySelector('.calendar-timeline-dialog[open]');
const source='https://alpha.pokemmotools.org/';
const diagnosticLabels={'server-disabled':'Server feed not enabled — Railway configuration required','configuration-invalid':'Server feed configuration invalid','bot-credential-rejected':'Discord bot credential rejected','channel-permission-denied':'Bot cannot read channel — check permissions','channel-not-found':'Discord channel not found','rate-limited':'Discord rate limited — waiting for next refresh','provider-unavailable':'Discord read failed','no-matching-reports':'Messages received but none matched the approved webhook and format','components-format-unrecognized':'Components V2 received; report layout not recognized','trusted-no-embeds':'Trusted messages received without embeds — check Discord Message Content Intent or provider message format','channel-empty':'Channel is empty','not-configured':'Channel/webhook pair not configured','not-fetched':'Not fetched','unsupported':'Unsupported · awaiting validated payload','phenomena-format-pending':'Discord format not verified','public-reports-received':'Alphapedia Phenomena page checked','public-no-reports':'No public phenomenon reports listed','public-feed-unavailable':'Couldn’t read Alphapedia’s Phenomena page'};
function statusLabel(s,kind,{now=Date.now(),error='',enabled=true}={}){
 const label=s?.code&&diagnosticLabels[s.code];
 const details=kind==='pheno'&&s?.configured&&s?.code==='phenomena-format-pending'? ' · '+s.trusted+' matching webhook messages':Number.isInteger(s?.received)?' · '+s.accepted+' / '+s.received+' accepted':'';
 // Never present a successful historical fetch as a current result. Preserve failure reasons.
 const cached=!!s?.last&&['reports-received','no-matching-reports','channel-empty','phenomena-format-pending','trusted-no-embeds','components-format-unrecognized','public-reports-received','public-no-reports'].includes(s.code);
 if(cached&&(error||s.stale||now-s.last>240000))return 'Stale · check source'+(label?' · Last result: '+label+details:' · Last fetched '+timeText(s.last));
 if(label)return label+details;
 if(error||s?.stale&&s?.last)return 'Stale · check source';
 return s?.last?'Fetched '+timeText(s.last):enabled?'Waiting for feed check':'Automatic refresh paused';
}
function status(kind){return statusLabel(snapshot?.status?.[kind],kind,{error,enabled:opt()})}
function fresh(kind){const s=snapshot?.status?.[kind];return s?.supported!==false&&s?.configured!==false&&!!s?.last&&!s.stale&&Date.now()-s.last<=240000&&!error}
// Compact references persist only for this browser tab and character, not in app backups.
const recentProfiles=new Map(),recentPhenomena=new Map();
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
function phenomena(){
 const owner=state.current,key='v5:last-community-phenomena:'+owner;
 let prior=recentPhenomena.get(owner);
 if(!prior){try{prior=JSON.parse(sessionStorage.getItem(key)||'{}')}catch{prior={}}}
 const rows=snapshot?.enabled===false?[]:snapshot?.reports||[],next=V5LatestWorldReports.choosePhenomena(rows,prior,Date.now());
 recentPhenomena.set(owner,next);
 if(JSON.stringify(prior)!==JSON.stringify(next))try{sessionStorage.setItem(key,JSON.stringify(next))}catch{}
 return ['Dust','Grass','Shadow','Water'].flatMap(type=>{
  const r=next[type];return r?[rows.find(x=>x.kind==='pheno'&&x.id===r.id)||r]:[];
 });
}
function displayedReports(){
 const live=snapshot?.reports||[],seen=new Set(live.map(x=>x.id));
 return [...live,...Object.values(latest()).filter(x=>!seen.has(x.id)),...phenomena().filter(x=>!seen.has(x.id))];
}
function isCurrent(r){
 return opt()&&fresh(r.kind)&&(snapshot?.reports||[]).some(x=>x.kind===r.kind&&x.id===r.id&&x.observedAt===r.observedAt);
}
function exactArea(r){return V5LatestWorldReports.exactArea(r,areas())}
function reportLink(r,label='Original Discord report'){return typeof r.messageUrl==='string'&&/^https:\/\/discord\.com\/channels\/\d{17,20}\/\d{17,20}\/\d{17,20}$/.test(r.messageUrl)&&r.messageUrl.endsWith('/'+r.id)?L(r.messageUrl,label):''}
function providerLocationLink(r){
 const url=V5LatestWorldReports.alphapediaLocationUrl(r);
 if(!url)return '';
 return L(url,V5LatestWorldReports.unknownLocation(r.area)?'Alphapedia possible-location source':'Alphapedia source');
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
 return {completion,timing,history:timing==='expired'||(completion==='done'&&(!['alpha','swarm'].includes(r.kind)||timing==='stale'))};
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
 const connections=(area?.connections||[]).filter(x=>x.referenceOnly!==true&&typeof x.name==='string'&&x.name.trim()).slice(0,12);
 const link=area?.map?.url||area?.source?.url;
 const sourceLink=typeof link==='string'&&/^https:\/\/(?:pokemmo\.shoutwiki\.com|pokemmo\.wiki)\//i.test(link)?L(link,'Area reference'):'';
 const routes=connections.length?'<details class="discord-access"><summary>Area approaches ('+connections.length+')</summary>'+connections.map(x=>{const href=V5LatestWorldReports.connectionMapUrl(area.region,x,areas());return '<small>'+(href?'<a data-discord-connection-map href="'+esc(href)+'">'+esc(x.name)+'</a>':esc(x.name))+(x.direction?' · '+esc(x.direction):'')+(x.requires?.length?' · '+esc(x.requires.join(', ')):'')+(x.note?' · '+esc(x.note):'')+'</small>'}).join('')+'<small>Source-listed connections only; actual access and encounter tile are unverified.</small>'+sourceLink+'</details>':sourceLink;
 return '<small data-discord-hm>Reported HMs: '+esc(hm)+'</small>'+routes;
}
function ageLabel(at){
 const m=Math.max(0,Math.floor((Date.now()-at)/60000));
 return m<1?'Just reported':m<60?m+' min ago':m<1440?Math.floor(m/60)+' hr ago':Math.floor(m/1440)+'d ago';
}
function row(r,featured=false,embedded=false){
 const ref=V5ArtworkSources.officialReference(r.species,typeof names==='undefined'?[]:names,r.kind==='alpha'?'alpha':'normal');
 const art=V().ui.externalArtworkV5!==false?V5ArtworkSources.markup(ref,88,{captions:false}):'';
 const area=exactArea(r),state=reportState(r,completed(),featured?isCurrent(r):fresh(r.kind),Date.now()),done=state.completion==='done',active=state.timing==='window',pheno=r.kind==='pheno',publicReport=r.publicReport===true;
 const stateLabel={stale:'Last reported · current status unverified',unknown:publicReport?'Latest report · expiry unknown':'Expiry unknown',window:'Within estimated window',expired:'Last reported · estimated window ended'}[state.timing];
 const badge={stale:'Last reported',unknown:'Expiry unknown',window:'Estimated window',expired:'Window ended'}[state.timing];
 const completionNotice=state.completion==='changed'?'Report changed since completion — review again':state.completion==='legacy'?'Previously marked; confirm this exact report':'';
 const next=r.nextAlphaWindow,window=next&&Number.isFinite(next.from)&&Number.isFinite(next.to)&&next.to>next.from?'<small>Reported next Alpha window: '+esc(timeText(next.from)+' – '+timeText(next.to))+' · '+(fresh(r.kind)&&next.to>Date.now()?'estimate only':'historical estimate')+'</small>':'';
 const destination=V5LatestWorldReports.sightingDestination(r,areas());
 const gallery=V5ArtworkSources.gallery(r.species),hunt=!pheno&&!destination?.mapArea&&area&&typeof globalThis.v5OpenHuntingTask==='function'&&ref?'<button type="button" data-discord-hunt="'+esc(r.id)+'">Hunting</button>':'';
 const tierBadge=!pheno&&typeof V5ShinyTiers!=='undefined'?V5ShinyTiers.alertBadge(r.kind==='alpha'?'Alpha':'Swarm',r.species):'';
 const detail=[...V5LatestWorldReports.reportFacts(r).map(([k,v])=>(k==='Shiny tier'?'Provider-reported shiny tier':k)+': '+v),r.notes].filter(Boolean);
 const mapButton=destination&&!embedded?'<a class="discord-native-map" data-discord-native-map href="'+esc(V5LatestWorldReports.areaMapUrl({region:destination.region,name:destination.mapArea||destination.area}))+'">Area map</a>':area&&!embedded&&pheno?'<button type="button" data-discord-area="'+esc(area.id)+'" data-discord-area-mode="overview">Map</button>':'';
 const localMapArea=destination?{region:destination.region,name:destination.mapArea||destination.area}:area&&!area.referenceOnly?area:null;
 const previewUrl=V5LatestWorldReports.sightingMapUrl(localMapArea);
 const mapPreview=previewUrl?'<div class="sighting-inline-map" data-discord-inline-map><iframe loading="lazy" title="'+esc(localMapArea.name+' area map')+'" src="'+esc(previewUrl)+'"></iframe><small>Area map · exact encounter spot unverified</small></div>':'';
 const mapPanel=mapPreview?(featured||embedded?mapPreview:'<details class="discord-map-disclosure"><summary>Show area map</summary>'+mapPreview+'</details>'):'<small class="sighting-map-unavailable">Exact area not matched; no local map available.</small>';
 const reportedImage=r.hasRouteIllustration||r.hasReportMedia?reportLink(r,'Original illustration'):'';
 const providerMap=providerLocationLink(r);
 const location='<div class="discord-spot-preview" data-discord-spot="area-only"><b>'+esc(r.area)+'</b>'+
  '<small>Exact spot not verified</small>'+(destination?.mapArea?'<small>Travel directions reach '+esc(destination.area)+'; the map opens '+esc(destination.mapArea)+'. Final chamber access is unverified.</small>':'')+(r.approach?'<small>Reported approach: '+esc(r.approach)+'</small>':'')+
  encounterAccess(r,area)+(providerMap||reportedImage?'<div class="discord-spot-actions">'+providerMap+reportedImage+'</div>':'')+(area&&!destination?.mapArea?'<button type="button" data-discord-local-preview="'+esc(area.id)+'" aria-expanded="false">Preview local map</button><div class="discord-local-map" hidden aria-live="polite"></div>':'')+'</div>';
 const fullDetails='<details class="discord-report-details"'+(embedded?' open':'')+'><summary>Report details</summary><small>'+esc(stateLabel)+' · '+esc(timeText(r.observedAt))+(publicReport?' (approx.)':'')+'</small>'+
  location+detail.map(x=>'<small>'+esc(x)+'</small>').join('')+
  (r.moves?.length?'<small>Reported moveset</small><ul>'+r.moves.map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul>':'')+window+
  ((r.hasRouteIllustration||r.hasReportMedia)?'<small>The original may include provider artwork. It is not copied or treated as verified tile data.</small>':'')+
  (publicReport?L(source+'pheno-list','Alphapedia Phenomena'):reportLink(r))+(gallery?'<small>'+L(gallery,'External official artwork gallery')+'</small>':'')+
  (art?'<small>Artwork © The Pokémon Company · PokéAPI'+(r.kind==='alpha'?' · Illustrative Alpha aura':'')+'</small>':'')+(hunt&&!embedded?'<div class="discord-optional-action">'+hunt+'</div>':'')+'</details>';
 const type=pheno?(r.phenomenonType?r.phenomenonType+' phenomenon':'Phenomenon'):r.kind==='swarm'?'Swarm':'Alpha';
 const place=[r.region,r.area].filter(Boolean).join(' · '),main=mapButton;
 return '<article class="discord-encounter" data-discord-kind="'+esc(r.kind)+'" data-discord-report="'+esc(r.id)+'"><div class="discord-card-labels"><span class="discord-kind-chip">'+V5ReferenceIcons.icon(r.kind)+esc(type)+'</span>'+
  (done?'<span class="discord-completed" role="status">✓ Completed</span>':'<span class="discord-timing-chip" data-discord-timing="'+esc(state.timing)+'">'+esc(badge)+'</span>')+'</div>'+
  '<div class="discord-encounter-main">'+(art?'<div class="discord-encounter-art">'+art+'</div>':'')+'<div class="discord-encounter-summary"><b class="discord-title">'+esc(r.title)+'</b>'+tierBadge+
  '<span class="discord-place">'+esc(place)+'</span><small class="discord-age" data-discord-age="'+esc(r.observedAt)+'" title="'+esc(timeText(r.observedAt))+'">'+esc(ageLabel(r.observedAt))+'</small>'+
  (active&&!done?clockMarkup(r.expiresAt):'')+(completionNotice?'<small>'+esc(completionNotice)+'</small>':'')+'</div></div>'+
  (embedded?'':'<div class="discord-card-actions">'+main+(destination?'<button type="button" data-discord-travel="'+esc(r.id)+'">Directions</button>':'')+
  (!pheno?'<button type="button" data-discord-done="'+esc(r.id)+'">'+(done?'Undo completion':state.completion==='legacy'?'Confirm completion':'Mark done')+'</button>':'')+'</div>')+
  mapPanel+fullDetails+'</article>';
}
function rotation(r){
 const active=isCurrent(r)&&r.expiresAt>Date.now();
 return '<article class="discord-encounter" data-discord-kind="rotation"><div class="discord-card-labels"><b>Latest reported rotations</b><span class="discord-timing-chip" data-discord-timing="'+(active?'window':'stale')+'">'+(active?'Estimated window':'Last reported')+'</span></div>'+
  '<small class="discord-age" data-discord-age="'+esc(r.observedAt)+'" title="'+esc(timeText(r.observedAt))+'">'+esc(ageLabel(r.observedAt))+'</small>'+
  '<dl class="discord-rotation-list">'+r.sections.filter(s=>sub!=='Overview'||s.name!=='Legendary Roamers').map(s=>'<div><dt>'+esc(s.name)+'</dt><dd>'+esc(s.undiscovered?'Undiscovered':s.value)+'</dd></div>').join('')+'</dl>'+
  (active?'<small>Estimated next rotation '+clockMarkup(r.expiresAt)+'</small>':'')+reportLink(r)+'</article>';
}
// A feed check may update diagnostic timestamps without changing a
// report, its active/expired state, or the user's completion. Keep that
// distinct from a card repaint so open map iframes retain their camera.
function paintSignature(){return JSON.stringify([reportRevision,opt(),snapshot?.enabled,error,(snapshot?.reports||[]).map(r=>[r.id,fresh(r.kind),Number.isFinite(r.expiresAt)&&r.expiresAt<=Date.now(),r.nextAlphaWindow?.to<=Date.now()])])}
function refreshFeedDiagnostics(){
 for(const el of document.querySelectorAll('[data-discord-status-kind]')){
  const kind=el.dataset.discordStatusKind;
  if(kinds.some(([k])=>k===kind))el.textContent=status(kind);
 }
}
function queueRefresh(){
 if(refreshQueued||busy||snapshot?.enabled===false||!opt()||!relevant()||document.hidden||Date.now()-lastAttempt<120000)return;
 refreshQueued=true;queueMicrotask(()=>{refreshQueued=false;refresh()});
}
const localKind={alpha:'Alpha',swarm:'Swarm',pheno:'Phenomenon'};
function localSighting(kind){
 const pool=V().drafts.eventHubV5?.reports||[];
 return pool.filter(x=>x.kind===localKind[kind]&&x.observedAt<=Date.now()).reduce((a,b)=>!a||b.observedAt>=a.observedAt?b:a,null);
}
function localReportTools(kind){
 const rotation=kind==='rotation',name=localKind[kind],report=rotation?V5Rotations.latest(V().drafts.rotationsObservedV5?.rows||[])[0]:localSighting(kind);
 const label=rotation?'Add rotation sighting':'Add '+name.toLowerCase()+' sighting';
 const target=!rotation&&report?V5LatestWorldReports.localSightingDestination(report,areas()):null;
 const navigation=target?'<div class="discord-card-actions"><a data-discord-local-native-map href="'+esc(V5LatestWorldReports.areaMapUrl({region:target.region,name:target.mapArea||target.area}))+'">Area map</a><button type="button" data-discord-local-travel="'+esc(kind)+'" data-discord-local-id="'+esc(report.id)+'">Directions</button></div>':'';

 const summary=!report?'':rotation?'<small><b>Latest local observation:</b> '+esc(report.label+' · '+V5Rotations.siteInfo(report.site).name+' · '+report.area+' · '+timeText(report.at))+'<br>'+esc(V5Rotations.status(report))+'</small>':
  '<small><b>Latest local sighting:</b> '+esc(report.label+' · '+report.region+' · '+report.area+' · '+timeText(report.observedAt))+'<br>'+esc(V5Events.status(report))+'</small>'+(typeof V5ShinyTiers==='undefined'?'':V5ShinyTiers.alertBadge(name,report.label))+(report.completedAt?'<small>Completed for this character</small>':!report.endedAt&&report.expiresAt>Date.now()?clockMarkup(report.expiresAt):'')+(window.v5LocalSightingCompletionButton?.(report)||'');
 const form=rotation?window.v5LocalRotationForm?.():window.v5LocalSightingForm?.(name);
 return '<div data-local-sighting-kind="'+kind+'">'+summary+navigation+(form?details(label,'<p><small>Saved only for this character. Nothing is posted to the community feed.</small></p>'+form,'world-local-report-'+kind):'')+'</div>';
}
function reportGroup(rows,kind,title,newest){
 const matches=rows.filter(r=>r.kind===kind),overview=!V().ui.discordShowAllV5,featured=body=>'<div class="discord-featured" data-discord-latest="'+kind+'">'+body+'</div>';
 const historyLink=V5LatestWorldReports.historyUrl(kind);
 const wrap=body=>'<section class="discord-kind-group" data-discord-group="'+kind+'"><h3>'+title+'</h3>'+body+(historyLink?'<small class="discord-history-link">'+L(historyLink,'Alphapedia history')+'</small>':'')+localReportTools(kind)+'</section>';
 if(kind==='pheno'){
  const byType=phenomena(),selected=byType.length?byType:newest?[newest]:[];
  return wrap(selected.length?featured(selected.map(r=>row(r,true)).join('')):'<p class="discord-empty"><b>No phenomenon report loaded</b><small data-discord-status-kind="'+kind+'">'+esc(status(kind))+'</small>'+L(source+'pheno-list','View Alphapedia Phenomena')+'</p>');
 }
 if(kind==='rotation')return wrap((newest?featured(rotation(newest)):'<p class="discord-empty">No community rotation report loaded.</p>')+(window.v5LocalRotationDetails?.()||''));
 if(overview)return wrap(newest?featured(row(newest,true)):'<p class="discord-empty">No community sighting loaded.</p>');
 const q=splitReports(matches,kind,completed(),fresh(kind),Date.now());
 // Pin the latest only when the existing active list would otherwise hide it.
 const pinned=newest&&!q.live.some(e=>e.r.id===newest.id)?newest:null;
 const history=q.history.filter(x=>x.r.id!==pinned?.id);
 const open=q.live.filter(x=>x.state.timing==='window'&&x.state.completion!=='done').length,uncertain=q.live.filter(x=>x.state.timing!=='window'&&x.state.completion!=='done').length;
 const swarmNote=kind==='swarm'?'<details class="discord-coverage"><summary>Feed coverage</summary><small data-discord-swarm-coverage>'+open+' open estimated '+(open===1?'window':'windows')+' · '+uncertain+' uncertain or stale · '+(q.history.length+q.live.filter(x=>x.state.completion==='done').length)+' past or completed. Based on the latest 20 notifications available in this feed, not every swarm in the game.</small></details>':'';
 return wrap((pinned?featured(row(pinned,true)):'')+
  (q.live.length?'<div class="discord-featured">'+q.live.slice(0,20).map(x=>row(x.r)).join('')+'</div>':pinned?'':'<p class="discord-empty">No community sighting loaded.</p>')+
  (history.length?'<details data-discord-history="'+kind+'"><summary>'+(kind==='alpha'?'Past or stale completed reports':'Completed / past estimated windows')+' ('+history.length+')</summary>'+history.slice(0,20).map(x=>row(x.r)).join('')+'</details>':'')+swarmNote);
}
window.v5CalendarCommunityWindows=()=>{
 queueRefresh();
 if(!opt())return [];
 const now=Date.now(),newest=latest(),active=(snapshot?.reports||[]).filter(r=>
  ['alpha','swarm','pheno'].includes(r.kind)&&fresh(r.kind)&&Number.isFinite(r.observedAt)&&r.observedAt<=now&&Number.isFinite(r.expiresAt)&&r.expiresAt>now);
 const rows=active.map(r=>[r,true]);
 const append=r=>{
  if(r&&!rows.some(([x])=>x.kind===r.kind&&x.id===r.id&&x.observedAt===r.observedAt))rows.push([r,isCurrent(r)&&r.expiresAt>now]);
 };
 // Public phenomena have no measured expiry. Keep the latest observation
 // for each distinct type, not just the newest phenomenon as a category.
 // Unknown windows remain points, never invented calendar durations.
 for(const [kind] of kinds)append(newest[kind]);
 for(const r of phenomena())append(r);
 const category={alpha:'Alpha',swarm:'Swarm',pheno:'Phenomenon',rotation:'Rotation'};
 return rows.map(([r,current])=>({name:r.title||r.species||(r.kind==='rotation'?'Reported rotations':r.area),kind:'sighting',at:r.observedAt,
  until:current?r.expiresAt:undefined,community:true,report:r,category:category[r.kind],current}));
};
// Read-only adapter: do not queue a refresh or reuse historical/unknown windows.
window.v5ForegroundWorldReports=(now=Date.now())=>V5ForegroundAlerts.eligibleReports(snapshot?.reports||[],{
 now,enabled:opt(),fresh,completion:r=>completionState(V().drafts.discordCompletedV5||{},r)
});
window.v5CalendarCommunityReportLink=reportLink;
window.v5CommunityProviderLocationLink=providerLocationLink;
function panel(){
 queueRefresh();lastPaint=paintSignature();
 const rows=snapshot?.reports||[],recent=latest(),all=V().ui.discordShowAllV5===true;
 const extras=['alpha','swarm'].some(kind=>rows.filter(r=>r.kind===kind).length>1);
 return card('Community world reports','<div class="discord-feed-toolbar"><small>'+L(source,'Alphapedia')+' · Community reports, not verified spawns</small><button type="button" data-discord-refresh'+(busy?' disabled':'')+'>'+(busy?'Refreshing…':'Refresh now')+'</button>'+(extras||all?'<button type="button" data-discord-show-all aria-pressed="'+all+'">'+(all?'Show latest reports':'All reports')+'</button>':'')+'</div>'+
  '<details class="discord-feed-settings" data-vdetails="discord-feed-settings"'+(V().ui['detail:discord-feed-settings']?' open':'')+'><summary>Feed details</summary><small data-discord-refresh-status role="status" aria-live="polite">'+esc(busy?'Checking feed…':refreshCompletedAt?'Last checked '+timeText(refreshCompletedAt)+(error?' · Check failed':' · '+rows.length+' accepted reports in snapshot'):'Not checked yet')+'</small>'+
  '<ul>'+kinds.map(([kind,title])=>'<li><b>'+title+':</b> <span data-discord-status-kind="'+kind+'">'+esc(status(kind))+'</span></li>').join('')+'</ul><button type="button" data-discord-toggle>'+ (opt()?'Disable':'Enable')+' refresh</button></details>'+
  (error?'<small class="danger">'+esc(error)+'</small>':'')+'<div class="discord-groups">'+kinds.map(([kind,title])=>reportGroup(rows,kind,title,recent[kind])).join('')+'</div>');
}
async function refresh(manual=false){
 if(busy||(!manual&&(snapshot?.enabled===false||!opt()||!relevant()||document.hidden))||(!manual&&Date.now()-lastAttempt<120000))return;
 busy=true;lastAttempt=Date.now();
 for(const b of document.querySelectorAll('[data-discord-refresh]')){b.disabled=true;b.textContent='Refreshing…'}
 for(const el of document.querySelectorAll('[data-discord-refresh-status]'))el.textContent='Checking feed…';
 try{const res=await fetch('/api/discord-world-feed',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(40000)});if(!res.ok)throw Error(res.status===401?'Beta authentication required':res.status===404?'Feed route not available in this build':'Feed endpoint unavailable');const x=await res.json();if(!Array.isArray(x.reports)||!x.status)throw Error('Invalid feed response');const signature=JSON.stringify(x.reports);if(signature!==reportFingerprint){reportRevision++;reportFingerprint=signature}snapshot=x;error='';latest()}
 catch(e){error=(e?.message==='Beta authentication required'||e?.message==='Feed route not available in this build'?e.message:'Discord feed unavailable')+'; any cached reports are stale.'}
 finally{busy=false;refreshCompletedAt=Date.now();for(const b of document.querySelectorAll('[data-discord-refresh]')){b.disabled=false;b.textContent='Refresh now'}for(const el of document.querySelectorAll('[data-discord-refresh-status]'))el.textContent='Last checked '+timeText(refreshCompletedAt)+(error?' · Check failed':' · '+(snapshot?.reports||[]).length+' accepted reports in snapshot');refreshFeedDiagnostics();if(relevant()&&!calendarDialogOpen()&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)&&lastPaint!==paintSignature())rerender()}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-discord-refresh],[data-discord-toggle],[data-discord-show-all],[data-discord-done],[data-discord-area],[data-discord-travel],[data-discord-local-travel],[data-discord-hunt],[data-discord-local-preview]');if(!b)return;if(b.dataset.discordLocalPreview){const target=b.nextElementSibling;if(!target?.classList.contains('discord-local-map'))return;const opened=b.getAttribute('aria-expanded')==='true';b.setAttribute('aria-expanded',String(!opened));b.textContent=opened?'Preview local map':'Hide local map';target.hidden=opened;if(opened){target.replaceChildren();return}if(displayedReports().some(r=>exactArea(r)?.id===b.dataset.discordLocalPreview))window.v5ShowLocalAreaImage?.(b.dataset.discordLocalPreview,target);return}if(b.hasAttribute('data-discord-show-all')){V().ui.discordShowAllV5=!V().ui.discordShowAllV5;save();rerender();document.querySelector('[data-discord-show-all]')?.focus({preventScroll:true});return}if(b.hasAttribute('data-discord-refresh')){refresh(true);return}if(b.hasAttribute('data-discord-toggle')){V().ui.discordFeedEnabledV5=!opt();save();rerender();if(opt())refresh(true);return}if(b.dataset.discordDone){const r=displayedReports().find(r=>r.id===b.dataset.discordDone&&r.kind!=='rotation');if(!r)return;const records=completed();if(!toggleCompletion(records,r,Date.now()))return;save();rerender();
 const control=document.querySelector('[data-discord-done="'+r.id+'"]'),history=control?.closest('[data-discord-history]');
 if(history)history.open=true;
 control?.focus({preventScroll:!history});return}if(b.dataset.discordHunt){const r=displayedReports().find(x=>x.id===b.dataset.discordHunt&&['alpha','swarm'].includes(x.kind));const a=r&&exactArea(r);if(a)window.v5OpenHuntingTask?.(r.species,a.id);return}if(b.dataset.discordLocalTravel){const r=localSighting(b.dataset.discordLocalTravel);if(!r||r.id!==b.dataset.discordLocalId)return;const target=V5LatestWorldReports.localSightingDestination(r,areas());if(target)window.V5FlyNavigation?.openSighting?.(target);return}if(b.dataset.discordTravel){const r=displayedReports().find(x=>x.id===b.dataset.discordTravel&&V5LatestWorldReports.sightingDestination(x,areas()));if(!r)return;window.V5FlyNavigation?.openSighting?.(r);return}if(b.dataset.discordArea&&displayedReports().some(r=>exactArea(r)?.id===b.dataset.discordArea)){const u=V().ui.atlasV5??={layers:{},zoom:100,mode:'none'};u.areaDestination={id:b.dataset.discordArea,returnMode:b.dataset.discordAreaMode==='compact'?'compact':'overview'};u.areaPending=true;u.wikiDestination=null;u.wikiPending=false;u.mobileFocus=true;u.mode='none';save();go('Adventure','Map atlas')}});
const style=document.createElement('style');
style.textContent=`
.discord-feed-toolbar,.discord-card-labels,.discord-card-actions{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
@media(min-width:850px){.discord-groups{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 14px}.discord-kind-group[data-discord-group=pheno],.discord-kind-group[data-discord-group=rotation]{grid-column:1/-1}}
.discord-kind-group{margin:10px 0;min-width:0}.discord-kind-group>h3{margin:0 0 5px}
.discord-featured{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:7px}
.discord-encounter{border:1px solid var(--border);border-inline-start:3px solid var(--signal,var(--border));border-radius:10px;padding:8px;margin:0;min-width:0;overflow-wrap:anywhere}
.discord-encounter[data-discord-kind=alpha]{--signal:#eb80a8}.discord-encounter[data-discord-kind=swarm]{--signal:#f1bd65}
.discord-encounter[data-discord-kind=pheno]{--signal:#69c5ed}.discord-encounter[data-discord-kind=rotation]{--signal:#93d6b4}
.discord-encounter-main{display:flex;gap:9px;align-items:center;margin:5px 0;min-width:0}
.discord-encounter-art{flex:0 0 39px}.discord-encounter-art [data-official-art]{width:39px}
.discord-encounter-summary{min-width:0}
.discord-title,.discord-place,.discord-age,.discord-feed-settings small,.discord-empty small,.discord-report-details small{display:block}
.discord-title{font-size:1rem;line-height:1.15}.discord-place{font-size:.89rem;font-weight:700;margin-top:2px}
.discord-age,.discord-feed-settings,.discord-report-details,.discord-coverage,.discord-empty small{font-size:.78rem;color:var(--muted)}
.discord-kind-chip,.discord-timing-chip,.discord-completed{display:inline-flex;align-items:center;gap:4px;border-radius:20px;padding:2px 6px;font-size:.73rem;font-weight:700}
.discord-kind-chip{border:1px solid var(--signal);color:var(--text)}.discord-kind-chip svg{width:13px;height:13px}
.discord-timing-chip{background:var(--input);color:var(--muted)}.discord-timing-chip[data-discord-timing=window]{background:#153c43;color:#a0edff}
.discord-card-actions{justify-content:flex-start;margin-top:5px}
.discord-card-actions button,.discord-feed-toolbar button,.discord-feed-settings button,.discord-spot-preview button,.discord-optional-action button{white-space:normal;font-size:.8rem;min-height:34px;padding:3px 7px}
.discord-card-actions button:first-child{border-color:var(--signal)}
.discord-native-map{display:inline-flex;align-items:center;min-height:34px;padding:3px 8px;border:1px solid var(--signal);border-radius:7px;font-size:.8rem;text-decoration:none}.discord-history-link{display:block;margin:4px 0}
.discord-report-details{margin:5px 0 0}.discord-report-details[open]{padding-top:2px}
.discord-report-details .discord-spot-preview{margin:4px 0;padding:5px 0;border-top:1px solid var(--border)}
.discord-local-map{margin-top:5px;overflow-wrap:anywhere;font-size:.78rem}
.discord-local-map img{display:block;width:100%;max-height:220px;object-fit:contain;image-rendering:pixelated}
.discord-rotation-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,140px),1fr));gap:5px 9px;margin:7px 0}
.discord-rotation-list dt{font-weight:700;font-size:.83rem}.discord-rotation-list dd{margin:0;color:var(--muted);font-size:.79rem}
.discord-kind-group [data-local-sighting-kind]{margin-top:5px}
.discord-kind-group [data-local-sighting-kind]>details:not([open]){margin:0;padding:2px 5px;background:none;border:0}
.discord-kind-group [data-local-sighting-kind]>details:not([open])>summary{font-size:.8rem}
.discord-feed-settings{margin:2px 0 4px}.discord-feed-settings ul{padding-inline-start:18px}
.discord-completed{background:#174937;color:#a3f5c4}
html[data-theme=light] .discord-completed{background:#d7f5e2;color:#14613a}
html[data-theme=light] .discord-timing-chip[data-discord-timing=window]{background:#d8f4fb;color:#0d5763}
`;
document.head.append(style);
const dashboard=renderers.Overview;if(typeof dashboard==='function')renderers.Overview=()=>panel()+dashboard();
V5VisibleTicker.add(120000,()=>refresh());
V5VisibleTicker.add(15000,()=>{if(!snapshot||!relevant()||calendarDialogOpen()||document.hidden||['INPUT','TEXTAREA','SELECT','BUTTON','A','SUMMARY'].includes(document.activeElement?.tagName))return;if(lastPaint!==paintSignature())rerender();else{refreshFeedDiagnostics();for(const el of document.querySelectorAll('[data-discord-age]'))el.textContent=ageLabel(Number(el.dataset.discordAge))}});

rerender();
})();
