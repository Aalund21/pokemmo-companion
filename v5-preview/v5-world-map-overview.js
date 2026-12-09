/* Original schematic atlas. Region sheets are not geographic positions or movement evidence. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports){module.exports=api;return}
 root.V5WorldMapOverview=api;
 api.install();
})(globalThis,function(){
 'use strict';
 const art=Object.freeze({
  Kanto:{trail:'#9ad79e',shape:'M16 54 24 42 34 42 44 27 59 29 68 41 90 38 99 55 110 58 106 77 87 79 80 96 61 97 49 81 30 82 17 70Z',ridge:'M27 65 42 51 54 60 65 44 87 63 98 63'},
  Johto:{trail:'#e2c374',shape:'M19 70 31 60 29 47 46 40 52 23 69 30 74 47 95 51 109 63 98 81 78 83 69 99 54 98 45 85 25 87Z',ridge:'M31 71 46 57 57 65 65 46 81 59 96 66'},
  Hoenn:{trail:'#69c6b4',shape:'M15 49 29 37 43 45 59 34 72 38 86 54 106 57 113 69 100 84 81 78 72 95 57 88 54 70 39 66 29 74 18 64Z M21 88 31 93 27 103 17 101Z M96 94 107 91 113 102 100 106Z',ridge:'M22 56 38 51 51 57 62 46 84 62 103 67'},
  Sinnoh:{trail:'#b3d5e6',shape:'M14 59 26 48 40 47 49 23 66 19 79 29 88 50 112 52 106 72 94 79 88 94 69 98 58 84 38 91 24 80Z',ridge:'M24 70 39 60 52 63 63 35 77 65 97 63 104 57'},
  Unova:{trail:'#beabeb',shape:'M17 52 35 45 38 32 60 24 76 27 86 45 101 38 111 49 109 67 96 83 83 79 69 101 53 96 43 84 25 87 16 74Z',ridge:'M27 66 42 56 50 68 67 46 80 50 93 64 103 61'}
 });
 const normalize=x=>String(x??'').normalize('NFKD').replace(/\p{M}/gu,'').trim().toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const regions=Object.freeze(Object.keys(art));
 const steps=Object.freeze([100,125,150,175,200,250]);
 const zoom=(current,delta)=>steps[Math.max(0,Math.min(steps.length-1,Math.max(0,steps.indexOf(current))+Math.sign(delta)))];
 function matches(routes,region,query=''){
  if(!regions.includes(region))return [];
  const tokens=normalize(query).split(' ').filter(Boolean);
  return routes.filter(r=>{
   if(r.region!==region)return false;
   const name=normalize(r.name),words=name.split(' ');
   return tokens.every(token=>/^\d+$/.test(token)?words.includes(token):name.includes(token));
  })
   .sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true})||a.id.localeCompare(b.id));
 }
 function coverage(routes){
  return regions.map(region=>({region,areas:routes.filter(r=>r.region===region).length}));
 }
 function install(){
  const atlas=renderers['Map atlas'];if(typeof atlas!=='function')return;
  const prefs=()=>V().ui.worldMapOverviewV5??={open:false,region:'',zoom:100,query:''};
  const directory=()=>typeof window.v5CompactAreaDirectory==='function'?window.v5CompactAreaDirectory():V5Routes;
  const button=(data,label,ex='')=>'<button type="button" '+data+' '+ex+'>'+esc(label)+'</button>';
  const drawing=region=>{
   const a=art[region];
   return '<svg aria-hidden="true" focusable="false" viewBox="0 15 124 94"><path d="'+a.shape+'" fill="'+a.trail+'" fill-opacity=".24" stroke="'+a.trail+'" stroke-width="1.6" stroke-linejoin="round"/><path d="'+a.ridge+'" fill="none" stroke="'+a.trail+'" stroke-width="1.7" stroke-linecap="round" opacity=".77"/></svg>';
  };
  const isDiagram=r=>{const route=V5Routes.find(x=>x.id===r.id);return !!route&&typeof V5BuiltInAreaMaps!=='undefined'&&V5BuiltInAreaMaps.available(route.id,V5Atlas,route)};
  const areaHTML=r=>button('data-world-map-area="'+esc(r.id)+'"',r.name,'class="ow-area-button"')+
   (r.referenceOnly?'<small class="ow-diagram">Reference only · map unverified</small>':isDiagram(r)?'<small class="ow-diagram">Built-in diagram</small>':'');
  const find=(region,query)=>{
   const rows=matches(directory(),region,query);
   return {count:rows.length,body:rows.length?rows.map(r=>'<li>'+areaHTML(r)+'</li>').join(''):'<li class="ow-empty">No areas match that search.</li>'};
  };
  function content(){
   const u=prefs(),region=regions.includes(u.region)?u.region:'',z=steps.includes(u.zoom)?u.zoom:100;
   const bar='<div class="ow-controls">'+(region?button('data-world-map-region=""','All regions'):'')+
    '<div class="ow-zoom" role="group" aria-label="Map zoom">'+button('data-world-map-zoom="-1"','−','aria-label="Zoom out"'+(z===100?' disabled':''))+
    button('data-world-map-zoom="0"',z+'%','aria-label="Reset zoom to 100 percent"')+
    button('data-world-map-zoom="1"','+','aria-label="Zoom in"'+(z===250?' disabled':''))+'</div>'+
    button('data-world-map-toggle="tools"','Atlas tools')+'</div>';
   const panels=region?'<div class="ow-region-banner">'+drawing(region)+'<div><b>'+esc(region)+'</b>'+
    (V5Travel.ports[region]?'<small>Regional port · '+esc(V5Travel.ports[region])+'</small>':'')+'</div></div>':
    '<div class="ow-regions">'+coverage(directory()).map(({region,areas})=>'<button type="button" class="ow-sheet" data-world-map-region="'+esc(region)+'">'+drawing(region)+
     '<span>'+esc(region)+'</span><small>'+areas+' area references</small></button>').join('')+'</div>';
   const board='<div class="ow-viewport" tabindex="0" aria-label="'+esc(region?region+' overview':'Five region overview')+'"><div class="ow-canvas" style="width:'+z+'%;--ow-scale:'+(z/100)+'">'+panels+'</div></div>';
   const summary=region?find(region,u.query):null;
   const areas=summary?'<div class="ow-search"><label for="ow-area-search">Find an area in '+esc(region)+'</label><input id="ow-area-search" type="search" maxlength="96" placeholder="City, route, or cave" value="'+esc(u.query)+'"><small id="ow-area-count" aria-live="polite">'+summary.count+' '+(summary.count===1?'area':'areas')+'</small></div>'+
    '<ul class="ow-area-list" aria-label="'+esc(region)+' areas">'+summary.body+'</ul>':'';
   return '<section class="ow-atlas" data-world-map-overview><header><h2 id="ow-title" tabindex="-1">'+(region?esc(region)+' map':'World map')+'</h2><small>Region overview · not to scale</small></header>'+
    bar+board+areas+'</section>';
  }
  renderers['Map atlas']=function(){
   const u=prefs(),a=V().ui.atlasV5;
   if(u.open&&!a?.areaPending&&!a?.wikiPending)return content();
   if(a?.areaPending||a?.wikiPending)u.open=false;
   return '<div class="ow-entry">'+button('data-world-map-toggle="world"','World map','class="primary"')+'</div>'+atlas();
  };
  function focus(s){document.querySelector(s)?.focus({preventScroll:true})}
  document.addEventListener('click',e=>{
   if(sub!=='Map atlas'||!(e.target instanceof Element))return;
   const b=e.target.closest('[data-world-map-toggle],[data-world-map-region],[data-world-map-zoom],[data-world-map-area]');
   if(!b)return;
   const u=prefs();
   if(b.hasAttribute('data-world-map-toggle')){
    u.open=b.dataset.worldMapToggle==='world';
    save();rerender();focus(u.open?'#ow-title':'[data-world-map-toggle="world"]');return;
   }
   if(!u.open)return;
   if(b.hasAttribute('data-world-map-region')){
    const r=b.dataset.worldMapRegion;
    if(r&&!regions.includes(r))return;
    u.region=r;u.query='';u.zoom=100;
    save();rerender();focus('#ow-title');return;
   }
   if(b.hasAttribute('data-world-map-zoom')){
    const viewport=document.querySelector('.ow-viewport'),canvas=viewport?.querySelector('.ow-canvas');
    const start=steps.includes(u.zoom)?u.zoom:100,delta=Number(b.dataset.worldMapZoom);
    if(!viewport||!canvas||![-1,0,1].includes(delta))return;
    u.zoom=delta?zoom(start,delta):100;
    const x=viewport.scrollLeft+viewport.clientWidth/2,y=viewport.scrollTop+viewport.clientHeight/2;
    canvas.style.width=u.zoom+'%';canvas.style.setProperty('--ow-scale',String(u.zoom/100));
    const scale=u.zoom/start;
    viewport.scrollLeft=delta?x*scale-viewport.clientWidth/2:0;
    viewport.scrollTop=delta?y*scale-viewport.clientHeight/2:0;
    const minus=document.querySelector('[data-world-map-zoom="-1"]'),plus=document.querySelector('[data-world-map-zoom="1"]'),reset=document.querySelector('[data-world-map-zoom="0"]');
    minus.disabled=u.zoom===100;plus.disabled=u.zoom===250;reset.textContent=u.zoom+'%';
    if(b.disabled)reset.focus({preventScroll:true});save();return;
   }
   const r=directory().find(x=>x.id===b.dataset.worldMapArea&&x.region===u.region);
   if(!r)return;
   // The area workspace owns map/diagram availability and exact navigation.
   save();if(r.referenceOnly)window.v5OpenCompactArea?.(r.id);else window.v5OpenAreaWorkspace?.(r.id);
  });
  document.addEventListener('input',e=>{
   if(sub!=='Map atlas'||e.target?.id!=='ow-area-search')return;
   const u=prefs(),root=e.target.closest('[data-world-map-overview]');
   if(!root||!regions.includes(u.region))return;
   u.query=e.target.value.slice(0,96);
   const summary=find(u.region,u.query);
   root.querySelector('#ow-area-count').textContent=summary.count+' '+(summary.count===1?'area':'areas');
   root.querySelector('.ow-area-list').innerHTML=summary.body;
  });
  const style=document.createElement('style');
  style.textContent=`
.ow-entry{margin:4px 0 8px}.ow-atlas{min-width:0;border:1px solid var(--border);background:var(--panel);border-radius:13px;padding:12px}
.ow-atlas header{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 8px;margin-bottom:8px}
.ow-atlas h2{margin:0}.ow-atlas small{color:var(--muted)}
.ow-controls{display:flex;align-items:center;flex-wrap:wrap;gap:5px;margin:0 0 8px}
.ow-controls>button:last-child{margin-inline-start:auto}.ow-zoom{display:flex;gap:4px}
.ow-controls button{min-height:44px}.ow-zoom button{min-width:42px;padding-inline:6px}
.ow-zoom button[data-world-map-zoom="0"]{min-width:57px;font-variant-numeric:tabular-nums}
.ow-viewport{overflow:auto;overscroll-behavior:contain;max-height:min(490px,56dvh);border:1px solid var(--border);border-radius:10px;background:#0e2538}
.ow-canvas{max-width:none;padding:6px}
.ow-regions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}
.ow-atlas .ow-sheet{display:grid;justify-items:center;align-content:end;gap:2px;min-width:0;min-height:95px;margin:0;padding:5px;white-space:normal;overflow-wrap:anywhere;color:#f1f7fb;background:#132f43;border-color:#365366;font-size:.99rem}
.ow-atlas .ow-sheet small{color:#b8ccd8;font-size:.74rem}.ow-atlas .ow-sheet svg{width:min(92%,calc(95px * var(--ow-scale,1)));display:block}.ow-atlas .ow-sheet span{font-weight:700}
.ow-sheet:focus-visible,.ow-viewport:focus-visible{outline:2px solid #f2d277;outline-offset:-2px}
.ow-region-banner{min-height:105px;display:flex;align-items:center;gap:10px;padding:6px 12px;background:#132f43;color:#f1f7fb;border-radius:8px}
.ow-region-banner svg{width:calc(96px * var(--ow-scale,1));flex:none}.ow-region-banner b{font-size:1.15rem}.ow-region-banner small{display:block;color:#b8ccd8}
.ow-search{margin:10px 0 4px;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 8px}.ow-search label{font-weight:650;grid-column:1/-1}.ow-search input{min-width:0;width:100%;margin:0}
.ow-area-list{list-style:none;padding:0;margin:6px 0 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;overflow:auto;max-height:min(360px,44dvh);overscroll-behavior:contain}
.ow-area-list li{min-width:0}.ow-area-list .ow-empty{grid-column:1/-1;color:var(--muted)}
.ow-area-list .ow-area-button{width:100%;text-align:left;white-space:normal;overflow-wrap:anywhere;min-height:38px;margin:0}
.ow-area-list .ow-diagram{display:block;padding-inline:6px;font-size:.72rem}
@media(min-width:760px){.ow-regions{grid-template-columns:repeat(5,minmax(0,1fr))}.ow-area-list{grid-template-columns:repeat(3,minmax(0,1fr))}}
`;
  document.head.append(style);
  rerender();
 }
 return {regions,coverage,matches,zoom,install};
});
