'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {catalog,counts,validate}=require('../prerelease/unova2/story-catalog.cjs');
const clone=()=>structuredClone(catalog);
const R=require('../beta-region-identity.cjs');
test('all original-game candidates stay isolated and sources resolve',()=>{
 assert.deepEqual(counts,{areas:71,links:72,steps:60,badges:8,ptsMilestones:2,productionVerified:0});
 assert.equal(R.liveRegionById(catalog.region),null);assert.ok(Object.isFrozen(catalog.steps[0]));
 for(const row of [...catalog.areas,...catalog.links,...catalog.steps]){assert.equal(row.evidence,'mainline-candidate');assert.equal(catalog.sources[row.source].kind,'mainline')}
 for(const m of catalog.ptsMilestones){assert.equal(m.evidence,'pts-feature-only');assert.equal(catalog.sources[m.source].kind,'pts')}
});
test('ordered original-game gyms and League share correct progression identity',()=>{
 assert.deepEqual(catalog.steps.filter(x=>x.kind==='gym').map(x=>x.area),['aspertia','virbank','castelia','nimbasa','driftveil','mistralton','opelucid','humilau'].map(s=>'unova2:'+s+'-gym'));
 assert.equal(catalog.steps[0].area,'unova2:aspertia-outlook');
 assert.equal(catalog.steps.at(-1).kind,'champion');assert.equal(catalog.steps.at(-2).kind,'league-attempt');assert.equal(catalog.steps.at(-1).attemptGroup,catalog.steps.at(-2).attemptGroup);
});
test('links stay directed reference-only; no invented reciprocal or coordinate',()=>{
 const pairs=new Set(catalog.links.map(x=>x.from+'>'+x.to));
 assert.ok(pairs.has('unova2:virbank-pier>unova2:castelia-city'));
 assert.ok(pairs.has('unova2:mistralton-cargo-service>unova2:lentimas-town'));
 assert.ok(pairs.has('unova2:undella-town>unova2:marine-tube'));
 assert.ok(!pairs.has('unova2:castelia-city>unova2:virbank-pier'));
 assert.ok(catalog.links.every(x=>x.access==='unverified-in-mmo'));
});
test('unknown fields, BW1 identifiers, uncertain or promoted PTS claims fail validation',()=>{
 for(const mutate of [
  c=>c.region='unova',c=>c.releaseState='live',c=>c.areas[0].x=12,
  c=>c.areas[0].id='unova:aspertia-city',c=>c.areas.push(c.areas[0]),
  c=>c.links[0].to='unova:route-1',c=>c.links[0].access='verified',
  c=>c.links.push(c.links[0]),c=>c.steps[0].source='pts-1',
  c=>c.steps[0].evidence='production-verified',c=>c.steps[0].tile=[0,0],
  c=>c.steps[0].id=c.steps[1].id,c=>c.steps[0].source='missing',
  c=>c.steps[0].badge=1,c=>c.steps.find(s=>s.badge===2).badge=3,
  c=>c.steps.at(-1).attemptGroup='unova:league-first-attempt',
  c=>c.ptsMilestones[0].evidence='production-verified',
  c=>c.sources['bw2-1'].url='https://example.com/unverified',
  c=>c.steps.reverse(),c=>c.steps.pop()
 ]){const c=clone();mutate(c);assert.throws(()=>validate(c));}
});
test('Docker and server do not expose or import prerelease catalog',()=>{
 const root=path.join(__dirname,'..');
 assert.doesNotMatch(fs.readFileSync(path.join(root,'Dockerfile'),'utf8'),/prerelease|story-catalog|card-catalog|encounter-catalog|launch-audit/);
 assert.doesNotMatch(fs.readFileSync(path.join(root,'beta-server.cjs'),'utf8'),/prerelease\/unova2|story-catalog|card-catalog|encounter-catalog|launch-audit/);
});
test('each catalog area is connected by at least one directed reference chain from Aspertia',()=>{
 const reached=new Set(['unova2:aspertia-city']);let prior=0;
 while(prior!==reached.size){prior=reached.size;for(const edge of catalog.links)if(reached.has(edge.from))reached.add(edge.to)}
 assert.deepEqual(catalog.areas.filter(a=>!reached.has(a.id)).map(a=>a.id),[]);
 // Connectivity is only a structural property; it grants no route or tile access.
});
test('signed-in beta users cannot retrieve the offline candidate files',async t=>{
 const {createServer}=require('../beta-server.cjs'),password='synthetic-test-region-catalog',server=createServer({password});
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 t.after(()=>{server.closeAllConnections();return new Promise(resolve=>server.close(resolve))});
 const origin='http://127.0.0.1:'+server.address().port,headers={Authorization:'Basic '+Buffer.from('beta:'+password).toString('base64')};
 for(const path of ['/prerelease/unova2/story-catalog.json','/prerelease/unova2/story-catalog.cjs','/prerelease/unova2/card-catalog.json','/prerelease/unova2/card-catalog.cjs','/prerelease/unova2/encounter-catalog.json','/prerelease/unova2/encounter-catalog.cjs','/prerelease/unova2/launch-audit.cjs','/api/unova2-map/current/catalog']){
  const r=await fetch(origin+path,{headers});assert.equal(r.status,404,path);
 }
});
