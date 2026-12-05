const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-starter-dex.js');
const refs=[{id:900,name:'Breloom',types:['Grass'],abilities:[{name:'Poison Heal'}]},{id:901,name:'Gastly',types:['Ghost'],abilities:[{name:'Levitate'}]},{id:902,name:'Oddish',types:['Grass'],abilities:[{name:'Overcoat'}]},{id:903,name:'Ditto',types:['Normal'],abilities:[{name:'Limber'}]}];
const I=new Map([[286,{imported:refs[0]}],[92,{imported:refs[1]}],[43,{imported:refs[2]}],[132,{imported:refs[3]}]]);
const moves=[{id:1,name:'False Swipe'},{id:2,name:'Spore'},{id:3,name:'Soak'},{id:4,name:'Sweet Scent'},{id:5,name:'Substitute'}];
const mon=(id,extra={})=>({object_id:id,species_id:900,species_name:'Breloom',level:30,location:'party',form_id:0,moves:[{move_id:1},{move_id:2}],...extra});
const stops=[{assigned:[{id:92,name:'Gastly'},{id:43,name:'Oddish'},{id:132,name:'Ditto'}]},{assigned:[{id:92,name:'Gastly'}]}];
test('role review separates party, PC, valuable, reserved and above-cap candidates',()=>{
 const owned=[mon('a'),mon('b',{location:'pc'}),mon('c',{shiny:true}),mon('d',{level:60}),mon('e'),mon('f',{moves:[{move_id:4},{move_id:5}]})],before=JSON.stringify(owned);
 const q=D.catchingTeamReadiness(stops,I,owned,moves,{cap:40,reservedIds:['e']}),hp=q.roles.find(r=>r.id==='hp');
 a.equal(hp.partyCount,1);a.equal(hp.storageCount,1);a.equal(hp.reviewCount,3);a.equal(q.roles.find(r=>r.id==='sleep').partyCount,1);a.equal(q.roles.find(r=>r.id==='scent').partyCount,1);a.equal(q.roles.find(r=>r.id==='substitute').partyCount,1);
 a.ok(hp.review.some(r=>r.flags.includes('Reserved for breeding')));a.ok(!('object_id' in hp.party[0]));a.equal(JSON.stringify(owned),before);
});
test('duplicate, consumed, account-only, unresolved forms and conflicting moves fail safely',()=>{
 const owned=[mon('a'),mon('a'),mon('b'),mon('c',{location:'accountPC'}),mon('d',{form_id:1}),mon('e',{species_name:'Wrong'}),mon('f',{moves:[{move_id:3,move_name:'Wrong'}]})];
 const q=D.catchingTeamReadiness(stops,I,owned,moves,{consumedIds:['b']});
 a.equal(q.excluded.duplicate,2);a.equal(q.excluded.consumed,1);a.equal(q.excluded.account,1);a.equal(q.excluded.form,1);a.equal(q.excluded.reference,1);a.equal(q.roles.find(r=>r.id==='soak').status,'not-found');
 a.equal(D.catchingTeamReadiness(stops,I,[mon('g')],[...moves,moves[0]]).roles[0].partyCount,0);
});
test('target review deduplicates species and retains conditional immunity and ability warnings',()=>{
 const q=D.catchingTeamReadiness(stops,I,[],moves);a.equal(q.reviewCount,3);
 a.ok(q.targets.find(r=>r.id===92).warnings.some(x=>x.includes('Ghost')));a.ok(q.targets.find(r=>r.id===43).warnings.some(x=>x.includes('powder')));a.ok(q.targets.find(r=>r.id===43).warnings.some(x=>x.includes('Overcoat')));a.ok(q.targets.find(r=>r.id===132).warnings.some(x=>x.includes('Transform')));
});
test('no snapshot or unknown move data never certifies readiness',()=>{
 a.equal(D.catchingTeamReadiness(stops,I,null,moves).roles[0].status,'no-snapshot');
 const q=D.catchingTeamReadiness(stops,I,[mon('a',{moves:[{move_id:1},{move_id:99}]})],moves);
 a.equal(q.roles[0].status,'review-only');a.ok(q.roles[0].review[0].flags.includes('Move data incomplete'));a.equal(q.cap,null);
});
