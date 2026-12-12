const test=require('node:test'),a=require('node:assert/strict'),R=require('../v5-route-tools.js');
const areas=['nuvema-town','route-2','castelia-city','driftveil-city','route-8'].map(x=>require('../routes/unova-'+x+'.json'));
const bianca=r=>r.trainers.find(t=>t.name==='Rival Bianca');
test('bundled PokeMMO tags cover all listed moves in five Bianca battles without an import',()=>{
 const ref=R.trainerMoveIndex(),names=new Set(areas.flatMap(r=>bianca(r).teamVariants.flatMap(v=>v.team.flatMap(s=>s.moves||[]))));
 a.equal(names.size,51);
 for(const n of names){const m=ref(n);a.match(m.color,/^#[0-9a-f]{6}$/);a.ok(m.type);a.ok(['Physical','Special','Status'].includes(m.category));a.equal(m.source,'https://mmobreeder.com/moves');}
 a.deepEqual([ref('Heat Crash').type,ref('Heat Crash').category,ref('Scald').category,ref('Work Up').category],['Fire','Physical','Special','Status']);
});
test('current local move metadata overrides fallback; conflicts and absent records are not guessed',()=>{
 const ref=R.trainerMoveIndex([{name:'Scald',type:'WATER',skill_damage_type:'SPECIAL'},{name:'Work-Up',type:'NORMAL',skill_damage_type:'Status'},
 {name:'Work Up',type:'FIRE',skill_damage_type:'Physical'},{name:'Custom',type:'javascript:',skill_damage_type:'Special'}]);
 a.equal(ref('Scald').source,null);a.equal(ref('Scald').type,'Water');
 a.deepEqual(ref('Work Up'),{type:null,category:null,color:null,source:null});
 a.equal(ref('Custom').category,'Special');a.equal(ref('Custom').color,null);
 a.deepEqual(ref('Unlisted move'),{type:null,category:null,color:null,source:null});
});
test('Bianca links retain separate exact area and trainer identities, with no alias guessing',()=>{
 const route=areas.at(-1),bi=bianca(route);
 const rows=R.trainerStoryAppearances(areas,route.id,bi.id);
 a.deepEqual(rows.map(r=>r.area),['Nuvema Town','Route 2','Castelia City','Driftveil City','Route 8']);
 a.equal(rows.filter(r=>r.current).length,1);
 a.deepEqual(R.trainerStoryAppearances(areas,route.id,'fuzzy:bianca'),[]);
 a.equal(R.trainerStoryAppearances([...areas,areas[0]],route.id,bi.id).length,4);
 a.equal(R.trainerStoryAppearances(areas,route.id,bi.id).some(r=>r.mapPin||r.available),false);
});
