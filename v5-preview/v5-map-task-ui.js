/* Player-facing entry point; original tools remain independent and keep their state. */
(function(){
'use strict';

const mapTab='Map', walkingTab='Walking & Fly';
const adventure=(label,target,cls='quiet')=>btn('go',label,'Adventure|'+target,cls);
const available=target=>moduleTabs.Adventure.includes(target)&&typeof renderers[target]==='function';
const shortcut=(label,target,cls)=>available(target)?adventure(label,target,cls):'';

function routeTools(){
 const links=[
  shortcut('Check area connections','Map connections'),
  shortcut('Travel between regions','Regional travel'),
  shortcut('Plan several stops','Multi-stop trips'),
  shortcut('Plan for a deadline','Timed trips')
 ].join('');
 return links?details('More ways to plan a trip','<p>Check entrances and exits, cross regions, combine stops, or plan around an expiry.</p><div class="flex">'+links+'</div>','v5-map-task-route-tools'):'';
}

function placeTools(){
 const locations=available('Location atlas')?renderers['Location atlas']:null;
 return card('Find a place',(window.v5MapAreaSearch?.()||'<div class="flex">'+shortcut('Find an area or interior','Route library')+'</div>')+'<div class="flex">'+(available('Map atlas')?'<button type="button" data-map-task-atlas>Open full map atlas</button>':'')+'</div>')
   +(locations?details('Search encounters by location',locations(),'v5-map-task-locations'):'');
}

function reviewTools(){
 const links=shortcut('Town terrain evidence','Town terrain evidence')
  +(moduleTabs.Settings.includes('Video review')&&typeof renderers['Video review']==='function'?btn('go','Review a recording','Settings|Video review','quiet'):'');
 return links?details('Map review','<p>Inspect terrain, floors, or recordings when a map is incomplete. Unreviewed sections are not confirmed routes.</p><div class="flex">'+links+'</div>','v5-map-task-review'):'';
}

function mapLanding(){
 const embedded=window.v5EmbeddedAreaMapPanel?.();if(embedded)return section('Map','Inspect an area map.')+embedded;
 return section('Map','Find an area, look up an encounter, or plan your next trip.')
  +placeTools()+card('Plan your next trip','<p>Compare walking and Fly options from an area you choose. The planner keeps unknown connections separate from reviewed options.</p><div class="flex">'+shortcut('Plan a route',walkingTab,'primary')+'</div>')
  +routeTools()+reviewTools();
}

if(!moduleTabs.Adventure.includes(mapTab))moduleTabs.Adventure.push(mapTab);
renderers[mapTab]=mapLanding;
document.addEventListener('click',e=>{if(sub===mapTab&&e.target.closest('[data-map-task-atlas]'))window.v5OpenFullAtlas?.()});

})();
