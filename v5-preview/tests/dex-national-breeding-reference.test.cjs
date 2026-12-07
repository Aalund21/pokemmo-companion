const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-national-summary');
test('all national species receive source-defined gender and egg groups without conflating genderless and no eggs',()=>{
 for(let id=1;id<=649;id++){
  const {gender,eggGroups}=D.breedingReference(id);
  a.ok(gender.genderless===true||gender.male+gender.female===100);
  a.ok(eggGroups.length===1||eggGroups.length===2);
  a.ok(eggGroups.every(x=>typeof x==='string'&&x.length));
 }
 a.deepEqual(D.breedingReference(1),{gender:{male:87.5,female:12.5},eggGroups:['Monster','Grass']});
 a.deepEqual(D.breedingReference(29).gender,{male:0,female:100});
 a.deepEqual(D.breedingReference(32).gender,{male:100,female:0});
 a.deepEqual(D.breedingReference(81),{gender:{genderless:true},eggGroups:['Mineral']});
 a.deepEqual(D.breedingReference(132),{gender:{genderless:true},eggGroups:['Ditto']});
 a.deepEqual(D.breedingReference(150),{gender:{genderless:true},eggGroups:['Undiscovered']});
 for(const id of [0,650,'1',null])a.equal(D.breedingReference(id),null);
});

test('normalize public and imported egg group spellings without treating unknown as Undiscovered',()=>{
 const {eggGroupName}=D;
 for(const [x,y] of [['ground','Field'],['Plant','Grass'],['water_1','Water 1'],['human-shape','Human-Like'],['no-eggs','Undiscovered'],['FIELD','Field'],['unknown',''],['none',''],[null,'']])a.equal(eggGroupName(x),y);
});
