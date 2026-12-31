'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('fs'),path=require('path'),A=require('../v5-route-tools.js'),N=require('../v5-npc-reference-records.js'),F=require('../v5-reference-finder.js');
const routes=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,'')),rows=F.index({routes});
const find=(q,kind)=>F.search(rows,q,{kind,limit:100});
test('global Quick search adds all 56 source references and preserves each exact key without private imports',()=>{
 let services=0,trades=0,known=0,incomplete=0,conflict=0,actors=0;
 const keys=new Set();
 for(const row of rows.filter(x=>['service','trade'].includes(x.kind))){
  a.ok(!keys.has(row.id));keys.add(row.id);const hit=N.resolve(routes,row.id,A);a.ok(hit,row.id);a.equal(hit.kind,row.kind);
  a.ok(row.context.includes(hit.area.name));a.ok(row.context.includes(hit.area.region));
  if(row.kind==='service'){services++;a.equal(row.name,hit.record.name)}
  else{trades++;if(hit.record.status==='source-listed'){known++;a.ok(row.name.includes(hit.record.input)&&row.name.includes(hit.record.output))}else if(hit.record.status==='incomplete'){incomplete++;a.match(row.context,/Incomplete terms/)}else{conflict++;a.match(row.context,/Conflicting terms/)}actors+=!!hit.record.actorId;}
 }
 a.deepEqual({services,trades,known,incomplete,conflict,actors},{services:40,trades:16,known:12,incomplete:3,conflict:1,actors:2});
 // Source reference keys must not be mistaken for actor or collectible keys.
 for(const key of keys)a.equal(F.resolveAreaRecord(routes,key),null);
});
test('region, area, source details and gender terms locate the exact service or trade',()=>{
 a.equal(find('Weather Institute healing bed','service')[0].id,'["hoenn:weather-institute","service","rest-bed"]');
 a.equal(find('Johto Route 34 breeding service','service')[0].id,'["johto:route-34","service","daycare"]');
 a.equal(find('Blackthorn female Dragonair smoke ball','trade')[0].id,'["johto:blackthorn-city","trade","item:smoke-ball"]');
 a.deepEqual(find('Blackthorn male Dragonair','trade'),[]);
 a.equal(find('Nidoran male female','trade')[0].id,'["kanto:underground-route-5-6","trade","note:kanto:underground-route-5-6"]');
 a.equal(find('Rustboro Ralts Seedot','trade')[0].id,'["hoenn:rustboro-city","trade","npc:interaction:hoenn:rustboro-city:trade-kid"]');
 a.equal(find('Route 15 Klang Ditto Rotom','trade')[0].id,'["unova:route-15","trade","note:unova:route-15"]');
 a.equal(find('Nacrene Petilil','trade')[0].id,'["unova:nacrene-city","trade","item:cheri"]');
});
test('duplicate, alternate region, stale source or noncanonical service/trade keys fail closed',()=>{
 const r=routes.find(x=>x.id==='johto:route-34'),key=JSON.stringify([r.id,'service','daycare']);
 a.ok(N.resolve(routes,key,A));
 for(const forged of ['["johto:route-34", "service","daycare"]','["unova:route-34","service","daycare"]','["johto:route-34","trade","daycare"]','["johto:route-34","service","unknown"]','["johto:route-34","service","daycare","extra"]','["johto:route-34","__proto__","daycare"]'])a.equal(N.resolve(routes,forged,A),null);
 a.equal(N.resolve([...routes,r],key,A),null);
 a.equal(F.index({routes:[...routes,r]}).some(x=>x.id===key),false);
 for(const changed of [{...r,region:'Unova 2'},{...r,referenceOnly:true},{...r,source:{url:'https://example.test'}}])a.equal(N.resolve(routes.map(x=>x===r?changed:x),key,A),null);
});
