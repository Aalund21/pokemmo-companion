'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),I=require('../v5-map-interior-references.js'),F=require('../v5-reference-finder.js'),R=require('../v5-route-tools.js'),V=require('../v5-incremental-map-viewer.js');
const routes=JSON.parse(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes=/,'').replace(/;$/,'')),edges=R.connections(routes).edges,rooms=I.roomReferences(edges),known=edges.filter(e=>I.connectionInteriorReference(e));
test('six exact source edges yield 30 independently addressable rooms and preserve the legacy entry URL',()=>{
 a.equal(known.length,6);a.equal(rooms.length,30);a.equal(new Set(rooms.map(r=>r.id)).size,30);
 a.equal(rooms.filter(x=>x.entry).length,6);
 for(const e of known){
  const ref=I.connectionInteriorReference(e),entry=I.connectionMapLink(e,'https:'),rows=rooms.filter(r=>r.from===e.from&&r.building===ref.name);
  a.equal(rows.length,ref.sections.length);
  const selected=rows.find(x=>x.entry);a.equal(selected.section,ref.entrySection);a.equal(selected.mapName,ref.mapName);
  a.equal(entry.href,I.roomMapLink(edges,selected.id,'http:').href);
  a.equal(I.connectionMapLink(e,'file:'),null);
  for(const r of rows){
   const link=I.roomMapLink(edges,r.id,'https:'),q=new URL(link.href,'https://fixture.invalid').searchParams;
   a.equal(q.get('region'),r.region);a.equal(q.get('area'),r.mapName);a.equal(q.has('goal'),false);a.equal(q.has('guide'),false);a.equal(r.access,'unverified');
   const view=I.interiorViews.find(v=>v[0]===r.region&&v[2]===r.section);a.ok(view);a.equal(view[5],r.name);
   const names={[r.section]:view[4]},groups={[r.group]:[r.section]};
   a.equal(V.resolvePlace(names,{name:q.get('area')},'a'.repeat(64),r.region,groups),r.section);
  }
 }
 a.equal(rooms.find(r=>r.from==='johto:goldenrod-tunnel'&&r.entry).section,'200');
 a.equal(R.connections(routes).edges.length,849);
});
test('named interior links fail closed for competing, missing or altered source edges and arbitrary identity keys',()=>{
 for(const e of known){
  const ref=I.connectionInteriorReference(e),row=rooms.find(r=>r.from===e.from&&r.entry);
  for(const patch of [{referenceOnly:true},{to:'other'},{requires:['Cut']},{status:'Ambiguous destination'},{region:'Unova'},{name:'Other room'},{direction:'other'},{from:'other'}]){
   const changed={...e,...patch};a.equal(I.connectionMapLink(changed,'https:'),null);
   a.equal(I.roomMapLink(edges.map(x=>x===e?changed:x),row.id,'https:'),null);
  }
  a.equal(I.roomMapLink([...edges,e],row.id,'https:'),null);
  a.equal(I.roomMapLink(edges.filter(x=>x!==e),row.id,'https:'),null);
  a.equal(I.roomMapLink(edges,row.id,'file:'),null);
 }
 a.equal(I.roomMapLink(edges,'["kanto:celadon-city","items","10_0"]','https:'),null);
 a.equal(I.roomMapLink(edges,'["kanto:celadon-city", "interior","10_0"]','https:'),null);
 for(const e of edges.filter(e=>e.referenceOnly))a.equal(I.connectionMapLink(e,'https:'),null);
});
test('Quick search indexes 30 exact interior map references without imports, separate from areas, items or navigation targets',()=>{
 const rows=F.index({routes}),found=rows.filter(x=>x.kind==='interior');
 a.equal(found.length,30);
 for(const r of rooms){
  const hit=found.find(x=>x.id===r.id);a.ok(hit,r.id);a.equal(hit.name,r.name);
  a.match(hit.context,/Original map · access unverified/);
  const searched=F.search(rows,r.region+' '+r.name,{kind:'interior',limit:100});a.ok(searched.some(x=>x.id===r.id),r.id);
  a.equal(F.resolveInteriorMap(routes,r.id,r.name,'https:').href,I.roomMapLink(edges,r.id,'https:').href);
  a.equal(F.resolveInteriorMap(routes,r.id,'Wrong floor','https:'),null);
  a.equal(F.resolveAreaRecord(routes,r.id),null);
 }
 a.equal(F.search(rows,'Goldenrod Department Store Basement',{kind:'interior'})[0].id,'["johto:goldenrod-tunnel","interior","200"]');
 a.equal(F.search(rows,'Veilstone Department Store 5F',{kind:'interior'})[0].id,'["sinnoh:veilstone-city","interior","141"]');
 a.deepEqual(F.search(rows,'Hoenn Department Store',{kind:'interior'}),[]);
 const r=routes.find(r=>r.id==='kanto:celadon-city'),one=rooms.find(r=>r.from=== 'kanto:celadon-city');
 a.equal(F.resolveInteriorMap([...routes,r],one.id,one.name,'https:'),null);
 a.equal(F.resolveInteriorMap(routes.map(x=>x===r?{...r,referenceOnly:true}:x),one.id,one.name,'https:'),null);
 a.equal(F.resolveInteriorMap(routes.map(x=>x===r?{...r,connections:[]}:x),one.id,one.name,'https:'),null);
 a.equal(F.resolveInteriorMap(routes,one.id,one.name,'file:'),null);
 a.equal(F.resolveInteriorMap(null,one.id,one.name,'https:'),null);
 const malformed={...r,connections:[null,{name:'Celadon Department Store',region:{bad:true}}]};
 a.equal(F.resolveInteriorMap(routes.map(x=>x===r?malformed:x),one.id,one.name,'https:'),null);
});
