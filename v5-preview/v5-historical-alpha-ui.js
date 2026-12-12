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
  const link=links.get(r),n=R.alpha.indexOf(r);
  return '<article class="vrow" data-historical-alpha-row="'+n+'"><div><b>'+esc(r.species)+'</b><small>'+esc([r.region,r.zone,r.subzone].filter(Boolean).join(' · '))+'</small><small>Historical location · current availability unverified</small>'+(r.hiddenAbility?'<small>Listed hidden ability: '+esc(r.hiddenAbility)+'</small>':'')+(r.access?'<small>Historical access note: '+esc(r.access)+'</small>':'')+(r.locationConflict?'<small>Conflicting source location or species; no map link.</small>':'')+'</div>'+(link?'<button type="button" data-historical-alpha-map="'+n+'">Area reference</button>':'')+'</article>';
 }).join('');
 return '<details class="card" '+attrs+(opened?' open':'')+'><summary>Historical Alpha locations</summary><p>Community reference, not a live spawn list. Observation dates, counts and current validity are unknown.</p><p><small>'+R.alpha.length+' location records · '+index.matched+' uniquely matched area names. '+L(R.source.url,'Historical source')+'</small></p><form data-historical-alpha-search>'+field('query','Pokémon, region or location',query,'search','maxlength="80"')+'<button type="submit">Search historical locations</button></form><p role="status">'+rows.length+' matching historical records</p>'+items+(pages>1?'<div class="flex">'+(page?'<button type="button" data-historical-alpha-page="'+(page-1)+'">Previous</button>':'')+'<small>Page '+(page+1)+' of '+pages+'</small>'+(page+1<pages?'<button type="button" data-historical-alpha-page="'+(page+1)+'">Next</button>':'')+'</div>':'')+'</details>';
}
renderers.Hunting=()=>previous()+panel();
document.addEventListener('toggle',e=>{if(e.target.matches?.('details['+attrs+']'))opened=e.target.open},true);
document.addEventListener('submit',e=>{if(!e.target.matches('[data-historical-alpha-search]')||sub!=='Hunting')return;e.preventDefault();query=String(new FormData(e.target).get('query')||'').trim().slice(0,80);page=0;opened=true;rerender()});
document.addEventListener('click',e=>{if(sub!=='Hunting')return;const b=e.target.closest('[data-historical-alpha-page],[data-historical-alpha-map]');if(!b)return;if(b.hasAttribute('data-historical-alpha-page')){const next=Number(b.dataset.historicalAlphaPage);if(Number.isInteger(next)&&next>=0){page=next;opened=true;rerender()}return}const row=R.alpha[Number(b.dataset.historicalAlphaMap)],link=R.resolveAlphaArea(row,V5Routes);if(link.areaId)window.v5OpenAreaReference?.(link.areaId)});
})();
