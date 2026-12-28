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
// A persistent frame sits outside the routinely re-rendered content element.
let frame=null;
function mapLanding(){return '<div data-live-map-placeholder aria-hidden="true"></div>'}
function syncMap(){
 const active=currentModule==='Adventure'&&sub===mapTab;
 document.body.classList.toggle('map-screen',active);
 if(active&&!frame){
  frame=document.createElement('iframe');frame.id='v5-live-map';frame.title='Interactive PokeMMO world map';frame.src='./unova-local-review.html?map=1';frame.hidden=true;content.after(frame);
 }
 if(frame)frame.hidden=!active;
 if(active)requestAnimationFrame(sizeMap);
}
function sizeMap(){
 if(!frame||frame.hidden)return;
 const top=frame.getBoundingClientRect().top;
 const bottom=document.getElementById('nav').getBoundingClientRect().top;
 frame.style.height=Math.max(220,Math.floor(bottom-top))+'px';
}
const renderPage=render;
render=function(){renderPage();syncMap()};
window.addEventListener('resize',sizeMap);
window.visualViewport?.addEventListener('resize',sizeMap);
const style=document.createElement('style');
style.textContent='body.map-screen{padding-inline:0;overflow:hidden}body.map-screen main{max-width:none}body.map-screen #v5AppClock,body.map-screen #v5-open-reference-finder,body.map-screen #content{display:none!important}body.map-screen #vsub{margin:0 8px 6px}#v5-live-map{width:100%;border:0;display:block;background:var(--bg);height:60dvh}#v5-live-map[hidden]{display:none}';
document.head.append(style);
function researchLanding(){
 const embedded=window.v5EmbeddedAreaMapPanel?.();if(embedded)return embedded;
 const links=researchRoutes.map(([route,label])=>shortcut(label,route)).join('');
 const video=moduleTabs.Settings.includes('Video review')&&typeof renderers['Video review']==='function'?btn('go','Review a recording','Settings|Video review','quiet'):'';
 return section('Map research','Archived references, planning utilities and evidence review. These are not the new HD regional maps.')
  +card('Find an area reference',window.v5MapAreaSearch?.()||'')
  +card('Plan a route',shortcut('Plan a route',walkingTab,'primary'))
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
  go('Settings',researchTab);
  window.v5OpenEmbeddedAreaMap('unova:anville-town',true);
 },{once:true});

document.addEventListener('click',e=>{if([mapTab,researchTab].includes(sub)&&e.target.closest('[data-map-task-atlas]'))window.v5OpenFullAtlas?.()});
})();
