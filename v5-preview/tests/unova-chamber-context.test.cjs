'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),A=require('../v5-area-browser.js'),L=require('../v5-locations.js'),K=require('../v5-kanto-encounter-snapshot.js'),D=require('../v5-starter-dex.js'),G=require('../v5-route-tools.js'),Q=require('../v5-map-npc-card.js'),B=require('../v5-built-in-area-maps.js');
const raw=fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8'),routes=JSON.parse(raw.trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),directory=A.areaBrowseRoutes(routes,L,K),byId=new Map(directory.map(r=>[r.id,r])),refs=require('../beta-npc-references.cjs').createReferenceIndex(raw);
const roomPairs=[['guidance-chamber','mistralton-cave'],['trial-chamber','victory-road']];
test('two exact named encounter rooms link to their canonical parents without duplicating routes or creating graph edges',()=>{
 for(const [sub,par] of roomPairs){
  const child=byId.get('reference:unova:'+sub),parent=byId.get('unova:'+par);
  a.equal(child.referenceOnly,true);a.equal(A.encounterRoomContext(child,directory).parent,parent);a.equal(A.encounterRoomContext(parent,directory).child,child);
  a.equal(A.encounterRoomContext({...child,region:'Kanto'},directory),null);
  a.equal(A.encounterRoomContext(child,directory.filter(x=>x!==parent)),null);
  a.equal(A.encounterRoomContext(child,[...directory,{...parent,id:'unova:wrong'}]),null);
  a.equal(A.encounterRoomContext(child,[...directory,{...parent,name:'Other'}]),null);
  a.equal(A.encounterRoomContext(child,[...directory,{...child,referenceOnly:false,id:'unova:'+sub}]),null);
  a.ok(!G.connections(routes).edges.some(e=>e.to===child.id||e.from===child.id));a.deepEqual(child.items,[]);a.deepEqual(child.trainers,[]);
 }
 a.equal(A.encounterRoomContext(byId.get('reference:sinnoh:honey-tree'),directory),null);
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),start=html.indexOf('const names=`')+13,end=html.indexOf('`',start),names=html.slice(start,end).trim().split(/\s+/).map(n=>n.replace(/_/g,' ')),idx=L.publicAreaEncounterIndex(directory,D.build(names,[],routes),D);
 a.equal(idx.unmatched.size,0);a.equal(idx.ambiguous.size,0);
 a.equal(idx.byRoute.get('reference:unova:guidance-chamber').size,8);a.equal(idx.byRoute.get('reference:unova:trial-chamber').size,8);
 a.equal(idx.byRoute.get('reference:sinnoh:honey-tree').size,9);
});
test('five pre-existing Mistralton Cave item links use the exact Guidance Chamber map and preserve parent objective keys',()=>{
 const cave=byId.get('unova:mistralton-cave'),ref=refs('Guidance Chamber','Unova'),parent=refs('Mistralton Cave','Unova');
 a.equal(A.chamberItemCount(cave),5);
 a.equal(A.chamberItemCount({...cave,items:cave.items.filter(i=>i.id!=='revive')}),0);
 a.equal(A.chamberItemCount({...cave,items:[...cave.items,cave.items.find(i=>i.id==='revive')]}),0);
 a.equal(A.chamberItemCount({...cave,items:[...cave.items,{id:'unknown',floor:'Guidance Chamber',name:'Unknown'}]}),0);
 const expected=['revive','dusk','rare','carbos','great-guidance'];
 for(const id of expected){
  const item=cave.items.find(i=>i.id===id),key=JSON.stringify([cave.id,'items',id]),u=new URL(A.objectiveMapHref(cave,'items',id,'https:'),'https://fixture.invalid');
  a.equal(u.searchParams.get('area'),'Guidance Chamber');a.equal(u.searchParams.get('goal'),key);a.equal(u.searchParams.get('locate'),'1');
  a.deepEqual(Q.wikiMapRecord(ref,key,'Unova','Guidance Chamber'),Q.wikiMapRecord(cave,key,'Unova','Mistralton Cave'));
  const fallback={...cave,requestedArea:'Guidance Chamber'};
  a.equal(Q.wikiMapRecord(fallback,key,'Unova','Guidance Chamber').name,item.name);
  a.equal(Q.wikiMapDescriptor(fallback,key,'Unova','Guidance Chamber'),null,'only source text without native link');
  const descriptor=Q.wikiMapDescriptor(ref,key,'Unova','Guidance Chamber');a.equal(descriptor.section,'335');a.equal(descriptor.id,id);
  a.equal(Q.wikiMapDescriptor(parent,key,'Unova','Mistralton Cave'),null);
  a.equal(Q.wikiMapRecord(ref,key,'Kanto','Guidance Chamber'),null);a.equal(Q.wikiMapRecord(ref,key,'Unova','Trial Chamber'),null);
  for(const patch of [{floor:'1F'},{name:'Wrong item'},{kind:'gift'},{repeat:'daily'},{choiceGroup:'other'},{identityUnknown:true},{derived:true},{stageUnresolved:true},{reportedUnavailable:true}]){
   const wrong={...cave,items:cave.items.map(i=>i.id===id?{...i,...patch}:i),requestedArea:'Guidance Chamber'};
   a.equal(Q.wikiMapRecord(wrong,key,'Unova','Guidance Chamber'),null);a.equal(A.chamberItemTarget(wrong,id),null);
  }
  a.equal(Q.wikiMapRecord({...ref,requestedArea:'Trial Chamber'},key,'Unova','Guidance Chamber'),null);
  a.equal(Q.wikiMapRecord({...fallback,items:[...cave.items,item]},key,'Unova','Guidance Chamber'),null);
  a.equal(Q.wikiMapRecord({...fallback,trainers:[{id}]},key,'Unova','Guidance Chamber'),null);
 }
 const non=cave.items.find(i=>i.floor==='1F'),key=JSON.stringify([cave.id,'items',non.id]);
 a.equal(A.chamberItemTarget(cave,non.id),null);a.equal(Q.wikiMapRecord(ref,key,'Unova','Guidance Chamber'),null);
 a.equal(new URL(A.objectiveMapHref(cave,'items',non.id,'https:'),'https://fixture.invalid').searchParams.get('area'),'Mistralton Cave');
});
test('Tanoby Key is an unpositioned source landmark, not a new completion objective or graph node',()=>{
 const r=byId.get('kanto:sevault-canyon');
 a.match(r.navigationNotes.at(-1),/Tanoby Key.*Strength.*Unown.*unverified/);
 a.equal(routes.some(x=>x.name==='Tanoby Key'),false);
 a.equal(B.referenceKind(r.id,null,r),'section');
 const markup=B.render(r.id,{selected:'starter-tanoby-key'},null,r);
 a.match(markup,/Tanoby Key/);a.doesNotMatch(markup,/data-starter-map|data-builtin-layer="landmarks"/);
 a.ok(!r.items.some(i=>i.id==='tanoby-key'));
});
