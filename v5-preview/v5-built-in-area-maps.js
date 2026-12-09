/* Original evidence-based room diagram, no game art or collision data. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5BuiltInAreaMaps=api})(globalThis,function(){
'use strict';
const id='unova:striaton-city';
const rooms=[
 {id:'leaders',name:'Leader platform',y:14,h:86,fill:'#553d45',note:'Raised central platform, stairs and round tables to either side. Leader identities and battle conditions not assigned from this visit.',sample:'45–60s'},
 {id:'green',name:'Rear symbol room',y:116,h:86,fill:'#654f3c',note:'Three grass/fire/water floor symbols and side seating. Green-curtained opening toward leader room.',sample:'30s, 60s, 75s'},
 {id:'blue',name:'Middle symbol room',y:218,h:86,fill:'#6b583d',note:'Three floor symbols with side furnishings; blue-curtained connection toward rear room.',sample:'Approximately 24–30s, 75s'},
 {id:'entry',name:'Reception & entrance',y:320,h:100,fill:'#426477',note:'Reception counter on left, entrance mat at bottom, three floor symbols behind reception. Front door leads to Striaton plaza.',sample:'0–15s'}
];
const escape=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const relicId='unova:relic-castle',floors=['1F','B1F','B2F','B3F','B4F','B5F'];
function relicViews(areaId,atlas){
 if(areaId!==relicId||!atlas)return [];
 return [...atlas.recordedGeometry(areaId),...(atlas.relicSupplementalEvidence(areaId)?.frames||[])].filter(f=>floors.includes(f.floor));
}
const towerId='unova:dragonspiral-tower';
function towerViews(areaId,atlas,route){
 if(areaId!==towerId||route?.id!==towerId||typeof atlas?.gameplayLocalGrids!=='function')return [];
 return atlas.gameplayLocalGrids(route).filter(p=>p.floor==='3F'&&p.cols*p.rows<=400);
}
function available(areaId,atlas,route){return areaId===id||relicViews(areaId,atlas).length>0||towerViews(areaId,atlas,route).length>0}
function room(areaId,roomId,atlas,route){return (areaId===id?rooms:areaId===towerId?towerViews(areaId,atlas,route):relicViews(areaId,atlas)).find(r=>r.id===roomId)||null}
function towerRender(areaId,{selected,landmarks=true},atlas,route){
 const views=towerViews(areaId,atlas,route);if(!views.length)return '';
 const active=views.find(v=>v.id===selected)||views[0];
 const w=36,h=36,margin=12,rows=Array.from({length:active.cols*active.rows},(_,i)=>{
 const col=i%active.cols+1,row=Math.floor(i/active.cols)+1,x=margin+(col-1)*w,y=margin+(row-1)*h,m=active.marks.find(m=>m.col===col&&m.row===row);
 const label=landmarks&&m?(m.kind==='Item object'?'I':m.kind==='Player position'?'P':'?'):'';
 return '<g><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="#82714c" stroke="#d0bd8c" stroke-width="1"/>'+(label?'<circle cx="'+(x+w/2)+'" cy="'+(y+h/2)+'" r="12" fill="'+(label==='I'?'#df9a55':'#477fa9')+'"/><text x="'+(x+w/2)+'" y="'+(y+h/2+4)+'" text-anchor="middle" fill="#fff" font-size="12">'+label+'</text>':'')+'</g>';
 }).join('');
 const evidence=route.gameplayEvidence;
 const sequence=atlas.gameplayLandmarkSequences(route).filter(s=>/3F|5F/.test(s.label));
 const transitions=(evidence.transitions||[]).filter(t=>typeof t.from==='string'&&typeof t.to==='string'&&typeof t.status==='string');
 return '<p>Dragonspiral Tower · '+views.length+' separate observed local surfaces on 3F.</p><p>Partial original diagrams, not complete floors or a walkable grid. Platform sizes are uncalibrated; no jump links, collision or current player position are inferred.</p><div class="flex" role="group" aria-label="Choose observed platform">'+views.map(v=>'<button type="button" data-builtin-room="'+escape(v.id)+'" aria-pressed="'+(active.id===v.id)+'">'+escape(v.label)+'</button>').join('')+'</div><h3>'+escape(active.floor+' · '+active.label)+'</h3><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button><svg data-builtin-view="'+escape(active.id)+'" role="img" aria-label="'+escape(active.label+' approximate local surface')+'" viewBox="0 0 '+(active.cols*w+2*margin)+' '+(active.rows*h+2*margin)+'" style="display:block;width:100%;max-width:420px;margin:12px auto;background:#182631;border-radius:12px">'+rows+'</svg>'+(landmarks?active.marks.map(m=>'<p>'+escape((m.kind==='Item object'?'I':m.kind==='Player position'?'P':'?')+' · C'+m.col+' R'+m.row+' · '+m.note)+'</p>').join(''):'')+'<small>'+escape(active.clip+' @ '+active.seconds+'s · '+active.coordinateStatus)+'</small><h3>Observed floor progression</h3><p>Recorded connections only. Return access is not assumed.</p><ol>'+transitions.map(t=>'<li>'+escape(t.from+' → '+t.to+(t.requires?.length?' · Requires '+t.requires.join(', '):''))+'<small style="display:block">'+escape(t.status)+'</small></li>').join('')+'</ol>'+sequence.map(s=>'<details><summary>'+escape(s.label)+'</summary><p>'+escape(s.note)+'</p><ol>'+s.steps.map(t=>'<li>'+escape(t.seconds+'s · '+t.label)+'</li>').join('')+'</ol></details>').join('');
}

function relicRender(areaId,{selected,landmarks=true,perspective=false},atlas){
 const frames=relicViews(areaId,atlas);if(!frames.length)return '';
 const active=frames.find(f=>f.id===selected)||frames.find(f=>f.floor==='1F')||frames[0];
 const patches=atlas.recordedGroundGeometry(areaId).filter(p=>p.frame===active.id&&p.floor===active.floor);
 const ground=!perspective&&patches.length>0;
 const strip=f=>({...f,marks:landmarks?f.marks:[]});
 const legend=f=>landmarks?'<ol>'+f.marks.map(m=>'<li>'+escape(m.label)+'</li>').join('')+'</ol>':'';
 const renderView=f=>ground?atlas.recordedGroundSvg(strip(f)):atlas.recordedGeometrySvg(strip(f));
 const button=(f,label,pressed)=>'<button type="button" data-builtin-room="'+escape(f.id)+'" aria-pressed="'+pressed+'" class="'+(pressed?'primary':'')+'">'+escape(label)+'</button>';
 const floorButtons=floors.map(floor=>{const f=frames.find(f=>f.floor===floor);return f?button(f,floor,active.floor===floor):''}).join('');
 const roomsOnFloor=frames.filter(f=>f.floor===active.floor);
 const views=ground?patches:[active];
 return '<p>Built-in Relic Castle chamber diagrams • '+frames.length+' recorded chamber views across '+new Set(frames.map(f=>f.floor)).size+' floors.</p><p>Original traces of observed surfaces only; not full floors or a walkable grid. Separate views are not stitched. Dark or masked areas are unclassified. No current player position or exact item/trainer tile is inferred.</p><div class="flex" role="group" aria-label="Choose floor">'+floorButtons+'</div><div class="flex" role="group" aria-label="Choose chamber">'+roomsOnFloor.map((f,i)=>button(f,'View '+(i+1),active.id===f.id)).join('')+'</div><h3>'+escape(active.floor+' · '+active.label)+'</h3><div class="flex"><button type="button" data-builtin-layer="perspective" aria-pressed="'+perspective+'">'+(perspective?'Show ground-plane views':'Show perspective trace')+'</button><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button></div><p>'+ (ground?'Approximate top-down local ground patches; scale and dimensions unverified.':perspective?'Original screen-perspective trace.':'No ground projection for this view; showing perspective trace.')+'</p>'+views.map((f,i)=>'<div data-builtin-view="'+escape(f.id)+'">'+(ground?'<h4>Local patch '+(i+1)+'</h4>':'')+renderView(f)+legend(f)+'</div>').join('')+'<small>Recorded Dec 1, 2026 · '+escape(active.clip)+' '+escape(active.window.join('–'))+'s · no screenshots or game artwork copied.</small>';
}
function render(areaId,{selected='entry',symbols=true,landmarks=true,perspective=false}={},atlas,route){
 if(areaId===towerId)return towerRender(areaId,{selected,landmarks},atlas,route);
 if(areaId===relicId)return relicRender(areaId,{selected,landmarks,perspective},atlas);
 if(areaId!==id)return '';
 const active=room(areaId,selected)||rooms[3];
 const circles=y=>symbols?['#70bc6c','#ed7952','#73b8f4'].map((c,i)=>'<circle cx="'+(84+i*36)+'" cy="'+y+'" r="13" fill="'+c+'" stroke="#17232c" stroke-width="2"/>').join(''):'';
 const label=(x,y,t)=>'<text x="'+x+'" y="'+y+'" fill="#fff" font-size="10" text-anchor="middle">'+escape(t)+'</text>';
 const diagram=rooms.map(r=>'<g><rect x="22" y="'+r.y+'" width="196" height="'+r.h+'" rx="4" fill="'+r.fill+'" stroke="'+(r.id===active.id?'#f5d66d':'#a8b6bd')+'" stroke-width="'+(r.id===active.id?3:1)+'"/>'+label(120,r.y+15,r.name)+(r.id==='leaders'?(landmarks?'<rect x="96" y="34" width="48" height="42" rx="3" fill="#9b835c"/><path d="M101 79h38m-38 5h38m-38 5h38" stroke="#dfd2ad" stroke-width="2"/><circle cx="53" cy="57" r="14" fill="#c7b693"/><circle cx="187" cy="57" r="14" fill="#c7b693"/>':''):circles(r.y+39)+(landmarks?'<rect x="34" y="'+(r.y+30)+'" width="14" height="29" rx="3" fill="#b59f86"/><rect x="192" y="'+(r.y+30)+'" width="14" height="29" rx="3" fill="#b59f86"/>':'')+(r.id==='entry'&&landmarks?'<rect x="43" y="387" width="57" height="15" rx="2" fill="#bd9660"/>'+label(71,398,'Desk')+'<rect x="104" y="410" width="32" height="9" fill="#d9799a"/>':''))+'</g>').join('');
 const connectors=[100,202,304].map(y=>'<path d="M120 '+y+'v16" stroke="#a8b6bd" stroke-width="7" stroke-dasharray="3 3"/>').join('');
 return '<p>Built-in original room diagram • Striaton Gym • post-progression visit</p><p>Room arrangement only. Not to scale; dashed joins indicate observed room sequence, not exact door tiles. Unbeaten puzzle gates, collision and city exterior are not mapped.</p><svg role="img" aria-label="Striaton Gym four observed rooms, entrance below leader platform" viewBox="0 0 240 446" style="display:block;width:100%;max-width:340px;margin:8px auto;background:#182631;border-radius:12px">'+diagram+connectors+label(120,437,'To city plaza')+'</svg><div class="flex" role="group" aria-label="Inspect room">'+rooms.slice().reverse().map(r=>'<button type="button" data-builtin-room="'+r.id+'" aria-pressed="'+(active.id===r.id)+'" class="'+(active.id===r.id?'primary':'')+'">'+escape(r.name)+'</button>').join('')+'</div><div class="flex"><button type="button" data-builtin-layer="symbols" aria-pressed="'+symbols+'">Type symbols '+(symbols?'on':'off')+'</button><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button></div><h3>'+escape(active.name)+'</h3><p>'+escape(active.note)+'</p><small>Observed Dec 4, 2026 • gym recording '+escape(active.sample)+' • no game art copied.</small>';
}
return {available,room,render};
});
