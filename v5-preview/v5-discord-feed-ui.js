/* Optional shared read-only Discord reports. No direct requests to Discord. */
(function(){
'use strict';
const kinds=[['alpha','Alphas'],['swarm','Swarms'],['pheno','Phenomena'],['rotation','Rotations']];
let snapshot=null,busy=false,lastAttempt=0,error='',lastPaint='',refreshQueued=false,refreshCompletedAt=0;
const areas=()=>typeof V5Routes!=='undefined'?V5Routes:[];
const completed=()=>V().drafts.discordCompletedV5??={};
const opt=()=>V().ui.discordFeedEnabledV5!==false;
const relevant=()=>['Overview','Timers','To-do','Sightings'].includes(sub);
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
function exactArea(r){const norm=x=>typeof x==='string'?x.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase():'';const region=norm(r.region),area=norm(r.area);if(!region||!area)return null;const a=areas().filter(x=>norm(x.region)===region&&norm(x.name)===area);return a.length===1?a[0]:null}
function reportLink(r){return typeof r.messageUrl==='string'&&/^https:\/\/discord\.com\/channels\/\d{17,20}\/\d{17,20}\/\d{17,20}$/.test(r.messageUrl)&&r.messageUrl.endsWith('/'+r.id)?L(r.messageUrl,'Original Discord report'):''}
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
 return {completion,timing,history:completion==='done'||timing==='expired'};
}
function splitReports(rows,kind,records,isFresh,now){
 const live=[],history=[];
 for(const r of rows.filter(x=>x.kind===kind).sort((a,b)=>b.observedAt-a.observedAt)){
  const state=reportState(r,records,isFresh,now);
  (state.history?history:live).push({r,state});
 }
 const rank={window:0,unknown:1,stale:2,expired:3};
 live.sort((a,b)=>rank[a.state.timing]-rank[b.state.timing]||b.r.observedAt-a.r.observedAt);
 return {live,history};
}
function row(r){
 const art=V().ui.externalArtworkV5!==false?V5ArtworkSources.markup(V5ArtworkSources.officialReference(r.species,typeof names==='undefined'?[]:names,r.kind==='alpha'?'alpha':'normal'),88):'';
 const area=exactArea(r),state=reportState(r,completed(),fresh(r.kind),Date.now()),done=state.completion==='done',active=state.timing==='window';
 const stateLabel={stale:'Source stale',unknown:'Expiry unknown',window:'Within estimated window',expired:'Past estimated expiry'}[state.timing];
 const completionNotice=state.completion==='changed'?'Report changed since completion — review again':state.completion==='legacy'?'Previously marked; confirm this exact report':'';
 const next=r.nextAlphaWindow,window=next&&Number.isFinite(next.from)&&Number.isFinite(next.to)&&next.to>next.from?'<small>Reported next Alpha window: '+esc(timeText(next.from)+' – '+timeText(next.to))+' · '+(fresh(r.kind)&&next.to>Date.now()?'estimate only':'historical estimate')+'</small>':'';
 const gallery=V5ArtworkSources.gallery(r.species),hunt=area&&typeof globalThis.v5OpenHuntingTask==='function'&&V5ArtworkSources.officialReference(r.species,names)?'<button type="button" data-discord-hunt="'+esc(r.id)+'">Open spot in Hunting</button>':'';
 const detail=[r.ability?'Ability: '+r.ability:'',r.eggGroup?'Egg group: '+r.eggGroup:'',Number.isFinite(r.maleRatio)?'Male ratio: '+r.maleRatio+'%':''].filter(Boolean);
 return '<div class="vrow" data-discord-report="'+esc(r.id)+'"><div>'+art+'<b>'+V5ReferenceIcons.icon(r.kind)+esc(r.title)+'</b><small>'+esc(r.region+' · '+r.area)+'</small>'+(r.approach?'<small>Reported approach: '+esc(r.approach)+'</small>':'')+'<small>'+esc(stateLabel)+' · '+esc(timeText(r.observedAt))+'</small>'+(done?'<span class="discord-completed" data-discord-completed role="status" aria-label="Completed for this character">✓ Completed</span>':completionNotice?'<small>'+esc(completionNotice)+'</small>':'')+(active&&!done?clockMarkup(r.expiresAt):'')+(r.hm?'<small>HMs: '+esc(r.hm)+'</small>':'')+(r.notes?'<small>'+esc(r.notes)+'</small>':'')+(r.shinyTier!==''&&r.shinyTier!=null?'<small>Shiny tier: '+esc(r.shinyTier)+'</small>':'')+window+(detail.length||r.moves?.length||r.hasRouteIllustration?'<details><summary>Reported encounter details</summary>'+detail.map(x=>'<small>'+esc(x)+'</small>').join('')+(r.moves?.length?'<small>Reported moveset</small><ul>'+r.moves.map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul>':'')+(r.hasRouteIllustration?'<small>Provider included route artwork. View original notification in Discord; artwork is not copied into the companion.</small>':'')+'</details>':'')+reportLink(r)+(gallery?'<small>'+L(gallery,'External official artwork gallery')+'</small>':'')+'</div><div class="flex">'+hunt+(area?'<button type="button" data-discord-area="'+esc(area.id)+'">Map</button><button type="button" data-discord-travel="'+esc(r.id)+'">Navigate</button>':'<small>Area match unresolved</small>')+'<button type="button" data-discord-done="'+esc(r.id)+'">'+(done?'Undo':state.completion==='legacy'?'Confirm completion':'Mark done')+'</button></div></div>';
}
function rotation(r){return '<div class="vrow"><div><b>Latest reported rotations</b><small>'+esc(timeText(r.observedAt))+' · '+esc(status('rotation'))+'</small>'+r.sections.filter(s=>sub!=='Overview'||s.name!=='Legendary Roamers').map(s=>'<p><b>'+esc(s.name)+'</b><small>'+esc(s.undiscovered?'Undiscovered':s.value)+'</small></p>').join('')+(fresh('rotation')&&r.expiresAt>Date.now()?'<small>Reported next feed rotation: '+clockMarkup(r.expiresAt)+'</small>':'')+reportLink(r)+'</div></div>'}
function paintSignature(){return JSON.stringify([kinds.map(([kind])=>status(kind)),(snapshot?.reports||[]).map(r=>[r.id,fresh(r.kind),Number.isFinite(r.expiresAt)&&r.expiresAt<=Date.now(),r.nextAlphaWindow?.to<=Date.now()])])}
function queueRefresh(){
 if(refreshQueued||busy||snapshot?.enabled===false||!opt()||!relevant()||document.hidden||Date.now()-lastAttempt<120000)return;
 refreshQueued=true;queueMicrotask(()=>{refreshQueued=false;refresh()});
}
function reportGroup(rows,kind,title){
 const matches=rows.filter(r=>r.kind===kind);
 const header='<h3>'+title+'</h3><small>'+esc(status(kind))+'</small>';
 if(kind==='pheno')return header+'<p><small>Phenomena connection checks are available. Live event cards await a verified notification format; no inferred spawn or timer.</small></p>';
 if(kind==='rotation')return header+(matches.length?rotation(matches[0]):'<p><small>No accepted report.</small></p>');
 const q=splitReports(matches,kind,completed(),fresh(kind),Date.now());
 const open=q.live.filter(x=>x.state.timing==='window').length,uncertain=q.live.length-open;
 // Keep freshly completed, non-expired encounters visible, without counting them as open.
 const recentDone=q.history.filter(x=>x.state.completion==='done'&&['window','unknown'].includes(x.state.timing));
 const hiddenHistory=q.history.filter(x=>!recentDone.includes(x));
 const visible=[...q.live,...recentDone];
 const swarmNote=kind==='swarm'?'<p><small data-discord-swarm-coverage>'+open+' open estimated '+(open===1?'window':'windows')+' · '+uncertain+' uncertain or stale · '+q.history.length+' past or completed. Based on the latest 20 notifications available in this feed, not every swarm in the game.</small></p>':'';

 return header+swarmNote+(visible.length?visible.slice(0,20).map(x=>row(x.r)).join(''):'<p><small>No unfinished current or uncertain reports in the fetched snapshot.</small></p>')+(hiddenHistory.length?'<details><summary>Completed / past estimated window ('+hiddenHistory.length+')</summary>'+hiddenHistory.slice(0,20).map(x=>row(x.r)).join('')+'</details>':'');
}
function panel(){
 queueRefresh();lastPaint=paintSignature();
 const rows=snapshot?.reports||[];
 return card('Community world reports','<p><small>Source: '+L(source,'Alphapedia')+' · Community reports, not verified game state. No reports do not prove no encounters. Completion is a manual character record, not a spawn timer.</small></p><div class="flex"><button type="button" data-discord-toggle>'+ (opt()?'Disable':'Enable')+' refresh</button><button type="button" data-discord-refresh'+(busy?' disabled':'')+'>'+(busy?'Refreshing…':'Refresh now')+'</button></div><small data-discord-refresh-status role="status" aria-live="polite">'+esc(busy?'Checking feed…':refreshCompletedAt?'Last checked '+timeText(refreshCompletedAt)+(error?' · Check failed':' · '+rows.length+' accepted reports in snapshot'):'Not checked yet')+'</small>'+(error?'<p class="danger">'+esc(error)+'</p>':'')+kinds.map(([kind,title])=>reportGroup(rows,kind,title)).join(''));
}
async function refresh(manual=false){
 if(busy||(!manual&&(snapshot?.enabled===false||!opt()||!relevant()||document.hidden))||(!manual&&Date.now()-lastAttempt<120000))return;
 busy=true;lastAttempt=Date.now();
 for(const b of document.querySelectorAll('[data-discord-refresh]')){b.disabled=true;b.textContent='Refreshing…'}
 for(const el of document.querySelectorAll('[data-discord-refresh-status]'))el.textContent='Checking feed…';
 try{const res=await fetch('/api/discord-world-feed',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(40000)});if(!res.ok)throw Error(res.status===401?'Beta authentication required':res.status===404?'Feed route not available in this build':'Feed endpoint unavailable');const x=await res.json();if(!Array.isArray(x.reports)||!x.status)throw Error('Invalid feed response');snapshot=x;error=''}
 catch(e){error=(e?.message==='Beta authentication required'||e?.message==='Feed route not available in this build'?e.message:'Discord feed unavailable')+'; any cached reports are stale.'}
 finally{busy=false;refreshCompletedAt=Date.now();for(const b of document.querySelectorAll('[data-discord-refresh]')){b.disabled=false;b.textContent='Refresh now'}for(const el of document.querySelectorAll('[data-discord-refresh-status]'))el.textContent='Last checked '+timeText(refreshCompletedAt)+(error?' · Check failed':' · '+(snapshot?.reports||[]).length+' accepted reports in snapshot');if(relevant()&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))rerender()}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-discord-refresh],[data-discord-toggle],[data-discord-done],[data-discord-area],[data-discord-travel],[data-discord-hunt]');if(!b)return;if(b.hasAttribute('data-discord-refresh')){refresh(true);return}if(b.hasAttribute('data-discord-toggle')){V().ui.discordFeedEnabledV5=!opt();save();rerender();if(opt())refresh(true);return}if(b.dataset.discordDone){const r=(snapshot?.reports||[]).find(r=>r.id===b.dataset.discordDone&&r.kind!=='rotation');if(!r)return;const records=completed();if(!toggleCompletion(records,r,Date.now()))return;save();rerender();return}if(b.dataset.discordHunt){const r=(snapshot?.reports||[]).find(x=>x.id===b.dataset.discordHunt&&['alpha','swarm'].includes(x.kind));const a=r&&exactArea(r);if(a)window.v5OpenHuntingTask?.(r.species,a.id);return}if(b.dataset.discordTravel){const r=(snapshot?.reports||[]).find(x=>x.id===b.dataset.discordTravel&&['alpha','swarm'].includes(x.kind));if(!r)return;const next=navigationDraft(r,V().drafts.pathGraphV5||{},typeof V5PathGraph==='undefined'?null:V5PathGraph,areas());if(!next)return;V().drafts.pathGraphV5=next;save();go('Adventure','Map connections');return}if(b.dataset.discordArea&&(snapshot?.reports||[]).some(r=>exactArea(r)?.id===b.dataset.discordArea)){const u=V().ui.atlasV5??={layers:{},zoom:100,mode:'none'};u.areaDestination={id:b.dataset.discordArea,returnMode:'overview'};u.areaPending=true;u.wikiDestination=null;u.wikiPending=false;u.mobileFocus=true;u.mode='none';save();go('Adventure','Map atlas')}});
for(const name of ['Overview','Timers','To-do','Sightings']){const old=renderers[name];if(typeof old==='function')renderers[name]=()=>panel()+old()}
setInterval(()=>refresh(),120000);
setInterval(()=>{if(!snapshot||!relevant()||document.hidden||['INPUT','TEXTAREA','SELECT','BUTTON','A','SUMMARY'].includes(document.activeElement?.tagName))return;if(lastPaint!==paintSignature())rerender()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
rerender();
})();
