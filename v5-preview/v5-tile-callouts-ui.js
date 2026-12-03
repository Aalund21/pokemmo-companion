/* Local callout grid picker and private post-battle review; no publishing. */
(function(){
'use strict';
const A=V5TileCallouts,B=V5EncounterReview,E=V5Events,T=V5TilePath;
const store=()=>V().drafts.tileCalloutsV5??={reports:[],encounters:[]},prefs=()=>V().ui.tileCalloutsV5??={mapId:'',x:0,y:0,point:null};
let owner=null,maps=[],loading=false,error='';
async function load(){
 const who=state.current;if(loading&&owner===who)return;owner=who;loading=true;maps=[];error='';
 try{const d=await new Promise((resolve,reject)=>{const q=indexedDB.open('mmo-atlas-v5-preview',1);q.onupgradeneeded=()=>{const s=q.result.createObjectStore('maps',{keyPath:'id'});s.createIndex('owner','owner')};q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});
 try{const rows=await new Promise((resolve,reject)=>{const tx=d.transaction('maps','readonly'),q=tx.objectStore('maps').index('owner').getAll(who);q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error)});if(state.current===who&&owner===who)maps=rows.filter(m=>m.owner===who&&m.tileGrid&&m.tileGrid.revision!=null)}
 finally{d.close()}
 }catch(e){if(owner===who)error=e.message}finally{if(owner===who){loading=false;if(state.current===who&&sub==='Community callouts')rerender()}}
}
const selected=()=>owner===state.current?maps.find(m=>m.id===prefs().mapId):null;
const form=(kind,body,label)=>'<form data-v5-tile-callout="'+kind+'">'+body+'<button type="submit">'+esc(label)+'</button></form>';
const at=(k='at',l='Actual observation time')=>field(k,l,dt(Date.now()),'datetime-local','step="1" required');
const note=()=>field('evidence','Short non-private observation','','text','maxlength="120" required');
const check=(name,label)=>'<label class="check"><input type="checkbox" name="'+name+'"> '+esc(label)+'</label>';
const number=(k,l,v='',min=1,max=100)=>field(k,l,v,'number','min="'+min+'" max="'+max+'" step="1"');
const sp=()=>v5Data('species')||[],moves=()=>v5Data('moves')||[],speciesName=id=>sp().find(x=>x.id===id)?.name||'Species #'+id;
function tilePanel(){
 const f=prefs(),m=selected(),rows=owner===state.current?maps:[];
 let body='<p>Choose a locally reviewed map and exact tile. Coordinates are private to its current grid revision; a community-wide pin requires a separately approved canonical alignment. No map imagery is uploaded.</p><button type="button" data-tile-load="1">Load / refresh private atlas grids</button>';
 if(loading&&owner===state.current)return card('Exact tile callout',body+'<p>Loading local grids…</p>');
 if(owner===state.current&&error)body+='<p>'+esc(error)+'</p>';
 if(!rows.length)return card('Exact tile callout',body+'<p>No versioned local grids loaded. Open the atlas to review a grid first.</p>');
 body+=form('map',select('mapId','Local map',rows.map(x=>[x.id,x.region+' · '+x.title+(x.floor?' · '+x.floor:'')]),m?.id||rows[0].id),'Choose map');
 if(!m)return card('Exact tile callout',body);
 const g=T.validate(m.tileGrid),x=Math.max(0,Math.min(g.cols-1,Number(f.x)||0)),y=Math.max(0,Math.min(g.rows-1,Number(f.y)||0)),cols=Math.min(12,g.cols-x),height=Math.min(12,g.rows-y);
 body+=form('window',number('x','First column (1-based)',x+1,1,g.cols)+number('y','First row (1-based)',y+1,1,g.rows),'Show tiles');
 const colors={walk:'#a3b18a',grass:'#40884b','long-grass':'#236b3a',surf:'#3c82ba','cave-floor':'#987d67',blocked:'#555',unknown:'#aaa'};
 body+='<div style="display:grid;grid-template-columns:repeat('+cols+',minmax(22px,1fr));gap:2px;max-width:520px" role="group" aria-label="Select tile">';
 for(let row=y;row<y+height;row++)for(let col=x;col<x+cols;col++){
  const terrain=g.cells[row*g.cols+col],active=f.point?.col===col&&f.point?.row===row&&f.point?.revision===g.revision;
  body+='<button type="button" data-tile-pick="'+col+','+row+'" aria-label="'+esc('Column '+(col+1)+', row '+(row+1)+', '+terrain)+'" aria-pressed="'+active+'" style="padding:0;aspect-ratio:1;background:'+(colors[terrain]||'#c1a46e')+';border:'+(active?'3px solid #fbbf24':'1px solid #555')+';min-height:25px;color:#111;font-size:10px">'+(active?'●':'')+'</button>';
 }
 body+='</div><small>Tiles are selected by column and row; unknown terrain does not establish traversability.</small>';
 if(f.point?.revision===g.revision){
  const prior=store().reports.filter(r=>r.tile?.mapId===m.id&&r.tile?.revision===g.revision&&r.tile.col===f.point.col&&r.tile.row===f.point.row&&!r.endedAt&&(r.expiresAt==null||r.expiresAt>Date.now()));
  body+='<p>Selected tile: column '+(f.point.col+1)+', row '+(f.point.row+1)+'</p>'+form('report',select('kind','Event type',E.TYPES,'Alpha')+field('label','Observed species or event','','text','maxlength="100" required')+number('channel','Channel (optional locally)', '',1,999)+at('observedAt')+select('occurrence','Occurrence',[['','Choose occurrence'],['same','Same existing hunt — recheck'],['new','Genuinely new hunt']],'')+select('previousId','Existing hunt (if rechecking)',[['','Choose existing hunt'],...prior.map(r=>[r.id,r.kind+' · '+r.label+' · CH '+(r.channel??'unknown')+' · '+timeText(r.observedAt)])],'')+check('confirmed','I observed this event on this exact tile and floor'),'Save private tile report')+'<small>Rechecking preserves personal completion and encounter history. A new report needs a distinct occurrence; end an old matching hunt only after reviewing its actual status.</small>';
 }
 return card('Exact tile callout',body);
}
function alphaBattlePanel(x){
 const q=B.battleSummary(x),labels={atk:'Attack',def:'Defense',spa:'Special Attack',spd:'Special Defense',spe:'Speed',acc:'Accuracy',eva:'Evasion'};
 let body='<p>Battle-only observations: '+q.failedCaptureMessages+' break-free messages · '+q.wildMightMessages+' wild might messages.</p><p>Reported changes (not current absolute stages or IVs):</p>';
 for(const k of B.stageKeys){
  const last=q.lastObserved[k],n=q.reportedChanges[k];if(!n&&!last)continue;
  body+='<div class="vrow"><span>'+esc(labels[k])+'</span><span>'+esc((n>=0?'+':'')+n+' reported'+(last?' · snapshot '+(last.value>=0?'+':'')+last.value+' at '+timeText(last.at)+(last.subsequentChange?' (later change observed)':''):''))+'</span></div>';
 }
 return '<div class="card"><b>Temporary battle modifiers</b>'+body+'<small>Missing messages may change the actual stages. All modifiers are scoped to this battle; a new encounter starts with no carried-over observations.</small>'+form('alpha-stage-snapshot',B.stageKeys.map(k=>field('stage-'+k,labels[k]+' (only if visible)','','number','min="-6" max="6" step="1"')).join('')+at()+check('confirmed','I verified the visible stat stages of this exact Alpha'),'Record visible stage snapshot')+'</div>';
}
function encounterPanel(){
 const d=store(),active=d.encounters.find(x=>x.status==='active'),rows=d.reports.slice().reverse();
 let body='<p>Private battle review. Imported, reviewed catch events can suggest an outcome, but must be linked to the same encounter. Manual notes and IVs never qualify for competitive scoring. Unknown fields remain unknown; no live chat reading.</p>';
 body+=rows.slice(0,30).map(r=>'<div class="vrow"><span>'+esc(r.kind+' · '+r.label+' · '+r.region+' · '+r.area+' · '+(r.tile.floor||'floor unspecified')+' · tile '+(r.tile.col+1)+','+(r.tile.row+1))+'</span></div>').join('');
 const available=rows.filter(r=>!B.personalHunt(r,d.encounters,d.personalHunts||[])?.waitForNext&&B.personalHunt(r,d.encounters,d.personalHunts||[])?.state!=='retry-cooldown'&&!r.endedAt&&(r.expiresAt==null||r.expiresAt>Date.now()));
 if(!active&&available.length&&sp().length)body+=form('start',select('sightingId','Reviewed tile sighting',available.map(r=>[r.id,r.label+' · '+r.area]),available[0].id)+select('speciesId','Exact encountered species',[['','Choose species'],...sp().map(x=>[String(x.id),x.name])],'')+number('level','Observed level (optional)')+at()+note()+check('confirmed','I entered this specific encounter')+check('alphaTargetConfirmed','If this is an Alpha sighting, I verified the actual Alpha itself (not an accompanying swarm Pokémon)'),'Start reviewed encounter');
 if(active){
  body+='<h3>'+esc(speciesName(active.speciesId))+' — battle review</h3><p>'+active.moves.length+' distinct observed moves; not a complete moveset.</p>';
  const window=B.encounterWindow(d.reports.find(r=>r.id===active.sightingId),active);if(window?.afterWindow)body+='<p><b>Sighting window ended.</b> Record the actual outcome of this existing battle. This does not reopen the hunt or award leaderboard credit.</p>';
  if(moves().length)body+=form('move',select('moveId','Exact observed opponent move',[['','Choose move'],...moves().map(m=>[String(m.id),m.name])],'')+at()+note()+check('actorConfirmed','This move was used by this exact opponent')+check('confirmed','Confirmed actual move'),'Record move');
  if(active.alphaTarget===true)body+=alphaBattlePanel(active)+form('alpha-line',field('line','Exact visible timestamped Battle line','','text','maxlength="700" autocomplete="off" required')+field('character','Your character name (only needed for defeat line)','','text','maxlength="100" autocomplete="off"')+at('at','Reviewed actual date and time, including seconds')+check('confirmed','I verified this line belongs to this encounter and the displayed time matches my reviewed local date/time'),'Apply reviewed Alpha battle message')+'<small>Recognizes exact opponent moves, stat changes, wild might, explicitly attributed break-free messages and matching player defeat. The pasted line and character name are not saved.</small>';
  const hints=(V().drafts.appliedLogTrackerEventsV5||[]).map(e=>B.catchCandidate(e,active)).filter(Boolean);
  body+=hints.length?'<p>Matching reviewed catch event(s): '+hints.length+'. Verify the same encounter and actual end time.</p>':'';
  body+=form('finish',select('outcome','Actual battle outcome',['caught','fainted','escaped','player-lost','player-fled','other-ended'],'caught')+at()+note()+check('confirmed','I confirmed the actual battle ended and its outcome'),'Record battle end');
 }
 for(const x of d.encounters.filter(x=>x.status==='ended').slice(-10).reverse()){
  const missing=B.missing(x);body+='<h3>'+esc(speciesName(x.speciesId)+' · '+x.outcome)+'</h3><p>'+esc(missing.length?'Missing: '+missing.join(', '):'All requested individual fields reviewed')+'</p>';
  const window=B.encounterWindow(d.reports.find(r=>r.id===x.sightingId),x);if(window?.state==='finished-after-sighting-end')body+='<p>Battle ended after the recorded sighting window. Saved as personal history; competitive eligibility requires separate review.</p>';
  if(x.outcome==='caught')body+='<p><b>Leaderboard: not verified.</b> Competitive credit requires independently reviewed screenshot or official export evidence of the same individual, original capture, exact sighting location and time, and competition window. Screenshot/export submission and trusted review service are not enabled.</p>';
  if(!missing.length)continue;
  let fields='<input type="hidden" name="encounterId" value="'+esc(x.id)+'">';
  if(missing.includes('level'))fields+=number('level','Actual level');
  if(x.outcome==='caught'){
   for(const k of ['nature','gender','shiny','alpha'])if(missing.includes(k))fields+=select(k,k,[['','Unknown'],...(k==='nature'?B.natures:k==='gender'?B.genders:['yes','no'])],'');
   if(missing.includes('ability'))fields+=field('ability','Actual ability','','text','maxlength="120"');
   for(const k of B.statKeys)if(missing.includes('iv:'+k))fields+=number('iv-'+k,k.toUpperCase()+' IV','',0,31);
  }
  body+=form('details',fields+at('at','Review time')+note()+check('confirmed','These are actual observed details, not estimates'),'Save personal notes (unranked)');
 }
 return card('Encounter review and missing details',body);
}
function alphaCapturePanel(r){
 if(r.kind!=='Alpha')return '';
 const matching=sp().filter(x=>x.name.normalize('NFKC').trim().toLowerCase()===String(r.label).normalize('NFKC').trim().replace(/^Alpha\s+/i,'').toLowerCase());
 const q=matching.length===1?V5AlphaCaptureReference.reference(matching[0].id):null;
 if(!q)return '<small>No reviewed species-specific Alpha catch-rate estimate yet.</small>';
 const labels={'poke':'Poké Ball','ultra':'Ultra Ball','timer-max':'Timer Ball (maximum multiplier)'};
 return card('Alpha capture reference','<p>Calculated Wiki estimates. Not measured probabilities or guaranteed results.</p>'+q.examples.map(x=>'<div class="vrow"><div>'+esc(labels[x.ball])+'<small>'+esc(x.hp==='full'?'Full HP':'1% HP')+' · '+esc(x.status==='none'?'No status':'Asleep or frozen')+'</small></div><div><b>'+x.alpha.toFixed(2)+'% Alpha</b><small>'+x.normal.toFixed(2)+'% normal</small></div></div>').join('')+'<p>'+esc(q.notes)+'</p>'+L(q.source,'Source: PokeMMO Wiki'));
}
function personalStatus(r){
 const d=store(),q=B.personalHunt(r,d.encounters,d.personalHunts||[]);
 if(!q)return '';
 const labels={'in-battle-after-end':'Sighting ended — finish reviewing your existing battle','retry-available':'Retry available if the Alpha is still present','retry-cooldown':'Flee cooldown — wait before retrying','retry-check':'Check Alpha availability after fainting it',remaining:'Available — remaining opportunities confirmed',completed:'✓ Completed for this character — wait for the next hunt','in-battle':'Encounter in progress','hunt-ended':'Hunt ended','check-remaining':'Encounter recorded — check remaining opportunities','not-recorded':'Not yet recorded for this character'};
 return '<small style="font-weight:600;'+(q.waitForNext?'color:var(--good,#5ed995)':'')+'">'+esc(labels[q.state]||q.state)+(q.state==='retry-cooldown'&&q.retryAt?' · retry after '+esc(timeText(q.retryAt)):'')+'</small>';
}
function personalPanel(r){
 const d=store(),q=B.personalHunt(r,d.encounters,d.personalHunts||[]);if(!q)return '';
 return '<div class="card">'+personalStatus(r)+'<p>'+q.attempts+' personal encounters · '+q.catches+' recorded catches (unranked)</p>'+(q.completedAt?'<p>Completion reviewed '+esc(timeText(q.completedAt))+'</p>':'')+
 '<p>Only mark completed after all of your opportunities for this specific sighting are exhausted. One catch does not necessarily finish a swarm. This does not end the community hunt or grant leaderboard credit.</p>'+
 (['in-battle','in-battle-after-end'].includes(q.state)?'':form('personal-hunt','<input type="hidden" name="sightingId" value="'+esc(r.id)+'">'+select('result','Your remaining opportunities',[['exhausted','All used — wait for next hunt'],['remaining','Still have opportunities']],'')+at()+check('confirmed','I confirmed my own remaining encounters for this exact sighting'),'Save personal hunt status'))+'</div>';
}
function huntDetail(r,status){
 const encounters=store().encounters.filter(x=>x.sightingId===r.id),observed=encounters.flatMap(x=>x.moves||[]),moveIds=[...new Set(observed.map(x=>x.id))],speciesIds=[...new Set(encounters.map(x=>x.speciesId))],levels=[...new Set(encounters.map(x=>x.level).filter(Number.isInteger))];
 const active=!['ended','expired'].includes(status),message=(()=>{try{return A.chatText(r)}catch{return ''}})();
 let body='<p><b>'+esc(r.kind+' · '+r.label)+'</b> · '+esc(status==='ended'?'Inactive — reported gone locally':status)+'</p><p>'+esc(r.region+' · '+r.area+(r.tile.floor?' · '+r.tile.floor:'')+' · CH '+(r.channel??'unknown')+' · private tile '+(r.tile.col+1)+', '+(r.tile.row+1))+'</p><p>First observed '+esc(timeText(r.observedAt))+' · Last local check '+esc(timeText(r.localCheckedAt??r.observedAt))+'</p>';
 const scope=V5HuntScope.research[r.kind];if(scope)body+='<p>Channel scope research: '+esc(scope.candidate+' · '+scope.confidence)+'. Reported channel is an observation, not a universal travel requirement.</p>';
 body+='<p>Estimated expiry: '+esc(r.expiresAt===null?'Unknown':timeText(r.expiresAt))+(r.endedAt?' · Ended '+esc(timeText(r.endedAt)):'')+'</p>';
 body+='<p>Encountered species: '+esc(speciesIds.length?speciesIds.map(speciesName).join(', '):'Not reviewed')+' · Observed levels: '+esc(levels.join(', ')||'Unknown')+'</p><p>Observed moves: '+esc(moveIds.length?moveIds.map(id=>moves().find(m=>m.id===id)?.name||'Move #'+id).join(', '):'Not reviewed')+'</p><p>Private encounter records: '+encounters.length+' · Recorded catches: '+encounters.filter(x=>x.outcome==='caught').length+' (unranked)</p>';
 body+='<p>Community voting is locked until the trusted service verifies fresh evidence of your character checking the exact reported tile. Channel matching depends on reviewed event scope: shared hunts may accept different channels, unknown scope stays channel-local. Seven independent recent gone votes are required by default. An exhausted personal encounter is not evidence of global disappearance. These buttons save only private local observations.</p>';
 body+=personalPanel(r)+alphaCapturePanel(r);
 if(active)body+='<button type="button" data-tile-present="'+esc(r.id)+'">Still active</button> <button type="button" data-tile-end="'+esc(r.id)+'">It’s gone</button>';
 if(message)body+='<textarea readonly rows="2" aria-label="Manual chat callout">'+esc(message)+'</textarea><button type="button" data-tile-chat-copy="'+esc(r.id)+'">Copy for in-game chat</button>';
 return body;
}
function historicalLocationsPanel(){
 const d=store(),f=prefs().historyFilter||{},q=V5HuntHistoryAnalysis.localLocations(d.reports,{...f,days:90});
 let body='<p>Most frequently reported tiles in your last 90 days, filtered with the hunt history above. These are private historical observations, not predicted spawn locations. Different channels and grid revisions are not silently combined.</p><p>'+q.totalReports+' reports · '+q.locations.length+' distinct local tile groups</p>';
 for(const x of q.locations.slice(0,12)){
  body+='<div class="vrow"><div><b>'+esc(x.kind+' · '+x.label)+'</b><small>'+esc(x.region+' · '+x.area+(x.floor?' · '+x.floor:'')+' · CH '+(x.channel??'unknown'))+'</small><small>'+esc('Tile '+(x.col+1)+', '+(x.row+1)+' · last reported '+timeText(x.lastSeenAt))+'</small></div><b>'+x.reports+' reports</b></div>';
 }
 if(q.locations.length>12)body+='<small>Showing the 12 most frequently reported locations. Narrow the history filter for other tiles.</small>';
 if(!q.locations.length)body+='<p>No historical tile observations for this selection.</p>';
 return card('Historical spawn locations — not a forecast',body);
}
function historyPanel(){
 const d=store(),p=prefs(),f=p.historyFilter||{},q=A.localHistory(d.reports,f);
 let body=form('history-filter',select('kind','Event category',[['all','All categories'],...E.TYPES.map(x=>[x,x])],f.kind||'all')+select('region','Region',[['all','All regions'],...E.REGIONS.map(x=>[x,x])],f.region||'all')+field('term','Species, area or floor',f.term||'','search','maxlength="100"'),'Filter history');
 body+='<p>'+q.total+' previous sightings · Page '+(q.page+1)+' / '+q.pageCount+'. Previous does not necessarily mean ended.</p>';
 for(const {report:r,status} of q.rows){
  const entries=d.encounters.filter(x=>x.sightingId===r.id),caught=entries.filter(x=>x.status==='ended'&&x.outcome==='caught').length;
  body+='<div class="vrow"><div><b>'+esc(r.kind+' · '+r.label)+'</b><small>'+esc(r.region+' · '+r.area+(r.tile.floor?' · '+r.tile.floor:'')+' · CH '+(r.channel??'unknown'))+'</small><small>'+esc('Tile '+(r.tile.col+1)+', '+(r.tile.row+1)+' · '+timeText(r.observedAt)+' · '+status)+'</small>'+personalStatus(r)+'<small>'+entries.length+' recorded encounters · '+caught+' catches (unranked)</small></div></div>';
 }
 if(!q.rows.length)body+='<p>No previous sightings match these filters.</p>';
 if(q.page>0)body+='<button type="button" data-v5-hunt-history-page="'+(q.page-1)+'">Previous</button>';
 if(q.page+1<q.pageCount)body+='<button type="button" data-v5-hunt-history-page="'+(q.page+1)+'">Next</button>';
 return card('Hunt history — this character',body);
}
function rotationPanel(){
 const all=A.rotationRows(store().reports),rows=A.localSlots(store().reports),open=prefs().huntDetailId;
 return card('Current hunts — local review','<p>Most recent sighting stays visible even after it ends, until replaced. Other event categories may have multiple locations. Unknown expiry is not a confirmed active spawn.</p>'+rows.map(({report:r,status})=>'<div class="card"><div class="vrow"><div><b>'+esc(r.kind+' · '+r.label)+'</b><small>'+esc(r.region+' · '+r.area+' · CH '+(r.channel??'unknown'))+'</small><small>'+esc(status==='ended'?'Inactive · reported gone locally':status)+'</small>'+personalStatus(r)+'</div><button type="button" data-tile-detail="'+esc(r.id)+'">'+(open===r.id?'Hide hunt details':'Open hunt details')+'</button></div>'+(open===r.id?huntDetail(r,status):'')+'</div>').join('')+(rows.length?'':'<p>No local tile sightings yet.</p>')+'<p>'+(all.length-rows.length)+' replaced sightings retained in history.</p>'+btn('go','Open community callouts','World|Community callouts')+'<p role="status" id="v5-tile-copy-status"></p>');
}
const prev=renderers['Community callouts'];renderers['Community callouts']=()=>prev()+tilePanel()+rotationPanel()+historyPanel()+historicalLocationsPanel()+encounterPanel();
for(const name of ['Rotating encounters','Sightings','Reviewed events']){
 const old=renderers[name];if(typeof old==='function')renderers[name]=()=>rotationPanel()+historyPanel()+historicalLocationsPanel()+old();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-v5-hunt-history-page]');if(!b)return;
 const page=Number(b.dataset.v5HuntHistoryPage);if(!Number.isInteger(page)||page<0)return;
 prefs().historyFilter={...prefs().historyFilter,page};save();rerender();
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-tile-chat-copy],[data-tile-end],[data-tile-present],[data-tile-detail]');if(!b)return;
 const d=store(),r=d.reports.find(x=>x.id===(b.dataset.tileChatCopy??b.dataset.tileEnd??b.dataset.tilePresent??b.dataset.tileDetail));if(!r)return;
 try{
  if(b.dataset.tileDetail!==undefined){prefs().huntDetailId=prefs().huntDetailId===r.id?null:r.id;save();rerender();return}
  if(b.dataset.tileChatCopy!==undefined){
   const message=A.chatText(r);if(!navigator.clipboard?.writeText)throw Error('Clipboard unavailable; select the displayed text and copy manually');
   const who=state.current;await navigator.clipboard.writeText(message);
   if(who===state.current){const status=document.getElementById('v5-tile-copy-status');if(status)status.textContent='Copied. Paste and send manually in PokeMMO if desired.'}
  }else if(confirm(b.dataset.tilePresent!==undefined?'Confirm you personally observed this exact sighting still present?':'Confirm you checked the exact location and channel and it is gone locally?')){d.reports=d.reports.map(x=>x===r?A.localStatus(x,b.dataset.tilePresent!==undefined?'present':'absent'):x);save();rerender()}
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-tile-load],[data-tile-pick]');if(!b||sub!=='Community callouts')return;
 try{if(b.dataset.tileLoad){load();return}const m=selected();if(!m)throw Error('Reload current map');const [col,row]=b.dataset.tilePick.split(',').map(Number);T.validate(m.tileGrid);if(col<0||row<0||col>=m.tileGrid.cols||row>=m.tileGrid.rows)throw Error('Tile outside map');prefs().point={col,row,revision:m.tileGrid.revision};save();rerender()}catch(err){alert(err.message)}
});
document.addEventListener('submit',e=>{
 const kind=e.target.dataset.v5TileCallout;if(!kind)return;e.preventDefault();
 try{const f=formData(e.target),d=store(),p=prefs(),m=selected(),active=d.encounters.find(x=>x.status==='active'),now=Date.now(),time=k=>Date.parse(f[k]),optional=k=>f[k]===''?null:Number(f[k]),uid=()=>crypto.randomUUID();
 if(kind==='map'){if(!maps.some(x=>x.id===f.mapId&&owner===state.current))throw Error('Reload current atlas');Object.assign(p,{mapId:f.mapId,x:0,y:0,point:null})}
 else if(kind==='window'){if(!m)throw Error('Choose map');Object.assign(p,{x:Number(f.x)-1,y:Number(f.y)-1,point:null})}
 else if(kind==='report'){if(!m||p.point?.revision!==m.tileGrid.revision)throw Error('Confirm current tile');const candidate=A.localReport(m,p.point,{...f,id:uid(),observedAt:time('observedAt')},now),q=A.saveLocalSighting(d.reports,candidate,f,now);d.reports=q.rows;p.huntDetailId=q.sightingId}
 else if(kind==='history-filter'){if(!['all',...E.TYPES].includes(f.kind)||!['all',...E.REGIONS].includes(f.region))throw Error('Invalid history filter');p.historyFilter={kind:f.kind,region:f.region,term:String(f.term||'').slice(0,100),page:0}}
 else if(kind==='personal-hunt'){const r=d.reports.find(x=>x.id===f.sightingId);d.personalHunts=B.reviewPersonalHunt(d.personalHunts||[],r,d.encounters,{...f,at:time('at')},now)}
 else if(kind==='start'){const r=d.reports.find(x=>x.id===f.sightingId);if(B.personalHunt(r,d.encounters,d.personalHunts||[],now)?.waitForNext)throw Error('Personal hunt completed; review remaining opportunities before recording another battle');d.encounters=B.start(d.encounters,r,{...f,id:uid(),speciesId:Number(f.speciesId),level:optional('level'),at:time('at')},sp(),now)}
 else if(kind==='alpha-line'){
  if(!active||active.alphaTarget!==true||f.confirmed!==true)throw Error('Review the active Alpha encounter first');
  const q=V5BattleText.alphaEncounterCandidate(f.line,speciesName(active.speciesId),f.character,moves()),t=time('at'),date=new Date(t),seconds=date.getHours()*3600+date.getMinutes()*60+date.getSeconds();
  if(!q||!['move','finish','stat-change','alpha-wild-might','capture-break-free'].includes(q.kind)||!Number.isSafeInteger(t)||seconds!==q.clockSeconds)throw Error('Exact reviewed Alpha battle message and matching local timestamp required');
  const evidence='Reviewed visible Battle-tab message';
  if(q.kind==='move')d.encounters=B.move(d.encounters,active.id,{moveId:q.moveId,at:t,confirmed:true,actorConfirmed:true,evidence},moves(),now);
  else if(q.kind==='finish')d.encounters=B.finish(d.encounters,active.id,{outcome:q.outcome,at:t,confirmed:true,evidence},now);
  else d.encounters=B.battleObservation(d.encounters,active.id,{...q,at:t,confirmed:true,actorConfirmed:true,evidence},now);
 }
 else if(kind==='alpha-stage-snapshot'){const stages={};for(const k of B.stageKeys)if(f['stage-'+k]!==undefined&&f['stage-'+k]!=='')stages[k]=Number(f['stage-'+k]);d.encounters=B.battleObservation(d.encounters,active?.id,{kind:'stage-snapshot',stages,at:time('at'),confirmed:f.confirmed,actorConfirmed:f.confirmed,evidence:'Reviewed visible battle stage snapshot'},now)}
 else if(kind==='move'){d.encounters=B.move(d.encounters,active?.id,{...f,moveId:Number(f.moveId),at:time('at')},moves(),now)}
 else if(kind==='finish'){d.encounters=B.finish(d.encounters,active?.id,{...f,at:time('at')},now)}
 else if(kind==='details'){const capture={},ivs={};for(const k of ['nature','gender','ability'])if(f[k])capture[k]=f[k];for(const k of ['shiny','alpha'])if(f[k])capture[k]=f[k]==='yes';for(const k of B.statKeys)if(f['iv-'+k]!==undefined&&f['iv-'+k]!=='')ivs[k]=Number(f['iv-'+k]);if(Object.keys(ivs).length)capture.ivs=ivs;d.encounters=B.details(d.encounters,f.encounterId,{...f,at:time('at'),level:f.level===undefined||f.level===''?undefined:Number(f.level),capture},now)}
 save();rerender();
 }catch(err){alert(err.message)}
});
})();
