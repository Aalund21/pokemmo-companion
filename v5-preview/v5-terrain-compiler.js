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
function compile(spec){
 if(!spec||!label(spec.areaId)||!label(spec.plane)||!integer(spec.minCol)||!integer(spec.minRow)||Math.abs(spec.minCol)>10000||Math.abs(spec.minRow)>10000)throw Error('Exact area, plane and integer grid origin required');
 const grid=Tile.create(spec.cols,spec.rows),n=grid.cells.length,polygons=spec.polygons||[],observed=spec.observed||[],corrections=spec.corrections||[];
 if(!Array.isArray(polygons)||polygons.length>300||!Array.isArray(observed)||observed.length>n*2||!Array.isArray(corrections)||corrections.length>n)throw Error('Invalid terrain batch');
 const ids=new Set(),cells=Array.from({length:n},(_,i)=>({col:i%grid.cols+spec.minCol,row:Math.floor(i/grid.cols)+spec.minRow,terrain:'unknown',status:'unknown',sources:[],observed:false,conflict:false}));
 const idx=p=>{if(!integer(p?.col)||!integer(p?.row)||p.col<spec.minCol||p.row<spec.minRow||p.col>=spec.minCol+grid.cols||p.row>=spec.minRow+grid.rows)throw Error('Cell outside plane');return (p.row-spec.minRow)*grid.cols+p.col-spec.minCol};
 const polys=polygons.map(p=>{
  if(!label(p.id)||ids.has(p.id)||!label(p.source)||!Tile.types.includes(p.terrain)||!Array.isArray(p.points)||p.points.length<3||p.points.length>200||p.points.some(v=>!Array.isArray(v)||v.length!==2||v.some(x=>!Number.isFinite(x)||Math.abs(x)>20000)))throw Error('Invalid terrain polygon');
  ids.add(p.id);return {...p,reviewed:p.reviewed===true&&p.confirmed===true};
 });
 // For clear floor require full inset footprint, not just center. For
 // obstacle appearances intersecting a cell center/corner, exclude it
 // from the candidate route; this is not a confirmed collision claim.
 const offsets=[[0,0],[-.4,-.4],[-.4,.4],[.4,-.4],[.4,.4]];
 for(const c of cells){
  const hits=polys.filter(p=>{const test=offsets.map(([x,y])=>contains(p.points,c.col+x,c.row+y));return ['blocked','unknown'].includes(p.terrain)?test.some(Boolean):test.every(Boolean)});
  if(!hits.length)continue;
  c.sources=hits.map(p=>p.id);const types=[...new Set(hits.map(p=>p.terrain))];
  const blocked=hits.some(p=>p.terrain==='blocked'||p.terrain==='unknown');
  if(types.length>1){c.conflict=true;c.status='conflict';c.terrain='unknown';continue}
  c.terrain=types[0];c.status=hits.every(p=>p.reviewed)?'reviewed':'candidate';
  if(blocked&&c.terrain==='unknown')c.status='unknown';
 }
 for(const o of observed){
  if(!label(o.source))throw Error('Observed standing point needs provenance');
  const c=cells[idx(o)];c.observed=true;c.sources.push(o.source);
  if(c.terrain==='blocked'||c.conflict){c.conflict=true;c.status='conflict';c.terrain='unknown';continue}
  if(c.terrain==='unknown'){c.terrain='walk';c.status='candidate'}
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
 return {areaId:spec.areaId,plane:spec.plane,minCol:spec.minCol,minRow:spec.minRow,cols:grid.cols,rows:grid.rows,cells,counts,reviewTargets,complete:counts.unknown===0&&counts.conflict===0&&counts.candidate===0,routable:false};
}
function asGrid(map,allowCandidate=false){
 const g=Tile.create(map.cols,map.rows);
 g.cells=map.cells.map(c=>c.status==='reviewed'||allowCandidate&&c.status==='candidate'?c.terrain:'unknown');
 return Tile.validate(g);
}
function preview(map,start,end,options={}){
 const g=asGrid(map,true),point=p=>({col:p?.col-map.minCol,row:p?.row-map.minRow});
 g.start=point(start);g.end=point(end);
 const r=Tile.find(g,false,false,options.unlocked||[],options.avoidEncounters===true);
 const steps=r.steps.map(p=>({...p,col:p.col+map.minCol,row:p.row+map.minRow}));
 const candidateCount=steps.filter(p=>map.cells[(p.row-map.minRow)*map.cols+p.col-map.minCol].status==='candidate').length;
 return {status:steps.length?'Candidate route — terrain review required':'No candidate route',steps,candidateCount,previewOnly:true,routable:false};
}
// Existing Anville polygons are appearance traces, not reviewed collision.
// This adapter is only a pilot; separate elevations stay separate.
function anvillePilot(coverage){
 if(!coverage)return null;
 const b=coverage.bounds;
 return compile({areaId:'unova:anville-town',plane:'town-ground',minCol:b.minCol,minRow:b.minRow,cols:b.maxCol-b.minCol+1,rows:b.maxRow-b.minRow+1,
 polygons:coverage.features.map(p=>({id:p.id,source:'Existing derived Anville appearance polygons',terrain:({path:'walk',grass:'grass',structure:'blocked',vegetation:'blocked'})[p.kind]||'unknown',points:p.points})),
 observed:coverage.cells.filter(c=>c.standingObserved).map(c=>({col:c.col,row:c.row,source:'Existing candidate standing observation'}))});
}
return {compile,asGrid,preview,anvillePilot};
});
