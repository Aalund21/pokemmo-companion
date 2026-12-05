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
function available(areaId){return areaId===id}
function room(areaId,roomId){return available(areaId)?rooms.find(r=>r.id===roomId)||null:null}
function render(areaId,{selected='entry',symbols=true,landmarks=true}={}){
 if(!available(areaId))return '';
 const active=room(areaId,selected)||rooms[3];
 const circles=y=>symbols?['#70bc6c','#ed7952','#73b8f4'].map((c,i)=>'<circle cx="'+(84+i*36)+'" cy="'+y+'" r="13" fill="'+c+'" stroke="#17232c" stroke-width="2"/>').join(''):'';
 const label=(x,y,t)=>'<text x="'+x+'" y="'+y+'" fill="#fff" font-size="10" text-anchor="middle">'+escape(t)+'</text>';
 const diagram=rooms.map(r=>'<g><rect x="22" y="'+r.y+'" width="196" height="'+r.h+'" rx="4" fill="'+r.fill+'" stroke="'+(r.id===active.id?'#f5d66d':'#a8b6bd')+'" stroke-width="'+(r.id===active.id?3:1)+'"/>'+label(120,r.y+15,r.name)+(r.id==='leaders'?(landmarks?'<rect x="96" y="34" width="48" height="42" rx="3" fill="#9b835c"/><path d="M101 79h38m-38 5h38m-38 5h38" stroke="#dfd2ad" stroke-width="2"/><circle cx="53" cy="57" r="14" fill="#c7b693"/><circle cx="187" cy="57" r="14" fill="#c7b693"/>':''):circles(r.y+39)+(landmarks?'<rect x="34" y="'+(r.y+30)+'" width="14" height="29" rx="3" fill="#b59f86"/><rect x="192" y="'+(r.y+30)+'" width="14" height="29" rx="3" fill="#b59f86"/>':'')+(r.id==='entry'&&landmarks?'<rect x="43" y="387" width="57" height="15" rx="2" fill="#bd9660"/>'+label(71,398,'Desk')+'<rect x="104" y="410" width="32" height="9" fill="#d9799a"/>':''))+'</g>').join('');
 const connectors=[100,202,304].map(y=>'<path d="M120 '+y+'v16" stroke="#a8b6bd" stroke-width="7" stroke-dasharray="3 3"/>').join('');
 return '<p>Built-in original room diagram • Striaton Gym • post-progression visit</p><p>Room arrangement only. Not to scale; dashed joins indicate observed room sequence, not exact door tiles. Unbeaten puzzle gates, collision and city exterior are not mapped.</p><svg role="img" aria-label="Striaton Gym four observed rooms, entrance below leader platform" viewBox="0 0 240 446" style="display:block;width:100%;max-width:340px;margin:8px auto;background:#182631;border-radius:12px">'+diagram+connectors+label(120,437,'To city plaza')+'</svg><div class="flex" role="group" aria-label="Inspect room">'+rooms.slice().reverse().map(r=>'<button type="button" data-builtin-room="'+r.id+'" aria-pressed="'+(active.id===r.id)+'" class="'+(active.id===r.id?'primary':'')+'">'+escape(r.name)+'</button>').join('')+'</div><div class="flex"><button type="button" data-builtin-layer="symbols" aria-pressed="'+symbols+'">Type symbols '+(symbols?'on':'off')+'</button><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button></div><h3>'+escape(active.name)+'</h3><p>'+escape(active.note)+'</p><small>Observed Dec 4, 2026 • gym recording '+escape(active.sample)+' • no game art copied.</small>';
}
return {available,room,render};
});
