'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../beta-region-identity.cjs');
const {createServer}=require('../beta-server.cjs');
test('five exact live identities remain unchanged',()=>{
 assert.deepEqual(R.live.map(r=>[r.id,r.label]),[['kanto','Kanto'],['johto','Johto'],['hoenn','Hoenn'],['sinnoh','Sinnoh'],['unova','Unova']]);
 for(const r of R.live){assert.equal(R.liveRegionById(r.id),r);assert.equal(R.liveRegionByLabel(r.label),r);}
});
test('Unova 2 exists only as an isolated prerelease namespace',()=>{
 assert.deepEqual(R.regionById('unova2'),{id:'unova2',label:'Unova 2',status:'prerelease'});
 assert.equal(R.liveRegionById('unova2'),null);assert.equal(R.liveRegionByLabel('Unova 2'),null);
 assert.throws(()=>{R.regionById('unova2').status='live'},TypeError);
 assert.throws(()=>R.live.push(R.regionById('unova2')),TypeError);
});
test('live route and story catalogs contain only the five released regions',()=>{
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
 const allowed=new Set(R.live.map(r=>r.label));
 const canonical=fs.readdirSync(path.join(root,'routes')).filter(f=>f.endsWith('.json')).map(f=>JSON.parse(fs.readFileSync(path.join(root,'routes',f),'utf8')));
 const text=fs.readFileSync(path.join(root,'v5-route-data.js'),'utf8'),match=/^\s*const V5Routes\s*=\s*(\[[\s\S]*\])\s*;\s*$/.exec(text);
 assert.ok(match,'expected live route catalog format');const hosted=JSON.parse(match[1]);
 for(const rows of [canonical,hosted]){assert.deepEqual(new Set(rows.map(r=>r.region)),allowed);assert.ok(rows.every(r=>R.liveRegionByLabel(r.region)&&r.id.startsWith(R.liveRegionByLabel(r.region).id+':')));}
 const ref=require('../reference/challenge-reference.json');
 for(const row of [...ref.objectives,...ref.storyReviewCandidates,...ref.gymMilestones])assert.ok(typeof row.areaId==='string'&&R.liveRegionById(row.areaId.split(':')[0]),row.id);
});
test('same named areas, section IDs and objectives never collide',()=>{
 for(const a of ['route-1','route-4','castelia-city','driftveil-city','pokemon-league']){
  assert.equal(R.areaKey('unova',a),'unova:'+a);
  assert.notEqual(R.areaKey('unova',a),R.areaKey('unova2',a));
  assert.notEqual(R.sectionKey('unova',a,'390'),R.sectionKey('unova2',a,'390'));
  assert.notEqual(R.objectiveKey('unova',a,'gym-clear'),R.objectiveKey('unova2',a,'gym-clear'));
  assert.notEqual(R.objectiveKey('unova2',a,'390'),R.sectionKey('unova2',a,'390'));
 }
});
test('invalid or ambiguous identities fail closed',()=>{
 for(const r of ['Unova','Unova 2','unova-2','bw2','__proto__','constructor','',null,{}]){
  assert.equal(R.regionById(r),null);assert.throws(()=>R.areaKey(r,'route-1'));
 }
 for(const x of ['','../route','route:1','Route 1','route/1','route--1','a'.repeat(101),null]){
  assert.throws(()=>R.areaKey('unova2',x));assert.throws(()=>R.sectionKey('unova2','route-1',x));
 }
});
test('actual beta NPC HTTP endpoint never falls back from Unova 2 to BW1',async t=>{
 const password='synthetic-region-boundary-test',server=createServer({password});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve))});
 const origin='http://127.0.0.1:'+server.address().port,headers={Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')};
 const get=(region,area='Route 1')=>fetch(origin+'/api/map-npc-references?'+new URLSearchParams({region,area}),{headers});
 for(const r of ['Unova 2','unova2','Unova2','Unova-2','BW2','__proto__','constructor','unova']){
  const response=await get(r);assert.equal(response.status,400,r);assert.equal(await response.text(),'Invalid region or area');
 }
 for(const [region,area] of [['Unova','Route 1'],['Kanto','Route 3'],['Johto','Route 30'],['Hoenn','Route 102'],['Sinnoh','Route 202']]){
  const response=await get(region,area);assert.equal(response.status,200,region);const body=await response.json();assert.equal(body.region,region);
 }
 assert.equal((await fetch(origin+'/api/unova2-map/current/catalog',{headers})).status,404);
 for(const p of ['/api/unova-map/v122/npc-references','/api/unova-map/collectibles']){
  assert.equal((await fetch(origin+p+'?area=Route%201&region=Unova%202',{headers})).status,400);
 }
 assert.equal((await fetch(origin+'/api/map-npc-references?region=Unova&region=Unova%202&area=Route%201',{headers})).status,400);
 assert.equal((await fetch(origin+'/beta-region-identity.cjs',{headers})).status,404);
});
