'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),G=require('../v5-unova-story-gates.js');
const dir=path.join(__dirname,'../routes'),routes=fs.readdirSync(dir).filter(f=>f.startsWith('unova-')&&f.endsWith('.json')).map(f=>require(path.join(dir,f)));
const r8='unova:route-8',bridge='unova:tubeline-bridge';
const proof=(checkpoint,more={})=>({character:'A',run:'first',region:'Unova',checkpoint,state:'confirmed',...more});
const assess=(...evidence)=>G.assess(r8,bridge,{character:'A',run:'first',evidence});
test('all five sourced directions attach to exactly one canonical area connection without mutating the route array',()=>{
 const original=JSON.stringify(routes),rows=G.annotations(routes);
 a.equal(rows.length,5);a.ok(rows.every(r=>r.reference.sources.length>=2&&!r.routeEligible&&!r.geometryReviewed));
 a.equal(JSON.stringify(routes),original);
});
test('badge count and previous rivals do not fill the specific Route 8 first-story facts',()=>{
 const r=assess(proof('icirrus-badge'),proof('bianca-driftveil'),proof('dark-stone-nacrene'));
 a.equal(r.status,'checkpoints-unconfirmed');a.deepEqual(r.missing.map(c=>c.id),['bianca-route-8']);
});
test('both Route 8 facts from this character and run resolve the advisory without inventing tile access',()=>{
 const r=assess(proof('dark-stone-nacrene'),proof('bianca-route-8'));
 a.equal(r.status,'documented-checkpoints-met');a.equal(r.routeEligible,false);a.equal(r.geometryReviewed,false);
 a.equal(G.assess(r8,bridge).status,'choose-character-and-run');
});
test('ignore other characters, other runs, and other regions; reject conflicting local proof',()=>{
 const stone=proof('dark-stone-nacrene'),bianca='bianca-route-8';
 const r=assess(stone,proof(bianca,{character:'Other'}),proof(bianca,{run:'old'}),proof(bianca,{region:'Kanto'}));
 a.deepEqual(r.missing.map(c=>c.id),[bianca]);
 a.equal(assess(stone,proof(bianca),proof(bianca,{state:'unconfirmed'})).status,'checkpoints-unconfirmed');
});
test('no implied reverse, Moor bypass, or duplicate endpoint upgrade',()=>{
 a.equal(G.assess(bridge,r8).status,'not-covered');
 a.equal(G.assess(r8,'unova:moor-of-icirrus').status,'not-covered');
 const repeated=routes.find(x=>x.id===r8);
 a.equal(G.annotations([...routes,repeated]).some(r=>r.from===r8),false);
});
