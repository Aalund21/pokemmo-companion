/* Optional shared read-only Discord reports. No direct requests to Discord. */
(function(){
'use strict';
const kinds=[['alpha','Alphas'],['swarm','Swarms'],['pheno','Phenomena'],['rotation','Rotations']];
let snapshot=null,busy=false,lastAttempt=0,error='',lastPaint='',refreshQueued=false;
const areas=()=>typeof V5Routes!=='undefined'?V5Routes:[];
const completed=()=>V().drafts.discordCompletedV5??={};
const opt=()=>V().ui.discordFeedEnabledV5!==false;
const relevant=()=>['Overview','Sightings','Calendar'].includes(sub)||V().ui.foregroundAlertsV5?.enabled===true&&V().ui.foregroundAlertsV5?.world!==false;
const source='https://alpha.pokemmotools.org/';
const diagnosticLabels={'server-disabled':'Server feed not enabled — Railway configuration required','configuration-invalid':'Server feed configuration invalid','bot-credential-rejected':'Discord bot credential rejected','channel-permission-denied':'Bot cannot read channel — check permissions','channel-not-found':'Discord channel not found','rate-limited':'Discord rate limited — waiting for next refresh','provider-unavailable':'Discord read failed','no-matching-reports':'Messages received but none matched the approved webhook and format','channel-empty':'Channel is empty','not-configured':'Channel/webhook pair not configured','not-fetched':'Not fetched','unsupported':'Unsupported · awaiting validated payload','phenomena-format-pending':'Trusted notifications received · format validation pending'};
function diagnosticStatus(snap,kind,err,now,enabled){
 const s=snap?.status?.[kind];
 if(snap?.enabled===false)return diagnosticLabels[snap.code]||diagnosticLabels['server-disabled'];
 if(err)return 'Feed unavailable · last reports stale';
 if(!s)return enabled?'Waiting for feed check':'Automatic refresh paused';
 if(s.code==='no-matching-reports'&&Number.isInteger(s.trusted))return s.trusted===0?'Messages received; none from the configured webhook ('+s.received+' received). Check the publisher webhook ID.':s.trusted+' trusted messages · '+s.embeds+' with embeds · format not recognized. Review notification format.';
 if(kind==='pheno'&&s.configured&&s.code==='phenomena-format-pending')return diagnosticLabels['phenomena-format-pending']+' · '+s.trusted+' matching webhook messages';
 if(s.code&&diagnosticLabels[s.code])return diagnosticLabels[s.code]+(Number.isInteger(s.received)?' · '+s.accepted+' / '+s.received+' accepted':'');
 if(!enabled)return 'Refresh paused · cached report only';
 if(s.stale||s.last&&now-s.last>240000)return 'Stale · check source';
 if(s.last)return (enabled?'Fetched ':'Refresh paused · last fetched ')+timeText(s.last);
 return enabled?'Waiting for feed check':'Automatic refresh paused';
}
function status(kind){return diagnosticStatus(snapshot,kind,error,Date.now(),opt())}
function fresh(kind){const s=snapshot?.status?.[kind];return opt()&&snapshot?.enabled===true&&s?.supported!==false&&s?.configured!==false&&!!s?.last&&!s.stale&&Date.now()-s.last<=240000&&!error}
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
 const completionNotice=state.completion==='changed'?'Report changed since completion — review again':state.completion==='legacy'?'Previously marked; confirm this exact report':done?'Completed for this character':'';
 const next=r.nextAlphaWindow,window=next&&Number.isFinite(next.from)&&Number.isFinite(next.to)&&next.to>next.from?'<small>Reported next Alpha window: '+esc(timeText(next.from)+' – '+timeText(next.to))+' · '+(fresh(r.kind)&&next.to>Date.now()?'estimate only':'historical estimate')+'</small>':'';
 const gallery=V5ArtworkSources.gallery(r.species);
 const detail=[r.ability?'Ability: '+r.ability:'',r.eggGroup?'Egg group: '+r.eggGroup:'',Number.isFinite(r.maleRatio)?'Male ratio: '+r.maleRatio+'%':''].filter(Boolean);
 return '<div class="vrow" data-discord-report="'+esc(r.id)+'"><div>'+art+'<b>'+V5ReferenceIcons.icon(r.kind)+esc(r.title)+'</b><small>'+esc(r.region+' · '+r.area)+'</small>'+(r.approach?'<small>Reported approach: '+esc(r.approach)+'</small>':'')+'<small>'+esc(stateLabel)+' · '+esc(timeText(r.observedAt))+'</small>'+(completionNotice?'<small>'+esc(completionNotice)+'</small>':'')+(active&&!done?clockMarkup(r.expiresAt):'')+(r.hm?'<small>HMs: '+esc(r.hm)+'</small>':'')+(r.notes?'<small>'+esc(r.notes)+'</small>':'')+(r.shinyTier!==''&&r.shinyTier!=null?'<small>Shiny tier: '+esc(r.shinyTier)+'</small>':'')+window+(detail.length||r.moves?.length||r.hasRouteIllustration?'<details><summary>Reported encounter details</summary>'+detail.map(x=>'<small>'+esc(x)+'</small>').join('')+(r.moves?.length?'<small>Reported moveset</small><ul>'+r.moves.map(m=>'<li>'+esc(m)+'</li>').join('')+'</ul>':'')+(r.hasRouteIllustration?'<small>Provider included route artwork. View original notification in Discord; artwork is not copied into the companion.</small>':'')+'</details>':'')+reportLink(r)+(gallery?'<small>'+L(gallery,'External official artwork gallery')+'</small>':'')+'</div><div class="flex">'+(area?'<button type="button" data-discord-area="'+esc(area.id)+'">Map</button><button type="button" data-discord-travel="'+esc(r.id)+'">Navigate</button>':'<small>Area match unresolved</small>')+'<button type="button" data-discord-done="'+esc(r.id)+'">'+(done?'Undo completion':state.completion==='legacy'?'Confirm completion':'Mark done')+'</button></div></div>';
}
function rotation(r){return '<div class="vrow"><div><b>Latest reported rotations</b><small>'+esc(timeText(r.observedAt))+' · '+esc(status('rotation'))+'</small>'+r.sections.map(s=>'<p><b>'+esc(s.name)+'</b><small>'+esc(s.undiscovered?'Undiscovered':s.value)+'</small></p>').join('')+(fresh('rotation')&&r.expiresAt>Date.now()?'<small>Reported next rotation: '+clockMarkup(r.expiresAt)+'</small>':'')+reportLink(r)+'</div></div>'}
function paintSignature(){return JSON.stringify([error,snapshot?.enabled,kinds.map(([k])=>[k,snapshot?.status?.[k],fresh(k)]),(snapshot?.reports||[]).map(r=>[r,Number.isFinite(r.expiresAt)&&r.expiresAt<=Date.now(),r.nextAlphaWindow?.to<=Date.now()])])}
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
 return header+(q.live.length?q.live.slice(0,20).map(x=>row(x.r)).join(''):'<p><small>No unfinished current or uncertain reports in the fetched snapshot.</small></p>')+(q.history.length?'<details><summary>Completed / past estimated window ('+q.history.length+')</summary>'+q.history.slice(0,20).map(x=>row(x.r)).join('')+'</details>':'');
}
// Read-only calendar projection. Do not expose stale, completed or disabled feed entries.
globalThis.rootCalendarReports=()=>{queueRefresh();lastPaint=paintSignature();if(!opt()||!snapshot?.enabled)return [];return snapshot.reports.filter(r=>fresh(r.kind)&&(['alpha','swarm'].includes(r.kind)?!reportState(r,completed(),true,Date.now()).history:r.kind==='rotation'&&(!Number.isFinite(r.expiresAt)||r.expiresAt>Date.now()))).filter((r,i,all)=>r.kind!=='rotation'||all.findIndex(x=>x.kind==='rotation')===i)};
globalThis.rootForegroundWorldReports=()=>{queueRefresh();if(!opt()||!snapshot?.enabled)return [];return snapshot.reports.filter(r=>['alpha','swarm'].includes(r.kind)&&fresh(r.kind)&&!reportState(r,completed(),true,Date.now()).history&&Number.isFinite(r.expiresAt)&&r.expiresAt>Date.now())};
globalThis.rootCalendarFeedStatus=()=>{const rows=kinds.map(([kind,title])=>'<div class="vrow"><div><b>'+esc(title)+'</b><small>'+esc(status(kind))+'</small></div></div>').join('');const ready=kinds.filter(([kind])=>fresh(kind)).length;return '<details class="v5cal-feed"><summary>World reports · '+(snapshot?.enabled===false?'not connected':error?'unavailable':!opt()?'paused':ready?ready+' feeds recently checked':'waiting for check')+'</summary><p><small>Only current, supported community reports with known timestamps are plotted. An empty calendar is not proof that no encounters exist.</small></p>'+rows+'<div class="flex"><button type="button" data-discord-refresh>Refresh now</button><button type="button" data-discord-toggle>'+(opt()?'Pause':'Enable')+' automatic refresh</button></div></details>'};
function panel(){
 queueRefresh();lastPaint=paintSignature();
 const rows=snapshot?.reports||[];
 return card('Community world reports','<p><small>Source: '+L(source,'Alphapedia')+' · Community reports, not verified game state. No reports do not prove no encounters. Completion is a manual character record, not a spawn timer.</small></p><div class="flex"><button type="button" data-discord-toggle>'+ (opt()?'Disable':'Enable')+' refresh</button><button type="button" data-discord-refresh>Refresh now</button></div>'+(error?'<p class="danger">'+esc(error)+'</p>':'')+(snapshot?.enabled===false?'<p class="danger" role="status">'+esc(diagnosticLabels[snapshot.code]||diagnosticLabels['server-disabled'])+'</p>':'')+kinds.map(([kind,title])=>reportGroup(rows,kind,title)).join(''));
}
async function refresh(manual=false){
 if(busy||(!manual&&(snapshot?.enabled===false||!opt()||!relevant()||document.hidden))||(!manual&&Date.now()-lastAttempt<120000))return;
 busy=true;lastAttempt=Date.now();
 try{const res=await fetch('/api/discord-world-feed',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(40000)});if(!res.ok)throw Error(res.status===401?'Beta authentication required':res.status===404?'Feed route not available in this build':'Feed endpoint unavailable');const x=await res.json();if(!Array.isArray(x.reports)||!x.status)throw Error('Invalid feed response');snapshot=x;error=''}
 catch(e){error=(e?.message==='Beta authentication required'||e?.message==='Feed route not available in this build'?e.message:'Discord feed unavailable')+'; any cached reports are stale.'}
 finally{busy=false;if(relevant()&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))rerender()}
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-discord-refresh],[data-discord-toggle],[data-discord-done],[data-discord-area],[data-discord-travel]');if(!b)return;if(b.hasAttribute('data-discord-refresh')){refresh(true);return}if(b.hasAttribute('data-discord-toggle')){V().ui.discordFeedEnabledV5=!opt();save();rerender();if(opt())refresh(true);return}if(b.dataset.discordDone){const r=(snapshot?.reports||[]).find(r=>r.id===b.dataset.discordDone&&r.kind!=='rotation');if(!r)return;const records=completed();if(!toggleCompletion(records,r,Date.now()))return;save();rerender();return}if(b.dataset.discordTravel){const r=(snapshot?.reports||[]).find(x=>x.id===b.dataset.discordTravel&&['alpha','swarm'].includes(x.kind));if(!r)return;const next=navigationDraft(r,V().drafts.pathGraphV5||{},typeof V5PathGraph==='undefined'?null:V5PathGraph,areas());if(!next)return;V().drafts.pathGraphV5=next;save();go('Adventure','Map connections');return}if(b.dataset.discordArea&&(snapshot?.reports||[]).some(r=>exactArea(r)?.id===b.dataset.discordArea)){const u=V().ui.atlasV5??={layers:{},zoom:100,mode:'none'};u.areaDestination={id:b.dataset.discordArea,returnMode:'overview'};u.areaPending=true;u.wikiDestination=null;u.wikiPending=false;u.mobileFocus=true;u.mode='none';save();go('Adventure','Map atlas')}});
for(const name of ['Overview','Sightings']){const old=renderers[name];if(typeof old==='function')renderers[name]=()=>panel()+old()}
setInterval(()=>refresh(),120000);
setInterval(()=>{if(!snapshot||!relevant()||document.hidden||['INPUT','TEXTAREA','SELECT','BUTTON','A','SUMMARY'].includes(document.activeElement?.tagName))return;if(lastPaint!==paintSignature())rerender()},15000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
rerender();
})();
