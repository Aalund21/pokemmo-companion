const test=require('node:test'),assert=require('node:assert/strict'),T=require('../v5-travel.js'),E=require('../v5-events.js');
test('regional cap reference distinguishes Johto eight badges, Ho-Oh and completed league',()=>{
 assert.equal(T.levelCap('Johto',{badges:8}).cap,48);assert.equal(T.levelCap('Johto',{badges:8,hoOh:true}).cap,55);assert.equal(T.levelCap('Johto',{badges:8,eliteFour:true}).cap,100);
 assert.equal(T.levelCap('Unova',{badges:7}).cap,46);assert.equal(T.levelCap('Kanto',{badges:8}).cap,62);
 assert.throws(()=>T.levelCap('Johto',{badges:7,hoOh:true}));assert.throws(()=>T.levelCap('Kanto',{badges:8,hoOh:true}));
});
test('observed cap takes precedence; imported levels remain unchanged',()=>{
 const c=T.levelCap('Hoenn',{badges:3,observedCap:35});assert.equal(c.cap,35);assert.equal(c.reference,33);assert.equal(c.discrepancy,true);
 const records=[{object_id:'1',level:35},{object_id:'2',level:36},{object_id:'3',level:null}];assert.deepEqual(T.teamEligibility(records,c.cap).map(x=>x.status),['Within cap','Above cap','Unknown level']);assert.equal(records[1].level,36);
});
test('Alpha cycle uses UTC boundaries and distinguishes possible interval from late cycle',()=>{
 const start=Date.UTC(2026,11,1,12),x=E.alphaCycle([],start+60*60000);assert.equal(x.start,start);assert.equal(x.latestStart,start+285*60000);assert.equal(x.end,start+360*60000);assert.equal(x.observations,0);
 assert.equal(E.alphaCycle([],start+286*60000).phase,'Historical late-cycle interval');assert.equal(E.alphaCycle([],x.end).start,x.end);
});
test('delayed observations never imply spawn time; duplicate reports do not create extra spawn identity',()=>{
 const start=Date.UTC(2026,11,1,12),now=start+60*60000,first={kind:'Alpha',region:'Unova',area:'A',label:'One',observedAt:start+20*60000,spawnAt:null},second={...first,spawnAt:start+10*60000},dup={...second,observedAt:now};
 const x=E.alphaCycle([first,second,dup],now);assert.equal(x.observations,3);assert.equal(x.knownSpawnReports,2);assert.equal(x.distinctKnownSpawns,1);assert.equal(x.conflict,false);
 assert.equal(E.alphaCycle([second,{...second,label:'Two'}],now).conflict,true);assert.equal(E.alphaCycle([first],now).knownSpawnReports,0);
});
