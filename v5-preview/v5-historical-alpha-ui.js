/* Historical community sightings only; independent of live alerts and saved hunt progress. */
(function(){
'use strict';
const R=V5CommunityHistoricalReference,previous=renderers.Hunting;
if(typeof previous!=='function')return;
let query='',page=0,owner=null,opened=false;
const size=12,attrs='data-historical-alpha';
function reset(){if(owner!==state.current){owner=state.current;query='';page=0;opened=false}}
function panel(){
 reset();
 const rows=R.searchAlpha(query),pages=Math.max(1,Math.ceil(rows.length/size));page=Math.min(page,pages-1);
 const index=R.alphaAreaIndex(V5Routes),links=new Map([...index.byArea.values()].flat().map(x=>[x.row,x.link]));
 const items=rows.slice(page*size,(page+1)*size).map(r=>{
  const link=links.get(r),n=R.alpha.indexOf(r),area=link&&V5Routes.filter(a=>a.id===link.areaId&&a.region===r.region&&a.name===link.area&&a.referenceOnly!==true);
  const local=area?.length===1?V5LatestWorldReports.areaMapUrl({region:area[0].region,name:link.mapArea||area[0].name}):'';
  const map=local?'<div class="historical-alpha-actions"><button type="button" data-historical-alpha-map="'+n+'" aria-expanded="false">Show area map</button> <button type="button" data-historical-alpha-directions="'+n+'">Directions</button><div data-historical-alpha-preview hidden></div></div>':'';
  return '<article class="vrow" data-historical-alpha-row="'+n+'"><div><b>'+esc(r.species)+'</b><small>'+esc([r.region,r.zone,r.subzone].filter(Boolean).join(' · '))+'</small><small>Historical location · current availability unverified</small>'+(r.hiddenAbility?'<small>Listed hidden ability: '+esc(r.hiddenAbility)+'</small>':'')+(r.access?'<small>Historical access note: '+esc(r.access)+'</small>':'')+(r.locationConflict?'<small>Conflicting source location or species; no map link.</small>':'')+'</div>'+map+'</article>';
 }).join('');
 return '<details class="card" '+attrs+(opened?' open':'')+'><summary>Historical Alpha locations</summary><p>Community reference, not a live spawn list. Observation dates, counts and current validity are unknown.</p><p><small>'+R.alpha.length+' location records · '+index.matched+' uniquely matched area names. '+L(R.source.url,'Historical source')+'</small></p><form data-historical-alpha-search>'+field('query','Pokémon, region or location',query,'search','maxlength="80"')+'<button type="submit">Search historical locations</button></form><p role="status">'+rows.length+' matching historical records</p>'+items+(pages>1?'<div class="flex">'+(page?'<button type="button" data-historical-alpha-page="'+(page-1)+'">Previous</button>':'')+'<small>Page '+(page+1)+' of '+pages+'</small>'+(page+1<pages?'<button type="button" data-historical-alpha-page="'+(page+1)+'">Next</button>':'')+'</div>':'')+'</details>';
}
renderers.Hunting=()=>previous()+panel();
document.addEventListener('toggle',e=>{if(e.target.matches?.('details['+attrs+']'))opened=e.target.open},true);
document.addEventListener('submit',e=>{if(!e.target.matches('[data-historical-alpha-search]')||sub!=='Hunting')return;e.preventDefault();query=String(new FormData(e.target).get('query')||'').trim().slice(0,80);page=0;opened=true;rerender()});
document.addEventListener('click',e=>{if(sub!=='Hunting')return;const b=e.target.closest('[data-historical-alpha-page],[data-historical-alpha-map],[data-historical-alpha-directions]');if(!b)return;if(b.hasAttribute('data-historical-alpha-page')){const next=Number(b.dataset.historicalAlphaPage);if(Number.isInteger(next)&&next>=0){page=next;opened=true;rerender()}return}const row=R.alpha[Number(b.dataset.historicalAlphaMap??b.dataset.historicalAlphaDirections)],link=R.resolveAlphaArea(row,V5Routes);
 const areas=V5Routes.filter(a=>a.id===link.areaId&&a.region===row?.region&&a.name===link.area&&a.referenceOnly!==true);
 if(areas.length!==1)return;
 const area=areas[0],mapArea={region:area.region,name:link.mapArea||area.name},href=V5LatestWorldReports.areaMapUrl(mapArea),url=V5LatestWorldReports.sightingMapUrl(mapArea);
 if(b.hasAttribute('data-historical-alpha-directions')){if(href)window.V5FlyNavigation?.openTarget(area.region,area.name);return}
 const preview=b.closest('[data-historical-alpha-row]')?.querySelector('[data-historical-alpha-preview]');if(!preview||!url)return;
 const show=preview.hidden;b.setAttribute('aria-expanded',String(show));b.textContent=show?'Hide area map':'Show area map';preview.hidden=!show;preview.innerHTML=show?'<div class="sighting-inline-map"><iframe loading="lazy" title="'+esc(mapArea.name+' historical area map')+'" src="'+esc(url)+'"></iframe><small>Historical location · exact encounter spot and current availability unverified</small>'+(link.mapArea?'<small>Directions reach '+esc(area.name)+'; final chamber access unverified.</small>':'')+'</div><a href="'+esc(href)+'">Full area map</a>':'';
});
})();
