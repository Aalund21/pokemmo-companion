'use strict';
/* Atlas view helpers. The controller owns selection, persistence and navigation events. */
const V5AtlasMarkerView=function({A,esc,details,card,fA,grid,field,select,atlasPageButtons,prefs,getMaps,getRegions,T,getRouteTools,linkedObjectives,routeRefs,localMarkerPrefs,markerFilters,atlasSightings,timeText,checkpointListPrefs,getCheckpointRequest,getRouteChecks,accessForRoute,mapLabel,getArtUI,selectedMarkerIndices}){
const colors=['#f25e60','#e9ab42','#5ed995','#f5db68','#6bb4f7','#bba3f7','#83c858','#c6a3ff','#b9bfc6','#64d4da','#eeeeee','#db86e6','#ffd255'];

const objectiveLabels={remaining:'Remaining checklist objective',done:'Checklist completed',repeatable:'Collected at least once · repeatable',excluded:'Alternative already selected',conflict:'Conflicting checklist choices',review:'Checkpoint link needs review',unlinked:'Local annotation · not linked'};

const objectiveColors={remaining:'#22c55e',done:'#94a3b8',repeatable:'#38bdf8',excluded:'#94a3b8',conflict:'#f59e0b',review:'#f59e0b'};

function mapObjectiveIndex(m){return new Map(linkedObjectives().filter(x=>x.mapId===m.id).map(x=>[x.index,x]))}

function objectiveMarkerVisible(p,link,u){const V5RouteTools=getRouteTools();
 return u.layers?.[p.kind]!==false&&(!['Trainer','Item','Hidden item','NPC'].includes(p.kind)||V5RouteTools.markerObjectiveVisible(p,link,u.objectiveMode||'all'));
}

function objectiveOverlay(m,u){const V5RouteTools=getRouteTools();
 const links=mapObjectiveIndex(m);
 return m.markers.map((p,i)=>{
 const link=links.get(i);if(!objectiveMarkerVisible(p,link,u))return '';
 const eligible=A.visualMarkerEligible(m,p,routeRefs(),T),status=V5RouteTools.markerObjectiveStatus(p,link);
 if(!eligible)return '<g transform="translate('+(p.x*1000)+' '+(p.y*1000)+')"><circle r="10" fill="none" stroke="#f59e0b" stroke-width="2" stroke-dasharray="3 2"/><title>'+esc('Needs source review · '+p.label)+'</title></g>';
 const color=objectiveColors[status],ring=color&&u.objectiveHighlight!==false?'<circle cx="'+(p.x*1000)+'" cy="'+(p.y*1000)+'" r="15" fill="none" stroke="'+color+'" stroke-width="3" stroke-dasharray="'+(['review','conflict','excluded'].includes(status)?'4 3':'none')+'"><title>'+esc(objectiveLabels[status]+' · '+p.label)+'</title></circle>':'';
 return markerIcon(p)+ring;
 }).join('');
}

function objectiveMapControls(m){const V5RouteTools=getRouteTools();
 const u=prefs(),links=mapObjectiveIndex(m),counts={};
 for(const [i,x] of links){const k=V5RouteTools.markerObjectiveStatus(m.markers[i],x);counts[k]=(counts[k]||0)+1}
 return '<div class="flex" role="group" aria-label="Map objective visibility">'+[['all','All markers'],['remaining','Remaining objectives'],['review','Needs review']].map(([id,label])=>'<button type="button" data-atlas-objective-mode="'+id+'" aria-pressed="'+((u.objectiveMode||'all')===id)+'">'+label+'</button>').join('')+'<button type="button" data-atlas-objective-highlight="1" aria-pressed="'+(u.objectiveHighlight!==false)+'">'+(u.objectiveHighlight!==false?'Status rings on':'Status rings off')+'</button></div><small>'+ (counts.remaining||0)+' remaining · '+(counts.done||0)+' completed · '+(counts.repeatable||0)+' collected repeatable · '+((counts.review||0)+(counts.conflict||0))+' need review · '+(counts.excluded||0)+' alternatives excluded. Linked objectives only, not full area coverage.</small><p><small>Green: remaining · Grey: completed / excluded · Blue: repeatable collected · Amber: review. Unlinked annotations and service markers are not treated as confirmed objectives.</small></p>';
}

function markerArtPreview(m,i,links){const V5ArtUI=getArtUI();return V5ArtUI!==null&&typeof V5ArtUI!=='undefined'&&typeof V5ArtUI.mapMarkerArtwork==='function'?V5ArtUI.mapMarkerArtwork(m,i,links):''}

function markerReferenceButton(m,i,links=null){
 const p=m?.markers?.[i];if(!p?.routeCheckpoint)return '';
 const link=(links||linkedObjectives()).find(x=>x.mapId===m.id&&x.index===i);
 return link?.valid?'<button type="button" data-atlas-reference="'+esc(JSON.stringify([m.id,i]))+'">Open '+(p.kind==='Trainer'?'battle':'collectible')+' reference</button>':'<small>Checkpoint link needs review</small>';
}

function markerTapPanel(m){const V5RouteTools=getRouteTools();
 const current=selectedMarkerIndices(m),V5ArtUI=getArtUI();
 if(!current.length)return '';
 const links=linkedObjectives();
 return card('Selected map marker'+(current.length>1?'s':''), (current.length>1?'<p>Several markers overlap here. Choose the correct one; nothing is automatically completed.</p>':'')+current.map(i=>{const p=m.markers[i];if(!p)return '';return '<div class="vrow"><div>'+markerArtPreview(m,i,links)+'<b>'+esc(p.kind+' · '+p.label)+'</b><small>'+esc(objectiveLabels[V5RouteTools.markerObjectiveStatus(p,links.find(x=>x.mapId===m.id&&x.index===i))])+'</small></div><button type="button" data-atlas-marker-open="'+esc(JSON.stringify([m.id,i]))+'">Locate</button>'+markerReferenceButton(m,i,links)+(V5ArtUI!==null&&typeof V5ArtUI.markerFacingControl==='function'?V5ArtUI.markerFacingControl(m,i,links):'')+'</div>'}).join(''));
}

function localMarkerPanel(m){
 const f=localMarkerPrefs(m),page=A.markerPage(m.markers,f),links=linkedObjectives();
 return '<p>'+m.markers.length+' markers · '+m.path.length+' waypoints</p>'+fA('localMarkerFilter',grid(field('query','Marker name',f.query)+select('kind','Marker type',[['','All types'],...A.kinds],f.kind)+select('status','Recorded status',[['all','All'],['open','Not marked collected'],['collected','Collected'],['required','Required']],f.status)),'Filter markers')+atlasPageButtons(page,'local')+page.rows.map(({marker:p,index:i})=>'<div class="vrow"><span>'+markerArtPreview(m,i,links)+esc(p.kind+': '+p.label)+'</span><small>'+Math.round(p.x*100)+'%, '+Math.round(p.y*100)+'%'+(A.visualMarkerEligible(m,p,routeRefs(),T)?'':' · source landmark needs review')+'</small><button type="button" data-atlas-marker-open="'+esc(JSON.stringify([m.id,i]))+'">Locate</button>'+markerReferenceButton(m,i,links)+(['Item','Hidden item'].includes(p.kind)?'<button type="button" data-atlas-collected="'+i+'">'+(p.collected?'Collected ✓ (reset)':'Mark collected')+'</button>':'')+(['Item','Hidden item','Trainer','NPC','Other'].includes(p.kind)?'<button type="button" data-atlas-required="'+i+'">'+(p.required?'Required ✓ (reset)':'Mark required')+'</button>':'')+'</div>').join('');
}

function destinationPanel(){const maps=getMaps(),regions=getRegions(),z=markerFilters(),rows=A.destinations(maps,atlasSightings(),{...z,routes:routeRefs(),T}),page=A.atlasPage(rows,z.page,30);let body='<p>Search confirmed private map annotations. Timed sightings are linked manually to recorded reports; active status is reported, not verified live. Route to the exact marker tile only when it is traversable; for an item or trainer on a blocked tile, mark the adjacent interaction tile separately.</p>'+fA('markerSearch',grid(field('query','Search markers / area',z.query)+select('kind','Layer',[['','All layers'],['Pickups','Items and hidden items'],...A.kinds],z.kind)+select('region','Region',[['','All regions'],...regions],z.region))+'<label class="check"><input type="checkbox" name="activeOnly" '+(z.activeOnly?'checked':'')+'>Only reports with future expiry</label><label class="check"><input type="checkbox" name="exactLabel" '+(z.exactLabel?'checked':'')+'>Exact marker label</label>','Search')+'<p>'+rows.length+' matching markers.</p>'+atlasPageButtons(page,'destination')+page.rows.map(x=>{let ref=esc(JSON.stringify([x.mapId,x.index]));return '<div class="vrow"><div><b>'+esc(x.kind+' · '+x.label)+'</b><small>'+esc(x.region+' · '+x.title+' '+(x.floor||'')+' · '+x.status)+'</small>'+(x.ends?'<small>'+esc(timeText(x.ends))+'</small>':'')+'</div><div><button type="button" data-atlas-marker-open="'+ref+'">Open</button> '+(x.hasGrid&&x.routeAllowed?'<button type="button" data-atlas-marker-route="'+ref+'">Route here</button>':'')+'</div></div>'}).join('');return details('Search map destinations',body,'v5atlas-destinations')}

function markerIcon(p){const x=p.x*1000,y=p.y*1000,title='<title>'+esc(p.kind+': '+p.label+(p.collected?' (collected)':''))+'</title>';if(p.kind==='Item')return '<g transform="translate('+x+' '+y+')" opacity="'+(p.collected?.35:1)+'">'+title+'<circle r="10" fill="white" stroke="#20242a" stroke-width="2"/><path d="M-9 0 A9 9 0 0 1 9 0 Z" fill="#e84a4a"/><path d="M-9 0 H9" stroke="#20242a" stroke-width="2"/><circle r="3" fill="white" stroke="#20242a" stroke-width="1.5"/></g>';if(p.kind==='Hidden item')return '<g transform="translate('+x+' '+y+')" opacity="'+(p.collected?.35:1)+'">'+title+'<path d="M0 -11 L11 0 L0 11 L-11 0 Z" fill="#ffd45d" stroke="#302c21" stroke-width="2"/><text y="4" font-size="12" font-weight="bold" text-anchor="middle" fill="#302c21">?</text></g>';const serviceIcons={'Pokémon Center':'✚','Healing station':'✚','PC':'PC','Mart':'M','Transport':'↔','Fishing access':'F'};if(serviceIcons[p.kind])return '<g transform="translate('+x+' '+y+')">'+title+'<circle r="12" fill="#285b91" stroke="white" stroke-width="2"/><text text-anchor="middle" y="4" font-size="10" font-weight="bold" fill="white">'+serviceIcons[p.kind]+'</text></g>';return '<circle cx="'+x+'" cy="'+y+'" r="8" stroke="white" stroke-width="2" fill="'+colors[A.kinds.indexOf(p.kind)]+'">'+title+'</circle>'}

function checkpointPanel(m){const V5RouteTools=getRouteTools();
 const maps=getMaps(),rows=linkedObjectives(),request=getCheckpointRequest()||'',target=V5RouteTools.checkpoint(routeRefs(),request),allowed=m.markers.map((p,i)=>({p,i})).filter(x=>['Item','Hidden item','Trainer','NPC'].includes(x.p.kind)),f=checkpointListPrefs(m),q=f.query.trim().toLowerCase(),page=A.atlasPage(allowed.filter(x=>(!q||x.p.label.toLowerCase().includes(q))&&(!f.unlinked||!x.p.routeCheckpoint)),f.page,15);
 return details('Link walkthrough checkpoints','<p>Choose the actual reviewed interaction marker. Linking never records an item pickup or battle win. Completion is shared with Route library only through explicit checklist confirmation; rematch records remain separate.</p>'+(target?'<p>Requested objective: '+esc(target.route.name+' · '+target.entry.name)+'</p>':'')+fA('checkpointListFilter',field('query','Marker name',f.query)+'<label class="check"><input type="checkbox" name="unlinked" '+(f.unlinked?'checked':'')+'>Unlinked markers only</label>','Filter checkpoint links')+atlasPageButtons(page,'checkpoint')+page.rows.map(({p,i})=>{const opts=V5RouteTools.markerOptions(routeRefs(),m,p),exact=V5RouteTools.exactMarkerCandidates(routeRefs(),maps,m,p),current=rows.find(x=>x.mapId===m.id&&x.index===i);return fA('checkpointLink','<input type="hidden" name="index" value="'+i+'">'+select('key',p.kind+' · '+p.label,[['','Unlinked'],...opts.map(x=>[x.key,x.route.name+' · '+x.entry.name+' · '+(x.entry.floor||x.entry.location||x.kind)])],p.routeCheckpoint||(opts.some(x=>x.key===request)?request:exact.length===1?exact[0].key:'')),'Save checkpoint link')+(!p.routeCheckpoint&&exact.length===1?'<p>Exact area / name candidate preselected; verify identity before saving.</p>':'')+(current?'<p>'+esc(current.valid?(current.conflict?'Conflicting gift choices':current.excluded?'Alternative already selected':current.done?'Checklist completed':'Checklist incomplete'):'Stale checkpoint link')+'</p>':'')}).join('')+(!allowed.length?'<p>Add a reviewed item, hidden-item, NPC or trainer marker first.</p>':''),'v5atlas-checkpoint-link')
}

function checkpointSearchPanel(){const V5RouteTools=getRouteTools();
 const maps=getMaps(),key=getCheckpointRequest();if(!key)return '';const target=V5RouteTools.checkpoint(routeRefs(),key);if(!target)return '';
 const rows=linkedObjectives().filter(x=>x.key===key&&x.valid),gate=V5RouteTools.objectiveAccess({valid:true,entry:target.entry,route:target.route,kind:target.kind},accessForRoute());
 const review=V5RouteTools.objectiveReview([target.route],maps,getRouteChecks(),T).rows.find(x=>x.key===key),candidates=review?.mapsForReview||[];
 return card('Walkthrough objective: '+esc(target.entry.name),'<p>'+esc(target.route.region+' · '+target.route.name+' · '+(target.entry.location||target.entry.floor||''))+'</p><p>'+esc(gate.status+(gate.missing.length&&gate.missing.every(a=>a.length)?' · Missing: '+gate.missing.map(a=>a.join(' + ')).join(' OR '):''))+' · Story and weekday prerequisites still require review.</p><p>'+esc(rows.length?'Explicitly linked map markers':'No reviewed marker linked yet. Open the relevant imported map and link an interaction marker.')+'</p>'+rows.map(x=>{const m=maps.find(m=>m.id===x.mapId),ref=esc(JSON.stringify([x.mapId,x.index]));return '<div class="vrow"><span>'+esc(mapLabel(m)+' · '+(x.conflict?'Conflicting gift choices':x.excluded?'Alternative already selected':x.done?'Checklist complete':'Checklist incomplete'))+'</span><button type="button" data-atlas-marker-open="'+ref+'">Open</button>'+(m.tileGrid&&x.routeAllowed?'<button type="button" data-atlas-marker-route="'+ref+'">Route here</button>':'')+(m.tileGrid&&target.kind==='trainers'&&target.entry.rematchListed===true&&!target.entry.stageUnresolved?'<button type="button" data-atlas-rematch-route="'+esc(key)+'">Rematch path from recorded position</button>':'')+'</div>'}).join('')+(!rows.length&&candidates.length?'<h4>Local map candidates</h4><p>Title and floor labels are hints; verify actual identity and interaction tile.</p>'+candidates.map(m=>'<div class="vrow"><span>'+esc(m.title+' · '+(m.floor||'Floor unspecified')+' · '+m.floorStatus)+'</span><button type="button" data-atlas-cross-open="'+esc(m.id)+'">Open candidate</button></div>').join(''):'')+'<button type="button" data-atlas-checkpoint-clear="1">Clear objective search</button>');
}
return {mapObjectiveIndex,objectiveMarkerVisible,objectiveOverlay,objectiveMapControls,markerTapPanel,localMarkerPanel,destinationPanel,checkpointPanel,checkpointSearchPanel};
};
if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasMarkerView;
