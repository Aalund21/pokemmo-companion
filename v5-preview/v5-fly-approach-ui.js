(function(){
'use strict';
const tab='Walking & Fly',A=V5FlyAreaAdapter,G=V5PathGraph,R=V5RouteAlternatives,F=V5FlyApproach;
const draft=()=>V().drafts.flyApproachV5??={region:'Kanto',from:'',to:'',departure:'unknown',landings:[],planned:false};
// One-entry, character-scoped cache: immutable bundled route data and exact current access snapshot.
let plannerCache=null;
function planner(){
 const owner=V(),rules=owner.drafts.atlasRegionalAccessV5||{},checks=p().checks||{},snap=V5TilePath.regionalAccess(rules.records||[],checks,rules.flyMaps||[]);
 const context={checks,character:typeof state==='undefined'?undefined:state.current,storyReview:owner.drafts.storyGateReviewV5,status:snap.status,zones:owner.drafts.pathGraphV5?.zones||[],references:V5HMReference.entries,fieldAbilities:V5TilePath.fieldAbilities};
 const signature=JSON.stringify(context);
 if(plannerCache?.owner===owner&&plannerCache.routes===V5Routes&&plannerCache.size===V5Routes.length&&plannerCache.signature===signature)return plannerCache.engine;
 plannerCache=null;
 const engine=A.buildFlyAreaPlanner({routes:V5Routes,graphApi:G,alternativesApi:R,flyApi:F,context});
 plannerCache={owner,routes:V5Routes,size:V5Routes.length,signature,engine};
 return engine;
}
const labels=[['unknown','Not confirmed'],['yes','Confirmed in game'],['no','Not currently accessible']];
const tri=x=>x==='yes'?true:x==='no'?false:undefined;
function savedLandings(f,nodes){
 const valid=new Set(nodes.map(n=>n.id)),seen=new Set();
 return (Array.isArray(f.landings)?f.landings:[]).filter(l=>l&&valid.has(l.areaId)&&!seen.has(l.areaId)&&seen.add(l.areaId)&&['yes','no','unknown'].includes(l.state)).slice(0,60);
}
// A route preview stays in the planner and loads only when opened. This
// is an area reference, not a claim of a verified encounter or tile path.
function approachMap(region,area,kind){
 const api=globalThis.V5LatestWorldReports,href=api?.areaMapUrl({region,name:area}),url=api?.sightingMapUrl({region,name:area});
 if(!href||!url)return '';
 const attribute=kind==='destination'?'data-sighting-destination-map':kind==='landing'?'data-fly-landing-map':kind==='sighting-route'?'data-sighting-route-map':'data-fly-route-map';
 return '<details class="fly-map-preview" data-fly-map-preview data-region="'+esc(region)+'" data-area="'+esc(area)+'"><summary>'+esc(kind==='destination'?'Open encounter area map':kind==='landing'?'Fly landing map · '+area:'Area map · '+area)+'</summary><div data-fly-map-view></div><small>Original area reference · exact walking and encounter locations unverified</small> <a '+attribute+' href="'+esc(href)+'">Full area map</a></details>';
}
document.addEventListener('toggle',e=>{
 const d=e.target;if(!d?.matches?.('details[data-fly-map-preview]'))return;
 const view=d.querySelector('[data-fly-map-view]');if(!view)return;
 if(!d.open){view.replaceChildren();return}
 if(view.childElementCount)return;
 const url=globalThis.V5LatestWorldReports?.sightingMapUrl({region:d.dataset.region,name:d.dataset.area});
 if(!url)return;
 const panel=document.createElement('div');panel.className='sighting-inline-map';
 const frame=document.createElement('iframe');frame.loading='lazy';frame.src=url;frame.title=d.dataset.area+' area map';panel.append(frame);view.append(panel);
},true);
function panel(){
 const f=draft();let engine;
 try{engine=planner()}catch(err){return section(tab,'Reviewed regional area navigation.')+card('Navigation unavailable','<p role="alert">'+esc(err.message)+'</p>')}
 const nodes=engine.nodes.filter(n=>n.region===f.region).sort((a,b)=>a.area.localeCompare(b.area)),by=new Map(nodes.map(n=>[n.id,n])),choices=[['','Choose area'],...nodes.map(n=>[n.id,n.area])],name=id=>by.get(id)?.area||'Unknown area',landings=savedLandings(f,engine.nodes),local=landings.filter(l=>by.has(l.areaId));
 const sighting=f.sighting&&(typeof f.sighting.historicalKey==='string'?globalThis.V5CommunityHistoricalReference?.historicalDestination(f.sighting.historicalKey,V5Routes):globalThis.V5LatestWorldReports?.sightingDestination(f.sighting,V5Routes));
 const isSighting=sighting&&G.key(sighting.region,sighting.area)===f.to&&sighting.region===f.region;
 const mapLink=id=>by.has(id)?approachMap(f.region,name(id),isSighting?'sighting-route':'route'):'';
 const destinationArea=isSighting?V5Routes.find(r=>r.id===sighting.id&&r.region===sighting.region):null;
 const connections=(destinationArea?.connections||[]).filter(c=>c.referenceOnly!==true&&typeof c.name==='string'&&c.name.trim()).slice(0,12);
 const sourceConnections=connections.length?'<details class="sighting-source-approaches" open><summary>Reported area connections</summary><small>Check direction and access in game; these are not certified travel routes.</small>'+connections.map(c=>{const href=globalThis.V5LatestWorldReports.connectionMapUrl(sighting.region,c,V5Routes);return '<div><b>'+(href?'<a data-sighting-connection-map href="'+esc(href)+'">'+esc(c.name)+'</a>':esc(c.name))+'</b> · '+esc(c.direction||'Direction not established')+(c.requires?.length?' · '+esc(c.requires.join(', ')):'')+(c.note?'<small>'+esc(c.note)+'</small>':'')+'</div>'}).join('')+'</details>':'';

 const historical=isSighting&&typeof sighting.historicalKey==='string';
 const sightingTitle=isSighting?(historical?'Historical Alpha '+sighting.species:sighting.kind==='pheno'?(sighting.phenomenonType?sighting.phenomenonType+' phenomenon':'Phenomenon')+(sighting.species?' · '+sighting.species:''):(sighting.kind==='alpha'?'Alpha ':'Swarm ')+sighting.species):'';
 let body=(isSighting?'<section data-sighting-directions><h3>'+esc(sightingTitle+' · '+(sighting.mapArea||sighting.area))+'</h3><p>'+(historical?'Historical source location; current spawn and exact walking tiles unverified.':(sighting.privateObservation?'Your local observation, not a verified spawn tile. ':'Reported area, not a verified spawn tile. ')+(sighting.privateObservation&&Number.isFinite(sighting.endedAt)?'Marked ended.':Number.isFinite(sighting.expiresAt)&&sighting.expiresAt<=Date.now()?'Historical report · estimated window ended.':(sighting.kind==='pheno'||sighting.privateObservation)&&!Number.isFinite(sighting.expiresAt)?'Expiry unknown; check in game.':'Check the current encounter in game.'))+'</p>'+
  (sighting.mapArea?'<p>Travel directions reach '+esc(sighting.area)+'; the map opens '+esc(sighting.mapArea)+'. Final chamber access is unverified.</p>':'')+
  (sighting.reportedArea&&sighting.reportedArea!==(sighting.mapArea||sighting.area)?'<p><b>Reported location:</b> '+esc(sighting.reportedArea)+'</p>':'')+
  (sighting.privateObservation&&Number.isInteger(sighting.channel)?'<p><b>Channel:</b> '+sighting.channel+'</p>':'')+
  (sighting.approach?'<p><b>'+(historical?'Historical access note:':'Reported approach:')+'</b> '+esc(sighting.approach)+'</p>':'')+
  (historical?'':'<p><b>Reported HMs:</b> '+esc(sighting.hm||'Not reported')+'</p>')+approachMap(sighting.region,sighting.mapArea||sighting.area,'destination')+
  (historical?'':globalThis.V5LatestWorldReports.alphapediaLocationUrl({...sighting,area:sighting.reportedArea||sighting.area})?'<p><small>'+L(globalThis.V5LatestWorldReports.alphapediaLocationUrl({...sighting,area:sighting.reportedArea||sighting.area}),'Alphapedia source records')+'</small></p>':'')+
  sourceConnections+'<p>'+ (by.has(f.from)?'Using your saved starting area: '+esc(name(f.from))+'. Change it if you have moved.':'Choose your actual starting area below.')+ '</p>'+btn('go',historical?'Back to historical Alpha locations':sighting.kind==='pheno'?'Back to world reports':'Back to Alpha and swarm reports',historical?'Adventure|Hunting':'Dashboard|Overview')+'</section>':'')+'<p>Compare walking and Fly-assisted approaches using recorded story progress and strict regional field access. Confirm departure and landing separately; do not mark a destination unlocked unless verified in game. No automatic game access.</p>'+
 '<form data-fly-approach="region">'+select('region','Region',regions,f.region)+'<button type="submit">Choose region</button></form>'+
 '<form data-fly-approach="plan">'+grid(select('from','Starting area',choices,f.from)+select('to','Destination',choices,f.to)+select('departure','Can you Fly from this exact starting area?',labels,f.departure||'unknown'))+'<button type="submit">Compare walking and Fly routes</button></form>'+
 '<p>Regional Fly and HM rules come from Map atlas. Landing confirmations are private to this character.</p>'+btn('go','Review regional field access','Adventure|Map atlas')+
 '<details><summary>Manage Fly destinations ('+local.length+')</summary><form data-fly-approach="landing">'+grid(select('area','Fly landing area',choices,'')+select('state','In-game destination access',labels,'unknown'))+'<button type="submit">Save destination confirmation</button></form>'+
 local.map(l=>'<div class="vrow"><span>'+esc(name(l.areaId)+' · '+labels.find(x=>x[0]===l.state)[1])+'</span><button type="button" data-fly-landing-remove="'+esc(l.areaId)+'">Remove</button></div>').join('')+'</details>';
 if(f.planned&&by.has(f.from)&&by.has(f.to)){
  try{
   const q=engine.plan({from:f.from,to:f.to,departureAccess:tri(f.departure),landings:local.map(l=>({areaId:l.areaId,unlocked:tri(l.state)}))});
   body+='<h3>Approaches to '+esc(name(f.to))+'</h3><p>'+esc(q.guidance)+' Area-level references only; not exact tile directions.</p>';
   for(const [status,title] of [['available','Available under recorded access'],['locked','Additional access required'],['unknown','Access or route not confirmed']]){
    const rows=q.options.filter(x=>x.status===status);body+='<h4>'+title+' ('+rows.length+')</h4>';
    if(!rows.length)body+='<p>None discovered.</p>';
    rows.forEach((x,i)=>{
     const headline=(x.method==='fly'?'Fly to '+x.start.area:'Walk from '+x.start.area)+(x.walkingTransitions===null?'':' · '+x.walkingTransitions+' remaining area transitions');
     body+='<details '+(i===0&&(status==='available'||isSighting&&status==='locked'&&!q.options.some(y=>y.status==='available'))?'open':'')+'><summary>'+esc(headline)+'</summary>'+
     (x.method==='fly'&&status==='available'&&by.has(x.start.id)?'<p>Fly to '+esc(x.start.area)+(x.steps.length?', then follow the reviewed area chain below.':'. No further area travel is needed.')+'</p>'+(['Kanto','Hoenn'].includes(f.region)?'<small>In PokeMMO, select a flight point on the Town Map, then Fly. Interface → Quick Map Fly restores first-click flying.</small>':'')+approachMap(f.region,name(x.start.id),'landing'):'')+
     x.reasons.map(z=>'<p>'+esc(z.reason)+'</p>').join('')+
     (x.steps.length?x.steps.map(e=>'<div class="vrow fly-route-row"><div><b>'+esc(name(e.from)+' → '+name(e.to))+'</b><small>'+esc(e.direction+(e.requires.length?' · '+e.requires.join(', '):''))+'</small>'+e.throughNotes.map(t=>'<small>'+esc(t)+'</small>').join('')+'<small>'+esc(e.source)+'</small>'+'</div>'+mapLink(e.to)+'</div>').join(''):status==='available'?'<p>No additional area transitions; check the exact in-area destination separately.</p>':'<p>No actionable area chain shown.</p>')+
     '</details>';
    });
   }
  }catch(err){body+='<p role="alert">'+esc(err.message)+'</p>'}
 }
 return section(tab,'Progression-aware walking and Fly approaches.')+card('Route comparison',body);
}
function openTarget(region,area){
 const engine=planner(),id=G.key(region,area);
 if(!engine.nodes.some(n=>n.id===id&&n.region===region))return false;
 const f=draft();if(f.region!==region){f.region=region;f.from='';f.departure='unknown'}
 delete f.sighting;f.to=id;f.planned=false;save();go('Adventure',tab);return true;
}
function openDestination(target,reference=target){
 if(!target)return false;
 const engine=planner(),id=G.key(target.region,target.area);
 if(!engine.nodes.some(n=>n.id===id&&n.region===target.region))return false;
 const f=draft(),same=f.region===target.region&&engine.nodes.some(n=>n.id===f.from&&n.region===target.region);
 if(!same){f.from='';f.departure='unknown'}
 f.region=target.region;f.to=id;f.planned=same;
 // Save only bounded factual reference fields, never an inferred position,
 // raw provider payload, completion or new access confirmation.
 f.sighting=reference;save();go('Adventure',tab);return true;
}
function openSighting(report){return openDestination(globalThis.V5LatestWorldReports?.sightingDestination(report,V5Routes));}
function openHistoricalAlpha(row){
 const target=globalThis.V5CommunityHistoricalReference?.historicalDestination(row,V5Routes);
 return target?openDestination(target,{historicalKey:target.historicalKey}):false;
}
document.addEventListener('change',e=>{
 const form=e.target.closest('form[data-fly-approach="plan"]');
 if(form&&e.target.name==='from')form.elements.departure.value='unknown';
});
document.addEventListener('submit',e=>{
 const k=e.target.dataset.flyApproach;if(!k)return;e.preventDefault();
 try{
  const f=draft(),v=formData(e.target),engine=planner(),nodes=engine.nodes,local=id=>nodes.some(n=>n.id===id&&n.region===f.region);
  if(k==='region'){if(!regions.includes(v.region))throw Error('Choose a region');if(v.region!==f.region){delete f.sighting;Object.assign(f,{region:v.region,from:'',to:'',departure:'unknown',planned:false})}}
  else if(k==='plan'){if(!local(v.from)||!local(v.to)||!labels.some(x=>x[0]===v.departure))throw Error('Choose starting area, destination and departure access');if(v.to!==f.to)delete f.sighting;Object.assign(f,{from:v.from,to:v.to,departure:v.departure,planned:true})}
  else if(k==='landing'){if(!local(v.area)||!labels.some(x=>x[0]===v.state))throw Error('Choose an exact landing area and its observed access');const landings=savedLandings(f,nodes).filter(l=>l.areaId!==v.area);if(landings.length>=60||landings.filter(l=>local(l.areaId)).length>=12)throw Error('Keep at most 12 candidate landings per region');f.landings=[...landings,{areaId:v.area,state:v.state}]}
  save();rerender();
 }catch(err){alert(err.message)}
});
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-fly-landing-remove]');if(!b)return;const f=draft();f.landings=savedLandings(f,planner().nodes).filter(l=>l.areaId!==b.dataset.flyLandingRemove);save();rerender();
});
// Read-only comparison for other reference pages. Saved origin and landings are not live position.
function reviewContext(){
 const f=V().drafts.flyApproachV5||{};
 return {region:f.region||'',from:f.from||'',departure:f.departure||'unknown'};
}
function reviewTarget(id){
 const f=V().drafts.flyApproachV5||{},engine=planner(),origin=engine.nodes.find(n=>n.id===f.from&&n.region===f.region),dest=engine.nodes.find(n=>n.id===id);
 if(!origin||!dest)return {status:'choose-start',options:[]};
 if(origin.region!==dest.region)return {status:'interregional',options:[]};
 const landings=savedLandings(f,engine.nodes).filter(l=>engine.nodes.some(n=>n.id===l.areaId&&n.region===origin.region)).slice(0,12);
 return engine.plan({from:origin.id,to:dest.id,departureAccess:tri(f.departure),landings:landings.map(l=>({areaId:l.areaId,unlocked:tri(l.state)}))});
}
function reviewItinerary(region,stops){
 const f=V().drafts.flyApproachV5||{},engine=planner(),origin=engine.nodes.find(n=>n.id===f.from&&n.region===f.region);
 if(!origin||origin.region!==region)return {status:'choose-start',legs:[],unplaced:stops.map(s=>({...s,status:'choose-start'}))};
 const landings=savedLandings(f,engine.nodes).filter(l=>engine.nodes.some(n=>n.id===l.areaId&&n.region===region)).slice(0,12);
 return {status:'reviewed',...engine.itinerary({from:origin.id,stops,departureAccess:tri(f.departure),landings:landings.map(l=>({areaId:l.areaId,unlocked:tri(l.state)}))})};
}
globalThis.V5FlyNavigation={openTarget,openSighting,openHistoricalAlpha,reviewContext,reviewTarget,reviewItinerary};
moduleTabs.Adventure.push(tab);renderers[tab]=panel;
// Add an exact-area handoff without modifying the Route library or map graph source.
function routeHandoff(region,area){return '<button type="button" data-fly-route-target="'+esc(G.key(region,area))+'">Plan walking &amp; Fly to '+esc(region+' · '+area)+'</button>'}
const originalLibrary=renderers['Route library'];
if(typeof originalLibrary==='function')renderers['Route library']=function(){
 const html=originalLibrary(),r=V5Routes.find(x=>x.id===V().ui.routeLibraryV5?.id);
 return r&&V().ui.routeLibraryV5?.focusMode!=='overview'?html+details('Compare walking and Fly to this area',routeHandoff(r.region,r.name),'v5-area-fly-shortcut'):html;
};
const originalConnections=renderers['Map connections'];
if(typeof originalConnections==='function')renderers['Map connections']=function(){
 const html=originalConnections(),id=V().drafts.pathGraphV5?.to;
 if(!id)return html;
 const n=planner().nodes.find(x=>x.id===id);
 return n?html+details('Compare walking and Fly',routeHandoff(n.region,n.area),'v5-connection-fly-shortcut'):html;
};
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-fly-route-target]');if(!b)return;
 try{const n=planner().nodes.find(x=>x.id===b.dataset.flyRouteTarget);if(n)openTarget(n.region,n.area)}catch(err){alert(err.message)}
});

})();
