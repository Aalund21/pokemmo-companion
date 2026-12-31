'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('fs'),path=require('path'),A=require('../v5-route-tools.js'),C=require('../v5-area-browser.js'),D=require('../v5-starter-dex.js');
const read=p=>fs.readFileSync(path.join(__dirname,'../'+p),'utf8'),rs=JSON.parse(read('v5-route-data.js').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
const route=id=>rs.find(r=>r.id===id),refs=id=>C.compactNpcReferences(rs,route(id),A);
test('all 40 service notes and 16 existing trade records survive exact-source projection, only two actor links',()=>{
 const before=JSON.stringify(rs),counts={services:0,serviceAreas:0,trades:0,tradeAreas:0,actors:0,heldLinks:0,known:0,incomplete:0,conflict:0,species:0};
 for(const r of rs){
  const q=C.compactNpcReferences(rs,r,A);
  a.deepEqual(q.services,A.npcServiceNotes(r));
  a.deepEqual(q.trades.map(({actorId,rewardKey,...x})=>x),A.npcTradeReferences(rs,r.id));
  counts.services+=q.services.length;counts.serviceAreas+=!!q.services.length;
  counts.trades+=q.trades.length;counts.tradeAreas+=!!q.trades.length;
  for(const s of q.services){a.ok(C.compactNpcReferenceMatches(s,s.name));a.ok(C.compactNpcReferenceMatches(s,s.location));}
  for(const t of q.trades){
   counts.actors+=!!t.actorId;counts.heldLinks+=!!t.rewardKey;
   if(t.status==='source-listed'){
    counts.known++;for(const side of ['input','output'])if(t[side]){counts.species++;a.equal(C.compactTradeTarget(rs,r,A,t.id,side,t[side]),true);a.ok(C.compactNpcReferenceMatches(t,t[side]));}
   }else{counts[t.status]++;a.equal(t.rewardKey,null);a.equal(C.compactTradeTarget(rs,r,A,t.id,'output',t.output),false)}
   if(t.rewardKey)a.equal(C.compactTradeTarget(rs,r,A,t.id,'reward',t.rewardKey),true);
   if(t.actorId)a.ok(r.npcs.some(n=>n.id===t.actorId));
  }
 }
 a.deepEqual(counts,{services:40,serviceAreas:32,trades:16,tradeAreas:16,actors:2,heldLinks:3,known:12,incomplete:3,conflict:1,species:24});
 a.equal(JSON.stringify(rs),before);
});
test('trade search retains gender, source terms and both sides without attaching unrelated services',()=>{
 const t=refs('johto:blackthorn-city').trades[0];
 a.ok(C.compactNpcReferenceMatches(t,'female dragonair smoke ball'));a.ok(C.compactNpcReferenceMatches(t,'northeast house dodrio'));a.equal(C.compactNpcReferenceMatches(t,'Male dragonair'),false);
 a.equal(t.gender,'female');
 const n=refs('kanto:underground-route-5-6').trades[0];a.ok(C.compactNpcReferenceMatches(n,'Nidoran♂'));a.ok(C.compactNpcReferenceMatches(n,'Nidoran female'));a.notEqual(D.norm(n.input),D.norm(n.output));
 const services=refs('hoenn:weather-institute').services;
 a.deepEqual(services.filter(s=>C.compactNpcReferenceMatches(s,'healing bed')).map(s=>s.id),['rest-bed']);
 a.ok(services.every(s=>C.compactNpcReferenceMatches(s,'far left')));
 a.equal(refs('unova:route-6').services[0].id,'field-healer');
});
test('stale area, source, actor or item identity fails closed and unresolved trades cannot navigate',()=>{
 const r=route('johto:violet-city'),q=refs(r.id).trades[0];
 a.equal(C.compactTradeTarget(rs,r,A,q.id,'input','Onix'),false);
 a.equal(C.compactTradeTarget(rs,r,A,q.id,'reward',refs('johto:olivine-city').trades[0].rewardKey),false);
 a.deepEqual(C.compactNpcReferences([...rs,r],r,A),{services:[],trades:[]});
 a.deepEqual(C.compactNpcReferences(rs,{...r},A),{services:[],trades:[]});
 const changed={...r,source:{url:'https://example.test'}};
 a.deepEqual(C.compactNpcReferences(rs.map(x=>x===r?changed:x),changed,A),{services:[],trades:[]});
 const incomplete=refs('unova:nacrene-city').trades[0],conflict=refs('unova:route-15').trades[0];
 a.equal(C.compactTradeTarget(rs,route('unova:nacrene-city'),A,incomplete.id,'output','Petilil'),false);
 a.equal(C.compactTradeTarget(rs,route('unova:nacrene-city'),A,incomplete.id,'reward',incomplete.itemKey),false);
 a.equal(C.compactTradeTarget(rs,route('unova:route-15'),A,conflict.id,'input','Ditto'),false);
});
