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
 const artwork=mapExteriorArtwork({surfaces:[]},'route8-'+active.id,false,{season:'winter',patternScale:3.5});
 const surfaceKind={snow:'snow',grass:'ground',trees:'vegetation',cliff:'bank',water:'water',paving:'paving'};
 const polys=active.regions.map(([kind,points])=>'<polygon data-route8-surface="'+kind+'" points="'+points.map(p=>p.join(',')).join(' ')+'" fill="'+(artwork.fill({kind:surfaceKind[kind]})||palette[kind])+'" stroke="#22374a" stroke-width="3"/>').join('');
 const marks=landmarks?active.marks.map((m,i)=>'<g><circle cx="'+m.x+'" cy="'+m.y+'" r="19" fill="#29475d" stroke="#fff" stroke-width="3"/><text x="'+m.x+'" y="'+(m.y+7)+'" text-anchor="middle" font-size="22" fill="#fff">'+(i+1)+'</text></g>').join(''):'';
 return '<p>Three original winter source-frame diagrams, not complete area geometry. Separate camera viewpoints have no shared tile origin. Dark space is unreviewed, not necessarily blocked.</p><div class="flex" role="group" aria-label="Choose observed Route 8 view">'+views.map(v=>'<button type="button" data-builtin-room="'+v.id+'" aria-pressed="'+(active.id===v.id)+'">'+escape(v.name)+'</button>').join('')+'</div><h3>'+escape(active.name)+'</h3><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button><svg data-builtin-view="'+active.id+'" role="img" aria-label="Original approximate winter Route 8 frame trace" viewBox="0 0 1311 603" style="display:block;width:100%;background:#182631;border-radius:10px">'+artwork.defs+polys+marks+'</svg>'+(landmarks?'<ol>'+active.marks.map(m=>'<li>'+escape(m.label)+'</li>').join('')+'</ol>':'')+'<p>'+escape(active.note)+'</p><small>Recorded Dec 4, 2026 · '+active.clip+' @ '+active.at+'s · no copied screenshots, collision or current player position.</small>';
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

const anvilleId='unova:anville-town';
// Approximate feature positions measured on the 339 × 344 source panel,
// owner-supplied Anville Town wiki PDF p1, image object 74. Original neutral
// symbols; source pixels are not included. These are image-space bounds,
// NOT world tiles, collision, portal triggers, or interaction coordinates.
const anvilleZones=[
 {id:'rail-yard',name:'Rail yard',x:2,y:2,w:220,h:190,note:'Turntable and radial tracks occupy the northwestern yard. Rail collision and access are unverified.'},
 {id:'north-grass',name:'Northern grass',x:227,y:5,w:110,h:137,note:'Northern grass is the source-listed hidden Ultra Ball location; exact interaction tile unknown.'},
 {id:'station',name:'Southwest station area',x:2,y:185,w:150,h:157,note:'Station platform, stairs and track approach visible. Train connection from Nimbasa Gear Station is source-listed; exact arrival tile and doors unknown.'},
 {id:'town',name:'Town paths and houses',x:153,y:145,w:183,h:60,note:'Central town paths and northern house frontage. Southern house approaches are a separate selectable section; exact tiles unverified.'},
 {id:'south-edge',name:'Southern paths and houses',x:153,y:205,w:183,h:74,note:'Southwestern and southeastern houses and their front paths, above the raised southern bank. Exact boundary and movement rules unknown.'}
];
const anvilleFeatures=[
 {id:'turntable',kind:'rail',label:'Rail turntable',x:40,y:103,w:115,h:85},
 {id:'station-platform',kind:'platform',label:'Station platform',x:14,y:254,w:69,h:78},
 {id:'station-stairs',kind:'stairs',label:'Station stairs',x:25,y:214,w:29,h:40},
 {id:'north-house',kind:'building',label:'Northern house',x:198,y:145,w:34,h:44},
 {id:'southwest-house',kind:'building',label:'Southwestern house',x:159,y:206,w:38,h:42},
 {id:'southeast-house',kind:'building',label:'Southeastern house (Depot Agent reference)',x:228,y:205,w:37,h:43},
 {id:'north-bank',kind:'bank',label:'Northeast raised ground',x:225,y:50,w:55,h:65},
 {id:'south-bank',kind:'bank',label:'Southern raised bank',x:129,y:280,w:210,h:26},
 {id:'east-trees',kind:'vegetation',label:'Eastern tree belt',x:278,y:145,w:61,h:132},
 {id:'south-trees',kind:'vegetation',label:'Southern tree belt',x:134,y:306,w:205,h:38}
];
const anvilleReview=[
 'Confirm current exterior extents and a shared tile origin using observed cardinal steps.',
 'Walk the station approach and record train arrival and departure trigger tiles in both directions.',
 'Walk each accessible town corridor; distinguish trees, banks, stairs, rails, and elevation transitions from collision.',
 'Enter and exit all three visible houses; record each room and both portal endpoints.',
 'Locate the hidden Ultra Ball interaction tile and the Depot Agent; verify state-dependent traders separately.',
 'Review exact tile coverage and movement edges before enabling any pathfinding.'
];
// Coarse independent screen-space traces of visible surfaces. They may
// overlap at different heights. They do NOT represent a collision mask.
const anvilleSurfaces=[
 {id:'rail-building',kind:'structure',points:[[0,0],[265,0],[263,29],[228,53],[193,77],[179,56],[162,43],[142,34],[121,27],[98,24],[76,28],[52,36],[30,51],[13,65],[0,73]]},
 {id:'yard-apron',kind:'paving',points:[[0,73],[13,65],[30,51],[52,36],[76,28],[98,24],[121,27],[142,34],[162,43],[179,56],[193,77],[173,103],[155,116],[152,145],[155,173],[149,188],[25,188],[0,179]]},
 {id:'town-ground',kind:'ground',points:[[150,188],[155,173],[152,146],[159,128],[178,112],[194,89],[226,61],[232,52],[250,50],[259,55],[259,77],[279,77],[286,95],[308,95],[308,148],[279,148],[279,271],[338,271],[338,279],[136,279],[128,267],[128,246],[148,246],[148,213]]},
 {id:'north-paving',kind:'paving',points:[[267,49],[268,39],[276,34],[282,34],[291,39],[294,61],[304,65],[306,87],[302,96],[287,98],[283,79],[279,56],[267,55]]},
 {id:'station-deck',kind:'paving',points:[[24,189],[143,189],[148,199],[148,219],[24,218]]},
 {id:'station-stair-surface',kind:'stairs',points:[[27,218],[54,219],[54,255],[25,255]]},
 {id:'station-lower-platform',kind:'paving',points:[[16,256],[78,256],[78,329],[16,329]]},
 {id:'station-rail-corridor',kind:'rail',points:[[83,220],[113,220],[113,344],[81,344]]},
 {id:'north-house-footprint',kind:'structure',points:[[199,158],[217,145],[233,156],[233,185],[201,189]]},
 {id:'southwest-house-footprint',kind:'structure',points:[[160,218],[177,205],[195,217],[197,246],[161,246]]},
 {id:'southeast-house-footprint',kind:'structure',points:[[229,218],[246,205],[263,218],[265,246],[230,246]]},
 {id:'north-bank-face',kind:'bank',points:[[258,77],[279,77],[279,102],[267,102],[267,113],[258,113]]},
 {id:'south-bank-face',kind:'bank',points:[[131,268],[143,280],[338,278],[338,304],[140,312],[130,300]]},
 {id:'east-tree-belt',kind:'vegetation',points:[[287,147],[339,147],[339,272],[278,272],[278,156]]},
 {id:'south-tree-belt',kind:'vegetation',points:[[151,308],[339,301],[339,344],[141,344],[141,329]]},
 {id:'north-tree-belt',kind:'vegetation',points:[[266,0],[339,0],[339,147],[326,147],[326,140],[308,140],[308,101],[300,101],[304,81],[309,42],[297,28],[281,15],[266,15]]},
 {id:'north-grass-clearing',kind:'ground',points:[[232,49],[251,49],[259,55],[279,55],[280,76],[258,76],[258,113],[230,113],[230,80]]},
 {id:'west-verge',kind:'ground',points:[[0,179],[16,183],[25,188],[25,254],[15,254],[15,329],[81,329],[83,344],[0,344]]},
 {id:'northwest-bridge-bank',kind:'bank',points:[[56,220],[82,220],[82,244],[56,244]]},
 {id:'southeast-bridge-bank',kind:'bank',points:[[113,220],[148,220],[148,244],[113,244]]}
];
// Visible exterior details in the existing source coordinate space.
// These neutral symbols describe appearance, not collision or trigger tiles.
const anvilleMapDetails=[
 {id:'north-cliff-edge',kind:'bank-edge',points:[[231,59],[226,80],[225,110]]},
 {id:'east-north-fence',kind:'fence',points:[[252,115],[280,115]]},
 {id:'north-path-fence',kind:'fence',points:[[174,154],[174,139],[180,121],[186,121]]},
 {id:'west-town-fence',kind:'fence',points:[[126,219],[126,266]]},
 {id:'south-fence-west',kind:'fence',points:[[146,275],[168,275]]},
 {id:'south-fence-center',kind:'fence',points:[[198,275],[216,275]]},
 {id:'south-fence-west-short',kind:'fence',points:[[169,275],[179,275]]},
 {id:'south-fence-east',kind:'fence',points:[[228,275],[268,275]]},
 {id:'north-shrubs',kind:'shrubs',points:[[213,118],[229,117],[221,129],[230,132]]},
 {id:'east-shrubs',kind:'shrubs',points:[[284,109],[298,108],[273,130],[288,130],[299,134]]},
 {id:'house-shrubs',kind:'shrubs',points:[[193,181],[238,181],[156,240],[269,239]]},
 {id:'north-house-door',kind:'door',points:[[215,181]]},
 {id:'southwest-house-door',kind:'door',points:[[180,239]]},
 {id:'southeast-house-door',kind:'door',points:[[247,239]]},
 {id:'upper-bridge',kind:'bridge',points:[[24,187],[148,187],[148,213],[24,213]]},
 {id:'bridge-rail-north',kind:'fence',points:[[26,188],[149,188]]},
 {id:'bridge-rail-south',kind:'fence',points:[[54,213],[147,213]]}
];
// Map appearance classes are descriptive and never used as movement
// permissions. Distinguish the deck, stairs and track from ground.
function anvilleSurfaceAppearance(s){
 const level=s.id==='station-lower-platform'?'station-lower':s.id==='station-deck'?'bridge-upper':s.kind==='stairs'?'stairs':s.kind==='rail'||s.id==='yard-apron'||s.id==='rail-building'?'rail-yard':s.id==='north-paving'||s.id==='north-grass-clearing'?'raised-north':'town-ground';
 const appearance=s.kind==='structure'||s.kind==='vegetation'||s.kind==='bank'?'obstacle-outline':s.kind==='rail'?'rail-only':s.kind==='stairs'?'level-transition':s.kind==='paving'||s.kind==='ground'?'open-surface':'unreviewed';
 return {level,appearance,collision:'unknown'};
}
// Label the known section, not a guessed item, NPC or arrival tile.
const anvilleSectionLandmarks=[
 {id:'hidden-ultra-ball',section:'north-grass',label:'Hidden Ultra Ball',note:'Northern grass; exact tile unknown',x:243,y:64},
 {id:'den-area',section:'north-grass',label:'Raid den area',note:'Raised northeastern area observed; exact entrance unknown',x:281,y:43},
 {id:'station-service',section:'station',label:'Train service',note:'Attendant and train observed on lower platform; exact interaction tile unknown',x:48,y:287},
 {id:'bridge-figures',section:'rail-yard',label:'Bridge NPCs',note:'Three figures observed on the bridge; exact tiles unknown',x:92,y:201},
 {id:'north-house-npcs',section:'interior-n',label:'Train workers / turntable',note:'Two NPCs observed in northern house',x:215,y:167},
 {id:'southwest-trades',section:'interior-sw',label:'Weekend trades',note:'Two NPCs observed in southwestern house; state-dependent trades',x:178,y:227},
 {id:'rare-candy-gift',section:'interior-se',label:'Depot Agent / Rare Candy',note:'Gift observed; exact NPC interaction tile unknown',x:246,y:227}
];
const anvilleTracks=[
 [[18,59],[48,90],[66,116]],[[54,44],[67,80],[83,111]],[[98,36],[98,113]],[[143,44],[129,81],[113,111]],[[181,62],[152,92],[130,117]]
];
// Current PokeMMO references supplement the older source panel. No source
// establishes exact map tiles; do not generate pins or traversal edges.
const anvilleCurrentReferences=[
 {id:'meloetta-den',kind:'raid',name:'Meloetta permanent raid den',authority:'Official update (den and access); community guide (boss identity)',status:'Area confirmed; exact den tile unknown',requirements:'Mt. Silver unlocked; four-player group, no matchmaking',sources:['https://forums.pokemmo.com/index.php?/topic/194932-changelog-xmas-2025/','https://forums.pokemmo.com/index.php?/topic/185042-perfect-your-pok%C3%A9dex-everything-you-can-register/']},
 {id:'fly-arrival',kind:'transport',name:'Fly destination',authority:'Official Xmas 2025 update; community guide, September 2026',status:'Officially added; unlock and landing tile unverified',requirements:'Confirm destination is unlocked and Fly is usable; otherwise use the train',sources:['https://forums.pokemmo.com/index.php?/topic/194932-changelog-xmas-2025/','https://tomato-lettuce-37en.squarespace.com/guides/meloetta-raid-den-strat']},
 {id:'train-approach',kind:'transport',name:'Gear Station train approach',authority:'Community walkthrough, December 2022',status:'Historical directional guidance; exact endpoints unverified',requirements:'Use the Anville service at Gear Station; confirm current platform and return',sources:['https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html']}
];
function anvilleReferences(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return [];
 return anvilleCurrentReferences.map(x=>({...x,sources:x.sources.slice(),positionVerified:false,routable:false,tile:null}));
}
// Historical walkthrough and current source facts are ordered reference stops,
// not a measured path, unlock claim, or checklist completion.
const anvilleWalkthroughStops=[
 {id:'arrive',label:'Arrive by train',zone:'station',hint:'Travel from Gear Station in Nimbasa City; confirm current service and arrival point.',evidence:'Historical walkthrough; wiki',source:'https://pokemmo.fandom.com/wiki/Anville_Town'},
 {id:'rare-candy',label:'Southeast house — Rare Candy',zone:'town',hint:'Locate the group of houses and speak to the Depot Agent in the southeastern one. First-visit gift; check whether already collected.',evidence:'Historical walkthrough; wiki',source:'https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html'},
 {id:'ultra-ball',label:'Northern grass — hidden Ultra Ball',zone:'north-grass',hint:'After leaving the house, search the grass to the north. No exact interaction tile has been established.',evidence:'Community item reference',source:'https://www.pikammo.fr/Pokemmo/en/locations/anville-town'},
 {id:'depart',label:'Return to Gear Station',zone:'station',hint:'Use the return train. Confirm its approach, departure and landing independently.',evidence:'Historical walkthrough',source:'https://seviichamp.blogspot.com/2022/12/pokemmo-farm-guide-walkthrough-unova.html'}
];
const anvilleVerificationTargets=[
 {id:'arrival',label:'Train arrival and departure',zone:'station',needed:'Both directional transition endpoints'},
 {id:'station-steps',label:'Station stairs and lower platform',zone:'station',needed:'Counted steps and elevation transition'},
 {id:'rail-yard',label:'Rail yard boundaries',zone:'rail-yard',needed:'Observed movement and collision'},
 {id:'grass',label:'Northern grass and hidden Ultra Ball',zone:'north-grass',needed:'Tile alignment and item interaction'},
 {id:'north-house',label:'Northern house',zone:'town',needed:'Door in both directions and interior'},
 {id:'southwest-house',label:'Southwestern house',zone:'town',needed:'Door in both directions and interior'},
 {id:'southeast-house',label:'Southeastern house and Depot Agent',zone:'town',needed:'Door in both directions, interior and NPC interaction'},
 {id:'south-boundary',label:'Southern bank and tree boundary',zone:'south-edge',needed:'Actual accessible edge and collision'},
 {id:'fly',label:'Fly arrival',zone:null,needed:'Destination unlock and exact landing'},
 {id:'den',label:'Meloetta raid den',zone:null,needed:'Current location, approach and access message'},
 {id:'traders',label:'State-dependent traders',zone:null,needed:'Current NPC presence and interaction positions'}
];
// Owner-authorized manual gameplay review, 2026-12-05. Only derived
// observations retained; no recording frames, player identifiers or raw dialogue.
const anvilleVideoObservations=[
 {id:'arrival',start:0,end:15,note:'Gear Station attendant and outbound train; Anville lower station platform reached.'},
 {id:'station-steps',start:20,end:26,note:'Lower paved platform ascends by stairs to bridge overlooking turntable; return descent at 198–202s.'},
 {id:'rail-yard',start:25,end:69,note:'Bridge overlooks the rail turntable; three bridge-side figures and train demonstration observed. No track collision survey.'},
 {id:'grass',start:69,end:106,note:'Northern grass and tree-lined paths traversed; hidden Ultra Ball pickup not established.'},
 {id:'southwest-house',start:125,end:140,note:'Southwestern doorway entered and exited; two interior NPCs discuss weekend visitors and item trading.'},
 {id:'southeast-house',start:145,end:173,note:'Southeastern doorway entered and exited; Depot Agent interaction and one Rare Candy acquisition observed at 165s.'},
 {id:'north-house',start:176,end:194,note:'Northern doorway entered and exited; two NPCs discuss rail workers and the turntable.'},
 {id:'south-boundary',start:109,end:125,note:'Southern fenced bank and paths in front of houses traversed; exact collision boundary unknown.'},
 {id:'den',start:89,end:102,note:'Raid den approached on raised ground near northeastern tree line and railway building; dormant access message at 95s.'},
 {id:'arrival',start:214,end:230,note:'Anville attendant, return train and arrival in Gear Station observed.'}
];
const anvilleInteriors=[
 {id:'interior-sw',name:'Southwestern house interior',note:'Two NPCs; weekend train visitors and item trading dialogue.',start:127,end:139,npcs:[{x:48,y:61},{x:62,y:39}]},
 {id:'interior-se',name:'Southeastern house interior',note:'Depot Agent; Rare Candy gift observed. NPC can move; interaction coordinates uncalibrated.',start:147,end:171,npcs:[{x:50,y:43}]},
 {id:'interior-n',name:'Northern house interior',note:'Two NPCs; train operations and turntable dialogue.',start:178,end:192,npcs:[{x:27,y:32},{x:59,y:55}]}
];
// Section-level links are historical observations, never tile-network
// transitions. Both directions have independent time windows.
const anvilleVideoTransitions=[
 {id:'train-out',kind:'train',from:'Nimbasa Gear Station',to:'Anville lower station',start:0,end:15},
 {id:'stairs-up',kind:'stairs',from:'Anville lower station',to:'Turntable bridge',start:20,end:26},
 {id:'bridge-town',kind:'walk',from:'Turntable bridge',to:'Town paths',start:55,end:65},
 {id:'town-bridge',kind:'walk',from:'Town paths',to:'Turntable bridge',start:194,end:199},
 {id:'stairs-down',kind:'stairs',from:'Turntable bridge',to:'Anville lower station',start:198,end:202},
 {id:'sw-in',kind:'door',from:'Town paths',to:'Southwestern house',start:125,end:127},
 {id:'sw-out',kind:'door',from:'Southwestern house',to:'Town paths',start:138,end:140},
 {id:'se-in',kind:'door',from:'Town paths',to:'Southeastern house',start:145,end:147},
 {id:'se-out',kind:'door',from:'Southeastern house',to:'Town paths',start:171,end:173},
 {id:'n-in',kind:'door',from:'Town paths',to:'Northern house',start:176,end:178},
 {id:'n-out',kind:'door',from:'Northern house',to:'Town paths',start:191,end:194},
 {id:'train-return',kind:'train',from:'Anville lower station',to:'Nimbasa Gear Station',start:214,end:230}
];
function anvilleObservedTransitions(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return [];
 return anvilleVideoTransitions.map(t=>({...t,source:'Owner gameplay review · Dec 5, 2026',fromTile:null,toTile:null,tileVerified:false,routable:false}));
}
function anvilleVideoEvidence(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return [];
 return anvilleVideoObservations.map(x=>({...x,source:'Owner gameplay review · Dec 5, 2026',tileVerified:false,routable:false}));
}
// Manual measurement of the southeast house footage at 1000×456.
// Each ground-plane fit uses four approximate visible floor corners.
// The doorway mat top edge is a separate visual check. It is not a
// measured world-grid intersection, so this cannot certify tile spacing.
const anvilleSEPlane={
 room:'interior-se',width:1000,height:456,referenceTime:147.6,
 corners:[[350,137],[650,137],[687,350],[313,350]],
 check:[[441,329],[500,329],[559,329]],
 samples:[
  {time:146.667,phase:'approach',foot:[500,251],corners:[[355,96],[645,96],[674,282],[326,282]],check:[[444,263],[500,263],[555,263]],aligned:[500,313.4],checkMaxPixels:1.8},
  {time:147.6,phase:'interaction',foot:[500,235],corners:[[350,137],[650,137],[687,350],[313,350]],check:[[441,329],[500,329],[559,329]],aligned:[500,235],checkMaxPixels:0},
  {time:169.733,phase:'return-start',foot:[500,235],corners:[[350,137],[650,137],[687,350],[313,350]],check:[[441,329],[500,329],[559,329]],aligned:[500,235],checkMaxPixels:0},
  {time:170.733,phase:'return-door',foot:[500,269],corners:[[355,96],[645,96],[674,282],[326,282]],check:[[444,263],[500,263],[555,263]],aligned:[500,334.6],checkMaxPixels:1.8}
 ],
 furniture:[
  {id:'kitchen',label:'Kitchen',points:[[347,153],[402,128],[446,145],[443,216],[351,216]]},
  {id:'tv',label:'TV',points:[[458,140],[542,140],[541,161],[458,161]]},
  {id:'shelves',label:'Shelves',points:[[586,139],[649,137],[646,158],[587,160]]},
  {id:'bed-n',label:'Upper bed',points:[[583,177],[645,177],[658,225],[588,225]]},
  {id:'bed-s',label:'Lower bed',points:[[590,233],[650,233],[665,281],[595,281]]},
  {id:'cabinet',label:'Cabinet',points:[[310,269],[340,250],[355,262],[340,298],[313,297]]},
  {id:'bin',label:'Bin',points:[[323,308],[348,307],[354,335],[327,341]]},
  {id:'plant',label:'Plant',points:[[647,311],[682,310],[681,340],[647,340]]}
 ]
};
function anvilleInteriorTrace(areaId,room){
 if(areaId!==anvilleId||room!=='interior-se')return null;
 const q=JSON.parse(JSON.stringify(anvilleSEPlane));
 return {...q,coordinateSpace:'resized source-frame pixels; approximate ground-plane registration',tileCount:null,tileVerified:false,routable:false};
}
// Two approximate trapezoids measured on the existing recording. The
// single-tile interpretation is a hypothesis, not authenticated movement.
// Sensitivity varies foot positions only; it does not bound corner or pose error.
function anvillePitchDiagnostic(areaId,room){
 if(areaId!==anvilleId||room!=='interior-se')return null;
 const frames=[
  {time:147.6,top:137,bottom:350,topWidth:300,bottomWidth:374,center:500,npc:[500,200],player:[500,235],mat:[[441,329],[559,329]]},
  {time:170.2,top:110,bottom:310,topWidth:288,bottomWidth:362,center:500,npc:[532,176],player:[500,235],mat:[[442,290],[558,290]]}
 ];
 const project=(f,p)=>{
  const t=(p[1]-f.top)/(f.bottom-f.top),w=f.topWidth+(f.bottomWidth-f.topWidth)*t;
  return [.5+(p[0]-f.center)/w,t*f.bottomWidth/w];
 };
 const first=frames[0],second=frames[1],a=project(first,first.npc),b=project(first,first.player),d=project(second,second.npc);
 const delta=(f,p,g,q,axis)=>project(g,q)[axis]-project(f,p)[axis];
 const sensitivity=(f,p,g,q,axis)=>{
  const values=[];
  for(const dx of [-3,3])for(const dy of [-3,3])for(const ex of [-3,3])for(const ey of [-3,3])values.push(delta(f,[p[0]+dx,p[1]+dy],g,[q[0]+ex,q[1]+ey],axis));
  const min=Math.min(...values),max=Math.max(...values),candidates=[];
  for(let n=1;n<=30;n++)if(1/n>=min&&1/n<=max)candidates.push(n);
  return {min,max,candidates};
 };
 const horizontal={observedFraction:d[0]-a[0],...sensitivity(first,first.npc,second,second.npc,0)};
 const vertical={observedFraction:b[1]-a[1],...sensitivity(first,first.npc,first,first.player,1)};
 const mat=frames.map(f=>f.mat.map(p=>project(f,p)));
 const matAgreement=Math.max(...mat[0].map((p,i)=>Math.hypot(p[0]-mat[1][i][0],p[1]-mat[1][i][1])));
 return {frames,horizontal,vertical,npcCrossAxisDrift:Math.abs(d[1]-a[1]),matAgreement,combinations:horizontal.candidates.length*vertical.candidates.length,assumption:'If each measured separation is exactly one tile and the visible floor extent spans whole tiles',pointSensitivityPixels:3,gridOrigin:null,tileVerified:false,routable:false};
}
function anvillePitchPanel(){
 const q=anvillePitchDiagnostic(anvilleId,'interior-se'),f=x=>(100*x).toFixed(1)+'%';
 return '<details data-anville-pitch-review><summary>Candidate tile spacing — '+q.combinations+' unresolved combinations</summary><p>'+escape(q.assumption)+', the measured horizontal NPC displacement is '+f(q.horizontal.observedFraction)+' of visible floor width and the vertical interaction separation is '+f(q.vertical.observedFraction)+' of visible floor depth.</p><p>Illustrative ±3 px foot-point sensitivity: '+q.horizontal.candidates.join(', ')+' column counts; '+q.vertical.candidates.join(', ')+' row counts. Neither the one-tile assumption nor integer floor extent is established. This is not a measured error bound.</p><p>Separate doorway mat registration discrepancy: '+f(q.matAgreement)+' in normalized room space. NPC cross-axis drift: '+f(q.npcCrossAxisDrift)+'; this prevents treating the sideways motion as a confirmed grid step. Grid origin, exact tile count and walkability remain unknown.</p><small>Reference frames 147.600s and 170.200s. No candidate grid or path is generated.</small></details>';
}
function anvilleInteriorTracePanel(landmarks){
 const q=anvilleInteriorTrace(anvilleId,'interior-se'),points=p=>p.map(x=>x.join(',')).join(' ');
 const furniture=q.furniture.map(f=>'<polygon data-anville-room-feature="'+escape(f.id)+'" points="'+points(f.points)+'" fill="#778895" stroke="#34414a"><title>'+escape(f.label)+' (approximate visible outline)</title></polygon>').join('');
 const samples=q.samples.map((s,i)=>'<circle data-anville-motion-sample="'+i+'" cx="'+s.aligned[0]+'" cy="'+s.aligned[1]+'" r="3.5" fill="'+(i<2?'#ffe0a0':'#93d9ff')+'" stroke="#17262e"/>').join('');
 return '<section data-anville-calibration="interior-se"><h4>Recorded Depot Agent corridor</h4><p>Four manually measured foot positions aligned to a common room view. Approximate source-frame geometry; tile spacing and count unknown.</p><svg role="img" aria-label="Recorded approach and return sample positions, not tile directions" viewBox="295 120 410 250" style="display:block;width:100%;max-width:440px;margin:auto;background:#26343d"><polygon points="'+points(q.corners)+'" fill="#b19b78" stroke="#647782"/>'+furniture+'<rect x="441" y="329" width="118" height="31" fill="#d9cdb3"/>'+(landmarks?'<path d="M500 313.4V235" stroke="#ffe0a0" stroke-width="5" fill="none" stroke-dasharray="7 4"/><path d="M505 235V334.6" stroke="#93d9ff" stroke-width="3" fill="none" stroke-dasharray="7 4"/>'+samples:'')+'</svg><p>Approach: 146.667–147.600s. Return: 169.733–170.733s. Doorway mat check: maximum observed discrepancy about 1.8 resized-frame pixels, not a global error bound. Repeating floor textures made automated alignment unreliable.</p><small>No walkable grid or NPC interaction tile generated.</small>'+anvillePitchPanel()+'</section>';
}
// Independent northern house observations, sampled at 10 fps from the
// supplied Dec 5 recording. Approximate foot centers in 1000×460 frames.
// A stationary NPC is the local horizontal reference, not a world origin.
function anvilleNorthMovement(areaId,room){
 if(areaId!==anvilleId||room!=='interior-n')return null;
 const frames=[
  {time:184.1,player:[500,234],npc:[535,234],mat:[500,329]},
  {time:185.0,player:[438,235],npc:[578,235],mat:[548,329]}
 ];
 const [a,b]=frames;
 const relative=f=>f.player[0]-f.npc[0];
 const spacing=Math.abs(relative(a)),displacement=relative(b)-relative(a);
 // Vary each manually read x coordinate by ±2 px, keeping same-row
 // assumption fixed. This is sensitivity, not a confidence interval.
 const ratios=[];
 for(const px of [-2,2])for(const nx of [-2,2])for(const qx of [-2,2])for(const mx of [-2,2]){
  const x=a.player[0]+px-a.npc[0]-nx,y=b.player[0]+qx-b.npc[0]-mx;
  ratios.push(Math.abs(y-x)/Math.abs(x));
 }
 const min=Math.min(...ratios),max=Math.max(...ratios);
 return {frames,frameWidth:1000,frameHeight:460,spacingPixels:spacing,relativeDisplacementPixels:displacement,ratio:Math.abs(displacement)/spacing,min,max,stepHypotheses:[1,2,3,4,5,6].filter(n=>n>=min&&n<=max),direction:'west',assumption:'Initial player–NPC separation equals one tile and both foot positions lie on the same horizontal floor row',sameRoomOnly:true,tileCount:null,tileVerified:false,routable:false};
}
// Second owner recording, 2622 x 1206 native landscape frames.
// Approximate shadow-center samples; camera motion estimated with SIFT
// floor-region matches and a projective transform (RANSAC). Values are
// destination-frame local pixels, not a single rectified coordinate system.
// The apparent one-step interpretation is conditional on the observed
// stopped sequence. No collision, room-wide tile origin, or route certified.
const anvilleNorthLoopSamples=[
 {start:2,end:4,dir:'W',delta:[-91.3,.1],fit:86,held:21,total:30},
 {start:4,end:6,dir:'W',delta:[-93.2,-.1],fit:163,held:45,total:58},
 {start:8,end:10,dir:'W',delta:[-90,0],fit:355,held:95,total:98},
 {start:10,end:12,dir:'N',delta:[5.8,-75.9],fit:84,held:23,total:42},
 {start:12,end:14,dir:'N',delta:[6.1,-76.2],fit:97,held:20,total:48},
 {start:14,end:16,dir:'N',delta:[6,-76.2],fit:119,held:33,total:51},
 {start:18,end:20,dir:'E',delta:[90,0],fit:397,held:97,total:100},
 {start:20,end:22,dir:'E',delta:[93.2,0],fit:212,held:50,total:62},
 {start:22,end:24,dir:'E',delta:[91.8,0],fit:133,held:33,total:47},
 {start:24,end:26,dir:'S',delta:[-.4,71.4],fit:147,held:41,total:47},
 {start:26,end:28,dir:'S',delta:[-.3,71.2],fit:113,held:34,total:42},
 {start:28,end:30,dir:'S',delta:[.1,71],fit:98,held:23,total:35}
];
function anvilleNorthLoop(areaId,room){
 if(areaId!==anvilleId||room!=='interior-n')return null;
 const samples=anvilleNorthLoopSamples.map(s=>({...s,delta:s.delta.slice()})),horizontal=samples.filter(s=>['W','E'].includes(s.dir)).map(s=>Math.abs(s.delta[0])),vertical=samples.filter(s=>['N','S'].includes(s.dir)).map(s=>Math.abs(s.delta[1]));
 const summarize=a=>({min:Math.min(...a),max:Math.max(...a),mean:a.reduce((x,y)=>x+y,0)/a.length});
 const directions={W:[-1,0],N:[0,-1],E:[1,0],S:[0,1]},path=[{col:0,row:0,time:2}];
 for(const s of samples){const p=path[path.length-1],[dx,dy]=directions[s.dir];path.push({col:p.col+dx,row:p.row+dy,time:s.end})}
 return {source:'Owner recording 2 · Dec 5, 2026',width:2622,height:1206,samples,horizontal:summarize(horizontal),vertical:summarize(vertical),shadowWidth:88,shadowRatio:88/summarize(horizontal).mean,path,closed:path[0].col===path[path.length-1].col&&path[0].row===path[path.length-1].row,closure:{start:0,end:30,backgroundShift:[.007,-.068],fit:151,held:43,total:43,medianResidual:.209},assumption:'Each apparent stopped displacement represents one tile; sample centers and image-plane registration remain approximate.',tileVerified:false,routable:false};
}
// Northern house: second recording, common native 2622×1206 view at 0s.
// Direct per-frame floor registration, then RANSAC candidate lattice fit.
// Manual outlines are approximate projected appearances; occlusion and
// extrapolation outside the loop prevent inferring collision or room extents.
const anvilleNorthAlignedSamples=[
 [2,0,0,1311.03,615.00,202,50,58],
 [4,-1,0,1219.63,614.96,58,18,28],
 [6,-2,0,1126.49,614.91,65,13,28],
 [10,-3,0,1036.41,614.74,59,15,29],
 [12,-3,-1,1045.96,544.61,39,8,23],
 [14,-3,-2,1055.20,478.64,34,12,23],
 [16,-3,-3,1074.63,421.83,29,7,22],
 [20,-2,-3,1141.39,415.74,29,9,20],
 [22,-1,-3,1226.28,415.12,35,8,22],
 [24,0,-3,1310.64,415.04,41,9,25],
 [26,0,-2,1310.81,477.77,59,13,27],
 [28,0,-1,1311.28,544.00,84,19,31],
 [30,0,0,1310.94,615.08,204,49,58]
];
const anvilleNorthReferencePolygons=[
 {id:'floor',label:'Visible floor extent (partly occluded)',kind:'floor',points:[[470,125],[840,125],[882,370],[428,370]]},
 {id:'rug',label:'Kitchen rug',kind:'surface',points:[[469,128],[591,128],[591,226],[466,226]]},
 {id:'kitchen',label:'Kitchen counter',kind:'furniture',points:[[469,144],[499,144],[499,180],[465,180]]},
 {id:'tv',label:'Television stand',kind:'furniture',points:[[615,143],[696,143],[696,154],[615,154]]},
 {id:'rear-storage',label:'Back shelves and drawers',kind:'furniture',points:[[760,133],[844,133],[844,150],[760,150]]},
 {id:'bed-upper',label:'Upper bed',kind:'furniture',points:[[759,180],[845,180],[849,230],[759,230]]},
 {id:'bed-lower',label:'Lower bed',kind:'furniture',points:[[765,242],[850,242],[855,295],[768,295]]},
 {id:'left-bookcase',label:'Left bookshelf',kind:'furniture',points:[[430,256],[469,256],[472,302],[432,302]]},
 {id:'bin',label:'Wastebasket',kind:'furniture',points:[[449,341],[471,341],[474,360],[445,360]]},
 {id:'plant',label:'Plant pot',kind:'furniture',points:[[835,338],[864,338],[866,356],[834,356]]},
 {id:'door-mat',label:'Doorway mat, trigger unknown',kind:'door',points:[[584,346],[726,346],[730,410],[580,410]]}
];
function anvilleNorthLattice(areaId,room){
 if(areaId!==anvilleId||room!=='interior-n')return null;
 const H=[85.02941737108513,-44.196640267560895,1311.2622229227827,-3.4970068448493383,52.83894511051157,615.3300491339759,-.006159740142016453,-.03396576307118897,1];
 const [a,b,c,d,e,f,g,h,i]=H,inv=[e*i-f*h,c*h-b*i,b*f-c*e,f*g-d*i,a*i-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d];
 const project=(m,p)=>{const [x,y]=p,z=m[6]*x+m[7]*y+m[8];return [(m[0]*x+m[1]*y+m[2])/z,(m[3]*x+m[4]*y+m[5])/z]};
 const samples=anvilleNorthAlignedSamples.map(([time,col,row,x,y,fit,held,total])=>{const q=project(H,[col,row]),residual=Math.hypot(q[0]-x,q[1]-y);return {time,col,row,registered:[x,y],fit,held,total,residual,inlier:time!==16,positionVerified:false}});
 const features=anvilleNorthReferencePolygons.map(x=>({...x,points:x.points.map(p=>project(inv,p.map(v=>v*2))),sourcePoints:x.points.map(p=>p.slice()),positionVerified:false,collision:'unknown'}));
 const npcs=[[534,177],[698,240]].map((p,i)=>({id:'npc-'+(i+1),point:project(inv,p.map(v=>v*2)),positionVerified:false}));
 // Explicit local review window, not a claim of complete floor dimensions.
 const window={minCol:-5,maxCol:5,minRow:-6,maxRow:2};
 const cells=[];
 for(let row=window.minRow;row<=window.maxRow;row++)for(let col=window.minCol;col<=window.maxCol;col++){
  const evidence=samples.filter(x=>x.col===col&&x.row===row);
  cells.push({col,row,status:evidence.some(x=>x.inlier)?'candidate-observed':evidence.length?'registration-outlier':'unobserved',terrain:'unknown',routable:false});
 }
 return {source:'Owner recording 2 · northern house · reference 0s',width:2622,height:1206,transform:H,samples,features,npcs,window,cells,fitInliers:12,maxInlierResidual:Math.max(...samples.filter(x=>x.inlier).map(x=>x.residual)),outlier:samples.find(x=>!x.inlier),heldOutLatticeResiduals:[2.55,2.03,5.82,9.16,1.98,2.67],tileVerified:false,routable:false,roomDimensions:null};
}
// Independent second pass: these samples were not used to fit the lattice.
// Match consensus thresholds are review heuristics, not proof of a game tile.
const anvilleNorthRepeatSamples=[
 [30,0,0,-.003,-.005,218,57,69],[32,0,0,-.003,-.004,218,55,70],
 [34,-1,0,-.992,-.003,72,17,34],[36,-2,0,-2.008,.001,64,20,37],
 [38,-3,0,-3.005,.006,71,16,40],[40,-3,-1,-2.994,-.998,47,11,32],
 [42,-3,-3,-3.032,-3.046,35,8,28],[44,-3,-3,-3.346,-3.153,33,5,26],
 [46,null,null,-1.664,-3.008,31,9,27],[48,0,-3,-.002,-3.005,45,11,36],
 [50,0,-2,.001,-1.986,56,17,37],[52,0,-1,.001,-1,87,24,44],
 [54,0,0,-.003,-.004,210,61,70],[56,0,2,-.010,1.994,211,53,74]
];
function anvilleNorthRepeatReview(areaId,room){
 if(areaId!==anvilleId||room!=='interior-n')return null;
 const samples=anvilleNorthRepeatSamples.map(([time,col,row,x,y,fit,held,total])=>{
  const residual=col===null?null:Math.hypot(x-col,y-row),strong=held>=10&&held/total>=.3;
  return {time,col,row,projected:[x,y],fit,held,total,residual,status:residual===null?'intermediate motion':!strong?'weak registration':residual>.1?'grid discrepancy':'candidate corroboration',tileVerified:false};
 });
 const exit=[
  {time:54,stage:'Loop start returned',projected:[-.003,-.004],stopped:true},
  {time:55,stage:'Standing before mat',projected:[-.0065,1.0296],stopped:true,staticPatches:[.971,.992,.951,.949,.982]},
  {time:56,stage:'Standing on mat',projected:[-.010,1.994],stopped:true},
  {time:57.2,stage:'Outward movement, not stopped',projected:[-.0119,2.5367],stopped:false,staticPatches:[.971,.992,.95,.949,.982]},
  {time:57.4,stage:'Character no longer visible indoors',projected:null,stopped:false},
  {time:59,stage:'Standing outside northern house',projected:null,stopped:true}
 ];
 return {source:'Owner recording 2 · 30–59s',samples,corroborated:samples.filter(s=>s.status==='candidate corroboration').length,exit:exit.map(s=>({...s,positionVerified:false})),staticPatchShift:[0,0],triggerTile:null,outsideTile:null,tileVerified:false,routable:false};
}
function anvilleNorthRepeatPanel(){
 const q=anvilleNorthRepeatReview(anvilleId,'interior-n');
 return '<section data-anville-north-repeat><h4>Independent movement and doorway review</h4><p>'+q.corroborated+' of '+q.samples.length+' later samples corroborate candidate positions under the review thresholds. Weak registrations and intermediate movement are excluded. All coordinates are conditional.</p><details><summary>Later movement samples</summary><ol>'+q.samples.map(s=>'<li>'+s.time+'s · '+s.projected.map(x=>x.toFixed(2)).join(', ')+' · '+escape(s.status)+' · '+s.held+'/'+s.total+' held-out matches</li>').join('')+'</ol></details><h4>Doorway approach and exit</h4><ol>'+q.exit.map(s=>'<li>'+s.time+'s · '+escape(s.stage)+(s.projected?' · candidate '+s.projected.map(x=>x.toFixed(2)).join(', '):'')+'</li>').join('')+'</ol><p>Five stationary patches at 55s and 57.2s match the reference at zero integer-pixel shift. The 57.2s position is in motion, not a standing tile. The exterior arrival is observed, but the trigger boundary and exterior tile are not calibrated.</p><small>Historical review only; no transition or tile is certified for routing.</small></section>';
}
// Review-only topology: use actual adjacent stopped observations, not
// adjacency of visible floor. The weak upper-left fit is never bridged.
// The earlier direct fit at 16s remains an outlier. Independently
// recover the corner using the fixed-camera east step to the known
// 20s stop and a second recorded traversal, not by rounding that fit.
function anvilleNorthCornerReview(areaId,room){
 if(areaId!==anvilleId||room!=='interior-n')return null;
 const sameCamera=[[16,17,.937],[16,18,.973],[16,20,.937],[16,42,.976],[16,43,.976],[20,44.5,.971],[20,45,.936],[42,44.5,.937]].map(([start,end,minCorrelation])=>({start,end,patchCount:20,zeroOffsetCount:20,minCorrelation,offset:[0,0]}));
 const fits=[[14,16,-3.063,27.119,121,36,54],[14,17,-2.748,28.452,126,38,52],[14,18,-2.485,29.002,133,40,53],[14,42,-7.993,29.095,113,34,55],[16,20,-.003,.003,416,107,110],[42,44.5,.013,-.003,429,109,112]].map(([start,end,x,y,fit,held,total])=>({start,end,delta:[x,y],fit,held,total}));
 const corner={col:-3,row:-3},east={col:-2,row:-3};
 return {source:'Recording 2 · dense northern interior review',resolution:[960,442],corner,east,sameCamera,fits,approximateFootX:[419,452],rawFitStillOutlier:true,
  // Two visible eastward intervals in the same static camera. The
  // preceding north move has camera displacement; preserve that as
  // a weaker candidate, not a certified grid measurement.
  intervals:[{from:{col:-3,row:-2},to:corner,start:14,end:16,confidence:'visual cardinal movement; camera shifted'},{from:corner,to:east,start:18,end:20,confidence:'fixed-camera repeated east movement'},{from:corner,to:east,start:43,end:44.5,confidence:'fixed-camera repeated east movement'}],
  tileVerified:false,routable:false};
}
function anvilleNorthTileReview(areaId,room){
 const q=anvilleNorthLattice(areaId,room),repeat=anvilleNorthRepeatReview(areaId,room);if(!q||!repeat)return null;
 const key=p=>p.col+','+p.row,vertices=new Map(),edges=new Map();
 const add=(p,source,time)=>{const k=key(p);if(!vertices.has(k))vertices.set(k,{col:p.col,row:p.row,observations:[]});const v=vertices.get(k);if(!v.observations.some(x=>x.source===source&&x.time===time))v.observations.push({source,time});return v};
 const first=q.samples.filter(s=>s.inlier),later=repeat.samples.filter(s=>s.status==='candidate corroboration');
 for(const s of first)add(s,'first-loop',s.time);
 for(const s of later)add(s,'repeat-loop',s.time);
 const beforeMat=repeat.exit.find(s=>s.time===55),onMat=repeat.exit.find(s=>s.time===56);
 const approach=[{col:0,row:0,time:54},{col:0,row:Math.round(beforeMat.projected[1]),time:55},{col:0,row:Math.round(onMat.projected[1]),time:56}];
 for(const s of approach)add(s,'door-approach',s.time);
 // Only pairs separately reviewed as one movement. Do not join across
 // missing samples, the outlier or a scene change.
 const groups=[
  {source:'first-loop',samples:first,segments:[[2,4],[4,6],[6,10],[10,12],[12,14],[20,22],[22,24],[24,26],[26,28],[28,30]]},
  {source:'repeat-loop',samples:later,segments:[[32,34],[34,36],[36,38],[38,40],[48,50],[50,52],[52,54]]},
  {source:'door-approach',samples:approach,segments:[[54,55],[55,56]]}
 ];
 for(const g of groups)for(const [start,end] of g.segments){
  const from=g.samples.find(x=>x.time===start),to=g.samples.find(x=>x.time===end);
  if(!from||!to||Math.abs(from.col-to.col)+Math.abs(from.row-to.row)!==1)throw Error('Invalid northern house review edge');
  const k=JSON.stringify([key(from),key(to)]),edge=edges.get(k)||{from:{col:from.col,row:from.row},to:{col:to.col,row:to.row},observations:[]};
  edge.observations.push({source:g.source,start,end});edges.set(k,edge);
 }
 const corner=anvilleNorthCornerReview(areaId,room);
 for(const time of [16,17,18,42,43])add(corner.corner,corner.source,time);
 for(const time of [20,44.5,45])add(corner.east,corner.source,time);
 for(const e of corner.intervals){const k=JSON.stringify([key(e.from),key(e.to)]),edge=edges.get(k)||{from:{...e.from},to:{...e.to},observations:[]};edge.observations.push({source:corner.source,start:e.start,end:e.end,confidence:e.confidence});edges.set(k,edge)}
 const inside=(p,poly)=>{let hit=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [ax,ay]=poly[i],[bx,by]=poly[j];if((ay>p[1])!==(by>p[1])&&p[0]<(bx-ax)*(p[1]-ay)/(by-ay)+ax)hit=!hit}return hit};
 const floor=q.features.find(f=>f.kind==='floor'),mat=q.features.find(f=>f.kind==='door');
 const cells=q.cells.map(c=>{
  const p=[c.col,c.row],v=vertices.get(key(c)),furniture=q.features.filter(f=>f.kind==='furniture'&&inside(p,f.points)).map(f=>f.id);
  const appearance=inside(p,mat.points)?'doorway appearance':inside(p,floor.points)?'floor appearance':'outside traced floor or occluded';
  const status=v?'candidate standing position':c.status==='registration-outlier'?'registration outlier':furniture.length?'furniture appearance':appearance;
  return {...c,status,appearance,furniture,observations:v?.observations||[],terrain:'unknown',routable:false};
 });
 return {cells,vertices:[...vertices.values()],edges:[...edges.values()],floorBoundary:floor.points.map(p=>p.slice()),matBoundary:mat.points.map(p=>p.slice()),dimensionHypothesis:{columns:9,rows:[7,8],reason:'Projected approximate side edges span about nine tile widths; the back edge is partially obscured and outside measured movement.',verified:false},triggerTile:null,tileVerified:false,routable:false};
}
function anvilleNorthCandidatePath(areaId,room,start,end){
 const q=anvilleNorthTileReview(areaId,room),key=p=>p?.col+','+p?.row;
 const valid=p=>Number.isInteger(p?.col)&&Number.isInteger(p?.row);
 if(!q||!valid(start)||!valid(end))return {status:'Unobserved endpoint',steps:[],previewOnly:true};
 const by=new Map(q.vertices.map(v=>[key(v),v])),s=key(start),t=key(end);
 if(!by.has(s)||!by.has(t))return {status:'Unobserved endpoint',steps:[],previewOnly:true};
 const adj=new Map(),prev=new Map([[s,null]]),queue=[s];
 for(const e of q.edges){const k=key(e.from);if(!adj.has(k))adj.set(k,[]);adj.get(k).push(e)}
 for(let i=0;i<queue.length;i++){
  const v=queue[i];if(v===t){const steps=[],evidence=[];for(let k=v;k!==null;){const p=by.get(k);steps.push({col:p.col,row:p.row});const e=prev.get(k);if(e)evidence.push(e.observations.map(o=>({...o})));k=e?key(e.from):null}return {status:'Recorded candidate movement preview',steps:steps.reverse(),evidence:evidence.reverse(),previewOnly:true}}
  for(const e of adj.get(v)||[]){const k=key(e.to);if(!prev.has(k)){prev.set(k,e);queue.push(k)}}
 }
 return {status:'No recorded candidate path',steps:[],previewOnly:true};
}
// Movie 1 first 105 seconds decoded at 1fps, 960x540. The first
// eight sampled views align locally to the 0s frame. Cross-recording
// automatic registration was rejected (only 5/29 held-out matches).
// Manual floor landmarks offer a candidate overlay, not world tiles.
function anvilleNorthFollowupReview(areaId,room){
 if(areaId!==anvilleId||room!=='interior-n')return null;
 const rows=[
 [0,575,273,4.087,-3.941,437,110,110],
 [6,507,273,2.124,-3.980,337,85,88],
 [9,506,245,2.156,-5.071,158,43,56],
 [12,507,255,2.164,-4.671,155,44,57],
 [15,473,274,1.123,-3.963,220,56,66],
 [18,438,274,.083,-3.984,102,31,52],
 [21,412,274,-.699,-4.000,64,21,37],
 [24,370,245,-2.089,-5.186,44,14,35]
 ];
 const samples=rows.map(([time,x,y,col,row,fit,held,total])=>{
  const nearest={col:Math.round(col),row:Math.round(row)},residual=Math.hypot(col-nearest.col,row-nearest.row);
  const accepted=held/total>=.55&&residual<=.2;
  return {time,alignedFoot:[x,y],projected:[col,row],fit,held,total,residual,candidate:accepted?nearest:null,status:accepted?'Provisional overlay candidate':'Excluded from candidate overlay',tileVerified:false};
 });
 const positions=samples.filter(s=>s.candidate).map(s=>({...s.candidate,time:s.time}));
 return {clip:'My Movie 1.mov',frameWidth:960,frameHeight:540,decodedThrough:105,referenceTime:0,sourceAnchors:[[235,461],[625,461],[279,314],[382,314]],targetAnchors:[[429,370],[883,370],[467,221],[592,221]],targetSpace:'Recording 2 reference at half native resolution',matChecks:[{source:[370,438],target:[583,346],residual:2.3681},{source:[493,438],target:[728,346],residual:1.7659}],autoMatch:{held:5,total:29,accepted:false},samples,positions,interactions:[{id:'left-bookcase',times:[63,69],text:'Goods are arranged on the shelves in a very orderly fashion.',positionVerified:false,collision:'unknown'}],edges:[],tileVerified:false,routable:false};
}
function anvilleNorthTileReviewPanel(route,state){
 const q=anvilleNorthTileReview(anvilleId,'interior-n'),p=anvilleNorthCandidatePath(anvilleId,'interior-n',{col:0,row:-3},{col:0,row:2}),scale=24,xy=v=>[(v.col+5.5)*scale+8,(v.row+6.5)*scale+8],colors={'candidate standing position':'#397d9c','registration outlier':'#b58440','furniture appearance':'#63717c','floor appearance':'#a28f6f','doorway appearance':'#cbb99b','outside traced floor or occluded':'#26343d'};
 const preview=anvilleExteriorPreview(anvilleId,route,state,true,true);
 const cells=q.cells.map(v=>{const [x,y]=xy({col:v.col-.5,row:v.row-.5}),pick=preview.points?.find(p=>p.plane==='north-interior'&&p.col===v.col&&p.row===v.row);return '<rect data-anville-tile-review="'+escape(v.status)+'"'+(pick?' data-anville-preview-action="pick" data-anville-preview-value="'+escape(pick.key)+'" style="cursor:pointer"':'')+' x="'+x+'" y="'+y+'" width="'+scale+'" height="'+scale+'" fill="'+colors[v.status]+'" stroke="#75838a" stroke-width=".6"><title>'+escape(v.col+', '+v.row+' · '+v.status)+'</title></rect>'}).join('');
 const lines=q.edges.map(e=>{const [x,y]=xy(e.from),[u,v]=xy(e.to);return '<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="#92c5dd" stroke-width="1.5" stroke-dasharray="3 2" pointer-events="none"/>'}).join('');
 const path=p.steps.map(s=>xy(s).join(',')).join(' ');
 const selectedPaths=anvillePreviewHighlightSvg(preview,state,'north-interior',xy,'data-anville-interior-preview-line');
 const pins=[['S',preview.start],['D',preview.end]].filter(p=>p[1]?.plane==='north-interior').map(([label,p])=>{const [x,y]=xy(p);return '<g pointer-events="none"><circle cx="'+x+'" cy="'+y+'" r="8" fill="#203b4d" stroke="#fff"/><text x="'+x+'" y="'+(y+3)+'" fill="#fff" text-anchor="middle" font-size="9">'+label+'</text></g>'}).join('');
 const follow=anvilleNorthFollowupReview(anvilleId,'interior-n'),overlay=follow.positions.map(s=>{const [x,y]=xy(s);return '<circle data-anville-followup-candidate cx="'+x+'" cy="'+y+'" r="6" fill="none" stroke="#a9e5a5" stroke-width="2" pointer-events="none"><title>Movie 1 '+s.time+'s · provisional position</title></circle>'}).join('');
 return '<section data-anville-north-tile-review><h4>Northern house — evidence-only tile review</h4><p>'+q.vertices.length+' distinct candidate standing positions; '+q.edges.length+' recorded directed edges. Approximate floor width suggests nine columns; seven or eight rows are possible, not established. All unvisited cells and furniture collisions remain unknown.</p><svg role="img" aria-label="Candidate floor cells and recorded movement connections; not verified navigation" viewBox="0 0 280 232" style="display:block;width:100%;max-width:400px;background:#26343d;margin:auto">'+cells+lines+'<polyline points="'+path+'" fill="none" stroke="#fff" stroke-width="2.5" pointer-events="none"/>'+overlay+selectedPaths+pins+'</svg>'+anvillePreviewControls(preview,state,'interior-n')+'<p>Green rings: five additional provisional positions from Movie 1, aligned using four manual floor landmarks; independent mat check discrepancy up to 2.37 pixels at the older half-resolution reference. No new edges or collision data. Left bookshelf interaction observed at 63s and 69s: '+escape(follow.interactions[0].text)+'</p><p>Blue: recorded candidate standing position. Grey: furniture appearance, not blocked terrain. Amber: unreliable sample. White line: recorded candidate approach from the northern side to the doorway mat ('+Math.max(0,p.steps.length-1)+' movements), not the exit transition. No reverse edges inferred.</p><small>Review-only map. Exact floor extents, collision and transition trigger are not certified; production routing remains disabled.</small></section>';
}
function anvilleNorthLatticePanel(landmarks){
 const q=anvilleNorthLattice(anvilleId,'interior-n'),scale=28,xy=p=>[(p[0]+5.5)*scale+8,(p[1]+6.5)*scale+8],points=p=>p.map(v=>xy(v).join(',')).join(' ');
 const colors={floor:'#b2a17d',surface:'#938e7f',furniture:'#6c7987',door:'#d6c5a3'};
 const features=q.features.map(f=>'<polygon data-anville-lattice-feature="'+escape(f.id)+'" points="'+points(f.points)+'" fill="'+colors[f.kind]+'" stroke="#35434a" stroke-width="1"><title>'+escape(f.label)+'</title></polygon>').join('');
 const grid=q.cells.map(c=>{const [x,y]=xy([c.col-.5,c.row-.5]);return '<rect data-anville-lattice-cell="'+c.status+'" x="'+x+'" y="'+y+'" width="'+scale+'" height="'+scale+'" fill="none" stroke="#e7e8e2" stroke-opacity=".36" stroke-width=".65"/>'}).join('');
 const marks=q.cells.filter(c=>c.status!=='unobserved').map(c=>{const [x,y]=xy([c.col,c.row]);return '<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="'+(c.status==='registration-outlier'?'#f5b654':'#77d5ff')+'" stroke="#26343d"/>'}).join('');
 const npc=landmarks?q.npcs.map((p,i)=>{const [x,y]=xy(p.point);return '<g><circle cx="'+x+'" cy="'+y+'" r="4" fill="#c8944c" stroke="#fff"/><text x="'+x+'" y="'+(y-6)+'" text-anchor="middle" font-size="8" fill="white">NPC '+(i+1)+'</text></g>'}).join(''):'';
 return '<section data-anville-north-lattice><h4>Northern house — aligned candidate floor map</h4><p>Original floor and furniture outlines projected into the candidate movement lattice. 12 of 13 stopped-position samples fit; maximum inlier residual '+q.maxInlierResidual.toFixed(2)+' px. The 16s sample differs by '+q.outlier.residual.toFixed(2)+' px and remains flagged. The outlines outside the measured loop are extrapolated.</p><svg role="img" aria-label="Candidate northern house floor lattice with approximate furniture, observed positions and one uncertain sample" viewBox="0 0 324 268" style="display:block;width:100%;max-width:440px;background:#26343d;margin:auto">'+features+grid+marks+npc+'</svg><p>Blue: candidate observed position · Amber: registration outlier. Furniture, floor edges, mat and NPC locations are approximate visual outlines. Grid lines show a local review window, not verified room dimensions. All terrain stays unknown and routing disabled.</p></section>';
}
function anvilleNorthLoopPanel(){
 const q=anvilleNorthLoop(anvilleId,'interior-n'),pt=p=>[(p.col+3)*34+23,(p.row+3)*34+23],lines=q.path.map(p=>pt(p).join(',')).join(' '),dots=q.path.slice(0,-1).map((p,i)=>{const [x,y]=pt(p);return '<circle cx="'+x+'" cy="'+y+'" r="4" fill="#93d9ff"/><text x="'+(x+7)+'" y="'+(y-5)+'" font-size="8" fill="white">'+i+'</text>'}).join('');
 const grid=Array.from({length:16},(_,i)=>'<rect x="'+(6+i%4*34)+'" y="'+(6+Math.floor(i/4)*34)+'" width="34" height="34" fill="#32414c" stroke="#657986"/>').join('');
 return '<section data-anville-north-loop><h4>Recorded northern house movement loop — candidate grid</h4><p>12 apparent single steps (3 west, north, east and south). Registered local horizontal spacing '+q.horizontal.min.toFixed(1)+'–'+q.horizontal.max.toFixed(1)+' px; vertical '+q.vertical.min.toFixed(1)+'–'+q.vertical.max.toFixed(1)+' px. Shadow width ≈'+q.shadowWidth+' px ('+(100*q.shadowRatio).toFixed(1)+'% of mean horizontal spacing).</p><svg role="img" aria-label="Conditional three-by-three movement loop, not a complete room map" viewBox="0 0 148 148" style="display:block;width:100%;max-width:300px;margin:auto;background:#26343d">'+grid+'<polyline points="'+lines+'" fill="none" stroke="#93d9ff" stroke-width="3"/>'+dots+'</svg><p>Independent 0–30s static-background fit: '+q.closure.held+' of '+q.closure.total+' held-out matches within 2.5 px; near-zero apparent background shift at the original shadow center. This supports a closed loop, not a room-wide grid or authenticated step count.</p><small>Source-frame pixel values are local and perspective-dependent. Center sampling, matching errors and occlusion remain limitations; unobserved cells and all edges remain unavailable for production routing.</small></section>';
}
function anvilleNorthMovementPanel(landmarks){
 const q=anvilleNorthMovement(anvilleId,'interior-n'),[a,b]=q.frames;
 return '<section data-anville-north-motion><h4>Independent northern house movement review</h4><p>184.1–185.0s · NPC-relative leftward movement: '+Math.abs(q.relativeDisplacementPixels)+' resized-frame pixels; initial interaction spacing: '+q.spacingPixels+' px. Ratio '+q.ratio.toFixed(2)+'; illustrative ±2 px point sensitivity '+q.min.toFixed(2)+'–'+q.max.toFixed(2)+'.</p>'+(landmarks?'<svg role="img" aria-label="Relative horizontal positions from two frames, not tiles" viewBox="0 0 180 44" style="width:100%;max-width:360px;background:#26343d"><path d="M20 22H160" stroke="#8699a6"/><circle cx="160" cy="22" r="4" fill="#ffdd9f"/><circle cx="125" cy="22" r="4" fill="#93d9ff"/><circle cx="20" cy="22" r="4" fill="#93d9ff"/><path d="M125 22H20" stroke="#93d9ff" stroke-dasharray="4 3"/><g fill="white" font-size="6"><text x="160" y="13" text-anchor="middle">NPC</text><text x="125" y="35" text-anchor="middle">Start</text><text x="20" y="35" text-anchor="middle">End</text></g></svg>':'')+'<p>Conditional integer step hypothesis: '+q.stepHypotheses.join(', ')+'. '+escape(q.assumption)+'. The movement was not independently counted tile by tile; this is not a verified grid or route. Do not transfer this spacing to other rooms without calibration.</p></section>';
}
// Owner recording, northern house exit, 1000×460 resized frames at 5 fps.
// Three independent static patches matched at zero integer-pixel shift.
// Approximate visual foot centers; animation and perspective are unresolved.
function anvilleNorthExitTrace(areaId,room){
 if(areaId!==anvilleId||room!=='interior-n')return null;
 const samples=[
  {time:190.8,foot:[500,237]},
  {time:191.0,foot:[500,258]},
  {time:191.2,foot:[500,280]},
  {time:191.4,foot:[500,299]}
 ];
 const checks=[
  {label:'Kitchen and wall',rect:[330,85,90,95]},
  {label:'Beds and floor',rect:[570,125,90,100]},
  {label:'Floor beside doorway',rect:[430,264,38,35]}
 ].map(x=>({...x,shifts:[[0,0],[0,0],[0,0],[0,0]],minCorrelationRounded:1}));
 const floor=[[365,95],[635,95],[674,282],[326,282]];
 const furniture=[
  {label:'Kitchen',rect:[351,103,92,65]},
  {label:'TV',rect:[461,77,78,31]},
  {label:'Shelves',rect:[545,76,70,29]},
  {label:'Upper bed',rect:[577,135,69,38]},
  {label:'Lower bed',rect:[582,184,70,42]},
  {label:'Cabinet',rect:[333,168,31,57]},
  {label:'Bin',rect:[335,244,29,30]},
  {label:'Plant',rect:[626,212,48,52]}
 ];
 return {frameWidth:1000,frameHeight:460,samples,checks,floor,furniture,doorway:[445,266,110,46],direction:'south',relativeDisplacementPixels:samples[3].foot[1]-samples[0].foot[1],coordinateSpace:'fixed resized source-frame pixels',tileCount:null,tileVerified:false,routable:false};
}
function anvilleNorthExitPanel(landmarks){
 const q=anvilleNorthExitTrace(anvilleId,'interior-n');
 const rect=(p,fill)=>'<rect x="'+p[0]+'" y="'+p[1]+'" width="'+p[2]+'" height="'+p[3]+'" fill="'+fill+'" stroke="#34414a"/>';
 const boxes=q.furniture.map(f=>'<g data-anville-north-feature><title>'+escape(f.label)+'</title>'+rect(f.rect,'#788a97')+'</g>').join('');
 const trace='<polyline points="'+q.samples.map(s=>s.foot.join(',')).join(' ')+'" fill="none" stroke="#93d9ff" stroke-width="4" stroke-dasharray="6 4"/>'+q.samples.map(s=>'<circle data-anville-north-exit-sample cx="'+s.foot[0]+'" cy="'+s.foot[1]+'" r="4" fill="#93d9ff" stroke="#26343d"><title>'+s.time.toFixed(1)+'s</title></circle>').join('');
 return '<section data-anville-north-exit><h4>Stationary-camera doorway approach</h4><svg role="img" aria-label="Northern house recorded exit corridor in source-frame coordinates, not game tiles" viewBox="310 65 380 260" style="display:block;width:100%;max-width:420px;margin:auto;background:#26343d"><polygon points="'+q.floor.map(p=>p.join(',')).join(' ')+'" fill="#b19b78" stroke="#647782"/>'+boxes+rect(q.doorway,'#d9cdb3')+(landmarks?trace:'')+'</svg><p>Four samples, 190.8–191.4s: approximately '+q.relativeDisplacementPixels+' pixels south toward and onto the doorway mat. Three static room patches registered at zero integer-pixel shift (correlation 1.000 rounded). These are visual foot positions during continuous movement, not independently counted tile stops.</p><small>No tile grid or interaction coordinates generated; the exact doorway trigger and landing remain uncalibrated.</small></section>';
}
// Original recording, resized 1000x460; manual floor and mat landmarks.
function anvilleSouthwestReview(areaId,room){
 if(areaId!==anvilleId||room!=='interior-sw')return null;
 const frames=[
  {time:128,corners:[[397,103],[674,103],[720,294],[369,294]],mat:[[489,276],[600,276]],foot:[471,237],npcs:[[507,190],[570,168]]},
  {time:132,corners:[[346,158],[650,158],[696,388],[304,388]],mat:[[436,364],[563,364]],foot:[500,234],npcs:[[462,295],[535,234]]},
  {time:138,corners:[[355,96],[632,96],[674,282],[326,282]],mat:[[444,263],[556,263]],foot:[500,235],npcs:[[465,235],[532,158]]}
 ];
 const project=(f,[x,y])=>{const [tl,tr,br,bl]=f.corners,t=(y-tl[1])/(bl[1]-tl[1]),w0=tr[0]-tl[0],w1=br[0]-bl[0],w=w0+(w1-w0)*t,left=tl[0]+(bl[0]-tl[0])*t;return [(x-left)/w,t*w1/w]};
 const ref=frames[0],mat=ref.mat.map(p=>project(ref,p));
 const samples=frames.map(f=>({...f,position:project(f,f.foot),npcPositions:f.npcs.map(p=>project(f,p)),matDiscrepancies:f.mat.map((p,i)=>{const q=project(f,p);return Math.hypot(q[0]-mat[i][0],q[1]-mat[i][1])}),positionVerified:false}));
 const features=[
 ['kitchen-rug',397,103,486,179],['tv',499,116,573,128],['storage',618,113,680,124],['upper-bed',616,144,691,185],['lower-bed',626,191,699,237],['bookcase',370,194,400,254],['bin',380,261,410,285],['plant',683,260,714,287],['mat',489,276,600,318]
 ].map(([id,x,y,u,v])=>({id,points:[[x,y],[u,y],[u,v],[x,v]].map(p=>project(ref,p)),collision:'unknown',positionVerified:false}));
 return {samples,features,referenceTime:128,coordinateSpace:'normalized local floor appearance',maxMatDiscrepancy:Math.max(...samples.slice(1).flatMap(f=>f.matDiscrepancies)),heldOutCount:4,doorway:{entryWindow:[124,128],exitWindow:[138,140],exteriorTime:140,interiorTrigger:null,exteriorTile:null},roomDimensions:null,tileVerified:false,routable:false};
}
// Movie 1 late survey: nominal sampled times, 640x360. Automatic
// registrations with weak consensus or wrong floor appearance excluded.
// Separate room-local reference pixels, not a common tile coordinate system.
function anvilleSouthernRoomFollowup(areaId,room){
 if(areaId!==anvilleId||!['interior-sw','interior-se'].includes(room))return null;
 if(room==='interior-sw'){
  const samples=[[117,320,220,269,68,68],[120,387,199,74,23,42],[144,273,200,86,25,43],[150,320,220,228,57,58]].map(([time,x,y,fit,held,total])=>({time,point:[x,y],fit,held,total,positionVerified:false}));
  const excluded=[[123,16,38],[126,12,30],[129,10,27],[132,10,29],[135,11,30],[138,12,34],[141,15,38]].map(([time,held,total])=>({time,held,total,reason:'Weak or geometrically inconsistent registration'}));
  return {room,clip:'My Movie 1.mov',referenceTime:117,frameWidth:640,frameHeight:360,viewBox:[180,80,260,160],floor:[[225,96],[414,96],[431,214],[209,214]],mat:[[284,203],[356,203],[356,231],[284,231]],samples,excluded,doorwayReturn:[117,150],additionalVisits:[{window:[144,147],stage:'Exterior exit observed'},{window:[147,150],stage:'Re-entry observed'},{window:[173,178],stage:'Exterior exit observed'}],edges:[],tileVerified:false,routable:false};
 }
 const rows=[
  [188,[[201,140],[263,140],[403,213],[181,213]],[[256,203],[327,203]],[348,200],[348,200],[0,0]],
  [203,[[179,218],[255,218],[420,322],[151,322]],[[244,305],[328,305]],[338,174],[328.789,109.618],[2.343,2.156]],
  [218,[[196,171],[263,171],[414,257],[175,257]],[[255,245],[332,245]],[319,183],[314.812,150.153],[.686,.274]],
  [233,[[248,140],[309,140],[460,213],[238,213]],[[313,203],[384,203]],[302,182],[249.579,182.290],[1.501,1.658]]
 ];
 const samples=rows.map(([time,anchors,mat,foot,point,checks])=>({time,anchors,mat,foot,point,checks,positionVerified:false}));
 return {room,clip:'My Movie 1.mov',referenceTime:188,frameWidth:640,frameHeight:360,viewBox:[170,80,250,160],floor:[[201,96],[387,96],[403,213],[181,213]],mat:[[256,203],[327,203],[327,231],[256,231]],samples,excluded:[[193,11,41],[198,13,31],[203,12,29],[208,11,27],[213,11,36],[218,14,41],[223,9,28],[228,14,36],[233,12,36]].map(([time,held,total])=>({time,held,total,reason:'Automatic fit not accepted; manual fit used for selected views'})),maxMatDiscrepancy:Math.max(...samples.flatMap(s=>s.checks)),additionalVisits:[{window:[178,188],stage:'Approach and indoor arrival observed'},{window:[233,238],stage:'Exterior exit observed'},{window:[238,248],stage:'Transition and exterior return observed'}],edges:[],tileVerified:false,routable:false};
}
// Movie 1, reopened 2fps and 10fps. Static-camera registrations and
// manually located foot midpoints; do not bridge weak camera-shift fits.
function anvilleSouthernInteriorMovement(areaId,route,room){
 if(areaId!==anvilleId||route?.id!==anvilleId||!['interior-sw','interior-se'].includes(room))return null;
 const sw=room==='interior-sw',prefix=sw?'southwest':'southeast';
 const read=rows=>rows.map(([start,end,dx,dy,cx,cy,held,total])=>({start,end,footDelta:[dx,dy],cameraDelta:[cx,cy],held,total,stationaryCamera:Math.hypot(cx,cy)<.1&&held/total>=.85}));
 const mat=read(sw?[[117,118,-.030,-.073,-.024,-.054,70,72],[118,119,-.077,-29.986,-.077,.014,64,66]]:[[187,187.5,-.023,-.025,-.024,-.026,71,71],[187.5,188.5,.015,-29.963,.015,.037,67,70],[188.5,189,.008,-.024,.008,-.024,72,73]]);
 const east=read(sw?[[121.2,121.3,.025,.005,.022,.007,84,87],[121.3,121.4,-.010,-.016,-.015,-.026,88,89],[121.3,121.8,-.981,-24.013,.006,-.022,80,82],[121.8,123.1,-33.994,.004,.011,.003,80,82],[123.1,123.2,0,-.001,.002,-.005,91,93]]:[[190.7,190.8,.010,-.002,.004,-.004,92,93],[190.8,191.4,-1.007,-23.994,-.013,.003,76,78],[191.4,193.1,-.005,.002,-.005,-.001,72,75],[193.1,193.6,.012,.019,.015,.023,77,82],[193.6,194.1,-33.991,-.007,.010,-.008,97,98]]);
 const point=(col,row,times)=>({col,row,times,tileVerified:false}),edge=(a,b,e)=>({from:a,to:b,start:e.start,end:e.end,observations:[{source:'My Movie 1.mov',start:e.start,end:e.end,held:e.held,total:e.total,footDelta:e.footDelta,cameraDelta:e.cameraDelta}],routable:false});
 const origin={col:0,row:0},north={col:0,row:-1},west={col:-1,row:-1};
 const maps=[
 {id:prefix+'-interior-mat',label:'Entrance mat reference',positions:[point(0,0,sw?[117,118]:[187,187.5]),point(0,-1,sw?[119,119.3]:[188.5,189])],edges:[edge(origin,north,mat[1])],observations:mat},
 {id:prefix+'-interior-east',label:'Right-side floor reference',positions:[point(0,0,sw?[121.2,121.3,121.4]:[190.7,190.8]),point(0,-1,sw?[121.8]:[191.4,193.1,193.6]),point(-1,-1,sw?[123.1,123.2]:[194.1])],edges:[edge(origin,north,east[sw?2:1]),...(!sw?[edge(north,west,east[4])]:[])],observations:east}
 ];
 const weakJoin=read(sw?[[119.3,121.3,92.736,-2.224,31.498,-2.570,26,45]]:[[188.8,190.8,102.347,-.646,38.727,-1.885,24,44]])[0];
 return {room,source:'My Movie 1.mov',resolution:[960,442],footPickingTolerancePx:3,maps,weakJoin:{...weakJoin,accepted:false,reason:'Camera shifted; low held-out agreement; do not infer intermediate tiles'},excluded:sw?[{start:121.8,end:123.1,reason:'Eastward detour behind plant before returning west; net displacement is not direct edge'}]:[],positions:maps.reduce((n,m)=>n+m.positions.length,0),directedEdges:maps.reduce((n,m)=>n+m.edges.length,0),globalJoinVerified:false,collision:'unknown',tileVerified:false,routable:false};
}
// Movie 1 10fps: track floor and mat features at the same height
// during the horizontal pan. Foot positions are manually estimated.
function anvilleSouthernInteriorJoin(areaId,route,room){
 const q=anvilleSouthernInteriorMovement(areaId,route,room);if(!q)return null;
 const sw=room==='interior-sw',ref=sw?119.3:188.8;
 const samples=(sw?[[119.3,480,0,0,0],[119.9,480,-35,-36,-35],[120.4,507,-41,-42,-42],[121.3,542,-41,-42,-42]]:[[188.8,480,0,0,0],[189.8,480,-34,-36,-35],[190.3,507,-41,-42,-42],[190.8,542,-41,-42,-42]]).map(([time,footX,nearFootShift,leftMatShift,rightMatShift],col)=>({time,footX,nearFootShift,matShifts:[leftMatShift,rightMatShift],projectedX:footX-nearFootShift,expectedCol:col,displacement:footX-nearFootShift-480,tileVerified:false}));
 const map=new Map(),edges=[],add=(col,row,times)=>{const k=col+','+row,v=map.get(k)||{col,row,times:[],tileVerified:false};v.times=[...new Set([...v.times,...times])].sort((a,b)=>a-b);map.set(k,v)};
 for(const [i,m] of q.maps.entries()){
  const dx=i?3:0,dy=i?-1:0;
  for(const p of m.positions)add(p.col+dx,p.row+dy,p.times);
  for(const e of m.edges)edges.push({...e,from:{col:e.from.col+dx,row:e.from.row+dy},to:{col:e.to.col+dx,row:e.to.row+dy}});
 }
 for(const p of samples)add(p.expectedCol,-1,[p.time]);
 for(let i=1;i<samples.length;i++)edges.push({from:{col:i-1,row:-1},to:{col:i,row:-1},start:samples[i-1].time,end:samples[i].time,observations:[{source:q.source,start:samples[i-1].time,end:samples[i].time,confidence:'floor-patch compensated horizontal movement; manual foot estimate'}],routable:false});
 const stepWidths=samples.slice(1).map((p,i)=>p.projectedX-samples[i].projectedX);
 return {room,source:q.source,referenceTime:ref,samples,stepWidths,translation:{col:3,row:-1},positions:[...map.values()],edges,localJoinCandidate:stepWidths.every(x=>x>=30&&x<=39),globalJoinVerified:false,collision:'unknown',routable:false,tileVerified:false};
}
function anvilleSouthernInteriorJoinPanel(route,room){
 const q=anvilleSouthernInteriorJoin(anvilleId,route,room);if(!q)return '';
 const xy=p=>[28+32*p.col,92+32*p.row];
 const cells=q.positions.map(p=>{const [x,y]=xy(p);return '<rect x="'+(x-15)+'" y="'+(y-15)+'" width="30" height="30" fill="#79c89b" fill-opacity=".5" stroke="#9eb4a8"><title>'+p.col+','+p.row+'</title></rect>'}).join('');
 const lines=q.edges.map(e=>{const [x,y]=xy(e.from),[u,v]=xy(e.to);return '<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="#ffdb77" stroke-width="2.5" fill="none"/>'}).join('');
 return '<section data-anville-southern-interior-join="'+escape(room)+'"><h4>Connected local floor candidate</h4><svg role="img" aria-label="Mat-aligned candidate standing positions and observed walking intervals" viewBox="0 0 150 115" style="display:block;width:100%;max-width:260px;background:#26343d;margin:auto">'+cells+lines+'</svg><p>'+q.positions.length+' standing candidates · '+q.edges.length+' directed intervals. Three eastward steps from mat-side floor to right-side reference, estimated '+q.stepWidths.join(', ')+'px after camera compensation. Local alignment only; no collision or town-grid certification.</p></section>';
}
function anvilleSouthernInteriorMovementPanel(route,room){
 const q=anvilleSouthernInteriorMovement(anvilleId,route,room);if(!q)return '';
 return '<section data-anville-southern-interior-movement="'+escape(room)+'"><h4>Southern interior — stopped movement candidates</h4><p>'+q.positions+' local standing candidates across two independent references; '+q.directedEdges+' directed movement intervals. Exact shared origin is unresolved.</p><div class="flex">'+q.maps.map(m=>{
  const xy=p=>[65+32*p.col,58+32*p.row],lines=m.edges.map(e=>{const [x,y]=xy(e.from),[u,v]=xy(e.to);return '<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="#e7c779" stroke-width="3" marker-end="url(#'+escape(m.id)+'-arrow)" fill="none"/>'}).join(''),points=m.positions.map(p=>{const [x,y]=xy(p);return '<circle cx="'+x+'" cy="'+y+'" r="5" fill="#79c89b"><title>'+p.times.join('/')+'s</title></circle>'}).join('');
  return '<div><b>'+escape(m.label)+'</b><svg role="img" aria-label="'+escape(m.label)+' candidate movement diagram" viewBox="0 0 100 82" style="display:block;width:100%;max-width:150px;background:#26343d"><defs><marker id="'+escape(m.id)+'-arrow" markerWidth="4" markerHeight="4" refX="3" refY="2" orient="auto"><path d="M0 0L4 2L0 4Z" fill="#e7c779"/></marker></defs>'+lines+points+'</svg></div>'
 }).join('')+'</div><p>Mat-to-floor northward movement and right-side northward movement observed with stationary camera. '+(q.excluded.length?'The westward net displacement includes a detour, so no direct west edge is inferred.':'A separate westward step on the right-side floor is observed.')+' Weak long-baseline fit is retained but not used to connect the local grids.</p><small>Manually estimated foot points; no collision or verified routing.</small></section>';
}
function anvilleSouthernRoomFollowupPanel(room){
 const q=anvilleSouthernRoomFollowup(anvilleId,room);if(!q)return '';
 const pts=p=>p.map(v=>v.join(',')).join(' '),dots=q.samples.map(s=>'<g><circle cx="'+s.point[0]+'" cy="'+s.point[1]+'" r="3" fill="#77d5ff"><title>'+s.time+'s</title></circle><text x="'+(s.point[0]+5)+'" y="'+(s.point[1]-5)+'" fill="white" font-size="7">'+s.time+'s</text></g>').join('');
 return '<section data-anville-southern-room-followup="'+room+'"><h4>Additional recorded room coverage</h4><svg role="img" aria-label="Four locally aligned movement samples, not a tile grid" viewBox="'+q.viewBox.join(' ')+'" style="display:block;width:100%;max-width:360px;background:#26343d;margin:auto"><polygon points="'+pts(q.floor)+'" fill="#a89170"/><polygon points="'+pts(q.mat)+'" fill="#d9cdb3"/>'+dots+'</svg><p>Four retained observations in Movie 1. '+(room==='interior-se'?'Manual floor anchors; six separate mat checks have maximum discrepancy '+q.maxMatDiscrepancy.toFixed(2)+' resized pixels.':'Two matching doorway views (117s and 150s); weak automatic fits excluded.')+' No stopped-tile count or edges inferred.</p><small>Approximate reference-frame geometry; collision and exact room origin unresolved.</small></section>';
}
function anvilleSouthwestPanel(landmarks){
 const q=anvilleSouthwestReview(anvilleId,'interior-sw'),xy=p=>[20+230*p[0],20+230*p[1]],pts=p=>p.map(v=>xy(v).join(',')).join(' ');
 const features=q.features.map(f=>'<polygon points="'+pts(f.points)+'" fill="'+(f.id==='mat'?'#d9cdb3':'#788895')+'" stroke="#34414a"><title>'+escape(f.id)+'</title></polygon>').join('');
 const samples=q.samples.map(s=>{const [x,y]=xy(s.position);return '<g><circle cx="'+x+'" cy="'+y+'" r="4" fill="#77d5ff"/><text x="'+(x+6)+'" y="'+(y-6)+'" font-size="9" fill="white">'+s.time+'s</text></g>'}).join('');
 const npcs=landmarks?q.samples[0].npcPositions.map(p=>{const [x,y]=xy(p);return '<circle cx="'+x+'" cy="'+y+'" r="4" fill="#e4b56a"><title>NPC position at 128s</title></circle>'}).join(''):'';
 return '<section data-anville-southwest-review><h4>Southwestern house — registered floor appearance</h4><p>Three room views (128s, 132s, 138s); four additional mat comparisons have maximum discrepancy '+(100*q.maxMatDiscrepancy).toFixed(2)+'% of normalized floor dimensions. Manual landmark fit, not a tile accuracy bound.</p><svg role="img" aria-label="Rectified southwestern house features and sampled positions, not a tile map" viewBox="0 0 270 295" style="display:block;width:100%;max-width:380px;background:#26343d;margin:auto"><rect x="20" y="20" width="230" height="230" fill="#b19b78"/>'+features+samples+npcs+'</svg><p>Blue: player samples. Amber: NPCs at 128s only; NPCs move. No trade availability or tile path inferred.</p><small>Room dimensions, collision and doorway trigger remain unknown; routing disabled.</small></section>';
}
// Reuse the independently measured room drawings instead of assigning
// one generic furniture layout to every house. Normalize for display only.
function anvilleRoomDrawing(room){
 let features=[],npcs=[],source='';
 if(room==='interior-n'){
  features=anvilleNorthReferencePolygons.map(f=>({...f,points:f.points.map(p=>p.slice())}));
  npcs=[[534,177],[698,240]];source='Northern house reference view';
 }else if(room==='interior-sw'){
  const q=anvilleSouthwestReview(anvilleId,room);
  features=[{id:'floor',label:'Floor',kind:'floor',points:[[0,0],[1,0],[1,1],[0,1]]},...q.features.map(f=>({...f,label:f.id.replaceAll('-',' '),kind:f.id==='mat'?'door':f.id==='kitchen-rug'?'surface':'furniture'}))];
  npcs=q.samples[0].npcPositions;source='Southwestern house recorded floor survey';
 }else if(room==='interior-se'){
  // Movie 8, 3s, full stationary room view resized to 960x540.
  // Independent visual outlines in the same frame; do not mix with
  // the older corridor registration. Green-capped NPC moves, so the
  // displayed point is an observation, not a fixed interaction tile.
  const rect=(id,label,kind,x,y,w,h)=>({id,label,kind,points:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
  features=[
   {id:'floor',label:'Floor',kind:'floor',points:[[345,139],[616,139],[647,320],[313,320]]},
   {id:'rear-wall',label:'Rear wall',kind:'wall',points:[[333,67],[627,67],[616,139],[345,139]]},
   {id:'left-wall',label:'Left wall',kind:'wall',points:[[333,67],[345,139],[313,320],[285,250]]},
   {id:'right-wall',label:'Right wall',kind:'wall',points:[[627,67],[675,250],[647,320],[616,139]]},
   {id:'rug',label:'Kitchen rug',kind:'surface',points:[[345,141],[432,141],[428,211],[337,211]]},
   {id:'kitchen',label:'Kitchen counter',kind:'furniture',points:[[340,145],[365,145],[365,132],[391,132],[391,161],[367,161],[367,180],[340,180]]},
   rect('tv','TV','furniture',443,121,74,42),
   rect('shelves','Rear cabinet and shelves','furniture',556,103,61,55),
   {id:'bed-n',label:'Upper bed',kind:'furniture',points:[[556,177],[614,177],[619,216],[559,216]]},
   {id:'bed-s',label:'Lower bed',kind:'furniture',points:[[560,222],[620,222],[625,266],[563,266]]},
   {id:'cabinet',label:'Left bookcase',kind:'furniture',points:[[318,194],[339,194],[344,245],[330,280],[311,268]]},
   rect('bin','Wastebasket','furniture',325,282,24,27),
   rect('plant','Plant pot','furniture',611,253,35,57),
   rect('mat','Doorway mat','door',427,303,107,45)
  ];
  npcs=[[511,223]];
  source='Movie 8 · 3s full southeastern room view';
 }else return null;
 const all=features.flatMap(f=>f.points),minX=Math.min(...all.map(p=>p[0])),maxX=Math.max(...all.map(p=>p[0])),minY=Math.min(...all.map(p=>p[1])),maxY=Math.max(...all.map(p=>p[1]));
 const scale=88/Math.max(maxX-minX,maxY-minY),ox=(100-(maxX-minX)*scale)/2,oy=(100-(maxY-minY)*scale)/2;
 const xy=([x,y])=>[ox+(x-minX)*scale,oy+(y-minY)*scale];
 return {room,source,features:features.map(f=>({...f,points:f.points.map(xy),appearance:f.kind==='floor'?'open-surface':f.kind==='door'?'entrance':f.id==='kitchen-rug'?'unreviewed':f.kind==='surface'?'open-surface':'obstacle-outline',collision:'unknown',positionVerified:false})),npcs:npcs.map(xy),routable:false};
}
// Room artwork is presentation only. Clip each decoration to the
// corresponding surveyed feature; the terrain compiler never reads it.
// Shared original map artwork, independent of area IDs and navigation.
function mapInteriorArtwork(drawing,prefix='map-room',anvilleMarkup=false){
 if(!/^[a-z][a-z0-9-]*$/.test(prefix))throw new Error('Invalid artwork namespace');
 const patterns=[
  ['floor',8,3.5,'#d7b98b','<path d="M0 0H8 M0 3.5H8 M4 0V3.5" stroke="#b39065" stroke-width=".28"/><path d="M0 .7H8" stroke="#ead1a5" stroke-width=".24"/>'],
  ['rug',4,4,'#81aa87','<path d="M0 2L2 0 4 2 2 4Z" fill="#a9c2a0" opacity=".45"/>'],
  ['wall',6,8,'#e0ddc6','<path d="M0 0V8 M3 0V8" stroke="#c7c5b0" stroke-width=".35"/>'],
  ['mat',3,3,'#a68e67','<path d="M0 0L3 3 M-1 2L1 4 M2 -1L4 1" stroke="#d8c3a0" stroke-width=".35"/>']
 ];
 const defs='<defs '+(anvilleMarkup?'data-anville-interior-art-defs':'data-map-interior-art-defs')+'>'+patterns.map(([name,w,h,fill,detail])=>'<pattern id="'+prefix+'-'+name+'" width="'+w+'" height="'+h+'" patternUnits="userSpaceOnUse"><rect width="'+w+'" height="'+h+'" fill="'+fill+'"/>'+detail+'</pattern>').join('')+'</defs>';
 const fill=f=>({floor:'url(#'+prefix+'-floor)',surface:'url(#'+prefix+'-rug)',wall:'url(#'+prefix+'-wall)',door:'url(#'+prefix+'-mat)'})[f.kind];
 const furniture=f=>{
  if(f.kind!=='furniture'||!Array.isArray(f.points)||f.points.length<3||!f.points.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite))||!/^[a-z0-9-]+$/.test(f.id))return '';
  const xs=f.points.map(p=>p[0]),ys=f.points.map(p=>p[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,clip=prefix+'-'+f.id;
  if(!(w>0&&h>0))return '';
  const type=f.artworkType||(/bed/.test(f.id)?'bed':f.id==='tv'?'tv':f.id==='kitchen'?'kitchen':f.id==='plant'?'plant':f.id==='bin'?'bin':/storage|shelves|cabinet|bookcase/.test(f.id)?'storage':null);
  let detail='';
  // Use relative coordinates to accommodate all three room perspectives.
  const rect=(x,y,w,h,fill,stroke='none',rx=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".25"/>';
  if(type==='bed')detail=rect(0,0,10,10,'#6f573e')+rect(.55,.55,8.9,8.65,'#f3e9d5','#b7a58e',.6)+rect(.85,1.1,8.3,2.4,'#fff6e5','#c5bca9',.55)+rect(.85,3.75,8.3,5.1,'#78a3be','#547b96',.3)+'<path d="M1 5H9 M1 7.6H9" stroke="#9cc5d4" stroke-width=".3"/>';
  else if(type==='tv')detail=rect(0,0,10,10,'#957557')+rect(.65,.4,8.7,7.7,'#36434a','#1f2d33',.7)+rect(1.3,1.1,7.4,6.2,'#7699a2','#b5ced1',.55)+'<path d="M2 2L6 2 2 6Z" fill="#d3e4e0" opacity=".4"/>'+rect(3.6,8.2,2.8,1.25,'#35444a');
  else if(type==='kitchen')detail=rect(0,0,10,10,'#c0ab8b')+rect(.4,.4,9.2,5.6,'#e5dfd0','#9e9c91',.35)+rect(1.2,1.2,3.4,3.4,'#788c94','#50636b',.6)+'<circle cx="7.2" cy="2.8" r="1.25" fill="#52636b" stroke="#bfc4bd" stroke-width=".3"/><path d="M5 6V10 M1 7H3 M6 7H8" stroke="#826f57" stroke-width=".45"/>';
  else if(type==='plant')detail='<ellipse cx="5" cy="7.6" rx="3.4" ry="2.3" fill="#956c48" stroke="#614d39" stroke-width=".35"/><path d="M5 8Q0 7 1 2Q5 1 5 6Q5 -1 9 1Q11 6 5 8Z" fill="#4e8950" stroke="#35613d" stroke-width=".35"/><path d="M5 7V2 M5 6L2 3 M5 6L8 3" stroke="#a2c17d" stroke-width=".35"/>';
  else if(type==='bin')detail='<ellipse cx="5" cy="5.7" rx="3.6" ry="4" fill="#809097" stroke="#51616b" stroke-width=".4"/><ellipse cx="5" cy="3.2" rx="3.6" ry="2" fill="#485960" stroke="#a3b1b2" stroke-width=".4"/><path d="M2.8 5V8 M5 5.5V9 M7.2 5V8" stroke="#a3b1b2" stroke-width=".35"/>';
  else if(type==='storage')detail=rect(0,0,10,10,'#8c6347')+rect(.5,.5,9,2,'#ba9970','#78573e',.3)+rect(.7,3,8.6,6.3,'#79563d','#634730',.2)+'<path d="M1 5.9H9" stroke="#d1ae7e" stroke-width=".45"/>'+[1.3,2.7,4.1,5.5,6.9].map((v,i)=>rect(v,3.35,1.1,2.2,['#bcad76','#768e85','#a75d50','#b9a7a0','#6e859a'][i])).join('')+rect(2,6.6,2.6,1.9,'#aa8866')+rect(5.3,6.6,2.7,1.9,'#c5a377');
  if(!detail)return '';
  return '<defs><clipPath id="'+clip+'"><polygon points="'+f.points.map(p=>p.join(',')).join(' ')+'"/></clipPath></defs><g '+(anvilleMarkup?'data-anville-room-art':'data-map-room-art')+'="'+escape(f.id)+'" clip-path="url(#'+clip+')" pointer-events="none"><g transform="translate('+x+' '+y+') scale('+(w/10)+' '+(h/10)+')">'+detail+'</g></g>';
 };
 return {defs,fill,furniture};
}
function anvilleInteriorArtwork(drawing){return mapInteriorArtwork(drawing,'av-room-'+drawing.room,true);}
function anvilleInteriorPanel(active,landmarks,route,state,terrainOverlay=false,destination){
 const room=anvilleInteriors.find(x=>x.id===active);if(!room)return '';
 const drawing=anvilleRoomDrawing(active),survey=globalThis.V5AnvilleReferenceSurvey;
 const grid=terrainOverlay?survey?.roomCandidate?.(drawing,anvilleNorthLattice(anvilleId,active),anvilleNorthTileReview(anvilleId,active)):null;
 const roomOverlay=grid?survey.renderRoomOverlay(grid):'';
 const art=anvilleInteriorArtwork(drawing);
 const palette={floor:'#d5bc91',surface:'#9ab29a',furniture:'#8b7966',door:'#d9cdb3',wall:'#c4c4b8'};
 const colors={kitchen:'#a8a7a2',tv:'#52616a',storage:'#9b7658',shelves:'#9b7658','rear-storage':'#9b7658','bed-n':'#84a8bd','bed-s':'#84a8bd','bed-upper':'#84a8bd','bed-lower':'#84a8bd','upper-bed':'#84a8bd','lower-bed':'#84a8bd',plant:'#4e8254',bin:'#78858c',cabinet:'#a78b66',bookcase:'#9b7658','left-bookcase':'#9b7658'};
 // Short on-map labels fit the small mobile drawing. Full feature
 // names remain in the SVG titles; the door has its own Exit label.
 const roomLabels={rug:'Rug','kitchen-rug':'Rug',kitchen:'Counter',tv:'TV',storage:'Storage',shelves:'Storage','rear-storage':'Storage','bed-n':'Bed','bed-s':'Bed','bed-upper':'Bed','bed-lower':'Bed','upper-bed':'Bed','lower-bed':'Bed',cabinet:'Shelf',bookcase:'Shelf','left-bookcase':'Shelf'};
 const shapes=drawing.features.map(f=>{
  const pts=f.points.map(p=>p.join(',')).join(' '),x=f.points.reduce((n,p)=>n+p[0],0)/f.points.length,y=f.points.reduce((n,p)=>n+p[1],0)/f.points.length;
  return '<g data-anville-room-outline="'+escape(f.id)+'" data-map-appearance="'+f.appearance+'"><title>'+escape(f.label)+'</title><polygon points="'+pts+'" fill="'+(art.fill(f)||colors[f.id]||palette[f.kind])+'" stroke="#5d5347" stroke-width=".55"/>'+art.furniture(f)+(landmarks&&terrainOverlay&&roomLabels[f.id]?'<text x="'+x+'" y="'+y+'" font-size="3" text-anchor="middle" fill="'+(f.id==='tv'?'#fff':'#28343b')+'">'+escape(roomLabels[f.id])+'</text>':'')+'</g>';
 }).join('');
 const door=drawing.features.find(f=>f.kind==='door'),exitLink=anvilleSectionLinks(anvilleId,route,active).find(l=>l.kind==='door'&&['town','south-edge'].includes(l.view));
 const exitNext=exitLink&&anvilleDestinationPreviews(anvilleId,route,active).some(d=>d.id===destination&&d.nextView===exitLink.view);
 const exit=door&&exitLink?'<g data-anville-map-passage="'+exitLink.id+'" data-builtin-room="'+escape(exitLink.view)+'" style="cursor:pointer"><title>Inspect exterior outside this doorway; exact trigger unverified</title><polygon points="'+door.points.map(p=>p.join(',')).join(' ')+'" fill="'+(exitNext?'#ffe292':'#eacb80')+'" fill-opacity="'+(exitNext?'.85':'.35')+'" stroke="#ffe292" stroke-width="'+(exitNext?'1.5':'.8')+'"/><text x="'+(door.points.reduce((a,p)=>a+p[0],0)/door.points.length)+'" y="'+(door.points.reduce((a,p)=>a+p[1],0)/door.points.length)+'" text-anchor="middle" fill="#26343d" font-size="3" font-weight="bold">Exit</text></g>':'';
 const npc=landmarks?drawing.npcs.map((p,i)=>'<g><title>Approximate observed NPC position; may move</title><circle cx="'+p[0]+'" cy="'+p[1]+'" r="2" fill="#c8944c" stroke="white" stroke-width=".6"/><text x="'+p[0]+'" y="'+(p[1]+.8)+'" text-anchor="middle" font-size="2.2" fill="white">'+(i+1)+'</text></g>').join(''):'';
 return '<section data-anville-interior="'+room.id+'"><h3>'+escape(room.name)+'</h3><svg role="img" aria-label="Original room drawing based on recorded visible furniture and floor outlines" data-anville-room-drawing="'+room.id+'" viewBox="0 0 100 100" style="width:100%;max-width:380px;display:block;margin:auto;background:#26343d;border-radius:8px">'+art.defs+shapes+roomOverlay+exit+npc+'</svg>'+(grid?'<p data-anville-room-terrain-key>'+escape(grid.coordinateSpace)+' · green = possible floor · salmon = obstacle outline · muted = unknown · amber = conflict. Not verified collision or navigation.</p>':'')+'<p>'+escape(room.note)+'</p><small>Observed '+room.start+'–'+room.end+'s · doorway both directions observed; approximate furniture and NPC locations, not walkability or exact tiles. Room outlines use the existing room-specific survey. Open floor, doorway mats and furniture are marked separately; exact collision remains unknown.</small></section><details data-anville-room-review><summary>Room movement and calibration evidence</summary>'+(room.id==='interior-se'?anvilleInteriorTracePanel(landmarks)+anvilleSouthernRoomFollowupPanel(room.id):room.id==='interior-n'?anvilleNorthTileReviewPanel(route,state)+'<details data-anville-interior-measurements><summary>Calibration measurements and room alignment</summary>'+anvilleNorthLatticePanel(landmarks)+anvilleNorthLoopPanel()+anvilleNorthMovementPanel(landmarks)+anvilleNorthExitPanel(landmarks)+anvilleNorthRepeatPanel()+'</details>':room.id==='interior-sw'?anvilleSouthwestPanel(landmarks)+anvilleSouthernRoomFollowupPanel(room.id):'')+'</details>';
}
function anvilleMapTasks(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return {walkthrough:[],verification:[]};
 return {walkthrough:anvilleWalkthroughStops.map(x=>({...x,positionVerified:false,routable:false})),verification:anvilleVerificationTargets.map(x=>({...x,status:anvilleVideoObservations.some(e=>e.id===x.id)?'Gameplay observed; exact tiles unverified':'Needs gameplay evidence',observations:anvilleVideoEvidence(areaId,route).filter(e=>e.id===x.id),verified:false}))};
}
const anvilleCapture=[
 {id:'arrival',label:'Train arrival and return',instruction:'Record from Gear Station departure until arrival, then record the return separately. Keep the arrival tile and transition visible. Also check whether Fly lists Anville and, if unlocked, record the landing tile separately.'},
 {id:'origin',label:'Exterior calibration',instruction:'Use a fixed visible landmark beside the station as a reference. Record counted east/west and north/south single-tile moves and one separate return path; do not count camera scrolling as movement.'},
 {id:'perimeter',label:'Exterior corridors and obstacles',instruction:'Walk each reachable corridor and boundary, including stairs and the northern grass. Show failed steps only where safe to test. Record elevations independently.'},
 {id:'doors',label:'Three house transitions',instruction:'Approach each house, pause outside the doorway, enter, show the interior, and leave. Record both endpoints for each separate house.'},
 {id:'objectives',label:'Collectibles and NPCs',instruction:'Show the hidden Ultra Ball interaction location if available, the Depot Agent interaction tile and any visible traders. Mark collected or unavailable items as such; do not reset progress. Record the Meloetta den approach, visible interaction and access message separately; no raid completion needed.'}
];
// Offline maintainer survey. Coordinates are local integer movement counts,
// never source-image pixels. Only explicitly observed directed edges exist.
// The built-in map remains non-routable until a separately reviewed release.
const anvilleSurveyDirections={N:[0,-1],E:[1,0],S:[0,1],W:[-1,0]};
function anvilleSurvey(areaId,records){
 if(areaId!==anvilleId||!Array.isArray(records)||records.length>200)throw Error('Choose an exact Anville survey (maximum 200 records)');
 const vertices=new Map(),edges=new Map(),ids=new Set();
 const validPoint=p=>p&&Number.isInteger(p.col)&&Number.isInteger(p.row)&&Math.abs(p.col)<=200&&Math.abs(p.row)<=200;
 const key=p=>p.col+','+p.row;
 const vertex=p=>{const k=key(p);if(!vertices.has(k))vertices.set(k,{col:p.col,row:p.row});return k};
 let origin=null,plane=null;
 for(const r of records){
  if(!r||typeof r.id!=='string'||!r.id.trim()||r.id.length>100||ids.has(r.id)||r.areaId!==areaId||r.floor!=='Exterior'||r.confirmed!==true||typeof r.source!=='string'||!r.source.trim()||r.source.length>160||typeof r.origin!=='string'||!r.origin.trim()||r.origin.length>100||typeof r.plane!=='string'||!r.plane.trim()||r.plane.length>100||!validPoint(r.start)||typeof r.steps!=='string'||!(/^[NESW]{1,200}$/).test(r.steps))throw Error('Invalid reviewed exterior movement record');
  if(origin!==null&&origin!==r.origin)throw Error('Do not combine movement records with different origins');
  if(plane!==null&&plane!==r.plane)throw Error('Do not combine separate elevation or movement planes');
  origin=r.origin;plane=r.plane;ids.add(r.id);let p={...r.start},from=vertex(p);
  for(const d of r.steps){
   const [dx,dy]=anvilleSurveyDirections[d],q={col:p.col+dx,row:p.row+dy};
   if(!validPoint(q))throw Error('Survey exceeds coordinate bounds');
   const to=vertex(q),ek=JSON.stringify([from,to]),e=edges.get(ek)||{from,to,dir:d,records:[]};
   if(!e.records.includes(r.id))e.records.push(r.id);
   edges.set(ek,e);p=q;from=to;
  }
 }
 return {areaId,floor:'Exterior',origin,plane,vertices:[...vertices.values()],edges:[...edges.values()].map(e=>({...e,records:e.records.slice()})),recordCount:ids.size,complete:false,routable:false};
}
function anvilleSurveyPath(areaId,records,start,end){
 const survey=anvilleSurvey(areaId,records),key=p=>p?.col+','+p?.row;
 const seen=new Set(survey.vertices.map(key)),s=key(start),t=key(end);
 if(!Number.isInteger(start?.col)||!Number.isInteger(start?.row)||!Number.isInteger(end?.col)||!Number.isInteger(end?.row)||!seen.has(s)||!seen.has(t))return {status:'Unobserved endpoint',steps:[],previewOnly:true};
 const adj=new Map(),prev=new Map([[s,null]]),queue=[s];
 for(const e of survey.edges){if(!adj.has(e.from))adj.set(e.from,[]);adj.get(e.from).push(e.to)}
 for(let i=0;i<queue.length;i++){
  const v=queue[i];if(v===t){const steps=[];for(let k=v;k!==null;k=prev.get(k)){const [col,row]=k.split(',').map(Number);steps.push({col,row})}return {status:'Observed movement preview',steps:steps.reverse(),previewOnly:true}}
  for(const n of adj.get(v)||[])if(!prev.has(n)){prev.set(n,v);queue.push(n)}
 }
 return {status:'No observed directed path',steps:[],previewOnly:true};
}
// Each surveyed room or elevation has its own coordinate origin. Explicit
// observed transitions are the only way to move between them. No exterior
// pixel positions, assumed doorway pairing or story access is inferred.
function anvilleSurveyNetwork(areaId,sections,transitions){
 if(areaId!==anvilleId||!Array.isArray(sections)||sections.length>30||!Array.isArray(transitions)||transitions.length>200)throw Error('Invalid Anville survey network');
 const validId=x=>typeof x==='string'&&x.trim()===x&&x.length>0&&x.length<=100;
 const rooms=new Map(),vertices=new Map(),edges=[],recordIds=new Set();
 const key=(section,col,row)=>JSON.stringify([section,col,row]);
 for(const s of sections){
  if(!s||!validId(s.id)||rooms.has(s.id)||s.areaId!==areaId||!validId(s.floor)||!validId(s.origin)||!validId(s.plane)||!Array.isArray(s.records)||!s.records.length)throw Error('Invalid or duplicate surveyed section');
  // Use the same single-plane validator after checking each original floor
  // and context. The normalization is internal, never stored as floor evidence.
  for(const r of s.records){
   if(!r||r.floor!==s.floor||r.origin!==s.origin||r.plane!==s.plane||recordIds.has(r.id))throw Error('Movement record context mismatch or duplicate');
   recordIds.add(r.id);
  }
  if(recordIds.size>500)throw Error('Survey record limit');
  const q=anvilleSurvey(areaId,s.records.map(r=>({...r,floor:'Exterior'})));
  rooms.set(s.id,{id:s.id,floor:s.floor,origin:s.origin,plane:s.plane});
  for(const p of q.vertices)vertices.set(key(s.id,p.col,p.row),{section:s.id,floor:s.floor,col:p.col,row:p.row});
  for(const e of q.edges){
   const [fc,fr]=e.from.split(',').map(Number),[tc,tr]=e.to.split(',').map(Number);
   edges.push({from:key(s.id,fc,fr),to:key(s.id,tc,tr),kind:'walk',direction:e.dir,records:e.records.slice()});
  }
 }
 const endpoint=p=>{
  const room=rooms.get(p?.section);
  if(!room||room.floor!==p.floor||room.origin!==p.origin||room.plane!==p.plane||!Number.isInteger(p.col)||!Number.isInteger(p.row))return null;
  const k=key(p.section,p.col,p.row);return vertices.has(k)?k:null;
 };
 const ids=new Set(),pairs=new Map();
 for(const t of transitions){
  if(!t||t.areaId!==areaId||!validId(t.id)||ids.has(t.id)||recordIds.has(t.id)||t.confirmed!==true||!validId(t.source)||!['door','stairs','elevation','other'].includes(t.kind)||!['observed-only','conditional','unknown'].includes(t.access))throw Error('Invalid reviewed transition');
  const from=endpoint(t.from),to=endpoint(t.to);
  if(!from||!to||t.from.section===t.to.section)throw Error('Transition endpoints must be observed in different exact sections');
  ids.add(t.id);
  const k=JSON.stringify([from,to]);
  const existing=pairs.get(k);
  if(existing&&(existing.kind!==t.kind||existing.access!==t.access))throw Error('Conflicting transition observations require review');
  if(existing)existing.records.push(t.id);
  else {const edge={from,to,kind:t.kind,access:t.access,records:[t.id]};pairs.set(k,edge);edges.push(edge)}
 }
 return {areaId,sections:[...rooms.values()],vertices:[...vertices.values()],edges,complete:false,routable:false};
}
function anvilleNetworkPath(areaId,sections,transitions,start,end){
 const q=anvilleSurveyNetwork(areaId,sections,transitions),key=p=>JSON.stringify([p?.section,p?.col,p?.row]),s=key(start),t=key(end);
 const by=new Map(q.vertices.map(p=>[key(p),p])),roomBy=new Map(q.sections.map(p=>[p.id,p]));
 const exact=p=>{const r=roomBy.get(p?.section);return r&&p.floor===r.floor&&p.origin===r.origin&&p.plane===r.plane&&Number.isInteger(p.col)&&Number.isInteger(p.row)&&by.has(key(p))};
 if(!exact(start)||!exact(end))return {status:'Unobserved endpoint',steps:[],crossings:[],previewOnly:true};
 const adj=new Map(),prev=new Map([[s,null]]),queue=[s];
 for(const e of q.edges){if(e.kind!=='walk'&&e.access!=='observed-only')continue;if(!adj.has(e.from))adj.set(e.from,[]);adj.get(e.from).push(e)}
 for(let i=0;i<queue.length;i++){
  const v=queue[i];if(v===t){const steps=[],crossings=[];for(let k=v;k!==null;){steps.push(by.get(k));const e=prev.get(k);if(e&&e.kind!=='walk')crossings.push({kind:e.kind,from:by.get(e.from),to:by.get(e.to),records:e.records.slice()});k=e?e.from:null}return {status:'Observed multi-section preview',steps:steps.reverse(),crossings:crossings.reverse(),previewOnly:true}}
  for(const e of adj.get(v)||[])if(!prev.has(e.to)){prev.set(e.to,e);queue.push(e.to)}
 }
 return {status:'No observed directed path',steps:[],crossings:[],previewOnly:true};
}
function anvilleViews(areaId,route){return areaId===anvilleId&&route?.id===anvilleId?anvilleZones:[]}
function anvilleLayout(areaId,route){
 if(!anvilleViews(areaId,route).length)return null;
 return {width:339,height:344,interiors:anvilleInteriors.map(x=>({...x,npcs:x.npcs.map(p=>({...p}))})),videoEvidence:anvilleVideoEvidence(areaId,route),observedTransitions:anvilleObservedTransitions(areaId,route),coordinateSpace:'source-image pixels (approximate)',routable:false,features:anvilleFeatures.map(f=>({...f,positionVerified:false})),surfaces:anvilleSurfaces.map(s=>({...s,...anvilleSurfaceAppearance(s),points:s.points.map(p=>p.slice()),positionVerified:false})),tracks:anvilleTracks.map(t=>t.map(p=>p.slice())),sectionLandmarks:anvilleSectionLandmarks.map(p=>({...p,positionVerified:false,tile:null})),details:anvilleMapDetails.map(d=>({...d,points:d.points.map(p=>p.slice()),appearance:d.kind==='door'?'entrance':d.kind==='bridge'?'open-surface':'obstacle-outline',level:d.kind==='bridge'||d.id.startsWith('bridge-rail')?'bridge-upper':'town-ground',collision:'unknown',positionVerified:false})),capture:anvilleCapture.map(x=>({...x})),currentReferences:anvilleReferences(areaId,route),tasks:anvilleMapTasks(areaId,route),review:anvilleReview.slice()};
}
// Owner gameplay video, lower platform. Four manually read intersections
// on a visible 2×2 paving-slab patch, plus five held-out seam intersections
// in each frame. Slab units are NOT yet game tiles.
function anvilleStationSlabs(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const frames=[
  {time:18,corners:[[398,170],[528,170],[527,278],[385,278]],checks:[[462,220],[392,220],[528,220],[464,170],[459,278]],foot:[500,235]},
  {time:22,corners:[[465,203],[595,203],[604,317],[459,317]],checks:[[530,256],[463,256],[599,256],[530,203],[530,317]],foot:[500,235]}
 ];
 const expected=[[1,1],[0,1],[2,1],[1,0],[1,2]],target=[[0,0],[2,0],[2,2],[0,2]];
 // Solve an eight-coefficient planar projective transform by pivoted elimination.
 function register(corners){
  const rows=corners.flatMap(([x,y],i)=>{const [u,v]=target[i];return [[x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]]});
  for(let k=0;k<8;k++){
   let p=k;for(let i=k+1;i<8;i++)if(Math.abs(rows[i][k])>Math.abs(rows[p][k]))p=i;
   if(Math.abs(rows[p][k])<1e-10)throw Error('Degenerate station slab registration');
   [rows[k],rows[p]]=[rows[p],rows[k]];const d=rows[k][k];rows[k]=rows[k].map(x=>x/d);
   for(let i=0;i<8;i++)if(i!==k){const f=rows[i][k];rows[i]=rows[i].map((v,j)=>v-f*rows[k][j])}
  }
  const h=rows.map(r=>r[8]);return ([x,y])=>{const d=h[6]*x+h[7]*y+1;return [(h[0]*x+h[1]*y+h[2])/d,(h[3]*x+h[4]*y+h[5])/d]};
 }
 const measured=frames.map(f=>{
  const project=register(f.corners),checkErrors=f.checks.map((p,i)=>{const q=project(p);return Math.hypot(q[0]-expected[i][0],q[1]-expected[i][1])});
  return {...f,checkErrors,maxError:Math.max(...checkErrors),slabPosition:project(f.foot)};
 });
 const [first,second]=measured;
 return {frameWidth:1000,frameHeight:460,cols:2,rows:2,coordinateSpace:'local visible paving-slab units',frames:measured,maxHeldOutError:Math.max(...measured.map(f=>f.maxError)),relativeDelta:second.slabPosition.map((x,i)=>x-first.slabPosition[i]),assumption:'Patch correspondence inferred from stair and sign landmarks; whole paving slabs may not equal movement tiles',tileVerified:false,routable:false,gridOrigin:null};
}
// Fit an independently counted, stopped movement sequence in a common
// rectified ground plane. The input must be measured after camera registration;
// no inference of the number of steps, floor identity or collision.
function anvilleCalibrateStops(areaId,input){
 if(areaId!==anvilleId||!input||input.confirmed!==true||!['interior-se','station-lower'].includes(input.plane)||typeof input.source!=='string'||!input.source.trim()||input.source.length>160||!Array.isArray(input.stops)||input.stops.length<9||input.stops.length>41)throw Error('Need a reviewed single-plane stopped-step recording');
 const stops=input.stops,dirs={E:[1,0],W:[-1,0],S:[0,1],N:[0,-1]},counts={E:0,W:0,S:0,N:0};
 let col=0,row=0;
 const points=stops.map((s,i)=>{
  if(!s||!Number.isFinite(s.time)||s.time<0||(i&&s.time<=stops[i-1].time)||!Array.isArray(s.point)||s.point.length!==2||!s.point.every(x=>Number.isFinite(x)&&Math.abs(x)<=1e6)||(!i?s.dir!==null:!Object.hasOwn(dirs,s.dir)))throw Error('Invalid stopped foot sample');
  if(i){const d=dirs[s.dir];counts[s.dir]++;col+=d[0];row+=d[1]}
  return {time:s.time,col,row,x:s.point[0],y:s.point[1]};
 });
 if(Object.values(counts).some(n=>n<2)||col!==0||row!==0)throw Error('Record at least two counted steps in each direction and return to the starting tile');
 // Independent per-direction samples must agree; the origin is the first
 // stopped position. Only axis-aligned rectified measurements are accepted.
 const sx=[],sy=[];
 for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],d=dirs[stops[i].dir];if(d[0])sx.push((b.x-a.x)*d[0]);else sy.push((b.y-a.y)*d[1]);}
 const mean=a=>a.reduce((x,y)=>x+y,0)/a.length,pitchX=mean(sx),pitchY=mean(sy);
 if(!(pitchX>0&&pitchY>0))throw Error('Movement orientation or measured spacing invalid');
 const origin=[points[0].x,points[0].y];
 const errors=points.map(p=>Math.hypot((p.x-origin[0])/pitchX-p.col,(p.y-origin[1])/pitchY-p.row));
 const maxResidual=Math.max(...errors),stepResidual=Math.max(...sx.map(x=>Math.abs(x/pitchX-1)),...sy.map(y=>Math.abs(y/pitchY-1)));
 return {plane:input.plane,source:input.source,pitchX,pitchY,origin,counts,points,maxResidual,stepResidual,accepted:maxResidual<=.15&&stepResidual<=.15,tileVerified:false,routable:false,notice:'Local scale review only; origin is a surveyed standing position. No area extent, collision, doorway or cross-plane alignment certified.'};
}
// First owner recording, resized 1000×460 frames. Corresponding railing
// post ground contacts on the bridge deck, not the lower railway plane.
// Manual pixel reads and normalized deck geometry; not world tile spacing.
function anvilleBridgeReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const frames=[
  {time:30,anchors:[[367,190],[572,190],[580,289],[344,289]],checks:[[466,190],[455,289]],foot:[500,236]},
  {time:56,anchors:[[230,190],[432,190],[421,289],[190,289]],checks:[[329,190],[297,289]],foot:[500,236]},
  {time:198,anchors:[[469,166],[663,166],[690,259],[464,259]],checks:[[554,166],[570,259]],foot:[500,236]}
 ];
 const quad=[[135,190],[674,190],[704,289],[89,289]],unit=[[0,0],[1,0],[1,1],[0,1]];
 function fit(src,dst){
  const rows=src.flatMap(([x,y],i)=>{const [u,v]=dst[i];return [[x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v]]});
  for(let k=0;k<8;k++){let p=k;for(let j=k+1;j<8;j++)if(Math.abs(rows[j][k])>Math.abs(rows[p][k]))p=j;if(Math.abs(rows[p][k])<1e-10)throw Error('Degenerate bridge registration');[rows[k],rows[p]]=[rows[p],rows[k]];const d=rows[k][k];rows[k]=rows[k].map(x=>x/d);for(let j=0;j<8;j++)if(j!==k){const f=rows[j][k];rows[j]=rows[j].map((v,i)=>v-f*rows[k][i])}}
  const h=rows.map(x=>x[8]);return ([x,y])=>{const z=h[6]*x+h[7]*y+1;return [(h[0]*x+h[1]*y+h[2])/z,(h[3]*x+h[4]*y+h[5])/z]};
 }
 const normalize=fit(quad,unit),expected=frames[0].checks.map(normalize);
 const measured=frames.map(f=>{const align=fit(f.anchors,frames[0].anchors),project=p=>normalize(align(p)),checkErrors=f.checks.map((p,i)=>{const q=project(p);return Math.hypot(q[0]-expected[i][0],q[1]-expected[i][1])});return {...f,deckPosition:project(f.foot),checkErrors,positionVerified:false}});
 const referenceFeatures=[
  {id:'west-stair-top',label:'West stairs — upper approach appearance',points:[[91,289],[218,289],[218,309],[89,309]]},
  {id:'east-town-edge',label:'Eastern town approach appearance',points:[[674,190],[704,289],[719,289],[687,190]]},
  {id:'far-rail',label:'Far railing ground line',points:[[135,190],[674,190]]},
  {id:'near-rail',label:'Near railing ground line',points:[[218,289],[704,289]]}
 ].map(f=>({...f,points:f.points.map(normalize),positionVerified:false,collision:'unknown'}));
 const npcs=[[295,207],[499,203],[669,207]].map((p,i)=>({id:'bridge-npc-'+(i+1),point:normalize(p),positionVerified:false}));
 return {referenceTime:30,frameWidth:1000,frameHeight:460,coordinateSpace:'normalized local bridge-deck appearance',frames:measured,referenceFeatures,npcs,maxCheckDiscrepancy:Math.max(...measured.slice(1).flatMap(x=>x.checkErrors)),checkCount:4,observations:[{start:20,end:26,label:'Lower platform to upper bridge via stairs'},{start:55,end:65,label:'Bridge to town approach'},{start:194,end:199,label:'Town approach back to bridge'},{start:198,end:202,label:'Bridge to lower platform via stairs'}],lowerRailPlane:'separate elevation; not joined',tileCount:null,globalOrigin:null,transitionTiles:null,tileVerified:false,routable:false};
}
function anvilleBridgePanel(route,landmarks){
 const q=anvilleBridgeReview(anvilleId,route);if(!q)return '';
 const xy=p=>[20+p[0]*280,30+p[1]*80],points=p=>p.map(v=>xy(v).join(',')).join(' ');
 const features=q.referenceFeatures.map(f=>'<'+(f.points.length===2?'polyline':'polygon')+' points="'+points(f.points)+'" fill="'+(f.points.length===2?'none':'#b5a586')+'" stroke="#d8c5a7" stroke-width="2"><title>'+escape(f.label)+'</title></'+(f.points.length===2?'polyline':'polygon')+'>').join('');
 const marks=q.frames.map(f=>{const [x,y]=xy(f.deckPosition);return '<g><circle cx="'+x+'" cy="'+y+'" r="5" fill="#77d5ff"/><text x="'+x+'" y="'+(y+14)+'" text-anchor="middle" font-size="9" fill="white">'+f.time+'s</text></g>'}).join('');
 const npcs=landmarks?q.npcs.map(p=>{const [x,y]=xy(p.point);return '<circle cx="'+x+'" cy="'+y+'" r="4" fill="#e4b56a"><title>Observed NPC at reference time</title></circle>'}).join(''):'';
 return '<section data-anville-bridge-review><h4>Turntable bridge — registered local deck</h4><p>Three views at 30s, 56s and 198s use four corresponding railing landmarks per view. Four additional landmark comparisons in the two non-reference views have maximum discrepancy '+(100*q.maxCheckDiscrepancy).toFixed(2)+'% of normalized deck width/depth; this is a fit diagnostic, not a tile error bound.</p><svg role="img" aria-label="Normalized bridge deck with three observed standing positions and separate stair and town approaches" viewBox="0 0 330 145" style="display:block;width:100%;max-width:460px;background:#26343d;margin:auto"><rect x="20" y="30" width="280" height="80" fill="#a99a7e" stroke="#d8c5a7"/>'+features+marks+npcs+'<g fill="white" font-size="9"><text x="22" y="134">Stairs</text><text x="298" y="18" text-anchor="end">Town side</text></g></svg><p>Blue: recorded standing positions; amber: approximate NPC positions in the reference frame. No connecting movement line inferred. The railway below the bridge remains a separate elevation.</p><details><summary>Recorded approaches and returns</summary><ol>'+q.observations.map(x=>'<li>'+x.start+'–'+x.end+'s · '+escape(x.label)+'</li>').join('')+'</ol></details><small>Local appearance coordinates only. Exact tile counts, stair endpoints, collision and global origin are unknown; no production navigation.</small></section>';
}
// Original owner recording. Manually read approximate vertical image
// positions of the same stair tread boundaries and player shadow. The
// fractional values are projected image progress, NOT game tiles, world
// height, travel distance, or stopped-position samples.
function anvilleStairReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const read=(rows)=>rows.map(([time,top,bottom,foot])=>({time,top,bottom,foot,projectedProgress:(bottom-foot)/(bottom-top),stopped:false,positionVerified:false}));
 const ascent=read([[23,64,289,226],[23.2,106,327,226],[23.4,146,370,226],[23.6,188,410,226]]);
 const descent=read([[200,204,414,241],[200.2,162,376,242],[200.4,132,343,242],[200.6,92,309,242],[200.8,52,269,242]]);
 const up=ascent.every((p,i)=>!i||p.projectedProgress>ascent[i-1].projectedProgress),down=descent.every((p,i)=>!i||p.projectedProgress<descent[i-1].projectedProgress);
 return {frameWidth:1000,frameHeight:460,ascent,descent,monotonicAscent:up,monotonicDescent:down,planes:[{id:'station-lower',label:'Lower station platform'},{id:'station-stairs',label:'Sloped staircase'},{id:'bridge-upper',label:'Upper bridge deck'},{id:'rail-below',label:'Railway below bridge'}],observedConnections:[{from:'station-lower',to:'station-stairs',window:[22,23]},{from:'station-stairs',to:'bridge-upper',window:[23.6,24]},{from:'bridge-upper',to:'station-stairs',window:[199.8,200]},{from:'station-stairs',to:'station-lower',window:[200.8,201]}],separateRailPlane:true,triggerTiles:null,tileCount:null,worldHeight:null,tileVerified:false,routable:false};
}
// Consolidate documented station/stair evidence without merging elevation
// planes. Repeated visits are corroborating observations, not exact
// stair endpoints, counted steps, or independently timed crossings.
function anvilleRailwayPassages(areaId,route){
 const stairs=anvilleStairReview(areaId,route),movie=anvilleMovie8Review(areaId,route),bridge=anvilleBridgeReview(areaId,route),station=anvilleStationSlabs(areaId,route);
 if(!stairs||!movie||!bridge||!station)return null;
 const visits=movie.visits.map(v=>({...v})),repeatWindows=[];
 for(let i=1;i<visits.length;i++){
  const a=visits[i-1],b=visits[i];if(a.plane===b.plane)continue;
  repeatWindows.push({from:a.plane,to:b.plane,window:[a.time,b.time],kind:'alternate section visits',exactTransition:false,source:movie.clip});
 }
 const passages=[
 {id:'stairs-up',from:'station-lower',to:'bridge-upper',via:'station-stairs',segments:stairs.observedConnections.slice(0,2),samples:stairs.ascent.map(p=>({...p})),monotonic:stairs.monotonicAscent},
 {id:'stairs-down',from:'bridge-upper',to:'station-lower',via:'station-stairs',segments:stairs.observedConnections.slice(2),samples:stairs.descent.map(p=>({...p})),monotonic:stairs.monotonicDescent}
 ].map(p=>({...p,repeatWindows:repeatWindows.filter(w=>w.from===p.from&&w.to===p.to),observed:true,departureTile:null,arrivalTile:null,stairTileCount:null,tileVerified:false,routable:false}));
 const planes=stairs.planes.map(p=>({...p,standingReference:p.id==='station-lower'?{clip:movie.clip,time:movie.lower.referenceTime,repeats:movie.lower.samples.map(s=>s.time),coordinateSpace:'local platform reference'}:p.id==='bridge-upper'?{clip:movie.clip,time:movie.bridge.referenceTime,repeats:movie.bridge.samples.filter(s=>s.col===0&&s.row===0).map(s=>s.time),coordinateSpace:'local bridge reference'}:null,connected:p.id!=='rail-below'}));
 return {planes,passages,repeatWindows,stationCalibration:{units:'paving slabs',maxHeldOutError:station.maxHeldOutError},bridgeCalibration:{units:'normalized deck appearance',maxCheckDiscrepancy:bridge.maxCheckDiscrepancy},separateRailPlane:true,exactLandingCount:0,complete:false,routable:false};
}
// Every historical section connection receives a readiness record.
// Only the two directly matched northern door endpoints can be used
// in the specialized candidate preview. No other section edge is promoted.
// Directly reopened Movies 1, 7 and 8. Each doorway has independent
// local outside and mat references. Neither exterior origin is yet
// tied to the aligned town lattice; no movement edge is promoted.
function anvilleSouthernDoorMatches(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return [];
 const read=rows=>rows.map(([a,t,b,u,x,y,fit,held,total])=>({from:{movie:a,time:t},to:{movie:b,time:u},delta:[x,y],fit,held,total,residual:Math.hypot(x,y),accepted:held/total>=.85&&Math.hypot(x,y)<.15}));
 const records=[
 {id:'sw',room:'interior-sw',exteriorReference:'southwest-house-exterior-followup',matReference:'southwest-interior-mat',exteriorMatches:read([[7,56,7,66,.0143,-.0007,754,193,207],[7,56,7,67,.0006,.0106,754,193,203],[7,56,7,68,.0042,-.0003,769,191,209],[7,56,1,115,-1.6596,-.0582,190,43,115],[7,56,1,149,-.063,.1093,484,123,149],[7,56,1,153,-.0009,-.0718,636,152,176],[7,56,1,159,.0248,.0009,754,182,203]]),matMatches:read([[7,58,7,63,.0072,.0211,404,101,109],[7,59,7,63,.0229,.0264,456,112,120],[7,60,1,117,.0041,-.0047,413,108,111],[7,60,1,151,.0017,-.0239,418,105,112],[7,60,1,155,-.0213,.0232,402,96,110],[7,60,1,161,.0072,-.0051,400,97,108]]),entry:{movie:7,outside:56,mat:58,window:[56,58]},exit:{movie:7,mat:63,outside:66,window:[63,66]}},
 {id:'se',room:'interior-se',exteriorReference:'southeast-house-exterior-followup',matReference:'southeast-interior-mat',exteriorMatches:read([[1,184,8,14,-.1247,-.0203,615,154,173],[1,184,8,15,-.0131,.0054,889,228,238],[1,184,8,16,-.0012,.0118,897,220,242],[1,184,8,18,-.0159,.0184,879,221,237]]),matMatches:read([[1,187,8,1,.0311,-.0387,441,110,119],[1,187,8,6,.0021,-.0138,420,110,116],[1,188,8,11,.0052,.0045,411,103,110],[8,1,8,11,.0012,.0123,416,105,114]]),entry:{movie:1,outside:184,mat:187,window:[184,187]},exit:{movie:8,mat:11,outside:15,window:[11,15]}}
 ];
 return records.map(q=>({...q,outside:{reference:q.exteriorReference,col:0,row:0},mat:{reference:q.matReference,col:0,row:0},localMatched:q.exteriorMatches.filter(m=>m.accepted).length>=3&&q.matMatches.filter(m=>m.accepted).length>=3,globalExteriorMatched:false,exactTrigger:null,tileVerified:false,routable:false}));
}
// Reopened Movie 7, half-second sequential samples. Local relative
// counts and independently matched closure, not a town-origin fit.
function anvilleSouthwestOutsideLoop(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const rows=[[43,44,'W',-34.303,.017,39,104],[44,45,'W',-33.525,.136,32,112],[45,46,'W',-33.715,.152,28,118],[46,47,'W',-32.976,.124,36,115],[47,48,'W',-33.018,.047,42,136],[49,49.5,'S',-.105,26.908,36,116],[49.5,50.5,'E',33.516,-.104,40,127],[50.5,51.5,'E',33.666,-.132,34,120],[51.5,52,'E',34.474,-.389,32,111],[52,53,'E',34.995,.003,35,120],[53,54,'E',34.433,-.112,44,116],[54,55,'N',-.204,-28.106,40,104]];
 const dirs={N:[0,-1],S:[0,1],E:[1,0],W:[-1,0]},positions=new Map(),edges=[];
 let p={col:0,row:0};const add=(p,time)=>{const k=p.col+','+p.row,q=positions.get(k)||{...p,times:[]};q.times.push(time);positions.set(k,q)};
 for(const [start,end,direction,x,y,held,total] of rows){const [dx,dy]=dirs[direction],q={col:p.col+dx,row:p.row+dy};add(p,start);add(q,end);edges.push({from:{...p},to:q,start,end,direction,delta:[x,y],held,total,confidence:'conditional relative movement; low individual registration consensus',routable:false});p=q}
 const repeats=[[42.5,43,.003,.003,228,240],[48,49,-.01,-.006,243,257],[55,55.5,0,-.005,245,249],[43,55,-.02,-.006,203,211],[55,66,.012,.016,179,189],[66,68,.007,-.003,206,221]].map(([start,end,x,y,held,total])=>({start,end,delta:[x,y],held,total}));
 return {source:'My Movie 7.mov',reference:'southwest-house-exterior-followup',referenceTime:43,positions:[...positions.values()],edges,repeats,closure:repeats[3],doorReferenceCheck:{start:43,end:56,delta:[.306,-.154],held:118,total:138},maxHorizontalDeviation:Math.max(...edges.filter(e=>['E','W'].includes(e.direction)).map(e=>Math.abs(Math.abs(e.delta[0])-33.5))),localLoopClosed:p.col===0&&p.row===0,globalExteriorMatched:false,tileVerified:false,routable:false};
}
// Movie 7, 69.5–76s, 15 fps. Forward/backward-checked KLT tracks
// on two independent horizontal bands. Continuous traversal, not stopped
// observations of every intermediate tile. Nine conditional step counts.
function anvilleSouthernCorridor(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const rows=[[69.7,.001,0,-.001,.001,187,187],[71.233,32.953,-.022,33.202,-.033,187,187],[71.5,68.528,-.031,69.151,-.049,34,34],[71.767,103.501,-.018,104.836,-.073,38,38],[72.033,136.779,-.016,138.564,-.081,53,54],[72.3,170.261,-.016,172.025,-.081,60,64],[72.5,197.131,-.003,199.131,-.072,190,192],[72.767,232.933,.027,234.932,-.081,193,211],[73.1,267.166,.081,269.005,-.089,279,279],[75.967,301.949,.134,304.044,-.105,297,297]];
 const samples=rows.map(([time,x,y,fx,fy,held,total],col)=>({col,row:0,time,ground:[x,y],facade:[fx,fy],held,total,stopped:col===0||col===9,tileVerified:false}));
 const pitch=33.5,edges=samples.slice(1).map((p,i)=>({from:{col:i,row:0},to:{col:i+1,row:0},observations:[{source:'My Movie 7.mov continuous southern corridor',start:samples[i].time,end:p.time,confidence:'conditional relative step count from optical flow; intermediate stops not observed'}],routable:false}));
 return {reference:'south-houses-exterior',source:'My Movie 7.mov',sampleRate:15,framePairs:97,samples,edges,pitch,netGround:[301.949,.134],netFacade:[304.044,-.105],minConsensus:[.6363636364,.7708333333],minTracks:[21,33],estimatedSteps:9,reverseObserved:false,globalExteriorMatched:false,tileVerified:false,routable:false};
}
// Local southern component, deliberately isolated from the north/town
// grid. The two mat transitions use their independently matched local
// doorway evidence. A conditional corridor count is not a collision mask.
// Movie 7, reopened at 4 fps: the final approach ends on the
// already documented 43s SW loop origin. Near-foot optical flow and
// static Laplacian patch comparisons agree on relative displacement,
// but some moving fits have weak consensus. Not a global town join.
function anvilleSouthwestApproach(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const samples=[
  {col:3,row:-1,time:40.5,stopped:true},
  {col:3,row:0,time:41,stopped:false},
  {col:2,row:0,time:41.375,stopped:false},
  {col:1,row:0,time:41.75,stopped:true},
  {col:0,row:0,time:42.75,stopped:true}
 ];
 const patchChecks=[
  {window:[39.5,40.5],delta:[0,0],matches:11},
  {window:[40.5,41],delta:[2,-26],matches:2},
  {window:[41,41.75],delta:[66,0],matches:1},
  {window:[42,42.75],delta:[32.5,0],matches:4},
  {window:[42.75,43],delta:[0,0],matches:7},
  {window:[43,43.25],delta:[0,0],matches:7},
  {window:[40.5,43],delta:[104.5,-26],matches:2}
 ];
 const edges=samples.slice(1).map((p,i)=>({from:{col:samples[i].col,row:samples[i].row},to:{col:p.col,row:p.row},observations:[{source:'My Movie 7.mov final SW approach',start:samples[i].time,end:p.time,confidence:'conditional relative movement; intermediate west count estimated'}],routable:false}));
 return {source:'My Movie 7.mov',sampleRate:4,reviewWindow:[15,44],supportedWindow:[39.5,43.25],samples,patchChecks,edges,estimatedSteps:4,anchorTime:43,earlierJoinResolved:false,globalExteriorMatched:false,tileVerified:false,routable:false};
}
function anvilleSouthernLocalNetwork(areaId,route){
 const q=anvilleSouthernCorridor(areaId,route),loop=anvilleSouthwestOutsideLoop(areaId,route),doors=anvilleSouthernDoorMatches(areaId,route),approach=anvilleSouthwestApproach(areaId,route);
 if(!q||!loop)return null;
 const ref=q.reference,vertices=new Map(),edges=[],key=p=>p.col+','+p.row;
 const add=(p,observations)=>{const k=key(p),v=vertices.get(k)||{reference:ref,col:p.col,row:p.row,observations:[],tileVerified:false};v.observations.push(...observations);vertices.set(k,v)};
 for(const p of loop.positions)add(p,p.times.map(time=>({source:loop.source,time,confidence:'conditional loop'})));
 for(const p of q.samples)add(p,[{source:q.source,time:p.time,confidence:p.stopped?'doorway reference':'continuous counted candidate; not stopped'}]);
 for(const p of approach.samples)add(p,[{source:approach.source,time:p.time,confidence:'conditional SW approach; estimated relative counts'}]);
 const exteriorEdge=e=>({...e,from:{reference:ref,...e.from},to:{reference:ref,...e.to},observations:e.observations||[{source:loop.source,start:e.start,end:e.end,confidence:e.confidence}],routable:false});
 edges.push(...loop.edges.map(exteriorEdge),...q.edges.map(exteriorEdge),...approach.edges.map(exteriorEdge));
 const maps=[{id:ref,section:'south-edge',label:'Southern houses exterior',vertices:[...vertices.values()],edges}];
 for(const room of ['interior-sw','interior-se']){
  const m=anvilleSouthernInteriorJoin(areaId,route,room),d=doors.find(x=>x.room===room);if(!m?.localJoinCandidate||!d?.localMatched)continue;
  maps.push({id:d.matReference,section:room,label:room==='interior-sw'?'Southwestern house interior':'Southeastern house interior',vertices:m.positions.map(p=>({reference:d.matReference,col:p.col,row:p.row,observations:p.times.map(time=>({source:m.source,time})),tileVerified:false})),edges:m.edges.map(e=>({...e,from:{reference:d.matReference,...e.from},to:{reference:d.matReference,...e.to}}))});
 }
 const crossings=doors.filter(d=>d.localMatched&&maps.some(m=>m.id===d.matReference)).flatMap(d=>{
  const outside={reference:ref,col:d.id==='sw'?0:9,row:0},mat={reference:d.matReference,col:0,row:0};
  return [{id:d.id+'-house-entry',from:outside,to:mat,observed:true,source:d.entry,conditional:true,routable:false},{id:d.id+'-house-exit',from:mat,to:outside,observed:true,source:d.exit,conditional:true,routable:false}];
 });
 return {maps,crossings,vertices:maps.reduce((n,m)=>n+m.vertices.length,0),edges:maps.reduce((n,m)=>n+m.edges.length,0),globalExteriorMatched:false,complete:false,routable:false};
}
function anvilleSouthernLocalPanel(route,selected,state){
 const local=anvilleSouthernLocalNetwork(anvilleId,route);if(!local)return '';
 const m=local.maps.find(m=>m.section===selected);if(!m)return '';
 const preview=anvilleExteriorPreview(anvilleId,route,state,true,true),v=m.vertices;
 const minX=Math.min(...v.map(p=>p.col)),maxX=Math.max(...v.map(p=>p.col)),minY=Math.min(...v.map(p=>p.row)),maxY=Math.max(...v.map(p=>p.row)),scale=28,xy=p=>[(p.col-minX+.5)*scale+8,(p.row-minY+.5)*scale+8];
 const tiles=v.map(p=>{const [x,y]=xy(p);return '<rect data-anville-preview-action="pick" data-anville-preview-value="'+escape(p.reference+':'+p.col+','+p.row)+'" x="'+(x-13)+'" y="'+(y-13)+'" width="26" height="26" fill="#79c89b" fill-opacity=".6" stroke="#afc4b6" style="cursor:pointer"><title>'+p.col+','+p.row+' · candidate</title></rect>'}).join('');
 const lines=m.edges.map(e=>{const [x,y]=xy(e.from),[u,w]=xy(e.to);return '<path d="M'+x+' '+y+'L'+u+' '+w+'" stroke="#d7f4e1" stroke-width="1.2" stroke-dasharray="3 2" pointer-events="none"/>'}).join('');
 const pins=[['S',preview.start],['D',preview.end]].filter(p=>p[1]?.plane===m.id).map(([label,p])=>{const [x,y]=xy(p);return '<g pointer-events="none"><circle cx="'+x+'" cy="'+y+'" r="8" fill="#203b4d" stroke="#fff"/><text x="'+x+'" y="'+(y+3)+'" fill="#fff" text-anchor="middle" font-size="9">'+label+'</text></g>'}).join('');
 const doors=local.crossings.filter(d=>d.from.reference===m.id&&d.id.endsWith('-entry')).map(d=>{const [x,y]=xy(d.from);return '<text x="'+x+'" y="'+(y-9)+'" font-size="8" text-anchor="middle" fill="white" pointer-events="none">'+(d.id.startsWith('sw')?'SW':'SE')+'</text>'}).join('');
 return '<section data-anville-southern-local-network="'+escape(m.id)+'"><h4>'+escape(m.label)+' — local navigation preview</h4><p>'+v.length+' candidate positions · '+m.edges.length+' directed relative movements. Not connected to northern town grid.</p><svg role="img" aria-label="Southern local candidate movement map" viewBox="0 0 '+((maxX-minX+1)*scale+16)+' '+((maxY-minY+1)*scale+16)+'" style="display:block;width:100%;max-width:520px;background:#26343d;margin:auto">'+tiles+lines+anvillePreviewHighlightSvg(preview,state,m.id,xy,'data-anville-southern-preview-line')+doors+pins+'</svg><div class="flex"><button type="button" data-builtin-room="south-edge">Southern exterior</button><button type="button" data-builtin-room="interior-sw">SW house</button><button type="button" data-builtin-room="interior-se">SE house</button></div>'+anvillePreviewControls(preview,state,selected)+'</section>';
}
function anvilleSouthwestOutsideLoopPanel(route,selected){
 if(!['town','interior-sw'].includes(selected))return '';
 const q=anvilleSouthwestOutsideLoop(anvilleId,route);if(!q)return '';
 const xy=p=>[(p.col+5)*38+24,p.row*38+28],marks=q.positions.map(p=>{const [x,y]=xy(p);return '<circle cx="'+x+'" cy="'+y+'" r="5" fill="#79c89b"><title>'+p.col+','+p.row+' · '+p.times.join('/')+'s</title></circle>'}).join('');
 const line=q.edges.map(e=>{const [x,y]=xy(e.from),[u,v]=xy(e.to);return '<path d="M'+x+' '+y+'L'+u+' '+v+'" fill="none" stroke="#e7c779" stroke-width="2.5" marker-end="url(#anville-sw-loop-arrow)"/>'}).join('');
 return '<section data-anville-sw-outside-loop><h4>Southwestern exterior local loop</h4><p>'+q.positions.length+' candidate standing positions · '+q.edges.length+' recorded relative movements. Return match '+Math.hypot(...q.closure.delta).toFixed(3)+' resized pixels; '+q.closure.held+'/'+q.closure.total+' held-out agreement.</p><svg role="img" aria-label="Southwestern local loop, separate from town origin" viewBox="0 0 240 96" style="display:block;width:100%;max-width:420px;margin:auto;background:#26343d"><defs><marker id="anville-sw-loop-arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5Z" fill="#e7c779"/></marker></defs>'+line+marks+'</svg><p>Five west, one south, five east, one north. Local reference at the southwestern doorway. Individual movement fits have low consensus; no town-coordinate join or production path inferred.</p></section>';
}
function anvilleSouthernDoorMatchPanel(route,selected){
 const q=anvilleSouthernDoorMatches(anvilleId,route).filter(d=>selected==='town'||d.room===selected);
 if(!q.length)return '';
 return '<section data-anville-southern-door-matches><h4>Southern house local doorway matches</h4>'+q.map(d=>'<div class="vrow"><div><b>'+escape(d.room==='interior-sw'?'Southwestern house':'Southeastern house')+'</b><p>'+d.exteriorMatches.filter(m=>m.accepted).length+' accepted exterior comparisons · '+d.matMatches.filter(m=>m.accepted).length+' accepted mat comparisons. Both directions recorded. Local origins matched; town-grid link and exact trigger remain unknown.</p></div><button type="button" data-builtin-room="'+(selected==='town'?d.room:'town')+'">Inspect '+(selected==='town'?'interior':'town')+'</button></div>').join('')+'<small>Local doorway references only, not selectable route edges.</small></section>';
}
function anvillePassageReadiness(areaId,route){
 const g=anvilleSectionGraph(areaId,route),rail=anvilleRailwayPassages(areaId,route);
 if(!g||!rail)return [];
 const northIn=anvilleNorthDoorEntry(areaId,route),northOut=anvilleNorthDoorConnection(areaId,route),south=anvilleSouthernDoorMatches(areaId,route),network=anvilleSouthernLocalNetwork(areaId,route),approaches=anvilleStairApproachMatches(areaId,route);
 return g.edges.map(e=>{
  const matched=e.id==='n-in'?northIn:e.id==='n-out'?northOut:null,stair=rail.passages.find(p=>p.id===e.id);
  const local=south.find(d=>d.localMatched&&e.id.startsWith(d.id+'-'));
  const level=matched?'matched candidate endpoints':local?'matched local doorway references':stair?'recorded elevation passage':'recorded section passage';
  const roomMap=local&&network?.maps.find(m=>m.id===local.matReference);
  const crossing=local&&network?.crossings.find(c=>c.id===local.id+'-house-'+(e.id.endsWith('-in')?'entry':'exit'));
  const localPreview=roomMap&&crossing?{positions:roomMap.vertices.length,directedMovements:roomMap.edges.length,from:{...crossing.from},to:{...crossing.to},conditional:true}:null;
  const approachEvidence=stair&&approaches?{source:approaches.source,lowerMatches:approaches.lower.samples.filter(s=>s.accepted).length,upperMatches:approaches.upper.samples.filter(s=>s.accepted).length,descentWindow:[...approaches.descentWindow],firstLandingMatched:approaches.firstLandingMatched,descentMotionIntervals:stair.id==='stairs-down'?approaches.descentTrace.intervals.length:null}:null;
  return {id:e.id,from:e.from,to:e.to,kind:e.kind,level,departure:matched?{...matched.from}:null,arrival:matched?{...matched.to}:null,localEndpoints:local?{outside:{...local.outside},mat:{...local.mat},globalExteriorMatched:false}:null,localPreview,approachEvidence,repeatWindowCount:stair?.repeatWindows.length||0,missing:matched?['exact trigger tile','collision verification']:local?['town grid alignment',localPreview?'remaining interior coverage and collision review':'interior walking grid','exact trigger tile','collision verification']:stair?['exact upper and lower landing tiles','counted stair movements','collision verification']:['matched departure and arrival tiles','current access verification'],previewOnly:true,routable:false};
 });
}
// Reopened Movie 8: sequential half-second views. Same-stop matches
// near stair ends do not establish first/last stair input tiles.
function anvilleStairApproachMatches(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const read=(reference,rows)=>rows.map(([time,x,y,held,total])=>({reference,time,delta:[x,y],held,total,accepted:held/total>=.85&&Math.hypot(x,y)<.15}));
 const lower=read(60,[[59,.098,-30.914,27,91],[59.5,.017,.003,269,278],[60.5,.005,-.001,337,342],[65,-.001,-.013,263,278],[66,.007,-.01,275,283],[114.5,30.379,.073,44,102],[115,.018,-.009,255,273],[120,-.08,10.558,105,135]]);
 const upper=read(46,[[46.5,-.011,-.005,297,328],[47,-.001,-.004,305,327],[48,.06,15.272,66,158],[49,-.038,31.67,42,127],[99,65.234,.161,45,158],[99.5,67.099,-.146,34,154],[112.5,32.381,-.056,66,173]]);
 // Reopened 45–62s, nominal 4 fps. Visually inspected the player and
 // staircase; adjacent static 31px patches (12 centers, outside player)
 // matched within ±40px vertically and ±2px horizontally, NCC > .8.
 // Median integer camera shifts separate five motion bursts. Perspective
 // and periodic stair texture make these screen shifts, not game tiles.
 const stops=[
  {window:[46,47.75],plane:'bridge-upper',cumulativeCameraY:0},
  {window:[48.5,50.75],plane:'station-stairs',cumulativeCameraY:-28.5},
  {window:[51.25,53.5],plane:'station-stairs',cumulativeCameraY:-64},
  {window:[54.25,56.25],plane:'station-stairs',cumulativeCameraY:-98.5},
  {window:[57,59.25],plane:'station-stairs',cumulativeCameraY:-146.5},
  {window:[59.75,61],plane:'station-lower',cumulativeCameraY:-178.5}
 ].map((p,i)=>({...p,id:'descent-stop-'+i,exactTile:null,tileVerified:false}));
 const descentTrace={sampleRate:4,window:[45,62],stops,intervals:stops.slice(1).map((p,i)=>({from:stops[i].id,to:p.id,window:[stops[i].window[1],p.window[0]],direction:'southward descent',approximateCameraY:p.cumulativeCameraY-stops[i].cumulativeCameraY,gameSteps:null,routable:false})),upperReferenceTime:46,lowerReferenceTime:60,continuousObserved:true,gameStepCount:null,triggerTiles:null,reverseInferred:false,routable:false};
 return {descentTrace,source:'My Movie 8.mov',resolution:[960,442],lower:{reference:'local platform reference',point:{col:0,row:0},samples:lower},upper:{reference:'local bridge reference',point:{col:0,row:1},samples:upper},descentWindow:[47,59.5],upperApproachMatched:true,lowerApproachMatched:true,firstLandingMatched:false,stairTileCount:null,tileVerified:false,routable:false};
}
function anvilleStairApproachPanel(route){
 const q=anvilleStairApproachMatches(anvilleId,route);if(!q)return '';
 const trace=q.descentTrace,diagram=trace.stops.map((p,i)=>'<g><circle cx="44" cy="'+(18+i*24)+'" r="5" fill="#79c89b"/><text x="58" y="'+(22+i*24)+'" fill="currentColor" font-size="10">'+escape(p.window.join('–')+'s · '+p.plane)+'</text></g>').join('');
 return '<section data-anville-stair-approaches><h4>Repeated stair approach standing views</h4><p>Upper bridge: '+q.upper.samples.filter(s=>s.accepted).length+' accepted stationary comparisons to 46s. Lower platform: '+q.lower.samples.filter(s=>s.accepted).length+' accepted stationary comparisons to 60s, including 115s after a later traversal.</p><p>47–59.5s descent connects the vicinity of these references. The first actual landing tile, exact upper trigger and count of stair movements are still unknown; no tile route edge added.</p><details data-anville-descent-trace><summary>Continuous recorded descent · '+trace.stops.length+' paused views, '+trace.intervals.length+' motion intervals</summary><svg role="img" aria-label="Recorded stair descent sequence, not a tile scale" viewBox="0 0 245 160" style="display:block;width:100%;max-width:340px;margin:auto"><path d="M44 18V138" stroke="#79c89b" stroke-width="2"/>'+diagram+'</svg><p>Upper approach at 46s to lower approach at 60s, through four intermediate paused views. Five observed southward motion intervals. This is an ordered passage trace, not a game-tile count; exact first landing and triggers remain unknown. No reverse traversal inferred from this clip segment.</p></details></section>';
}
function anvilleRailwayPassagePanel(route,selected){
 const q=anvilleRailwayPassages(anvilleId,route);if(!q||!['station','rail-yard'].includes(selected))return '';
 const p=q.passages.map(p=>'<div class="vrow" data-anville-railway-passage="'+p.id+'"><div><b>'+ (p.id==='stairs-up'?'Ascend to bridge':'Descend to station')+'</b><p>'+p.samples.length+' measured moving frames; '+p.repeatWindows.length+' additional alternating visit windows in Movie 8. Landing tiles and stair count unknown.</p></div><button type="button" data-builtin-room="'+(p.id==='stairs-up'?'rail-yard':'station')+'">Inspect destination level</button></div>').join('');
 return '<section data-anville-railway-passages><h4>Railway level connections</h4><p>Lower platform → staircase → upper bridge, with separately recorded return. Railway below the deck is a distinct, unconnected plane.</p>'+p+'<small>Repeated visits are not counted individual stair movements. Exact landings remain unresolved.</small></section>';
}
function anvillePassageReadinessPanel(route,selected){
 const g=anvilleSectionGraph(anvilleId,route),q=anvillePassageReadiness(anvilleId,route);if(!g||!q.length)return '';
 const node=g.nodes.find(n=>n.view===selected),rows=q.filter(p=>p.from===node?.id);
 if(!rows.length)return '';
 return '<details data-anville-passage-readiness><summary>Transition verification · '+rows.filter(p=>p.departure&&p.arrival).length+' town-aligned candidate pairs · '+rows.filter(p=>p.localPreview).length+' local preview pairs · '+rows.filter(p=>p.approachEvidence).length+' stair approaches</summary>'+rows.map(p=>'<div class="vrow" data-anville-passage-status="'+escape(p.id)+'"><div><b>'+escape(g.nodes.find(n=>n.id===p.to).label)+'</b><p>'+escape(p.level)+'</p>'+(p.localPreview?'<p>Existing local preview: '+p.localPreview.positions+' interior positions, '+p.localPreview.directedMovements+' directed movements. Not town-aligned.</p>':'')+(p.approachEvidence?'<p>Existing repeated approach matches: '+p.approachEvidence.lowerMatches+' lower, '+p.approachEvidence.upperMatches+' upper. Exact landing not matched.'+(p.approachEvidence.descentMotionIntervals?' Continuous descent: '+p.approachEvidence.descentMotionIntervals+' observed motion intervals; game-step count unknown.':'')+'</p>':'')+'<small>Still needed: '+escape(p.missing.join('; '))+'</small></div></div>').join('')+'<small>Matched candidate endpoints are not certified production routes.</small></details>';
}
function anvilleStairPanel(route){
 const q=anvilleStairReview(anvilleId,route);if(!q)return '';
 const y=p=>116-72*p.projectedProgress;
 const marks=(samples,x,color)=>samples.map(p=>'<g><circle cx="'+x+'" cy="'+y(p)+'" r="3.2" fill="'+color+'"><title>'+p.time+'s · projected progress '+(100*p.projectedProgress).toFixed(0)+'%</title></circle></g>').join('');
 return '<section data-anville-stair-review><h4>Station ↔ bridge staircase — recorded elevation connection</h4><svg role="img" aria-label="Schematic of platform and bridge levels connected by staircase; railway separate" viewBox="0 0 300 165" style="display:block;width:100%;max-width:430px;background:#26343d;margin:auto"><g fill="#b4a383" stroke="#e3d2b2"><path d="M12 116H98V130H12Z"/><path d="M98 116L168 44H210V57H175L104 130H98Z"/><path d="M168 44H286V57H168Z"/></g><path d="M177 126H287M177 135H287" stroke="#8999a3" stroke-width="2" stroke-dasharray="6 3"/><g fill="white" font-size="9"><text x="15" y="108">Station platform</text><text x="188" y="35">Bridge deck</text><text x="182" y="148">Rail below — separate</text><text x="100" y="24">Stairs</text></g>'+marks(q.ascent,132,'#77d5ff')+marks(q.descent,146,'#f2cb76')+'</svg><p>Blue: four sampled ascent frames (23–23.6s). Amber: five sampled descent frames (200–200.8s). Their measured image progression is monotonic in opposite directions. The points are moving samples, not standing tiles. The lower and upper landing views confirm both directional section connections.</p><p>Recorded approach: lower platform → stairs → bridge; return: bridge → stairs → lower platform. The railway below has no observed walking connection. No stair tile count, exact endpoint, world height or route certification is inferred.</p><div class="flex"><button type="button" data-builtin-room="station">Inspect lower platform</button><button type="button" data-builtin-room="rail-yard">Inspect upper bridge</button></div><details><summary>Measured stair samples</summary><ol>'+[...q.ascent,...q.descent].map(s=>'<li>'+s.time+'s · '+(100*s.projectedProgress).toFixed(1)+'% projected progress</li>').join('')+'</ol></details></section>';
}
function anvilleStationSlabPanel(route,landmarks){
 const q=anvilleStationSlabs(anvilleId,route);if(!q)return '';
 const pos=q.frames.map(f=>({x:20+f.slabPosition[0]*80,y:20+f.slabPosition[1]*80,time:f.time}));
 const grid=[0,1,2,3].map(i=>'<rect x="'+(20+i%2*80)+'" y="'+(20+Math.floor(i/2)*80)+'" width="80" height="80" fill="#a39b87" stroke="#d2cbbb" stroke-width="2"/>').join('');
 const marks=pos.map(p=>'<g data-anville-station-sample><circle cx="'+p.x+'" cy="'+p.y+'" r="5" fill="#93d9ff" stroke="#26343d"/><text x="'+(p.x+8)+'" y="'+(p.y-8)+'" fill="white" font-size="10">'+p.time+'s</text></g>').join('');
 return '<section data-anville-station-slabs><h4>Lower station platform — measured paving patch</h4><p>Two registered camera views, 18s and 22s. Four visible paving slabs; five held-out seam intersections per frame. Maximum observed residual '+q.maxHeldOutError.toFixed(3)+' slab units. This is a local visual fit, not a bound on world-coordinate accuracy.</p><svg role="img" aria-label="Rectified two by two paving slab patch and two observed player positions, not game tiles" viewBox="0 0 200 200" style="display:block;width:100%;max-width:280px;margin:auto;background:#26343d">'+grid+(landmarks?marks:'')+'</svg><p>Relative sampled displacement: '+q.relativeDelta[0].toFixed(2)+' slabs horizontally and '+q.relativeDelta[1].toFixed(2)+' slabs vertically. '+escape(q.assumption)+'. Positions are separate samples, not a straight-line route.</p><small>No movement grid, collision mask or exact train/stair trigger generated.</small></section>';
}
// A coarse navigation aid based solely on separately observed connections.
// This is a section sequence, not a tile path or a current access guarantee.
const anvilleSectionNodes=[
 {id:'gear',label:'Nimbasa Gear Station',observed:'Nimbasa Gear Station',external:true,x:120,y:22},
 {id:'station',label:'Lower station',observed:'Anville lower station',view:'station',x:120,y:88},
 {id:'bridge',label:'Turntable bridge',observed:'Turntable bridge',view:'rail-yard',x:120,y:154},
 {id:'town',label:'Town paths',observed:'Town paths',view:'town',x:120,y:220},
 {id:'south',label:'South paths',observed:'Southern exterior',view:'south-edge',x:80,y:294},
 {id:'sw',label:'SW house',observed:'Southwestern house',view:'interior-sw',x:40,y:368},
 {id:'se',label:'SE house',observed:'Southeastern house',view:'interior-se',x:120,y:368},
 {id:'north',label:'North house',observed:'Northern house',view:'interior-n',x:200,y:294}
];
function anvilleSectionGraph(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const nodes=anvilleSectionNodes.map(n=>({...n})),byName=new Map(nodes.map(n=>[n.observed,n.id]));
 const edges=anvilleObservedTransitions(areaId,route).map(e=>{
  let from=byName.get(e.from),to=byName.get(e.to);
  // Southern house doors belong to the observed southern exterior,
  // not the northern town path. Retain original evidence and IDs.
  if(['sw','se'].includes(from)&&to==='town')to='south';
  if(['sw','se'].includes(to)&&from==='town')from='south';
  return {...e,from,to};
 });
 // Both directions were separately observed: Movie 7 north doorway
 // to southwest frontage; Movie 8 southeast frontage to central paths.
 // The repeat stationary match in Movie 7 (25.375 vs 37.5s: 303/320
 // feature matches within 0.7 source px) removes a detour ambiguity,
 // not the missing common tile origin. No tile edges are created.
 edges.push(
  {id:'town-south',kind:'walk',from:'town',to:'south',source:'My Movie 7.mov',start:15.5,end:42.875,fromTile:null,toTile:null,tileVerified:false,routable:false},
  {id:'south-town',kind:'walk',from:'south',to:'town',source:'My Movie 8.mov',start:18,end:22,fromTile:null,toTile:null,tileVerified:false,routable:false}
 );
 return {nodes,edges,tileVerified:false,routable:false,notice:'Historical section connections only. Access and exact movement tiles are not certified.'};
}
function anvilleSectionSequence(areaId,route,from,to){
 const graph=anvilleSectionGraph(areaId,route);
 const missing={status:'Unknown section',sections:[],transitions:[],previewOnly:true};
 if(!graph||!graph.nodes.some(n=>n.id===from)||!graph.nodes.some(n=>n.id===to))return missing;
 const prev=new Map([[from,null]]),queue=[from];
 for(let i=0;i<queue.length;i++){
  const current=queue[i];
  if(current===to){
   const sections=[],transitions=[];let v=to;
   while(v!==null){sections.push(graph.nodes.find(n=>n.id===v));const edge=prev.get(v);if(edge)transitions.push(edge);v=edge?edge.from:null}
   return {status:'Observed section sequence',sections:sections.reverse(),transitions:transitions.reverse(),previewOnly:true};
  }
  for(const edge of graph.edges.filter(e=>e.from===current))if(!prev.has(edge.to)){prev.set(edge.to,edge);queue.push(edge.to)}
 }
 return {status:'No observed section sequence',sections:[],transitions:[],previewOnly:true};
}
// Links for inspecting the next recorded section, not live travel or
// automatic movement. Sections without graph nodes stay unresolved.
function anvilleSectionLinks(areaId,route,selected){
 const g=anvilleSectionGraph(areaId,route);
 if(!g)return [];
 const from=g.nodes.find(n=>n.view===selected);if(!from)return [];
 return g.edges.filter(e=>e.from===from.id).map(e=>{
  const to=g.nodes.find(n=>n.id===e.to);
  return {id:e.id,view:to.view||null,label:to.label,kind:e.kind,external:!!to.external,tileVerified:false,routable:false};
 });
}
// Player-facing section previews use the selected map view, never
// inferred player position. Do not substitute an unobserved sub-zone.
function anvilleDestinationPreviews(areaId,route,selected){
 const graph=anvilleSectionGraph(areaId,route);if(!graph)return [];
 const origin=graph.nodes.find(n=>n.view===selected);
 const destinations=[
  {id:'rare-candy',target:'se',label:'Depot Agent / Rare Candy',note:'Gift observed; availability depends on player progress.'},
  {id:'weekend-trades',target:'sw',label:'Weekend item exchanges',note:'Trading dialogue observed; current requirements unverified.'},
  {id:'train-operations',target:'north',label:'Northern house',note:'Train operations and turntable dialogue.'},
  {id:'turntable',target:'bridge',label:'Turntable bridge',note:'Recorded upper-level approach.'},
  {id:'return-train',target:'station',label:'Return train to Nimbasa',note:'Train return observed from lower station.'}
 ];
 return destinations.map(d=>{
  const target=graph.nodes.find(n=>n.id===d.target);
  const sequence=origin?anvilleSectionSequence(areaId,route,origin.id,d.target):null;
  const known=!!sequence?.sections.length,steps=known?sequence.sections.map(n=>({id:n.id,label:n.label,view:n.view||null})):[];
  const next=steps[1]||null;
  return {...d,destinationView:target.view,originView:origin?.view||null,steps,nextView:next?.view||null,transitionCount:known?sequence.transitions.length:null,status:!origin?'Selected view has no recorded connection':!known?'No observed section sequence':steps.length===1?'Selected section contains destination':'Recorded section approach',previewOnly:true,tileVerified:false,routable:false};
 });
}
// Persist only a destination ID, not a claimed player position or completion.
// Recompute the section preview whenever the selected map changes.
function anvilleDestinationAction(areaId,route,selection,action,destinationId){
 if(areaId!==anvilleId||route?.id!==anvilleId||!selection||typeof selection!=='object')return null;
 const selected=activeRoom(areaId,selection.selected,null,route)?.id;
 if(!selected)return null;
 const previews=anvilleDestinationPreviews(areaId,route,selected);
 if(action==='clear')return {selected,destination:null};
 if(action==='choose'){
  const target=previews.find(p=>p.id===destinationId);
  return target?{selected,destination:target.id}:null;
 }
 const target=previews.find(p=>p.id===selection.destination);
 if(!target)return null;
 if(action==='next'&&target.nextView)return {selected:target.nextView,destination:target.id};
 if(action==='inspect'&&target.destinationView!==selected)return {selected:target.destinationView,destination:target.id};
 return null;
}
function anvilleActiveDestinationPanel(rows,destination){
 const d=rows.find(v=>v.id===destination);if(!d)return '';
 return '<section data-anville-active-destination="'+escape(d.id)+'"><h4>Selected destination: '+escape(d.label)+'</h4><p>'+escape(d.status)+'</p>'+(d.transitionCount===0?'<p>Destination map selected. In-game arrival, interaction and collection are not confirmed.</p>':d.steps.length>1?'<p>'+escape(d.steps.map(s=>s.label).join(' → '))+'</p><p>'+d.transitionCount+' remaining section '+(d.transitionCount===1?'change':'changes')+' in this preview.</p>':'<p>No recorded approach from this selected map. Inspect the destination directly or select a recorded section.</p>')+'<div class="flex">'+(d.nextView?'<button type="button" data-anville-destination-action="next">Inspect next section</button>':'')+(d.transitionCount!==0?'<button type="button" data-anville-destination-action="inspect">Inspect destination map</button>':'')+'<button type="button" data-anville-destination-action="clear">Clear destination</button></div><small>Map inspection only; not live player movement.</small></section>';
}
function anvilleDestinationPanel(route,selected,destination){
 const rows=anvilleDestinationPreviews(anvilleId,route,selected);
 if(!rows.length)return '';
 return '<section data-anville-destinations><h4>Find a destination</h4><p>From the selected map section, not your detected position. Select a destination to inspect its recorded approach.</p>'+rows.map(d=>'<details data-anville-destination="'+escape(d.id)+'"><summary>'+escape(d.label)+(d.transitionCount===null?'':d.transitionCount===0?' · selected section':' · '+d.transitionCount+' section '+(d.transitionCount===1?'change':'changes'))+'</summary><p>'+escape(d.note)+'</p><p>'+escape(d.status)+'</p>'+(d.steps.length>1?'<ol>'+d.steps.map(s=>'<li>'+escape(s.label)+'</li>').join('')+'</ol>':'')+(d.nextView?'<button type="button" data-builtin-room="'+escape(d.nextView)+'">Inspect next section</button>':'')+(d.destinationView!==selected?'<button type="button" data-builtin-room="'+escape(d.destinationView)+'">Inspect destination map</button>':'')+'<button type="button" data-anville-destination-action="choose" data-anville-destination-id="'+escape(d.id)+'" aria-pressed="'+(destination===d.id)+'">'+(destination===d.id?'Destination selected':'Keep destination selected')+'</button></details>').join('')+'<small>Historical section sequence only. Exact tile route, current access and rewards are not verified.</small></section>';
}
function anvilleSectionLinksPanel(route,selected){
 const links=anvilleSectionLinks(anvilleId,route,selected);
 if(!links.length)return '<p data-anville-next-sections>No recorded section connection is assigned to this view. Use the overview to inspect other sections.</p>';
 return '<section data-anville-next-sections><h4>Connected sections</h4><div class="flex">'+links.map(l=>l.view?'<button type="button" data-builtin-room="'+escape(l.view)+'">'+escape(l.label)+' · '+escape(l.kind)+'</button>':'<span>'+escape(l.label)+' · '+escape(l.kind)+' (external area)</span>').join('')+'</div><small>Inspect recorded section connections; not live directions or exact tile routes.</small></section>';
}
function anvilleSectionGraphPanel(route,selected){
 const g=anvilleSectionGraph(anvilleId,route);if(!g)return '';
 const by=new Map(g.nodes.map(n=>[n.id,n])),pairs=new Map();
 for(const e of g.edges){
  const key=[e.from,e.to].sort().join('|');
  if(!pairs.has(key))pairs.set(key,[]);
  pairs.get(key).push(e);
 }
 const links=[...pairs.values()].map(list=>{
  const e=list[0],a=by.get(e.from),b=by.get(e.to),reverse=list.some(r=>r.from===e.to&&r.to===e.from);
  const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
  return '<g data-anville-section-link="'+escape(e.id)+'"><path d="M'+a.x+' '+a.y+'L'+b.x+' '+b.y+'" fill="none" stroke="#8798a1" stroke-width="2"/><text x="'+mx+'" y="'+(my-4)+'" text-anchor="middle" fill="#d4e1e5" font-size="8">'+escape(e.kind)+(reverse?' ↔':' →')+'</text></g>';
 }).join('');
 const boxes=g.nodes.map(n=>'<g data-anville-section-node="'+n.id+'"><rect x="'+(n.x-37)+'" y="'+(n.y-13)+'" width="74" height="26" rx="5" fill="'+(n.view===selected?'#675c36':'#435762')+'" stroke="'+(n.view===selected?'#ffe292':'#8da5ac')+'"/><text x="'+n.x+'" y="'+(n.y+3)+'" text-anchor="middle" fill="white" font-size="'+(n.external?'6.4':'8')+'">'+escape(n.label)+'</text></g>').join('');
 const destinations=g.nodes.filter(n=>n.view).map(n=>'<button type="button" data-builtin-room="'+n.view+'" aria-pressed="'+(n.view===selected)+'">'+escape(n.label)+'</button>').join('');
 const selectedNode=g.nodes.find(n=>n.view===selected);
 const seq=selectedNode?anvilleSectionSequence(anvilleId,route,'gear',selectedNode.id):null;
 return '<section data-anville-section-graph><h3>Observed section connections</h3><p>Choose a section below to inspect the map. The connection diagram is not a tile route; both arrow directions are shown only when each was recorded.</p><svg role="img" aria-label="Anville recorded section connections, not to scale" viewBox="0 0 240 390" style="width:100%;max-width:360px;display:block;margin:auto;background:#26343d">'+links+boxes+'</svg><div class="flex" role="group" aria-label="Inspect recorded section">'+destinations+'</div>'+(seq&&seq.sections.length?'<p><b>Recorded approach sequence:</b> '+escape(seq.sections.map(n=>n.label).join(' → '))+'</p>':'')+'<small>Not live directions; current access, tile alignment and collision are unverified. Fly, raid den and traders have no verified connection in this diagram.</small></section>';
}
// Owner recording 2, exterior ground around northern house, 138–180s.
// Native frames registered directly to 140s using ground-color masked
// SIFT, RANSAC and held-out feature matches. Roof/tree tops are not
// treated as ground; apparent integer positions remain conditional.
const anvilleExteriorSamples=[
 [138,0,1,.11,77.11,218,55,79],[140,0,0,0,0,776,194,194],[142,0,0,-.01,-.02,620,156,164],
 [144,0,-1,.04,-71.79,205,54,77],[146,0,-1,.22,-71.88,211,48,77],[148,-1,-2,-86.63,-138.44,91,25,46],
 [150,null,null,-63.91,-138.49,106,37,48],[152,1,-2,86.95,-138.93,179,41,71],[154,2,-2,173.94,-138.98,152,34,67],
 [156,4,-2,347.92,-139.06,91,23,52],[158,5,-2,434.91,-139.07,58,18,46],
 [160,5,0,466.32,-.11,57,18,37],[162,4,0,372.77,.01,85,23,43],[164,2,0,185.79,-.20,220,56,81],
 [166,1,0,93,-.02,320,87,106],[168,0,0,-.01,-.01,629,159,166],[170,null,null,129.62,.05,292,79,104],
 [172,3,0,279.27,.06,153,42,61],[174,4,0,372.5,-.07,87,21,43],[176,4,0,372.59,.02,87,23,43],
 [178,4,0,372.29,-.08,89,21,43],[180,5,0,465.89,.05,60,14,40]
];
const anvilleExteriorPolygons=[
 {id:'path',kind:'path',label:'Visible pale path',points:[[.83,-3.36],[2.18,-4.08],[3.06,-3.09],[3.06,1.29],[3.04,5.8],[.42,5.81],[.78,1.82]]},
 {id:'north-house-front',kind:'structure',label:'North house front ground appearance',points:[[-4.83,3.78],[-.86,3.85],[-.81,4.14],[-2.04,5.03],[-4.78,4.48]]},
 {id:'grass-east',kind:'grass',label:'Eastern grass patch',points:[[3.7,-1.85],[5.91,-2.09],[5.61,2.1],[4.33,3.18],[3.59,2.37]]},
 {id:'north-grass',kind:'grass',label:'Northern grass patch',points:[[-1.62,-6.08],[.81,-5.79],[.86,-3.73],[-1.6,-3.71]]},
 {id:'tree-boundary',kind:'vegetation',label:'Approximate tree belt appearance; not collision',points:[[7.7,-3.72],[6,-1.72],[5.87,1.24],[6.48,3.3],[6.8,5.25],[7.9,5.77],[11.25,-3.71]]},
 {id:'north-fence',kind:'structure',label:'Distant fence appearance; extrapolated',points:[[1.75,-9.29],[6.65,-9.36],[6.43,-8.15],[1.67,-8.09]]}
];
function anvilleExteriorLattice(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const H=[92.04036507689055,-46.8010533552307,1311.022460179763,-.40363414911217477,52.376676791631304,614.9811638886426,-.0006519239150421748,-.035648274727390926,1];
 const project=(col,row)=>{const z=H[6]*col+H[7]*row+1;return [(H[0]*col+H[1]*row+H[2])/z-1311,(H[3]*col+H[4]*row+H[5])/z-615]};
 const sample=([time,col,row,x,y,fit,held,total])=>{const p=col===null?null:project(col,row);return {time,col,row,delta:[x,y],fit,held,total,residual:p?Math.hypot(p[0]-x,p[1]-y):null,status:p?'candidate standing position':'intermediate motion',tileVerified:false}};
 const samples=anvilleExteriorSamples.map(sample),fit=samples.filter(s=>s.col!==null);
 const crossChecks=[[100,2,2,200.59,160.46,84,19,53],[112,2,1,192.75,77.21,144,36,74],[132,0,4,.79,347.29,50,20,45]].map(sample);
 const positions=new Map();
 for(const s of fit){const k=s.col+','+s.row;if(!positions.has(k))positions.set(k,{col:s.col,row:s.row,times:[]});positions.get(k).times.push(s.time)}
 // Observed sampled pairs only; multi-step gaps, mid-motion and returns
 // are not expanded into assumed route edges.
 const intervals=[[138,140],[142,144],[152,154],[156,158],[160,162],[164,166],[166,168],[172,174],[178,180]];
 const edges=intervals.map(([start,end])=>{const a=fit.find(s=>s.time===start),b=fit.find(s=>s.time===end);if(!a||!b||Math.abs(a.col-b.col)+Math.abs(a.row-b.row)!==1)throw Error('Invalid exterior review interval');return {from:{col:a.col,row:a.row},to:{col:b.col,row:b.row},start,end,routable:false}});
 const features=anvilleExteriorPolygons.map(f=>({...f,points:f.points.map(p=>p.slice()),collision:'unknown',positionVerified:false}));
 return {referenceTime:140,width:2622,height:1206,transform:H,samples,crossChecks,positions:[...positions.values()],edges,features,maxFitResidual:Math.max(...fit.map(s=>s.residual)),fitCount:fit.length,doorway:{arrivalTime:59,referenceTime:60,relativeDelta:[-.43,-71.98],fit:209,held:45,total:73,registeredToLocalLattice:false,triggerTile:null,arrivalTile:null},tileVerified:false,routable:false,globalOrigin:null};
}
// Recording 2: local southern path centered on the 60s standing position.
// Sampled floor registrations, not game inputs. The 59s sample follows the
// observed northern-house exit. This ground plane is separate from indoors.
const anvilleSouthSamples=[
 [59,0,-1,1310.5741,543.01825],[60,0,0,1311,615],
 [64,0,2,1310.701,774.9513],[68,-1,2,1208.0779,774.0756],
 [80,0,0,1310.9971,615.0283],[84,1,1,1405.3022,691.5792],
 [88,1,3,1413.0079,858.1198],[92,0,3,1310.0688,863.946]
];
function anvilleSouthernLattice(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const H=[123.15347150319401,-46.903953690819904,1310.8425135747154,16.2375881160133,51.88524948765433,614.6905064207891,.02276841307030055,-.035750818819551576,1];
 const project=(col,row)=>{const z=H[6]*col+H[7]*row+1;return [(H[0]*col+H[1]*row+H[2])/z,(H[3]*col+H[4]*row+H[5])/z]};
 const samples=anvilleSouthSamples.map(([time,col,row,x,y])=>{const p=project(col,row);return {time,col,row,pixel:[x,y],residual:Math.hypot(p[0]-x,p[1]-y),tileVerified:false}});
 const points=new Map();
 for(const s of samples){const k=s.col+','+s.row;if(!points.has(k))points.set(k,{col:s.col,row:s.row,times:[]});points.get(k).times.push(s.time)}
 const adjacent=[[59,60],[64,68],[88,92]].map(([start,end])=>{const a=samples.find(s=>s.time===start),b=samples.find(s=>s.time===end);return {from:{col:a.col,row:a.row},to:{col:b.col,row:b.row},start,end,routable:false}});
 return {referenceTime:60,width:2622,height:1206,transform:H,samples,positions:[...points.values()],adjacent,maxFitResidual:Math.max(...samples.map(x=>x.residual)),arrival:{time:59,col:0,row:-1,positionVerified:false},excluded:[{time:72,reason:'Intermediate or noninteger projected position'},{time:76,reason:'Intermediate or noninteger projected position'}],tileVerified:false,routable:false,globalOrigin:null};
}
// Three alternative registration chains sharing the same 60<->96
// registration but using different overlap frames for the final alignment.
// Agreement is not independent authentication; disagreement prevents merging.
function anvilleExteriorStitchReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const variants=[
  {via:100,origin:[-3.158,6.088],arrival:[-3.160,5.051],repeat80:[-3.158,6.089],held96:[15,51],held140:[19,53]},
  {via:112,origin:[-2.554,2.382],arrival:[-2.556,1.430],repeat80:[-2.554,2.382],held96:[12,47],held140:[36,74]},
  {via:132,origin:[-3.000,5.968],arrival:[-3.003,4.957],repeat80:[-3.001,5.968],held96:[14,31],held140:[20,45]}
 ];
 const spread=field=>Math.max(...variants.flatMap(a=>variants.map(b=>Math.hypot(a[field][0]-b[field][0],a[field][1]-b[field][1]))));
 const originSpread=spread('origin'),arrivalSpread=spread('arrival');
 return {fromReference:60,toReference:140,sharedOverlap:96,sharedMatch:{inliers:37,held:11,total:22},variants,originSpread,arrivalSpread,agreementThreshold:.15,accepted:originSpread<=.15&&arrivalSpread<=.15,preferredForReview:132,proposedTranslation:[-3,6],proposedArrival:[-3,5],directArrival:{held:9,total:36,accepted:false},notice:'100s and 132s chains suggest a similar alignment, but the 112s chain materially disagrees. The shared registration is not independent. No automatic map merge or doorway route.',tileVerified:false,routable:false};
}
// Direct, manually identified ground contacts of the same northern house.
// Four frame pairs share local registration/calibration; not independent
// proof of exact tile alignment. Roofs and NPCs are excluded.
function anvilleExteriorAnchorReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const labels=['Left wall base','Left doorway post','Right doorway post','Right wall base','Shrub base'];
 const frames=[
  {from:60,to:140,deltas:[[-3.141,5.959],[-3.246,6.040],[-2.972,6.173],[-3.134,6.279],[-3.162,5.856]]},
  {from:60,to:132,deltas:[[-3.111,5.940],[-3.113,6.020],[-3.000,6.133],[-3.103,6.258],[-3.062,5.877]]},
  {from:64,to:140,deltas:[[-3.164,6.006],[-3.195,6.081],[-2.990,6.220],[-3.206,6.332],[-3.182,5.864]]},
  {from:64,to:132,deltas:[[-3.134,5.987],[-3.062,6.061],[-3.017,6.180],[-3.175,6.311],[-3.082,5.886]]}
 ];
 const translation=[-3,6];
 const comparisons=frames.map(f=>({...f,anchors:f.deltas.map((delta,i)=>({label:labels[i],delta:delta.slice(),residual:Math.hypot(delta[0]-translation[0],delta[1]-translation[1])}))}));
 return {comparisons,anchorCount:5,pairCount:4,translation,maxResidual:Math.max(...comparisons.flatMap(f=>f.anchors.map(a=>a.residual))),strictThreshold:.15,reviewOnly:true,accepted:false,tileVerified:false,routable:false,notice:'Manual landmarks favor (-3,6), but their projected discrepancies exceed the strict alignment threshold. The automatic overlap conflict is unresolved; do not merge world coordinates.'};
}
function anvilleExteriorComposite(areaId,route){
 const n=anvilleExteriorLattice(areaId,route),s=anvilleSouthernLattice(areaId,route),a=anvilleExteriorAnchorReview(areaId,route);
 if(!n||!s||!a)return null;
 const [dx,dy]=a.translation,translate=p=>[p[0]+dx,p[1]+dy];
 const southernFeatures=[
  {id:'south-visible-path',kind:'path',points:[[-6.98,-.74],[-2.64,-1.18],[-.01,-.82],[4.06,-1.27],[4.48,-4.07],[6.7,-4.4],[6.62,1.2],[1.97,1.72],[1.33,2.73],[1.59,6.41],[-2.47,5.93],[-2.16,2.42],[-2.55,1.8],[-6.49,1.09]]},
  {id:'south-house-front-appearance',kind:'structure',points:[[-1.68,-2.12],[2.23,-2.45],[2.91,-1.91],[1.2,-1.03],[-1.65,-1.53]]},
  {id:'south-shrub-appearance',kind:'vegetation',points:[[-3.01,-2.34],[-2.1,-2.42],[-2.03,-2.03],[-3.01,-1.95]]}
 ];
 const positions=[...n.positions.map(p=>({...p,source:'north',local:[p.col,p.row]})),...s.positions.map(p=>({...p,col:p.col+dx,row:p.row+dy,source:'south',local:[p.col,p.row]}))];
 const features=[...n.features.map(f=>({...f,source:'north'})),...southernFeatures.map(f=>({...f,points:f.points.map(translate),source:'south',collision:'unknown',positionVerified:false}))];
 return {translation:a.translation,positions,features,sourceGrids:2,doorwayCandidate:translate([s.arrival.col,s.arrival.row]),maxAnchorResidual:a.maxResidual,accepted:false,worldCoordinates:null,connections:[],tileVerified:false,routable:false};
}
function anvilleExteriorCompositePanel(route){
 const q=anvilleExteriorComposite(anvilleId,route);if(!q)return '';
 const scale=15,xy=p=>[(p[0]+11)*scale+8,(p[1]+10)*scale+8],points=p=>p.map(v=>xy(v).join(',')).join(' ');
 const colors={path:'#b6ac7f',structure:'#77838a',grass:'#76936a',vegetation:'#476a50'};
 const features=q.features.map(f=>'<polygon points="'+points(f.points)+'" fill="'+colors[f.kind]+'" fill-opacity="'+(f.source==='south'?'.62':'.8')+'" stroke="'+(f.source==='south'?'#f2cb76':'#92b9d0')+'" stroke-width="1.2"><title>'+escape(f.label||f.id)+' · '+f.source+' reference</title></polygon>').join('');
 const marks=q.positions.map(p=>{const [x,y]=xy([p.col,p.row]);return '<circle cx="'+x+'" cy="'+y+'" r="3.6" fill="'+(p.source==='north'?'#77d5ff':'#f2cb76')+'"><title>'+p.source+' · local '+p.local.join(', ')+'</title></circle>'}).join('');
 const [x,y]=xy(q.doorwayCandidate);
 return '<section data-anville-exterior-composite><h4>Combined exterior — provisional review</h4><p>Five manually matched house-ground features, four frame comparisons. The proposed southern offset is (-3,6); maximum landmark discrepancy '+q.maxAnchorResidual.toFixed(3)+' candidate tiles exceeds the strict 0.15 threshold. Both local grids remain separate.</p><svg role="img" aria-label="Provisional exterior overlay of two unmerged local grids" viewBox="0 0 355 370" style="display:block;width:100%;max-width:450px;background:#26343d;margin:auto">'+features+marks+'<circle cx="'+x+'" cy="'+y+'" r="6" fill="none" stroke="#fff" stroke-width="1.5"/><text x="'+(x+8)+'" y="'+(y-7)+'" font-size="8" fill="white">Exit candidate</text></svg><p>Blue: north reference; amber: south reference. The shared house and paths are approximate appearance outlines. The overlay is not a merged tile map; no cross-grid edges, collision or doorway trigger are generated.</p></section>';
}
function anvilleSouthernPanel(route){
 const q=anvilleSouthernLattice(anvilleId,route),s=anvilleExteriorStitchReview(anvilleId,route);if(!q||!s)return '';
 const scale=34,xy=p=>[(p.col+3.5)*scale+10,(p.row+1.5)*scale+10];
 const grid=[];for(let row=-1;row<=3;row++)for(let col=-3;col<=2;col++){const [x,y]=xy({col:col-.5,row:row-.5});grid.push('<rect x="'+x+'" y="'+y+'" width="'+scale+'" height="'+scale+'" fill="#32434b" stroke="#8698a0" stroke-opacity=".55"/>')}
 const lines=[...q.adjacent,...anvilleSouthernDenseReview(anvilleId,route).edges,...anvilleSouthernWestReview(anvilleId,route).edges,...anvilleWesternLoopReview(anvilleId,route).edges].map(e=>{const [x,y]=xy(e.from),[u,v]=xy(e.to);return '<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="#92c5dd" stroke-width="2" stroke-dasharray="3 2"/>'}).join('');
 const marks=anvilleSouthernExtendedPositions(anvilleId,route).map(p=>{const [x,y]=xy(p);return '<g><circle cx="'+x+'" cy="'+y+'" r="5" fill="'+(p.times.includes(59)?'#f2cb76':'#77d5ff')+'"/><text x="'+(x+7)+'" y="'+(y-7)+'" font-size="8" fill="white">'+escape(String(p.times[0]))+'s</text></g>'}).join('');
 return '<section data-anville-southern-lattice><h4>Southern paths and northern-house exit — local alignment</h4><p>'+q.samples.length+' stopped-position candidates, '+q.positions.length+' distinct positions; maximum fitted residual '+q.maxFitResidual.toFixed(2)+' px. The 59s exit arrival is a local candidate, not a certified doorway tile.</p><svg role="img" aria-label="Southern local candidate grid and sampled exterior positions" viewBox="0 0 224 190" style="display:block;width:100%;max-width:330px;background:#26343d;margin:auto">'+grid.join('')+lines+marks+'</svg><p>Dense 59–96s review adds four candidate positions and ten sampled intervals. Only adjacent sampled intervals are shown. Multi-tile gaps and intermediate positions are not expanded into inferred paths.</p><p>Western loop: four additional conditional positions and five recorded relative movement connections. Return to the 60.5s reference matches at 80s; the original global fit still drifts, so these are local step-count candidates only.</p><details data-anville-stitch-review><summary>Exterior overlap review — not merged</summary><p>'+escape(s.notice)+'</p><ol>'+s.variants.map(v=>'<li>Via '+v.via+'s: projected exit '+v.arrival.map(x=>x.toFixed(2)).join(', ')+' · held-out matches '+v.held96.join('/')+' and '+v.held140.join('/')+'</li>').join('')+'</ol><p>Maximum arrival disagreement '+s.arrivalSpread.toFixed(2)+' candidate tiles; review threshold '+s.agreementThreshold+'. The proposed exit near (-3,5) belongs to the later 140s lattice and is not accepted as a route endpoint.</p></details><small>Separate coordinate systems; all unobserved terrain, exact collision and transition endpoints remain unknown.</small></section>';
}
// Follow-up recording, My Movie 6.mov, 3840x2160 source resized to 960x540.
// SIFT ground/house-front registration to the first frame, RANSAC 1.5px,
// every fifth feature match held out, consensus within 2px.
// Sample positions are conditional on apparent single-tile movement;
// the 2s sample is not a confirmed stop, so its edges are excluded.
function anvilleDoorwayCalibration(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const samples=[
 [1.5,0,0,-.055,.020,245,63,66],[2,-1,0,-35.778,.184,100,30,43],[3,-2,0,-67.061,-.013,74,23,35],[5,-3,0,-99.998,.199,39,11,22],
 [8.5,-2,0,-67.387,.001,70,22,35],[12,-1,0,-34.060,.021,98,23,42],[15,0,0,-.149,.020,229,58,62],
 [18,1,0,33.949,.007,82,26,37],[20,2,0,66.781,-.419,63,17,29],[22,3,0,101.254,-.035,40,12,23],[25,2,0,66.903,-.097,68,17,29],[27,1,0,33.870,.047,90,25,40],[29,0,0,-.118,.015,228,58,61],
 [31,0,1,.063,28.366,98,30,41],[33,0,2,.276,57.814,67,22,38],[36.5,0,3,-.636,90.191,51,10,29],[39,0,2,.371,57.647,65,19,39],[41,0,1,.068,28.124,89,26,39],[44,0,0,.096,-.048,243,61,65]
 ].map(([time,col,row,x,y,fit,held,total])=>({time,col,row,delta:[x,y],fit,held,total,stoppedCandidate:time!==2,tileVerified:false}));
 const horizontal=samples.filter(s=>s.col!==0&&s.stoppedCandidate).map(s=>s.delta[0]/s.col);
 const pitchX=horizontal.reduce((a,b)=>a+b,0)/horizontal.length,pitchY=27.11032665214435,perspective=.03224603322241088;
 const key=p=>p.col+','+p.row,positions=new Map(),edges=[];
 for(const s of samples.filter(s=>s.stoppedCandidate)){const k=key(s);if(!positions.has(k))positions.set(k,{col:s.col,row:s.row,times:[]});positions.get(k).times.push(s.time)}
 for(let i=1;i<samples.length;i++){const a=samples[i-1],b=samples[i];if(!a.stoppedCandidate||!b.stoppedCandidate||Math.abs(a.col-b.col)+Math.abs(a.row-b.row)!==1)continue;edges.push({from:{col:a.col,row:a.row},to:{col:b.col,row:b.row},start:a.time,end:b.time,routable:false})}
 const outside=[
 {clip:'My Movie 7.mov',time:0,stage:'Before northern house entry',delta:[-.26367,-.02823],fit:202,held:48,total:55},
 {clip:'My Movie 7.mov',time:15,stage:'After northern house exit (stationary interval 12–15s)',delta:[.0047,-.0293],fit:229,held:61,total:63}
 ].map(s=>({...s,referenceAgreement:Math.hypot(...s.delta),candidatePosition:{col:0,row:0},tileVerified:false}));
 return {clip:'My Movie 6.mov',duration:50.4,frameWidth:960,frameHeight:540,referenceTime:0,samples,positions:[...positions.values()],edges,pitchX,pitchY,perspective,verticalResidual:Math.max(...samples.filter(s=>s.row!==0).map(s=>Math.abs(s.delta[1]-pitchY*s.row/(1-perspective*s.row)))),returns:samples.filter(s=>s.col===0&&s.row===0&&s.time>2).map(s=>({time:s.time,delta:s.delta.slice()})),outside,indoorObservation:{clip:'My Movie 7.mov',time:8,stage:'Northern house interior near mat',localTile:null},referenceId:'north-house-exterior-followup',globalOrigin:null,interiorTrigger:null,tileVerified:false,routable:false};
}
// Movie 7 at 2fps, 960x540; nominal sample times (fps filter).
// Distinct scenery verified visually before considering registrations.
// Similar house facades create false high-consensus matches: do not
// identify a house solely from a successful local image registration.
function anvilleHouseDoorReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const read=rows=>rows.map(([time,x,y,fit,held,total])=>({time,delta:[x,y],fit,held,total,referenceAgreement:Math.hypot(x,y),tileVerified:false}));
 const north=read([[0,.0352,-.0053,237,61,63],[12,.0398,-.0084,225,55,61],[13,-.1505,.05,218,55,59],[14,-.0267,-.007,231,60,63],[15,.0047,-.0293,229,61,63]]);
 const sw=read([[55,0,0,992,249,249],[56,.2437,-.0897,294,79,95],[66,.0242,-.0171,496,121,131],[67,-.0002,.0085,465,120,128],[68,-.0151,-.0001,474,118,130],[69,.007,-.0024,456,112,126],[70,.0102,.0018,462,123,127]]);
 const corridor=read([[42,33.7932,.0713,102,33,74],[43,-.0129,.0079,552,137,145],[44,-34.4757,.1745,90,30,78],[45,-66.4928,-.1484,62,20,59],[53,-34.5102,27.6714,89,24,67],[71,33.7939,.1577,91,28,70]]).map((s,i)=>({...s,projectedCandidate:[ [1,0],[0,0],[-1,0],[-2,0],[-1,1],[1,0] ][i],stopped:false,edgeCertified:false}));
 const doors=[
 {id:'interior-n',label:'Northern house',reference:'north-house-exterior-followup',referenceClip:'My Movie 6.mov',referenceTime:0,samples:north,entryWindow:[1,3],exitWindow:[10,12],indoorWindow:[3,8],interiorTrigger:null,exteriorLocal:{col:0,row:0}},
 {id:'interior-sw',label:'Southwestern house',reference:'southwest-house-exterior-followup',referenceClip:'My Movie 7.mov',referenceTime:55,samples:sw,entryWindow:[56,58],exitWindow:[64,66],indoorWindow:[58,61],interiorTrigger:null,exteriorLocal:{col:0,row:0}}
 ].map(d=>({...d,maxAgreement:Math.max(...d.samples.map(s=>s.referenceAgreement)),tileVerified:false,routable:false}));
 return {clip:'My Movie 7.mov',frameWidth:960,frameHeight:540,doors,corridor,rejected:[{time:16,reason:'Moving away from northern entrance in 2fps sample; use stationary 12–15s instead.',delta:[.1095,21.286]},{time:74,reason:'Southeastern facade falsely aligns with southwestern house; distinct scene rejected.',held:24,total:35}],overlap:[{time:24,northHeld:[9,23],southwestHeld:[6,25]},{time:25,northHeld:[13,27],southwestHeld:[6,26]},{time:27,northHeld:[14,25],southwestHeld:[3,26]}],sharedOrigin:null,crossGridEdges:[],tileVerified:false,routable:false};
}
// Movie 8, 1fps, 960x540; direct registration to distinct reference
// scenes. Lower platform and bridge use different planar origins.
function anvilleMovie8Review(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const read=(rows,clip='My Movie 8.mov')=>rows.map(([time,x,y,fit,held,total])=>({clip,time,delta:[x,y],fit,held,total,displacement:Math.hypot(x,y),tileVerified:false}));
 const same=read([[14,.009,-.02,318,80,83],[15,0,0,428,107,107],[16,.012,.009,329,84,85],[17,.006,.006,338,87,87],[18,.004,.018,333,82,86]]);
 const earlier=read([[74,.015,-.016,337,85,86],[75,.027,.039,333,84,86],[76,-.009,.012,327,84,85]],'My Movie 7.mov');
 const southeast={id:'interior-se',referenceTime:15,reference:'southeast-house-exterior-followup',samples:[...same,...earlier],maxAgreement:Math.max(...[...same,...earlier].map(s=>s.displacement)),exitWindow:[12,14],indoorWindow:[2,12],entryWindow:null,exteriorLocal:{col:0,row:0},interiorTrigger:null,routable:false};
 const lower=read([[60,0,0,600,150,150],[65,-.007,-.008,446,112,115],[66,-.011,-.003,444,108,115],[120,.011,-.01,415,109,111]]);
 const lowerSweep=read([[62,-31.045,.125,74,26,53],[63,-31.258,.161,73,24,49],[64,-31.155,.216,76,28,51],[68,31.298,-.242,68,15,51],[70,64.012,-.701,47,12,39]]).map((s,i)=>({...s,candidateCol:[-1,-1,-1,1,2][i],stopVerified:false}));
 const bridge=read([[33,-.014,.015,205,56,56],[34,0,0,285,72,72],[36,33.167,-.009,72,14,31],[37,67.19,-.25,46,13,27],[38,66.945,.124,46,15,30],[44,34.069,27.681,65,18,26],[45,34.049,27.765,57,11,23],[46,-.132,27.601,69,14,27]]).map((s,i)=>{const [col,row]=[[0,0],[0,0],[1,0],[2,0],[2,0],[1,1],[1,1],[0,1]][i];return {...s,col,row,residual:Math.hypot(s.delta[0]-33.5*col,s.delta[1]-27.7*row),stopVerified:false}});
 const visits=[{time:96,plane:'bridge-upper'},{time:104,plane:'station-lower'},{time:106,plane:'bridge-upper'},{time:110,plane:'station-lower'},{time:112,plane:'bridge-upper'},{time:114,plane:'station-lower'},{time:116,plane:'bridge-upper'},{time:118,plane:'station-lower'},{time:122,plane:'bridge-upper'},{time:126,plane:'station-lower'},{time:128,plane:'bridge-upper'}];
 return {clip:'My Movie 8.mov',southeast,lower:{referenceTime:60,samples:lower,maxAgreement:Math.max(...lower.map(s=>s.displacement)),sweep:lowerSweep},bridge:{referenceTime:34,samples:bridge,candidatePositions:new Set(bridge.map(s=>s.col+','+s.row)).size,maxResidual:Math.max(...bridge.map(s=>s.residual))},visits,stairCount:null,sharedOrigin:null,transitionTiles:null,edges:[],tileVerified:false,routable:false};
}
// Movie 8: final 23-second segment decoded at 2fps; nominal
// times, resized 960x540. Track the character entering from the mat,
// not either of the two other characters in the room. Manual
// floor registration uses rug-front and front-floor corners.
function anvilleMovie8NorthRoom(areaId,room){
 if(areaId!==anvilleId||room!=='interior-n')return null;
 const rows=[
 [137,[[344,211],[431,211],[314,321],[646,321]],[[427,303],[531,303]],[480,301],[480,301],[511,223],[0,0]],
 [165,[[295,261],[393,261],[250,386],[614,386]],[[378,365],[492,365]],[541,272],[563.850,220.444],[503.340,220.444],[1.751,1.348]],
 [169,[[285,286],[389,286],[245,422],[621,422]],[[372,399],[493,399]],[508,272],[529.028,200.330],[502.845,223.337],[2.906,1.600]],
 [173,[[274,316],[385,316],[235,462],[626,462]],[[369,437],[493,437]],[508,273],[522.514,181.758],[501.410,220.809],[2.311,2.395]]
 ];
 const samples=rows.map(([time,anchors,mat,foot,alignedFoot,otherCharacter,checks])=>({time,anchors,mat,foot,alignedFoot,otherCharacter,checks,positionVerified:false}));
 return {clip:'My Movie 8.mov',room,frameWidth:960,frameHeight:540,referenceTime:137,finalSegmentStart:165,finalSegmentFrames:46,sampleRate:2,entryWindow:[135,137],entryObservation:{time:137,alignedFoot:[480,301],indoorTrigger:null,exteriorTile:null},samples,maxMatDiscrepancy:Math.max(...samples.flatMap(s=>s.checks)),interactions:[
 {id:'rear-bookshelf',time:183,alignedFoot:[573.864,181.758],text:"It's chock full of Pokémon books and photo collections.",positionVerified:false,itemGranted:false},
 {id:'rear-cabinet',time:187.5,alignedFoot:[547.039,181.758],text:'It looks like a cabinet full of Pokémon goods.',positionVerified:false,itemGranted:false}
 ],globalOrigin:null,edges:[],tileVerified:false,routable:false};
}
function anvilleMovie8Panel(route,selected){
 const q=anvilleMovie8Review(anvilleId,route);if(!q)return '';
 if(['town','interior-se'].includes(selected)){
  const d=q.southeast;
  return '<section data-anville-southeast-followup><h4>Southeastern house — repeat doorway reference</h4><p>Eight exterior samples in Movies 7 and 8 agree within '+d.maxAgreement.toFixed(2)+' resized pixels. Interior near doorway observed at 2–12s; exterior exit at 12–14s in Movie 8. Exact entry and exit triggers remain unknown.</p><button type="button" data-builtin-room="'+(selected==='town'?'interior-se':'town')+'">'+(selected==='town'?'Inspect interior':'Inspect exterior')+'</button><small>Separate local reference; no tile routing.</small></section>';
 }
 if(selected==='interior-n'){
  const n=anvilleMovie8NorthRoom(anvilleId,selected);
  return '<details data-anville-movie8-north-room><summary>Northern house · additional recorded interactions</summary><p>Movie 8 entry observed at '+n.entryWindow.join('–')+'s; initial indoor mat approach and three later player positions registered locally. Six independent mat checks agree within '+n.maxMatDiscrepancy.toFixed(2)+' resized pixels. Two other characters remain separate from player observations.</p>'+n.interactions.map(x=>'<div class="vrow"><div><b>'+escape(x.id==='rear-bookshelf'?'Rear bookshelf':'Rear cabinet')+'</b><p>'+escape(x.text)+'</p><small>'+x.time+'s · interaction observed; no item reward observed or exact interaction tile established.</small></div></div>').join('')+'<small>No certified door trigger, new tile edges or collision data.</small></details>';
 }
 if(!['station','rail-yard'].includes(selected))return '';
 const xy=p=>[32+p.col*44,32+p.row*44],dots=q.bridge.samples.map(s=>{const [x,y]=xy(s);return '<circle cx="'+x+'" cy="'+y+'" r="4" fill="#77d5ff"><title>'+s.time+'s</title></circle>'}).join('');
 return '<section data-anville-movie8-stairs><h4>Follow-up bridge and station calibration</h4><p>Four lower-platform reference samples agree within '+q.lower.maxAgreement.toFixed(3)+' resized px. Five additional lower-platform sweep samples retained without certifying stops. Eight bridge samples suggest '+q.bridge.candidatePositions+' distinct local candidate positions.</p><svg role="img" aria-label="Bridge candidate local positions only" viewBox="0 0 152 110" style="display:block;width:100%;max-width:300px;background:#26343d;margin:auto"><rect x="10" y="10" width="132" height="88" fill="#677882" stroke="#9db0b8"/><path d="M54 10V98M98 10V98M10 54H142" stroke="#c8d5dd" opacity=".5"/>'+dots+'</svg><p>Repeated visits alternate between the bridge and lower platform in the 96–128s review. These are section observations, not a count of individual stairs or verified tile steps.</p><small>Two independent local planes; exact landing endpoints, stair length and collision unverified.</small></section>';
}
// Original recording 2: stationary mat stop, southward trigger animation,
// scene fade, then matched exterior landing. The trigger itself is not
// a sampled standing tile; retain separate local coordinates.
function anvilleNorthDoorConnection(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const interior={reference:'north-interior',col:0,row:2},exterior={reference:'north-house-exterior-followup',col:0,row:0};
 const maps=anvilleCandidateMaps(areaId,route),has=p=>maps.find(m=>m.id===p.reference)?.vertices.some(v=>v.col===p.col&&v.row===p.row);
 if(!has(interior)||!has(exterior)||!anvilleSouthernAnchorMatch(areaId,route)?.matched)return null;
 return {id:'north-house-exit',kind:'door',from:interior,to:exterior,source:'Recording 2',matStop:[56,57],departure:[57.1,57.4],fade:[57.5,58.2],landing:[58.4,59],direction:'south',triggerTile:null,entryMatched:true,observed:true,previewOnly:true,routable:false};
}
// Reverse entry is supported by a separate continuous recording, not
// an inferred reverse of the exit. Compare both stopped endpoints.
function anvilleNorthDoorEntry(areaId,route){
 const exit=anvilleNorthDoorConnection(areaId,route);if(!exit)return null;
 const rows=[[56,2.4,.0265,-.0365,312,78,89],[56,2.5,.0143,-.0078,350,87,97],[56,2.6,-.0036,-.0052,352,86,97],[56,2.7,-.0144,-.0417,352,89,98],[56.4,2.4,-.0541,-.0204,327,87,92],[56.4,2.5,-.024,-.0076,362,89,100],[56.4,2.6,-.0089,-.0052,360,94,99],[56.4,2.7,-.016,.0126,361,90,99],[56.8,2.4,-.0576,.0002,331,80,91],[56.8,2.5,-.0168,-.0212,358,92,100],[56.8,2.6,-.0145,-.0019,359,93,99],[56.8,2.7,-.0115,.007,356,93,99],[57,2.4,.0076,-.0483,320,84,90],[57,2.5,.0021,-.0281,349,86,97],[57,2.6,.0153,-.0193,354,93,98],[57,2.7,.006,-.004,351,91,98]];
 const read=rows=>rows.map(([oldTime,newTime,x,y,fit,held,total])=>({oldTime,newTime,delta:[x,y],fit,held,total,residual:Math.hypot(x,y),accepted:held/total>=.85&&Math.hypot(x,y)<.15}));
 const matMatches=read(rows),outsideMatches=read([[0,4.5,-.053,.0124,240,62,63],[0,5,-.0129,.038,236,58,62],[.3,4.5,-.0689,.0193,284,70,73],[.3,5,-.0388,.0227,278,70,72],[.6,4.5,.2756,.8197,169,42,52],[.6,5,.2987,.6909,161,44,51]]);
 if(!matMatches.every(m=>m.accepted)||outsideMatches.filter(m=>m.accepted).length!==4)return null;
 return {id:'north-house-entry',kind:'door',from:{...exit.to},to:{...exit.from},source:'Owner final north-house recording · Dec 5',outsideStop:[0,.3],departure:[.9,1.2],fade:[1.5,2.1],landing:[2.4,2.7],direction:'north',triggerTile:null,matMatches,outsideMatches,distinctMatchedEndpoints:2,observed:true,previewOnly:true,routable:false};
}
function anvilleNorthDoorPath(areaId,route,start,end){
 const fail={status:'No observed door approach',segments:[],crossings:[],previewOnly:true,routable:false};
 const exit=anvilleNorthDoorConnection(areaId,route),entry=anvilleNorthDoorEntry(areaId,route),outside=p=>['north-house-exterior-followup','exterior-60s','exterior-140s'].includes(p?.reference);
 const leaving=start?.reference==='north-interior'&&outside(end),entering=outside(start)&&end?.reference==='north-interior',door=leaving?exit:entering?entry:null;
 if(!door)return fail;
 const p=leaving?anvilleLocalCandidatePath(areaId,route,start,door.from):anvilleAnchoredCandidatePath(areaId,route,start,door.from);
 const q=leaving?anvilleAnchoredCandidatePath(areaId,route,door.to,end):anvilleLocalCandidatePath(areaId,route,door.to,end);
 if(!p.steps.length||!q.steps.length)return fail;
 return {status:'Observed northern house '+(leaving?'exit':'entry')+' preview',segments:[{plane:leaving?'north-interior':'town-ground',steps:p.steps,evidence:p.evidence},{plane:leaving?'town-ground':'north-interior',steps:q.steps,evidence:q.evidence}],crossings:[door],movementCount:p.steps.length+q.steps.length-2,previewOnly:true,routable:false};
}
function anvilleNorthDoorConnectionPanel(route,selected){
 const door=anvilleNorthDoorConnection(anvilleId,route),entry=anvilleNorthDoorEntry(anvilleId,route);if(!door||!['town','interior-n'].includes(selected))return '';
 const path=anvilleNorthDoorPath(anvilleId,route,{reference:'north-interior',col:0,row:-3},{reference:'exterior-140s',col:0,row:0});
 return '<section data-anville-north-door-connection><h4>Northern house doorway connection</h4><p>Recorded mat stop (0, 2) in the house → exterior doorway (0, 0). These are separate coordinate planes. Recording 2: mat 56–57s, departure 57.1–57.4s, exterior standing 58.4–59s.</p>'+(entry?'<p data-anville-north-door-entry>Reverse entry observed independently: final recording 0–0.3s exterior stop, 0.9–1.2s entry movement, 2.4–2.7s interior mat stop. Both directions now supported; '+entry.matMatches.length+' accepted mat comparisons.</p>':'')+'<p>'+path.movementCount+' recorded candidate walking movements plus one observed doorway transition in the example from the northern interior to the northern exterior reference.</p><button type="button" data-builtin-room="'+(selected==='town'?'interior-n':'town')+'">'+(selected==='town'?'Inspect northern house interior':'Inspect exterior landing')+'</button><small>Exact trigger tile remains unverified. Walking paths require recorded direction, not automatic reversal; not live navigation.</small></section>';
}
function anvilleHouseDoorPanel(route,selected){
 const q=anvilleHouseDoorReview(anvilleId,route);if(!q)return '';
 const doors=q.doors.filter(d=>selected==='town'||d.id===selected);
 if(!doors.length)return '';
 return '<section data-anville-house-door-review><h4>Recorded doorway references</h4>'+doors.map(d=>'<div class="vrow"><div><b>'+escape(d.label)+'</b><p>Exterior entry and exit reference agrees within '+d.maxAgreement.toFixed(2)+' resized pixels across '+d.samples.length+' sampled views. Entry '+d.entryWindow.join('–')+'s; exit '+d.exitWindow.join('–')+'s. Indoor mat observed; exact trigger tile unverified.</p></div><button type="button" data-builtin-room="'+(selected==='town'?d.id:'town')+'">'+(selected==='town'?'Inspect interior':'Inspect exterior')+'</button></div>').join('')+(selected==='town'?'<p>Southwestern approach: six local movement samples retained for review, not stopped tiles or walking edges. Both houses use separate local origins; repeated facade and weak overlap matches are excluded.</p>':'')+'<small>Movie 7 · evidence of door transitions, not a certified tile route.</small></section>';
}
// Shared candidate movement model. A local reference is part of every
// endpoint; equal integer coordinates in different references never join.
// Overlay-only and moving samples remain outside the path graph.
// Dense re-decode of recording 2, 126–141s at 2fps. The closer
// 136.5s view registers to the existing 140s reference (35/48 held-out).
// Retain adjacent cardinal intervals only where sampled positions agree
// with the old lattice; never infer a reverse or cross-reference edge.
function anvilleNorthernApproachReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const rows=[
 [128,2,4,1.976,4.004,8,18,1.970,3.992,16,27],
 [129.5,1,4,1.008,4.016,11,24,.969,4.011,26,37],
 [130,1,4,1.014,4.015,10,23,.968,3.992,26,37],
 [131,0,4,0,4.008,10,25,-.017,3.986,23,38],
 [131.5,0,4,.004,3.982,10,28,-.050,3.998,29,39],
 [132,0,4,.007,4.008,11,27,-.028,3.993,24,39],
 [134.5,0,3,.017,2.944,19,35,-.020,2.989,45,51],
 [135.5,0,3,.018,2.997,22,36,-.018,2.992,46,55],
 [136.5,0,2,-.020,1.989,35,48,-.020,1.989,138,138],
 [138.5,0,1,.001,.998,43,58,null,null,null,null],
 [140,0,0,.001,0,68,76,null,null,null,null]
 ];
 const samples=rows.map(([time,col,row,x,y,held,total,u,v,nearHeld,nearTotal])=>({time,col,row,direct:{projected:[x,y],held,total},near:u===null?null:{projected:[u,v],held:nearHeld,total:nearTotal},tileVerified:false}));
 const positions=new Map();for(const s of samples){const k=s.col+','+s.row,p=positions.get(k)||{col:s.col,row:s.row,times:[]};p.times.push(s.time);positions.set(k,p)}
 const intervals=[[128,129.5],[130,131],[132,134.5],[135.5,136.5],[136.5,138.5]];
 const edges=intervals.map(([start,end])=>{const a=samples.find(s=>s.time===start),b=samples.find(s=>s.time===end);return {from:{col:a.col,row:a.row},to:{col:b.col,row:b.row},start,end,observations:[{source:'Recording 2 dense approach',start,end}],routable:false}});
 return {reference:'exterior-140s',sampleRate:2,window:[126,141],nearReference:136.5,nearReferenceHeld:[35,48],samples,positions:[...positions.values()],edges,excluded:[127.5,129,130.5,132.5,133,133.5,134,137.5,139],tileVerified:false,routable:false};
}
// Recording 2, dense 142–182s review, nominal fps-filter times.
// Additional matches through 157s and 163s reference views independently
// support the eastern corridor. Retain cardinal sampled intervals only.
function anvilleNorthernPerimeterReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const rows=[
 [142,0,0,-.001,.002,64,76],[143.5,0,-1,.003,-.997,35,47],
 [149,-1,-2,-.993,-1.984,24,34],[149.5,-1,-2,-.992,-1.987,21,34],[150,0,-2,0,-1.993,28,41],[151.5,1,-2,.997,-1.993,31,45],[153,2,-2,2.003,-1.993,30,44],[154,3,-2,3.003,-1.998,23,39],
 [155.5,4,-2,4.001,-2.003,15,27,3.996,-1.997,51,65,157],[157,5,-2,4.993,-1.998,14,23],[158.5,5,-1,4.996,-.997,14,24,4.997,-1.001,44,55,157],
 [160.5,5,0,4.999,-.002,10,19,4.997,-.002,29,44,163],[161.5,4,0,3.997,-.002,12,22,3.996,-.002,42,54,163],[162.5,3,0,2.997,-.002,19,33,2.998,-.003,110,114,163],
 [164,2,0,1.988,-.001,33,48],[165.5,1,0,.999,.001,42,54],[167,0,0,0,.002,63,76],[169,1,0,.997,-.003,43,55],[170,2,0,2,.001,31,50],[171.5,3,0,3.004,-.008,22,36],
 [173.5,4,0,3.998,-.003,13,22,3.999,-.003,44,54,163],[178.5,4,0,4.002,-.004,14,22,3.998,-.002,42,54,163],[179.5,5,0,4.993,.002,10,18,4.998,-.001,28,42,163],[181.5,4,0,4,0,10,21,3.999,-.004,36,55,163]
 ];
 const samples=rows.map(([time,col,row,x,y,held,total,u,v,nearHeld,nearTotal,referenceTime])=>({time,col,row,direct:{projected:[x,y],held,total},near:u===undefined?null:{projected:[u,v],held:nearHeld,total:nearTotal,referenceTime},tileVerified:false}));
 const positions=new Map();for(const s of samples){const k=s.col+','+s.row,p=positions.get(k)||{col:s.col,row:s.row,times:[]};p.times.push(s.time);positions.set(k,p)}
 const intervals=[[142,143.5],[149.5,150],[150,151.5],[151.5,153],[153,154],[154,155.5],[155.5,157],[157,158.5],[158.5,160.5],[160.5,161.5],[161.5,162.5],[162.5,164],[164,165.5],[165.5,167],[167,169],[169,170],[170,171.5],[171.5,173.5],[178.5,179.5],[179.5,181.5]];
 const edges=intervals.map(([start,end])=>{const a=samples.find(s=>s.time===start),b=samples.find(s=>s.time===end);return {from:{col:a.col,row:a.row},to:{col:b.col,row:b.row},start,end,observations:[{source:'Recording 2 dense perimeter',start,end}],routable:false}});
 return {reference:'exterior-140s',window:[142,182],sampleRate:2,nearReferences:[{time:157,held:14,total:23},{time:163,held:27,total:37}],samples,positions:[...positions.values()],edges,excluded:[147,147.5,152.5,156.5,158,159.5,161,163.5,165,166.5,168.5,179],tileVerified:false,routable:false};
}
function anvilleNorthernExtendedPositions(areaId,route){
 const old=anvilleExteriorLattice(areaId,route),extra=anvilleNorthernApproachReview(areaId,route);if(!old||!extra)return [];
 const p=new Map(old.positions.map(v=>[v.col+','+v.row,{...v,times:v.times.slice()}]));
 for(const v of [...extra.positions,...anvilleNorthernPerimeterReview(areaId,route).positions]){const k=v.col+','+v.row,prior=p.get(k);if(prior)prior.times=[...new Set([...prior.times,...v.times])].sort((a,b)=>a-b);else p.set(k,{...v,times:v.times.slice()})}
 return [...p.values()];
}
// Recording 2, 59–96s at 2fps. Retain sampled local positions within
// .08 candidate units and >=55% held-out agreement, using the nearer
// 86s view to corroborate weak southern endpoint registrations.
function anvilleSouthernDenseReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const rows=[
 [59,0,-1,.005,-.992,34,49],[60,0,0,.003,.005,46,51],[61,0,0,.006,.005,44,53],[62,0,1,.006,1.004,27,33],[63,0,1,.001,1,26,33],[64.5,0,2,-.005,1.998,16,27],[66,0,2,-.002,1.991,18,30],[67,-1,2,-.967,1.979,19,23],
 [78.5,-1,0,-.949,.036,41,53],[79.5,0,0,.002,.004,61,68],[80.5,0,0,.003,.005,62,69],[81,1,0,1.009,-.028,46,52],[83,1,0,1.009,-.031,42,53],[84.5,1,1,1.003,1.001,35,49],[85,1,1,.998,.991,34,49],[86,1,2,1.001,2.012,23,39],[87.5,1,2,1.002,2.009,20,34,1.001,2.012,90,91],[88,1,3,.998,3.042,16,31,.996,3.027,34,43],[89,1,3,1.01,3.028,15,31,.999,3.025,33,44],[90.5,0,3,.014,2.973,22,33,-.011,2.977,29,41]
 ];
 const samples=rows.map(([time,col,row,x,y,held,total,u,v,nh,nt])=>({time,col,row,direct:{projected:[x,y],held,total},near:u===undefined?null:{projected:[u,v],held:nh,total:nt},tileVerified:false}));
 const positions=new Map();for(const s of samples){const k=s.col+','+s.row,p=positions.get(k)||{col:s.col,row:s.row,times:[]};p.times.push(s.time);positions.set(k,p)}
 const intervals=[[59,60],[61,62],[63,64.5],[66,67],[78.5,79.5],[80.5,81],[83,84.5],[85,86],[87.5,88],[89,90.5]];
 const edges=intervals.map(([start,end])=>{const a=samples.find(s=>s.time===start),b=samples.find(s=>s.time===end);return {from:{col:a.col,row:a.row},to:{col:b.col,row:b.row},start,end,observations:[{source:'Recording 2 dense southern survey',start,end}],routable:false}});
 return {reference:'exterior-60s',window:[59,96],sampleRate:2,nearReference:{time:86,held:23,total:39},samples,positions:[...positions.values()],edges,excluded:[61.5,63.5,66.5,68.5,69,69.5,70,70.5,71,71.5,72,72.5,73,73.5,74,74.5,75,75.5,76,76.5,77,79,83.5,85.5,92.5,93,93.5,94,94.5,95,95.5],notice:'Western sweep drifts from integer lattice; fractional/moving samples excluded, not forced to nearest tile.',tileVerified:false,routable:false};
}
// Reopened original 10-38-03: half-second sequential frames, masked
// ground registration into 60s lattice via three nearby references.
function anvilleSouthernWestReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const rows=[
 [68,-.96,1.96,27,37,-.94,1.95,35,47,-.95,1.96,90,94],
 [69.5,-1.97,1.94,23,37,-1.97,1.93,29,47,-1.96,1.94,45,66],
 [71,-2.72,1.92,25,39,-2.72,1.92,23,48,-2.74,1.93,44,72],
 [71.5,-2.71,1.92,22,39,-2.73,1.92,25,47,-2.75,1.93,40,71],
 [72.5,-2.76,1,18,34,-2.74,1,26,48,-2.75,1,24,43],
 [73,-2.73,1,18,34,-2.75,1,26,48,-2.74,.99,21,43],
 [74.5,-2.75,.07,29,49,-2.75,.07,40,73,-2.74,.08,18,36],
 [75,-2.74,.07,33,49,-2.75,.07,38,74,-2.74,.07,19,37],
 [76.5,-1.86,.05,33,56,-1.87,.05,53,74,-1.87,.05,24,38],
 [77,-1.87,.05,36,56,-1.88,.05,56,74,-1.87,.05,25,38]
 ];
 const samples=rows.map(([time,...v])=>{
  const fits=[60.5,78.5,67].map((reference,i)=>({reference,projected:v.slice(i*4,i*4+2),held:v[i*4+2],total:v[i*4+3]}));
  const [x,y]=fits[0].projected,col=Math.round(x),row=Math.round(y),maxResidual=Math.max(...fits.map(f=>Math.hypot(f.projected[0]-col,f.projected[1]-row)));
  const accepted=maxResidual<=.1&&fits.every(f=>f.held/f.total>=.55);
  return {time,fits,col:accepted?col:null,row:accepted?row:null,maxResidual,accepted,tileVerified:false};
 });
 return {reference:'exterior-60s',samples,positions:[{col:-2,row:2,times:[69.5]}],edges:[{from:{col:-1,row:2},to:{col:-2,row:2},observations:[{source:'Recording 2 dense western approach',start:68,end:69.5}],routable:false}],unresolved:samples.filter(s=>!s.accepted).map(s=>s.time),tileVerified:false,routable:false};
}
// Local relative-step review of the west loop. The old global fit
// remains off-lattice. Relative step counts and return to the known
// origin support a conditional loop, not corrected world geometry.
function anvilleWesternLoopReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const rows=[
 [68,69.5,-1,2,-2,2,-37.95,-.03,56,77,38.35,.05,53,63],
 [69.5,71,-2,2,-3,2,-28.84,.02,57,80,28.89,-.01,53,71],
 [71.5,72.5,-3,2,-3,1,-.11,-26.04,41,53,-.03,27.83,39,55],
 [73,74.5,-3,1,-3,0,-.09,-25.79,34,47,-.02,27.72,38,51],
 [75,76.5,-3,0,-2,0,33.61,.01,50,70,-33.61,.01,56,82],
 [77,78.5,-2,0,-1,0,33.60,.01,59,72,-33.67,0,56,74],
 [78.5,80,-1,0,0,0,33.27,-.02,52,64,-33.31,.01,49,67]
 ];
 const intervals=rows.map(([start,end,x,y,u,v,dx,dy,held,total,rx,ry,rh,rt])=>({start,end,from:{col:x,row:y},to:{col:u,row:v},forward:{delta:[dx,dy],held,total},reverseFit:{delta:[rx,ry],held:rh,total:rt},confidence:'relative counted candidate; global grid discrepancy retained'}));
 const repeats=[[67,68,0,0,90,94],[71,71.5,0,0,138,141],[72.5,73,0,0,142,142],[74.5,75,0,0,167,167],[76.5,77,0,0,156,157]].map(([start,end,x,y,held,total])=>({start,end,delta:[x,y],held,total}));
 const closure={start:60.5,end:80,delta:[.018,-.008],held:94,total:99};
 const grouped={west:{start:68,end:71,delta:[-67.201,.11],held:46,total:79},north:{start:71,end:75,delta:[-.008,-50.161],held:26,total:45},east:{start:75,end:80,delta:[100.379,.011],held:28,total:43}};
 const positions=[{col:-3,row:2,times:[71,71.5]},{col:-3,row:1,times:[72.5,73]},{col:-3,row:0,times:[74.5,75]},{col:-2,row:0,times:[76.5,77]}];
 const edges=intervals.slice(1,-1).map(e=>({from:e.from,to:e.to,observations:[{source:'Recording 2 western relative movement',start:e.start,end:e.end,confidence:e.confidence}],routable:false}));
 return {reference:'exterior-60s',intervals,repeats,closure,grouped,positions,edges,globalFitResolved:false,reverseWalkingObserved:false,tileVerified:false,routable:false};
}
function anvilleSouthernExtendedPositions(areaId,route,includeWest=true){
 const old=anvilleSouthernLattice(areaId,route),extra=anvilleSouthernDenseReview(areaId,route);if(!old||!extra)return [];
 const p=new Map(old.positions.map(v=>[v.col+','+v.row,{...v,times:v.times.slice()}]));
 for(const v of [...extra.positions,...(includeWest?[...anvilleSouthernWestReview(areaId,route).positions,...anvilleWesternLoopReview(areaId,route).positions]:[])]){const k=v.col+','+v.row,prior=p.get(k);if(prior)prior.times=[...new Set([...prior.times,...v.times])].sort((a,b)=>a-b);else p.set(k,{...v,times:v.times.slice()})}
 return [...p.values()];
}
// Reuploaded Movie 6 matches final recording after removing 49px letterbox.
// Reopened original 10-38-03 footage: direct same-stop cross-lighting
// registration, 960x442, masked CLAHE/SIFT, ratio .75, RANSAC 1.7px;
// every fifth feature held out at 2.2px. One distinct anchor, not 12 tiles.
function anvilleNorthernAnchorMatch(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const rows=[[30.25,131,-.016,.020,214,54,58],[34,131,-.009,.016,212,54,58],[30.25,131.5,-.009,.050,211,52,57],[34,131.5,.009,.041,209,51,56],[30.25,132,.066,.088,212,51,57],[34,132,-.007,.064,205,53,57],[30.25,132.5,.042,.077,211,50,57],[34,132.5,.012,.073,204,54,57],[30.25,133,.078,.078,209,51,56],[34,133,.039,.064,206,56,57],[30.25,133.5,.074,.077,209,51,56],[34,133.5,.035,.063,206,56,57]];
 const matches=rows.map(([newTime,oldTime,x,y,fit,held,total])=>({newTime,oldTime,delta:[x,y],fit,held,total,residual:Math.hypot(x,y),accepted:held/total>=.85&&Math.hypot(x,y)<.15}));
 return {matches,distinctAnchors:1,old:{reference:'exterior-140s',col:0,row:4},newer:{reference:'north-house-exterior-followup',col:3,row:-1},translation:{col:3,row:-5},maxResidual:Math.max(...matches.map(m=>m.residual)),minHeldRatio:Math.min(...matches.map(m=>m.held/m.total)),matched:matches.every(m=>m.accepted),tileVerified:false,routable:false};
}
// Permit a candidate preview across exactly the matched stationary
// anchor; do not switch at other projected overlaps or invent movement.
// Direct same-stop comparisons from original southern survey and Movie 6.
function anvilleSouthernAnchorMatch(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const rows=[
 [58.5,15,-1,.001,.013,373,98,104],[59,15,-1,-.012,.001,391,97,109],[59,29,-1,-.013,.009,388,99,110],
 [60.5,31,0,-.012,.020,331,80,90],[60.5,41,0,-.002,.014,320,80,86],[61,31,0,-.010,.007,331,76,89],[61,41,0,.022,.017,320,82,86],[80,31,0,-.012,-.003,382,90,104],[80,41,0,.026,.010,369,88,98],[80.5,31,0,.028,.005,369,94,102],[80.5,41,0,.048,-.011,359,88,97],[64,36.5,2,.026,.036,316,82,88]];
 const matches=rows.map(([oldTime,newTime,row,x,y,fit,held,total])=>({oldTime,newTime,row,delta:[x,y],fit,held,total,residual:Math.hypot(x,y),accepted:held/total>=.85&&Math.hypot(x,y)<.15}));
 const anchors=[-1,0,2].map(row=>({old:{reference:'exterior-60s',col:0,row},newer:{reference:'north-house-exterior-followup',col:0,row:row+1},matches:matches.filter(m=>m.row===row),matched:matches.some(m=>m.row===row)&&matches.filter(m=>m.row===row).every(m=>m.accepted)}));
 return {matches,anchors,distinctAnchors:anchors.length,translation:{col:0,row:1},maxResidual:Math.max(...matches.map(m=>m.residual)),minHeldRatio:Math.min(...matches.map(m=>m.held/m.total)),matched:anchors.every(a=>a.matched),tileVerified:false,routable:false};
}
// Enumerate only explicit stationary anchor switches. Local edges remain
// directed; switching references costs zero movements and creates no edge.
function anvilleAnchoredCandidatePath(areaId,route,start,end){
 const fail={status:'No anchored candidate path',steps:[],evidence:[],anchor:null,anchors:[],previewOnly:true,routable:false};
 if(!start||!end)return fail;
 const n=anvilleNorthernAnchorMatch(areaId,route),s=anvilleSouthernAnchorMatch(areaId,route);
 if(!n||!s)return fail;
 if(start.reference===end.reference){const p=anvilleLocalCandidatePath(areaId,route,start,end);return {...p,anchor:null,anchors:[],routable:false}}
 const links=[...(n.matched?[n]:[]),...s.anchors.filter(a=>a.matched)];
 const offsets={'north-house-exterior-followup':{col:0,row:0},'exterior-140s':n.translation,'exterior-60s':s.translation};
 if(!offsets[start.reference]||!offsets[end.reference])return fail;
 let best=null;
 const search=(at,steps,evidence,anchors,seen)=>{
  if(at.reference===end.reference){const p=anvilleLocalCandidatePath(areaId,route,at,end);if(p.steps.length){const path={steps:[...steps,...p.steps.slice(1)],evidence:[...evidence,...p.evidence],anchors};if(!best||path.evidence.length<best.evidence.length)best=path}return}
  for(const a of links){const first=at.reference===a.newer.reference?a.newer:at.reference===a.old.reference?a.old:null;if(!first)continue;const second=first===a.newer?a.old:a.newer;if(seen.has(second.reference))continue;
   const p=anvilleLocalCandidatePath(areaId,route,at,first);if(!p.steps.length)continue;
   search(second,[...steps,...p.steps.slice(1)],[...evidence,...p.evidence],[...anchors,{from:{...first},to:{...second},movement:false}],new Set([...seen,second.reference]));
  }
 };
 search(start,[start],[],[],new Set([start.reference]));if(!best)return fail;
 const project=v=>({col:v.col+offsets[v.reference].col,row:v.row+offsets[v.reference].row});
 return {status:'Anchored candidate movement preview',steps:best.steps.map(project),evidence:best.evidence,anchor:best.anchors[0]||null,anchors:best.anchors,previewOnly:true,routable:false};
}
function anvilleAlignedCrossing(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const source='Owner final north-house recording · Dec 5',step=(direction,start,end,col,row)=>({direction,start,end,outcome:'moved',beforeStop:true,afterStop:true,observed:{col,row}});
 const review=anvilleReviewCrossing(areaId,route,{id:'final-north-house-aligned',source,target:'final-east-gap',reviewed:true,origin:'north-house-exterior-followup',plane:'town-ground',anchorMatched:true,attempts:[step('E',22,24,1,0),step('E',24,26,2,0),step('E',26,28.75,3,0),step('N',29.5,30.25,3,-1),step('S',34,36.25,3,0)]});
 // 26 static scene patches, 25px Laplacian templates, +/-45px search,
 // count exact zero-offset peaks with normalized correlation >= .70.
 const matches=[[15,22,0,10],[29,46,0,13],[18,24,1,11],[20,26,2,17],[22,28.75,3,16],[22,29.5,3,18],[22,36.25,3,18],[22,40,3,18]].map(([oldTime,newTime,col,accepted])=>({oldTime,newTime,col,row:0,accepted,total:26,offset:[0,0]}));
 return {...review,matches,letterbox:[49,49],referenceSize:[960,442],northRepeat:[[13.75,25],[17.5,25],[32.5,26],[34,26]].map(([time,accepted])=>({time,accepted,total:26,offset:[0,0]})),olderNorthernSurveyMatched:anvilleNorthernAnchorMatch(areaId,route).matched,anchorMatchCount:anvilleNorthernAnchorMatch(areaId,route).matches.length,globalJoinVerified:false};
}
function anvilleCandidateMaps(areaId,route,includeAligned=true){
 if(areaId!==anvilleId||route?.id!==anvilleId)return [];
 const n=anvilleNorthTileReview(areaId,'interior-n'),d=anvilleDoorwayCalibration(areaId,route),e=anvilleExteriorLattice(areaId,route),s=anvilleSouthernLattice(areaId,route);
 const aligned=includeAligned?anvilleAlignedCrossing(areaId,route):null;
 const extra=aligned?aligned.edges.map(e=>({...e,observations:[{source:e.source,start:e.start,end:e.end}]})):[];
 const positions=aligned?[...d.positions,{col:3,row:-1,observations:[{time:30.25,source:aligned.source},{time:34,source:aligned.source}]}]:d.positions;
 const maps=[
 {id:'north-interior',section:'interior-n',label:'Northern house interior',vertices:n.vertices,edges:n.edges,source:'Recording 2'},
 {id:d.referenceId,section:'town',label:'Northern house outside approach',vertices:positions,edges:[...d.edges,...extra],source:d.clip},
 {id:'exterior-140s',section:'town',label:'Northern exterior survey',vertices:anvilleNorthernExtendedPositions(areaId,route),edges:[...e.edges,...anvilleNorthernApproachReview(areaId,route).edges,...anvilleNorthernPerimeterReview(areaId,route).edges],source:'Recording 2'},
 {id:'exterior-60s',section:'town',label:'Southern exterior survey',vertices:anvilleSouthernExtendedPositions(areaId,route,includeAligned),edges:[...s.adjacent,...anvilleSouthernDenseReview(areaId,route).edges,...(includeAligned?[...anvilleSouthernWestReview(areaId,route).edges,...anvilleWesternLoopReview(areaId,route).edges]:[])],source:'Recording 2'}
 ];
 const key=p=>p.col+','+p.row;
 return maps.map(m=>{
  const vertices=m.vertices.map(p=>({reference:m.id,col:p.col,row:p.row,observations:(p.observations||p.times.map(time=>({time,source:m.source}))).map(o=>({...o})),tileVerified:false}));
  const known=new Set(vertices.map(key)),edges=new Map();
  for(const e of m.edges){
   const from=key(e.from),to=key(e.to);if(!known.has(from)||!known.has(to)||Math.abs(e.from.col-e.to.col)+Math.abs(e.from.row-e.to.row)!==1)throw Error('Invalid candidate movement edge');
   const k=JSON.stringify([from,to]),v=edges.get(k)||{from:{reference:m.id,...e.from},to:{reference:m.id,...e.to},observations:[],routable:false};
   v.observations.push(...(e.observations||[{source:m.source,start:e.start,end:e.end}]).map(o=>({...o})));edges.set(k,v);
  }
  const links=[...edges.values()];
  return {id:m.id,section:m.section,label:m.label,vertices,edges:links,intervalCount:links.reduce((a,e)=>a+e.observations.length,0),tileVerified:false,routable:false};
 });
}
function anvilleLocalCandidatePath(areaId,route,start,end){
 const missing={status:'Unobserved endpoint',steps:[],evidence:[],previewOnly:true};
 if(!start||!end||!Number.isInteger(start.col)||!Number.isInteger(start.row)||!Number.isInteger(end.col)||!Number.isInteger(end.row))return missing;
 if(start.reference!==end.reference)return {...missing,status:'Separate local references'};
 const m=anvilleCandidateMaps(areaId,route).find(x=>x.id===start.reference);if(!m)return missing;
 const key=p=>p.col+','+p.row,by=new Map(m.vertices.map(v=>[key(v),v])),s=key(start),t=key(end);
 if(!by.has(s)||!by.has(t))return missing;
 const prev=new Map([[s,null]]),queue=[s],adj=new Map();
 for(const e of m.edges){const k=key(e.from);if(!adj.has(k))adj.set(k,[]);adj.get(k).push(e)}
 for(let i=0;i<queue.length;i++){
  const k=queue[i];if(k===t){const steps=[],evidence=[];for(let v=t;v!==null;){const p=by.get(v),e=prev.get(v);steps.push({reference:m.id,col:p.col,row:p.row});if(e)evidence.push(e.observations.map(o=>({...o})));v=e?key(e.from):null}
   return {status:'Recorded candidate movement preview',steps:steps.reverse(),evidence:evidence.reverse(),previewOnly:true};
  }
  for(const e of adj.get(k)||[]){const next=key(e.to);if(!prev.has(next)){prev.set(next,e);queue.push(next)}}
 }
 return {...missing,status:'No recorded candidate path'};
}
// Cross-recording comparison: earlier exterior frames resized to 960
// pixels wide and illumination normalized before ground/front registration.
// Repeated doorway approach supports an offset hypothesis, not a certified
// world origin. Foot-reference bias is fitted only at the repeat location.
function anvilleExteriorReferenceJoin(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const newer=anvilleDoorwayCalibration(areaId,route),older=anvilleSouthernLattice(areaId,route);
 const translation={col:0,row:1};
 const project=(col,row)=>[newer.pitchX*col/(1-newer.perspective*row),newer.pitchY*row/(1-newer.perspective*row)];
 const base=project(0,1),bias=[-.06,30.45-base[1]];
 const rows=[[60,0,30.36,107,33,44],[64,.27,92.09,27,9,19],[68,-36.86,92.02,46,7,24],[80,-.12,30.54,117,33,45],[84,36.12,60.49,61,19,34],[88,38.91,124.36,29,12,24],[92,.02,126.75,31,11,27]];
 const comparisons=rows.map(([time,x,y,fit,held,total])=>{
  const old=older.samples.find(s=>s.time===time),candidate={col:old.col+translation.col,row:old.row+translation.row};
  const expected=project(candidate.col,candidate.row).map((p,i)=>p+bias[i]);
  const residual=Math.hypot(x-expected[0],y-expected[1]);
  return {time,old:{col:old.col,row:old.row},candidate,delta:[x,y],expected,fit,held,total,residual,usedForBias:time===60||time===80,supportsHypothesis:held/total>=.55&&residual<2.5,tileVerified:false};
 });
 const supported=comparisons.filter(s=>s.supportsHypothesis),overlap=new Set(newer.positions.map(p=>p.col+','+p.row));
 const overlay=anvilleSouthernExtendedPositions(areaId,route,false).map(p=>({col:p.col+translation.col,row:p.row+translation.row,source:'exterior-60s',times:p.times.slice(),overlap:overlap.has((p.col+translation.col)+','+(p.row+translation.row)),tileVerified:false}));
 return {from:'exterior-60s',to:newer.referenceId,translation,bias,comparisons,supportedCount:supported.length,independentSupportedLocations:new Set(supported.map(s=>s.candidate.col+','+s.candidate.row)).size,overlay,otherReferenceChecks:[{time:132,delta:[96.5,-23.38],held:11,total:22},{time:140,delta:[84.67,-111.68],held:4,total:18}],maxSupportedResidual:Math.max(...supported.map(s=>s.residual)),sharedOrigin:null,crossGridEdges:[],tileVerified:false,routable:false};
}
// Repeat the cross-recording fit against closer camera viewpoints from
// the newer eastward sweep. Repeated comparisons at one old position
// are corroborations, not distinct independent world locations.
function anvilleExteriorNorthernJoin(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const n=anvilleDoorwayCalibration(areaId,route),o=anvilleExteriorLattice(areaId,route),s=anvilleExteriorReferenceJoin(areaId,route);
 const translation={col:3,row:-5},bias=s.bias.slice();
 const rows=[
 [18,100,1,121.520,-70.512,28,9,14],[18,112,1,117.663,-91.920,18,6,10],[18,132,1,64.539,-23.545,48,15,25],[18,140,1,57.027,-112.155,21,8,12],
 [20,100,2,91.244,-70.554,38,10,17],[20,112,2,88.575,-92.297,35,5,16],[20,132,2,32.477,-23.781,84,22,37],[20,140,2,27.667,-111.578,32,9,18],
 [22,100,3,60.731,-70.729,55,11,23],[22,112,3,59.278,-92.545,37,9,19],[22,132,3,-.024,-23.900,124,29,48],[22,140,3,-.523,-110.317,34,12,22]
 ];
 const old=[...o.crossChecks,...o.samples.filter(p=>p.time===140)];
 const comparisons=rows.map(([referenceTime,time,refCol,x,y,fit,held,total])=>{
  const p=old.find(v=>v.time===time),candidate={col:p.col+translation.col,row:p.row+translation.row},den=1-n.perspective*candidate.row;
  const expected=[n.pitchX*(candidate.col-refCol)/den+bias[0],n.pitchY*candidate.row/den+bias[1]],residual=Math.hypot(x-expected[0],y-expected[1]);
  return {referenceTime,time,old:{col:p.col,row:p.row},candidate,delta:[x,y],expected,fit,held,total,residual,supportsHypothesis:held/total>=.55&&residual<2.5,tileVerified:false};
 });
 const supported=comparisons.filter(p=>p.supportsHypothesis);
 const overlay=anvilleNorthernExtendedPositions(areaId,route).map(p=>({col:p.col+translation.col,row:p.row+translation.row,source:'exterior-140s',times:p.times.slice(),tileVerified:false}));
 const prior=anvilleExteriorAnchorReview(areaId,route).translation,implied=[s.translation.col-translation.col,s.translation.row-translation.row];
 return {from:'exterior-140s',to:n.referenceId,translation,bias,comparisons,supportedCount:supported.length,supportedLocations:[...new Set(supported.map(p=>p.time))],maxSupportedResidual:Math.max(...supported.map(p=>p.residual)),overlay,priorOffset:prior.slice(),impliedOffset:implied,consistentWithEarlierOffset:prior.every((v,i)=>v===implied[i]),sharedOrigin:null,crossGridEdges:[],tileVerified:false,routable:false};
}
// Audit the proposed common exterior coordinates without converting
// visual overlap or unobserved adjacency into a movement edge.
function anvilleExteriorGapReview(areaId,route,includeAligned=true){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const maps=anvilleCandidateMaps(areaId,route,includeAligned).filter(m=>m.section==='town');
 const offsets={'north-house-exterior-followup':{col:0,row:0},'exterior-60s':anvilleExteriorReferenceJoin(areaId,route).translation,'exterior-140s':anvilleExteriorNorthernJoin(areaId,route).translation};
 const key=p=>p.col+','+p.row,by=new Map(),directed=new Map();
 for(const m of maps){
  const o=offsets[m.id],project=p=>({col:p.col+o.col,row:p.row+o.row});
  for(const v of m.vertices){const p=project(v),k=key(p),q=by.get(k)||{...p,references:[]};q.references.push(m.id);by.set(k,q)}
  for(const e of m.edges){const from=project(e.from),to=project(e.to),k=key(from)+'>'+key(to),q=directed.get(k)||{from,to,references:[]};q.references.push(m.id);directed.set(k,q)}
 }
 const positions=[...by.values()],edges=[...directed.values()],overlaps=positions.filter(p=>p.references.length>1);
 const components=[],seen=new Set(),adj=new Map(positions.map(p=>[key(p),[]]));
 // Undirected components only diagnose geometric coverage gaps. They
 // never provide a path; direction is retained in the original graphs.
 for(const e of edges){adj.get(key(e.from)).push(key(e.to));adj.get(key(e.to)).push(key(e.from))}
 for(const p of positions){const k=key(p);if(seen.has(k))continue;const queue=[k];seen.add(k);for(let i=0;i<queue.length;i++)for(const v of adj.get(queue[i]))if(!seen.has(v)){seen.add(v);queue.push(v)}components.push({id:components.length,positions:queue.map(v=>by.get(v))})}
 const distance=(a,b)=>Math.abs(a.col-b.col)+Math.abs(a.row-b.row),gaps=[];
 for(let i=0;i<components.length;i++)for(let j=i+1;j<components.length;j++){
  let best=null;
  for(const from of components[i].positions)for(const to of components[j].positions){const d=distance(from,to);if(!best||d<best.distance)best={from:{col:from.col,row:from.row},to:{col:to.col,row:to.row},distance:d,components:[i,j],movementVerified:false}}
  gaps.push(best);
 }
 gaps.sort((a,b)=>a.distance-b.distance||a.components[0]-b.components[0]||a.components[1]-b.components[1]);
 const bridgeCandidates=[];
 // A minimum-distance forest is a review priority, not a walking route.
 const parent=components.map(c=>c.id),root=i=>{while(parent[i]!==i)i=parent[i];return i};
 for(const g of gaps){const a=root(g.components[0]),b=root(g.components[1]);if(a===b)continue;parent[b]=a;bridgeCandidates.push(g)}
 const missingReverse=edges.filter(e=>!directed.has(key(e.to)+'>'+key(e.from))).map(e=>({from:e.to,to:e.from,movementVerified:false}));
 return {positions,edges,overlaps,components,gaps,bridgeCandidates,missingReverse,sourcePositionCount:maps.reduce((n,m)=>n+m.vertices.length,0),sourceEdgeCount:maps.reduce((n,m)=>n+m.edges.length,0),sharedOrigin:null,crossGridEdges:[],tileVerified:false,routable:false};
}
// Final provisional join: re-opened four source windows. Cross-recording
// fits corroborate a stopped position north of the Movie 6 eastern stop,
// not the movement between them. No inferred edge, even in preview.
// Maintainer review of a continuous counted recording, kept separate
// from visual alignment and production navigation. A blocked attempt
// describes only that direction and context, not a permanent wall.
function anvilleReviewCrossing(areaId,route,record){
 if(areaId!==anvilleId||route?.id!==anvilleId||!record||record.target!=='final-east-gap')throw Error('Choose the exact exterior crossing review');
 const validText=(v,n)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=n;
 if(!validText(record.id,100)||!validText(record.source,160)||record.reviewed!==true||record.origin!=='north-house-exterior-followup'||record.plane!=='town-ground'||record.anchorMatched!==true||!Array.isArray(record.attempts)||record.attempts.length<4||record.attempts.length>5)throw Error('Continuous reviewed recording and matched doorway anchor required');
 const expected=['E','E','E','N','S'],dirs={E:[1,0],N:[0,-1],S:[0,1]};
 let current={col:0,row:0},last=-1,north=null,reverse=null;
 const attempts=[],edges=[],blocked=[];
 for(let i=0;i<record.attempts.length;i++){
  const a=record.attempts[i];
  if(!a||a.direction!==expected[i]||!Number.isFinite(a.start)||!Number.isFinite(a.end)||a.start<0||a.start<last||a.end<=a.start||!['moved','blocked','uncertain'].includes(a.outcome)||a.beforeStop!==true||a.afterStop!==true)throw Error('Invalid ordered movement attempt');
  if(i<3&&a.outcome!=='moved')throw Error('Three confirmed east steps required to reach crossing');
  if(i===4&&north!=='moved')throw Error('Return requires observed north movement');
  const [dx,dy]=dirs[a.direction],from={...current},target={col:current.col+dx,row:current.row+dy};
  const observed=a.outcome==='moved'?{...target}:a.outcome==='blocked'?{...from}:null;
  if(!observed||!a.observed||observed.col!==a.observed.col||observed.row!==a.observed.row){
   if(a.outcome!=='uncertain'||a.observed!==null)throw Error('Observed endpoint contradicts attempt');
  }
  const v={direction:a.direction,start:a.start,end:a.end,outcome:a.outcome,from,target,observed};
  attempts.push(v);last=a.end;
  if(a.outcome==='moved'){edges.push({from,to:target,direction:a.direction,source:record.source,start:a.start,end:a.end});current={...target}}
  if(a.outcome==='blocked')blocked.push({from,target,direction:a.direction,source:record.source,start:a.start,end:a.end,permanent:false});
  if(i===3)north=a.outcome;if(i===4)reverse=a.outcome;
 }
 const status=north==='moved'?'Forward crossing observed':north==='blocked'?'Blocked north attempt observed':'Crossing unresolved';
 return {id:record.id,target:record.target,source:record.source,origin:record.origin,plane:record.plane,status,attempts,edges,blocked,observedCrossing:north==='moved',reverseObserved:reverse==='moved',sharedOrigin:null,crossGridEdges:[],complete:false,tileVerified:false,routable:false};
}
function anvilleFinalExteriorGapReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const audit=anvilleExteriorGapReview(areaId,route,false),gap=audit.bridgeCandidates.find(g=>g.from.col===3&&g.from.row===0&&g.to.col===3&&g.to.row===-1);
 if(!gap)return null;
 const rows=[[131,.169,-24.083,125,37,55],[131.5,-.163,-23.804,122,31,51],[132,.09,-23.866,119,33,51],[132.5,.023,-23.991,122,33,52],[133,.176,-23.984,127,28,52],[133.5,.146,-24.039,118,38,53]];
 const samples=rows.map(([time,x,y,fit,held,total])=>({time,delta:[x,y],fit,held,total,accepted:held/total>=.55,tileVerified:false}));
 const accepted=samples.filter(s=>s.accepted),mean=[0,1].map(i=>accepted.reduce((sum,s)=>sum+s.delta[i],0)/accepted.length);
 return {gap:{from:{...gap.from},to:{...gap.to}},reference:{clip:'My Movie 6.mov',time:22,window:[18,28]},comparison:{clip:'ScreenRecording_12-05-2026 10-38-03_1.mp4',window:[125,141],samples,mean,maxSpread:Math.max(...accepted.map(s=>Math.hypot(s.delta[0]-mean[0],s.delta[1]-mean[1])))},reviewedApproaches:[{clip:'My Movie 7.mov',window:[15,40],observation:'Southern and western paths; no direct crossing found'},{clip:'My Movie 8.mov',window:[128,138],observation:'Bridge to house entrance via western approach; no direct crossing found'}],observedCrossing:false,reverseObserved:false,sharedOrigin:null,edges:[],tileVerified:false,routable:false,followup:{source:'Owner gameplay · Dec 5 · final north-house check',duration:47.638,referenceSize:[960,442],doorwayReturns:[5,22,46],eastEndpoint:[19,28.75,29.5,36.25,40],northEndpoint:[13.75,17.5,30.25,32.5,34],northDisplacement:[[-.023,-26.993],[.282,-26.862],[.247,-26.986]],southReturnDisplacement:[-.000,.015],northRepeatDisplacement:[-.006,.009],eastEndpointRepeatHeld:[115,118],northEndpointRepeatHeld:[120,125],crossingFitHeld:[[22,52],[20,50],[24,51]],patchRepeat:{reference:19,returns:[36.25,40],sampleCount:18,exactPeakCounts:[18,18],minCorrelation:[.86,.86],method:'25px Laplacian patch, 45px search radius'},localNorthSouthObserved:true,olderAnchorMatched:true,movie6AnchorMatched:true,candidateTileCount:1,globalJoinVerified:false,routable:false},alignedCrossing:anvilleAlignedCrossing(areaId,route),capture:{id:'final-east-gap',label:'Northern house east-side crossing',instruction:'Stand immediately outside the northern house doorway as at the start of Movie 6. Move east three single steps, pausing after each. At the east endpoint, attempt one north step and pause, then return south one step if the north step succeeded. If blocked, keep recording the attempted movement and do not assume a passage. Keep this in one continuous clip.'}};
}
// Aligned exterior coverage: observed standing evidence is independent of
// visible surface appearance and of verified collision. A polygon must never
// turn an unknown cell into a walkable or permanently blocked cell.
// Original 10-38-03, 92s. Ground-plane fits support a rough facade
// reference, not a doorway trigger. The front bases lie beyond the
// stopped-path sample extent, so keep the fractional estimates.
function anvilleSouthernFacadeReview(areaId,route){
 const a=anvilleSouthernAnchorMatch(areaId,route);if(!a?.matched)return null;
 const records=[
 {id:'interior-sw',label:'Southwestern house',pixels:[[206,383],[250,380],[352,383]],direct:[[-5.73,6.89],[-4.93,6.95],[-2.88,7.34]],via86:[[-5.65,6.83],[-4.86,6.89],[-2.83,7.27]]},
 {id:'interior-se',label:'Southeastern house',pixels:[[578,384],[675,380],[777,384]],direct:[[2.55,8.22],[5.40,8.55],[8.77,9.20]],via86:[[2.52,8.13],[5.33,8.46],[8.63,9.09]]}
 ];
 const facades=records.map(f=>({...f,points:f.direct.map((p,i)=>({col:(p[0]+f.via86[i][0])/2+a.translation.col,row:(p[1]+f.via86[i][1])/2+a.translation.row})),maxFitDifference:Math.max(...f.direct.map((p,i)=>Math.hypot(p[0]-f.via86[i][0],p[1]-f.via86[i][1]))),kind:'front-base appearance',triggerTile:null,landingTile:null,standingObserved:false,routable:false}));
 return {source:'Recording 2 · 10-38-03',time:92,referenceTime:60,viaTime:86,resolution:[960,442],groundFits:[{from:92,to:60,fit:80,held:23,total:39},{from:92,to:86,fit:108,held:30,total:39},{from:86,to:60,fit:119,held:29,total:43}],standingCheck:{pixel:[480,225],direct:[.01,2.96],via86:[0,2.96],expected:[0,3]},facades,extrapolated:true,collision:'unknown',routable:false};
}
function anvilleExteriorCoverage(areaId,route){
 const audit=anvilleExteriorGapReview(areaId,route),composite=anvilleExteriorComposite(areaId,route),n=anvilleNorthernAnchorMatch(areaId,route),south=anvilleSouthernAnchorMatch(areaId,route);
 if(!audit||!composite||!n?.matched||!south?.matched)return null;
 const features=composite.features.map(f=>({...f,points:f.points.map(([x,y])=>[x+n.translation.col,y+n.translation.row])}));
 const contains=(x,y,p)=>{let hit=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const [ax,ay]=p[i],[bx,by]=p[j];if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)hit=!hit}return hit};
 const key=(c,r)=>c+','+r,positions=new Map(audit.positions.map(p=>[key(p.col,p.row),p])),directions=[['N',0,-1],['E',1,0],['S',0,1],['W',-1,0]];
 const edges=new Set(audit.edges.map(e=>key(e.from.col,e.from.row)+'>'+key(e.to.col,e.to.row)));
 const facades=anvilleSouthernFacadeReview(areaId,route)?.facades||[];
 const cols=[...audit.positions.map(p=>p.col),...features.flatMap(f=>f.points.map(p=>p[0])),...facades.flatMap(f=>f.points.map(p=>p.col))],rows=[...audit.positions.map(p=>p.row),...features.flatMap(f=>f.points.map(p=>p[1])),...facades.flatMap(f=>f.points.map(p=>p.row))];
 const bounds={minCol:Math.floor(Math.min(...cols)),maxCol:Math.ceil(Math.max(...cols)),minRow:Math.floor(Math.min(...rows)),maxRow:Math.ceil(Math.max(...rows))};
 const cells=[],frontier=[];
 for(let row=bounds.minRow;row<=bounds.maxRow;row++)for(let col=bounds.minCol;col<=bounds.maxCol;col++){
  const p=positions.get(key(col,row)),appearance=features.filter(f=>contains(col,row,f.points)).map(f=>({id:f.id,kind:f.kind}));
  const directionsReview=directions.map(([direction,dx,dy])=>{const to={col:col+dx,row:row+dy};return {direction,to,status:edges.has(key(col,row)+'>'+key(to.col,to.row))?'observed movement':positions.has(key(to.col,to.row))?'unobserved connection':'unreviewed neighbor'}});
  const cell={col,row,appearance,references:p?.references.slice()||[],standingObserved:!!p,collision:'unknown',terrain:appearance.length?appearance.map(f=>f.kind):[],directions:p?directionsReview:[],routable:false};
  cells.push(cell);
  if(p)for(const d of directionsReview)if(d.status!=='observed movement')frontier.push({from:{col,row},...d});
 }
 const by=new Map(cells.map(c=>[key(c.col,c.row),c]));
 const reviews=frontier.map(f=>{const target=by.get(key(f.to.col,f.to.row));return {...f,targetAppearance:target?.appearance||[],priority:f.status==='unobserved connection'?1:target?.appearance.some(a=>a.kind==='path')?2:3}});
 reviews.sort((a,b)=>a.priority-b.priority||a.from.row-b.from.row||a.from.col-b.from.col||a.direction.localeCompare(b.direction));
 return {bounds,cells,features,facades,reviewTargets:reviews,observedStandingCount:positions.size,observedDirectedCount:edges.size,confirmedBlockedCount:0,complete:false,routable:false};
}
// Select a source-specific endpoint; projected overlap alone is not a
// connection. Explicit same-stop anchors cost zero walking movements.
function anvillePreviewGraph(areaId,route,includeInterior=false,includeSouth=false){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const n=anvilleNorthernAnchorMatch(areaId,route),south=anvilleSouthernAnchorMatch(areaId,route);
 const offsets={'north-house-exterior-followup':{col:0,row:0},'exterior-140s':n.translation,'exterior-60s':south.translation};
 const local=includeSouth?anvilleSouthernLocalNetwork(areaId,route):null;
 const maps=[...anvilleCandidateMaps(areaId,route).filter(m=>m.section==='town'||(includeInterior&&m.id==='north-interior')),...(local?.maps||[])],key=p=>p.reference+':'+p.col+','+p.row;
 for(const m of local?.maps||[])offsets[m.id]={col:0,row:0};
 if(includeInterior)offsets['north-interior']={col:0,row:0};
 const plane=p=>p.reference==='north-interior'||local?.maps.some(m=>m.id===p.reference)?p.reference:'town-ground';
 const by=new Map(),adj=new Map();
 for(const m of maps)for(const v of m.vertices){const o=offsets[m.id],k=key(v);by.set(k,{...v,key:k,x:v.col+o.col,y:v.row+o.row,plane:plane(v)});adj.set(k,[])}
 for(const m of maps)for(const e of m.edges)adj.get(key(e.from)).push({to:key(e.to),cost:1,evidence:e.observations,anchor:false});
 for(const a of [...(n.matched?[n]:[]),...south.anchors.filter(a=>a.matched)]){
  const x=key(a.old),y=key(a.newer);if(!by.has(x)||!by.has(y))continue;
  adj.get(x).push({to:y,cost:0,anchor:true});adj.get(y).push({to:x,cost:0,anchor:true});
 }
 for(const door of [...(includeInterior?[anvilleNorthDoorConnection(areaId,route),anvilleNorthDoorEntry(areaId,route)]:[]),...(local?.crossings||[])]){
  if(!door?.observed)continue;const from=key(door.from),to=key(door.to);if(by.has(from)&&by.has(to))adj.get(from).push({to,cost:1,door,anchor:false});
 }
 return {by,adj};
}
function anvilleMissingReverseWalks(by,adj){
 const targets=[],seen=new Set();
 for(const [recordedFrom,edges] of adj)for(const e of edges){
  if(e.anchor||e.door||e.cost!==1)continue;
  const a=by.get(e.to),b=by.get(recordedFrom);
  if(a.reference!==b.reference||Math.abs(a.col-b.col)+Math.abs(a.row-b.row)!==1||adj.get(a.key).some(v=>v.to===b.key))continue;
  const k=a.key+'>'+b.key;if(seen.has(k))continue;seen.add(k);
  const direction=({'0,-1':'north','1,0':'east','0,1':'south','-1,0':'west'})[(b.col-a.col)+','+(b.row-a.row)];
  targets.push({from:a.key,to:b.key,direction,reference:a.reference,kind:'unobserved reverse walk',movementVerified:false,routable:false});
 }
 return targets.sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to));
}
// Count ordered source-position pairs, not tiles or production routes.
// A single edge A->B would connect predecessors of A to successors of B
// that cannot already reach one another. Never insert that edge.
function anvilleVerificationRanking(areaId,route){
 const graph=anvillePreviewGraph(areaId,route,true,true);if(!graph)return null;
 const {by,adj}=graph,reach=new Map();
 for(const origin of by.keys()){
  const seen=new Set([origin]),queue=[origin];
  for(let i=0;i<queue.length;i++)for(const e of adj.get(queue[i]))if(!seen.has(e.to)){seen.add(e.to);queue.push(e.to)}
  reach.set(origin,seen);
 }
 const supported=[...reach.values()].reduce((n,s)=>n+s.size,0),union=new Set();
 const targets=anvilleMissingReverseWalks(by,adj).map(t=>{
  let gain=0;
  for(const [origin,seen] of reach)if(seen.has(t.from))for(const destination of reach.get(t.to))if(!seen.has(destination)){
   gain++;union.add(origin+'>'+destination);
  }
  return {...t,potentialNewPairs:gain};
 }).filter(t=>t.potentialNewPairs>0).sort((a,b)=>b.potentialNewPairs-a.potentialNewPairs||a.from.localeCompare(b.from)||a.to.localeCompare(b.to));
 return {positions:by.size,totalPairs:by.size*by.size,supportedPairs:supported,unsupportedPairs:by.size*by.size-supported,affectedPairs:union.size,targets,routable:false};
}
function anvilleExteriorPreview(areaId,route,state,includeInterior=false,includeSouth=false){
 const fail={start:null,end:null,steps:[],segments:[],crossings:[],movementCount:0,anchors:[],status:'Choose a start and destination',previewOnly:true,routable:false};
 const graph=anvillePreviewGraph(areaId,route,includeInterior,includeSouth);if(!graph)return fail;
 const {by,adj}=graph;
 const start=by.get(state?.start)||null,end=by.get(state?.end)||null,points=[...by.values()];
 const result={...fail,start,end,points};
 if(!start||!end)return result;
 // Dijkstra with a tiny bounded graph; minimize walking steps, then
 // reference changes to prefer the clearest equally short preview.
 const dist=new Map([[start.key,0]]),prev=new Map(),done=new Set();
 for(let i=0;i<by.size;i++){
  let k=null,best=Infinity;for(const [v,d] of dist)if(!done.has(v)&&d<best){best=d;k=v}
  if(k===null)break;if(k===end.key)break;done.add(k);
  for(const e of adj.get(k)){const cost=best+(e.cost?100:1);if(cost<(dist.get(e.to)??Infinity)){dist.set(e.to,cost);prev.set(e.to,{from:k,...e})}}
 }
 if(!dist.has(end.key)){
  // Reuse the actual recorded adjacency, not projected distance or
  // appearance. Weak connectivity is diagnostic, never a route.
  const reverse=new Map([...adj.keys()].map(k=>[k,[]]));
  for(const [k,edges] of adj)for(const e of edges)reverse.get(e.to).push(k);
  const reach=(origin,neighbors)=>{
   const seen=new Set([origin]),queue=[origin];
   for(let i=0;i<queue.length;i++)for(const k of neighbors(queue[i]))if(!seen.has(k)){seen.add(k);queue.push(k)}
   return seen;
  };
  const forward=k=>adj.get(k).map(e=>e.to);
  const weak=reach(start.key,k=>[...forward(k),...reverse.get(k)]);
  const connected=weak.has(end.key);
  const reverseSupported=connected&&reach(end.key,forward).has(start.key);
  // A single unrecorded reverse of a cardinal walk might close this
  // particular gap. Test reachability on each side without inserting
  // any edge, reversing a doorway, or equating projected positions.
  const toEnd=connected?reach(end.key,k=>reverse.get(k)):new Set();
  const reviewTargets=connected?anvilleMissingReverseWalks(by,adj).filter(t=>dist.has(t.from)&&toEnd.has(t.to)):[];
  const diagnosis={reviewTargets,kind:connected?'missing-directed-movement':'unjoined-components',reachablePositions:dist.size,sourceComponentPositions:weak.size,destinationComponentPositions:connected?weak.size:reach(end.key,k=>[...forward(k),...reverse.get(k)]).size,reverseSupported};
  return {...result,status:'No recorded directed path',diagnosis};
 }
 const edges=[];for(let k=end.key;k!==start.key;){const e=prev.get(k);if(!e)return {...result,status:'No recorded directed path'};edges.push(e);k=e.from}edges.reverse();
 const project=v=>({col:v.x,row:v.y}),anchors=[],evidence=[],crossings=[],segments=[{plane:start.plane,steps:[project(start)]}];
 for(const e of edges){if(e.anchor){anchors.push({from:e.from,to:e.to});continue}const p=by.get(e.to);if(e.door){crossings.push(e.door);segments.push({plane:p.plane,steps:[project(p)]});continue}segments[segments.length-1].steps.push(project(p));evidence.push(e.evidence)}
 // Never flatten separate coordinate planes into a drawable polyline.
 const steps=segments.length===1?segments[0].steps:[];
 return {...result,steps,segments,crossings,anchors,evidence,movementCount:evidence.length,status:'Recorded candidate path'};
}
// Turn only supported cardinal edges into human-readable instructions.
// A door is a separate instruction, never an assumed walking step.
function anvillePreviewDirections(preview){
 if(!preview?.segments?.length||preview.segments.length!==preview.crossings?.length+1)return [];
 const rows=[],dirs={'0,-1':'North','1,0':'East','0,1':'South','-1,0':'West'};
 for(let j=0;j<preview.segments.length;j++){
  const segment=preview.segments[j],steps=segment.steps;let group=null;
  if(!steps?.length)return [];
  for(let i=1;i<steps.length;i++){
   const from=steps[i-1],to=steps[i],dir=dirs[(to.col-from.col)+','+(to.row-from.row)];if(!dir)return [];
   if(group?.direction===dir){group.count++;group.to={...to}}
   else {group={kind:'walk',plane:segment.plane,direction:dir,count:1,from:{...from},to:{...to}};rows.push(group)}
  }
  if(j<preview.crossings.length){
   const door=preview.crossings[j];const names={'north-house-entry':'Enter northern house','north-house-exit':'Exit northern house','sw-house-entry':'Enter southwestern house','sw-house-exit':'Exit southwestern house','se-house-entry':'Enter southeastern house','se-house-exit':'Exit southeastern house'};
   if(!names[door.id])return [];
   rows.push({kind:'door',plane:segment.plane,id:door.id,label:names[door.id],nextPlane:preview.segments[j+1].plane,count:0});
  }
 }
 return rows;
}
function anvillePreviewProgress(preview,state){
 const directions=anvillePreviewDirections(preview),signature=preview?.start&&preview?.end?JSON.stringify([preview.start.key,preview.end.key,directions]):null;
 const stored=state?.progress,index=signature&&stored?.signature===signature&&Number.isInteger(stored.index)?Math.max(0,Math.min(directions.length,stored.index)):0;
 return {directions,signature,index,done:directions.length>0&&index===directions.length};
}
// Progress describes manually checked instructions, never detected player position.
function anvillePreviewHighlights(preview,state){
 const p=anvillePreviewProgress(preview,state);
 const walks=[],doors=[];
 let segmentIndex=0;
 for(const [index,d] of p.directions.entries()){
  const status=index<p.index?'checked':index===p.index?'current':'remaining';
  if(d.kind==='walk')walks.push({...d,index,status,segmentIndex});
  else{
   const a=preview.segments[segmentIndex],b=preview.segments[segmentIndex+1];
   if(!a?.steps.length||!b?.steps.length)return {walks:[],doors:[],done:false,manualOnly:true};
   doors.push({...d,index,status,departure:{plane:a.plane,...a.steps[a.steps.length-1]},arrival:{plane:b.plane,...b.steps[0]}});
   segmentIndex++;
  }
 }
 return {walks,doors,done:p.done,checkedSteps:walks.filter(w=>w.status==='checked').reduce((n,w)=>n+w.count,0),remainingSteps:walks.filter(w=>w.status!=='checked').reduce((n,w)=>n+w.count,0),manualOnly:true};
}
function anvillePreviewHighlightSvg(preview,state,plane,xy,attribute){
 const q=anvillePreviewHighlights(preview,state),colors={checked:'#9aa6ad',current:'#ffdb77',remaining:'#8acbe8'};
 const lines=q.walks.filter(w=>w.plane===plane).sort((a,b)=>Number(a.status==='current')-Number(b.status==='current')).map(w=>{
  const a=xy(w.from),b=xy(w.to);
  return '<polyline '+attribute+' data-anville-walk-status="'+w.status+'" points="'+[a,b].map(p=>p.join(',')).join(' ')+'" stroke="'+colors[w.status]+'" stroke-width="'+(w.status==='current'?4:2.5)+'"'+(w.status==='remaining'?' stroke-dasharray="4 3"':'')+' fill="none" stroke-linecap="round" pointer-events="none"><title>'+escape(w.direction+' '+w.count+' · '+w.status)+'</title></polyline>';
 }).join('');
 const doors=q.doors.filter(d=>d.status==='current').flatMap(d=>[d.departure,d.arrival]).filter(p=>p.plane===plane).map(p=>{const [x,y]=xy(p);return '<circle data-anville-current-door cx="'+x+'" cy="'+y+'" r="11" stroke="#ffdb77" stroke-width="3" fill="none" pointer-events="none"><title>Current doorway instruction</title></circle>'}).join('');
 return lines+doors;
}
function anvilleExteriorPreviewAction(areaId,route,state,action,value){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const q=anvilleExteriorPreview(areaId,route,state,true,true),next={start:q.start?.key||null,end:q.end?.key||null,mode:state?.mode==='end'?'end':'start'};
 if(action==='clear')return {start:null,end:null,mode:'start'};
 if(action==='progress'){
  const p=anvillePreviewProgress(q,state);if(!p.signature||!p.directions.length||!['next','back','reset'].includes(value))return null;
  const index=value==='reset'?0:Math.max(0,Math.min(p.directions.length,p.index+(value==='next'?1:-1)));
  return {...next,progress:{signature:p.signature,index}};
 }
 if(action==='mode'&&['start','end'].includes(value))return {...next,mode:value,...(state?.progress?{progress:state.progress}:{})};
 if(action==='swap')return {...next,start:next.end,end:next.start};
 if(action!=='pick'||!q.points.some(p=>p.key===value))return null;
 return {...next,[next.mode]:value,mode:next.mode==='start'?'end':'start'};
}
function anvillePreviewDirectionsPanel(preview,state,selected){
 const p=anvillePreviewProgress(preview,state),h=anvillePreviewHighlights(preview,state);if(!preview.segments.length)return '';
 if(!p.directions.length)return '<p data-anville-preview-directions>Already at selected destination (same matched position).</p>';
 const button=(value,label,disabled)=>'<button type="button" data-anville-preview-action="progress" data-anville-preview-value="'+value+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 const planeLabel=plane=>({'north-interior':'Northern house','town-ground':'Northern/town exterior','south-houses-exterior':'Southern exterior','southwest-interior-mat':'Southwestern house','southeast-interior-mat':'Southeastern house'})[plane]||'Exterior';
 const label=d=>d.kind==='walk'?'Walk '+d.direction.toLowerCase()+' '+d.count+' '+(d.count===1?'step':'steps'):d.label;
 const active=p.directions[p.index],view=({'north-interior':'interior-n','southwest-interior-mat':'interior-sw','southeast-interior-mat':'interior-se','south-houses-exterior':'south-edge'})[active?.plane]||'town';
 const needsView=active&&selected!==view;
 const rows=p.directions.map((d,i)=>'<li data-anville-instruction="'+i+'"'+(i===p.index?' aria-current="step"':'')+'><b>'+escape(label(d))+'</b> · '+escape(planeLabel(d.plane))+(d.kind==='door'?' · then inspect '+escape(planeLabel(d.nextPlane)):'')+(i<p.index?' · manually checked':'')+'</li>').join('');
 return '<section data-anville-preview-directions><h4>Walking instructions</h4><p data-anville-preview-progress role="status">'+(p.done?'All instructions manually checked':('Instruction '+(p.index+1)+' of '+p.directions.length+': '+escape(label(active))))+'</p><progress max="'+p.directions.length+'" value="'+p.index+'" aria-label="Manually checked instructions"></progress><p>'+h.checkedSteps+' of '+preview.movementCount+' walking steps manually checked · '+h.remainingSteps+' remaining.</p><p>Map: gold solid = current instruction; blue dashed = remaining; grey solid = manually checked. Gold ring = current doorway.</p><div class="flex">'+button('back','Previous',p.index===0)+button('next','Mark instruction done',p.done)+button('reset','Restart instructions',p.index===0)+(needsView?'<button type="button" data-builtin-room="'+view+'">Inspect current instruction map</button>':'')+'</div><ol>'+rows+'</ol><small>Manual checklist only. A checked instruction does not detect movement, verify collision, or establish your in-game location.</small></section>';
}
function anvillePreviewControls(preview,state,selected){
 const mode=state?.mode==='end'?'end':'start',button=(action,value,label,pressed)=>'<button type="button" data-anville-preview-action="'+action+'" data-anville-preview-value="'+escape(value)+'"'+(pressed===undefined?'':' aria-pressed="'+pressed+'"')+'>'+escape(label)+'</button>';
 const label=p=>p?p.reference+' ('+p.x+', '+p.y+')':'Not selected';
 const uncertainty=preview.evidence?.some(group=>group.some(e=>e.source==='Recording 2 western relative movement'))?'<p data-anville-relative-route-warning>Part of this path uses relative western movement counts. The original global grid fit disagrees; exact tile placement is provisional.</p>':'';
 const next=preview.crossings?.length?'<p>'+anvillePreviewDirections(preview).filter(d=>d.kind==='door').map(d=>escape(d.label)).join(' → ')+'</p>':'';
 const diagnostic=preview.diagnosis;
 const diagnosticHtml=diagnostic?'<p data-anville-route-gap="'+diagnostic.kind+'">'+(diagnostic.kind==='unjoined-components'?'These positions belong to separate recorded movement components. A matched connection is still needed; no route between them is assumed.':'These positions share a recorded component, but the necessary walking directions are not recorded.'+(diagnostic.reverseSupported?' The reverse direction has a recorded candidate path; use Swap to inspect it.':''))+' '+diagnostic.reachablePositions+' positions reachable from the selected start in this preview.</p>':'';
 const targetHtml=diagnostic?.reviewTargets?.length?'<details data-anville-single-step-review><summary>'+diagnostic.reviewTargets.length+' possible single-step verification targets</summary><p>Each is an unrecorded reverse of a recorded walk; if verified individually it could connect the selected endpoints. Do not assume it is passable.</p><ul>'+diagnostic.reviewTargets.slice(0,8).map(t=>'<li>'+escape(t.from)+' → '+escape(t.to)+' · '+escape(t.direction)+'</li>').join('')+'</ul>'+(diagnostic.reviewTargets.length>8?'<small>First eight targets shown.</small>':'')+'</details>':'';
 const localWarning=preview.segments.some(s=>['south-houses-exterior','southwest-interior-mat','southeast-interior-mat'].includes(s.plane))?'<p data-anville-southern-route-warning>Southern component: provisional relative counts and local doorway references only; no joined town origin or collision verification.</p>':'';
 const groups=['town-ground','north-interior','south-houses-exterior','southwest-interior-mat','southeast-interior-mat'].filter(plane=>preview.points.some(p=>p.plane===plane)).map(plane=>'<details><summary>'+ ({'town-ground':'Exterior source positions','north-interior':'Northern house positions','south-houses-exterior':'Southern exterior positions','southwest-interior-mat':'Southwestern house positions','southeast-interior-mat':'Southeastern house positions'})[plane]+'</summary><div class="flex">'+preview.points.filter(p=>p.plane===plane).map(p=>button('pick',p.key,label(p))).join('')+'</div></details>').join('');
 return '<section data-anville-preview-controls><h4>Test a recorded path</h4><div class="flex">'+button('mode','start','Set start',mode==='start')+button('mode','end','Set destination',mode==='end')+button('swap','','Swap')+button('clear','','Clear')+'</div><p>Tap an observed cell to set '+(mode==='start'?'start':'destination')+'. At overlaps choose a specific source below.</p><p data-anville-preview-result role="status">'+escape(preview.status)+(preview.segments.length?' · '+preview.movementCount+' movements · '+preview.anchors.length+' matched reference switches'+(preview.crossings.length?' · '+preview.crossings.length+' doorway transition':''):'')+'</p><p>Start: '+escape(label(preview.start))+' · Destination: '+escape(label(preview.end))+'</p>'+next+uncertainty+localWarning+diagnosticHtml+targetHtml+anvillePreviewDirectionsPanel(preview,state,selected)+'<button type="button" data-builtin-room="'+(selected==='interior-n'?'town':'interior-n')+'">'+(selected==='interior-n'?'Inspect exterior path':'Inspect northern house path')+'</button>'+groups+'<small>Manual preview only, not detected position or verified navigation.</small></section>';
}
function anvilleExteriorCoveragePanel(route,state){
 const q=anvilleExteriorCoverage(anvilleId,route);if(!q)return '';
 const preview=anvilleExteriorPreview(anvilleId,route,state,true,true);
 const b=q.bounds,scale=22,w=(b.maxCol-b.minCol+1)*scale,h=(b.maxRow-b.minRow+1)*scale;
 const xy=(col,row)=>[(col-b.minCol+.5)*scale,(row-b.minRow+.5)*scale];
 const colors={path:'#b6ac7f',structure:'#77838a',grass:'#76936a',vegetation:'#476a50'};
 const shapes=q.features.map(f=>'<polygon points="'+f.points.map(p=>xy(...p).join(',')).join(' ')+'" fill="'+(colors[f.kind]||'#647680')+'" opacity=".65"><title>'+escape(f.id)+' · appearance only</title></polygon>').join('');
 const facades=q.facades.map(f=>{const p=f.points.map(p=>xy(p.col,p.row)),[x,y]=p[1];return '<g data-anville-southern-facade="'+escape(f.id)+'" data-builtin-room="'+escape(f.id)+'" style="cursor:pointer"><title>'+escape(f.label)+' · approximate front, inspect interior</title><polyline points="'+p.map(v=>v.join(',')).join(' ')+'" fill="none" stroke="#f4cb83" stroke-width="4" stroke-dasharray="5 3"/><circle cx="'+x+'" cy="'+y+'" r="7" fill="#f4cb83"/><text x="'+x+'" y="'+(y-10)+'" text-anchor="middle" fill="#fff" font-size="11">'+(f.id==='interior-sw'?'SW house':'SE house')+'</text></g>'}).join('');
 const tiles=q.cells.map(c=>{const [x,y]=xy(c.col,c.row);const pick=preview.points.find(p=>p.plane==='town-ground'&&p.x===c.col&&p.y===c.row);return '<rect data-anville-coverage-cell="'+c.col+','+c.row+'" data-standing="'+c.standingObserved+'"'+(pick?' data-anville-preview-action="pick" data-anville-preview-value="'+escape(pick.key)+'" style="cursor:pointer"':'')+' x="'+(x-scale/2+1)+'" y="'+(y-scale/2+1)+'" width="'+(scale-2)+'" height="'+(scale-2)+'" fill="'+(c.standingObserved?'#79c89b':'none')+'" fill-opacity=".65" stroke="#8296a2" stroke-opacity=".45"><title>'+c.col+','+c.row+' · '+(c.standingObserved?'Standing observed':'Unreviewed standing')+' · collision unknown</title></rect>'}).join('');
 const arrows=q.cells.filter(c=>c.standingObserved).flatMap(c=>c.directions.filter(d=>d.status==='observed movement').map(d=>{const [x,y]=xy(c.col,c.row),[u,v]=xy(d.to.col,d.to.row),dx=u-x,dy=v-y;return '<path d="M'+(x+dx*.18)+' '+(y+dy*.18)+'L'+(x+dx*.79)+' '+(y+dy*.79)+'" stroke="#d7f4e1" stroke-width="1.3" pointer-events="none" marker-end="url(#anville-coverage-arrow)"/>'})).join('');
 const line=anvillePreviewHighlightSvg(preview,state,'town-ground',p=>xy(p.col,p.row),'data-anville-preview-line');
 const pins=[['S',preview.start],['D',preview.end]].filter(p=>p[1]?.plane==='town-ground').map(([label,p])=>{const [x,y]=xy(p.x,p.y);return '<g pointer-events="none"><circle cx="'+x+'" cy="'+y+'" r="8" fill="#203b4d" stroke="#fff"/><text x="'+x+'" y="'+(y+3)+'" fill="#fff" text-anchor="middle" font-size="9">'+label+'</text></g>'}).join('');
 const controls=anvillePreviewControls(preview,state,'town');
 const ranking=anvilleVerificationRanking(anvilleId,route);
 const rankingHtml=ranking?'<details data-anville-verification-ranking><summary>Highest-impact movement checks · '+ranking.targets.length+' possible targets</summary><p>'+ranking.affectedPairs+' currently unsupported ordered source-position pairs could each be connected by at least one of these checks, if the movement is verified. Counts overlap; do not add them.</p><ol>'+ranking.targets.slice(0,8).map(t=>'<li>'+escape(t.from)+' → '+escape(t.to)+' · '+escape(t.direction)+' · '+t.potentialNewPairs+' potential new pairs</li>').join('')+'</ol><small>First eight targets at most. Review only; no connection is assumed.</small></details>':'';
 return '<section data-anville-exterior-coverage><h4>Aligned exterior terrain and movement coverage</h4><p>'+q.observedStandingCount+' observed candidate positions · '+q.observedDirectedCount+' directed movement observations · '+q.confirmedBlockedCount+' confirmed blocked cells.</p><svg role="img" aria-label="Exterior terrain appearance with observed standing cells and directed movement" viewBox="0 0 '+w+' '+h+'" style="display:block;width:100%;max-width:520px;margin:auto;background:#26343d"><defs><marker id="anville-coverage-arrow" markerWidth="4" markerHeight="4" refX="3" refY="2" orient="auto"><path d="M0 0L4 2L0 4Z" fill="#d7f4e1"/></marker></defs>'+shapes+tiles+arrows+facades+line+pins+'</svg>'+controls+rankingHtml+'<p>Gold dashed lines: approximate southern house fronts from 92s, not entrance tiles. Select either to inspect its room. <span class="flex">'+q.facades.map(f=>'<button type="button" data-builtin-room="'+escape(f.id)+'">Inspect '+escape(f.label)+'</button>').join('')+'</span></p><p>Green = observed candidate standing position; pale arrows = recorded direction; unfilled cells = standing unreviewed. Terrain outlines are approximate appearance, not a collision mask. Even observed positions have unverified exact tile geometry.</p><details><summary>Targeted movement review ('+q.reviewTargets.length+' directions)</summary><p>Check missing directions between known positions first, then neighboring path appearance. Do not treat unobserved movement as a wall.</p><ol>'+q.reviewTargets.slice(0,16).map(t=>'<li>('+t.from.col+', '+t.from.row+') '+t.direction+' → ('+t.to.col+', '+t.to.row+') · '+escape(t.status)+'</li>').join('')+'</ol><small>First 16 review targets; no additional movement asserted.</small></details></section>';
}
function anvilleExteriorReferenceJoinPanel(route){
 const q=anvilleExteriorReferenceJoin(anvilleId,route),n=anvilleDoorwayCalibration(anvilleId,route),u=anvilleExteriorNorthernJoin(anvilleId,route);if(!q||!n||!u)return '';
 const audit=anvilleExteriorGapReview(anvilleId,route),finalGap=anvilleFinalExteriorGapReview(anvilleId,route);
 const xy=p=>[18+(p.col+3)*24,18+(p.row+7)*24],grid=[];
 for(let row=-7;row<=4;row++)for(let col=-3;col<=8;col++){const [x,y]=xy({col,row});grid.push('<rect x="'+(x-12)+'" y="'+(y-12)+'" width="24" height="24" fill="none" stroke="#778892" stroke-opacity=".5"/>')}
 const marks=n.positions.map(p=>{const [x,y]=xy(p);return '<circle cx="'+x+'" cy="'+y+'" r="4" fill="#77d5ff"/>'}).join('');
 const overlay=q.overlay.map(p=>{const [x,y]=xy(p);return '<circle data-anville-join-overlay cx="'+x+'" cy="'+y+'" r="7" stroke="#e6c779" stroke-width="2" fill="none"><title>Older southern survey translated by candidate offset; '+p.times.join('/')+'s</title></circle>'}).join('');
 const north=u.overlay.map(p=>{const [x,y]=xy(p);return '<circle data-anville-northern-join-overlay cx="'+x+'" cy="'+y+'" r="7" stroke="#b9a5f0" stroke-width="2" fill="none"><title>Older northern survey translated by candidate offset; '+p.times.join('/')+'s</title></circle>'}).join('');
 const anchored=anvilleAnchoredCandidatePath(anvilleId,route,{reference:'north-house-exterior-followup',col:0,row:0},{reference:'exterior-140s',col:0,row:0});
 const preview=anchored.steps.length>1?'<polyline data-anville-anchored-preview points="'+anchored.steps.map(p=>xy(p).join(',')).join(' ')+'" fill="none" stroke="#e6d49b" stroke-width="3" stroke-dasharray="4 3"/>' : '';
 const lines=audit.edges.map(e=>{const [x,y]=xy(e.from),[u,v]=xy(e.to);return '<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="#91b9cf" stroke-width="1.5" opacity=".85"/>'}).join('');
 const gaps=audit.bridgeCandidates.map(e=>{const [x,y]=xy(e.from),[u,v]=xy(e.to);return '<path data-anville-review-gap d="M'+x+' '+y+'L'+u+' '+v+'" stroke="#f1a76b" stroke-width="2" stroke-dasharray="3 5"><title>Candidate coverage gap; '+e.distance+' Manhattan units; not a route</title></path>'}).join('');
 return '<section data-anville-reference-join><h4>Exterior shared-origin hypothesis</h4><p>Older southern survey: proposed offset (0, +1), '+q.supportedCount+' of '+q.comparisons.length+' comparisons across '+q.independentSupportedLocations+' distinct locations. Older northern survey: proposed offset (+3, -5), '+u.supportedCount+' of '+u.comparisons.length+' comparisons across '+u.supportedLocations.length+' distinct locations using closer eastward camera views.</p><svg role="img" aria-label="Provisional overlay of three exterior surveys; not connected routing" viewBox="0 0 300 300" style="width:100%;max-width:420px;display:block;margin:auto;background:#26343d">' +grid.join('')+lines+gaps+marks+overlay+north+preview+'</svg><p>Blue: newer reference. Amber rings: '+q.overlay.length+' older southern candidate positions. Purple rings: '+u.overlay.length+' older northern candidate positions. Both offsets imply the earlier relative offset (-3, +6); this consistency supports further review, not certification. The foot-reference bias was fitted at one southern location. No cross-grid movement edges or certified shared coordinates.</p><p data-anville-anchored-summary>Gold dashed line: '+(anchored.steps.length-1)+' observed candidate movement steps from the house doorway to the older northern survey reference, joined only at the matched standing position. Preview only; not live routing.</p><details data-anville-gap-audit><summary>Coverage gaps and next verification priorities</summary><p>'+audit.sourcePositionCount+' source positions collapse to '+audit.positions.length+' provisional coordinates with '+audit.overlaps.length+' overlaps. '+audit.components.length+' disconnected clusters in the undirected geometric audit, '+audit.missingReverse.length+' directed connections lacking a recorded reverse. Dashed orange lines indicate gaps, not walking paths.</p><ol>'+audit.bridgeCandidates.map(g=>'<li>('+g.from.col+', '+g.from.row+') to ('+g.to.col+', '+g.to.row+') · '+g.distance+' minimum grid units; movement unverified</li>').join('')+'</ol><small>Distances are Manhattan lower bounds; obstacles and actual routes are unknown.</small>'+(finalGap?'<div data-anville-final-gap-check><h5>Targeted crossing verification</h5><p>'+finalGap.comparison.samples.filter(s=>s.accepted).length+' repeat comparisons in the older footage locate the stop just north of the newer endpoint; those older clips did not contain a continuous crossing.</p><p data-anville-final-local-crossing>New owner recording: repeated movement north and south beside the northern house is visible. The repeated stops agree locally; cross-position feature fits are weak. Movie 6 doorway and east stops now match the new footage. Both crossing directions are retained in the local candidate graph. The older northern survey now matches at one shared stationary anchor; the southern reference also matches at three distinct standing positions. Exact collision is provisional.</p><svg data-anville-local-crossing-diagram role="img" aria-label="Local observed north and south movement; independent coordinates" viewBox="0 0 200 110" style="width:100%;max-width:260px;display:block;margin:auto"><rect x="70" y="8" width="34" height="34" fill="none" stroke="#91b9cf"/><rect x="70" y="68" width="34" height="34" fill="none" stroke="#91b9cf"/><path d="M80 66V46l-5 7m5-7 5 7M94 44v20l-5-7m5 7 5-7" fill="none" stroke="#91b9cf" stroke-width="2"/><text x="112" y="29" fill="currentColor" font-size="10">North stop</text><text x="112" y="89" fill="currentColor" font-size="10">East stop</text></svg><p>Independent repeat check: '+finalGap.followup.patchRepeat.sampleCount+' image patches returned to the same integer-pixel match at both sampled return stops. This corroborates the local repeat, not a shared origin or exact collision map.</p><p>The 10-38-03 survey matches the northern stop in '+finalGap.alignedCrossing.anchorMatchCount+' repeated comparisons; three southern anchor locations also match. Exact collision remains under review.</p></div>':'')+'</details></section>';
}
function anvilleLocalMovementPanel(route,selected){
 const maps=anvilleCandidateMaps(anvilleId,route).filter(m=>m.section===selected||(selected==='north-grass'&&m.id==='exterior-140s'));
 if(!maps.length)return '';
 return '<details data-anville-local-movement><summary>Recorded local movement coverage</summary><p>Repeated observations are grouped by directed connection without losing their source intervals. Local references are separate; no cross-reference routes.</p>'+maps.map(m=>'<div data-anville-movement-reference="'+escape(m.id)+'"><b>'+escape(m.label)+'</b><p>'+m.vertices.length+' candidate positions · '+m.edges.length+' unique directed connections · '+m.intervalCount+' recorded intervals</p></div>').join('')+'<small>Candidate evidence only; not certified walkability.</small></details>';
}
function anvilleDoorwayCalibrationPanel(route){
 const q=anvilleDoorwayCalibration(anvilleId,route);if(!q)return '';
 const point=(col,row)=>({reference:q.referenceId,col,row}),preview=anvilleLocalCandidatePath(anvilleId,route,point(3,0),point(0,3));
 const xy=p=>[22+(p.col+3)*36,28+p.row*36],grid=[];
 for(let row=0;row<=3;row++)for(let col=-3;col<=3;col++){const [x,y]=xy({col,row});grid.push('<rect x="'+(x-18)+'" y="'+(y-18)+'" width="36" height="36" fill="none" stroke="#778892" stroke-opacity=".6"/>')}
 const edges=q.edges.map(e=>{const [x,y]=xy(e.from),[u,v]=xy(e.to);return '<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="#8ad7ef" stroke-width="2"/>'}).join('');
 const dots=q.positions.map(p=>{const [x,y]=xy(p);return '<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+(p.col===0&&p.row===0?'#f2cb76':'#77d5ff')+'"><title>'+p.col+', '+p.row+' · '+p.times.join('/')+'s</title></circle>'}).join('');
 return '<section data-anville-doorway-calibration><h4>Northern house exterior — follow-up movement calibration</h4><p>'+q.positions.length+' candidate standing positions and '+q.edges.length+' adjacent sampled directional intervals, anchored at the outside doorway. Horizontal reference spacing '+q.pitchX.toFixed(2)+' px; vertical perspective model residual '+q.verticalResidual.toFixed(2)+' px. Samples at 2s are excluded from edge construction because stopping is not established.</p><svg role="img" aria-label="Local candidate movement grid near northern house doorway" viewBox="0 0 260 165" style="display:block;width:100%;max-width:380px;background:#26343d;margin:auto">' +grid.join('')+edges+'<polyline data-anville-local-path-preview points="'+preview.steps.map(p=>xy(p).join(',')).join(' ')+'" fill="none" stroke="#fff" stroke-width="3"/>'+dots+'</svg><p>White: six-movement recorded candidate preview from the eastern endpoint via the doorway reference to the southern endpoint. Amber: reference position. Movie 7 before entry and after exit agrees with the same exterior reference within '+Math.max(...q.outside.map(s=>s.referenceAgreement)).toFixed(2)+' resized-frame px. Interior tile, collision and global coordinate alignment remain unresolved.</p><small>Local reference only; no production tile route.</small></section>';
}
function anvilleExteriorLatticePanel(route,landmarks){
 const q=anvilleExteriorLattice(anvilleId,route);if(!q)return '';
 const scale=21,xy=p=>[(p[0]+5.5)*scale+8,(p[1]+9.5)*scale+8],points=p=>p.map(v=>xy(v).join(',')).join(' ');
 const colors={path:'#b6ac7f',structure:'#77838a',grass:'#76936a',vegetation:'#476a50'};
 const features=q.features.map(f=>'<polygon data-anville-exterior-lattice-feature="'+escape(f.id)+'" points="'+points(f.points)+'" fill="'+colors[f.kind]+'" stroke="#35434a"><title>'+escape(f.label)+'</title></polygon>').join('');
 const grid=[];for(let row=-9;row<=6;row++)for(let col=-5;col<=11;col++){const [x,y]=xy([col-.5,row-.5]);grid.push('<rect x="'+x+'" y="'+y+'" width="'+scale+'" height="'+scale+'" fill="none" stroke="#e7e8e2" stroke-opacity=".22" stroke-width=".6"/>')}
 const edges=[...q.edges,...anvilleNorthernApproachReview(anvilleId,route).edges,...anvilleNorthernPerimeterReview(anvilleId,route).edges].map(e=>{const [x,y]=xy([e.from.col,e.from.row]),[u,v]=xy([e.to.col,e.to.row]);return '<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="#92c5dd" stroke-width="2"/>'}).join('');
 const marks=anvilleNorthernExtendedPositions(anvilleId,route).map(p=>{const [x,y]=xy([p.col,p.row]);return '<circle cx="'+x+'" cy="'+y+'" r="3.5" fill="#77d5ff"><title>'+escape(p.times.join(', ')+'s')+'</title></circle>'}).join('');
 const checks=q.crossChecks.map(s=>{const [x,y]=xy([s.col,s.row]);return '<circle cx="'+x+'" cy="'+y+'" r="4" fill="none" stroke="#f2cb76" stroke-width="2"><title>Earlier sample '+s.time+'s</title></circle>'}).join('');
 return '<section data-anville-exterior-lattice><h4>Northern house exterior — local ground alignment</h4><p>'+q.fitCount+' candidate stopped samples fit the separate 140s reference lattice (maximum fitted residual '+q.maxFitResidual.toFixed(2)+' px). Two intermediate samples excluded. Earlier 100s and 112s remain independent cross-checks. Dense 128–140s review adds five candidate positions and five directed intervals including the 132s location; closer-view registration retains the original 140s reference. Dense 142–182s review recovers three further candidate positions and twenty recorded intervals along the perimeter.</p><svg role="img" aria-label="Local exterior candidate grid, sampled positions and approximate ground outlines" viewBox="0 0 374 352" style="display:block;width:100%;max-width:460px;background:#26343d;margin:auto">'+features+grid.join('')+edges+marks+(landmarks?checks:'')+'</svg><p>Blue: sampled standing positions; lines: adjacent sample intervals; amber rings: earlier cross-checks. No collision or unobserved path inferred. Northern-house exit at 59s is visible; registration to 60s suggests one local northward step relative to the later position, but the doorway and interior/exterior origins are not linked to this grid.</p><small>Local image fit only. No production route, complete town boundary or exact doorway trigger is established.</small></section>';
}
// Map review stages are derived from existing section evidence, not a
// completion percentage or an assertion of verified world tiles.
function anvilleSectionStatus(areaId,route){
 if(!anvilleViews(areaId,route).length)return [];
 const descriptions={
  'rail-yard':['Registered local geometry','Bridge deck and separate railway elevation; stair connection observed.'],
  'north-grass':['Candidate local grid','Path and grass alignment; hidden Ultra Ball tile not established.'],
  'station':['Registered local geometry','Platform paving and both recorded stair directions; exact landings and stair count unknown.'],
  'town':['Aligned candidate grid','Three exterior references linked at four matched standing positions; exact collision and complete coverage unknown.'],
  'south-edge':['Approximate overview','Southern bank appearance; exact limits and walkability unknown.'],
  'interior-sw':['Registered local geometry','Three room views and approximate furniture; tile scale unknown.'],
  'interior-se':['Registered local geometry','Depot Agent corridor and gift observed; exact interaction tile unknown.'],
  'interior-n':['Candidate local grid','Recorded interior loop and matched doorway endpoints in both directions; mat-to-center return remains unobserved.']
 };
 return [...anvilleZones,...anvilleInteriors].map(v=>({id:v.id,name:v.name,stage:descriptions[v.id][0],description:descriptions[v.id][1],tileVerified:false,routable:false}));
}
// Close-out checklist: distinguish existing footage retrieval from new
// gameplay gaps and validation. Do not repeat matched door endpoints.
function anvilleCompletionReview(areaId,route){
 if(areaId!==anvilleId||route?.id!==anvilleId)return null;
 const coverage=anvilleExteriorCoverage(areaId,route),passages=anvillePassageReadiness(areaId,route),north=anvilleNorthTileReview(areaId,'interior-n'),west=anvilleWesternLoopReview(areaId,route);
 const groups=[
 {id:'southern-doors',priority:1,views:['interior-sw','interior-se','town'],kind:'footage-first',clips:['My Movie 1.mov','My Movie 7.mov','My Movie 8.mov'],label:'Southern houses',needed:'The two southern houses share a separate local component, including a measured nine-step eastward corridor and matched local doors. Connect this component to the northern town grid with counted stopped steps; complete room and boundary coverage.',observed:passages.filter(p=>['sw-in','sw-out','se-in','se-out'].includes(p.id)).length,matched:passages.filter(p=>['sw-in','sw-out','se-in','se-out'].includes(p.id)&&p.departure&&p.arrival).length},
 {id:'railway',priority:2,views:['station','rail-yard'],kind:'footage-first',clips:['My Movie 8.mov'],label:'Station and bridge',needed:'Review existing footage first. Match top/bottom staircase landings in both directions, then connect platform, bridge and town approaches. Preserve separate elevations.',observed:passages.filter(p=>p.kind==='stairs').length,matched:passages.filter(p=>p.kind==='stairs'&&p.departure&&p.arrival).length},
 {id:'west-grid',priority:3,views:['town','north-grass'],kind:'targeted-capture',clips:[],label:'Western loop and exterior collision',needed:'Start on the known northern-house exterior doorway, walk counted single steps around the western loop and stop after each move; safely check missing directions and boundaries. The existing loop is relative, not exact global calibration.',observed:west.intervals.length,matched:null},
 {id:'north-return',priority:4,views:['interior-n'],kind:'targeted-capture',clips:[],label:'Northern interior return and collision',needed:'Enter the northern house, pause on the mat, walk north one step at a time to the center, then check reachable floor and furniture edges. No need to repeat the already matched door endpoints.',observed:north.vertices.length,matched:null},
 {id:'landmarks',priority:5,views:['town','north-grass','interior-sw','interior-se','rail-yard','station','south-edge'],kind:'targeted-capture',clips:[],label:'NPCs, items and access',needed:'Stop at interaction tiles of available NPCs, hidden item, den and travel access points. If collected or unavailable, record that state; do not reset progress.',observed:null,matched:null},
 {id:'release-qa',priority:6,views:[],kind:'validation',clips:[],label:'Final native and browser QA',needed:'Validate exact candidate head, mobile and desktop selection, persistence, elevation transitions, collision and unsupported routes before production approval.',observed:null,matched:null}
 ];
 return {groups,summary:{exteriorPositions:coverage.observedStandingCount,exteriorEdges:coverage.observedDirectedCount,missingDirections:coverage.reviewTargets.length,confirmedBlocked:coverage.confirmedBlockedCount,sectionDirections:passages.length,matchedEndpointPairs:passages.filter(p=>p.departure&&p.arrival).length},complete:false,routable:false};
}
function anvilleFollowupCapture(areaId,route){
 const q=anvilleCompletionReview(areaId,route);if(!q)return [];
 return q.groups.filter(g=>g.kind!=='validation').map(g=>({id:g.id,label:g.label,instruction:g.needed,kind:g.kind,clips:g.clips.slice()}));
}
// Overview viewport is display-only; never changes a tile or selection.
function anvilleViewport(value,action){
 const levels=[1,1.5,2,3],z=levels.includes(value?.zoom)?value.zoom:1;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const center=(v,size,zoom)=>clamp(Number.isFinite(v)?v:size/2,size/(2*zoom),size-size/(2*zoom));
 let zoom=z,x=center(value?.x,339,z),y=center(value?.y,344,z);
 if(action==='reset')return {zoom:1,x:169.5,y:172};
 if(action==='in')zoom=levels[Math.min(levels.length-1,levels.indexOf(z)+1)];
 if(action==='out')zoom=levels[Math.max(0,levels.indexOf(z)-1)];
 if(action==='left')x-=339/z/4;if(action==='right')x+=339/z/4;
 if(action==='up')y-=344/z/4;if(action==='down')y+=344/z/4;
 return {zoom,x:center(x,339,zoom),y:center(y,344,zoom)};
}
function anvilleViewportControls(value){
 const v=anvilleViewport(value),button=(action,label,disabled=false)=>'<button type="button" data-anville-viewport="'+action+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
 return '<div data-anville-viewport-controls role="group" aria-label="Anville overview zoom and pan" class="flex">'+button('out','Zoom out',v.zoom===1)+button('in','Zoom in',v.zoom===3)+button('reset','Reset view',v.zoom===1)+button('left','Left',v.x<=339/(2*v.zoom))+button('right','Right',v.x>=339-339/(2*v.zoom))+button('up','Up',v.y<=344/(2*v.zoom))+button('down','Down',v.y>=344-344/(2*v.zoom))+'<small>'+Math.round(v.zoom*100)+'% · exterior overview only</small></div>';
}
// Original decorative SVG fills. All artwork stays inside the existing
// source outlines; no new obstacles, coordinates or collision inference.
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
function anvilleExteriorArtwork(layout){const annotate=p=>({...p,artworkType:p.id==='rail-building'?'rail-roof':p.id.endsWith('-house-footprint')?'house':undefined});const art=mapExteriorArtwork({...layout,surfaces:layout.surfaces.map(annotate)},'av',true);return {...art,fill:p=>art.fill(annotate(p))};}
function anvilleRender(areaId,{selected,landmarks=true,destination,viewport,exteriorPreview,terrainPilot,terrainOverlay=false},route){
 const v=anvilleViewport(viewport),vb=[v.x-339/(2*v.zoom),v.y-344/(2*v.zoom),339/v.zoom,344/v.zoom].join(' ');
 const views=anvilleViews(areaId,route),layout=anvilleLayout(areaId,route);if(!layout)return '';
 const survey=globalThis.V5AnvilleReferenceSurvey,overlayAvailable=typeof survey?.renderMapOverlay==='function';
 const inside=anvilleInteriors.find(v=>v.id===selected);
 const active=inside?null:views.find(v=>v.id===selected)||views[0];
 const railwayPlane=active?.id==='station'?'station-lower-appearance':active?.id==='rail-yard'?'bridge-upper-appearance':null;
 const railwayGrid=terrainOverlay&&railwayPlane&&survey?.railwayCandidates?.(layout).find(q=>q.map.plane===railwayPlane);
 const raised=terrainOverlay&&['north-grass','station'].includes(active?.id)?survey?.raisedCandidates?.(layout)||[]:[];
 const raisedPlanes=raised.filter(q=>active?.id==='north-grass'?q.map.plane.startsWith('north-'):q.map.plane==='station-stairs-appearance');
 const overlay=terrainOverlay&&overlayAvailable&&!inside?(railwayPlane?(railwayGrid?survey.renderMapOverlay(railwayGrid):''):active?.id==='north-grass'&&raisedPlanes.length?'':survey.renderMapOverlay())+raisedPlanes.map(q=>survey.renderMapOverlay(q)).join(''):'';
 const selectedView=inside?.id||active?.id;
 const currentDestination=anvilleDestinationPreviews(anvilleId,route,selectedView).find(d=>d.id===destination);
 const connected=anvilleSectionLinks(anvilleId,route,selectedView);
 // Existing observed edges only. These marker locations describe the
 // visible doorway/stair or bridge end, not standing or trigger tiles.
 const passagePoints={'stairs-up':[40,238],'stairs-down':[40,207],'bridge-town':[148,200],'town-bridge':[148,200],'town-south':[212,213],'south-town':[212,253],'sw-in':[180,239],'se-in':[247,239],'n-in':[215,181]};
 const passageMarkers=connected.filter(l=>l.view&&passagePoints[l.id]).map(l=>{
  const [x,y]=passagePoints[l.id],next=l.view===currentDestination?.nextView;
  return '<g data-anville-map-passage="'+escape(l.id)+'" data-builtin-room="'+escape(l.view)+'" style="cursor:pointer"><title>'+escape('Inspect '+l.label+' via '+l.kind+'; exact tile unverified')+'</title><circle cx="'+x+'" cy="'+y+'" r="'+(next?9:6)+'" fill="'+(next?'#ffe292':'#d7e5eb')+'" stroke="#26343d" stroke-width="1.2"/><path d="M'+(x-2)+' '+(y-3)+'l3 3 -3 3" fill="none" stroke="#26343d" stroke-width="1.4"/></g>';
 }).join('');
 const trialApproach=terrainOverlay&&selectedView==='town'&&['rare-candy','weekend-trades'].includes(destination)?survey?.houseApproachCandidate?.(anvilleExteriorCoverage(anvilleId,route),destination):null;
 const approachLine=trialApproach?survey.renderHouseApproach(trialApproach):'';
 const overlayTitle=railwayPlane==='station-lower-appearance'?'Lower station platform and unregistered staircase':railwayPlane==='bridge-upper-appearance'?'Upper bridge':active?.id==='north-grass'?'Northern clearing and paved approach (separate planes)':'Town ground';
 const palette={rail:'#757b80',platform:'#858d97',stairs:'#9a9482',building:'#a29cbb',bank:'#93724e',vegetation:'#477d59'};
 const labels=(x,y,t)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="#fff" font-size="10">'+escape(t)+'</text>';
 const rects=views.map(v=>'<g data-anville-zone="'+v.id+'" data-builtin-room="'+v.id+'" style="cursor:pointer"><title>'+escape('Inspect '+v.name)+'</title><rect x="'+v.x+'" y="'+v.y+'" width="'+v.w+'" height="'+v.h+'" rx="5" fill="transparent" stroke="'+(terrainOverlay?(active===v?'#ffe292':'#8aa5a5'):'transparent')+'" stroke-width="'+(active===v?2:1)+'" stroke-dasharray="5 4"/></g>').join('');
 const features=layout.features.map(f=>'<g data-anville-feature="'+f.id+'"'+(f.kind!=='rail'&&!terrainOverlay?' opacity="0"':'')+'><title>'+escape(f.label)+'</title>'+(f.kind==='rail'?'<ellipse cx="'+(f.x+f.w/2)+'" cy="'+(f.y+f.h/2)+'" rx="'+f.w/2+'" ry="'+f.h/2+'" fill="'+palette[f.kind]+'" stroke="#c4c8c9"/>':'<rect x="'+f.x+'" y="'+f.y+'" width="'+f.w+'" height="'+f.h+'" rx="3" fill="none" stroke="'+palette[f.kind]+'" stroke-dasharray="2 3" opacity=".65"/>')+'</g>').join('');
 const artwork=anvilleExteriorArtwork(layout);
 const surfacePalette={structure:'#64717d',ground:'#93b583',paving:'#d3bd95',stairs:'#a3bec8',rail:'#697579',bank:'#8d694f',vegetation:'#3e654e'};
 const surfaces=layout.surfaces.map(s=>'<polygon data-anville-surface="'+s.id+'" data-map-appearance="'+s.appearance+'" data-map-level="'+s.level+'" points="'+s.points.map(p=>p.join(',')).join(' ')+'" fill="'+ (artwork.fill(s)||surfacePalette[s.kind])+'" stroke="#293f42" stroke-width="1"/>').join('');
 const tracks=layout.tracks.map(t=>{const p=t.map(v=>v.join(',')).join(' ');return '<g data-anville-rail-trace><polyline points="'+p+'" fill="none" stroke="#806e5e" stroke-width="15"/><polyline points="'+p+'" fill="none" stroke="#c3b4a0" stroke-width="12" stroke-dasharray="2 4"/><polyline points="'+p+'" fill="none" stroke="#c2c5c4" stroke-width="9"/><polyline points="'+p+'" fill="none" stroke="#8a8074" stroke-width="6"/></g>'}).join('');
 const mapDetails=layout.details.map(d=>{
  const points=d.points.map(p=>p.join(',')).join(' '),prefix='<g data-anville-map-detail="'+d.id+'" data-map-appearance="'+d.appearance+'" data-map-level="'+d.level+'"><title>'+escape(d.id.replaceAll('-',' '))+' (appearance only)</title>';
  if(d.kind==='shrubs')return prefix+d.points.map(([x,y])=>'<g><circle cx="'+x+'" cy="'+y+'" r="5" fill="#387049" stroke="#284f35"/><ellipse cx="'+(x-1)+'" cy="'+(y-1.3)+'" rx="3.2" ry="2.8" fill="#679c53"/><path d="M'+(x-2.8)+' '+y+'q1 -2 3 -1" fill="none" stroke="#94bb70" stroke-width=".7"/></g>').join('')+'</g>';
  if(d.kind==='door')return prefix+'<rect x="'+(d.points[0][0]-4)+'" y="'+(d.points[0][1]-5)+'" width="8" height="9" rx="1" fill="#d7b47c" stroke="#42392d"/></g>';
  if(d.kind==='bridge')return prefix+'<polygon points="'+points+'" fill="url(#av-bridge)" stroke="#587887"/><path data-anville-bridge-art d="M25 211H147 M25 190H147" fill="none" stroke="#718995" stroke-width="2"/><path d="M25 209.5H147" stroke="#e3e8e7" stroke-width=".8"/></g>';
  if(d.kind==='bank-edge')return prefix+'<polyline points="'+points+'" stroke="#976b46" stroke-width="4" fill="none"/></g>';
  return prefix+'<polyline points="'+points+'" stroke="#554d40" stroke-width="3" fill="none" stroke-linecap="round" stroke-dasharray="6 2"/><polyline points="'+points+'" stroke="#a79778" stroke-width="1.1" fill="none" stroke-linecap="round"/></g>';
 }).join('');
 const stairTreads='<g data-anville-stair-art pointer-events="none">'+Array.from({length:9},(_,i)=>'<path d="M27 '+(219+i*4)+'H53" stroke="#756958" stroke-width=".8"/><path d="M27 '+(220+i*4)+'H53" stroke="#dbe5e3" stroke-width=".65"/>').join('')+'<path d="M27 219L25 255 M53 219V255" stroke="#627982" stroke-width="1.2"/></g>';
 const yardDetail='<g pointer-events="none"><path d="M98 220V344" stroke="#8c8174" stroke-width="25"/><path d="M98 220V344" stroke="#b1a394" stroke-width="21" stroke-dasharray="2 4"/><path d="M90 220V344 M106 220V344" stroke="#cfcbc0" stroke-width="1.5"/><g data-anville-turntable-art><ellipse cx="97.5" cy="145.5" rx="54" ry="39" fill="none" stroke="#515d60" stroke-width="2"/><ellipse cx="97.5" cy="145.5" rx="50.5" ry="36" fill="none" stroke="#b0b4ad" stroke-width=".8" stroke-dasharray="2 3"/><rect x="74" y="110" width="48" height="60" rx="6" fill="#b55a48" stroke="#523d3a"/><path d="M78 116V164 M118 116V164" stroke="#d18d70" stroke-width="1.1"/><path d="M81 120H115 M81 130H115 M81 140H115 M81 150H115 M81 160H115" stroke="#784b44" stroke-width=".65"/></g><rect x="85" y="95" width="26" height="67" rx="3" fill="#b1b9b9" stroke="#697375"/><rect x="89" y="104" width="18" height="16" rx="1" fill="#87939a"/><rect x="88" y="152" width="20" height="7" fill="#52616a"/><g data-anville-engine-art><rect x="89" y="99" width="18" height="3" rx="1" fill="#4c6670"/><path d="M88 123H108 M88 128H108 M88 133H108" stroke="#697f85" stroke-width=".85"/><path d="M88 138H108V146H88Z" fill="#6a8186"/><path d="M91 140H105 M91 143H105" stroke="#b7c3bd" stroke-width=".65"/><path d="M86 100V154 M110 100V154" stroke="#e1e3db" stroke-width=".8"/></g><rect x="85" y="250" width="26" height="94" rx="2" fill="#a6aeb0" stroke="#697375"/><path d="M85 303H111" stroke="#52616a" stroke-width="2"/><rect x="90" y="257" width="16" height="17" rx="1" fill="#87939a"/><rect x="90" y="312" width="16" height="17" rx="1" fill="#87939a"/><g data-anville-car-art><path d="M87 252V300 M109 252V300 M87 306V342 M109 306V342" stroke="#d4d9d4" stroke-width=".8"/><path d="M90 278H106 M90 282H106 M90 286H106 M90 290H106 M90 333H106 M90 337H106" stroke="#788b91" stroke-width=".9"/><path d="M90 257H106 M90 312H106" stroke="#c5d0d0" stroke-width="1.1"/></g><g data-anville-platform-furniture fill="#b18b5c" stroke="#665641" stroke-width=".7"><rect x="30" y="294" width="6" height="9" rx="1"/><rect x="38" y="294" width="6" height="9" rx="1"/><rect x="30" y="307" width="6" height="9" rx="1"/><rect x="38" y="307" width="6" height="9" rx="1"/><path d="M31 296V301 M33 296V301 M39 296V301 M41 296V301 M31 309V314 M33 309V314 M39 309V314 M41 309V314" stroke="#e4c99c" stroke-width=".65"/></g><g data-anville-platform-sign><title>Station sign (visible object)</title><rect x="55" y="254" width="20" height="8" rx="1" fill="#a3bec8" stroke="#52616a"/><rect x="57" y="255.5" width="16" height="4.5" rx=".5" fill="#e4e5d8"/><path d="M59 257H71 M59 259H68" stroke="#65777b" stroke-width=".55"/><path d="M57 262v3 M73 262v3" stroke="#52616a" stroke-width="1.5"/></g><g data-anville-platform-bin><title>Wastebasket (visible object)</title><circle cx="58" cy="269" r="3.4" fill="#63727a" stroke="#3b464c"/><circle cx="58" cy="268" r="1.7" fill="#36434a"/></g></g>';
 const zoneButton=x=>x.zone?'<button type="button" data-builtin-room="'+escape(x.zone)+'" aria-pressed="'+(active?.id===x.zone)+'">Inspect area section</button>':'<small>Section not located</small>';
 const taskPanel='<details data-anville-walkthrough><summary>Historical item walkthrough ('+layout.tasks.walkthrough.length+' stops)</summary><p>Ordered source reference only; not a live route, exact path or recorded completion. Current access may differ.</p><ol>'+layout.tasks.walkthrough.map(x=>'<li><b>'+escape(x.label)+'</b><p>'+escape(x.hint)+'</p><small>'+escape(x.evidence)+' · <a href="'+escape(x.source)+'" target="_blank" rel="noopener noreferrer">Source</a></small><div>'+zoneButton(x)+'</div></li>').join('')+'</ol></details><details data-anville-verification><summary>Map verification targets · 0 of '+layout.tasks.verification.length+' verified</summary><p>'+layout.tasks.verification.filter(x=>x.observations.length).length+' targets have recorded gameplay evidence. Exact tiles remain unverified. Inspecting a section does not mark anything verified.</p>'+layout.tasks.verification.map(x=>'<div class="vrow" data-anville-target="'+escape(x.id)+'"><div><b>'+escape(x.label)+'</b><small style="display:block">'+escape(x.status)+' · '+escape(x.needed)+'</small>'+x.observations.map(e=>'<p>'+e.start+'–'+e.end+'s · '+escape(e.note)+'</p>').join('')+'</div>'+zoneButton(x)+'</div>').join('')+'</details>';
 const status=anvilleSectionStatus(areaId,route),selectedStatus=status.find(v=>v.id===(inside?.id||active?.id));
 const houseTargets=[['interior-n',198,145,34,44],['interior-sw',159,206,38,42],['interior-se',228,205,37,43]].map(([id,x,y,w,h])=>'<g data-builtin-room="'+id+'" data-anville-house-target="'+id+'" style="cursor:pointer"><title>'+escape('Inspect '+status.find(v=>v.id===id).name)+'</title><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="4" fill="'+(inside?.id===id?'#ffe29238':'transparent')+'" stroke="'+(inside?.id===id?'#ffe292':'#d4c3a8')+'" stroke-width="1.5"/></g>').join('');
 const evidenceDetails=(label,content)=>'<details data-anville-map-evidence><summary>'+escape(label)+'</summary>'+content+'</details>';
 const sectionEvidence=inside?anvilleInteriorPanel(inside.id,landmarks,route,exteriorPreview,terrainOverlay,destination):'';
 const currentStatus='<section data-anville-section-status><h3>'+escape(selectedStatus.name)+'</h3><p><b>'+escape(selectedStatus.stage)+'</b> · '+escape(selectedStatus.description)+'</p><small>Exact tiles and collision unverified · tile routing unavailable.</small></section>';
 const marks='<g pointer-events="none" data-anville-landmarks>'+labels(96,140,'Turntable')+labels(234,297,'Raised bank')+layout.sectionLandmarks.map((p,i)=>'<g data-anville-section-label="'+p.id+'"><title>'+escape(p.label+' — '+p.note)+'</title><circle cx="'+p.x+'" cy="'+p.y+'" r="7" fill="#f0d08a" stroke="#34414a"/><text x="'+p.x+'" y="'+(p.y+3)+'" font-size="9" font-weight="bold" text-anchor="middle" fill="#26343d">'+(i+1)+'</text></g>').join('')+'</g>';
 const sectionKey=landmarks?'<section data-anville-section-key><h4>Places and collectibles</h4><p>Numbers mark approximate sections, not exact interaction tiles.</p><div class="flex">'+layout.sectionLandmarks.map((p,i)=>'<button type="button" data-builtin-room="'+escape(p.section)+'" title="'+escape(p.note)+'">'+(i+1)+' · '+escape(p.label)+'</button>').join('')+'</div><small>Fly arrival tile remains unplaced.</small></section>':'';
 return '<p><b>Anville Town</b> · Select a section or house on the overview, or use the accessible section buttons. This is not a verified tile map; tile routing unavailable.</p><div class="flex" role="group" aria-label="Inspect Anville Town zone">'+views.map(v=>'<button type="button" data-builtin-room="'+v.id+'" aria-pressed="'+(active===v)+'">'+escape(v.name)+'</button>').join('')+ '</div><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button>'+(overlayAvailable?'<button type="button" data-builtin-layer="terrainOverlay" aria-pressed="'+Boolean(terrainOverlay)+'">Terrain grid '+(terrainOverlay?'on':'off')+'</button>':'')+'<div class="flex" role="group" aria-label="Inspect house interiors">'+anvilleInteriors.map(v=>'<button type="button" data-builtin-room="'+v.id+'" aria-pressed="'+(inside===v)+'">'+escape(v.name)+'</button>').join('')+'</div>'+anvilleActiveDestinationPanel(anvilleDestinationPreviews(anvilleId,route,selectedView),destination)+(inside?'<details data-anville-town-overview><summary>Inspect town exterior</summary>':'')+anvilleViewportControls(viewport)+'<svg role="img" aria-label="Anville Town original exterior feature map, not a tile grid" data-builtin-view="anville-exterior" viewBox="'+vb+'" style="display:block;width:100%;max-width:480px;margin:12px auto;background:#495c61;border-radius:12px">' +artwork.defs+surfaces+features+tracks+yardDetail+artwork.houses +mapDetails+stairTreads+overlay+approachLine+rects+houseTargets+(landmarks?marks:'')+passageMarkers+'</svg>'+(trialApproach?'<p data-anville-approach-note><b>Gold dashed: trial northern house → '+(destination==='rare-candy'?'southeastern house':'southwestern house')+' approach.</b> '+escape(trialApproach.note)+' S and D indicate approximate frontages, not your position or exact trigger tiles.</p>':'')+(overlay?'<p data-anville-overlay-key><b>'+overlayTitle+' draft grid:</b> green = possible walkable surface · salmon = obstacle candidate · muted = unknown · amber = conflicting masks. Trial display scale and origin are unverified; other elevations and areas outside this grid are unclassified. Not for navigation.</p>':'')+'<p data-anville-map-key><b>Terrain:</b> light green = grass/open ground · tan = paving · pale blue = bridge or stairs · dark green = vegetation · slate = buildings or rail · brown = banks/fences. Dark background = unclassified; rail lines are visual references, not routes. Visible outlines only; exact collision remains unknown.</p>'+sectionKey+(inside?'</details>':'')+currentStatus+(inside?sectionEvidence:'')+anvilleSectionLinksPanel(route,selectedView)+anvilleDestinationPanel(route,selectedView,destination)+evidenceDetails('Passage verification evidence',anvillePassageReadinessPanel(route,selectedView))+evidenceDetails('Doorway, movement and interaction evidence',anvilleNorthDoorConnectionPanel(route,inside?.id||active?.id)+anvilleSouthernDoorMatchPanel(route,inside?.id||active?.id)+anvilleSouthernInteriorJoinPanel(route,inside?.id)+anvilleSouthernInteriorMovementPanel(route,inside?.id)+anvilleSouthwestOutsideLoopPanel(route,inside?.id||active?.id)+anvilleHouseDoorPanel(route,inside?.id||active?.id)+anvilleMovie8Panel(route,inside?.id||active?.id)+anvilleLocalMovementPanel(route,inside?.id||active?.id))+evidenceDetails('Local candidate navigation',anvilleSouthernLocalPanel(route,inside?.id||active?.id,exteriorPreview))+(active?.id==='station'?evidenceDetails('Station platform measurements',anvilleStationSlabPanel(route,landmarks)):'')+(active?.id==='rail-yard'?evidenceDetails('Bridge measurements',anvilleBridgePanel(route,landmarks)):'')+(['station','rail-yard'].includes(active?.id)?evidenceDetails('Railway and stair connection evidence',anvilleRailwayPassagePanel(route,active?.id)+anvilleStairApproachPanel(route)+anvilleStairPanel(route)):'')+(['town','north-grass'].includes(active?.id)?'<details data-anville-exterior-review data-anville-map-evidence><summary>Exterior terrain and candidate movement review</summary>'+(globalThis.V5TerrainCompiler?globalThis.V5TerrainCompiler.renderPilot(globalThis.V5TerrainCompiler.anvillePilot(anvilleExteriorCoverage(areaId,route),terrainPilot?.stamps),terrainPilot):'')+anvilleExteriorCoveragePanel(route,exteriorPreview)+anvilleExteriorReferenceJoinPanel(route)+evidenceDetails('Local exterior measurements',anvilleDoorwayCalibrationPanel(route)+anvilleExteriorCompositePanel(route)+anvilleExteriorLatticePanel(route,landmarks)+anvilleSouthernPanel(route))+'</details>':'') +evidenceDetails('Recorded section connections',anvilleSectionGraphPanel(route,inside?.id||active?.id))+'<details><summary>Overview geometry notes</summary><p>The exterior is drawn from the existing full-area reference. Grass, fences, roofs, banks and rail lines show visible features only; collision and exact entry tiles remain unresolved.</p></details><h3>Source-listed points of interest</h3><p>Nimbasa Gear Station train · Depot Agent gift and streak rewards · weekend item exchanges (conditions unverified) · hidden Ultra Ball in northern grass. No exact item pin.</p>'+taskPanel+'<details data-anville-transitions><summary>Observed section transitions ('+layout.observedTransitions.length+')</summary><p>Recorded directional connections; exact departure and arrival tiles remain unknown. Not a routing graph.</p><ol>'+layout.observedTransitions.map(t=>'<li>'+escape(t.from+' → '+t.to)+' · '+escape(t.kind)+' · '+t.start+'–'+t.end+'s</li>').join('')+'</ol></details><h3>Current PokeMMO destinations — unplaced</h3><p>The older source panel does not establish these destinations or their access tiles. No map pins or routes are generated.</p>'+layout.currentReferences.map(x=>'<div data-anville-current-reference="'+escape(x.id)+'" class="vrow"><div><b>'+escape(x.name)+'</b><small style="display:block">'+escape(x.status)+' · '+escape(x.authority)+'</small><p>'+escape(x.requirements)+'</p>'+x.sources.map((url,i)=>'<a href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">Source '+(i+1)+'</a>').join(' · ')+'</div></div>').join('')+'<details><summary>Remaining map verification ('+layout.review.length+')</summary><ol>'+layout.review.map(x=>'<li>'+escape(x)+'</li>').join('')+'</ol></details><details data-anville-followup><summary>Remaining evidence checklist</summary><ol>'+anvilleFollowupCapture(areaId,route).map(x=>'<li><b>'+escape(x.label)+'</b> · '+escape(x.instruction)+(x.clips.length?'<p>Existing clips to reopen: '+escape(x.clips.join(', '))+'</p>':'<p>Targeted gameplay capture only if the needed evidence is missing.</p>')+'</li>').join('')+'</ol></details><details><summary>Gameplay capture plan ('+layout.capture.length+')</summary><ol>'+layout.capture.map(x=>'<li><b>'+escape(x.label)+'</b> · '+escape(x.instruction)+'</li>').join('')+'</ol></details><small>Source: Anville Town – PokeMMO Wiki, page 1, owner-supplied PDF; independently drawn neutral features, no game artwork copied. Not available for tile routing.</small>';
}
function available(areaId,atlas,route){return anvilleViews(areaId,route).length>0||route8Views(areaId,route).length>0||mirageViews(areaId,route).length>0||pyreViews(areaId,route).length>0||areaId===id||relicViews(areaId,atlas).length>0||towerViews(areaId,atlas,route).length>0||iceViews(areaId,atlas,route).length===5}
function room(areaId,roomId,atlas,route){return (areaId===anvilleId?(anvilleViews(areaId,route).length?[...anvilleViews(areaId,route),...anvilleInteriors]:[]):areaId===route8Id?route8Views(areaId,route):areaId===mirageId?mirageViews(areaId,route):areaId===pyreId?pyreViews(areaId,route):areaId===id?rooms:areaId===towerId?towerViews(areaId,atlas,route):areaId===iceId?iceViews(areaId,atlas,route):relicViews(areaId,atlas)).find(r=>r.id===roomId)||null}
// Match the renderer's default selection without guessing a floor from a room name.
function activeRoom(areaId,selected,atlas,route){
 const exact=room(areaId,selected,atlas,route);if(exact)return exact;
 if(areaId===anvilleId)return anvilleViews(areaId,route)[0]||null;
 if(areaId===route8Id)return route8Views(areaId,route)[0]||null;
 if(areaId===mirageId)return mirageViews(areaId,route)[0]||null;
 if(areaId===pyreId)return pyreViews(areaId,route)[0]||null;
 if(areaId===id)return rooms[3];
 if(areaId===towerId)return towerViews(areaId,atlas,route)[0]||null;
 if(areaId===iceId){const v=iceViews(areaId,atlas,route);return v.length===5?v[0]:null}
 const frames=relicViews(areaId,atlas);return frames.find(f=>f.floor==='1F')||frames[0]||null;
}
// Group only surfaces measured in the identical source frame and floor.
// These are screen-space polygons, not a registration between frames.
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
 return '<p>Dragonspiral Tower · '+views.length+' separate observed local surfaces on 3F.</p><p>Partial original diagrams, not complete floors or a walkable grid. Platform sizes are uncalibrated; no jump links, collision or current player position are inferred.</p><div class="flex" role="group" aria-label="Choose observed platform">'+views.map(v=>'<button type="button" data-builtin-room="'+escape(v.id)+'" aria-pressed="'+(active.id===v.id)+'">'+escape(v.label)+'</button>').join('')+'</div><h3>'+escape(active.floor+' · '+active.label)+'</h3><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button><svg data-builtin-view="'+escape(active.id)+'" role="img" aria-label="'+escape(active.label+' approximate local surface')+'" viewBox="0 0 '+(active.cols*w+2*margin)+' '+(active.rows*h+2*margin)+'" style="display:block;width:100%;max-width:420px;margin:12px auto;background:#182631;border-radius:12px">'+rows+'</svg>'+(landmarks?active.marks.map(m=>'<p>'+escape((m.kind==='Item object'?'I':m.kind==='Player position'?'P':'?')+' · C'+m.col+' R'+m.row+' · '+m.note)+'</p>').join(''):'')+'<small>'+escape(active.clip+' @ '+active.seconds+'s · '+active.coordinateStatus)+'</small>'+towerFrameOverview(areaId,active,atlas,route)+'<h3>Observed floor progression</h3><p>Recorded connections only. Return access is not assumed.</p><ol>'+transitions.map(t=>'<li>'+escape(t.from+' → '+t.to+(t.requires?.length?' · Requires '+t.requires.join(', '):''))+'<small style="display:block">'+escape(t.status)+'</small></li>').join('')+'</ol>'+sequence.map(s=>'<details><summary>'+escape(s.label)+'</summary><p>'+escape(s.note)+'</p><ol>'+s.steps.map(t=>'<li>'+escape(t.seconds+'s · '+t.label)+'</li>').join('')+'</ol></details>').join('');
}

// Keep source coordinates when displaying multiple ground planes of one frame.
// Normalized local patch coordinates are not a shared world origin.
function relicPatchOverview(frame,patches,atlas){
 if(patches.length<2||patches.some(p=>p.frame!==frame.id||p.clip!==frame.clip||p.floor!==frame.floor||p.at!==patches[0].at))return '';
 const outline=patches.map((p,i)=>{
  const [x,y]=p.corners.reduce((a,b)=>[a[0]+b[0]/4,a[1]+b[1]/4],[0,0]);
  return '<g data-relic-patch-outline="'+escape(p.id)+'"><polygon points="'+p.corners.map(q=>q.join(',')).join(' ')+'" fill="none" stroke="#7de7f0" stroke-dasharray="9 5" stroke-width="4"/><rect x="'+(x-18)+'" y="'+(y-17)+'" width="36" height="30" rx="5" fill="#142c39"/><text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" fill="#fff" font-size="20">'+(i+1)+'</text></g>';
 }).join('');
 const svg=atlas.recordedGeometrySvg({...frame,marks:[]}).replace('</svg>',outline+'</svg>');
 return '<div data-relic-patch-overview><h4>Shared source-frame context</h4><p>Separate ground patches are shown at their recorded positions before rectification. Their scale and connectivity remain unknown.</p>'+svg+'<ol>'+patches.map(p=>'<li>'+escape(p.note)+'</li>').join('')+'</ol></div>';
}
function relicOverlapPanel(areaId,active,atlas){
 if(active.floor!=='B4F'||typeof atlas.recordedGroundOverlapDiagnostic!=='function')return '';
 const q=atlas.recordedGroundOverlapDiagnostic(areaId);if(!q)return '';
 const model=q.rows.find(x=>x.id==='similarity');if(!model)return '';
 return '<details data-relic-overlap><summary>B4F candidate overlap — not a stitched map</summary><p>'+escape(q.notice)+'</p>'+atlas.recordedGroundOverlapSvg(areaId,'similarity')+'<p>Amber: first view. Cyan dashed: second view under conditional fit. '+q.fitAnchors+' candidate fit anchors; '+q.independentAnchors+' independent checks. Do not use for navigation.</p>'+model.shapes.map(x=>'<p>'+escape(x.kind)+' · '+(x.iou===null?'No sampled overlap':Math.round(x.iou*100)+'% outline agreement in shared footprint')+'</p>').join('')+'</details>';
}
function relicMotionPanel(areaId,active,atlas,hypothesis){
 if(areaId!==relicId||active.id!=='rc-b1-platform'||typeof atlas.platformLatticeComparison!=='function')return '';
 const comparison=atlas.platformLatticeComparison(areaId),motion=atlas.recordedPlatformMovement(areaId);
 if(!comparison||!motion)return '';
 const picked=comparison.rows.find(x=>hypothesis===x.horizontal+':'+x.vertical);
 const rows=comparison.rows.map(x=>'<tr><td>'+x.horizontal+' / '+x.vertical+'</td><td>'+x.total+'</td><td>'+x.observedMasked+'</td><td>'+x.maxResidual.toFixed(3)+'</td><td><button type="button" data-relic-lattice="'+x.horizontal+':'+x.vertical+'" aria-pressed="'+(picked===x)+'">Inspect</button></td></tr>').join('');
 let detail='';
 if(picked){
  const q=atlas.platformLatticeCandidate(areaId,picked.horizontal,picked.vertical),s=atlas.platformLatticeSensitivity(areaId,picked.horizontal,picked.vertical,5);
  detail='<div data-relic-lattice-preview="'+picked.horizontal+':'+picked.vertical+'"><h4>Conditional '+picked.horizontal+' horizontal / '+picked.vertical+' vertical steps per leg</h4>'+atlas.platformLatticeSvg(q)+'<p>Illustrative ±5 px foot-reference variation: '+s.conflictCases+' of '+s.cases.length+' cases touch a mask, boundary or outside region. This is not a measured error bound.</p><button type="button" data-relic-lattice="none">Hide hypothesis</button></div>';
 }
 return '<details data-relic-motion'+(picked?' open':'')+'><summary>B1F motion calibration — nine unverified hypotheses</summary><p>'+escape(motion.note)+'</p><p>'+motion.legs.length+' recorded movement intervals; '+motion.closure.toFixed(3)+' normalized return displacement. Exact step counts remain unknown.</p><div style="overflow-x:auto"><table><thead><tr><th>H / V steps</th><th>Candidate cells</th><th>Sample masks</th><th>Fit residual</th><th>View</th></tr></thead><tbody>'+rows+'</tbody></table></div><p>'+escape(comparison.notice)+'</p>'+detail+'</details>';
}
function relicRender(areaId,{selected,landmarks=true,perspective=false,hypothesis},atlas){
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
 return '<p>Built-in Relic Castle chamber diagrams • '+frames.length+' recorded chamber views across '+new Set(frames.map(f=>f.floor)).size+' floors.</p><p>Original traces of observed surfaces only; not full floors or a walkable grid. Separate views are not stitched. Dark or masked areas are unclassified. No current player position or exact item/trainer tile is inferred.</p><div class="flex" role="group" aria-label="Choose floor">'+floorButtons+'</div><div class="flex" role="group" aria-label="Choose chamber">'+roomsOnFloor.map((f,i)=>button(f,'View '+(i+1),active.id===f.id)).join('')+'</div><h3>'+escape(active.floor+' · '+active.label)+'</h3><div class="flex"><button type="button" data-builtin-layer="perspective" aria-pressed="'+perspective+'">'+(perspective?'Show ground-plane views':'Show perspective trace')+'</button><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button></div><p>'+ (ground?'Approximate top-down local ground patches; scale and dimensions unverified.':perspective?'Original screen-perspective trace.':'No ground projection for this view; showing perspective trace.')+'</p>'+ (ground?relicPatchOverview(active,patches,atlas):'')+views.map((f,i)=>'<div data-builtin-view="'+escape(f.id)+'">'+(ground?'<h4>Local patch '+(i+1)+'</h4>':'')+renderView(f) +legend(f)+'</div>').join('')+(landmarks?relicMotionPanel(areaId,active,atlas,hypothesis):'')+relicOverlapPanel(areaId,active,atlas)+'<small>Recorded Dec 1, 2026 · '+escape(active.clip)+' '+escape(active.window.join('–'))+'s · no screenshots or game artwork copied.</small>';
}
// Original landmark schematic from recorded observations, not a tile map.
// Each section has independent approximate screen-relative landmark placement.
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
function render(areaId,{selected='entry',symbols=true,landmarks=true,perspective=false,hypothesis,destination,viewport,exteriorPreview,terrainPilot,terrainOverlay=false}={},atlas,route){
 if(areaId===anvilleId)return anvilleRender(areaId,{selected,landmarks,destination,viewport,exteriorPreview,terrainPilot,terrainOverlay},route);
 if(areaId===route8Id)return route8Render(areaId,{selected,landmarks},route);
 if(areaId===mirageId)return mirageRender(areaId,{selected,landmarks},route);
 if(areaId===pyreId)return pyreRender(areaId,{selected,landmarks},route);
 if(areaId===iceId)return iceRender(areaId,{selected,landmarks,symbols},atlas,route);
 if(areaId===towerId)return towerRender(areaId,{selected,landmarks},atlas,route);
 if(areaId===relicId)return relicRender(areaId,{selected,landmarks,perspective,hypothesis},atlas);
 if(areaId!==id)return '';
 const active=room(areaId,selected)||rooms[3];
 const circles=y=>symbols?['#70bc6c','#ed7952','#73b8f4'].map((c,i)=>'<circle cx="'+(84+i*36)+'" cy="'+y+'" r="13" fill="'+c+'" stroke="#17232c" stroke-width="2"/>').join(''):'';
 const label=(x,y,t)=>'<text x="'+x+'" y="'+y+'" fill="#fff" font-size="10" text-anchor="middle">'+escape(t)+'</text>';
 const diagram=rooms.map(r=>'<g><rect x="22" y="'+r.y+'" width="196" height="'+r.h+'" rx="4" fill="'+r.fill+'" stroke="'+(r.id===active.id?'#f5d66d':'#a8b6bd')+'" stroke-width="'+(r.id===active.id?3:1)+'"/>'+label(120,r.y+15,r.name)+(r.id==='leaders'?(landmarks?'<rect x="96" y="34" width="48" height="42" rx="3" fill="#9b835c"/><path d="M101 79h38m-38 5h38m-38 5h38" stroke="#dfd2ad" stroke-width="2"/><circle cx="53" cy="57" r="14" fill="#c7b693"/><circle cx="187" cy="57" r="14" fill="#c7b693"/>':''):circles(r.y+39)+(landmarks?'<rect x="34" y="'+(r.y+30)+'" width="14" height="29" rx="3" fill="#b59f86"/><rect x="192" y="'+(r.y+30)+'" width="14" height="29" rx="3" fill="#b59f86"/>':'')+(r.id==='entry'&&landmarks?'<rect x="43" y="387" width="57" height="15" rx="2" fill="#bd9660"/>'+label(71,398,'Desk')+'<rect x="104" y="410" width="32" height="9" fill="#d9799a"/>':''))+'</g>').join('');
 const connectors=[100,202,304].map(y=>'<path d="M120 '+y+'v16" stroke="#a8b6bd" stroke-width="7" stroke-dasharray="3 3"/>').join('');
 return '<p>Built-in original room diagram • Striaton Gym • post-progression visit</p><p>Room arrangement only. Not to scale; dashed joins indicate observed room sequence, not exact door tiles. Unbeaten puzzle gates, collision and city exterior are not mapped.</p><svg role="img" aria-label="Striaton Gym four observed rooms, entrance below leader platform" viewBox="0 0 240 446" style="display:block;width:100%;max-width:340px;margin:8px auto;background:#182631;border-radius:12px">'+diagram+connectors+label(120,437,'To city plaza')+'</svg><div class="flex" role="group" aria-label="Inspect room">'+rooms.slice().reverse().map(r=>'<button type="button" data-builtin-room="'+r.id+'" aria-pressed="'+(active.id===r.id)+'" class="'+(active.id===r.id?'primary':'')+'">'+escape(r.name)+'</button>').join('')+'</div><div class="flex"><button type="button" data-builtin-layer="symbols" aria-pressed="'+symbols+'">Type symbols '+(symbols?'on':'off')+'</button><button type="button" data-builtin-layer="landmarks" aria-pressed="'+landmarks+'">Landmarks '+(landmarks?'on':'off')+'</button></div><h3>'+escape(active.name)+'</h3><p>'+escape(active.note)+'</p><small>Observed Dec 4, 2026 • gym recording '+escape(active.sample)+' • no game art copied.</small>';
}
// Layer data is exact-area and optionally exact-floor. Source references have no
// verified map positions; callers must not turn them into coordinate markers.
function referenceLayers(route,floor=''){
 const normalize=x=>typeof x==='string'?x.trim().toLowerCase():'';
 const wanted=normalize(floor);
 const collect=(rows,kind)=>{const result={matching:[],unplaced:[],elsewhere:[]};
 for(const x of rows||[]){
  if(!x||typeof x.id!=='string'||typeof x.name!=='string')continue;
  const entry={id:x.id,name:x.name,floor:typeof x.floor==='string'?x.floor:'',location:typeof x.location==='string'?x.location:'',kind,positionVerified:false};
  const f=normalize(entry.floor);
  if(!wanted||f===wanted)result.matching.push(entry);
  else if(!f)result.unplaced.push(entry);
  else result.elsewhere.push(entry);
 }return result};
 return {trainers:collect(route?.trainers,'trainers'),items:collect(route?.items,'items')};
}
// Observed acquisitions corroborate item identity and floor, not a user's progress or a tile.
function itemEvidence(route,atlas){
 if(route?.id!==relicId||typeof atlas?.relicRecordedObjectReferences!=='function')return [];
 return atlas.relicRecordedObjectReferences(route).flatMap(o=>o.items.filter(x=>x.itemId).map(x=>({id:x.itemId,name:x.name,floor:o.floor,clip:o.clip,start:o.start,end:o.end,observedAcquisition:x.observedAcquisition,choiceGroup:x.choiceGroup,positionVerified:false,profileCompleted:false})));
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
// Existing reviewed footage first; do not equate a recorded passage with calibrated endpoints.
function calibrationQueue(routes,atlas){
 const rows=[];
 for(const r of routes||[]){
  if(!r)continue;
  if(r.id===anvilleId){
   // Existing video windows are independent of the general route evidence.
   // Do not fabricate a clip or timestamp for the requested new recording.
   const local=[
    {label:'Depot Agent house · approach',start:146.667,end:147.6,priority:1,action:'Register stopped-step supplement when received, then recheck original approach against measured scale.'},
    {label:'Depot Agent house · return',start:169.733,end:170.733,priority:2,action:'Review original return separately using the same calibrated room plane.'},
    {label:'Lower station paving patch',start:18,end:22,priority:1,action:'Compare paving seams to independently counted movement on the lower station plane.'},
    {label:'Northern house · horizontal movement',start:184.1,end:185,priority:3,action:'Review stationary NPC reference; three-step interpretation remains conditional.'},
    {label:'Northern house · exit corridor',start:190.8,end:191.4,priority:3,action:'Review fixed-camera foot positions; retain separate floor origin and no inferred tile count.'}
   ];
   for(const p of local)rows.push({areaId:r.id,area:r.name,region:r.region,kind:'Local surface',clip:'Owner gameplay · Dec 5',...p,verified:false});
   for(const p of anvilleObservedTransitions(r.id,r))rows.push({areaId:r.id,area:r.name,region:r.region,kind:'Passage',label:p.from+' → '+p.to,clip:'Owner gameplay · Dec 5',start:p.start,end:p.end,priority:4,action:'Calibrate exact departure and arrival separately; preserve observed direction and elevation.',verified:false});
   continue;
  }
  if(r.id===route8Id)for(const p of route8Views(r.id,r))rows.push({areaId:r.id,area:r.name,region:r.region,kind:'Local surface',label:p.name,clip:p.clip,start:p.at,end:p.at,priority:3,action:'Calibrate fixed landmarks and actual movement from the winter recording; no cross-frame alignment assumed.',verified:false});
  if(r.id===relicId){
   const patches=atlas.recordedGroundGeometry(r.id);
   for(const p of patches)rows.push({areaId:r.id,area:r.name,region:r.region,kind:'Local surface',label:p.floor+' · '+p.id,clip:p.clip,start:p.at,end:p.at,priority:p.marks.some(m=>m.kind==='item')?1:3,action:'Measure tile intersections and independent check on this exact ground plane. '+p.note,verified:false});
   const windows=atlas.groundPassageWindows(r.id);
   for(const p of windows)rows.push({areaId:r.id,area:r.name,region:r.region,kind:'Passage',label:p.from+' → '+p.to,clip:p.clip,start:p.start,end:p.end,priority:4,action:'Review actual departure, trigger and landing; do not infer a reverse route or continuous floor connection.',verified:false});
  }
  if(!r.gameplayEvidence)continue;
  for(const p of atlas.gameplayLocalGrids(r))rows.push({areaId:r.id,area:r.name,region:r.region,kind:'Local surface',label:p.label,clip:p.clip,start:p.seconds,end:p.seconds,priority:p.marks.some(m=>m.kind==='Item object')?1:3,action:'Check exact tile scale and observed occupancy; retain separate elevation and origin.',verified:false});
  for(const p of atlas.gameplayReviewTargets(r))rows.push({areaId:r.id,area:r.name,region:r.region,kind:'Passage',label:p.from+' → '+p.to,clip:p.clip,start:p.start,end:p.end,priority:p.requires.length?2:4,action:p.action,verified:false});
  for(const p of atlas.gameplayPuzzleObservations(r))rows.push({areaId:r.id,area:r.name,region:r.region,kind:'Puzzle state',label:p.section+' · '+p.status,clip:p.clip,start:p.start,end:p.end,priority:5,action:'Review switch state and movement separately; establish exact tile and state before routing.',verified:false});
 }
 return rows.sort((a,b)=>a.priority-b.priority||a.clip.localeCompare(b.clip,undefined,{numeric:true})||a.start-b.start||a.areaId.localeCompare(b.areaId));
}
return {available,room,activeRoom,render,mapInteriorArtwork,mapExteriorArtwork,anvilleLayout,anvilleRoomDrawing,anvilleReferences,anvilleMapTasks,anvilleVideoEvidence,anvilleObservedTransitions,anvilleInteriorTrace,anvillePitchDiagnostic,anvilleNorthMovement,anvilleNorthLoop,anvilleNorthLattice,anvilleNorthRepeatReview,anvilleNorthTileReview,anvilleNorthCornerReview,anvilleNorthFollowupReview,anvilleNorthCandidatePath,anvilleExteriorLattice,anvilleSouthernLattice,anvilleExteriorStitchReview,anvilleExteriorAnchorReview,anvilleExteriorComposite,anvilleDoorwayCalibration,anvilleCandidateMaps,anvilleSouthernDenseReview,anvilleSouthernWestReview,anvilleWesternLoopReview,anvilleNorthernApproachReview,anvilleNorthernPerimeterReview,anvilleExteriorReferenceJoin,anvilleExteriorNorthernJoin,anvilleExteriorGapReview,anvilleFinalExteriorGapReview,anvilleReviewCrossing,anvilleLocalCandidatePath,anvilleHouseDoorReview,anvilleMovie8Review,anvilleMovie8NorthRoom,anvilleNorthExitTrace,anvilleSouthwestReview,anvilleSouthernRoomFollowup,anvilleSouthernInteriorMovement,anvilleSouthernInteriorJoin,anvilleSectionStatus,anvilleFollowupCapture,anvilleCompletionReview,anvilleBridgeReview,anvilleStairReview,anvilleRailwayPassages,anvilleStairApproachMatches,anvillePassageReadiness,anvilleSouthernDoorMatches,anvilleSouthwestOutsideLoop,anvilleSouthwestApproach,anvilleSouthernCorridor,anvilleSouthernLocalNetwork,anvilleStationSlabs,anvilleCalibrateStops,anvilleSectionGraph,anvilleSectionSequence,anvilleSectionLinks,anvilleDestinationPreviews,anvilleDestinationAction,anvilleViewport,anvilleAlignedCrossing,anvilleNorthernAnchorMatch,anvilleSouthernAnchorMatch,anvilleAnchoredCandidatePath,anvilleExteriorCoverage,anvilleExteriorPreview,anvilleVerificationRanking,anvilleExteriorPreviewAction,anvillePreviewDirections,anvillePreviewProgress,anvillePreviewHighlights,anvilleSouthernFacadeReview,anvilleNorthDoorConnection,anvilleNorthDoorEntry,anvilleNorthDoorPath,anvilleSurvey,anvilleSurveyPath,anvilleSurveyNetwork,anvilleNetworkPath,referenceLayers,itemEvidence,sectionOverview,towerFrameGroups,calibrationQueue};
});
