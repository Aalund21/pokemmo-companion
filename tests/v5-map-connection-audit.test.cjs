const test=require('node:test'),a=require('node:assert/strict');
const {auditRoutes,auditUnovaCatalog}=require('../scripts/audit-v5-map-connections.cjs');
const route=(id,name,connections=[],region='Unova')=>({id,name,region,connections});
test('separates unresolved destinations, candidate reverse entries and unknown access',()=>{
 const report=auditRoutes([route('a','A',[{name:'B',requires:null},{name:'None',requires:[]},{name:'Twins'}]),route('b','B'),route('c','Twins'),route('d','Twins'),route('e','B',[],'Hoenn')]);
 const q=report.Unova;
 a.equal(q.areas,4);a.equal(q.listedConnections,3);a.equal(q.destinationMissingOrAmbiguous,2);a.equal(q.reverseNotListed,1);a.equal(q.accessUnspecified,2);
 a.deepEqual(q.areasWithoutListedExit,['b','c','d']);a.deepEqual(q.review.missing.map(x=>x.status),['Destination not in library','Ambiguous destination']);
 a.equal(report.Hoenn.listedConnections,0);a.throws(()=>auditRoutes([route('a','A'),route('a','A')]),/Duplicate/);
});
test('counts clickable native targets only with a single addressable destination',()=>{
 const dest={name:'Town',zone:2},point={x:.5,y:.5};
 const markers=[
  {key:'a',type:'warp',destination:{...dest,matrix:'standard'},...point},
  {key:'b',type:'warp',destination:dest,...point},
  {key:'c',type:'warp',...point},
  {key:'d',type:'adjacent',walkable:false,destination:dest,...point},
  {key:'e',type:'adjacent',walkable:true,destination:{...dest,matrix:'winter'},...point},
  {key:'f',type:'warp',destination:{...dest,matrix:'winter'},...point,y:1.5}
 ];
 const f=(zone,markers=[],matrix)=>({zone,w:1,h:1,markers,matrix});
 const r=auditUnovaCatalog({version:'v122',areas:[{name:'Road',views:[f(1,markers)]},{name:'Town',views:[f(2,[],'winter'),f(2,[],'standard')]},{name:'Empty',views:[]}]});
 a.equal(r.nativeWarps,4);a.equal(r.addressableNativeWarps,1);a.equal(r.adjacentReferences,2);a.equal(r.reviewedAdjacentExits,1);a.equal(r.areasWithoutTerrain,1);
 a.deepEqual(r.review.map(x=>[x.key,x.reason]),[['b','destination ambiguous'],['c','destination not assigned'],['f','marker outside rendered section']]);
});

test('six known interiors remain non-travel references, leaving five unresolved area destinations',()=>{
 const {routesFromDisk,audit}=require('../scripts/audit-v5-guide-walk.cjs'),R=require('../v5-preview/v5-route-tools.js'),I=require('../v5-preview/v5-map-interior-references.js');
 const routes=routesFromDisk(),report=auditRoutes(routes),graph=R.connections(routes),refs=graph.edges.map(e=>[e,I.connectionInteriorReference(e)]).filter(([,r])=>r);
 a.equal(refs.length,6);a.equal(refs.reduce((n,[,r])=>n+r.sections.length,0),30);
 a.equal(Object.values(report).reduce((n,r)=>n+r.destinationMissingOrAmbiguous,0),11);
 a.equal(Object.values(report).reduce((n,r)=>n+r.contextualAreaReferences,0),11);
 a.equal(Object.values(report).reduce((n,r)=>n+r.interiorReferenceCandidates,0),6);
 a.equal(Object.values(report).reduce((n,r)=>n+r.unresolvedAreaDestinations,0),5);
 a.equal(Object.values(report).reduce((n,r)=>n+r.sourceOnlyLandmarks,0),5);
 a.equal(Object.values(report).reduce((n,r)=>n+r.reverseNotListed,0),22);
 a.ok(Object.values(report).flatMap(r=>r.review.sourceOnlyLandmarks).every(e=>e.note&&e.source));
 const unresolved=Object.values(report).flatMap(r=>r.review.unresolvedAreas.map(e=>e.name)).sort();
 a.deepEqual(unresolved,['Ancient Tomb','Desert Ruins','Island Cave','Rock Peak Ruins','Seabreak Path']);
 for(const [e,r] of refs){
  a.equal(e.to,null);a.equal(e.requires,null);a.equal(r.access,'unverified');a.equal(r.region,e.region);
  for(const changed of [{to:'other'},{requires:[]},{status:'Ambiguous destination'},{region:'Unova'},{direction:'wrong'},{from:'wrong'},{name:'wrong'}])a.equal(I.connectionInteriorReference({...e,...changed}),null);
 }
 const store=refs.find(([e])=>e.from==='johto:goldenrod-tunnel')[1];a.equal(store.entrySection,'200');a.equal(store.mapName,'Goldenrod Department Store Basement');
 const report2=audit(routes);a.equal(report2.areas.flatMap(r=>r.interiorReferences).length,6);a.equal(report2.areas.flatMap(r=>r.unresolvedAreaDestinations).length,5);
});
