const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-battle-text.js');
const moves=[{id:1,name:'Thunderbolt'},{id:2,name:"King's Shield"},{id:3,name:'Echo'},{id:4,name:'Echo'}];
test('battle messages use exact unique imported names and conservative whole-message patterns',()=>{
 assert.equal(A.parse('Pikachu used Thunderbolt!',moves).move.id,1);assert.equal(A.parse("Aegislash used King’s Shield!",moves).move.id,2);
 assert.equal(A.parse('Pikachu used Thunderbo1t!',moves).status,'unmatched');assert.equal(A.parse('Pikachu used Echo!',moves).status,'ambiguous');
 assert.equal(A.parse('A critical hit!',moves).kind,'critical');assert.equal(A.parse("It's super effective!",moves).kind,'super-effective');assert.equal(A.parse("Gyarados's Attack sharply rose!",moves).stat,'Attack');
 assert.equal(A.parse('A player says critical hit!',moves).kind,'unknown');
 const wrapped=A.candidates(['Pikachu used','Thunderbolt!','A critical hit!','Pikachu used Thunderbolt!'],moves);assert.equal(wrapped.length,2);assert.equal(wrapped[0].move.id,1);
});
test('sample grouping keeps repeated display text distinct from event counts and requires explicit review',()=>{
 const candidate=A.parse('Pikachu used Thunderbolt!',moves),rows=[0,1,2,4].map(seconds=>({seconds,candidates:seconds===2?[]:[candidate,candidate]}));
 const groups=A.groupSamples(rows,1);assert.equal(groups.length,2);assert.equal(groups[0].samples,2);assert.equal(groups[1].first,4);
 const input={recordingRef:'clip A',gameVersion:'build A',seconds:1,text:candidate.text,confirmed:true},saved=A.confirmEvent([],input,moves);assert.equal(saved.event.move.id,1);
 assert.throws(()=>A.confirmEvent([saved],input,moves));assert.throws(()=>A.confirmEvent([],{...input,confirmed:false},moves));assert.throws(()=>A.confirmEvent([],{...input,text:'Pikachu used Echo!'},moves));assert.throws(()=>A.confirmEvent([],{...input,seconds:null},moves));
});
