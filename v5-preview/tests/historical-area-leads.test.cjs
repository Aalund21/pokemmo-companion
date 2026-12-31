const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const R=require('../v5-route-tools.js');
const get=id=>require('../routes/'+id.replace(':','-')+'.json');
test('historical directional leads require separate source evidence and do not unlock travel',()=>{
 for(const [id,targets] of [['kanto:route-9',['Cerulean City']]]){
  const r=get(id);a.deepEqual(rows.find(x=>x.id===id),r);
  for(const name of targets){const edges=r.connections.filter(x=>x.name===name);a.equal(edges.length,1);a.equal(edges[0].requires,null);a.equal(edges[0].source,'https://www.pikammo.fr/Pokemmo/en/locations/kanto-route-9');a.match(edges[0].note,/Ledges/);a.ok(r.navigationNotes.some(n=>n.startsWith('Historical outbound connection lead: '+name)&&n.includes('unverified')&&n.includes('https://')));const to=rows.find(x=>x.region===r.region&&x.name===name);const graph=R.connections([r,to]);a.equal(R.referencePathFromConnections(graph,r.id,to.id).unknownRequirements,true);a.equal(R.referencePathFromConnections(graph,r.id,to.id,{available:['Cut']}).status,'No sourced chain');}
 }
 const r=get('unova:route-9');a.deepEqual(rows.find(x=>x.id===r.id),r);a.equal(r.connections.find(x=>x.name==="Challenger's Cave").requires,null);a.ok(r.navigationNotes.some(n=>n.includes('exact current roster and grouping need review')));a.ok(r.trainers.every(t=>t.stageUnresolved&&t.team.length===0));
});
test('Floaroma historical flower-shop reward alternatives have no inferred probability or schedule',()=>{
 const r=get('sinnoh:floaroma-town');a.deepEqual(rows.find(x=>x.id===r.id),r);const hits=r.randomRewardPools.filter(x=>x.id==='flower-shop-berry');a.equal(hits.length,1);const p=hits[0];a.equal(p.verified,false);a.equal(p.cadence,'Unverified');a.deepEqual(p.items.map(x=>x.name),['Cheri Berry','Chesto Berry','Pecha Berry','Rawst Berry','Aspear Berry']);a.ok(p.items.every(x=>x.rate===null));a.equal(r.items.some(x=>x.id===p.id),false);a.ok(r.additionalSources.some(s=>s.url.includes('pokemmo-farm-guide-walkthrough-sinnoh')));
});

test('Verdanturf restores both advisory exits without unlocking Rusturf or inventing a Route 116 shortcut',()=>{
 const from='hoenn:verdanturf-town',road='hoenn:route-117',tunnel='hoenn:rusturf-tunnel',far='hoenn:route-116',r=get(from);
 a.deepEqual(rows.find(x=>x.id===from),r);
 a.deepEqual(r.connections.map(x=>[x.name,x.direction,x.requires]),[['Route 117','east',null],['Rusturf Tunnel','northwest cave entrance',null]]);
 const graph=R.connections(rows.filter(x=>[from,road,tunnel,far].includes(x.id)));
 for(const id of [road,tunnel]){
  a.equal(R.referencePathFromConnections(graph,from,id).unknownRequirements,true);
  a.equal(R.referencePathFromConnections(graph,from,id,{available:[]}).status,'No sourced chain');
 }
 const q=R.referencePathFromConnections(graph,from,far);
 a.deepEqual(q.steps.map(x=>x.to),[tunnel,far]);
 a.deepEqual(q.required,['Rock Smash']);
 a.equal(R.referencePathFromConnections(graph,from,far,{available:[]}).status,'No sourced chain');
 a.ok(r.navigationNotes.some(n=>n.includes('isolated Route 116 ledge is not a bypass')));
});
