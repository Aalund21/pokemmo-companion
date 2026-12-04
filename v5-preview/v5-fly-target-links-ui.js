(function(){
'use strict';
const T=V5FlyTargets.makeTargetIndex(V5Routes,V5PathGraph.key);
const button=(n,label='Plan walking & Fly')=>n?'<button type="button" data-fly-route-target="'+esc(n.id)+'">'+esc(label)+'</button>':'<small>Exact regional area not linked; no route guessed.</small>';
function wrap(tab,extra){
 const previous=renderers[tab];if(typeof previous!=='function')return;
 renderers[tab]=function(){const html=previous();let more='';try{more=extra()||''}catch(err){more=card('Navigation links','<p role="alert">'+esc(err.message)+'</p>')}return more+html};
}
function groupPanel(title,data,notice){
 if(!data.matched.length&&!data.unmatched.length)return '';
 const rows=[...data.matched,...data.unmatched];
 return details(title,'<p>'+esc(notice)+'</p><p>'+data.matched.length+' exact area matches · '+data.unmatched.length+' unmatched areas. Area matching does not establish access.</p>'+
 rows.slice(0,60).map(x=>'<div class="vrow"><div><b>'+esc(x.region+' · '+x.area)+'</b>'+x.notes.slice(0,8).map(n=>'<small>'+esc(n)+'</small>').join('')+(x.notes.length>8?'<small>Additional conditions in original reference.</small>':'')+'</div>'+button(x.target)+'</div>').join('')+(rows.length>60?'<p>First 60 areas shown; use the original reference or Location atlas for other entries.</p>':''),'fly-target:'+title);
}
wrap('Location atlas',()=>{
 const k=V().ui.locationV5?.key;if(!k)return '';let pair;try{pair=JSON.parse(k)}catch{return ''}
 if(!Array.isArray(pair)||pair.length!==2)return '';
 const [region,area]=pair;return card('Navigate to encounter area','<p>'+esc(region+' · '+area)+'</p><p>Check encounter method, floor, timing and other conditions in the original reference.</p>'+button(T.resolve(region,area)));
});
wrap('Linked reference',()=>{
 const f=V().ui.referenceV5;if(!f||f.selected==null)return '';
 const data=v5Data(f.kind);if(!Array.isArray(data))return '';
 const x=data.find(y=>y.id===f.selected);if(!x)return '';
 if(f.kind==='species')return groupPanel('Navigate to Pokémon encounter areas',T.encounters(x),'Encounter listings are not guarantees of current spawns or obtainable forms.');
 if(f.kind==='items')return groupPanel('Navigate to item acquisition areas',T.acquisition([x.name]),'Fixed route reference only; verify floor, item requirements, availability and collection status.');
 if(f.kind==='moves'){
  const names=(v5Data('items')||[]).map(i=>i.name).filter(n=>typeof n==='string'&&/^(TM|HM)\s*-\s*/i.test(n)&&n.replace(/^(TM|HM)\s*-\s*/i,'').trim().toLowerCase()===String(x.name).trim().toLowerCase());
  return groupPanel('Navigate to move machine acquisition',T.acquisition(names),'Exact imported TM/HM names and sourced item pickups only. Other move learning methods remain in the original reference.');
 }
 return '';
});
function eventRows(rows){
 const events=rows.map(x=>T.event(x)).filter(Boolean).sort((a,b)=>b.observed-a.observed).slice(0,50);
 return events.map(x=>'<div class="vrow"><div><b>'+esc(x.kind+' · '+x.label)+'</b><small>'+esc(x.region+' · '+x.area+' · '+x.status)+'</small></div>'+(/Ended|Past reported expiry/.test(x.status)?'<small>Historical report only</small>':button(x.target))+'</div>').join('');
}
const reports=()=>V().drafts.eventHubV5?.reports||[];
wrap('Reviewed events',()=>{const body=eventRows(reports());return body?details('Navigate to recorded event areas','<p>Local observations only. Verify current spawn, channel and expiry separately.</p>'+body,'fly-event-links'):''});
wrap('Sightings',()=>{const body=eventRows(V().sightings||[]);return body?details('Navigate to sighting areas','<p>Local observations only. Unknown expiry is not confirmed active.</p>'+body,'fly-sighting-links'):''});
wrap('Hunting resources',()=>{
 const id=V().drafts.alphaPrepV5?.reportId,r=reports().find(x=>x.id===id&&x.kind==='Alpha'),body=eventRows(r?[r]:[]);
 return body?card('Navigate to selected Alpha report',body+'<p>Travel allowance remains a manual estimate; area transitions are not minutes.</p>'):'';
});
wrap('Community callouts',()=>{const body=eventRows(reports());return body?details('Navigate to local callout areas','<p>Local reports only; no automatic game data or publishing.</p>'+body,'fly-callout-links'):''});
const cropLinks=()=>V().drafts.flyCropTargetsV5??={};
wrap('Farming',()=>{
 const batches=(V().farmCareV5||[]).filter(x=>!x.done),links=cropLinks();
 if(!batches.length)return '';
 const choices=[['','Choose exact area'],...T.nodes.slice().sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area)).map(n=>[n.id,n.region+' · '+n.area])];
 return details('Navigate to actual crop batches','<p>Choose the exact plot area yourself. Free-text crop names do not establish a region or map location. This does not change watering, inventory or harvest records.</p>'+
 '<form data-fly-crop-link="1">'+grid(select('batch','Active crop batch',batches.map(b=>[b.id,b.name+' · '+(b.location||'No plot location')]),batches[0].id)+select('area','Confirmed plot area',choices,''))+'<button type="submit">Save or clear area</button></form>'+
 batches.slice(0,50).map(b=>{const link=Object.hasOwn(links,b.id)?links[b.id]:null,n=link&&link.location===b.location?T.nodes.find(x=>x.id===link.areaId):null;return '<div class="vrow"><div><b>'+esc(b.name)+'</b><small>'+esc(b.location||'No plot location recorded')+'</small>'+(n?'<small>'+esc(n.region+' · '+n.area)+'</small>':'')+'</div>'+button(n)+'</div>'}).join('')+(batches.length>50?'<p>First 50 active batches displayed.</p>':''),'fly-crop-links');
});
document.addEventListener('submit',e=>{
 if(!e.target.dataset.flyCropLink)return;e.preventDefault();
 try{const f=formData(e.target),b=(V().farmCareV5||[]).find(x=>x.id===f.batch&&!x.done);if(!b||!T.nodes.some(x=>x.id===f.area)&&f.area!=='')throw Error('Choose a current crop and exact area');
 const links=cropLinks();if(f.area)Object.defineProperty(links,b.id,{value:{areaId:f.area,location:b.location},writable:true,enumerable:true,configurable:true});else delete links[b.id];save();rerender()}catch(err){alert(err.message)}
});
// Optional integration with the independent wiki PR when both feature branches are assembled.
wrap('Find items & moves',()=>{
 const s=V().ui.wikiAcquisitionV5,routeKey=s?.stack?.at(-1);if(typeof routeKey!=='string'||typeof V5WikiAcquisition==='undefined')return '';
 const route=V5WikiAcquisition.build(V5Routes).detail(routeKey);
 if(route?.kind!=='area')return '';
 const r=V5Routes.find(x=>x.id===route.routeId);return r?card('Navigate to acquisition area',button(T.resolve(r.region,r.name))):'';
});
})();
