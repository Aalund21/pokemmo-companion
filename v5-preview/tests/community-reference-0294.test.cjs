const test=require('node:test'),assert=require('node:assert/strict'),H=require('../v5-hunt-resources.js'),R=require('../v5-rematch.js'),E=require('../v5-events.js');
test('Kanto Giovanni does not count toward rematch eligibility or victories',()=>{
 assert.equal(R.kind('gym:Kanto:7'),null);assert.equal(R.kind('gym:Johto:7'),'gym');
 const now=Date.UTC(2026,11,1),id='npc:test',last=now-7*3600000,ids=['gym:Kanto:7','npc:a','npc:b','npc:c','npc:d'],records={[id]:{last},...Object.fromEntries(ids.map(x=>[x,{last:last+1}]))};
 assert.equal(R.evaluate({id,region:'Kanto'},records,ids,{},now).gate,1);
 assert.throws(()=>E.victory({},[{id:'gym:Kanto:7',eligible:true}],[],{id:'gym:Kanto:7',confirmed:true,at:now},now));
});
test('field ability suggestions match listed and actual imported ability names separately',()=>{
 const r=H.abilityCandidates([{id:1,name:'One',obtainable:true,abilities:[{name:'Flame Body'}]},{id:2,name:'Two',abilities:[{name:'Magma Armor'}]}],[{object_id:'a',species_name:'One',ability_name:'FLAME BODY'}],'egg hatching');
 assert.equal(r.length,2);assert.equal(r.find(x=>x.name==='Flame Body').owned[0].id,'a');assert.equal(r.find(x=>x.name==='Magma Armor').owned.length,0);assert.equal(r[0].status,'Review current effect');
});
test('historical gem plan requires exact unique imported matches and explicit confirmation',()=>{
 const items=[{id:1,name:'Fire Gem'},{id:2,name:'Mysterious Gem Cluster'},{id:3,name:'Charcoal'}],q={type:'Fire',goal:40,stock:13};
 const x=H.gemPlan(q,items);assert.equal(x.batches,3);assert.equal(x.leftover,3);assert.equal(x.canLink,false);
 assert.equal(H.gemPlan({...q,confirmed:true},items).canLink,true);assert.deepEqual(x.needs,[{id:2,qty:3},{id:3,qty:3}]);
 assert.equal(H.gemPlan({...q,confirmed:true},[...items,{id:4,name:'Charcoal'}]).canLink,false);assert.equal(H.gemPlan({...q,type:'Normal'},[]).hiddenPowerEligible,false);assert.throws(()=>H.gemPlan({...q,type:'Rock'},items));
});
