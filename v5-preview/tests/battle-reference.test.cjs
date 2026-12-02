const test=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-battle-reference.js'),T=require('../v5-team-tools.js');
const species=[{id:1,name:'Gyarados'},{id:2,name:'Dragonite'}],moves=[{id:3,name:'Waterfall',type:'WATER',skill_damage_type:'Physical'}];
const input={activity:'wild',gameVersion:'build',evidence:'clip 1',note:'Observed isolated attack, unknown defender stats',confirmed:true,attackerSpecies:1,defenderSpecies:2,attackerLevel:50,defenderLevel:50,moveId:3,format:'singles',critical:'no',buildRef:'build A',attackStat:120,measurement:{width:100,before:100,after:60,tolerance:2,beforeFull:true,afterFainted:false,isolated:true,maxHP:null}};
const make=(extra={})=>A.capture({...input,...extra},species,moves,T),report=rows=>A.summarize(rows,species,moves,T);
test('optional reference envelopes keep activities, patches and builds separate',()=>{
 const a=make(),b=make({evidence:'clip 2',measurement:{...input.measurement,after:50}}),c=make({evidence:'clip 3',measurement:{...input.measurement,after:70}}),p=make({activity:'pvp',evidence:'clip 4'}),story=make({activity:'story',evidence:'clip 5'}),other=make({gameVersion:'other',evidence:'clip 6'}),build=make({buildRef:'build B',evidence:'clip 7'});
 const q=report([a,b,c,p,story,other,build]);assert.equal(q.groups.length,5);assert.equal(q.groups[0].count,3);assert.equal(q.groups[0].min,28);assert.equal(q.groups[0].max,52);assert.equal(q.groups[0].referenceReady,true);
 const related=A.related(q,input);assert.equal(related.length,4);assert.equal(related.filter(x=>x.buildMatch).length,3);assert.equal(related.find(x=>x.activity==='wild').notice.includes('not evidence'),true);assert.equal(T.storyBattleScope('wild').eligible,false);
});
test('reference samples reject false precision, conflicting evidence and censored attacks',()=>{
 const a=make(),b=make({measurement:{...input.measurement,after:50}});assert.equal(report([a,a]).duplicates.length,1);assert.equal(report([a,b]).excluded.length,2);
 assert.equal(report([make({attackStat:null,buildRef:''})]).groups[0].referenceReady,false);
 assert.equal(report([{...a,observed:{min:1,max:2}}]).excluded.length,1);
 assert.throws(()=>make({confirmed:false}));assert.throws(()=>make({measurement:{...input.measurement,after:0,afterFainted:true}}));assert.throws(()=>make({measurement:{...input.measurement,beforeFull:false}}));assert.throws(()=>make({measurement:{...input.measurement,isolated:false}}));assert.throws(()=>make({measurement:{...input.measurement,after:99}}));
});
