/* Directional sketch rendering; receives the existing shared HTML escaping helper. */
(function(root,factory){const node=typeof module==='object'&&module.exports;const api=factory(node?require('./v5-directional-sketch-data.js'):root.V5DirectionalSketchData,node?require('./v5-honey-tree-references.js'):root.V5HoneyTreeReferences);if(node)module.exports=api;else root.V5DirectionalSketch=api})(globalThis,function(starterSketches,H){
'use strict';
if(!starterSketches)throw Error('Directional sketch data must load before the renderer');
function create(escape){
function starterViews(areaId,route){
 if(route?.id!==areaId||!Object.hasOwn(starterSketches,areaId))return [];
 const trees=H?.sketchRows(route)||[],treeIds=new Set(trees.map(v=>v[0]));
 return [...starterSketches[areaId].filter(v=>!treeIds.has(v[0])),...trees].map(([id,name,x,y,note])=>({id:'starter-'+id,name,x,y,note}));
}
function starterLabelLines(name){
 const lines=[];let line='';
 for(const word of String(name).split(/\s+/).filter(Boolean)){
  if(line&&line.length+1+word.length>12){lines.push(line);line='';}
  line+=(line?' ':'')+word;
 }
 if(line)lines.push(line);
 return lines;
}
function starterViewport(value,action){
 const levels=[1,1.5,2,3],z=levels.includes(value?.zoom)?value.zoom:1;
 const clamp=(v,size,zoom)=>Math.max(size/(2*zoom),Math.min(size-size/(2*zoom),Number.isFinite(v)?v:size/2));
 let zoom=z,x=clamp(value?.x,300,z),y=clamp(value?.y,245,z);
 if(action==='reset')return {zoom:1,x:150,y:122.5};
 if(action==='in')zoom=levels[Math.min(3,levels.indexOf(z)+1)];
 if(action==='out')zoom=levels[Math.max(0,levels.indexOf(z)-1)];
 if(action==='left')x-=300/z/4;if(action==='right')x+=300/z/4;
 if(action==='up')y-=245/z/4;if(action==='down')y+=245/z/4;
 return {zoom,x:clamp(x,300,zoom),y:clamp(y,245,zoom)};
}
function starterViewportCenter(value,room){
 const v=starterViewport(value);
 if(!Number.isFinite(room?.x)||!Number.isFinite(room?.y))return v;
 return starterViewport({zoom:v.zoom,x:room.x,y:room.y});
}
function starterViewportControls(v,selected,landmarks){
 const button=(action,label,disabled)=>'<button type="button" data-starter-viewport="'+action+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 return '<div class="flex" data-starter-viewport-controls role="group" aria-label="Directional sketch zoom and pan">'+button('out','Zoom out',v.zoom===1)+button('in','Zoom in',v.zoom===3)+button('reset','Reset view',v.zoom===1)+(v.zoom>1&&landmarks&&Number.isFinite(selected?.x)&&Number.isFinite(selected?.y)?button('center','Center selected',false):'')+button('left','Left',v.x<=150/v.zoom)+button('right','Right',v.x>=300-150/v.zoom)+button('up','Up',v.y<=122.5/v.zoom)+button('down','Down',v.y>=245-122.5/v.zoom)+'<small>'+Math.round(v.zoom*100)+'% · directional sketch only</small></div>';
}
function starterViewportOverview(vp,positioned,selected,landmarks){
 if(vp.zoom===1)return '';
 const w=300/vp.zoom,h=245/vp.zoom;
 const marks=landmarks?positioned.map(v=>'<circle data-starter-overview-landmark="'+escape(v.id)+'" cx="'+v.x+'" cy="'+v.y+'" r="'+(v.id===selected.id?7:4)+'" fill="'+(v.id===selected.id?'#ffe29a':'#c0d8df')+'"/>').join(''):'';
 return '<div data-starter-viewport-overview style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:8px auto;max-width:520px"><svg role="img" aria-label="Full sketch with current viewing area" viewBox="0 0 300 245" style="width:144px;height:auto;flex:none;background:#233c38;border-radius:8px"><rect x="5" y="5" width="290" height="235" rx="12" fill="none" stroke="#88a79a" stroke-dasharray="5 5"/>'+marks+'<rect data-starter-overview-window x="'+(vp.x-w/2)+'" y="'+(vp.y-h/2)+'" width="'+w+'" height="'+h+'" fill="#ffe29a" fill-opacity=".10" stroke="#ffe29a" stroke-width="3"/><text x="280" y="19" fill="white" font-size="14">N ↑</text></svg><small style="flex:1;min-width:120px">Full sketch<br>Gold outline: current viewing area.'+(landmarks?' Gold dot: selected positioned landmark, when available.':' Landmarks hidden.')+'<br>Reference positions only.</small></div>';
}
function starterRender(areaId,options,route){
 const views=starterViews(areaId,route);if(!views.length)return '';
 const selected=views.find(x=>x.id===options.selected)||views[0],landmarks=options.landmarks!==false;
 const positioned=views.filter(v=>Number.isFinite(v.x)&&Number.isFinite(v.y)),hasPositions=positioned.length>0,vp=starterViewport(options.starterViewport),w=300/vp.zoom,h=245/vp.zoom,viewBox=[vp.x-w/2,vp.y-h/2,w,h].join(' ');
 const diagram=positioned.map(v=>{
  const active=v.id===selected.id,lines=starterLabelLines(v.name),height=Math.max(24,lines.length*9+8);
  return '<g data-starter-landmark="'+escape(v.id)+'" data-starter-map-select="'+escape(v.id)+'" style="cursor:pointer"><title>'+escape(v.name)+'</title><rect x="'+(v.x-36)+'" y="'+(v.y-height/2)+'" width="72" height="'+height+'" rx="5" fill="'+(active?'#946a35':'#40576a')+'" stroke="'+(active?'#ffe29a':'#a6becb')+'" stroke-width="'+(active?2:1)+'"/><text pointer-events="none" text-anchor="middle" font-size="8.5" fill="white">'+lines.map((line,i)=>'<tspan x="'+v.x+'" y="'+(v.y+3+(i-(lines.length-1)/2)*9)+'">'+escape(line)+'</tspan>').join('')+'</text></g>';
 }).join('');
 const unplaced=areaId==='kanto:pallet-town'?"Player and rival homes are source-listed; exact placement is not shown.":areaId==='johto:new-bark-town'?"Player home and friend's home (south of player home) are source-listed; precise placement is not shown.":'';
 return '<p>'+ (hasPositions?'Original reference-backed directional sketch':'Original section reference')+' · '+escape(route.name)+'</p><p>Not to scale. Symbol positions illustrate only source-described directions; no building footprint, collision grid, exact doors or guaranteed walking path is represented.</p>'+(hasPositions?'<svg role="img" data-starter-map aria-label="'+escape(route.name+' directional landmarks')+'" viewBox="'+viewBox+'" style="display:block;width:100%;max-width:520px;margin:8px auto;background:#233c38;border-radius:12px"><rect x="5" y="5" width="290" height="235" rx="12" fill="none" stroke="#88a79a" stroke-dasharray="5 5"/><text x="280" y="19" fill="white" font-size="10">N ↑</text>'+ (landmarks?diagram:'')+'</svg>'+starterViewportOverview(vp,positioned,selected,landmarks)+starterViewportControls(vp,selected,landmarks)+(landmarks?'<small>Tap a landmark or use the buttons below to inspect its source-listed information.</small>':''):'<p data-starter-unplaced>Section reference only: no directional landmark positions established.</p>')+'<div class="flex" role="group" aria-label="Inspect '+(hasPositions?'directional landmarks':'sections')+'">'+views.map(v=>'<button type="button" data-builtin-room="'+escape(v.id)+'" aria-pressed="'+(v.id===selected.id)+'">'+escape(v.name)+(v.x===null?' (position unverified)':'')+'</button>').join('')+'</div>'+(hasPositions?'<button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button>':'')+'<h3>'+escape(selected.name)+'</h3><p>'+escape(selected.note)+'</p>'+(unplaced?'<p>'+escape(unplaced)+'</p>':'')+'<small>Source: stored PokeMMO Wiki area references. Original symbols only; no game art copied. See the area source reference for attribution.</small>';
}
return {starterViews,starterViewport,starterViewportCenter,starterRender};
}
return {create};
});
