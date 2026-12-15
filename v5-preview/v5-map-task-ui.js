/* Player-facing map hub. Legacy research tools retain their saved routes and state. */
(function(){
'use strict';
const mapTab='Map',walkingTab='Walking & Fly',researchTab='Map research';
const available=target=>moduleTabs.Adventure.includes(target)&&typeof renderers[target]==='function';
const shortcut=(label,target,cls='quiet')=>available(target)?btn('go',label,'Adventure|'+target,cls):'';
const researchRoutes=[
 ['Map atlas','Legacy map atlas'],['Locations','Location records'],['Location atlas','Location index'],
 ['Map connections','Connections'],['Regional travel','Region travel'],['Multi-stop trips','Multi-stop trips'],
 ['Timed trips','Timed trips'],['Interior layouts','Interior layouts'],['Town terrain evidence','Town terrain evidence']
];
const researchLink=()=>btn('go','Map review','Settings|'+researchTab,'quiet');
function hostedMap(){
 return card('World map','<div data-hosted-regional-maps><a class="primary" style="display:block;text-align:center;padding:12px;border-radius:9px;background:var(--accent,#17655a);color:white;text-decoration:none;font-weight:700" href="./unova-local-review.html" data-hosted-unova-map>Open world map</a><p class="muted">Pan and zoom through regions, then select an area. Unova terrain available; gameplay verification in progress.</p><p class="muted">Kanto · Johto · Hoenn · Sinnoh — private preview available with the verified local map pack; HD artwork and gameplay verification in development.</p></div>');
}
function mapLanding(){
 const embedded=window.v5EmbeddedAreaMapPanel?.();if(embedded)return embedded;
 return section('Map','Open a regional map, find an area, or plan a route.')+hostedMap()
  +card('Find an area',(window.v5MapAreaSearch?.()||'<div class="flex">'+shortcut('Find an area or interior','Route library')+'</div>'))
  +card('Plan your next trip','<div class="flex">'+shortcut('Plan a route',walkingTab,'primary')+'</div>')
  +'<div class="flex">'+researchLink()+'</div>';
}
function researchLanding(){
 const links=researchRoutes.map(([route,label])=>shortcut(label,route)).join('');
 const video=moduleTabs.Settings.includes('Video review')&&typeof renderers['Video review']==='function'?btn('go','Review a recording','Settings|Video review','quiet'):'';
 return section('Map research','Archived references, planning utilities and evidence review. These are not the new HD regional maps.')
  +card('Legacy map tools','<div class="flex">'+(available('Map atlas')?'<button type="button" data-map-task-atlas>Open full map atlas</button>':'')+links+video+'</div>')
  +card('Return to gameplay',btn('go','Return to Map','Adventure|Map','primary'));
}
if(!moduleTabs.Adventure.includes(mapTab))moduleTabs.Adventure.push(mapTab);
if(!moduleTabs.Settings.includes(researchTab))moduleTabs.Settings.push(researchTab);
renderers[mapTab]=mapLanding;
renderers[researchTab]=researchLanding;
window.v5LegacyMapResearchRoutes=Object.freeze(researchRoutes.map(([route])=>route));
 // A fixed deep link restores the prior footage-based Anville illustration.
 // No arbitrary route or executable content can be supplied in the URL.
 document.addEventListener('DOMContentLoaded',()=>{
  if(new URLSearchParams(location.search).get('mapReference')!=='unova:anville-town')return;
  if(typeof window.v5OpenEmbeddedAreaMap!=='function')return;
  go('Adventure','Map');
  window.v5OpenEmbeddedAreaMap('unova:anville-town',true);
 },{once:true});

document.addEventListener('click',e=>{if([mapTab,researchTab].includes(sub)&&e.target.closest('[data-map-task-atlas]'))window.v5OpenFullAtlas?.()});
})();
