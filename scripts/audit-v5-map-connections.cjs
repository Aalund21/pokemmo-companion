'use strict';
const fs=require('node:fs'),path=require('node:path');
const R=require('../v5-preview/v5-route-tools.js'),B=require('../v5-preview/v5-built-in-area-maps.js');
const {connectionInteriorReference}=require('../v5-preview/v5-map-interior-references.js');
const regions=['Kanto','Johto','Hoenn','Sinnoh','Unova'];
const pair=(from,to)=>JSON.stringify([from,to]);

function auditRoutes(routes){
 const {byId,edges,missing}=R.connections(routes);
 if(byId.size!==routes.length)throw Error('Duplicate route IDs');
 const linked=new Set(edges.filter(e=>e.to).map(e=>pair(e.from,e.to)));
 return Object.fromEntries(regions.map(region=>{
  const areas=routes.filter(r=>r.region===region);
  const out=edges.filter(e=>byId.get(e.from)?.region===region);
  const asymmetric=out.filter(e=>e.to&&e.from!==e.to&&!linked.has(pair(e.to,e.from)));
  const unknown=out.filter(e=>e.requires===null);
  const interiors=out.flatMap(e=>{const ref=connectionInteriorReference(e);return ref?[{from:e.from,...ref}]:[]});
  const contextual=out.filter(e=>e.referenceTargetId);
  const unresolved=out.filter(e=>!e.to&&!e.referenceTargetId&&!connectionInteriorReference(e));
  const sourceOnly=unresolved.filter(e=>e.referenceOnly===true);
  const toLabel=e=>({from:e.from,to:e.to,name:e.name,direction:e.direction});
  const kinds=areas.map(r=>B.referenceKind(r.id,null,r));
  return [region,{areas:areas.length,builtInDiagrams:kinds.filter(k=>k==='diagram').length,builtInSections:kinds.filter(k=>k==='section').length,
   listedConnections:out.length,destinationMissingOrAmbiguous:out.filter(e=>!e.to&&!e.referenceTargetId).length,contextualAreaReferences:contextual.length,interiorReferenceCandidates:interiors.length,unresolvedAreaDestinations:unresolved.length,sourceOnlyLandmarks:sourceOnly.length,reverseNotListed:asymmetric.length,
   accessUnspecified:unknown.length,areasWithoutListedExit:areas.filter(r=>!r.connections?.length).map(r=>r.id),
   review:{contextualAreas:contextual.map(e=>({...toLabel(e),referenceTargetId:e.referenceTargetId,source:e.source,note:e.note})),missing:missing.filter(m=>m.from.some(x=>byId.get(x.id)?.region===region)),interiors,unresolvedAreas:unresolved.map(toLabel),sourceOnlyLandmarks:sourceOnly.map(e=>({...toLabel(e),note:e.note,source:e.source})),reverseNotListed:asymmetric.map(toLabel),accessUnspecified:unknown.map(toLabel)}}];
 }));
}

// Optional local input is the existing Unova player catalog's JSON metadata.
// Audit rendered destination addresses, not collision, marker accuracy or in-game access.
function auditUnovaCatalog(catalog){
 if(catalog?.version!=='v122'||!Array.isArray(catalog.areas))throw Error('Expected the Unova v122 player catalog JSON');
 const addresses=new Map(),areasByName=new Map();
 const key=(name,zone)=>pair(name,zone);
 for(const a of catalog.areas){
  if(typeof a.name!=='string'||areasByName.has(a.name)||!Array.isArray(a.views))throw Error('Invalid or duplicate hosted area');
  areasByName.set(a.name,a);
  for(const v of a.views){
   if(!Number.isInteger(v.zone)||!Array.isArray(v.markers))throw Error('Invalid hosted section');
   const k=key(a.name,v.zone),views=addresses.get(k)||[];views.push(v);addresses.set(k,views);
  }
 }
 const review=[],summary={areas:catalog.areas.length,areasWithoutTerrain:0,sections:0,nativeWarps:0,addressableNativeWarps:0,adjacentReferences:0,reviewedAdjacentExits:0};
 for(const a of catalog.areas){
  if(!a.views.length)summary.areasWithoutTerrain++;
  for(const v of a.views){
   summary.sections++;
   for(const m of v.markers){
    if(m.type!=='warp'&&m.type!=='adjacent')continue;
    if(m.type==='adjacent'){summary.adjacentReferences++;if(m.walkable!==true)continue;}
    else summary.nativeWarps++;
    const d=m.destination, candidates=addresses.get(key(d?.name,d?.zone))||[];
    const matches=candidates.filter(t=>d?.matrix==null||d.matrix===t.matrix);
    const validPosition=Number.isFinite(m.x)&&Number.isFinite(m.y)&&m.x>=0&&m.y>=0&&m.x<v.w&&m.y<v.h;
    if(validPosition&&matches.length===1)summary[m.type==='warp'?'addressableNativeWarps':'reviewedAdjacentExits']++;
    else review.push({area:a.name,zone:v.zone,matrix:v.matrix??null,key:m.key,reason:!validPosition?'marker outside rendered section':!d?'destination not assigned':matches.length?'destination ambiguous':'destination view missing'});
   }
  }
 }
 return {...summary,review};
}

if(require.main===module){
 const args=process.argv.slice(2);
 if(args.length&&!(args.length===2&&args[0]==='--unova-catalog'))throw Error('Usage: node scripts/audit-v5-map-connections.cjs [--unova-catalog LOCAL_JSON]');
 const dir=path.join(__dirname,'../v5-preview/routes');
 const routes=fs.readdirSync(dir).filter(x=>x.endsWith('.json')).sort().map(x=>JSON.parse(fs.readFileSync(path.join(dir,x),'utf8')));
 const output={reference:auditRoutes(routes),hostedUnova:args.length?auditUnovaCatalog(JSON.parse(fs.readFileSync(args[1],'utf8'))):null};
 console.log(JSON.stringify(output,null,2));
}
module.exports={auditRoutes,auditUnovaCatalog};
