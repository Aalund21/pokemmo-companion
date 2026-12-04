const test=require('node:test'),assert=require('node:assert/strict'),D=require('../v5-dex-detail.js'),R=require('../v5-reference.js');
const a={id:285,name:'Shroomish',obtainable:true,abilities:[{name:'Quick Feet',is_hidden:true},{name:'Effect Spore',is_hidden:false}],evolutions:[{id:286,name:'Breloom',type:'LEVEL',val:23}],locations:[{region_name:'Hoenn',location_name_full:'Fixture Woods',type:'Grass',season:'Spring',min_level:6,max_level:8,rarity_night:'Rare'}]};
const b={id:286,name:'Breloom',obtainable:true,abilities:[{name:'Poison Heal',is_hidden:false},{name:'Technician',is_hidden:true}],locations:[{region_name:'Sinnoh',location_name_full:'Fixture Route South',type:'Grass',min_level:26,max_level:26}]};
const c={id:195,name:'Fixture relative test',abilities:[{name:'Technician'},{name:'TECHNICIAN',is_hidden:false}],locations:[{location_name:'',region_name:'Kanto'}]};
test('exact ability lookup keeps locations and evolution-family relations distinct from ability eligibility',()=>{
 const I=R.index([a,b,c],[],[]),h=D.abilityLookup(I,286,' technician ');
 assert.equal(h.ability.slot,'hidden');assert.equal(h.guaranteesAbility,false);assert.equal(h.certifiesPair,false);
 assert.deepEqual(h.carriers.map(p=>[p.id,p.slot,p.sameLine,p.encounters.length]),[[286,'hidden',true,1],[195,'unknown',false,0]]);
 assert.equal(h.carriers[0].encounters[0].area,'Fixture Route South');
 assert.equal(D.abilityLookup(I,286,'Tech'),null);
 assert.equal(D.abilityLookup(I,285,'Technician'),null);
});
test('ordinary, unclassified and contradictory imported slots never depend on order',()=>{
 assert.deepEqual(D.abilityRows({abilities:[{name:'Ability First'},{name:'Ability Second',is_hidden:false},{name:'Ability Third',is_hidden:true}]}).map(x=>x.slot),['unknown','ordinary','hidden']);
 assert.equal(D.abilityRows(c)[0].slot,'unknown');
 assert.equal(D.abilityRows({abilities:[{name:'Pool'},{name:' pool '}]}).length,1);
});
test('encounter locations preserve conditional observations without inventing method or levels',()=>{
 const h=D.abilityLookup(R.index([a,b,c],[],[]),285,'Effect Spore');
 assert.deepEqual(h.carriers[0].encounters[0],{region:'Hoenn',area:'Fixture Woods',method:'Grass',season:'Spring',levels:[6,8],horde:null,rarities:[['Night','Rare']]});
 assert.equal(D.abilityEncounters({locations:[{location_name:'Fixture',min_level:-5,max_level:5} ]})[0].levels,null);
});
test('same-name conflicting exact ability IDs are not treated as equivalent',()=>{
 const rows=[{...b,abilities:[{id:101,name:'Technician',is_hidden:true}]},{...c,abilities:[{id:102,name:'Technician'}]}];
 assert.deepEqual(D.abilityLookup(R.index(rows,[],[]),286,'technician').carriers.map(x=>x.id),[286]);
 const ambiguous={...b,abilities:[{id:101,name:'Technician'},{id:102,name:'Technician'}]};
 assert.equal(D.abilityLookup(R.index([ambiguous],[],[]),286,'Technician'),null);
});
