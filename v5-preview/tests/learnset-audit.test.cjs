const test=require('node:test'),a=require('node:assert/strict'),{audit}=require('../audit-learnsets.cjs');
const move={id:3,name:'Example',type:'NORMAL',skill_damage_type:'Physical',base_pp:20,base_power:40,base_accuracy:100};
const row=(level)=>({id:3,type:'level',level});
const map=(nationalId,speciesId)=>({nationalId,speciesId});
test('audit counts distinct levels, repeats, missing identities and partial records',()=>{
 const q=audit([{id:90,moves:[row(1),row(3),row(3),{id:99,type:'EGG'},{id:3,type:'level',level:101}]},{id:91,moves:[row(7)]},{id:92,moves:[]},{id:93}],[move],[map(1,90),map(2,91),map(3,92),map(4,93)]);
 a.equal(q.mapped,4);a.equal(q.withRows,2);a.equal(q.complete,1);a.equal(q.partial,1);a.equal(q.empty,1);a.equal(q.missing,646);
 a.equal(q.rows,3);a.equal(q.duplicates,1);a.equal(q.invalidRows,1);a.equal(q.unresolvedMoves,1);a.deepEqual(q.partialNational,[1]);a.equal(q.complete+q.partial+q.empty+q.missing,649);a.deepEqual(q.byMethod,{level:3});
});
test('audit flags insufficient metadata but does not invent move data',()=>{
 const q=audit([{id:90,moves:[row(1),{id:3,type:'EGG'}]}],[{id:3,name:'Example'}],[map(1,90)]);
 a.equal(q.rows,2);a.equal(q.missingMetadata,2);a.equal(q.partial,1);a.equal(q.complete,0);a.equal(q.byMethod.EGG,1);
});
test('audit rejects ambiguous identities and invalid mappings',()=>{
 a.throws(()=>audit([{id:1},{id:1}],[],[]),/duplicate/);
 a.throws(()=>audit([], [move,move],[]),/duplicate/);
 a.throws(()=>audit([{id:90}],[],[map(1,90),map(1,90)]),/duplicate/);
 a.throws(()=>audit([{id:90}],[],[map(1,90),map(2,90)]),/reused/);
 a.throws(()=>audit([],[],[map(1,99)]),/mapping/);
 a.throws(()=>audit([],[],[map(650,1)]),/range/);
});

test('audit preserves source sentinels and rejects malformed display metadata',()=>{
 const species=[{id:90,moves:[row(1)]}],mapping=[map(1,90)];
 for(const overrides of [{base_power:0,base_accuracy:101},{base_power:1,base_accuracy:100}])
  a.equal(audit(species,[{...move,...overrides}],mapping).complete,1);
 for(const overrides of [{base_power:undefined},{base_power:-1},{base_power:1.5},{base_accuracy:undefined},{base_accuracy:-1},{base_accuracy:102},{base_accuracy:99.5},{base_pp:1.5},{base_pp:0}]){
  const q=audit(species,[{...move,...overrides}],mapping);
  a.equal(q.missingMetadata,1);a.equal(q.partial,1);a.equal(q.complete,0);
 }
});
