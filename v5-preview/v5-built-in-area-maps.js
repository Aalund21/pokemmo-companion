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
const celestialId='unova:celestial-tower';
const celestialFloors=[
 {id:'ct-1f',floor:'1F',name:'Entrance',hint:'From the Route 7 entrance, look for the circular staircase.'},
 {id:'ct-2f',floor:'2F',name:'First tombstone floor',hint:'Follow the aisle around the tombstone rows to the stairs up.'},
 {id:'ct-3f',floor:'3F',name:'Middle floor',hint:'Look for the next upward staircase beyond the tombstone rows.'},
 {id:'ct-4f',floor:'4F',name:'Upper floor',hint:'Take the final staircase up to the roof.'},
 {id:'ct-roof',floor:'Rooftop',name:'Rooftop bell',hint:'Interact with the bell if you are here for the story.'}
];
function celestialEvidence(areaId,route){
 if(areaId!==celestialId||route?.id!==celestialId)return null;
 const evidence=route.gameplayEvidence;
 if(!Array.isArray(evidence?.sections)||!Array.isArray(evidence.transitions))return null;
 if(!celestialFloors.every(f=>evidence.sections.includes(f.floor)))return null;
 return evidence;
}
function celestialRender(areaId,{selected,landmarks},route){
 const proof=celestialEvidence(areaId,route);if(!proof)return '';
 const active=Math.max(0,celestialFloors.findIndex(f=>f.id===selected));
 const hasEdge=(from,to)=>proof.transitions.some(e=>e?.from===from.floor&&e.to===to.floor&&['Sequential HUD observations; portal tiles unknown','Sequential HUD observations with battle interval; portal tiles unknown'].includes(e.status));
 let last=active;
 while(last<celestialFloors.length-1&&hasEdge(celestialFloors[last],celestialFloors[last+1]))last++;
 const roof=celestialFloors.length-1,w=72,gap=8;
 const blocks=celestialFloors.map((f,i)=>{
  const x=4+i*(w+gap),on=i>=active&&i<=last;
  const text=f.floor==='Rooftop'?'Roof':f.floor;
  const bridge=i<roof&&hasEdge(f,celestialFloors[i+1])?'<path d="M '+(x+w)+' 42h'+gap+'" stroke="'+(on&&i<last?'#5de3ec':'#647b90')+'" stroke-width="3" stroke-dasharray="3 1"/>':'';
  return bridge+'<rect x="'+x+'" y="19" width="'+w+'" height="46" rx="8" fill="'+(i===active?'#256b82':on?'#183d52':'#263647')+'" stroke="'+(on?'#5de3ec':'#8193a3')+'"/><text x="'+(x+w/2)+'" y="48" text-anchor="middle" fill="#fff" font-size="19" font-weight="bold">'+text+'</text>';
 }).join('');
 const floor=celestialFloors[active],defog=Array.isArray(route.items)&&route.items.find(i=>i.id==='hm-defog'&&i.floor==='Rooftop');
 const steps=celestialFloors.slice(active,last+1).map((f,i)=>'<li><b>'+f.floor+':</b> '+escape(f.hint)+(active+i===last&&last<roof?' <b>Next connection unverified.</b>':'')+'</li>').join('');
 return '<div data-celestial-floor-map><p><b>Floor map</b> · Route 7 entrance to the rooftop bell</p><p>Choose the floor you’re on. This shows the recorded climb, not exact stair tiles or a live player location.</p><div class="flex" role="group" aria-label="Choose your starting floor">'+celestialFloors.map(f=>'<button type="button" data-builtin-room="'+f.id+'" aria-pressed="'+(f===floor)+'" class="'+(f===floor?'primary':'')+'">'+(f.floor==='Rooftop'?'Roof':f.floor)+'</button>').join('')+'</div><svg data-builtin-view="'+floor.id+'" role="img" aria-label="Recorded Celestial Tower floors from '+floor.floor+' to '+celestialFloors[last].floor+'" viewBox="0 0 400 84" style="display:block;width:100%;max-width:480px;margin:10px auto;background:#182631;border-radius:12px">'+blocks+'</svg><h3>'+(last===roof?'Directions to the rooftop bell':'Reviewed steps from '+floor.floor)+'</h3><ol>'+steps+'</ol>'+(last<roof?'<p>The remaining ascent is not verified here.</p>':'')+'<button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button>'+(landmarks?'<dl><dt>1F · Circular staircase</dt><dd>Entrance level from Route 7.</dd><dt>Rooftop · Bell</dt><dd>Story interaction at the top.</dd>'+(defog?'<dt>Rooftop · HM Defog</dt><dd>Item ball on this floor; exact tile not mapped. <a href="https://forums.pokemmo.com/index.php?/topic/201822-changelog-november-19th-2026/#comment-2251706">Update notes</a></dd>':'')+'</dl>':'')+'</div>';
}
const mirageId='hoenn:mirage-tower';
// Original simplified outlines from the already reviewed wiki PDF p1,
// image objects 81–84. Source-image pixels, not a collision or warp grid.
const mirageFloors=[
 {id:'mirage-1f',name:'1F',width:336,height:272,object:81,rocks:[[247,72],[296,200],[136,232],[184,232]],features:[[248,32,'Ladder'],[168,245,'South entrance opening']],patches:[]},
 {id:'mirage-2f',name:'2F',width:336,height:272,object:82,rocks:[[248,72],[72,136],[56,152],[264,152],[280,136],[296,136],[296,168]],features:[[248,40,'Ladder opening'],[296,192,'Ladder']],patches:[[33,64,32,80]]},
 {id:'mirage-3f',name:'3F',width:336,height:272,object:83,rocks:[[72,104],[56,120],[72,136],[40,136],[264,104],[280,88],[296,88]],features:[[40,64,'Ladder'],[296,200,'Dark opening']],patches:[[257,103,42,26]]},
 {id:'mirage-4f',name:'4F',width:208,height:160,object:84,rocks:[[40,40],[24,120],[104,121]],features:[[24,72,'Western opening'],[104,103,'Central stair'],[88,72,'Left fossil-like object'],[120,72,'Right fossil-like object']],patches:[]}
];
function mirageViews(areaId,route){return areaId===mirageId&&route?.id===mirageId?mirageFloors:[]}
function mirageRender(areaId,{selected,landmarks=true},route){
 const views=mirageViews(areaId,route);if(!views.length)return '';
 const active=views.find(v=>v.id===selected)||views[0],top=active.id==='mirage-4f',prefix='mirage-'+active.name.toLowerCase();
 const art=mapExteriorArtwork({surfaces:[]},prefix,false,{});
 const defs=art.defs.replace(/#[0-9a-f]{6}/g,c=>({'#d4c3a1':'#e6ca86','#b6a584':'#c7a563','#a88356':'#a38a4e','#785a3e':'#6e603b'})[c]||c);
 const sand=art.fill({kind:'paving'}),stone=art.fill({kind:'bank'});
 const outer=top?'16,32 48,32 48,16 160,16 160,32 192,32 192,128 176,128 160,144 48,144 32,128 16,128':'32,48 64,48 64,16 272,16 272,48 304,48 304,208 272,208 272,240 64,240 64,208 32,208';
 const core=top?'48,48 64,32 144,32 160,48 160,96 144,112 64,112 48,96':'80,112 96,80 112,64 224,64 240,80 256,112 256,176 240,192 224,208 96,208 80,192';
 const plateau=top?'64,48 144,48 144,96 64,96':'112,80 224,80 240,112 240,160 224,176 112,176 96,160 96,112';
 const rocks=active.rocks.map(([x,y])=>'<path data-mirage-rock="true" d="M'+(x-7)+' '+(y+4)+'l2 -9 7 -3 6 5 1 7 -9 3z" fill="#91804e" stroke="#605235" stroke-width="1.2"/>').join('');
 const patches=active.patches.map(([x,y,w,h])=>'<g data-mirage-disturbed-sand="true"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="3" fill="#cfb36d" opacity=".85"/>'+Array.from({length:Math.floor(h/12)},(_,i)=>'<path d="M'+(x+4)+' '+(y+6+i*12)+'l5 -3 4 4 5 -3 6 3" fill="none" stroke="#947747" stroke-width="1.3"/>').join('')+'</g>').join('');
 const features=active.features.map(([x,y,label])=>{
  const fossil=label.includes('fossil'),ladder=label.includes('Ladder'),stair=label.includes('stair');
  const shape=fossil?'<path d="M-7 -4L0 -8 7 -3 4 6 -4 7Z" fill="#b77e43" stroke="#63472e"/><path d="M-3 0l4 -3 2 4 -3 2" fill="none" stroke="#f4d6a2" stroke-width="1.5"/>':ladder||stair?'<rect x="-5" y="-9" width="10" height="18" fill="#d9c08a" stroke="#665638"/><path d="M-4 -5H4 M-4 0H4 M-4 5H4" stroke="#665638" stroke-width="1.3"/>':'<rect x="-7" y="-6" width="14" height="12" rx="2" fill="#3d3526" stroke="#dec990"/>';
  return '<g data-mirage-feature="'+escape(label)+'" transform="translate('+x+' '+y+')">'+shape+'<title>'+escape(label)+'</title></g>';
 }).join('');
 const markers=landmarks?active.features.map(([x,y],i)=>'<g pointer-events="none"><circle cx="'+(x+10)+'" cy="'+(y-9)+'" r="7" fill="#283744" stroke="#fff" stroke-width="1"/><text x="'+(x+10)+'" y="'+(y-6)+'" text-anchor="middle" font-size="8" fill="#fff">'+(i+1)+'</text></g>').join(''):'';
 const choices=top?(route.items||[]).filter(i=>i.floor==='4F'&&i.choiceGroup==='summit-fossil'):[];
 return '<p>Four source-reference floor layouts. Original simplified terrain drawing; exact tiles, collision, ladder destinations and required movement remain unverified.</p><div class="flex" role="group" aria-label="Mirage Tower floor">'+views.map(v=>'<button type="button" data-builtin-room="'+v.id+'" aria-pressed="'+(v.id===active.id)+'">'+v.name+'</button>').join('')+'</div><h3>Mirage Tower · '+active.name+'</h3><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button><svg data-builtin-view="'+active.id+'" role="img" aria-label="Approximate Mirage Tower '+active.name+' floor layout" viewBox="0 0 '+active.width+' '+active.height+'" style="display:block;width:100%;max-width:600px;background:#282820;border-radius:10px">'+defs+'<polygon data-mirage-surface="outer-wall" points="'+outer+'" fill="'+stone+'" stroke="#6e603b" stroke-width="21" stroke-linejoin="round"/><polygon data-mirage-surface="sand" points="'+outer+'" fill="'+sand+'"/><polygon data-mirage-surface="raised-bank" points="'+core+'" fill="'+stone+'" stroke="#6e603b" stroke-width="2"/><polygon data-mirage-surface="raised-top" points="'+plateau+'" fill="#d6bd78" stroke="#a38a4e" stroke-width="1.5"/>'+patches+rocks+features+markers+'</svg>'+(landmarks?'<ol>'+active.features.map((p)=>'<li>'+escape(p[2])+'</li>').join('')+'</ol>':'')+(choices.length?'<p><b>Choose one fossil:</b> '+choices.map(i=>escape(i.name)).join(' or ')+'. The source does not assign left/right identity here. Inspecting the map does not select or collect either fossil.</p>':'')+'<small>Source: reviewed wiki PDF p1, '+active.name+' panel (object '+active.object+'). No copied source artwork, no tile routing.</small>';
}


const pyreId='hoenn:mt-pyre';
// Independently drawn appearance on the 16-pixel source-image lattice of the
// reviewed Mt. Pyre wiki PDF p1 panels 140–145. NOT game collision/warp tiles.
// Rectangles are [column,row,width,height]. Grave spans are [row,first,last].
const pyreFloors=[
 {id:'pyre-1f',name:'1F',size:19,object:140,floor:[[6,0,13,13],[0,3,6,4],[14,13,2,6]],walls:[[6,0,13,2],[0,3,6,2]],stairs:[[7,0,3,2]],doors:[[0,6,2,1],[14,18,2,1]],holes:[],graves:[[2,10,11],[3,10,11],[4,10,11],[5,10,11],[3,13,15],[4,13,15],[3,17,18],[4,17,18],[6,13,15],[7,13,15],[6,17,18],[7,17,18],[7,6,7],[8,6,7],[9,8,9],[10,8,9],[11,6,7],[12,6,7],[11,10,11],[12,10,11],[11,17,18],[12,17,18]]},
 {id:'pyre-2f',name:'2F',size:13,object:141,floor:[[0,0,13,13]],walls:[[0,0,13,2]],stairs:[[9,0,3,2]],doors:[[1,0,3,2]],holes:[[11,9]],graves:[[2,6,7],[3,7,7],[2,12,12],[3,12,12],[4,0,1],[5,0,1],[4,6,6],[5,6,6],[4,8,9],[5,8,8],[6,2,2],[7,2,2],[6,10,11],[7,10,11],[8,0,5],[9,0,0],[9,4,5],[8,8,9],[9,8,9],[8,12,12],[9,12,12],[11,0,1],[12,0,1],[11,4,5],[12,4,5],[11,8,9],[12,8,9],[11,11,12],[12,11,12]]},
 {id:'pyre-3f',name:'3F',size:13,object:142,floor:[[0,0,13,13]],walls:[[0,0,13,2]],stairs:[[1,0,3,2]],doors:[[9,0,3,2]],holes:[[6,12],[10,12]],graves:[[2,0,0],[3,0,0],[2,5,7],[3,4,8],[2,12,12],[3,12,12],[5,0,0],[6,0,0],[5,6,6],[6,3,9],[5,12,12],[6,12,12],[8,0,9],[9,0,9],[10,7,8],[11,7,8],[12,7,8],[11,3,4],[12,3,4],[11,11,12],[12,11,12]]},
 {id:'pyre-4f',name:'4F',size:13,object:143,floor:[[7,0,6,2],[0,2,13,11]],walls:[[7,0,6,2],[0,2,7,2],[0,4,13,2]],stairs:[[9,0,3,2],[9,4,3,2]],doors:[[1,4,3,2]],holes:[[9,10],[2,12]],graves:[[2,7,8],[3,7,8],[2,12,12],[3,12,12],[6,0,0],[6,4,8],[7,4,8],[6,12,12],[8,12,12],[9,0,8],[9,12,12],[10,0,0],[11,0,0],[12,0,0],[10,3,3],[10,6,8],[11,6,12]]},
 {id:'pyre-5f',name:'5F',size:13,object:144,floor:[[0,0,6,2],[0,2,13,11]],walls:[[0,0,6,2],[6,2,7,2],[0,4,13,2]],stairs:[[1,0,3,2],[2,4,1,2]],doors:[[9,4,3,2]],holes:[[12,10],[12,12]],graves:[[2,0,0],[3,0,0],[2,4,4],[3,4,4],[6,0,0],[7,0,0],[6,4,8],[7,4,4],[7,8,8],[6,12,12],[9,0,1],[9,5,7],[9,11,12],[10,2,4],[10,6,6],[10,8,10],[11,0,0],[12,0,0],[11,3,3],[11,9,9],[11,12,12]]},
 {id:'pyre-6f',name:'6F',size:13,object:145,floor:[[0,0,13,13]],walls:[[0,0,13,2],[0,6,13,2]],stairs:[[10,6,1,2]],doors:[[1,0,3,2]],holes:[[1,10]],graves:[[2,0,0],[2,4,5],[3,4,4],[4,3,4],[4,8,8],[2,12,12],[5,0,0],[5,7,8],[5,12,12],[8,0,0],[8,3,4],[8,6,6],[8,8,9],[8,12,12],[9,3,3],[9,9,9],[11,3,3],[11,9,9],[12,0,0],[12,3,4],[12,8,9],[12,12,12]]}
];
function pyreViews(areaId,route){return areaId===pyreId&&route?.id===pyreId?pyreFloors:[]}
function pyreRender(areaId,{selected,landmarks=true},route){
 const views=pyreViews(areaId,route);if(!views.length)return '';
 const active=views.find(v=>v.id===selected)||views[0],prefix=active.id,side=active.size*16;
 const art=mapExteriorArtwork({surfaces:[]},prefix,false,{});
 const defs=art.defs.replace(/#[0-9a-f]{6}/g,c=>({'#d4c3a1':'#b4bad0','#b6a584':'#919bb7','#a88356':'#737c9d','#785a3e':'#515c7d'})[c]||c);
 const rect=([x,y,w,h],kind,fill,stroke='none')=>'<rect data-pyre-feature="'+kind+'" x="'+x*16+'" y="'+y*16+'" width="'+w*16+'" height="'+h*16+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".6"/>';
 const ground=active.floor.map(q=>rect(q,'floor',art.fill({kind:'paving'}))).join('');
 const walls=active.walls.map(q=>rect(q,'wall',art.fill({kind:'bank'}),'#4e5879')).join('');
 const stairs=active.stairs.map(([x,y,w,h])=>'<g>'+rect([x,y,w,h],'stairs','#d0d3dd','#515d76')+Array.from({length:h*4-1},(_,i)=>'<path d="M'+(x*16+1)+' '+(y*16+(i+1)*4)+'h'+(w*16-2)+'" stroke="#75829b" stroke-width="1.2"/>').join('')+'</g>').join('');
 const doors=active.doors.map(q=>rect(q,'opening','#424b63','#d8dce5')).join('');
 const holes=active.holes.map(([x,y])=>rect([x,y,1,1],'dark-floor-symbol','#34343c','#a39680')).join('');
 const graves=active.graves.flatMap(([y,a,b])=>Array.from({length:b-a+1},(_,i)=>{
  const x=(a+i)*16+8,cy=y*16+8;
  return '<g data-pyre-feature="grave-symbol" transform="translate('+x+' '+cy+')"><rect x="-6" y="3" width="12" height="4" rx="1" fill="#707b96" stroke="#475571" stroke-width=".6"/><path d="M-4 3V-4Q0 -9 4 -4V3Z" fill="#c8cbd9" stroke="#5d6b88" stroke-width=".8"/><path d="M-2 -1H2" stroke="#8491ab" stroke-width=".8"/></g>';
 })).join('');
 const features=[...active.stairs.map(q=>({q,label:'Visible stairs'})),...active.doors.map(q=>({q,label:'Visible opening'})),...active.holes.map(([x,y])=>({q:[x,y,1,1],label:'Dark floor symbol; destination unverified'}))];
 const dots=landmarks?features.map(({q:[x,y,w,h]},i)=>'<g pointer-events="none"><circle cx="'+((x+w/2)*16)+'" cy="'+((y+h/2)*16)+'" r="6.5" fill="#29364a" stroke="#fff"/><text x="'+((x+w/2)*16)+'" y="'+((y+h/2)*16+2.8)+'" font-size="8" text-anchor="middle" fill="#fff">'+(i+1)+'</text></g>').join(''):'';
 const items=(route.items||[]).filter(i=>i.floor===active.name);
 return '<p>Six original indoor floor drawings aligned to individual source-image panels. Tile collision, floor transitions and hole destinations are unverified. Exterior and summit are not included.</p><div class="flex" role="group" aria-label="Mt. Pyre indoor floor">'+views.map(v=>'<button type="button" data-builtin-room="'+v.id+'" aria-pressed="'+(active.id===v.id)+'">'+v.name+'</button>').join('')+'</div><h3>Mt. Pyre · '+active.name+'</h3><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button><svg data-builtin-view="'+active.id+'" role="img" aria-label="Mt. Pyre '+active.name+' source-aligned appearance diagram" viewBox="0 0 '+side+' '+side+'" style="display:block;width:100%;max-width:600px;background:#292e3c;border-radius:10px">'+defs+ground+walls+stairs+doors+holes+graves+dots+'</svg>'+(landmarks?'<ol>'+features.map(f=>'<li>'+escape(f.label)+'</li>').join('')+'</ol>':'')+(items.length?'<p><b>Floor item references (exact positions not assigned):</b></p><ul>'+items.map(i=>'<li>'+escape(i.name)+' · '+escape(i.location)+'</li>').join('')+'</ul>':'')+'<small>Source: reviewed wiki PDF p1, F'+active.name[0]+' panel (object '+active.object+'). No copied source artwork or tile routing.</small>';
}

function mapExteriorArtwork(layout,prefix='map-outside',anvilleMarkup=false,options={}){
 if(!/^[a-z][a-z0-9-]*$/.test(prefix))throw new Error('Invalid artwork namespace');
 let defs=('<defs '+(anvilleMarkup?'data-anville-artwork-defs':'data-map-artwork-defs')+'>'+
 '<pattern id="av-grass" width="13" height="12" patternUnits="userSpaceOnUse"><rect width="13" height="12" fill="#9dbd79"/><path d="M2 8l1 -2 1 2 M9 3l1 -1 1 1" fill="none" stroke="#6e9858" stroke-width=".65" opacity=".55"/><circle cx="7" cy="10" r=".6" fill="#c2d699"/></pattern>'+
 '<pattern id="av-paving" width="14" height="10" patternUnits="userSpaceOnUse"><rect width="14" height="10" fill="#d4c3a1"/><path d="M0 0H14 M0 5H14 M7 0V5 M0 5V10" stroke="#b6a584" stroke-width=".55" fill="none"/></pattern>'+
 '<pattern id="av-bank" width="12" height="9" patternUnits="userSpaceOnUse"><rect width="12" height="9" fill="#a88356"/><path d="M0 1H12 M0 5H12 M4 1V5 M9 5V9" stroke="#785a3e" stroke-width=".65" opacity=".6"/></pattern>'+
 '<pattern id="av-forest" width="24" height="23" patternUnits="userSpaceOnUse"><rect width="24" height="23" fill="#3e6845"/><g stroke="#33543b" stroke-width=".7"><ellipse cx="7" cy="10" rx="9" ry="10" fill="#30543c" opacity=".55"/><path d="M-2 9Q-3 3 3 1Q8 -3 12 2Q18 3 17 9Q20 15 14 18Q8 23 2 18Q-4 17 -2 9Z" fill="#548a49"/><path d="M1 8Q0 2 7 2Q13 1 15 7Q14 13 9 15Q3 15 1 8Z" fill="#75a75b" stroke="none"/><path d="M13 18Q10 12 16 9Q22 7 26 12V23H16Z" fill="#528246"/></g></pattern>'+
 '<pattern id="av-roof" width="12" height="6" patternUnits="userSpaceOnUse"><rect width="12" height="6" fill="#a75d4e"/><path d="M0 0H12 M0 3H12 M6 0V3 M0 3V6" stroke="#834b43" stroke-width=".65"/><path d="M0 1H12" stroke="#c48268" stroke-width=".5"/></pattern>'+
 '<pattern id="av-house-roof" width="9" height="5" patternUnits="userSpaceOnUse"><rect width="9" height="5" fill="#687e8c"/><path d="M0 0H9 M4.5 0V5" stroke="#455968" stroke-width=".6"/><path d="M0 1H9" stroke="#91a2a8" stroke-width=".5"/></pattern>'+
 '<pattern id="av-bridge" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#b9c8ce"/><path d="M0 0H9 M0 4.5H9 M4.5 0V4.5" fill="none" stroke="#93a7af" stroke-width=".45"/><path d="M0 1H9" stroke="#e2e8e8" stroke-width=".55"/></pattern>'+
 '</defs>').replaceAll('id="av-','id="'+prefix+'-');
 // Seasonal style changes only paint and repeat scale, never geometry.
 if(options.season==='winter'){
  const winter={'#9dbd79':'#9eaebc','#6e9858':'#768d9d','#c2d699':'#d9e3e9','#d4c3a1':'#aeb9c9','#b6a584':'#8595a7','#a88356':'#7e7886','#785a3e':'#514c5b','#3e6845':'#3d6376','#33543b':'#304c5a','#30543c':'#294653','#548a49':'#638797','#75a75b':'#d4e2e9','#528246':'#71909d'};
  defs=defs.replace(/#[0-9a-f]{6}/g,c=>winter[c]||c);
  defs=defs.replace('</defs>','<pattern id="'+prefix+'-snow" width="18" height="16" patternUnits="userSpaceOnUse"><rect width="18" height="16" fill="#dce8ee"/><path d="M1 9q4 -2 7 0 M12 3l2 0" stroke="#b9cfdd" stroke-width=".6" fill="none"/><circle cx="13" cy="12" r=".75" fill="#f7fafb"/></pattern><pattern id="'+prefix+'-water" width="20" height="14" patternUnits="userSpaceOnUse"><rect width="20" height="14" fill="#40799c"/><path d="M2 4q3 -1.4 6 0 M10 10q3 -1.4 6 0" stroke="#83b3c8" stroke-width=".7" fill="none"/></pattern></defs>');
 }
 const scale=options.patternScale;
 if(Number.isFinite(scale)&&scale>0&&scale!==1)defs=defs.replace(/<pattern /g,'<pattern patternTransform="scale('+scale+')" ');
 const houses=layout.surfaces.filter(p=>p.artworkType==='house'&&Array.isArray(p.points)&&p.points.length===5&&p.points.every(v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite))).map(p=>{
  const [a,b,c,d,e]=p.points,mid=(a[0]+c[0])/2,roofY=Math.max(a[1],c[1])+8,base=(d[1]+e[1])/2;
  return '<g '+(anvilleMarkup?'data-anville-art-house':'data-map-art-house')+'="'+escape(p.id)+'" pointer-events="none"><polygon points="'+[a,b,c,d,e].map(v=>v.join(',')).join(' ')+'" fill="#d9cfb4" stroke="#52616a" stroke-width=".8"/><polygon points="'+[[a[0],a[1]],[b[0],b[1]],[c[0],c[1]],[c[0],roofY],[a[0],roofY]].map(v=>v.join(',')).join(' ')+'" fill="url(#'+prefix+'-house-roof)" stroke="#435968" stroke-width="1"/><path d="M'+a[0]+' '+roofY+'H'+c[0]+'" stroke="#455866" stroke-width="2"/><rect x="'+(a[0]+5)+'" y="'+(roofY+3)+'" width="5" height="6" rx=".5" fill="#7295a6" stroke="#6a675b" stroke-width=".65"/><path d="M'+(a[0]+7.5)+' '+(roofY+3)+'v6" stroke="#dfe4d8" stroke-width=".5"/><path d="M'+(e[0]+1)+' '+(base-2)+'L'+(d[0]-1)+' '+(base-2)+'" stroke="#aa9878" stroke-width="1"/></g>';
 }).join('');
 const fill=s=>{const type=s.artworkType==='rail-roof'?'roof':({ground:'grass',paving:'paving',bank:'bank',vegetation:'forest',bridge:'bridge',...(options.season==='winter'?{snow:'snow',water:'water'}:{})})[s.kind];return type?'url(#'+prefix+'-'+type+')':undefined};
 return {defs,houses,fill};
}

const iceId='unova:icirrus-city';
function iceViews(areaId,atlas,route){if(areaId!==iceId||route?.id!==iceId||typeof atlas?.gameplaySections!=='function')return [];const g=atlas.gameplaySections(route);return ['Gym entrance','Ice section A','Ice section B','Ice section C','Brycen platform'].filter(x=>g.nodes.includes(x)).map((name,i)=>({id:'ice-'+i,name}))}
const route8Id='unova:route-8';
// Original hand traces from three distinct winter gameplay frames, reviewed Dec 5.
// Coordinates are in half-resolution source frame pixels (1311 × 603).
// Shapes are visible appearance only; obscured regions are not reconstructed.
const route8Frames=[
 {id:'r8-sign',name:'Sign clearing',clip:'R8-A',at:0,regions:[
 ['snow',[[440,246],[716,246],[729,415],[826,492],[875,602],[510,602],[510,548],[425,467],[391,402]]],
 ['trees',[[450,73],[740,45],[904,113],[932,238],[814,269],[705,218],[454,224]]],
 ['trees',[[728,267],[877,259],[957,346],[1082,343],[1115,479],[1007,515],[872,500],[755,450]]],
 ['cliff',[[193,469],[425,469],[508,550],[495,602],[419,602],[421,512],[193,488]]],
 ['grass',[[187,218],[299,269],[414,275],[441,312],[391,404],[341,353],[206,343]]]
 ],marks:[{x:655,y:253,label:'Signboard'},{x:655,y:305,label:'Observed player position (historical)'}],note:'Snowy clearing beside signboard; grass-like patches, tree silhouettes and cliff edge. HUD and controls obscure portions.'},
 {id:'r8-pond',name:'Pond-side trainer',clip:'R8-A',at:9.5,regions:[
 ['snow',[[419,157],[584,163],[587,215],[676,229],[684,321],[645,412],[674,493],[842,505],[898,602],[352,602],[365,397],[414,239]]],
 ['water',[[955,132],[1106,127],[1120,151],[1215,152],[1310,167],[1310,244],[1203,249],[1186,360],[941,361],[877,333],[858,253],[937,232]]],
 ['grass',[[684,211],[937,198],[975,238],[858,254],[874,335],[925,381],[842,415],[734,389],[682,322]]],
 ['trees',[[411,4],[943,4],[944,112],[901,162],[755,170],[686,218],[593,202],[589,151],[411,163]]],
 ['trees',[[372,267],[465,241],[558,264],[580,357],[539,397],[408,389]]],
 ['trees',[[687,383],[804,366],[901,389],[924,449],[878,492],[707,490]]],
 ['cliff',[[392,0],[445,0],[423,151],[370,305],[371,424],[337,538],[259,596],[176,601],[234,531],[276,431],[293,320],[337,188]]]
 ],marks:[{x:700,y:305,label:'Orange-hatted trainer; exact identity unconfirmed'},{x:654,y:305,label:'Observed player position (historical)'},{x:953,y:385,label:'Visible shore object'},{x:1000,y:385,label:'Visible shore object'}],note:'Trainer approach and dialogue observed in clip R8-A. No name inferred from clothing; movement or rematch dialogue does not establish collision.'},
 {id:'r8-gate',name:'Gate and Bianca approach',clip:'R8-B',at:7,regions:[
 ['paving',[[441,154],[682,154],[698,525],[342,525]]],
 ['building',[[704,0],[1310,0],[1310,602],[713,602],[702,337],[680,337],[680,267],[698,201]]],
 ['cliff',[[459,0],[696,0],[691,124],[443,126]]],
 ['snow',[[184,227],[371,227],[440,157],[342,525],[318,602],[180,593],[186,443],[203,344]]],
 ['water',[[0,420],[77,406],[110,445],[110,521],[0,547]]],
 ['trees',[[180,4],[445,4],[440,119],[382,162],[353,227],[184,218]]]
 ],marks:[{x:656,y:304,label:'Observed player near gate; encounter begins'},{x:240,y:307,label:'Green-clothed figure; Bianca confirmed by following battle, exact position uncalibrated'},{x:230,y:238,label:'Parasol figure; identity unconfirmed'},{x:400,y:207,label:'Gate-side signboard'}],note:'Approach observed at 7s; following battle identifies Bianca. Gate interior, exact trigger tile and post-battle traversal not observed in this clip.'}
];
function route8Views(areaId,route){return areaId===route8Id&&route?.id===route8Id?route8Frames:[]}
function route8Render(areaId,{selected,landmarks=true},route){
 const views=route8Views(areaId,route);if(!views.length)return '';
 const active=views.find(v=>v.id===selected)||views[0],palette={snow:'#b4c5df',grass:'#8d9daf',trees:'#3d6376',cliff:'#655765',water:'#30658d',paving:'#8491b2',building:'#475368'};
 const polys=active.regions.map(([kind,points])=>'<polygon data-route8-surface="'+kind+'" points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+palette[kind]+'" stroke="#22374a" stroke-width="3"/>').join('');
 const marks=landmarks?active.marks.map((m,i)=>'<g><circle cx="'+m.x+'" cy="'+m.y+'" r="19" fill="#29475d" stroke="#fff" stroke-width="3"/><text x="'+m.x+'" y="'+(m.y+7)+'" text-anchor="middle" font-size="22" fill="#fff">'+(i+1)+'</text></g>').join(''):'';
 return '<p>Three original winter source-frame diagrams, not complete area geometry. Separate camera viewpoints have no shared tile origin. Dark space is unreviewed, not necessarily blocked.</p><div class="flex" role="group" aria-label="Choose observed Route 8 view">'+views.map(v=>'<button type="button" data-builtin-room="'+v.id+'" aria-pressed="'+(active.id===v.id)+'">'+escape(v.name)+'</button>').join('')+'</div><h3>'+escape(active.name)+'</h3><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button><svg data-builtin-view="'+active.id+'" role="img" aria-label="Original approximate winter Route 8 frame trace" viewBox="0 0 1311 603" style="display:block;width:100%;background:#182631;border-radius:10px">'+polys+marks+'</svg>'+(landmarks?'<ol>'+active.marks.map(m=>'<li>'+escape(m.label)+'</li>').join('')+'</ol>':'')+'<p>'+escape(active.note)+'</p><small>Recorded Dec 4, 2026 · '+active.clip+' @ '+active.at+'s · no copied screenshots, collision or current player position.</small>';
}
function available(areaId,atlas,route){return route8Views(areaId,route).length>0||iceViews(areaId,atlas,route).length===5||mirageViews(areaId,route).length>0||pyreViews(areaId,route).length>0||areaId===id||!!celestialEvidence(areaId,route)||relicViews(areaId,atlas).length>0||towerViews(areaId,atlas,route).length>0}
function room(areaId,roomId,atlas,route){return (areaId===route8Id?route8Views(areaId,route):areaId===iceId?iceViews(areaId,atlas,route):areaId===mirageId?mirageViews(areaId,route):areaId===pyreId?pyreViews(areaId,route):areaId===id?rooms:areaId===towerId?towerViews(areaId,atlas,route):areaId===celestialId?(celestialEvidence(areaId,route)?celestialFloors:[]):relicViews(areaId,atlas)).find(r=>r.id===roomId)||null}
function activeRoom(areaId,selected,atlas,route){
 const views=areaId===route8Id?route8Views(areaId,route):areaId===iceId?iceViews(areaId,atlas,route):areaId===mirageId?mirageViews(areaId,route):areaId===pyreId?pyreViews(areaId,route):areaId===towerId?towerViews(areaId,atlas,route):areaId===celestialId?(celestialEvidence(areaId,route)?celestialFloors:[]):areaId===relicId?relicViews(areaId,atlas):areaId===id?rooms:[];
 return views.find(v=>v.id===selected)||(areaId===relicId?views.find(v=>v.floor==='1F'):null)||(areaId===id?views.find(v=>v.id==='entry'):null)||views[0]||null;
}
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
 return '<p>Dragonspiral Tower · '+views.length+' separate observed local surfaces on 3F.</p><p>Partial original diagrams, not complete floors or a walkable grid. Platform sizes are uncalibrated; no jump links, collision or current player position are inferred.</p><div class="flex" role="group" aria-label="Choose observed platform">'+views.map(v=>'<button type="button" data-builtin-room="'+escape(v.id)+'" aria-pressed="'+(active.id===v.id)+'">'+escape(v.label)+'</button>').join('')+'</div>'+towerFrameOverview(areaId,active,atlas,route)+'<h3>'+escape(active.floor+' · '+active.label)+'</h3><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button><svg data-builtin-view="'+escape(active.id)+'" role="img" aria-label="'+escape(active.label+' approximate local surface')+'" viewBox="0 0 '+(active.cols*w+2*margin)+' '+(active.rows*h+2*margin)+'" style="display:block;width:100%;max-width:420px;margin:12px auto;background:#182631;border-radius:12px">'+rows+'</svg>'+(landmarks?active.marks.map(m=>'<p>'+escape((m.kind==='Item object'?'I':m.kind==='Player position'?'P':'?')+' · C'+m.col+' R'+m.row+' · '+m.note)+'</p>').join(''):'')+'<small>'+escape(active.clip+' @ '+active.seconds+'s · '+active.coordinateStatus)+'</small><h3>Observed floor progression</h3><p>Recorded connections only. Return access is not assumed.</p><ol>'+transitions.map(t=>'<li>'+escape(t.from+' → '+t.to+(t.requires?.length?' · Requires '+t.requires.join(', '):''))+'<small style="display:block">'+escape(t.status)+'</small></li>').join('')+'</ol>'+sequence.map(s=>'<details><summary>'+escape(s.label)+'</summary><p>'+escape(s.note)+'</p><ol>'+s.steps.map(t=>'<li>'+escape(t.seconds+'s · '+t.label)+'</li>').join('')+'</ol></details>').join('');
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
 return '<p>Built-in Relic Castle chamber diagrams • '+frames.length+' recorded chamber views across '+new Set(frames.map(f=>f.floor)).size+' floors.</p><p>Original traces of observed surfaces only; not full floors or a walkable grid. Separate views are not stitched. Dark or masked areas are unclassified. No current player position or exact item/trainer tile is inferred.</p><div class="flex" role="group" aria-label="Choose floor">'+floorButtons+'</div><div class="flex" role="group" aria-label="Choose chamber">'+roomsOnFloor.map((f,i)=>button(f,'View '+(i+1),active.id===f.id)).join('')+'</div><h3>'+escape(active.floor+' · '+active.label)+'</h3><div class="flex"><button type="button" data-builtin-layer="perspective" aria-pressed="'+perspective+'">'+(perspective?'Show ground-plane views':'Show perspective trace')+'</button><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button></div><p>'+ (ground?'Approximate top-down local ground patches; scale and dimensions unverified.':perspective?'Original screen-perspective trace.':'No ground projection for this view; showing perspective trace.')+'</p>'+(ground?relicPatchOverview(active,patches,atlas):'')+views.map((f,i)=>'<div data-builtin-view="'+escape(f.id)+'">'+(ground?'<h4>Local patch '+(i+1)+'</h4>':'')+renderView(f)+legend(f)+'</div>').join('')+'<small>Recorded Dec 1, 2026 · '+escape(active.clip)+' '+escape(active.window.join('–'))+'s · no screenshots or game artwork copied.</small>';
}
function iceRender(areaId,{selected,landmarks=true,symbols=true},atlas,route){
 const views=iceViews(areaId,atlas,route);if(views.length!==5)return '';
 const active=views.find(v=>v.id===selected)||views[0],section=active.name;
 const puzzles=atlas.gameplayPuzzleObservations(route).filter(x=>x.section===section),moves=atlas.gameplayMovementEpisodes(route).filter(x=>x.section===section),edges=atlas.gameplaySections(route).edges.filter(e=>e.from===section);
 const labels={
 'Gym entrance':[[150,196,'Entrance / welcome figure','pad'],[150,44,'Approach to ice','pad']],
 'Ice section A':[[150,110,'Central guide','guide'],[249,151,'Red switch','switch'],[242,38,'Northeastern dry pad','pad'],[225,72,'Large rock','rock']],
 'Ice section B':[[150,110,'Central guide','guide'],[251,110,'Eastern switch','switch'],[150,39,'Northern trainer pad','trainer'],[241,185,'Southeastern dry pad','pad']],
 'Ice section C':[[150,110,'Central guide','guide'],[65,39,'Northern-left trainer','trainer'],[128,39,'Red switch','switch'],[249,116,'Eastern cyan square','pad'],[150,19,'Northern cyan square','pad'],[201,69,'Rock row','rock']],
 'Brycen platform':[[150,60,'Brycen platform','trainer'],[150,180,'Arrival stairs','pad']]
 };
 const color={pad:'#4385a2',guide:'#427d88',switch:'#d95c57',trainer:'#b7a572',rock:'#687480'};
 const draw=landmarks?labels[section].map(([x,y,label,kind],i)=>'<g><circle cx="'+x+'" cy="'+y+'" r="12" fill="'+color[kind]+'" stroke="#fff" stroke-width="1"/><text x="'+x+'" y="'+(y+4)+'" text-anchor="middle" fill="#fff" font-size="10">'+(i+1)+'</text><title>'+escape(label)+'</title></g>').join(''):'';
 const orientation=puzzles.find(x=>x.status==='Rotation observed'),guide=(v)=>{const arms={'left-down':'M45 20H20V45','up-right':'M20 5V20H45','down-right':'M20 45V20H45','up-left':'M20 5V20H5'};return '<svg role="img" aria-label="'+escape(v)+'" viewBox="0 0 50 50" width="50" height="50"><path d="'+arms[v]+'" fill="none" stroke="#8ad9e7" stroke-width="8" stroke-linecap="round"/></svg>'};
 return '<p>Built-in Icirrus Gym · five observed sections, before completion.</p><p>Original approximate landmark diagram, not a calibrated ice puzzle tile map. Positions are relative to observed landmarks; no collision, exact inputs or guaranteed sliding route inferred.</p><div class="flex" role="group" aria-label="Choose gym section">'+views.map(v=>'<button type="button" data-builtin-room="'+escape(v.id)+'" aria-pressed="'+(v.id===active.id)+'">'+escape(v.name)+'</button>').join('')+'</div><h3>'+escape(section)+'</h3><div class="flex"><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button><button type="button" data-builtin-layer="symbols" aria-pressed="'+symbols+'">Switch observations '+(symbols?'on':'off')+'</button></div><svg role="img" data-builtin-view="'+active.id+'" aria-label="'+escape(section+' approximate landmark layout')+'" viewBox="0 0 300 220" style="display:block;width:100%;max-width:520px;margin:12px auto;border-radius:12px;background:#1e3442"><rect x="12" y="12" width="276" height="196" rx="10" fill="'+(section.startsWith('Ice')?'#b3dce5':'#496475')+'" stroke="#d7eef2" stroke-dasharray="5 4"/>'+draw+'</svg>'+(landmarks?'<ol>'+labels[section].map(x=>'<li>'+escape(x[2])+'</li>').join('')+'</ol>':'')+(symbols&&orientation?'<h3>Observed guide rotation</h3><div class="flex">'+guide(orientation.before)+'<span>→</span>'+guide(orientation.after)+'</div>':'')+(symbols?puzzles.map(p=>'<details><summary>'+escape(p.status+' · '+p.start+'–'+p.end+'s')+'</summary><p>'+escape(p.position+' · '+p.before+' → '+p.after)+'</p><p>'+escape(p.followUp)+'</p><small>'+escape(p.limit)+'</small></details>').join(''):'')+(moves.length?'<h3>Sampled movement landmarks</h3>'+moves.map(m=>'<details><summary>'+escape(m.start+'–'+m.end+'s · '+m.steps.length+' observations')+'</summary><ol>'+m.steps.map(x=>'<li>'+escape(x.seconds+'s · '+x.position+' · '+x.motion)+'</li>').join('')+'</ol><small>'+escape(m.limit)+'</small></details>').join(''):'')+'<h3>Observed onward connections</h3>'+edges.map(e=>'<p>'+escape(e.to+' · '+e.status)+'</p>').join('')+'<small>Source: reviewed Icirrus Gym gameplay, U-video-4 and U-video-5. No game image copied; city exterior and exact puzzle geometry remain unmapped.</small>';
}
function render(areaId,{selected='entry',symbols=true,landmarks=true,perspective=false}={},atlas,route){
 if(areaId===route8Id)return route8Render(areaId,{selected,landmarks},route);
 if(areaId===iceId)return iceRender(areaId,{selected,landmarks,symbols},atlas,route);
 if(areaId===mirageId)return mirageRender(areaId,{selected,landmarks},route);
 if(areaId===pyreId)return pyreRender(areaId,{selected,landmarks},route);
 if(areaId===celestialId)return celestialRender(areaId,{selected,landmarks},route);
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
function relicPassageOverview(route,atlas){
 const rows=atlas.groundPassageWindows(route.id);
 if(!rows.length)return '';
 return '<div data-map-section-evidence><h3>Recorded floor changes</h3><p>Historical recording evidence only. Exact endpoints, repeat access and reverse movement remain unverified.</p><ol>'+rows.map(w=>{
  const d=atlas.recordedPassageDetail(w);
  return '<li><b>'+escape(w.from+' → '+w.to)+'</b><small style="display:block">'+escape(w.clip+' '+w.start+'–'+w.end+'s · '+(d?.mechanism||'Mechanism unresolved'))+'</small>'+(d?'<details><summary>Observed departure and arrival</summary><p>'+escape(d.departure)+'</p><p>'+escape(d.arrival)+'</p><p>'+escape(d.direction)+'</p></details>':'')+'</li>';
 }).join('')+'</ol></div>';
}
function sectionOverview(route,atlas){
 if(route?.id===relicId&&typeof atlas?.groundPassageWindows==='function')return relicPassageOverview(route,atlas);
 if(!route?.gameplayEvidence||typeof atlas?.gameplaySections!=='function')return '';
 const g=atlas.gameplaySections(route);
 if(!g.edges.length)return '';
 const nodes=g.nodes.map(n=>'<div class="vrow"><b>'+escape(n)+'</b><small>Observed section or boundary</small></div>').join('');
 return '<div data-map-section-evidence><h3>Recorded internal sections & transitions</h3><p>Observed sequence only; not tile coordinates or inferred reverse passages.</p>'+nodes+'<ol>'+g.edges.map(e=>'<li><b>'+escape(e.from+' → '+e.to)+'</b><small style="display:block">'+escape(e.status+' · '+e.clip+' '+e.start+'–'+e.end+'s')+'</small>'+(e.requires.length?'<small>'+escape('Requires '+e.requires.join(', '))+'</small>':'')+'</li>').join('')+'</ol></div>';
}
function towerFrameGroups(areaId,atlas,route){
 const groups=new Map();
 for(const p of towerViews(areaId,atlas,route)){
  const key=JSON.stringify([p.floor,p.clip,p.seconds,p.frameWidth,p.frameHeight]);
  const g=groups.get(key)||{floor:p.floor,clip:p.clip,seconds:p.seconds,width:p.frameWidth,height:p.frameHeight,surfaces:[]};
  g.surfaces.push(p);groups.set(key,g);
 }
 return [...groups.values()].sort((a,b)=>a.seconds-b.seconds);
}
function towerFrameOverview(areaId,active,atlas,route){
 const g=towerFrameGroups(areaId,atlas,route).find(q=>q.surfaces.some(p=>p.id===active.id));
 if(!g||g.surfaces.length<2)return '';
 const points=g.surfaces.flatMap(p=>p.corners),xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),left=Math.max(0,Math.min(...xs)-20),top=Math.max(0,Math.min(...ys)-24),right=Math.min(g.width,Math.max(...xs)+20),bottom=Math.min(g.height,Math.max(...ys)+24);
 const shapes=g.surfaces.map((p,i)=>{
  const center=p.corners.reduce((a,b)=>[a[0]+b[0]/4,a[1]+b[1]/4],[0,0]);
  return '<g data-frame-surface="'+escape(p.id)+'"><polygon points="'+p.corners.map(q=>q.join(',')).join(' ')+'" fill="'+(p.id===active.id?'#987745':'#4d697b')+'" stroke="'+(p.id===active.id?'#ffe292':'#93b8ce')+'" stroke-width="2"/><text x="'+center[0]+'" y="'+center[1]+'" text-anchor="middle" dominant-baseline="middle" fill="white" font-size="13">'+(i+1)+'</text></g>';
 }).join('');
 return '<h3>Same-frame platform layout</h3><p>'+escape(g.clip+' @ '+g.seconds+'s · '+g.floor)+' · '+g.surfaces.length+' observed surface outlines. Blank space is unreviewed, not necessarily impassable. This is original screen-perspective geometry; no jumps, adjacency or common tile origin established.</p><svg role="img" aria-label="Separate platform outlines from the same recorded frame" data-tower-frame-overview viewBox="'+[left,top,right-left,bottom-top].join(' ')+'" style="width:100%;max-width:580px;display:block;margin:8px auto;background:#182631;border-radius:10px">'+shapes+'</svg><div class="flex">'+g.surfaces.map((p,i)=>'<button type="button" data-builtin-room="'+escape(p.id)+'" aria-pressed="'+(active.id===p.id)+'">'+(i+1)+'. '+escape(p.label)+'</button>').join('')+'</div>';
}
function relicPatchOverview(frame,patches,atlas){
 if(patches.length<2||patches.some(p=>p.frame!==frame.id||p.clip!==frame.clip||p.floor!==frame.floor||p.at!==patches[0].at))return '';
 const outline=patches.map((p,i)=>{
  const [x,y]=p.corners.reduce((a,b)=>[a[0]+b[0]/4,a[1]+b[1]/4],[0,0]);
  return '<g data-relic-patch-outline="'+escape(p.id)+'"><polygon points="'+p.corners.map(q=>q.join(',')).join(' ')+'" fill="none" stroke="#7de7f0" stroke-dasharray="9 5" stroke-width="4"/><rect x="'+(x-18)+'" y="'+(y-17)+'" width="36" height="30" rx="5" fill="#142c39"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="#fff" font-size="20">'+(i+1)+'</text></g>';
 }).join('');
 const svg=atlas.recordedGeometrySvg({...frame,marks:[]}).replace('</svg>',outline+'</svg>');
 return '<div data-relic-patch-overview><h4>Shared source-frame context</h4><p>Separate ground patches are shown at their recorded positions before rectification. Their scale and connectivity remain unknown.</p>'+svg+'<ol>'+patches.map(p=>'<li>'+escape(p.note)+'</li>').join('')+'</ol></div>';
}
return {available,room,render,activeRoom,sectionOverview};
});
