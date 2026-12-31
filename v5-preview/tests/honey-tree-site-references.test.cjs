'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),H=require('../v5-honey-tree-references.js'),A=require('../v5-area-browser.js'),L=require('../v5-locations.js'),K=require('../v5-kanto-encounter-snapshot.js'),D=require('../v5-starter-dex.js'),R=require('../v5-route-tools.js'),B=require('../v5-built-in-area-maps.js'),S=require('../v5-directional-sketch-data.js');
const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),all=A.areaBrowseRoutes(routes,L,K),sites=H.directory(routes),byId=new Map(routes.map(r=>[r.id,r]));
test('all 21 historically listed sites have exact existing Sinnoh route identities, not new routes, tasks or encounter pools',()=>{
 a.equal(sites.length,21);a.equal(new Set(sites.map(s=>s.key)).size,21);
 a.equal(new Set(sites.map(s=>s.areaId)).size,18);
 const expected={'route-205':2,'route-206':1,'route-207':1,'route-208':1,'route-209':1,'route-210':2,'route-211':1,'route-212':2,'route-213':1,'route-214':1,'route-215':1,'route-218':1,'route-221':1,'route-222':1,'valley-windworks':1,'eterna-forest':1,'fuego-ironworks':1,'floaroma-meadow':1};
 for(const [id,count] of Object.entries(expected)){
  const r=byId.get('sinnoh:'+id);a.equal(H.forArea(sites,r).length,count,id);a.ok(r.source.additionalSources.includes(H.source),id);
  for(const s of H.forArea(sites,r)){
   a.deepEqual(H.resolve(routes,s.key),s);a.equal(s.source,H.source);a.equal(s.access,'unverified');
   a.ok(!r.items.some(i=>i.id===s.id));a.ok(!r.trainers.some(i=>i.id===s.id));a.ok(!r.connections.some(c=>c.name===s.id));
  }
 }
 const pool=all.find(H.isPool);a.equal(pool.id,H.poolId);a.deepEqual(pool.items,[]);a.deepEqual(pool.connections,[]);
 a.equal(routes.some(r=>r.id===H.poolId||r.name==='Honey Tree'),false);
 const graph=R.connections(routes);a.equal(routes.length,398);a.equal(graph.edges.length,849);a.equal(graph.edges.filter(e=>e.to).length,827);a.equal(graph.edges.filter(e=>e.referenceTargetId).length,11);
 const html=fs.readFileSync(require.resolve('../index.html'),'utf8'),start=html.indexOf('const names=`')+13,end=html.indexOf('`',start),names=html.slice(start,end).trim().split(/\s+/).map(n=>n.replace(/_/g,' '));
 const index=L.publicAreaEncounterIndex(all,D.build(names,[],routes),D),rows=index.byRoute.get(pool.id);
 a.equal(rows.size,9);a.equal(index.unmatched.size,0);a.equal(index.ambiguous.size,0);
 for(const s of sites)for(const p of index.byRoute.get(s.areaId)?.values()||[])a.ok(!p.rows.some(r=>r.location==='Honey Tree'),s.areaId);
});
test('exact site resolver rejects wrong region, duplicate area identities, site collisions, and invalid source; no position can be inferred',()=>{
 const r=byId.get('sinnoh:route-205'),target=H.forArea(sites,r)[0];
 a.equal(H.resolve(routes,'sinnoh:route-205|honey-tree-fake'),null);
 a.deepEqual(H.areaSites({...r,region:'Kanto'}),[]);
 a.deepEqual(H.areaSites({...r,referenceOnly:true}),[]);
 for(const variant of [{...r,id:'sinnoh:other',name:r.name},{...r,name:'Other Route'}])a.equal(H.resolve([...routes,variant],target.key),null);
 const duplicate={...r,honeyTrees:[r.honeyTrees[0],r.honeyTrees[0]]};a.deepEqual(H.areaSites(duplicate),[]);
 for(const patch of [{source:'https://example.invalid'},{access:'verified'},{sector:''},{landmark:' '},{id:'bad'}]){
  a.deepEqual(H.areaSites({...r,honeyTrees:[{...r.honeyTrees[0],...patch}]}),[]);
 }
 const sketch=H.sketchRows({...r,honeyTrees:[{...r.honeyTrees[0],x:7,y:8,coordinates:[7,8]}]});
 a.equal(sketch.length,1);a.equal(sketch[0][2],null);a.equal(sketch[0][3],null);
});
test('all 21 tree landmarks render as reference-only room choices, not positioned pins; Route 218 keeps legacy tree key',()=>{
 for(const s of sites){
  const r=byId.get(s.areaId),row=H.sketchRows(r).find(x=>x[0]===s.id||s.areaId==='sinnoh:route-218'&&x[0]==='tree');
  a.ok(row,s.key);const id='starter-'+row[0],room=B.room(r.id,id,null,r);a.equal(room.x,null);a.equal(room.y,null);a.match(room.note,/unverified/);
  const rendered=B.render(r.id,{selected:id},null,r);a.ok(rendered.includes('data-builtin-room="'+id+'" aria-pressed="true"'),id);
  a.ok(!rendered.includes('data-starter-landmark="'+id+'"'),id);a.match(rendered,/Unverified|unverified/);
  const positioned=S[r.id].some(x=>Number.isFinite(x[2])&&Number.isFinite(x[3]));
  a.equal(B.referenceKind(r.id,null,r),positioned?'diagram':'section');
 }
 const r=byId.get('sinnoh:route-218'),markup=B.render(r.id,{selected:'starter-tree'},null,r);
 a.equal((markup.match(/data-builtin-room="starter-tree"/g)||[]).length,1);
});
