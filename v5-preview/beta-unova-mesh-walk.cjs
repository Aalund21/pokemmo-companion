'use strict';
// Original mesh-supported *reference* approaches using only existing approved
// catalog metadata. No live collision, story flags, player position or asset
// processing. Never infer an edge from geometrically close points.
function referenceWalks(d,v){
 if(v?.kind!=='native'||!Array.isArray(v.cells)||!Array.isArray(v.markers)||!Number.isInteger(v.w)||!Number.isInteger(v.h)||v.w<1||v.h<1||v.w>32||v.h>32)return [];
 const markers=v.markers.filter(m=>m.referenceCandidate===true&&['item','hidden','gift','interaction'].includes(m.referenceKind)&&typeof m.key==='string'&&Number.isFinite(m.x)&&Number.isFinite(m.y));
 if(markers.length<2||markers.length>40)return [];
 const index=m=>[m.x*32-.5,m.y*32-.5],coord=(x,y)=>y*v.w*32+x,inside=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<v.w*32&&y<v.h*32;
 const byKey=new Map(),points=new Map(),graph=new Map(),blocked=new Set();
 const outside=v.matrix!=null,nav=outside?d.candidateNavigation:d.interiorNavigation,origin=v.origin;
 if(!nav||!Array.isArray(origin)||origin.length!==2||!origin.every(Number.isInteger))return [];
 const indoor=outside?null:nav.zones?.[v.zone],seams=outside?nav.seams:indoor?.seams;
 for(const cell of v.cells){
  if(cell.size!==1||!Number.isInteger(cell.x)||!Number.isInteger(cell.y))continue;
  const key=outside?v.matrix+'_'+(cell.x+origin[0])+'_'+(cell.y+origin[1]):(cell.x+origin[0])+'_'+(cell.y+origin[1]);
  const r=outside?nav.cells?.[key]:null;
  if(outside&&(r?.zone!==v.zone||r.status!=='mesh-supported candidate'))continue;
  const model=nav.models?.[outside?r?.model:indoor?.cells?.[key]];
  if(!model||!model.points||!Array.isArray(model.edges))continue;
  const map=new Map();
  for(const [s,elevation] of Object.entries(model.points)){
   if(!/^(?:0|[1-9]\d{0,3})$/.test(s)||!Number.isFinite(elevation))continue;
   const i=Number(s),x=cell.x*32+i%32,y=cell.y*32+Math.floor(i/32);
   if(i>1023||!inside(x,y))continue;
   const n=coord(x,y);if(points.has(n))return [];
   points.set(n,{x,y,elevation});map.set(i,n);
  }
  byKey.set(key,{map,edges:model.edges});
 }
 for(const m of v.markers){
  if(!['actor','interactable','warp'].includes(m.type))continue;
  const [x,y]=index(m);if(!inside(x,y))continue;
  const footprint=m.type==='warp'&&Array.isArray(m.footprint)&&m.footprint.length===2&&m.footprint.every(n=>Number.isInteger(n)&&n>=1&&n<=32)?m.footprint:[1,1];
  for(let dx=0;dx<footprint[0];dx++)for(let dy=0;dy<footprint[1];dy++)if(inside(x+dx,y+dy))blocked.add(coord(x+dx,y+dy));
 }
 function join(a,b){
  const p=points.get(a),q=points.get(b);
  if(!p||!q||blocked.has(a)||blocked.has(b)||p.elevation!==q.elevation||Math.abs(p.x-q.x)+Math.abs(p.y-q.y)!==1)return;
  if(!graph.has(a))graph.set(a,new Set());if(!graph.has(b))graph.set(b,new Set());graph.get(a).add(b);graph.get(b).add(a);
 }
 for(const {map,edges} of byKey.values())for(const edge of edges)if(Array.isArray(edge)&&edge.length===2&&edge.every(Number.isInteger))join(map.get(edge[0]),map.get(edge[1]));
 for(const seam of Array.isArray(seams)?seams:[])if(Array.isArray(seam)&&seam.length===4&&typeof seam[0]==='string'&&typeof seam[2]==='string'&&Number.isInteger(seam[1])&&Number.isInteger(seam[3]))join(byKey.get(seam[0])?.map.get(seam[1]),byKey.get(seam[2])?.map.get(seam[3]));
 function approaches(m){
  const [x,y]=index(m);
  if(!inside(x,y)||v.markers.filter(o=>o.key===m.key).length!==1||markers.filter(o=>o.x===m.x&&o.y===m.y).length!==1)return [];
  const candidates=[[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([a,b])=>inside(a,b)&&graph.has(coord(a,b))).map(([a,b])=>coord(a,b));
  const pickup=typeof m.itemRefId==='string'&&typeof m.nativeItemName==='string'&&((m.referenceKind==='item'&&m.type==='actor')||(m.referenceKind==='hidden'&&m.type==='interactable'));
  return pickup||candidates.length===1?candidates:[];
 }
 const endpoints=markers.map(m=>({m,starts:approaches(m)})),walks=[];
 for(let i=0;i<endpoints.length;i++){
  const {m,starts}=endpoints[i];if(!starts.length)continue;
  const prev=new Map(starts.map(k=>[k,k])),queue=starts.slice();
  for(let h=0;h<queue.length;h++)for(const n of graph.get(queue[h])||[])if(!prev.has(n)){prev.set(n,queue[h]);queue.push(n)}
  for(const {m:target,starts:ends} of endpoints.slice(i+1)){
   if(!ends.length||ends.some(k=>starts.includes(k)))continue;
   const end=queue.find(n=>ends.includes(n));if(end===undefined)continue;
   const path=[];for(let n=end;;n=prev.get(n)){const p=points.get(n);path.push([p.x+.5,p.y+.5]);if(n===prev.get(n))break;if(path.length>512)break}
   if(path.length<2||path.length>512)continue;
   walks.push({from:m.key,to:target.key,points:path.reverse()});
  }
 }
 return walks;
}
module.exports={referenceWalks};
