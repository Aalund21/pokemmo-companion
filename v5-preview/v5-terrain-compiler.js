/* Bulk terrain authoring, separated from reviewed production atlas data.
   Works offline on derived geometry; no game process or asset access. */
(function(root,factory){const a=factory(typeof module==='object'&&module.exports?require('./v5-tile-path.js'):typeof V5TilePath!=='undefined'?V5TilePath:root.V5TilePath);if(typeof module==='object'&&module.exports)module.exports=a;else root.V5TerrainCompiler=a})(globalThis,function(Tile){
'use strict';
const integer=Number.isInteger;
const label=x=>typeof x==='string'&&x.trim().length>0&&x.length<=200;
function contains(poly,x,y){
 let hit=false;
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit;
 }
 return hit;
}
// Exact segment/rectangle clipping catches thin or diagonal obstacles
// that fall between the five footprint sample points.
function segmentHits(a,b,left,top,right,bottom){
 let lo=0,hi=1;
 for(const [start,end,min,max] of [[a[0],b[0],left,right],[a[1],b[1],top,bottom]]){
  const d=end-start;
  if(Math.abs(d)<1e-10){if(start<min||start>max)return false;continue}
  let u=(min-start)/d,v=(max-start)/d;if(u>v)[u,v]=[v,u];
  lo=Math.max(lo,u);hi=Math.min(hi,v);if(lo>hi)return false;
 }
 return true;
}
function boundaryHits(poly,x,y,inset){
 for(let i=0,j=poly.length-1;i<poly.length;j=i++)if(segmentHits(poly[j],poly[i],x-inset,y-inset,x+inset,y+inset))return true;
 return false;
}
function regionGroups(cells,cols,rows,status){
 const seen=new Set(),groups=[];
 for(let i=0;i<cells.length;i++){
  if(cells[i].status!==status||seen.has(i))continue;
  const q=[i];seen.add(i);
  let minCol=Infinity,maxCol=-Infinity,minRow=Infinity,maxRow=-Infinity,observed=0;
  const sources=new Set();
  for(let k=0;k<q.length;k++){
   const j=q[k],c=cells[j],x=j%cols,y=Math.floor(j/cols);
   minCol=Math.min(minCol,c.col);maxCol=Math.max(maxCol,c.col);minRow=Math.min(minRow,c.row);maxRow=Math.max(maxRow,c.row);
   if(c.observed)observed++;for(const s of c.sources)sources.add(s);
   for(const v of [x>0?j-1:-1,x+1<cols?j+1:-1,y>0?j-cols:-1,y+1<rows?j+cols:-1]){
    if(v>=0&&!seen.has(v)&&cells[v].status===status){seen.add(v);q.push(v)}
   }
  }
  groups.push({status,count:q.length,bounds:{minCol,maxCol,minRow,maxRow},observed,sources:[...sources],points:q.map(j=>({col:cells[j].col,row:cells[j].row}))});
 }
 return groups.sort((a,b)=>b.observed-a.observed||b.count-a.count||a.bounds.minRow-b.bounds.minRow||a.bounds.minCol-b.bounds.minCol);
}
// Connected regions are stored as exact horizontal spans, one undoable stroke.
function stampRuns(map,p){
 if(!p||!Tile.types.includes(p.terrain)||!label(p.source))throw Error('Invalid draft stroke');
 if(p.runs===undefined){
  if(!inside(map,{col:p.left,row:p.top})||!inside(map,{col:p.right,row:p.bottom})||p.left>p.right||p.top>p.bottom)throw Error('Invalid draft rectangle bounds');
  return Array.from({length:p.bottom-p.top+1},(_,i)=>[p.top+i,p.left,p.right]);
 }
 if(!Array.isArray(p.runs)||!p.runs.length||p.runs.length>map.cols*map.rows)throw Error('Invalid draft region');
 let last=null;
 for(const r of p.runs){
  if(!Array.isArray(r)||r.length!==3||!inside(map,{row:r[0],col:r[1]})||!inside(map,{row:r[0],col:r[2]})||r[1]>r[2]||last&&(r[0]<last[0]||r[0]===last[0]&&r[1]<=last[2]))throw Error('Invalid or overlapping draft spans');
  last=r;
 }
 return p.runs;
}
function floodRegion(map,seed){
 if(!inside(map,seed))return {runs:[],count:0};
 const start=(seed.row-map.minRow)*map.cols+seed.col-map.minCol,base=map.cells[start];
 if(!base||!['candidate','unknown'].includes(base.status))return {runs:[],count:0};
 const queue=[start],seen=new Set(queue);
 for(let k=0;k<queue.length;k++){
  const i=queue[k],x=i%map.cols,y=Math.floor(i/map.cols);
  for(const j of [x>0?i-1:-1,x+1<map.cols?i+1:-1,y>0?i-map.cols:-1,y+1<map.rows?i+map.cols:-1]){
   const c=map.cells[j];
   if(j>=0&&!seen.has(j)&&c.status===base.status&&c.terrain===base.terrain&&!c.conflict){seen.add(j);queue.push(j)}
  }
 }
 const runs=[];
 for(const i of queue.sort((a,b)=>a-b)){
  const c=map.cells[i],last=runs[runs.length-1];
  if(last&&last[0]===c.row&&last[2]+1===c.col)last[2]=c.col;else runs.push([c.row,c.col,c.col]);
 }
 return {runs,count:queue.length};
}
function compile(spec){
 if(!spec||!label(spec.areaId)||!label(spec.plane)||!integer(spec.minCol)||!integer(spec.minRow)||Math.abs(spec.minCol)>10000||Math.abs(spec.minRow)>10000)throw Error('Exact area, plane and integer grid origin required');
 const grid=Tile.create(spec.cols,spec.rows),n=grid.cells.length,polygons=spec.polygons||[],observed=spec.observed||[],corrections=spec.corrections||[];
 if(!Array.isArray(polygons)||polygons.length>300||!Array.isArray(observed)||observed.length>n*2||!Array.isArray(corrections)||corrections.length>n)throw Error('Invalid terrain batch');
 const proposals=spec.proposals||[];if(!Array.isArray(proposals)||proposals.length>40)throw Error('Maximum 40 draft strokes');
 const ids=new Set(),cells=Array.from({length:n},(_,i)=>({col:i%grid.cols+spec.minCol,row:Math.floor(i/grid.cols)+spec.minRow,terrain:'unknown',status:'unknown',sources:[],observed:false,conflict:false}));
 const idx=p=>{if(!integer(p?.col)||!integer(p?.row)||p.col<spec.minCol||p.row<spec.minRow||p.col>=spec.minCol+grid.cols||p.row>=spec.minRow+grid.rows)throw Error('Cell outside plane');return (p.row-spec.minRow)*grid.cols+p.col-spec.minCol};
 const polys=polygons.map(p=>{
  if(!label(p.id)||ids.has(p.id)||!label(p.source)||!Tile.types.includes(p.terrain)||!Array.isArray(p.points)||p.points.length<3||p.points.length>200||p.points.some(v=>!Array.isArray(v)||v.length!==2||v.some(x=>!Number.isFinite(x)||Math.abs(x)>20000)))throw Error('Invalid terrain polygon');
  if(p.layer!==undefined&&!['surface','obstacle'].includes(p.layer))throw Error('Invalid terrain polygon layer');
  if(p.layer==='obstacle'&&!['blocked','unknown'].includes(p.terrain))throw Error('Obstacle layer requires blocked or unknown terrain');
  ids.add(p.id);return {...p,reviewed:p.reviewed===true&&p.confirmed===true,bounds:[Math.min(...p.points.map(v=>v[0])),Math.min(...p.points.map(v=>v[1])),Math.max(...p.points.map(v=>v[0])),Math.max(...p.points.map(v=>v[1]))]};
 });
 // For clear floor require full inset footprint, not just center. For
 // obstacle appearances intersecting a cell center/corner, exclude it
 // from the candidate route; this is not a confirmed collision claim.
 const offsets=[[0,0],[-.4,-.4],[-.4,.4],[.4,-.4],[.4,.4]];
 for(const c of cells){
  const hits=polys.filter(p=>{
   const [l,t,r,b]=p.bounds;if(c.col+.4<l||c.col-.4>r||c.row+.4<t||c.row-.4>b)return false;
   const test=offsets.map(([x,y])=>contains(p.points,c.col+x,c.row+y)),boundary=boundaryHits(p.points,c.col,c.row,.4);
   return ['blocked','unknown'].includes(p.terrain)?test.some(Boolean)||boundary:test.every(Boolean)&&!boundary;
  });
  if(!hits.length)continue;
  c.sources=hits.map(p=>p.id);
  // Explicit footprint masks can sit on top of broad walkable surfaces.
  // Unmarked overlapping shapes retain the original conflict behavior.
  const masks=hits.filter(p=>p.layer==='obstacle'),effective=masks.length?masks:hits,types=[...new Set(effective.map(p=>p.terrain))];
  const blocked=effective.some(p=>p.terrain==='blocked'||p.terrain==='unknown');
  if(types.length>1){c.conflict=true;c.status='conflict';c.terrain='unknown';continue}
  c.terrain=types[0];c.status=effective.every(p=>p.reviewed)?'reviewed':'candidate';
  if(blocked&&c.terrain==='unknown')c.status='unknown';
 }
 // Drafts are authoring suggestions only. Never overwrite reviewed terrain.
 for(const p of proposals){
  for(const [row,left,right] of stampRuns({...spec,cols:grid.cols,rows:grid.rows},p))for(let col=left;col<=right;col++){
   const c=cells[idx({col,row})];if(c.status==='reviewed'||p.runs!==undefined&&c.status==='conflict')continue;
   c.terrain=p.terrain;c.status=p.terrain==='unknown'?'unknown':'candidate';c.conflict=false;c.sources.push(p.source);c.drafted=true;
  }
 }
 for(const o of observed){
  if(!label(o.source))throw Error('Observed standing point needs provenance');
  const c=cells[idx(o)];c.observed=true;c.sources.push(o.source);
  if(c.terrain==='blocked'||c.conflict){c.conflict=true;c.status='conflict';c.terrain='unknown';continue}
  if(c.terrain==='unknown'&&!c.drafted){c.terrain='walk';c.status='candidate'}
 }
 const seen=new Set();
 for(const o of corrections){
  const i=idx(o);if(seen.has(i)||!label(o.source)||!Tile.types.includes(o.terrain)||o.confirmed!==true)throw Error('Confirm each distinct terrain correction');
  seen.add(i);const c=cells[i];c.sources.push(o.source);
  if(o.terrain==='blocked'&&c.observed){c.terrain='unknown';c.status='conflict';c.conflict=true;continue}
  c.terrain=o.terrain;c.status=o.terrain==='unknown'?'unknown':'reviewed';c.conflict=false;
 }
 const counts={reviewed:0,candidate:0,unknown:0,conflict:0};
 for(const c of cells)counts[c.status]++;
 const reviewTargets=cells.filter(c=>c.conflict).map(c=>({col:c.col,row:c.row,reason:'Conflicting terrain or standing evidence'}));
 const reviewGroups=[...regionGroups(cells,grid.cols,grid.rows,'conflict'),...regionGroups(cells,grid.cols,grid.rows,'unknown')];
 return {areaId:spec.areaId,plane:spec.plane,minCol:spec.minCol,minRow:spec.minRow,cols:grid.cols,rows:grid.rows,cells,counts,reviewTargets,reviewGroups,complete:counts.unknown===0&&counts.conflict===0&&counts.candidate===0,routable:false};
}
function asGrid(map,allowCandidate=false){
 const g=Tile.create(map.cols,map.rows);
 g.cells=map.cells.map(c=>c.status==='reviewed'||allowCandidate&&c.status==='candidate'?c.terrain:'unknown');
 return Tile.validate(g);
}
function preview(map,start,end,options={}){
 const g=asGrid(map,true),point=p=>({col:p?.col-map.minCol,row:p?.row-map.minRow});
 if(![start,end].every(p=>integer(p?.col)&&integer(p?.row)&&p.col>=map.minCol&&p.col<map.minCol+map.cols&&p.row>=map.minRow&&p.row<map.minRow+map.rows))return {status:'Choose start and destination inside the same plane',steps:[],candidateCount:0,previewOnly:true,routable:false};
 g.start=point(start);g.end=point(end);
 const r=Tile.find(g,false,false,options.unlocked||[],options.avoidEncounters===true);
 const steps=r.steps.map(p=>({...p,col:p.col+map.minCol,row:p.row+map.minRow}));
 const candidateCount=steps.filter(p=>map.cells[(p.row-map.minRow)*map.cols+p.col-map.minCol].status==='candidate').length;
 return {status:steps.length?'Candidate route — terrain review required':'No candidate route',steps,candidateCount,previewOnly:true,routable:false};
}
// Existing Anville polygons are appearance traces, not reviewed collision.
// This adapter is only a pilot; separate elevations stay separate.
function anvillePilot(coverage,stamps=[]){
 if(!coverage)return null;
 const b=coverage.bounds;
 return compile({areaId:'unova:anville-town',plane:'town-ground',minCol:b.minCol,minRow:b.minRow,cols:b.maxCol-b.minCol+1,rows:b.maxRow-b.minRow+1,
 polygons:coverage.features.map(p=>({id:p.id,source:'Existing derived Anville appearance polygons',terrain:({path:'walk',grass:'grass',structure:'blocked',vegetation:'blocked'})[p.kind]||'unknown',points:p.points})),
 observed:coverage.cells.filter(c=>c.standingObserved).map(c=>({col:c.col,row:c.row,source:'Existing candidate standing observation'})),proposals:validStamps({minCol:b.minCol,minRow:b.minRow,cols:b.maxCol-b.minCol+1,rows:b.maxRow-b.minRow+1},stamps)});
}
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const terrainColors={walk:'#b9ab85',grass:'#77a56a',blocked:'#677583',unknown:'#27363e',conflict:'#cb884b',surf:'#4f8cb7','shallow-water':'#78b6c7','cut-tree':'#496e40','smash-rock':'#968c82'};
const brushTypes=['walk','grass','blocked','unknown','surf','shallow-water','cut-tree','smash-rock'];
function inside(map,p){return p&&integer(p.col)&&integer(p.row)&&p.col>=map.minCol&&p.col<map.minCol+map.cols&&p.row>=map.minRow&&p.row<map.minRow+map.rows}
function validStamps(map,stamps){
 if(!Array.isArray(stamps))return [];
 const result=[];
 for(const p of stamps.slice(0,40)){
  if(!p||!brushTypes.includes(p.terrain))continue;
  const source=p.runs===undefined?'Local draft rectangle; not reviewed':'Local draft region; not reviewed';
  try{
   const runs=stampRuns(map,{...p,source});
   result.push(p.runs===undefined?{left:p.left,top:p.top,right:p.right,bottom:p.bottom,terrain:p.terrain,source}:{runs:runs.map(r=>r.slice()),terrain:p.terrain,source});
  }catch(e){/* ignore invalid persisted drafts */}
 }
 return result;
}
function normalizeState(map,state){
 const point=p=>inside(map,p)?{col:p.col,row:p.row}:null;
 return {start:point(state?.start),end:point(state?.end),mode:state?.mode==='end'?'end':'start',avoidEncounters:state?.avoidEncounters===true,editing:state?.editing===true,tool:state?.tool==='fill'?'fill':'rectangle',brush:brushTypes.includes(state?.brush)?state.brush:'walk',cornerA:point(state?.cornerA),cornerB:point(state?.cornerB),stamps:validStamps(map,state?.stamps)};
}
function action(map,state,kind,value){
 const q=normalizeState(map,state);
 if(kind==='mode'&&['start','end'].includes(value))return {...q,mode:value,editing:false};
 if(kind==='edit')return {...q,editing:!q.editing,cornerA:null,cornerB:null};
 if(kind==='tool'&&['fill','rectangle'].includes(value))return {...q,tool:value,editing:true,cornerA:null,cornerB:null};
 if(kind==='brush'&&brushTypes.includes(value))return {...q,brush:value,editing:true};
 if(kind==='undo')return {...q,stamps:q.stamps.slice(0,-1),cornerA:null,cornerB:null};
 if(kind==='reset-draft')return {...q,stamps:[],cornerA:null,cornerB:null};
 if(kind==='paint'){
  if(!q.editing||!q.cornerA||q.stamps.length>=40)return null;
  if(q.tool==='fill'){
   const region=floodRegion(map,q.cornerA);
   if(!region.count)return null;
   return {...q,stamps:[...q.stamps,{runs:region.runs,terrain:q.brush,source:'Local draft region; not reviewed'}],cornerA:null,cornerB:null};
  }
  if(!q.cornerB)return null;
  const a=q.cornerA,b=q.cornerB;
  return {...q,stamps:[...q.stamps,{left:Math.min(a.col,b.col),right:Math.max(a.col,b.col),top:Math.min(a.row,b.row),bottom:Math.max(a.row,b.row),terrain:q.brush,source:'Local draft rectangle; not reviewed'}],cornerA:null,cornerB:null};
 }
 if(kind==='clear')return {...q,start:null,end:null,mode:'start'};
 if(kind==='swap')return {...q,start:q.end,end:q.start};
 if(kind==='encounters')return {...q,avoidEncounters:!q.avoidEncounters};
 if(kind!=='pick'||typeof value!=='string'||!(/^-?\d+,-?\d+$/).test(value))return null;
 const [col,row]=value.split(',').map(Number),c=map.cells.find(p=>p.col===col&&p.row===row);
 if(!c)return null;
 if(q.editing&&q.tool==='fill')return floodRegion(map,{col,row}).count?{...q,cornerA:{col,row},cornerB:null}:null;
 if(q.editing)return !q.cornerA||q.cornerB?{...q,cornerA:{col,row},cornerB:null}:{...q,cornerB:{col,row}};
 if(!['reviewed','candidate'].includes(c.status)||!Tile.canTraverse(c.terrain,new Set(),q.avoidEncounters))return null;
 return {...q,[q.mode]:{col,row},mode:q.mode==='start'?'end':'start'};
}
function renderPilot(map,state){
 if(!map)return '';
 const q=normalizeState(map,state),route=preview(map,q.start,q.end,{avoidEncounters:q.avoidEncounters}),scale=20,xy=p=>[(p.col-map.minCol+.5)*scale,(p.row-map.minRow+.5)*scale];
 const pickable=c=>q.editing?(q.tool==='rectangle'||['unknown','candidate'].includes(c.status)):['reviewed','candidate'].includes(c.status)&&Tile.canTraverse(c.terrain,new Set(),q.avoidEncounters);
 const button=(kind,value,label,pressed)=>'<button type="button" data-terrain-pilot-action="'+esc(kind)+'" data-terrain-pilot-value="'+esc(value)+'"'+(pressed===undefined?'':' aria-pressed="'+pressed+'"')+'>'+esc(label)+'</button>';
 const tiles=map.cells.map(c=>{const [x,y]=xy(c),can=pickable(c),color=terrainColors[c.status==='conflict'?'conflict':c.terrain]||'#8e9fa9';return '<rect x="'+(x-9)+'" y="'+(y-9)+'" width="18" height="18" fill="'+color+'" stroke="'+(c.observed?'#b8edd2':'#53676f')+'" stroke-width="'+(c.observed?'1.5':'.5')+'" data-terrain-status="'+esc(c.status)+'"'+(can?' data-terrain-pilot-action="pick" data-terrain-pilot-value="'+c.col+','+c.row+'" style="cursor:pointer"':'')+'><title>'+c.col+','+c.row+' · '+esc(c.terrain)+' · '+esc(c.status)+(c.observed?' · standing candidate':'')+'</title></rect>'}).join('');
 const line=route.steps.length>1?'<polyline data-terrain-pilot-path points="'+route.steps.map(p=>xy(p).join(',')).join(' ')+'" fill="none" stroke="#ffdb77" stroke-width="3" stroke-linejoin="round" pointer-events="none"/>':'';
 const pins=[['S',q.start],['D',q.end]].filter(x=>x[1]).map(([label,p])=>{const [x,y]=xy(p);return '<g pointer-events="none"><circle cx="'+x+'" cy="'+y+'" r="7" fill="#274d67" stroke="#fff"/><text x="'+x+'" y="'+(y+3)+'" text-anchor="middle" fill="white" font-size="9">'+label+'</text></g>'}).join('');
 const region=q.editing&&q.tool==='fill'?floodRegion(map,q.cornerA):{runs:[],count:0};
 const fillSelection=region.runs.map(([row,left,right])=>'<rect data-terrain-fill-selection x="'+((left-map.minCol)*scale+1)+'" y="'+((row-map.minRow)*scale+1)+'" width="'+((right-left+1)*scale-2)+'" height="'+(scale-2)+'" fill="none" stroke="#fff" stroke-width="2" pointer-events="none"/>').join('');
 const corners=q.tool==='rectangle'&&q.cornerA&&q.cornerB?[q.cornerA,q.cornerB]:q.tool==='rectangle'&&q.cornerA?[q.cornerA,q.cornerA]:null;
 const selection=corners?'<rect data-terrain-paint-selection x="'+((Math.min(corners[0].col,corners[1].col)-map.minCol)*scale+1)+'" y="'+((Math.min(corners[0].row,corners[1].row)-map.minRow)*scale+1)+'" width="'+((Math.abs(corners[0].col-corners[1].col)+1)*scale-2)+'" height="'+((Math.abs(corners[0].row-corners[1].row)+1)*scale-2)+'" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 3" pointer-events="none"/>':'';
 const editor=q.editing?'<div data-terrain-draft-editor><p>Choose a terrain type, then select a rectangle or connected region. All changes stay in the local candidate layer.</p><div class="flex">'+button('tool','rectangle','Rectangle',q.tool==='rectangle')+button('tool','fill','Flood fill',q.tool==='fill')+'</div><div class="flex">'+brushTypes.map(t=>button('brush',t,t,q.brush===t)).join('')+'</div><p>'+(q.tool==='fill'?(region.count?region.count+' connected cells selected':'Choose an unreviewed region'):!q.cornerA?'Choose first corner':!q.cornerB?'Choose opposite corner':'Rectangle ready')+' · '+q.stamps.length+(q.stamps.some(p=>p.runs)||q.tool==='fill'?'/40 draft strokes':'/40 draft rectangles')+'</p><button type="button" data-terrain-pilot-action="paint" data-terrain-pilot-value=""'+(!q.cornerA||(q.tool==='fill'?!region.count:!q.cornerB)||q.stamps.length>=40?' disabled':'')+'>'+ (q.tool==='fill'?'Apply region':'Apply rectangle')+'</button>'+button('undo','','Undo stroke')+button('reset-draft','','Clear all drafts')+'<small>Draft terrain never marks a tile reviewed. Conflicts with observed standing positions remain flagged. Local profile only.</small></div>':'';
 const groups=map.reviewGroups.map(g=>'<li>'+esc(g.status)+' · '+g.count+' cells · columns '+g.bounds.minCol+' to '+g.bounds.maxCol+', rows '+g.bounds.minRow+' to '+g.bounds.maxRow+(g.observed?' · '+g.observed+' standing conflicts':'')+'</li>').join('');
 const status=q.start&&q.end?route.status+(route.steps.length?' · '+(route.steps.length-1)+' movements · '+route.candidateCount+' candidate cells':''):'Choose a start and destination on the candidate grid.';
 return '<section data-terrain-pilot><h4>Terrain-first candidate map</h4><p>'+map.counts.candidate+' candidate · '+map.counts.reviewed+' reviewed · '+map.counts.conflict+' conflicting · '+map.counts.unknown+' unknown cells. '+map.reviewGroups.length+' connected review regions.</p><p>Tan: possible floor · green: encounter terrain · grey: possible obstruction · amber: conflict · dark: unknown. Light borders indicate standing observations.</p><svg role="img" aria-label="Terrain-first candidate grid; not verified collision" viewBox="0 0 '+map.cols*scale+' '+map.rows*scale+'" style="display:block;width:100%;max-width:520px;background:#27363e;margin:auto">'+tiles+line+pins+selection+fillSelection+'</svg><div class="flex">'+button('edit','','Draft terrain',q.editing)+button('mode','start','Set start',q.mode==='start')+button('mode','end','Set destination',q.mode==='end')+button('swap','','Swap')+button('clear','','Clear')+button('encounters','','Avoid encounters',q.avoidEncounters)+'</div>'+editor+'<p data-terrain-pilot-result role="status">'+esc(status)+'</p><details><summary>Accessible candidate tile selection</summary><div class="flex">'+map.cells.filter(pickable).map(c=>button('pick',c.col+','+c.row,c.col+', '+c.row)).join('')+'</div></details><details><summary>Grouped terrain review ('+map.reviewGroups.length+')</summary><ol>'+groups+'</ol></details><small>Development preview: inferred ordinary adjacency only within this one plane. No portal, story access, trainer avoidance, collision certification or production export.</small></section>';
}
return {compile,asGrid,preview,anvillePilot,action,renderPilot,floodRegion};

});
