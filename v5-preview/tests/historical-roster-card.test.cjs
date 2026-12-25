const test=require('node:test'),a=require('node:assert/strict'),H=require('../v5-historical-roster.js'),r=require('../routes/unova-route-8.json');
const actual=r.trainers.find(x=>x.name==='Pokémon Ranger Lewis'),t={...actual,team:actual.team.map(p=>({...p,species:null}))};
test('independent Route 8 source supersedes the fallback without deleting provenance',()=>{a.deepEqual(actual.team.map(p=>p.species),['Cubchoo','Palpitoad','Maractus']);a.match(actual.source,/oldid=60932$/);a.equal(H.lookup(r,actual,'initial'),null);a.equal(H.evidence(r,actual,'initial'),null);a.match(actual.note,/not exact slot pairing or current roster/);});
test('historical roster is separate and unordered, source team unchanged',()=>{const before=JSON.stringify(t);const q=H.lookup(r,t,'initial');a.deepEqual(q.composition,['Cubchoo','Maractus','Palpitoad']);a.equal(JSON.stringify(t),before);a.equal(q.composition.length,3);a.ok(q.sources.length);a.ok(q.status.includes('not current-game verified'));});
test('rematch and starter-specific contexts never inherit historical leads',()=>{a.equal(H.lookup(r,t,'rematch:1'),null);a.equal(H.lookup(r,{...t,teamVariants:[{starter:'Snivy'}]},'initial'),null);a.equal(H.lookup(r,{...t,stageUnresolved:true},'initial'),null);});
test('identity, source revision, level and species changes invalidate lead',()=>{a.equal(H.lookup({...r,id:'elsewhere'},t,'initial'),null);a.equal(H.lookup({...r,source:{url:'changed'}},t,'initial'),null);a.equal(H.lookup(r,{...t,name:'Other'},'initial'),null);a.equal(H.lookup(r,{...t,team:t.team.map(p=>({...p,level:99}))},'initial'),null);a.equal(H.lookup(r,{...t,team:t.team.map(p=>({...p,species:'Pikachu'}))},'initial'),null);});
test('grouped and phase battles fail closed',()=>{for(const x of [{battleGroup:'x'},{partnerTeam:[{}]},{battlePhases:[{}]}])a.equal(H.lookup(r,{...t,...x},'initial'),null);});
test('returned arrays cannot mutate stored historical evidence',()=>{const q=H.lookup(r,t,'initial');q.composition.pop();q.sources.pop();a.equal(H.lookup(r,t,'initial').composition.length,3);a.ok(H.lookup(r,t,'initial').sources.length);});


test('inline and fallback historical evidence use a single presentation path',()=>{
 const r2=require('../routes/unova-route-2.json'),x=r2.trainers.find(t=>t.id.endsWith(':jimmy')),q=H.evidence(r2,x,'initial');
 a.deepEqual(q.composition,['Patrat']);a.equal(q.conflict,false);a.equal(q.stageUnassigned,false);a.equal(H.evidence(r2,x,'rematch:1'),null);
 a.equal(H.evidence({...r2,trainers:[...r2.trainers,x]},x,'initial'),null);
 const y={...x,historicalRosterReference:{...x.historicalRosterReference,species:['Pikachu']}};
 a.equal(H.evidence(r2,y,'initial').conflict,true);a.deepEqual(H.evidence(r2,y,'initial').composition,[]);
});
test('stage-unassigned inline historical lead is explicitly separate and malformed or special records are withheld',()=>{
 const r9=require('../routes/unova-route-9.json'),x=r9.trainers.find(t=>t.id.endsWith(':biker-phillip')),q=H.evidence(r9,x,'initial');
 a.equal(q.stageUnassigned,true);a.deepEqual(q.composition,['Krokorok','Scraggy']);a.equal(H.evidence(r9,x,'rematch:1'),null);
 for(const extra of [{postStoryOnly:true},{partnerTeam:[{}]},{conditionalStoryRosters:[{}]},{historicalRosterReference:{...x.historicalRosterReference,ordered:true}}])a.equal(H.evidence(r9,{...x,...extra},'initial'),null);
});
