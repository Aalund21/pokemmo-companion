const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),R=require('../v5-route-tools.js'),G=require('../v5-path-graph.js'),M=require('../v5-map-reference-fallback.js'),B=require('../v5-built-in-area-maps.js'),D=require('../v5-starter-dex.js'),L=require('../v5-locations.js'),K=require('../v5-kanto-encounter-snapshot.js'),A=require('../v5-area-browser.js');
const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
const byId=new Map(routes.map(r=>[r.id,r]));
const pairs=[['kanto:memorial-pillar','kanto:five-isle-meadow'],['kanto:outcast-island','kanto:green-path'],['kanto:water-path','kanto:pattern-bush'],['kanto:three-isle-port','kanto:three-island'],['kanto:three-isle-port','kanto:three-isle-path'],['kanto:cape-brink','kanto:two-island'],['kanto:route-9','kanto:cerulean-city'],['hoenn:route-114','hoenn:desert-underpass'],['kanto:one-island','kanto:kindle-road'],['kanto:one-island','kanto:treasure-beach'],['kanto:kindle-road','kanto:one-island'],['kanto:treasure-beach','kanto:one-island']];
test('twelve explicitly sourced directions resolve exact canonical destinations without declaring access',()=>{
 const graph=R.connections(routes),paths=G.graph(routes);
 for(const [from,to] of pairs){
  const r=byId.get(from),t=byId.get(to),e=graph.edges.filter(x=>x.from===from&&x.to===to);
  a.equal(e.length,1,from+' '+to);a.equal(e[0].requires,null);a.ok(e[0].note);a.match(e[0].source,/^https:\/\//);
  const f=G.key(r.region,r.name),z=G.key(t.region,t.name),edge=paths.edges.filter(x=>x.from===f&&x.to===z);
  a.equal(edge.length,1);a.equal(edge[0].requirementsUnknown,true);a.equal(edge[0].source,e[0].source);
  a.ok(M.connections(routes.filter(x=>x.region===r.region),r).some(x=>x.id===to&&x.requires===null));
 }
 a.equal(graph.edges.length,849);a.equal(graph.edges.filter(e=>e.to).length,827);a.equal(graph.edges.filter(e=>e.referenceTargetId).length,11);
 a.equal(routes.filter(r=>!r.connections?.length).map(r=>r.id).join(','),'sinnoh:battle-frontier');
});
test('One Island is a unique canonical town with reference-only geometry and eleven retained public encounter identities',()=>{
 const r=byId.get('kanto:one-island');a.equal(r.name,'One Island');a.equal(r.map.coordinates,null);a.deepEqual(r.items,[]);a.deepEqual(r.trainers,[]);a.equal(B.referenceKind(r.id,null,r),'section');
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),start=html.indexOf('const names=`')+13,end=html.indexOf('`',start),names=html.slice(start,end).trim().split(/\s+/).map(n=>n.replace(/_/g,' '));
 const all=A.areaBrowseRoutes(routes,L,K);a.equal(all.filter(x=>x.region==='Kanto'&&x.name==='One Island').length,1);a.equal(all.some(x=>x.id==='reference:kanto:one-island'),false);
 const dex=D.build(names,[],routes),index=L.publicAreaEncounterIndex(all,dex,D),q=L.mergePublicAreaReferences({pokemon:[],ot:0,seen:0,items:[]},r,index);
 a.equal(index.unmatched.size,0);a.equal(index.ambiguous.size,0);
 a.deepEqual(q.pokemon.map(x=>x.nationalId).sort((a,b)=>a-b),[72,73,90,98,99,116,117,120,129,130,171]);
 for(const row of q.pokemon){a.equal(row.id,null);a.equal(row.ot,false);a.equal(L.resolveEncounterReference(q,L.dexEncounterReferenceKey(dex.get(row.nationalId))),row);}
 const lookup=D.createEncounterDestinationLookup(routes,()=>all,()=>null);
 a.equal(lookup('Kanto','One Island').area.id,r.id);
 a.equal(all.filter(r=>r.referenceOnly).length,3);
});
test('invalid and ambiguous imports cannot suppress existing public fallback in display-only encounter catalog',()=>{
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),start=html.indexOf('const names=`')+13,end=html.indexOf('`',start),names=html.slice(start,end).trim().split(/\s+/).map(n=>n.replace(/_/g,' '));
 const all=A.areaBrowseRoutes(routes,L,K),r=byId.get('kanto:one-island');
 const loc={region_name:'Kanto',location_name:'One Island',location_name_full:'One Island',type:'Surf',min_level:25,max_level:26};
 const good={id:9116,name:'Horsea',locations:[loc]},alt={id:9200,name:'Synthetic distinct form',locations:[loc]},bad={...good,id:'9116'};
 const display=imports=>{
  const eligible=A.verifiedEncounterDisplaySpecies(names,imports,D),dex=D.build(names,imports,routes),index=L.publicAreaEncounterIndex(all,dex,D);
  const q=L.areaCollection(r,eligible,{}, {}, R,L.encounterAssignments(routes,eligible));
  return L.mergePublicAreaReferences(q,r,index);
 };
 a.equal(A.verifiedEncounterDisplaySpecies(names,undefined,D),undefined);
 const valid=[good,alt];a.equal(A.verifiedEncounterDisplaySpecies(names,valid,D),valid);
 for(const imports of [[bad],[good,{...good,name:'Synthetic duplicate'}],[good,{...good,id:9117}]]){
  const q=display(imports),h=q.pokemon.filter(x=>x.name==='Horsea');
  a.equal(h.length,1);a.equal(h[0].id,null);a.equal(h[0].referenceOnly,true);a.equal(L.areaEncounterReferenceKey(h[0]),'["public",116,"Horsea"]');a.ok(!h[0].rows.some(x=>x.source==='Imported Pokédex'));
 }
 const q=display(valid);a.equal(L.resolveEncounterReference(q,'["imported",9116,"Horsea"]').id,9116);a.equal(L.resolveEncounterReference(q,'["imported",9200,"Synthetic distinct form"]').id,9200);
});
