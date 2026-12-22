'use strict';
// Read-only local diagnostics. Summaries exclude artwork, coordinates, raw
// entity records, traversal traces and private source paths.
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const Viewer=require('../v5-preview/v5-incremental-map-viewer.js');
const T=require('../v5-preview/v5-tile-path.js');
const {auditUnovaCatalog}=require('./audit-v5-map-connections.cjs');
const {indexArchive}=require('../v5-preview/beta-map-archive.cjs');
const {readViewer,buildCatalog}=require('../v5-preview/beta-map-catalog.cjs');
const {createUnovaReader}=require('../v5-preview/beta-server.cjs');
const {createReader}=require('../v5-preview/beta-incremental-map-reader.cjs');

function evidenceGraph(model){
 const nodes=new Set(),edges=new Set();
 for(const [a,b] of model?.edges||[]){
  if(![a,b].every(n=>Number.isInteger(n)&&n>=0&&n<1024&&Number.isFinite(model.points?.[n])))continue;
  if(Math.abs(a%32-b%32)+Math.abs((a>>5)-(b>>5))!==1)continue;
  nodes.add(a);nodes.add(b);edges.add(a*1024+b);edges.add(b*1024+a);
 }
 return {nodes,edges};
}
// Test the private graph against the real catalog. This isolated dry run is
// never used to certify walking in game or to publish geometry in the catalog.
function nuvema(d,catalog){
 const a=catalog.areas.find(x=>x.name==='Nuvema Town');
 const town=a?.views.find(v=>v.zone===389&&v.matrix==='0');
 if(!town||town.w!==1||town.h!==1)throw Error('Nuvema layout changed');
 const warps=a.views.flatMap(v=>v.markers.filter(m=>m.type==='warp'));
 const port=k=>d.warpApproachAudit.ports[k],approaches=k=>port(k)?.hits?.length||0;
 const stairs=warps.filter(m=>['390:1','391:0'].includes(m.key));
 const outdoor=d.zoneDirectory.find(x=>x.zone===town.zone).regional;
 if(outdoor.length!==1)throw Error('Ambiguous town matrix');
 const cell=outdoor[0].join('_'),c=d.candidateNavigation.cells[cell];
 if(c.zone!==town.zone)throw Error('Unregistered town geometry');
 const {nodes,edges}=evidenceGraph(d.candidateNavigation.models[c.model]);
 const g=T.create(32,32);
 for(const n of nodes)g.cells[n]='walk';
 for(const m of town.markers){
  if(m.type==='adjacent')continue;
  const i=m.x*32-.5,j=m.y*32-.5;
  if(Number.isInteger(i)&&Number.isInteger(j))g.cells[j*32+i]='blocked';
 }
 const north=town.markers.filter(m=>m.type==='adjacent'&&m.walkable===true);
 const exit=north.length===1&&north[0].key==='verified:nuvema-north'&&north[0].destination?.zone===317?north[0]:null;
 const next=new Set(d.zoneDirectory.find(x=>x.zone===317).regional.map(x=>x.join('_')));
 const seams=new Set();
 for(const [a,i,b,j] of d.nativeZoneNavigation.seams){
  if(b===cell&&next.has(a)&&i>=992&&i%32===j&&j<32)seams.add(j);
  if(a===cell&&next.has(b)&&j>=992&&j%32===i&&i<32)seams.add(i);
 }
 const id='town',point=i=>({mapId:id,col:i%32,row:i>>5});
 const targets=[...seams].filter(i=>exit&&exit.hitbox[0]*32<=i&&i<exit.hitbox[2]*32).map(i=>({point:point(i),id:String(i)}));
 const tryApproach=key=>{
  const hits=port(key)?.hits||[];
  if(hits.length!==1||!hits[0].node.startsWith('r:'+cell+':0:'))return 'no unique approach';
  const i=Number(hits[0].node.split(':').at(-1));
  if(g.cells[i]==='blocked')return 'occupied or conditional actor';
  const r=T.multiFindBatch([{id,tileGrid:g}],[],point(i),targets,[],false,false,0,(_,a,b)=>edges.has(a*1024+b));
  return r.best?r.best.result.steps.length-1:'disconnected';
 };
 return {sections:a.views.length,warps:warps.length,withApproach:warps.filter(m=>approaches(m.key)).length,
  stairDirections:stairs.length,stairApproaches:stairs.map(m=>approaches(m.key)),
  floorNodes:[390,391].map(i=>d.interiorNavigation.modelAudit[d.interiorNavigation.zones[i].cells['0_0']].nodes),
  validNorthPins:exit?1:0,otherWalkableNeighbors:north.filter(m=>m!==exit).length,northSeamCandidates:targets.length,
  doorwayWidth:warps.find(m=>m.key==='392:0')?.footprint?.[0],homeExteriorToNorthCandidateSteps:tryApproach('389:0'),
  labExteriorToNorthCandidateSteps:tryApproach('389:3'),labInsideApproaches:approaches('396:0')};
}
function hasGraph(d,v,zone){
 if(v.kind!=='native')return false;
 const has=model=>evidenceGraph(model).edges.size>0;
 if(v.matrix!=null)return zone.regional.some(p=>{
  const c=d.candidateNavigation.cells[p.join('_')];
  return String(p[0])===v.matrix&&c?.zone===v.zone&&has(d.candidateNavigation.models[c.model]);
 });
 const indoors=d.interiorNavigation.zones[v.zone];
 if(indoors&&Object.values(indoors.cells).some(n=>has(d.interiorNavigation.models[n])))return true;
 return Object.values(d.extraNativeMaps.zones[v.zone]?.cells||{}).some(c=>Object.values(d.extraNativeNavigation.models[c.model]||{}).some(has));
}
// One deterministic smoke test per eligible section. Pick two different
// warp footprints, use only their perimeter tiles, and exclude every marker.
// This measures local continuity, never actual activation or story access.
function probe(grid,markers,walkEdge){
 if(!grid||grid.w>200||grid.h>200||grid.w*grid.h>20000||markers.filter(x=>x.exit).length<2)return null;
 const {w,h,at}=grid,g=T.create(w,h);
 for(let i=0;i<w*h;i++)if(at(i%w,Math.floor(i/w)))g.cells[i]='walk';
 const valid=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<w&&y<h;
 for(const {x,y,width,height} of markers){
  if(!valid(x,y)||!valid(x+width-1,y+height-1))return null;
  for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++)g.cells[j*w+i]='blocked';
 }
 const points=[];
 for(const {exit,x,y,width,height} of markers){
  if(!exit)continue;
  const sides=[];
  for(let i=x;i<x+width;i++)sides.push([i,y-1],[i,y+height]);
  for(let j=y;j<y+height;j++)sides.push([x-1,j],[x+width,j]);
  const side=sides.find(([i,j])=>valid(i,j)&&g.cells[j*w+i]==='walk'&&!points.some(p=>p.col===i&&p.row===j));
  if(side)points.push({mapId:'local',col:side[0],row:side[1]});
  if(points.length===2)break;
 }
 if(points.length!==2)return null;
 const accept=walkEdge||((a,b)=>at(a%w,Math.floor(a/w))===at(b%w,Math.floor(b/w)));
 const batch=T.multiFindBatch([{id:'local',tileGrid:g}],[],points[0],[{id:'stop',point:points[1]}],[],false,false,0,(_,a,b)=>accept(a,b));
 if(batch.rows[0].error)throw Error('Invalid local graph probe');
 return !!batch.best;
}
function unovaProbe(d,v,zone){
 if(v.kind!=='native'||v.cells.length!==1||v.w!==1||v.h!==1)return null;
 let model;
 if(v.matrix!=null){
  const cells=zone.regional.filter(p=>String(p[0])===v.matrix);
  if(cells.length!==1)return null;
  const c=d.candidateNavigation.cells[cells[0].join('_')];
  if(c?.zone===v.zone)model=d.candidateNavigation.models[c.model];
 }else{
  const cells=Object.values(d.interiorNavigation.zones[v.zone]?.cells||{});
  if(cells.length===1)model=d.interiorNavigation.models[cells[0]];
 }
 if(!model)return null;
 const {nodes,edges}=evidenceGraph(model);
 const markers=v.markers.filter(m=>m.type!=='adjacent').map(m=>({x:m.x*32-.5,y:m.y*32-.5,width:m.footprint?.[0]||1,height:m.footprint?.[1]||1,
  exit:m.type==='warp'&&!!m.destination&&!m.conditional}));
 return probe({w:32,h:32,at:(x,y)=>nodes.has(y*32+x)},markers,(a,b)=>edges.has(a*1024+b));
}
async function unova(file,only=false){
 const buffer=await createUnovaReader(path.resolve(file))();
 if(!buffer)throw Error('Unova input must match the pinned v122 archive');
 const index=indexArchive(buffer),d=await readViewer(index),catalog=await buildCatalog(index);
 const opening=nuvema(d,catalog);
 if(only)return opening;
 const summary=auditUnovaCatalog(catalog),zones=new Map(d.zoneDirectory.map(z=>[z.zone,z]));
 const views=catalog.areas.flatMap(a=>a.views),warps=views.flatMap(v=>v.markers.filter(m=>m.type==='warp'));
 const graphs=new Set(views.filter(v=>hasGraph(d,v,zones.get(v.zone))));
 const probes=views.map(v=>unovaProbe(d,v,zones.get(v.zone))).filter(x=>x!==null);
 const names=new Map(catalog.areas.map(a=>[a.name,a.views]));
 return {opening,summary:{format:'v122',probed:probes.length,connected:probes.filter(Boolean).length,sections:views.length,withGeometry:graphs.size,warps:warps.length,
  addressed:summary.addressableNativeWarps,arrivalMarkers:warps.filter(m=>m.destination?.arrival).length,
  approaches:warps.filter(m=>d.warpApproachAudit.ports[m.key]?.hits?.length).length,
  adjacentReferences:summary.adjacentReferences,reviewedAdjacencies:summary.reviewedAdjacentExits},
  lookup:name=>{const vs=names.get(name)||[];return {sections:vs.length,geometry:vs.filter(v=>graphs.has(v)).length}}};
}
// The publisher's offline splitter parses JSON only. It never runs HTML.
function fourTree(file){
 if(file.endsWith('.json'))return JSON.parse(fs.readFileSync(file,'utf8'));
 const program=`
import json,sys
sys.path.insert(0,sys.argv[1])
from incremental_map_store import read_preview,split,release_tree
from incremental_map_overview import augment
data=read_preview(sys.argv[2])[1]
if not all('overview' in r for r in data['regions'].values()): data=augment(data)
root,objects=release_tree(*split(data))
json.dump({'root':root,'objects':{k:v.decode('utf-8') for k,v in objects.items()}},sys.stdout)
`;
 return JSON.parse(execFileSync('python3',['-IB','-c',program,path.join(__dirname,'../tools/private-map-publisher'),path.resolve(file)],{encoding:'utf8',maxBuffer:128*1024*1024}));
}
function collision(s,unit){
 if(!s.walkGrid||unit!==(s.walkGridUnit||1)||!Array.isArray(s.bounds)||!s.bounds.every(Number.isInteger))return null;
 const [x,z,r,b]=s.bounds,w=(r-x)*unit,h=(b-z)*unit;
 const grid=Buffer.from(s.walkGrid,'base64');
 if(w<=0||h<=0||grid.length!==w*h)return null;
 const at=(i,j)=>i>=0&&j>=0&&i<w&&j<h?grid[j*w+i]:0;
 // Ignore isolated points. A height change is never inferred as a step.
 for(let i=0;i<grid.length;i++)if(grid[i]&&(grid[i]===at(i%w+1,Math.floor(i/w))||grid[i]===at(i%w,Math.floor(i/w)+1)))return {at,w,h};
 return null;
}
function approach(box,grid){
 if(!box||!grid)return false;
 const {x,y,width:w,height:h}=box;
 for(let i=x;i<x+w;i++)if(grid.at(i,y-1)||grid.at(i,y+h))return true;
 for(let j=y;j<y+h;j++)if(grid.at(x-1,j)||grid.at(x+w,j))return true;
 return false;
}
async function four(file){
 const {root,objects}=fourTree(file);
 const reader=createReader(root,async key=>Buffer.from(objects[key.split('/').at(-1)]));
 const regions={};
 for(const [region,code] of Object.entries(Viewer.codes)){
  const d=await reader.directory(code),unit=d.unit===1?1:32,sections=new Map(),graphs=new Set();
  for(const id of Object.keys(d.names)){
   const s=(await reader.section(code,id,{sprites:false})).section;
   sections.set(id,s);
   if(collision(s,unit))graphs.add(id);
  }
  const summary={format:code,probed:0,connected:0,sections:sections.size,withGeometry:graphs.size,warps:0,addressed:0,arrivalMarkers:0,approaches:0,reciprocal:0,pairedApproaches:0};
  const hits=new Map();
  for(const [id,s] of sections){
   const grid=graphs.has(id)?collision(s,unit):null;
   const markers=(s.markers||[]).map(m=>({x:m.x-s.bounds[0]*unit,y:m.z-s.bounds[1]*unit,
    width:m.footprint?.[0]||1,height:m.footprint?.[1]||1,exit:!!Viewer.warpHitBox(m,s,d.names,unit)&&!m.conditional}));
   const connected=probe(grid,markers);
   if(connected!==null)summary.probed++;
   if(connected)summary.connected++;
   for(const m of s.markers||[]){
    if(m.type!=='warp')continue;
    summary.warps++;
    const box=Viewer.warpHitBox(m,s,d.names,unit);
    if(!box)continue;
    summary.addressed++;
    if(approach(box,grid)){hits.set(m,true);summary.approaches++}
    if(Array.isArray(m.arrival)&&m.arrival.length===2&&m.arrival.every(Number.isInteger))summary.arrivalMarkers++;
   }
  }
  for(const [id,s] of sections)for(const m of s.markers||[]){
   if(m.type!=='warp'||!Viewer.warpHitBox(m,s,d.names,unit))continue;
   const to=sections.get(String(m.target));
   if(!to||!Viewer.arrivalPoint({from:id,marker:m},String(m.target),to,unit))continue;
   summary.reciprocal++;
   if(hits.has(m)&&to.markers.some(t=>t.x===m.arrival[0]&&t.z===m.arrival[1]&&hits.has(t)))summary.pairedApproaches++;
  }
  regions[region]={summary,lookup:name=>{
   const id=Viewer.resolvePlace(d.names,{name},root.sha256,region);
   return {sections:id===null?0:1,geometry:graphs.has(id)?1:0};
  }};
 }
 return regions;
}
module.exports={unova,nuvema,evidenceGraph,four,collision,approach,probe};
