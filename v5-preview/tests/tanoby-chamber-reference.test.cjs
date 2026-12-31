const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),R=require('../v5-route-tools.js'),G=require('../v5-path-graph.js'),M=require('../v5-map-reference-fallback.js'),B=require('../v5-built-in-area-maps.js'),D=require('../v5-starter-dex.js'),L=require('../v5-locations.js'),K=require('../v5-kanto-encounter-snapshot.js'),A=require('../v5-area-browser.js');
const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
const parent=routes.find(r=>r.id==='kanto:tanoby-ruins'),chambers=['Monean','Liptoo','Weepth','Dilford','Scufib','Rixy','Viapois'].map(n=>routes.find(r=>r.id==='kanto:'+n.toLowerCase()+'-chamber'));
const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),start=html.indexOf('const names=`')+13,end=html.indexOf('`',start),names=html.slice(start,end).trim().split(/\s+/).map(n=>n.replace(/_/g,' '));
test('seven historical named chambers are separate section-only locations with 14 source-linked unknown-access directions',()=>{
 const graph=R.connections(routes),paths=G.graph(routes);
 for(const r of chambers){
  a.ok(r);a.equal(r.map.coordinates,null);a.deepEqual(r.items,[]);a.deepEqual(r.trainers,[]);
  a.equal(B.referenceKind(r.id,null,r),'section');a.doesNotMatch(B.render(r.id,{},null,r),/data-starter-map|data-builtin-layer="landmarks"/);
  for(const [from,to] of [[parent,r],[r,parent]]){
   const edge=graph.edges.filter(e=>e.from===from.id&&e.to===to.id);a.equal(edge.length,1);a.equal(edge[0].requires,null);a.match(edge[0].source,/145629/);
   const path=paths.edges.find(e=>e.from===G.key(from.region,from.name)&&e.to===G.key(to.region,to.name));a.equal(path.requirementsUnknown,true);
   a.ok(M.connections(routes,from).some(e=>e.id===to.id&&e.requires===null));
  }
 }
 a.equal(parent.connections.filter(c=>c.name.endsWith(' Chamber')).length,7);a.equal(parent.map.coordinates,null);
});
test('all seven public Unown encounters retain exact row identity, including old Viapos spelling without duplicate directory entries',()=>{
 const all=A.areaBrowseRoutes(routes,L,K),dex=D.build(names,[],routes),index=L.publicAreaEncounterIndex(all,dex,D);
 const key=L.dexEncounterReferenceKey(dex.get(201)),lookup=D.createEncounterDestinationLookup(routes,()=>all,L.publicEncounterAreaAlias);
 a.equal(index.unmatched.size,0);a.equal(index.ambiguous.size,0);a.equal(all.filter(r=>r.referenceOnly).length,3);
 for(const r of chambers){
  const old=r.name==='Viapois Chamber'?'Viapos Chamber':r.name;
  const legacy='reference:kanto:'+old.toLowerCase().replace(/ /g,'-');
  a.equal(L.promotedEncounterAreaId(legacy),r.id);a.equal(L.isPromotedEncounterArea(r.id),true);a.equal(all.some(x=>x.id===legacy),false);
  a.equal(lookup('Kanto',old).area.id,r.id);
  a.equal(lookup('Kanto',r.name).area.id,r.id);
  const data=L.mergePublicAreaReferences({pokemon:[],items:[]},r,index);a.equal(data.pokemon.length,1);
  const row=L.resolveEncounterReference(data,key);a.equal(row.name,'Unown');a.equal(row.id,null);a.equal(row.ot,false);a.ok(row.rows.length);
 }
 a.equal(L.promotedEncounterAreaId('reference:kanto:imaginary'), 'reference:kanto:imaginary');
 a.equal(L.isPromotedEncounterArea('kanto:tanoby-ruins'),false);
 a.equal(lookup('Johto','Viapos Chamber'),null);
});
test('exact imported legacy name matches only the unique correct chamber; no cross-region or competing-location inference',()=>{
 const loc=(region,base,full=base)=>({region_name:region,location_name:base,location_name_full:full,type:'Cave'});
 const audit=(routes,location)=>L.areaEncounterAudit(routes,[{id:1,name:'Unown',locations:[location]}]).rows[0];
 a.deepEqual(audit(routes,loc('Kanto','Viapos Chamber')).candidates,['kanto:viapois-chamber']);
 a.deepEqual(audit(routes,loc('Kanto','Viapois Chamber')).candidates,['kanto:viapois-chamber']);
 a.equal(audit(routes,loc('Johto','Viapos Chamber')).status,'unmatched');
 a.equal(audit(routes,loc('Kanto','Viapos Chamber','Monean Chamber')).status,'ambiguous');
 a.equal(audit(routes,loc('Kanto','Viapos Chamber 2')).status,'unmatched');
 const wrong=routes.filter(r=>r.id!=='kanto:viapois-chamber').concat({id:'kanto:wrong',name:'Viapois Chamber',region:'Kanto'});
 a.equal(audit(wrong,loc('Kanto','Viapos Chamber')).status,'unmatched');
});
