const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),R=require('../v5-route-tools.js'),G=require('../v5-path-graph.js'),F=require('../v5-fly-target-links.js'),A=require('../v5-fly-area-adapter.js'),L=require('../v5-route-alternatives.js'),Fly=require('../v5-fly-approach.js'),M=require('../v5-map-reference-fallback.js'),H=require('../v5-town-mapping.js'),C=require('../v5-challenge.js');
const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,''));
const byId=new Map(routes.map(r=>[r.id,r]));
const additions=[['johto:violet-city','johto:sprout-tower'],['johto:goldenrod-city','johto:goldenrod-radio-tower'],['johto:goldenrod-city','johto:goldenrod-tunnel'],['johto:goldenrod-city','johto:global-terminal'],['johto:route-39','johto:moomoo-farm'],['johto:ecruteak-city','johto:bellchime-trail'],['hoenn:route-110','hoenn:new-mauville']];
const legacy=[['hoenn:route-105','Island Cave'],['hoenn:route-111','Desert Ruins'],['hoenn:route-120','Ancient Tomb'],['sinnoh:route-224','Seabreak Path'],['sinnoh:route-228','Rock Peak Ruins']];
test('seven independently listed approaches link exact canonical areas but do not certify field access',()=>{
 const g=R.connections(routes),paths=G.graph(routes);
 for(const [from,to] of additions){
  const f=byId.get(from),t=byId.get(to),e=g.edges.filter(e=>e.from===from&&e.to===to);
  a.equal(e.length,1,from+' '+to);a.equal(e[0].requires,null);a.match(e[0].source,/^https:\/\/forums\.pokemmo\.com\//);a.ok(e[0].note);
  a.equal(g.edges.filter(e=>e.from===to&&e.to===from).length,1);
  const key=G.key(f.region,f.name),target=G.key(t.region,t.name),p=G.find(paths,key,target,['Surf','Basement Key','Clear Bell','Rainbow Wing']);
  a.equal(p.status,'gated');a.equal(p.steps[0].requirementsUnknown,true);a.equal(p.steps[0].source,e[0].source);
  a.ok(M.connections(routes.filter(r=>r.region===f.region),f).some(x=>x.id===t.id&&x.requires===null));
 }
});
test('five legacy landmarks show source notes but cannot become automatic destinations or OCR locations',()=>{
 const conn=R.connections(routes),paths=G.graph(routes),targetIndex=F.makeTargetIndex(routes,G.key);
 for(const [from,name] of legacy){
  const r=byId.get(from),c=r.connections.find(c=>c.name===name),edge=conn.edges.find(e=>e.from===from&&e.name===name);
  a.equal(c.referenceOnly,true);a.equal(c.requires,null);a.ok(c.note);
  a.equal(edge.referenceOnly,true);a.equal(edge.to,null);a.equal(edge.status,'Source-only landmark; access unverified');a.ok(edge.source);
  a.ok(!paths.nodes.some(n=>n.id===G.key(r.region,name)));a.equal(targetIndex.resolve(r.region,name),null);
  a.ok(!H.hudCatalog(r.region,[],routes).some(x=>x.label===name));
  // A future same-named canonical record (synthetic) must not revive the old source-only approach.
  const fake={id:r.region.toLowerCase()+':future-fixture',region:r.region,name,connections:[],items:[],trainers:[],source:{url:'https://example.test/reference'}};
  const rows=[r,fake],g=G.graph(rows),fromKey=G.key(r.region,r.name),toKey=G.key(r.region,name);
  a.equal(R.connections(rows).edges.find(e=>e.name===name).to,null);
  a.equal(G.find(g,fromKey,toKey,['Surf','Go-Goggles']).status,'unknown');
  a.ok(!M.connections(rows,r).some(e=>e.id===fake.id));
  const plan=A.buildFlyAreaPlanner({routes:rows,graphApi:G,alternativesApi:L,flyApi:Fly}).plan({from:fromKey,to:toKey});
  a.ok(plan.options.every(x=>x.status!=='available'));
 }
});
test('existing exact advisory Guide door map cues survive added directed reference; missing or altered evidence fails closed',()=>{
 for(const [from,to] of additions.slice(0,2)){
  const r=byId.get(from),dest=byId.get(to),target={handoff:dest,advisoryHandoff:true,done:false,keys:[]};
  a.equal(C.guideMapStepKey(r,target),JSON.stringify([from,'exits','handoff:'+to]));
  for(const changed of [{...r,connections:r.connections.filter(c=>c.name!==dest.name)},{...r,connections:r.connections.map(c=>c.name===dest.name?{...c,referenceOnly:true}:c)},{...r,connections:[...r.connections,r.connections.find(c=>c.name===dest.name)]}])a.equal(C.guideMapStepKey(changed,target),null);
 }
});

test('Hoenn aggregate Underwater links nine exact area contexts without implying a travel network',()=>{
 const from=byId.get('hoenn:underwater'),g=R.connections(routes),pg=G.graph(routes);
 const contexts=g.edges.filter(e=>e.from===from.id);
 a.equal(contexts.length,9);
 for(const e of contexts){
  const target=byId.get(e.referenceTargetId);
  a.equal(e.to,null);a.equal(e.requires,null);a.equal(e.referenceOnly,true);a.equal(target.region,'Hoenn');a.equal(target.name,e.name);
  a.equal(G.find(pg,G.key('Hoenn',from.name),G.key('Hoenn',target.name),['Surf','Dive']).status,'unknown');
  a.equal(R.referencePath(routes,from.id,target.id,{available:['Surf','Dive']}).status,'No sourced chain');
  a.equal(R.connectionNeighborhood(routes).linked(from.id,target.id),false);
  a.ok(M.connections(routes.filter(r=>r.region==='Hoenn'),from).some(x=>x.id===target.id&&x.direction==='Area context only'&&x.requires===null));
  const raw=from.connections.find(x=>x.name===e.name);
  for(const bad of [{...raw,referenceTargetId:'hoenn:wrong'},{...raw,name:raw.name.toLowerCase()},{...raw,region:'Kanto'}]){
   const fake={...from,connections:[bad]},edge=R.connections([fake,target]).edges[0];a.equal(edge.referenceTargetId,undefined);a.equal(edge.to,null);
  }
  a.equal(R.connections([from,target,{...target,id:'hoenn:competing'}]).edges.find(x=>x.name===e.name).referenceTargetId,undefined);
 }
 for(const [f,t,requires] of [['hoenn:route-126','hoenn:sootopolis-city',['Surf','Dive']],['hoenn:route-128','hoenn:seafloor-cavern',['Surf','Dive']],['hoenn:route-108','hoenn:abandoned-ship',['Surf']]]){
  const e=g.edges.find(e=>e.from===f&&e.to===t);
  a.ok(e);a.deepEqual(e.requires,requires);a.equal(e.referenceOnly,undefined);
 }
});

test('Johto Frontier approach and Hoenn downhill arrival are inspectable contexts, not phantom reverse passages',()=>{
 const g=R.connections(routes),pg=G.graph(routes);
 const cases=[
  ['johto:battle-frontier','johto:route-40','johto:frontier-access'],
  ['hoenn:lavaridge-town','hoenn:jagged-pass','hoenn:route-112']
 ];
 for(const [f,t,via] of cases){
  const from=byId.get(f),target=byId.get(t),e=g.edges.find(x=>x.from===f&&x.referenceTargetId===t);
  a.ok(e);a.equal(e.to,null);a.equal(e.requires,null);a.equal(e.referenceOnly,true);a.ok(e.note&&e.source);
  a.equal(R.connectionNeighborhood(routes).linked(f,t),false);
  a.ok(!pg.edges.some(x=>x.from===G.key(from.region,from.name)&&x.to===G.key(target.region,target.name)));
  a.ok(g.edges.some(x=>x.from===f&&x.to===via));
  a.ok(M.connections(routes.filter(x=>x.region===from.region),from).some(x=>x.id===t&&x.direction==='Area context only'&&x.requires===null));
  a.equal(C.guideMapStepKey(from,{handoff:target,advisoryHandoff:true,done:false,keys:[]}),null);
 }
 a.ok(g.edges.some(x=>x.from==='johto:frontier-access'&&x.to==='johto:route-40'&&x.requires.length===0));
 a.ok(g.edges.some(x=>x.from==='hoenn:route-112'&&x.to==='hoenn:mt-chimney'&&x.requires===null));
 a.deepEqual(g.edges.find(x=>x.from==='hoenn:mt-chimney'&&x.to==='hoenn:jagged-pass').requires,['Mt. Chimney Maxie defeated']);
 a.deepEqual(g.edges.find(x=>x.from==='hoenn:jagged-pass'&&x.to==='hoenn:mt-chimney').requires,['Acro Bike']);
 a.deepEqual(g.edges.find(x=>x.from==='hoenn:jagged-pass'&&x.to==='hoenn:route-112').requires,[]);
 const j=R.referencePath(routes,'johto:battle-frontier','johto:route-40');
 a.ok(j.steps.length>=2);a.equal(j.steps[0].to,'johto:frontier-access');
});

test('all five storyline handoffs and map keys fail closed for contextual-only routes',()=>{
 const run=C.newRun({id:'guide-context-test',name:'Guide context test',mode:'story',progression:'flexible',at:Date.now()-60000});
 const cases=[
  ['kanto:route-3','kanto:mt-moon',['kanto-brock-win']],
  ['johto:new-bark-town','johto:route-29',['elm-starter']],
  ['hoenn:littleroot-town','hoenn:route-101',['hoenn-home-clock','hoenn-neighbor']],
  ['sinnoh:twinleaf-town','sinnoh:route-201',['sinnoh-barry-home']],
  ['unova:nuvema-town','unova:route-1',['nuvema-dex']]
 ];
 for(const [f,t,observed] of cases){
  const from=byId.get(f),target=byId.get(t),plan=observed.map(id=>({id,evidenceState:'observed'}));
  const before=C.guideStoryHandoff(run,from,routes,plan,null);
  a.equal(before.area.id,t);
  if(f==='kanto:route-3'){a.equal(before.advisory,true);a.match(before.note,/western Route 4 approach/);}
  for(const requires of [null,[]]){
   const altered={...from,connections:from.connections.map(e=>e.name===target.name?{...e,requires,referenceOnly:true,referenceTargetId:t}:e)};
   a.equal(C.guideStoryHandoff(run,altered,routes,plan,null),null,f);
   a.equal(C.guideMapStepKey(altered,{handoff:target,done:false,keys:[]}),null,f);
  }
 }
});

test('reverse Hoenn and Sinnoh storyline handoffs require genuine listed travel, not context',()=>{
 const run=C.newRun({id:'reverse-context-test',name:'Reverse context test',mode:'story',progression:'flexible',at:Date.now()-60000});
 for(const [f,t,dir,ids] of [
  ['hoenn:route-112','hoenn:lavaridge-town','east',['hoenn-wattson-win','chimney-maxie','chimney-meteorite']],
  ['sinnoh:route-223','sinnoh:victory-road','southern approach',['sunyshore-waterfall']]
 ]){
  const from=byId.get(f),target=byId.get(t),plan=ids.map(id=>({id,evidenceState:'observed'}));
  const before=C.guideStoryHandoff(run,from,routes,plan,null);
  a.equal(before?.area.id,t);a.equal(before.advisory,true);
  const altered=routes.map(r=>r.id!==t?r:{...r,connections:r.connections.map(e=>e.name===from.name&&e.direction===dir?{...e,referenceOnly:true,referenceTargetId:f}:e)});
  a.equal(C.guideStoryHandoff(run,from,altered,plan,null),null);
 }
});

test('nontravel records cannot advertise field requirements in travel and progression audits',()=>{
 const T=require('../v5-tile-path.js'),from={id:'hoenn:fixture',name:'Fixture',region:'Hoenn',items:[{name:'Gift',requires:['Gift requirement']}],connections:[{name:'Context',referenceOnly:true,requires:['Fake field ability']},{name:'Real approach',requires:['Surf']}],throughReview:[{via:'Room',requires:['Cut']}]};
 a.deepEqual(R.travelRequirements([from]),['Cut','Surf']);
 const rows=R.progressionAudit([from],[],[],{},T,{Hoenn:{}});
 a.deepEqual(rows.map(x=>x.ability).sort(),['Cut','Gift requirement','Surf']);
 a.ok(rows.find(x=>x.ability==='Surf').uses.includes('Fixture → Real approach'));
 a.ok(!rows.some(x=>x.uses.some(u=>u.includes('Context'))));
});
