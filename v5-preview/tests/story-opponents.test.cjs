const test=require('node:test'),assert=require('node:assert/strict'),O=require('../v5-story-opponents.js'),R=require('../v5-battle-reference.js'),T=require('../v5-team-tools.js'),P=require('../v5-planner.js');
const route={id:'region:route',source:{revision:'rev 1'}},trainer={id:'npc:1'},battle={id:trainer.id,battleStageId:'initial',team:[{species:null,level:10},{species:'Pikachu',level:12}],teamVariants:[]},s=[{id:1,name:'Pikachu',types:['ELECTRIC']},{id:2,name:'Geodude',types:['ROCK','GROUND']}],m=[{id:1,name:'Tackle',type:'NORMAL',skill_damage_type:'Physical'}],w=O.scope(route,trainer,battle,'','build A');
const input={slot:0,speciesId:2,level:10,confirmed:true,evidence:'clip 1',note:'Observed initial story encounter',moveIds:[1]};
test('reviewed storyline slots preserve source and feed current trainer preparation',()=>{
 const a=O.capture(w,input,s,m),b=O.capture(w,{...input,slot:1,level:11,evidence:'clip 2'},s,m),q=O.roster(w,[a,b],s,m);
 assert.equal(q.rows[0].source.species,null);assert.equal(q.rows[0].effective.species,'Geodude');assert.equal(q.rows[1].sourceConflict,true);assert.equal(q.rows[0].reviewed.stats,null);
 const plan=O.planner(w,battle,[a,b],s,m,[],P,T);assert.equal(plan.counters.rows[0].speciesId,2);assert.equal(plan.counters.rows[1].level,11);
 assert.equal(O.roster(O.scope(route,trainer,battle,'','build B'),[a],s,m).stale,1);assert.equal(O.roster(O.scope({...route,source:{revision:'rev 2'}},trainer,battle,'','build A'),[a],s,m).rows[0].reviewed,null);
 assert.equal(O.roster(w,[a,a],s,m).issues.length,1);assert.equal(O.roster(w,[{...a,species:'Changed'}],s,m).issues.length,1);
});
test('starter variants, rematches and unknown source stages cannot cross-contaminate',()=>{
 const v={...battle,teamVariants:[{starter:'Water',species:['Geodude','Pikachu']},{starter:'Fire',species:['Pikachu','Geodude']}]};assert.throws(()=>O.scope(route,trainer,v,'','build A'));const a=O.scope(route,trainer,v,'Water','build A'),b=O.scope(route,trainer,v,'Fire','build A');assert.ok(O.key(a)!==O.key(b));assert.throws(()=>O.scope(route,trainer,{...battle,battleStageId:'rematch:1'},'','build A'));
 const mixed=O.scope(route,{...trainer,stageUnresolved:true},battle,'','build A');assert.equal(O.roster(mixed,[],s,m).rows[1].effective.species,null);
 assert.throws(()=>O.capture(w,{...input,stats:[30,20,20,20,20,20]},s,m));assert.throws(()=>O.capture(w,{...input,ev:[252,252,252,0,0,0],statSource:'document'},s,m));
 assert.equal(O.capture(w,{...input,stats:[30,null,20,20,20,20],statSource:'document'},s,m).stats[1],null);
});
test('story preparation retrieves exact same-version empirical matchups only',()=>{
 const a=R.capture({activity:'wild',gameVersion:'build A',evidence:'ref',note:'isolated observed loss',confirmed:true,attackerSpecies:1,defenderSpecies:2,attackerLevel:10,defenderLevel:10,moveId:1,format:'singles',critical:'no',attackStat:20,measurement:{width:100,before:100,after:60,tolerance:2,beforeFull:true,afterFainted:false,isolated:true}},s,m,T),report=R.summarize([a],s,m,T);
 const groups=O.references({speciesId:2,level:10},{speciesId:1,level:10,attackStat:20},{id:1},report,'build A',R);assert.equal(groups.length,1);assert.equal(groups[0].activity,'wild');assert.equal(groups[0].buildMatch,false);assert.equal(O.references({speciesId:2,level:10},{speciesId:1,level:10},{id:1},report,'build B',R).length,0);
});

test('reject sparse opponent evidence and oversized starter-specific teams',()=>{
 const stats=[30,,20,20,20,20],iv=[31,,31,31,31,31],ev=[0,,0,0,0,0];
 for(const [field,vector] of Object.entries({stats,iv,ev})) assert.throws(()=>O.capture(w,{...input,[field]:vector,statSource:'document'},s,m),/Invalid six-stat vector/);
 assert.throws(()=>O.capture(w,{...input,moveIds:Array(1)},s,m),/observed move IDs/);
 assert.deepEqual(O.capture(w,{...input,stats:[30,null,20,20,20,20],statSource:'document'},s,m).stats,[30,null,20,20,20,20]);
 const variant={...battle,teamVariants:[{starter:'Water',team:Array.from({length:7},()=>({species:'Pikachu',level:12}))}]};
 assert.throws(()=>O.scope(route,trainer,variant,'Water','build A'),/Unsupported starter variant roster size/);
});
