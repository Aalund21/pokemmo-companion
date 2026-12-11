const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const rows=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=/,'').replace(/;$/,''));
const get=id=>require('../routes/'+id.replace(':','-')+'.json');
test('historical directional leads do not create unreviewed route edges',()=>{
 for(const [id,targets] of [['hoenn:verdanturf-town',['Route 117','Rusturf Tunnel']],['kanto:route-9',['Cerulean City']]]){
  const r=get(id);a.deepEqual(rows.find(x=>x.id===id),r);
  for(const name of targets){a.equal(r.connections.some(x=>x.name===name),false);a.ok(r.navigationNotes.some(n=>n.startsWith('Historical outbound connection lead: '+name)&&n.includes('unverified')&&n.includes('https://')));}
 }
 const r=get('unova:route-9');a.deepEqual(rows.find(x=>x.id===r.id),r);a.equal(r.connections.find(x=>x.name==="Challenger's Cave").requires,null);a.ok(r.navigationNotes.some(n=>n.includes('exact current roster and grouping need review')));a.ok(r.trainers.every(t=>t.stageUnresolved&&t.team.length===0));
});
test('Floaroma historical flower-shop reward alternatives have no inferred probability or schedule',()=>{
 const r=get('sinnoh:floaroma-town');a.deepEqual(rows.find(x=>x.id===r.id),r);const hits=r.randomRewardPools.filter(x=>x.id==='flower-shop-berry');a.equal(hits.length,1);const p=hits[0];a.equal(p.verified,false);a.equal(p.cadence,'Unverified');a.deepEqual(p.items.map(x=>x.name),['Cheri Berry','Chesto Berry','Pecha Berry','Rawst Berry','Aspear Berry']);a.ok(p.items.every(x=>x.rate===null));a.equal(r.items.some(x=>x.id===p.id),false);a.ok(r.additionalSources.some(s=>s.url.includes('pokemmo-farm-guide-walkthrough-sinnoh')));
});
