const test=require('node:test');const A=require('../v5-team-tools.js');
function tests(A){let s=[{id:1,name:'A',types:['POISON','FLYING'],tiers:['Never Used'],egg_groups:['flying'],abilities:[{id:1}],locations:[{region_name:'Kanto'}],moves:[{id:1,type:'level'},{id:2,type:'TM??'}],stats:{speed:90},obtainable:true},{id:2,name:'B',types:['GROUND','GROUND'],moves:[{id:3}],stats:{speed:10},obtainable:false},{id:3,name:'C',types:['NORMAL'],moves:[],stats:{speed:50}}],m=[{id:1,name:'Wing',type:'FLYING',skill_damage_type:'Physical',base_power:60},{id:2,name:'Buff',type:'NORMAL',skill_damage_type:'Status',base_power:0},{id:3,name:'Earth',type:'GROUND',skill_damage_type:'Physical',base_power:100}],ok=x=>{if(!x)throw Error('Assertion failed')};
ok(A.search(s).length===3);ok(A.search(s,{obtainable:'no'}).length===2);ok(A.search(s,{type:'FLYING',ability:'1',tier:'Never Used',region:'Kanto',moveId:'1',method:'level'}).length===1);ok(A.search(s,{defend:'ELECTRIC',response:'immune'})[0].id===2);ok(A.search(s,{stat:'speed',min:50,sort:'stat'}).map(p=>p.id).join(',')==='1,3');ok(A.search(s,{owned:'yes'},[{species_id:2}])[0].id===2);
let r=A.coverage([{speciesId:1,moveIds:[1,2,3]},{speciesId:2,moveIds:[3]},{speciesId:99,moveIds:[]}],s,m);let e=r.defense.find(x=>x.type==='ELECTRIC');ok(e.weak===1&&e.immune===1&&e.unknown===1);ok(r.members[0].warnings.length===1);ok(r.members[0].attackTypes.join(',')==='FLYING');ok(r.attack.find(x=>x.type==='STEEL').superEffective.join(',')==='2');ok(!r.gaps.includes('ELECTRIC'));ok(A.coverage([],s,m).members.length===0);return 12}
test('species filters and team coverage with missing/illegal moves',()=>tests(A));

test('dual-type coverage and candidate move limits respect actual combinations and filters',()=>{const s=[{id:1,name:'Flame',types:['FIRE'],moves:[{id:1}],obtainable:true},{id:2,name:'Water Rock',types:['WATER','ROCK'],moves:[{id:2}],obtainable:true},{id:3,name:'Grass',types:['GRASS'],moves:[{id:3}],obtainable:true}],m=[{id:1,name:'Flame',type:'FIRE',skill_damage_type:'Special',base_power:90},{id:2,name:'Water',type:'WATER',skill_damage_type:'Special',base_power:90},{id:3,name:'Leaf',type:'GRASS',skill_damage_type:'Special',base_power:90}],slots=[{speciesId:1,moveIds:[1]}],r=A.opponentCoverage(slots,s,m),x=r.rows.find(x=>x.types.join('/')==='ROCK/WATER');if(!x||x.hits[0].best!==.25||x.neutralOrBetter.length)throw Error('Dual-type calculation incorrect');const c=A.teammateCandidates(slots,s,m,{ownedIds:[3]});if(c.considered!==1||c.rows[0].id!==3||!c.rows[0].patches.includes('WATER')||c.rows[0].moveIds.length>4)throw Error('Candidate search incorrect');});

test('trainer preparation respects starter variants, unknown opponents and legal selected moves',()=>{
 const assert=require('node:assert/strict'),A=require('../v5-team-tools.js'),species=[{id:1,name:'Water',types:['WATER'],moves:[{id:5}]},{id:2,name:'Fire',types:['FIRE'],moves:[]},{id:3,name:'Grass',types:['GRASS'],moves:[]}],moves=[{id:5,name:'Water move',type:'WATER',skill_damage_type:'Special',base_power:50},{id:6,name:'Fire move',type:'FIRE',skill_damage_type:'Special',base_power:50}],slots=[{speciesId:1,moveIds:[5,6]}],trainer={team:[{species:null,level:10},{species:null,level:9}],teamVariants:[{starter:'Grass',species:['Fire','Unknown']},{starter:'Fire',species:['Grass','Unknown']}]};
 let r=A.trainerPreparation(trainer,'',slots,species,moves);assert.equal(r.requiresStarter,true);assert.equal(r.unknown,2);
 r=A.trainerPreparation(trainer,'Grass',slots,species,moves);assert.equal(r.known,1);assert.equal(r.rows[0].members[0].bestHit,2);assert.equal(r.rows[0].members[0].incoming,.5);assert.equal(r.rows[1].status,'Species missing from local export');
 r=A.trainerPreparation(trainer,'Fire',slots,species,moves);assert.equal(r.rows[0].members[0].bestHit,.5);assert.equal(r.rows[0].members[0].incoming,2);
 assert.throws(()=>A.trainerPreparation(trainer,'Other',slots,species,moves));
 assert.equal(A.trainerPreparation({team:[{species:'Fire',level:5}]},'',[],species,moves).teamSize,0);
});

test('owned party swaps use individual learned moves, cap, storage and reservation exclusions',()=>{
 const assert=require('node:assert/strict'),s=[{id:1,name:'Fire',types:['FIRE'],moves:[{id:1}]},{id:2,name:'Grass',types:['GRASS'],moves:[{id:2}]},{id:3,name:'Water',types:['WATER'],moves:[{id:3}]}],m=[{id:1,name:'Flame',type:'FIRE',skill_damage_type:'Special',base_power:90},{id:2,name:'Leaf',type:'GRASS',skill_damage_type:'Special',base_power:90},{id:3,name:'Water',type:'WATER',skill_damage_type:'Special',base_power:90}];
 const p=(id,species_id,location,level,move_id)=>({object_id:id,species_id,species_name:s[species_id-1].name,location,level,form_id:0,moves:[{move_id}]});
 const roster=[p('a',1,'party',20,1),p('b',2,'pc',22,2),p('c',3,'pc',31,3),p('d',3,'accountPC',21,3),p('e',3,'pc',10,3),p('f',2,'pc',20,99),{...p('g',2,'pc',20,2),locations:['pc','party']}];
 const q=A.ownedPartySwaps(roster,s,m,{cap:30,consumedIds:['e'],reservedIds:['d'],protectedIds:['b']});
 assert.equal(q.party.length,2);assert.equal(q.considered,2);assert.equal(q.excluded.cap,1);assert.equal(q.excluded.consumed,1);assert.equal(q.excluded.reserved,1);
 assert.equal(q.rows.find(x=>x.candidate.id==='b').candidate.protected,true);assert.deepEqual(q.rows.find(x=>x.candidate.id==='f').candidate.attackTypes,[]);assert.equal(q.rows.find(x=>x.candidate.id==='f').candidate.unknownMoves,true);
 assert.equal(A.ownedPartySwaps(roster,s,m,{cap:30,slot:0}).rows.every(x=>x.slot===0),true);
 const above=A.ownedPartySwaps([p('a',1,'party',31,1),p('b',2,'pc',20,2)],s,m,{cap:30});
 assert.equal(above.base.above,1);assert.equal(above.rows[0].after.above,0);assert.equal(above.rows[0].outgoing.id,'a');
 assert.throws(()=>A.ownedPartySwaps(roster,s,m,{cap:0}));
});

test('owned trainer counters use actual move and stat snapshots; damage is opt-in and unknown variants stay unresolved',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),stats={hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80},s=[{id:1,name:'Water',types:['WATER'],stats},{id:2,name:'Fire',types:['FIRE'],stats}],m=[{id:1,name:'Water attack',type:'WATER',skill_damage_type:'Special',base_power:80,base_accuracy:100}];
 const p=(id,level)=>({object_id:id,species_id:1,species_name:'Water',form_id:0,level,location:'party',iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:1}]});
 const trainer={team:[{species:'Fire',level:20},{species:'Missing',level:20}]},records=[p('a',18),p('b',31),p('c',18),p('d',18)];
 const q=A.ownedTrainerCounters(trainer,'',records,s,m,P,{cap:25,consumedIds:['c'],reservedIds:['d']});
 assert.equal(q.considered,1);assert.equal(q.excluded.cap,1);assert.equal(q.excluded.consumed,1);assert.equal(q.excluded.reserved,1);assert.equal(q.rows[0].candidates[0].best.type,2);assert.equal(q.rows[0].candidates[0].best.current,null);assert.equal(q.rows[1].candidates.length,0);
 const z=A.ownedTrainerCounters(trainer,'',records,s,m,P,{cap:25,scenario:true}),a=z.rows[0].candidates.find(x=>x.id==='a');assert.ok(a.best.current.min>0);assert.ok(a.best.atCap.min>=a.best.current.min);assert.equal(a.incoming,.5);
 const v=A.ownedTrainerCounters({...trainer,teamVariants:[{starter:'Grass',species:['Fire','Fire']}]},'',records,s,m,P,{cap:25,scenario:true});assert.equal(v.requiresStarter,true);assert.equal(v.rows[0].candidates.length,0);
});

test('whole roster team suggestions cover multiple opponents with distinct individuals and expose unresolved gaps',()=>{
 const assert=require('node:assert/strict'),candidate=(id,type,inParty=true,incoming=1)=>({id,name:id,level:20,inParty,types:['WATER'],incoming,best:{id:1,name:'Move',type},hits:[{id:1}]}),row=(name,candidates)=>({name,level:20,status:'Reference type matchup',candidates});
 const review={cap:25,rows:[row('First',[candidate('a',2),candidate('b',1,false)]),row('Second',[candidate('a',1),candidate('b',2,false)]),{name:'Unknown',status:'Species missing from local export',candidates:[]}]};
 const q=A.suggestCounterTeam(review,{size:2});assert.equal(q.members.length,2);assert.equal(q.superEffective,2);assert.equal(q.unresolved,1);assert.equal(new Set(q.members.map(x=>x.id)).size,2);assert.equal(q.rows[2].status,'Opponent unresolved');
 const only=A.suggestCounterTeam(review,{size:6,partyOnly:true});assert.equal(only.members.length,1);assert.equal(only.superEffective,1);assert.equal(only.neutralOrBetter,2);
 const limited=A.suggestCounterTeam(review,{size:1});assert.equal(limited.members.length,1);assert.equal(limited.members[0].id,'a');assert.equal(limited.neutralOrBetter,2);
 assert.equal(A.suggestCounterTeam({rows:[row('Immune',[candidate('c',0)])]}).members.length,0);
 assert.throws(()=>A.suggestCounterTeam(review,{size:7}));
});

test('league runs require one shared team, retain missing battles and reset attempt wins on loss',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),stats={hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80},species=[{id:1,name:'Water',types:['WATER'],stats},{id:2,name:'Fire',types:['FIRE'],stats},{id:3,name:'Grass',types:['GRASS'],stats}],moves=[{id:1,name:'Water attack',type:'WATER',skill_damage_type:'Special',base_power:80},{id:2,name:'Fire attack',type:'FIRE',skill_damage_type:'Special',base_power:80}];
 const records=[{object_id:'a',species_id:1,species_name:'Water',form_id:0,level:20,location:'party',iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:1}]},{object_id:'b',species_id:2,species_name:'Fire',form_id:0,level:20,location:'pc',iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:2}]}];
 const stages=[{id:'first',name:'First',trainer:{team:[{species:'Fire',level:20}]}},{id:'second',name:'Second',trainer:{team:[{species:'Grass',level:20}]}},{id:'third',name:'Missing',trainer:null}];
 const q=A.leagueTeam(stages,'',records,species,moves,P,{cap:25});assert.equal(q.members.length,2);assert.equal(q.battles.length,3);assert.equal(q.battles[2].unresolved,1);assert.equal(q.superEffective,2);assert.equal(q.load.reduce((n,x)=>n+x.primary,0),2);
 let attempt=A.leagueAttempt(stages);assert.throws(()=>A.leagueAttempt(stages,attempt,'second'));attempt=A.leagueAttempt(stages,attempt,'first');assert.equal(attempt.next,'second');attempt=A.leagueAttempt(stages,attempt,'restart');assert.deepEqual(attempt.won,[]);assert.equal(attempt.next,'first');assert.equal(attempt.restarts,1);
 const u=A.leagueStages([],'Unova');assert.equal(u.stages.length,4);assert.equal(u.followup.length,2);assert.equal(u.followup[0].trainer,null);assert.equal(A.leagueStages([],'Hoenn').stages.length,5);
 const many=Array.from({length:30},(_,i)=>({name:'Unknown '+i,status:'Unknown',candidates:[]}));assert.equal(A.suggestCounterTeam({rows:many}).unresolved,30);
});

test('league PP budgeting distinguishes cumulative usage, recovery, actual remaining PP and unassigned opponents',()=>{
 const assert=require('node:assert/strict'),option={id:'owned-a',name:'A',move:{id:5,name:'Hit',type:2}},o={name:'Enemy',options:[option],status:'Super-effective known move'},team={battles:[{name:'First',rows:[o,o]},{name:'Second',rows:[o,o,o,{name:'Missing',options:[],status:'Opponent unresolved'}]}]},moves=[{id:5,base_pp:8}];
 const q=A.leaguePPBudget(team,moves);assert.equal(q.rows[0].total,10);assert.equal(q.rows[0].short,2);assert.equal(q.unassigned.length,1);
 const f=A.leaguePPBudget(team,moves,{recovery:'full'});assert.equal(f.rows[0].needed,6);assert.equal(f.rows[0].short,0);
 const z=A.leaguePPBudget(team,moves,{startStage:1,overrides:{[JSON.stringify(['owned-a',5])]:3}});assert.equal(z.rows[0].needed,6);assert.equal(z.rows[0].short,3);
 assert.equal(A.leaguePPBudget(team,[]).rows[0].short,null);assert.throws(()=>A.leaguePPBudget(team,moves,{usesPerOpponent:0}));
 const h=A.leagueStages([],'Hoenn');assert.equal(h.stages.filter(x=>x.trainer).length,5);assert.equal(h.stages.reduce((n,x)=>n+x.trainer.team.length,0),26);assert.equal(h.stages[4].trainer.team[0].species,'Milotic');
});

test('league HP scenario accounts for cumulative damage, between-battle healing and manual HP',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),species=[{id:1,stats:{hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80}}],records=[{object_id:'a',species_id:1,level:50,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy'}];
 const o={name:'Enemy',options:[{id:'a',move:{type:2}}]},team={members:[{id:'a',name:'A'}],battles:[{name:'First',rows:[o,o]},{name:'Second',rows:[o,o]},{name:'Third',rows:[o]}]};
 const q=A.leagueHPBudget(team,records,species,P,{damagePercent:25});assert.equal(q.risk,1);assert.equal(q.rows[0].maxHP,150);assert.equal(q.rows[0].stages[1].after,0);
 const f=A.leagueHPBudget(team,records,species,P,{damagePercent:25,recovery:'full'});assert.equal(f.risk,0);assert.equal(f.rows[0].stages[0].next,150);
 const z=A.leagueHPBudget(team,records,species,P,{damagePercent:25,recovery:'items',allowItemRecovery:true,healAmount:50,healStock:2});assert.equal(z.needed,4);assert.equal(z.shortfall,2);assert.equal(z.risk,0);
 const low=A.leagueHPBudget(team,records,species,P,{damagePercent:25,recovery:'full',startStage:1,currentHP:{a:10}});assert.equal(low.risk,1);assert.equal(low.rows[0].stages[0].before,10);assert.equal(low.rows[0].stages[0].next,150);
 assert.equal(A.leagueHPBudget(team,[],species,P).unknown,1);assert.throws(()=>A.leagueHPBudget(team,records,species,P,{currentHP:{a:151}}));
});

test('league resource route changes moves or counters on low HP/PP and stops before unearned recovery',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),species=[{id:1,stats:{hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80}}],records=['a','b'].map(object_id=>({object_id,species_id:1,level:50,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:1},{move_id:2}]})),moves=[{id:1,base_pp:2},{id:2,base_pp:4}],members=[{id:'a',name:'A'},{id:'b',name:'B'}];
 const hit={id:1,name:'Strong',type:2},other={id:2,name:'Other',type:1},o={name:'Enemy',options:[{id:'a',incoming:1,move:hit,hits:[hit,other]},{id:'b',incoming:1,move:hit,hits:[hit]}]};
 const team={members,battles:[{id:'1',name:'First',rows:[o,o]},{id:'2',name:'Second',rows:[o,o]}]};
 const q=A.leagueResourceRoute(team,records,species,moves,P,{damagePercent:10,uses:2});
 assert.equal(q.complete,true);assert.equal(q.alternates,3);assert.equal(q.stages[0].actions[1].id,'b');assert.equal(q.stages[1].actions[0].moveId,2);
 const low=A.leagueResourceRoute(team,records,species,moves,P,{damagePercent:10,currentHP:{a:0,b:0},recovery:'full'});
 assert.equal(low.complete,false);assert.equal(low.stages.length,1);assert.equal(low.stages[0].recovered.length,0);assert.equal(low.stages[0].end[0].hp,0);
 const healed=A.leagueResourceRoute(team,records,species,moves,P,{damagePercent:20,recovery:'items',healAmount:50,healStock:1});
 assert.equal(healed.heals,1);assert.equal(healed.stages[0].recovered[0].kind,'Healing');
 const revived=A.leagueResourceRoute({...team,battles:[{id:'0',name:'Empty',rows:[]},...team.battles]},records,species,moves,P,{damagePercent:10,currentHP:{a:0},recovery:'items',revivePercent:50,reviveStock:1});
 assert.equal(revived.revives,1);assert.equal(revived.stages[0].end[0].hp,75);
 assert.throws(()=>A.leagueResourceRoute(team,records,species,moves,P,{currentPP:{[JSON.stringify(['a',1])]:65}}));
});

test('league roster lock preserves identities after reimport, rejects missing or ineligible members and expires on restart',()=>{
 const P=require('../v5-planner.js'),assert=require('node:assert/strict');
 const species=[{id:1,name:'Water',types:['WATER']},{id:2,name:'Fire',types:['FIRE']}],moves=[{id:1,name:'Water hit',type:'WATER',skill_damage_type:'Special',base_power:80}];
 const mon=(id,level)=>({object_id:id,species_id:1,species_name:'Water',form_id:0,level,location:'party',moves:[{move_id:1}]});
 const stages=[{id:'a',name:'First',trainer:{team:[{species:'Fire',level:20}]}},{id:'b',name:'Second',trainer:{team:[{species:'Fire',level:20}]}}];
 const initial=[mon('old',20)],attempt=A.leagueAttempt(stages),team=A.leagueTeam(stages,'',initial,species,moves,P,{cap:30}),lock=A.leagueRosterLock(attempt,team);
 assert.deepEqual(lock.ids,['old']);
 const updated=[mon('new',25),mon('old',21)];
 const locked=A.leagueTeam(stages,'',updated,species,moves,P,{cap:30,fixedIds:lock.ids});
 assert.deepEqual(locked.members.map(x=>x.id),['old']);assert.equal(locked.members[0].level,21);assert.equal(locked.neutralOrBetter,2);
 const won=A.leagueAttempt(stages,attempt,'a');assert.deepEqual(A.leagueRosterLock(won,null,lock),lock);
 assert.throws(()=>A.leagueTeam(stages,'',[mon('new',25)],species,moves,P,{cap:30,fixedIds:lock.ids}));
 assert.throws(()=>A.leagueTeam(stages,'',[mon('old',31)],species,moves,P,{cap:30,fixedIds:lock.ids}));
 assert.throws(()=>A.leagueTeam(stages,'',updated,species,moves,P,{cap:30,consumedIds:['old'],fixedIds:lock.ids}));
 assert.throws(()=>A.leagueTeam(stages,'',updated,species,moves,P,{cap:30,fixedIds:['old','old']}));
 assert.throws(()=>A.leagueRosterLock(A.leagueAttempt(stages,won,'restart'),null,lock));
 const powerless=A.leagueTeam(stages,'',[{...mon('old',21),moves:[]}],species,moves,P,{cap:30,fixedIds:lock.ids});
 assert.equal(powerless.members.length,1);assert.equal(powerless.neutralOrBetter,0);
});

test('league finite PP items restore known capacity only between completed battles and respect remaining stock',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),species=[{id:1,stats:{hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80}}],records=[{object_id:'a',species_id:1,level:50,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:1}]}],moves=[{id:1,base_pp:2}],members=[{id:'a',name:'A'}],hit={id:1,name:'Hit',type:2},o={name:'Enemy',options:[{id:'a',incoming:1,move:hit,hits:[hit]}]},team={members,battles:[{id:'1',name:'First',rows:[o]},{id:'2',name:'Second',rows:[o]},{id:'3',name:'Third',rows:[o]}]},key=JSON.stringify(['a',1]);
 const opts={damagePercent:0,uses:2,recovery:'items',ppAmount:10,ppStock:2};
 const q=A.leagueResourceRoute(team,records,species,moves,P,opts);assert.equal(q.complete,true);assert.equal(q.ppItems,2);assert.equal(q.ppRemaining,0);assert.equal(q.stages[0].end[0].pp[0][1],2);assert.equal(q.stages[2].recovered.length,0);
 const scarce=A.leagueResourceRoute(team,records,species,moves,P,{...opts,ppStock:1});assert.equal(scarce.complete,false);assert.equal(scarce.ppItems,1);assert.equal(scarce.stages[2].incomplete,true);
 const blocked=A.leagueResourceRoute(team,records,species,moves,P,{...opts,currentPP:{[key]:0}});assert.equal(blocked.stages.length,1);assert.equal(blocked.ppItems,0);assert.equal(blocked.stages[0].recovered.length,0);
 const max=A.leagueResourceRoute(team,records,species,moves,P,{...opts,maximumPP:{[key]:4},currentPP:{[key]:2}});assert.equal(max.complete,true);
 const unknown=A.leagueResourceRoute(team,records,species,[],P,{...opts,currentPP:{[key]:2}});assert.equal(unknown.complete,false);assert.equal(unknown.ppItems,0);
 const noStock=A.leagueResourceRoute(team,records,species,moves,P,{...opts,ppStock:null});assert.equal(noStock.complete,false);assert.equal(noStock.ppItems,0);
 const full=A.leagueResourceRoute(team,records,species,moves,P,{...opts,recovery:'full'});assert.equal(full.ppItems,0);assert.equal(full.complete,true);
 assert.throws(()=>A.leagueResourceRoute(team,records,species,moves,P,{...opts,maximumPP:{[key]:4},currentPP:{[key]:5}}));
 assert.throws(()=>A.leagueResourceRoute(team,records,species,moves,P,{...opts,ppAmount:0}));
});

test('league full recovery budget distinguishes actual first-battle PP from later maximum',()=>{
 const assert=require('node:assert/strict'),key=JSON.stringify(['a',1]),o={name:'Enemy',options:[{id:'a',name:'A',move:{id:1,name:'Hit',type:2}}]},team={battles:[{name:'First',rows:[o]},{name:'Second',rows:[o,o,o]}]},moves=[{id:1,base_pp:5}];
 const q=A.leaguePPBudget(team,moves,{recovery:'full',overrides:{[key]:2},maximumPP:{[key]:6}});assert.equal(q.rows[0].short,0);assert.equal(q.rows[0].maximum,6);
 assert.equal(A.leaguePPBudget(team,moves,{recovery:'full',overrides:{[key]:1},maximumPP:{[key]:6}}).rows[0].short,1);
 assert.equal(A.leaguePPBudget(team,moves,{recovery:'full',overrides:{[key]:2}}).rows[0].short,1);
 assert.equal(A.leaguePPBudget(team,moves,{recovery:'full',startStage:1,overrides:{[key]:2},maximumPP:{[key]:6}}).rows[0].short,4);
 assert.throws(()=>A.leaguePPBudget(team,moves,{maximumPP:{[key]:4}}));
});

test('mixed PP recovery applies all-move items once per individual and tracks separate finite stocks',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),species=[{id:1,stats:{hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80}}],records=[{object_id:'a',species_id:1,level:50,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:1},{move_id:2}]}],moves=[{id:1,base_pp:2},{id:2,base_pp:2}],members=[{id:'a',name:'A'}];
 const opponent=id=>({name:'Enemy '+id,options:[{id:'a',incoming:1,move:{id,name:'Hit '+id,type:2}}]}),rows=[opponent(1),opponent(2)],team={members,battles:[{id:'1',name:'First',rows},{id:'2',name:'Second',rows},{id:'3',name:'Third',rows}]};
 const items=[{name:'All moves',scope:'all',amount:null,stock:1},{name:'Single move',scope:'single',amount:2,stock:2}],opts={damagePercent:0,uses:2,recovery:'items',ppInventory:items,ppAmount:64,ppStock:999};
 const q=A.leagueResourceRoute(team,records,species,moves,P,opts);assert.equal(q.complete,true);assert.equal(q.ppItems,3);assert.equal(q.ppRemaining,0);assert.equal(q.stages[0].recovered[0].changes.length,2);assert.equal(q.stages[0].recovered[0].item,'All moves');assert.deepEqual(q.ppInventory.map(x=>x.used),[1,2]);assert.equal(items[0].stock,1);
 const scarce=A.leagueResourceRoute(team,records,species,moves,P,{...opts,ppInventory:[items[0]]});assert.equal(scarce.complete,false);assert.equal(scarce.ppItems,1);
 const empty=A.leagueResourceRoute(team,records,species,moves,P,{...opts,ppInventory:[]});assert.equal(empty.complete,false);assert.equal(empty.ppItems,0);
 const blocked=A.leagueResourceRoute(team,records,species,moves,P,{...opts,currentPP:{[JSON.stringify(['a',1])]:0}});assert.equal(blocked.ppItems,0);assert.equal(blocked.stages.length,1);
 const full=A.leagueResourceRoute(team,records,species,moves,P,{...opts,recovery:'full'});assert.equal(full.ppItems,0);assert.equal(full.ppRemaining,3);
 assert.throws(()=>A.leaguePPInventory([items[0],{...items[0],name:'all MOVES'}]));assert.throws(()=>A.leaguePPInventory([{...items[0],amount:0}]));assert.throws(()=>A.leaguePPInventory([{...items[0],stock:null}]));assert.throws(()=>A.leaguePPInventory(Array(9).fill(items[0])));
});

test('mixed HP inventory distinguishes healing from revival, respects stock, and replaces legacy resources',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),species=[{id:1,stats:{hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80}}],records=[{object_id:'a',species_id:1,level:50,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:1}]}],moves=[{id:1,base_pp:40}],members=[{id:'a',name:'A'}],o={name:'Enemy',options:[{id:'a',incoming:1,move:{id:1,name:'Hit',type:2}}]},team={members,battles:[{id:'0',name:'Empty',rows:[]},{id:'1',name:'First',rows:[o,o]},{id:'2',name:'Second',rows:[o,o]}]};
 const items=[{name:'Revival',kind:'revive',effect:'percent',amount:50,stock:1},{name:'Healing',kind:'heal',effect:'fixed',amount:50,stock:2}],opts={damagePercent:25,uses:1,recovery:'items',hpInventory:items,currentHP:{a:0},healAmount:999,healStock:999,revivePercent:100,reviveStock:999};
 const q=A.leagueResourceRoute(team,records,species,moves,P,opts);
 assert.equal(q.complete,true);assert.equal(q.revives,1);assert.equal(q.heals,2);assert.equal(q.stages[0].recovered[0].kind,'Revival');assert.equal(q.stages[0].recovered[0].after,75);assert.equal(q.stages[0].end[0].hp,125);assert.equal(q.stages[1].end[0].hp,99);assert.equal(q.hpInventory[1].remaining,0);assert.equal(items[1].stock,2);assert.equal(q.stages[2].recovered.length,0);
 const noRevive=A.leagueResourceRoute(team,records,species,moves,P,{...opts,hpInventory:[items[1]]});assert.equal(noRevive.complete,false);assert.equal(noRevive.heals,0);assert.equal(noRevive.revives,0);
 const empty=A.leagueResourceRoute(team,records,species,moves,P,{...opts,hpInventory:[]});assert.equal(empty.complete,false);assert.equal(empty.heals,0);
 const full=A.leagueResourceRoute(team,records,species,moves,P,{...opts,recovery:'full'});assert.equal(full.complete,true);assert.equal(full.revives,0);assert.equal(full.heals,0);
 const blocked=A.leagueResourceRoute({...team,battles:team.battles.slice(1)},records,species,moves,P,opts);assert.equal(blocked.complete,false);assert.equal(blocked.heals,0);assert.equal(blocked.revives,0);
 const strong=A.leagueResourceRoute(team,records,species,moves,P,{...opts,hpInventory:[{name:'Full revive',kind:'revive',effect:'full',amount:null,stock:1},{name:'Percent heal',kind:'heal',effect:'percent',amount:50,stock:1}]});assert.equal(strong.complete,true);assert.equal(strong.stages[0].end[0].hp,150);
 assert.throws(()=>A.leagueHPInventory([{...items[0],amount:101}]));assert.throws(()=>A.leagueHPInventory([{...items[1],stock:null}]));assert.throws(()=>A.leagueHPInventory([items[0],{...items[0],name:'REVIVAL'}]));
 assert.throws(()=>A.leagueResourceRoute(team,records,species,moves,P,{...opts,ppInventory:[{name:'Healing',scope:'single',amount:1,stock:1}]}));
});

test('league major status recovery uses confirmed cures, combined items, and explicit initial access',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),species=[{id:1,stats:{hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80}}],records=[{object_id:'a',species_id:1,level:50,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:1}]}],moves=[{id:1,base_pp:40}],members=[{id:'a',name:'A'}],o={name:'Enemy',options:[{id:'a',incoming:1,move:{id:1,name:'Hit',type:2}}]},team={members,battles:[{id:'1',name:'First',rows:[o,o]},{id:'2',name:'Second',rows:[o]}]};
 const combined={name:'Combined',kind:'heal',effect:'full',amount:null,cure:'all',stock:1},cure={name:'Poison cure',kind:'status',effect:'none',amount:null,cure:'poison',stock:1},opts={damagePercent:25,uses:1,recovery:'items',currentHP:{a:50},currentStatus:{a:'toxic'},hpInventory:[combined],allowInitialRecovery:true};
 const q=A.leagueResourceRoute(team,records,species,moves,P,opts);
 assert.equal(q.complete,true);assert.equal(q.initialRecovery.length,1);assert.equal(q.initialRecovery[0].after,150);assert.equal(q.initialRecovery[0].statusAfter,'clear');assert.equal(q.heals,1);assert.equal(q.statusCures,1);assert.equal(q.statusItems,0);assert.equal(q.hpInventory[0].remaining,0);
 const blocked=A.leagueResourceRoute(team,records,species,moves,P,{...opts,allowInitialRecovery:false});assert.equal(blocked.complete,false);assert.equal(blocked.heals,0);assert.equal(blocked.statusCures,0);
 const pure=A.leagueResourceRoute(team,records,species,moves,P,{...opts,currentHP:{a:150},hpInventory:[cure]});assert.equal(pure.complete,true);assert.equal(pure.statusItems,1);assert.equal(pure.initialRecovery[0].after,150);assert.equal(pure.initialRecovery[0].statusAfter,'clear');
 const wrong=A.leagueResourceRoute(team,records,species,moves,P,{...opts,currentStatus:{a:'sleep'},hpInventory:[cure]});assert.equal(wrong.complete,false);assert.equal(wrong.statusItems,0);
 const unknown=A.leagueResourceRoute(team,records,species,moves,P,{damagePercent:0});assert.equal(unknown.complete,true);assert.deepEqual(unknown.unknownStatuses,['a']);
 const wait={...team,battles:[{id:'0',name:'Empty',rows:[]},...team.battles]};
 const full=A.leagueResourceRoute(wait,records,species,moves,P,{...opts,recovery:'full',fullStatusRecovery:true});assert.equal(full.complete,true);assert.equal(full.statusCures,1);assert.equal(full.heals,0);
 const noClear=A.leagueResourceRoute(wait,records,species,moves,P,{...opts,recovery:'full'});assert.equal(noClear.complete,false);assert.equal(noClear.statusCures,0);
 assert.throws(()=>A.leagueHPInventory([{...cure,cure:'none'}]));assert.throws(()=>A.leagueHPInventory([{...cure,effect:'full'}]));assert.throws(()=>A.leagueHPInventory([{...combined,kind:'revive'}]));assert.throws(()=>A.leagueResourceRoute(team,records,species,moves,P,{currentStatus:{a:'invalid'}}));
});

test('manual league checkpoints preserve unknown and zero observations and reject stale stages, locks and inventory definitions',()=>{
 const assert=require('node:assert/strict'),stages=[{id:'a'},{id:'b'}],attempt=A.leagueAttempt(stages),lock=A.leagueRosterLock(attempt,{members:[{id:'mon'}]}),key=JSON.stringify(['mon',5]);
 const context={members:[{id:'mon',level:50,species:1,form:0,maxHP:150,moves:[{id:5,base:10}]}],mixedPP:true,mixedHP:true,ppItems:[{name:'Ether',scope:'single',amount:10}],hpItems:[{name:'Potion',kind:'heal',effect:'fixed',amount:20}]};
 const values={hp:{mon:0},pp:{[key]:0},maximumPP:{[key]:12},status:{mon:'burn'},supplies:{s0:0},ppStock:[{name:'Ether',stock:2}],hpStock:[{name:'Potion',stock:null}],recordedAt:'2026-12-02T12:00:00.000Z'};
 const snap=A.leagueCheckpoint(attempt,lock,context,values);assert.equal(snap.hp.mon,0);assert.equal(snap.pp[key],0);assert.equal(snap.maximumPP[key],12);assert.equal(snap.supplies.s1,null);assert.equal(snap.hpStock[0].stock,null);assert.equal(snap.status.mon,'burn');
 const restored=A.leagueCheckpointRestore(attempt,lock,context,JSON.parse(JSON.stringify(snap)));assert.deepEqual(restored,snap);
 const unknown=A.leagueCheckpoint(attempt,lock,context,{recordedAt:values.recordedAt});assert.equal(unknown.hp.mon,null);assert.equal(unknown.pp[key],null);assert.equal(unknown.status.mon,'unknown');
 const won=A.leagueAttempt(stages,attempt,'a');assert.throws(()=>A.leagueCheckpointRestore(won,lock,context,snap));
 assert.throws(()=>A.leagueCheckpointRestore(A.leagueAttempt(stages,attempt,'restart'),lock,context,snap));
 assert.throws(()=>A.leagueCheckpointRestore(attempt,lock,{...context,members:[{...context.members[0],level:51}]},snap));
 assert.throws(()=>A.leagueCheckpointRestore(attempt,lock,{...context,ppItems:[{...context.ppItems[0],amount:20}]},snap));
 assert.throws(()=>A.leagueCheckpoint(attempt,lock,context,{...values,hp:{mon:151}}));
 assert.throws(()=>A.leagueCheckpoint(attempt,lock,context,{...values,pp:{[key]:13}}));
 assert.throws(()=>A.leagueCheckpoint(attempt,lock,context,{...values,maximumPP:{[key]:9}}));
 const history=A.leagueCheckpointHistory([snap],unknown);assert.equal(history.length,1);assert.equal(history[0].hp.mon,null);
 const next=A.leagueCheckpoint(won,lock,context,values);assert.equal(A.leagueCheckpointHistory(history,next).length,2);
 let many=[];for(let i=0;i<30;i++){const a={...attempt,restarts:i},l={...lock,restarts:i};many=A.leagueCheckpointHistory(many,A.leagueCheckpoint(a,l,context,values))}assert.equal(many.length,24);assert.equal(many[0].restarts,6);
});

test('league held-item review uses actual moves, saved goals, and distinct equipment quantities',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),species=[{id:1,types:['WATER'],abilities:[]}],moves=[{id:1,name:'Hit',skill_damage_type:'Physical',base_power:60}],items=[{id:1,name:'Choice Band'},{id:2,name:'Expert Belt'},{id:3,name:'Leftovers'}];
 const records=[{object_id:'a',species_id:1,held_item_name:'Choice Band',moves:[{move_id:1}]},{object_id:'b',species_id:1,held_item_name:'',moves:[{move_id:1}]},{object_id:'c',species_id:1,moves:[{move_id:1}]}],members=records.map((p,i)=>({id:p.object_id,name:'Mon '+i,level:50})),team={members,battles:[{rows:[{options:[{id:'a',move:{type:2}}]},{options:[{id:'b',move:{type:1}}]}]}]},goals=[{objectId:'b',speciesId:1,heldItem:'Leftovers'}];
 const q=A.leagueHeldReview(team,records,species,moves,items,goals,P,{selected:{a:1,b:1,c:1}});
 assert.equal(q.rows[0].equipped,true);assert.equal(q.rows[0].primary,1);assert.equal(q.rows[0].superEffective,1);assert.equal(q.rows[1].candidates.some(x=>x.name==='Leftovers'),true);
 assert.deepEqual(q.targets,[{id:1,name:'Choice Band',needed:1,unknown:1,individuals:['b','c']}]);
 assert.equal(A.leagueHeldReview(team,records,species,moves,items,goals,P,{startStage:1}).rows[0].primary,0);
 assert.throws(()=>A.leagueHeldReview(team,records,species,moves,items,goals,P,{selected:{b:99}}));
 assert.throws(()=>A.leagueHeldReview(team,records,species,moves,items,goals,P,{startStage:2}));
});

test('league ability review separates confirmed individual abilities and hypothetical opposing immunities',()=>{
 const assert=require('node:assert/strict');
 const a=A.abilityDefense(['ELECTRIC'],'Levitate');assert.equal(a.rows.find(x=>x.type==='GROUND').base,2);assert.equal(a.rows.find(x=>x.type==='GROUND').conditional,0);
 assert.equal(A.abilityDefense(['GRASS'],'Thick Fat').rows.find(x=>x.type==='FIRE').conditional,1);
 assert.equal(A.abilityDefense(['WATER'],'Water Absorb').rows.find(x=>x.type==='WATER').conditional,0);
 assert.equal(A.abilityDefense(['NORMAL'],null).supported,false);
 const species=[{id:1,name:'Player',types:['ELECTRIC'],abilities:[{name:'Levitate'}]},{id:2,name:'Opponent',types:['GROUND','WATER'],abilities:[{name:'Water Absorb'},{name:'Other'}]}],moves=[{id:3,name:'Surf',type:'WATER'}],records=[{object_id:'a',species_id:1,ability_name:'Levitate'},{object_id:'b',species_id:1},{object_id:'c',species_id:1,ability_name:'Thick Fat'}],members=records.map(x=>({id:x.object_id,name:x.object_id})),team={members,battles:[{name:'First',rows:[{name:'Opponent',options:members.map(x=>({id:x.id,move:{id:3,type:1}}))}]}]};
 const q=A.leagueAbilityReview(team,records,species,moves);
 assert.equal(q.rows[0].listed,true);assert.equal(q.rows[0].matchups[0].incoming[0].conditional,0);assert.deepEqual(q.rows[0].matchups[0].risks[0].abilities,['Water Absorb']);
 assert.equal(q.rows[1].actual,null);assert.equal(q.rows[1].matchups[0].incoming.length,0);assert.equal(q.rows[2].listed,false);assert.equal(q.rows[2].defense.supported,false);
 assert.equal(A.leagueAbilityReview(team,records,species,moves,{startStage:1}).rows[0].matchups.length,0);
 assert.throws(()=>A.leagueAbilityReview(team,records,species,moves,{startStage:2}));
});

test('offensive ability reference preserves move conditions and exposes Scrappy dual typing and Mold Breaker uncertainty',()=>{
 const assert=require('node:assert/strict'),moves=[{id:1,name:'Low',type:'NORMAL',skill_damage_type:'Physical',base_power:60},{id:2,name:'High',type:'FIGHTING',skill_damage_type:'Physical',base_power:61},{id:3,name:'Surf',type:'WATER',skill_damage_type:'Special',base_power:90}];
 assert.deepEqual(A.abilityOffense(['NORMAL'],'Technician',moves).map(x=>x.id),[1]);
 assert.equal(A.abilityOffense(['NORMAL'],'Adaptability',moves)[0].effects[0].to,2);
 assert.equal(A.abilityOffense(['NORMAL'],'Huge Power',moves).length,2);
 assert.equal(A.abilityOffense(['NORMAL'],'Hustle',moves)[0].effects[1].to,0.8);
 assert.equal(A.abilityOffense(['WATER'],'Torrent',moves)[0].effects[0].condition,'HP at or below one third of maximum');
 assert.equal(A.abilityDefense(['WATER'],'Storm Drain').rows.find(x=>x.type==='WATER').conditional,0);
 const species=[{id:1,name:'A',types:['NORMAL'],abilities:[{name:'Scrappy'}]},{id:2,name:'B',types:['WATER'],abilities:[{name:'Mold Breaker'}]},{id:3,name:'Ghost steel',types:['GHOST','STEEL'],abilities:[]},{id:4,name:'Water foe',types:['WATER'],abilities:[{name:'Water Absorb'}]}],records=[{object_id:'a',species_id:1,ability_name:'Scrappy',moves:[{move_id:1},{move_id:2}]},{object_id:'b',species_id:2,ability_name:'Mold Breaker',moves:[{move_id:3}]}],team={members:[{id:'a',name:'A'},{id:'b',name:'B'}],battles:[{name:'First',rows:[{name:'Ghost steel',options:[]},{name:'Water foe',options:[{id:'b',move:{id:3,type:0.5}}]}]}]};
 const q=A.leagueAbilityReview(team,records,species,moves);
 assert.deepEqual(q.rows[0].matchups[0].exceptions.map(x=>x.conditional),[0.5,2]);
 assert.equal(q.rows[1].matchups[0].risks[0].potentialBypass,true);
 const unknown=A.leagueAbilityReview(team,[{...records[0],ability_name:null},records[1]],species,moves);
 assert.equal(unknown.rows[0].offense.length,0);assert.equal(unknown.rows[0].matchups.length,0);
});

test('combined single-hit scenario distinguishes stat, power, STAB, immunity and damage factors',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),stats={hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80},spec={id:1,types:['WATER'],stats,abilities:[{name:'Technician'},{name:'Mold Breaker'},{name:'Guts'},{name:'Adaptability'}]},foe={id:2,types:['FIRE'],stats,abilities:[{name:'Water Absorb'}]},mon={species_id:1,form_id:0,level:50,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',ability_name:'Technician',moves:[{move_id:1}]},move={id:1,name:'Hit',type:'WATER',skill_damage_type:'Physical',base_power:60,base_accuracy:100};
 const run=(options={},individual=mon,target=foe)=>A.leagueDamageScenario(individual,spec,move,target,50,P,{power:60,...options});
 const base=run();assert.deepEqual(base.baseline,base.estimate);
 const q=run({useAbility:true,heldItem:'Choice Band',weather:'rain'});assert.equal(q.factors.some(x=>x.name==='Technician'&&x.where==='effective power'),true);assert.equal(q.factors.some(x=>x.name==='Choice Band'&&x.where==='offensive stat'),true);assert.ok(q.estimate.min>q.baseline.min);assert.ok(q.warnings.length>0);
 const blocked=run({useAbility:true,opponentAbility:'Water Absorb',heldItem:'Expert Belt'});assert.equal(blocked.estimate.max,0);assert.equal(blocked.factors.some(x=>x.name==='Expert Belt'),false);
 const bypass=run({useAbility:true,opponentAbility:'Water Absorb'},{...mon,ability_name:'Mold Breaker'});assert.ok(bypass.estimate.max>0);
 const guts=run({useAbility:true,status:'burn'},{...mon,ability_name:'Guts'});assert.equal(guts.factors.some(x=>x.name==='Burn'),false);assert.ok(guts.estimate.max>guts.baseline.max);
 const burn=run({status:'burn'});assert.ok(burn.estimate.max<burn.baseline.max);
 const orb=run({heldItem:'Life Orb'});assert.equal(orb.factors[0].value,1.3);assert.ok(orb.warnings.some(x=>x.includes('recoil')));
 const adapted=run({useAbility:true},{...mon,ability_name:'Adaptability'});assert.equal(adapted.factors[0].where,'STAB');
 assert.throws(()=>run({power:null}));assert.throws(()=>run({opponentAbility:'Not listed'}));assert.throws(()=>run({}, {...mon,moves:[]}));
});

test('damage scenarios handle bounded stages, forced crits and appropriate screens without changing baseline',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),stats={hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80},spec={id:1,types:['WATER'],stats,abilities:[]},foe={id:2,types:['FIRE'],stats,abilities:[]},mon={species_id:1,form_id:0,level:50,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:1}]},move={id:1,name:'Hit',type:'WATER',skill_damage_type:'Physical',base_power:60,base_accuracy:90};
 const run=(options={},m=move)=>A.leagueDamageScenario(mon,spec,m,foe,50,P,{power:60,...options});
 assert.equal(A.battleStageMultiplier(-6),0.25);assert.equal(A.battleStageMultiplier(6),4);assert.equal(A.battleStageMultiplier(-3,true),0.5);assert.throws(()=>A.battleStageMultiplier(7));
 const base=run(),boost=run({attackStage:2,defenseStage:-1});assert.ok(boost.estimate.min>base.estimate.min);assert.deepEqual(boost.baseline,base.baseline);
 const screen=run({screen:'reflect'}),doubles=run({screen:'reflect',format:'doubles'});assert.ok(screen.estimate.max<doubles.estimate.max);assert.ok(doubles.estimate.max<base.estimate.max);assert.deepEqual(run({screen:'light screen'}).estimate,base.estimate);
 const crit=run({critical:true,attackStage:-2,defenseStage:3,screen:'reflect'}),plainCrit=run({critical:true});assert.deepEqual(crit.estimate,plainCrit.estimate);assert.deepEqual(crit.appliedStages,{attack:0,defense:0,accuracy:0});assert.equal(crit.warnings.length,3);
 const advantagedCrit=run({critical:true,attackStage:2,defenseStage:-1});assert.ok(advantagedCrit.estimate.max>plainCrit.estimate.max);assert.equal(advantagedCrit.appliedStages.attack,2);assert.equal(advantagedCrit.appliedStages.defense,-1);
 assert.equal(run({accuracyStage:-6,evasionStage:6}).accuracy,30);assert.equal(run({accuracyStage:6,evasionStage:-6}).accuracy,100);
 const special={...move,skill_damage_type:'Special'};assert.ok(run({screen:'light screen'},special).estimate.max<run({},special).estimate.max);
 assert.throws(()=>run({defenseStage:7}));assert.throws(()=>run({accuracyStage:0.5}));assert.throws(()=>run({format:'unknown'}));assert.throws(()=>run({screen:'invalid'}));
});

test('setup sequences budget known PP and HP, cap stages, and compare priority and speed conditionally',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),stats={hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80},spec={id:1,types:['WATER'],stats,abilities:[]},foe={id:2,types:['FIRE'],stats,abilities:[]},mon={species_id:1,form_id:0,level:50,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:1},{move_id:2},{move_id:3}]},attack={id:1,name:'Hit',type:'WATER',skill_damage_type:'Physical',base_power:60},moves=[attack,{id:2,name:'Dragon Dance',skill_damage_type:'Status',base_pp:20},{id:3,name:'Shell Smash',skill_damage_type:'Status',base_pp:15},{id:4,name:'Swords Dance',skill_damage_type:'Status',base_pp:20}];
 const run=(o={})=>A.leagueSetupScenario(mon,spec,attack,foe,50,moves,P,{sequence:[2,3],currentHP:120,currentPP:{1:2,2:1,3:1},lossPerTurn:20,confirmed:true,...o});
 assert.deepEqual(A.leagueSetupMoves(mon,moves).map(x=>x.id),[2,3]);
 const q=run();assert.equal(q.complete,true);assert.equal(q.readyConfirmed,true);assert.equal(q.hp,80);assert.equal(q.stages.attack,3);assert.equal(q.stages.speed,3);assert.equal(q.stages.defense,-1);assert.equal(q.speed.order,'attacker first');assert.equal(q.turns.length,2);
 assert.equal(run({lossPerTurn:60}).complete,false);assert.equal(run({currentPP:{1:2,2:0,3:1}}).turns.length,0);assert.equal(run({currentPP:{1:0,2:1,3:1}}).complete,false);
 assert.equal(run({currentPP:{}}).readyConfirmed,false);assert.equal(run({currentPP:{}}).complete,true);
 assert.equal(run({heldItem:'Choice Band'}).complete,false);assert.equal(run({trickRoom:true}).speed.order,'opponent first');assert.equal(run({opponentPriority:1}).speed.order,'opponent first');
 assert.equal(run({sequence:[3,3,3,3],currentPP:{1:1,3:4},lossPerTurn:0}).stages.attack,6);
 assert.throws(()=>run({sequence:[4]}));assert.throws(()=>run({currentHP:9999}));assert.throws(()=>run({confirmed:false}));assert.throws(()=>run({sequence:Array(7).fill(2)}));
});

test('multi-hit and variable-power scenarios retain individual power factors and cap actual damage at target HP',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),stats={hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80},spec={id:1,types:['WATER'],stats,abilities:[{name:'Technician'}]},foe={id:2,types:['FIRE'],stats,abilities:[{name:'Water Absorb'}]},mon={species_id:1,form_id:0,level:50,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',ability_name:'Technician',moves:[{move_id:1}]},move={id:1,name:'Hit',type:'WATER',skill_damage_type:'Physical',base_power:25};
 const run=(profile={},options={})=>A.leagueMultiHitScenario(mon,spec,move,foe,50,P,{useAbility:true,...options},{mode:'multi',powers:[25,25,25,25,25],minHits:2,confirmed:true,...profile});
 const q=run();assert.deepEqual(q.scenarios.map(x=>x.count),[2,3,4,5]);assert.equal(q.scenarios[0].rawMin,2*q.perHit[0].min);assert.ok(q.scenarios[3].remainingMax<=q.scenarios[0].remainingMax);
 const low=run({targetHP:1});assert.equal(low.scenarios[0].damageMin,1);assert.equal(low.scenarios[0].remainingMax,0);assert.equal(low.scenarios[0].hits[1].alwaysAlreadyFaint,true);
 const variable=run({mode:'variable',powers:[30,60,90],minHits:1});assert.deepEqual(variable.scenarios.map(x=>x.power),[30,60,90]);assert.equal(variable.scenarios[2].count,1);assert.equal(variable.perHit[0].factors.some(x=>x.name==='Technician'),true);assert.equal(variable.perHit[2].factors.some(x=>x.name==='Technician'),false);
 const immune=run({}, {opponentAbility:'Water Absorb'});assert.equal(immune.scenarios[3].damageMax,0);assert.equal(immune.scenarios[3].remainingMin,immune.targetHP);
 assert.throws(()=>run({powers:[0]}));assert.throws(()=>run({powers:[25],minHits:2}));assert.throws(()=>run({mode:'variable',minHits:2}));assert.throws(()=>run({targetHP:9999}));assert.throws(()=>run({confirmed:false}));
});

test('post-attack HP accounting caps inflicted damage and finds nonmonotonic berry recovery bounds',()=>{
 const assert=require('node:assert/strict'),run=o=>A.leagueAfterAttack({maxHP:100,currentHP:70,targetHP:100,damageMin:20,damageMax:60,confirmed:true,...o});
 const berry=run({recoil:50,heldItem:'healing berry',itemAvailable:true});assert.deepEqual(berry.remaining,{min:51,max:75});assert.equal(berry.consumed,'possible');assert.ok(berry.examples.some(x=>x.damage===40&&x.hp===75));
 const drain=run({targetHP:10,drain:50});assert.deepEqual(drain.damage,{min:10,max:10});assert.deepEqual(drain.remaining,{min:75,max:75});
 const capped=run({currentHP:98,drain:50});assert.deepEqual(capped.remaining,{min:100,max:100});
 const faint=run({currentHP:10,recoil:100,heldItem:'healing berry',itemAvailable:true,includeEndTurn:true,passive:100});assert.equal(faint.faint,'all');assert.equal(faint.consumed,'never');assert.deepEqual(faint.remaining,{min:0,max:0});
 const orb=run({heldItem:'life orb',itemAvailable:true});assert.deepEqual(orb.remaining,{min:60,max:60});
 const immune=run({damageMin:0,damageMax:0,heldItem:'life orb',itemAvailable:true});assert.deepEqual(immune.remaining,{min:70,max:70});
 const response=run({targetHP:40,includeEndTurn:true,incoming:30,heldItem:'leftovers',itemAvailable:true});assert.deepEqual(response.remaining,{min:46,max:76});
 assert.throws(()=>run({drain:50,recoil:50}));assert.throws(()=>run({heldItem:'leftovers',passive:6}));assert.throws(()=>run({confirmed:false}));assert.throws(()=>run({currentHP:101}));assert.throws(()=>run({damageMax:19}));
});

test('observed HP bars retain uncertainty, distinguish net loss and refuse invented exact opponent HP',()=>{
 const assert=require('node:assert/strict'),run=o=>A.battleHPObservation({width:100,before:100,after:60,tolerance:2,beforeFull:true,isolated:true,...o});
 const q=run();assert.deepEqual(q.damagePercent,{min:38,max:42});assert.equal(q.damageHP,null);
 assert.deepEqual(run({maxHP:200}).damageHP,{min:76,max:84});
 assert.deepEqual(run({beforeFull:false}).damagePercent,{min:36,max:42});
 assert.equal(run({isolated:false}).damagePercent,null);assert.equal(run({isolated:false,maxHP:200}).damageHP,null);
 assert.equal(run({ownBefore:100,ownAfter:75}).ownChange,25);assert.equal(run({ownBefore:100}).ownChange,null);
 assert.deepEqual(run({after:0,afterFainted:true}).damagePercent,{min:100,max:100});
 assert.deepEqual(run({after:0}).damagePercent,{min:98,max:100});
 const heal=run({before:20,beforeFull:false,after:50});assert.equal(heal.damagePercent,null);assert.deepEqual(heal.netLossPercent,{min:-34,max:-26});
 assert.throws(()=>run({width:0}));assert.throws(()=>run({tolerance:0}));assert.throws(()=>run({after:50,afterFainted:true}));assert.throws(()=>run({before:90,beforeFull:true}));
});

test('battle evidence snapshots preserve build, unknowns and provenance; comparisons isolate matching contexts',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),stats={hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80},spec={id:1,types:['WATER'],stats},foe={id:2,types:['FIRE'],stats},mon={object_id:'a',species_id:1,form_id:0,level:50,iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',ability_name:'Torrent',held_item_name:'',moves:[{move_id:1}]},move={id:1,name:'Hit',type:'WATER',skill_damage_type:'Physical',base_power:60},stages={attack:0,defense:0,spAttack:0,spDefense:0,speed:0,accuracy:0,evasion:0};
 const raw={battleActivity:'story',snapshotConfirmed:true,importedAt:'2026-12-02T12:00:00Z',attackerAbility:'Torrent',attackerItem:'none',attackerStatus:'clear',attackerHP:150,attackerMaxHP:150,attackerStages:stages,opponentLevel:50,opponentAbility:'none',opponentItem:'none',opponentStatus:'clear',opponentStats:[200,100,100,100,100,100],opponentMaxHP:200,opponentStatSource:'Independently verified storyline opponent stats',opponentStages:stages,weather:'none',attackerScreen:'none',opponentScreen:'none',format:'singles',trickRoom:'no',otherEffectsReviewed:true,effectivePower:60,hits:1,critical:'no',result:'hit',gameVersion:'test build',battle:'test battle',evidence:'clip1 00:10'};
 const capture=(r={},m=mon)=>A.battleEvidenceContext(m,spec,move,foe,50,P,{...raw,...r}),values={width:100,before:100,after:60,tolerance:2,beforeFull:true,isolated:true,maxHP:200,ownBefore:150,ownAfter:150};
 const context=capture();assert.equal(context.companionRulesRevision,A.battleRulesRevision);assert.equal(context.attacker.iv[0],20);assert.equal(context.attacker.calculatedStats[0],150);assert.equal(context.defender.iv,null);assert.equal(context.defender.ev,null);assert.equal(context.field.weather,'none');
 for(const activity of ['wild','pvp','repeat',null,undefined]){const rejected=A.battleEvidenceReview({...context,battleActivity:activity},values);assert.equal(rejected.eligible,false);assert.equal(A.battleEvidenceReplay({...context,battleActivity:activity},values,P,{confirmed:true}).eligible,false)}
 const review=A.battleEvidenceReview(context,values);assert.equal(review.eligible,true);assert.deepEqual(review.observation.damagePercent,{min:38,max:42});assert.ok(A.battleEvidenceReview({...context,companionRulesRevision:'historical'},values).key!==review.key);
 const unknown=capture({opponentStats:null,opponentMaxHP:null,opponentStatSource:null,attackerStages:{}});assert.equal(unknown.defender.stats,null);assert.equal(unknown.attacker.stages.attack,null);assert.equal(A.battleEvidenceReview(unknown,{...values,maxHP:null}).eligible,false);
 assert.equal(A.battleEvidenceReview(context,{...values,after:0,afterFainted:true}).eligible,false);
 assert.equal(A.battleEvidenceReview(context,{...values,ownBefore:149}).eligible,false);
 assert.equal(A.battleEvidenceReview(null,values).eligible,false);
 const rows=[{context,values},{context,values},{context:capture({evidence:'clip1 00:20'}),values:{...values,after:55}},{context:capture({evidence:'clip2 00:10',attackerStages:{...stages,attack:2}}),values},{context:unknown,values:{...values,maxHP:null}}];
 const groups=A.battleEvidenceGroups(rows);assert.equal(groups.groups.length,2);assert.equal(groups.groups[0].count,2);assert.equal(groups.groups[0].observedMin,38);assert.equal(groups.groups[0].observedMax,47);assert.equal(groups.excluded,1);
 assert.throws(()=>capture({opponentStatSource:null}));assert.throws(()=>capture({opponentMaxHP:201}));assert.throws(()=>capture({attackerStages:{attack:7}}));assert.throws(()=>capture({opponentEV:Array(6).fill(252)}));
});

test('battle mechanics revision is immutable and shared by review, damage and post-move calculations',()=>{
 const assert=require('node:assert/strict'),R=A.battleRules();
 assert.equal(A.battleRulesRevision,'battle-reference-1');assert.equal(R.status,'provisional');assert.equal(Object.isFrozen(R),true);assert.equal(Object.isFrozen(R.items),true);assert.equal(Object.isFrozen(R.defense.levitate),true);assert.equal(Object.isFrozen(R.setup['dragon dance']),true);
 assert.throws(()=>A.battleRules('unknown-game-build'));
 assert.equal(A.abilityOffense(['WATER'],'Technician',[{id:1,name:'Hit',type:'WATER',skill_damage_type:'Physical',base_power:R.technician.limit}])[0].effects[0].to,R.technician.factor);
 const q=A.leagueAfterAttack({maxHP:160,currentHP:100,targetHP:100,damageMin:10,damageMax:10,heldItem:'life orb',itemAvailable:true,confirmed:true});assert.equal(q.remaining.min,100-Math.floor(160/R.items.lifeOrbRecoilDivisor));
 const leftover=A.leagueAfterAttack({maxHP:160,currentHP:100,targetHP:100,damageMin:10,damageMax:10,heldItem:'leftovers',itemAvailable:true,includeEndTurn:true,confirmed:true});assert.equal(leftover.remaining.min,100+Math.floor(160/R.items.leftoversDivisor));
});

test('historical evidence replay uses captured defender stats and rejects unsupported or unversioned observations',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),stages={attack:0,defense:0,spAttack:0,spDefense:0,speed:0,accuracy:0,evasion:0};
 const c={version:1,companionRulesRevision:A.battleRulesRevision,battleActivity:'story',gameVersion:'historical build',battle:'test',evidence:'clip',attacker:{snapshotConfirmed:true,importedAt:'2026-12-01',species:1,form:0,types:['WATER'],level:50,calculatedStats:[150,100,100,100,100,100],ability:'none',item:'none',status:'clear',hp:150,maxHP:150,stages},defender:{species:2,types:['FIRE'],observedLevel:50,ability:'none',item:'none',status:'clear',maxHP:200,stats:[200,100,100,100,100,100],statSource:'verified storyline stats',stages},field:{weather:'none',attackerScreen:'none',opponentScreen:'none',format:'singles',trickRoom:'no',otherEffects:null,otherEffectsReviewed:true},action:{id:1,name:'Hit',type:'WATER',category:'Physical',effectivePower:60,hits:1,critical:'no',result:'hit'}};
 const v={width:100,before:100,after:60,tolerance:2,beforeFull:true,isolated:true,maxHP:200,ownBefore:150,ownAfter:150};
 const run=(ctx=c,values=v,confirmed=true)=>A.battleEvidenceReplay(ctx,values,P,{confirmed});
 const q=run(),expected=P.damagePreview({level:50,power:60,attack:100,defense:100,hp:200,stab:1.5,type:2});
 assert.equal(q.eligible,true);assert.equal(q.predicted.min,expected.minPercent);assert.equal(q.predicted.max,expected.maxPercent);assert.equal(q.overlap,true);
 const tougher=run({...c,defender:{...c.defender,stats:[200,100,200,100,100,100]}});assert.ok(tougher.predicted.max<q.predicted.max);assert.equal(tougher.overlap,false);assert.ok(tougher.gap>0);
 assert.equal(run({...c,companionRulesRevision:'old'}).eligible,false);assert.equal(run(c,v,false).eligible,false);assert.equal(run({...c,defender:{...c.defender,item:'Eviolite'}}).eligible,false);assert.equal(run({...c,action:{...c.action,hits:2}}).eligible,false);assert.equal(run(c,{...v,after:0,afterFainted:true}).eligible,false);
});

test('replay audit separates versions and discrepancy direction, excluding conflicts and duplicates',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js'),stages={attack:0,defense:0,spAttack:0,spDefense:0,speed:0,accuracy:0,evasion:0};
 const context={version:1,companionRulesRevision:A.battleRulesRevision,battleActivity:'story',gameVersion:'build 1',battle:'test',evidence:'clip 1',attacker:{snapshotConfirmed:true,importedAt:'2026-12-01',species:1,form:0,types:['WATER'],level:50,calculatedStats:[150,100,100,100,100,100],ability:'none',item:'none',status:'clear',hp:150,maxHP:150,stages},defender:{species:2,types:['FIRE'],observedLevel:50,ability:'none',item:'none',status:'clear',maxHP:200,stats:[200,100,100,100,100,100],statSource:'verified storyline stats',stages},field:{weather:'none',attackerScreen:'none',opponentScreen:'none',format:'singles',trickRoom:'no',otherEffects:null,otherEffectsReviewed:true},action:{id:1,name:'Hit',type:'WATER',category:'Physical',effectivePower:60,hits:1,critical:'no',result:'hit'}};
 const values={width:100,before:100,after:60,tolerance:2,beforeFull:true,isolated:true,maxHP:200,ownBefore:150,ownAfter:150};
 const row=(evidence,after,extra={})=>({confirmed:true,context:{...context,evidence,...extra},values:{...values,after}});
 const a=row('clip 1',60),b=row('clip 2',20),c=row('clip 3',90),d=row('clip 4',60,{gameVersion:'build 2'}),e=row('clip conflict',60),f=row('clip conflict',65);
 const q=A.battleReplayAudit([a,a,b,c,d,e,f,{...row('clip 5',60),confirmed:false},row('old',60,{companionRulesRevision:'unavailable'})],P);
 assert.equal(q.groups.length,2);assert.equal(q.groups[0].count,3);assert.equal(q.groups[0].overlap,1);assert.equal(q.groups[0].above,1);assert.equal(q.groups[0].below,1);assert.ok(q.groups[0].largestGap>0);assert.equal(q.groups[1].count,1);assert.deepEqual(q.duplicates,[1]);assert.equal(q.excluded.length,4);assert.equal(q.results.length,4);assert.equal(a.values.after,60);
 const patterns=A.battleDiscrepancyPatterns([a,a,b,row('clip repeat',20),d],P);
 const g=patterns.patterns.find(x=>x.feature==='move'&&x.gameVersion==='build 1');
 assert.equal(g.count,3);assert.equal(g.overlap,1);assert.equal(g.above,2);assert.equal(g.signal,'repeated-above');assert.equal(patterns.cohorts.length,2);assert.equal(patterns.audit.duplicates.length,1);
 assert.equal(patterns.patterns.some(x=>x.gameVersion==='build 2'),false);
 const plan=A.battleControlPlan(a.context,'attacker item');assert.ok(plan.steps.some(x=>x.includes('no held item')));assert.throws(()=>A.battleControlPlan(a.context,'invalid'));

});

test('Advanced Dex computes stat totals only when requested and preserves stable ties and missing stats',()=>{
 const assert=require('node:assert/strict');
 let summaries=0;
 const six={hp:10,attack:10,defense:10,sp_attack:10,sp_defense:10,speed:10};
 const row=(id,name,stats)=>({id,name,stats,get yields(){summaries++;return null}});
 const rows=[row(4,'Target High',{...six,hp:30}),row(3,'Target Tie',six),row(1,'Target Tie',six),
  row(2,'Target Unknown',{speed:10}),row(5,'Excluded',{...six,hp:40})];
 assert.deepEqual(A.search(rows,{q:'target'}).map(x=>x.id),[1,2,3,4]);
 assert.equal(summaries,0);
 assert.deepEqual(A.search(rows,{q:'target',stat:'speed',sort:'stat',min:10}).map(x=>x.id),[1,2,3,4]);
 assert.equal(summaries,0);
 assert.deepEqual(A.search(rows,{q:' TARGET ',stat:'total',sort:'stat',min:60}).map(x=>x.id),[4,1,3]);
 // Six yield reads per summary, once per name match, including the incomplete row.
 assert.equal(summaries,24);
 assert.deepEqual(A.search(rows,{q:'1',stat:'total',sort:'stat'}).map(x=>x.id),[1]);
});

test('owned trainer team uses type-only shared pool with exact legacy shortlist results',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js');
 const stats={hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80},species=['FIRE','WATER','GRASS','NORMAL'].map((t,i)=>({id:i+1,name:t,types:[t],stats}));
 const moves=species.map(s=>({id:s.id,name:s.name+' move',type:s.types[0],skill_damage_type:'Special',base_power:80,base_accuracy:100}));
 const make=(i)=>({object_id:'p'+i,species_id:i%4+1,species_name:species[i%4].name,form_id:0,level:10+i%30,location:i%3===0?'party':'pc',locations:i%7===0?['party']:[],iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:i%4+1},{move_id:(i+1)%4+1}]});
 const records=Array.from({length:96},(_,i)=>make(i));
 // The first duplicate still governs eligibility, even when the later duplicate is valid.
 records.unshift({...make(5),level:101},{...make(9),form_id:1},{...make(13),species_id:999});
 records.push({...make(17),species_id:999},{...make(18),level:100},{...make(99),object_id:''});
 const trainers=[{team:[{species:'FIRE',level:20},{species:'GRASS',level:21},{species:'WATER',level:20},{species:'Unknown',level:20}]},{team:[{species:null,level:20}],teamVariants:[{starter:'Grass',species:['FIRE']}]},{team:[{species:'NORMAL',level:10}]},{team:[],teamVariants:[]}];
 const old=(trainer,starter,roster,opts)=>{
  const q=A.ownedTrainerCounters(trainer,starter,roster,species,moves,P,opts),ids=new Set(q.rows.flatMap(o=>o.candidates.map(c=>c.id))),shortlist=roster.filter(x=>ids.has(x.object_id));
  return A.suggestCounterTeam(A.ownedTrainerCounters(trainer,starter,shortlist,species,moves,P,{...opts,candidateLimit:Math.min(480,Math.max(1,ids.size))}),opts);
 };
 let statCalls=0;
 const counted={...P,calculatedStats(...args){statCalls++;return P.calculatedStats(...args)}};
 for(const trainer of trainers)for(const cap of [null,25,100])for(const partyOnly of [false,true])for(const size of [1,3,6]){
  const opts={cap,partyOnly,size,consumedIds:['p0','p1'],reservedIds:['p2','p3']},starter=trainer.teamVariants?.length?'Grass':'';
  const before=old(trainer,starter,records,opts);
  assert.deepEqual(A.suggestOwnedCounterTeam(trainer,starter,records,species,moves,counted,opts),before);
 }
 assert.equal(statCalls,0,'type-only team suggestion never computes numerical stats');
 const full=A.ownedTrainerCounters(trainers[0],'',records,species,moves,counted,{cap:25,scenario:true});
 assert.ok(statCalls>0);assert.ok(full.rows[0].candidates.some(c=>c.stats&&c.best?.current));
 assert.deepEqual(A.suggestOwnedCounterTeam(trainers[0],'',[],species,moves,counted,{}),old(trainers[0],'',[],{size:6,partyOnly:false}));
 assert.throws(()=>A.suggestOwnedCounterTeam(trainers[0],'',records,species,moves,P,{cap:0}),/Confirm regional cap/);
 assert.throws(()=>A.suggestOwnedCounterTeam(trainers[0],'',records,species,moves,P,{size:7}),/Choose up to six/);
 assert.throws(()=>A.suggestOwnedCounterTeam(trainers[0],'',null,species,moves,P),/Invalid imported roster/);
});
test('trainer library delegates both rendered and previewed suggestions to the shared team helper',()=>{
 const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),src=fs.readFileSync(path.join(__dirname,'../v5-route-library-ui.js'),'utf8');
 const start=src.indexOf('function counterTeamData('),end=src.indexOf('function counterTeamPanel(',start),section=src.slice(start,end);
 assert.match(section,/V5TeamTools\.suggestOwnedCounterTeam\(/);
 assert.doesNotMatch(section,/ownedTrainerCounters\(|suggestCounterTeam\(/);
 assert.match(src.slice(end),/const q=counterTeamData\(r,battle,starter,s,m\)/);
 assert.match(src,/q=counterTeamData\(r,battle,starter,v5Data\('species'\)/);
});

test('league team shares roster preparation across stages without changing scenario or locked team results',()=>{
 const assert=require('node:assert/strict'),P=require('../v5-planner.js');
 const stats={hp:80,attack:80,defense:80,sp_attack:80,sp_defense:80,speed:80},species=['FIRE','WATER','GRASS','NORMAL'].map((t,i)=>({id:i+1,name:t,types:[t],stats}));
 const moves=species.map(s=>({id:s.id,name:s.name+' move',type:s.types[0],skill_damage_type:'Special',base_power:80,base_accuracy:100}));
 const make=i=>({object_id:'p'+i,species_id:i%4+1,species_name:species[i%4].name,form_id:0,level:10+i%30,location:i%3===0?'party':'pc',locations:i%7===0?['party']:[],iv:Array(6).fill(20),ev:Array(6).fill(0),nature_name:'Hardy',moves:[{move_id:i%4+1},{move_id:(i+1)%4+1}]});
 const records=Array.from({length:88},(_,i)=>make(i));
 records.unshift({...make(5),level:101},{...make(9),form_id:1},{...make(13),species_id:999});
 records.push({...make(17),species_id:999},{...make(18),level:100},{...make(99),object_id:''});
 const stages=[...['FIRE','WATER','GRASS','NORMAL'].map((s,i)=>({id:'b'+i,name:s,trainer:{team:[{species:s,level:22+i},{species:'Unknown',level:21}]}})),
 {id:'rival',name:'Rival',trainer:{team:[{species:null,level:20}],teamVariants:[{starter:'Grass',species:['FIRE']}]}},
 {id:'special',name:'Special',trainer:{battlePhases:[{}]}},{id:'missing',name:'Missing',trainer:null},{id:'invalid',name:'Invalid',trainer:{team:[]}}];
 const legacy=(starter,roster,opts,planner)=>{
  const fixed=opts.fixedIds??null,review=(input,candidateLimit)=>stages.map(x=>x.trainer?A.ownedTrainerCounters(x.trainer,starter&&x.trainer.teamVariants?.length?starter:'',input,species,moves,planner,{...opts,candidateLimit}):null);
  const first=fixed===null?review(roster,10):[],ids=new Set(fixed??first.flatMap(q=>q?.rows.flatMap(o=>o.candidates.map(c=>c.id))||[])),shortlist=roster.filter(p=>ids.has(p.object_id));
  const rows=review(shortlist,Math.max(1,Math.min(480,ids.size))).flatMap((q,i)=>q?.rows.length?q.rows.map(o=>({...o,stage:i})): [{name:null,level:null,status:'Opponent roster missing',candidates:[],stage:i}]);
  return A.suggestCounterTeam({rows,cap:opts.cap??null},{size:opts.size??6,partyOnly:opts.partyOnly===true,resilience:true,fixedIds:fixed});
 };
 let calls=0;
 const counted={...P,calculatedStats(...args){calls++;return P.calculatedStats(...args)}};
 for(const scenario of [false,true])for(const starter of ['', 'Grass'])for(const cap of [null,25,100])for(const partyOnly of [false,true])for(const fixedIds of [null,['p6','p12']]){
  const opts={scenario,cap,partyOnly,fixedIds,consumedIds:['p0','p1'],reservedIds:['p2','p3']};
  calls=0;const expected=legacy(starter,records,opts,counted),oldCalls=calls;calls=0;
  const {battles,load,notice,...team}=A.leagueTeam(stages,starter,records,species,moves,counted,opts);
  assert.deepEqual({...team,notice:expected.notice},expected);
  assert.equal(battles.length,8);assert.equal(battles[5].unresolved,1);assert.equal(battles[6].unresolved,1);
  assert.ok(load.every(x=>team.members.some(m=>m.id===x.id)));
  if(scenario){assert.ok(calls<oldCalls);assert.ok(team.rows.some(r=>r.options.some(x=>x.move.current)))}else assert.equal(calls,0);
 }
 assert.throws(()=>A.leagueTeam(stages,'',records,species,moves,P,{cap:0}),/Confirm regional cap/);
 assert.throws(()=>A.leagueTeam(stages,'Other',records,species,moves,P),/Unknown starter variant/);
 assert.throws(()=>A.leagueTeam(stages,'',records,species,moves,P,{fixedIds:['p5']}),/Locked individual unavailable/);
 assert.throws(()=>A.leagueTeam(stages,'',records,species,moves,P,{fixedIds:['p6','p6']}),/Invalid locked league roster/);
 assert.throws(()=>A.leagueTeam(stages,'',Array(20001).fill(records[3]),species,moves,P),/Invalid imported roster/);
 // With only missing/special stages, do not inspect individual moves or compute stats.
 const bad=[{object_id:'bad',get moves(){throw Error('unexpected move access')}}];
 calls=0;assert.equal(A.leagueTeam(stages.slice(5,7),'',bad,species,moves,counted).unresolved,2);assert.equal(calls,0);
 const before=A.leagueTeam(stages,'Grass',records,species,moves,P,{cap:25,fixedIds:['p6']});
 const updated=records.map(p=>p.object_id==='p6'?{...p,level:23}:p);
 const after=A.leagueTeam(stages,'Grass',updated,species,moves,P,{cap:25,fixedIds:['p6']});
 assert.equal(before.members[0].level,16);assert.equal(after.members[0].level,23);
});

test('party swap coverage reuses type profiles while retaining complete scoring and eligibility',()=>{
 const assert=require('node:assert/strict'),D=require('../v5-dex-detail.js');
 const species=[{id:1,name:'Fire',types:['FIRE']},{id:2,name:'Ghost',types:['GHOST']},{id:3,name:'Water',types:['WATER']},{id:4,name:'Flying steel',types:['FLYING','STEEL']},{id:5,name:'Unknown',types:[]}];
 const moves=species.slice(0,4).map(s=>({id:s.id,name:s.name+' attack',type:s.types[0],skill_damage_type:'Special',base_power:60}));
 const make=(i,id,location='pc',level=20)=>({object_id:id,species_id:i,species_name:species[i-1].name,location,level,form_id:0,moves:[{move_id:i}]});
 const records=[make(1,'f','party',80),make(2,'g','party'),make(5,'u','party'),make(3,'invalid','party',0),...Array.from({length:120},(_,i)=>make(i%4+1,'p'+i))];
 records.push(make(3,'reserved'),make(3,'consumed'),make(3,'tooHigh','pc',99),{...make(3,'form'),form_id:1},make(5,'noReference'),make(3,'invalidStorage','pc',0),make(3,'other','trade'),{...make(3,'duplicate','pc',0)},make(3,'duplicate'));
 const opts={cap:50,reservedIds:['reserved'],consumedIds:['consumed'],protectedIds:['p2']};
 const original=D.match;let calls=0,result;
 try{D.match=(...args)=>{calls++;return original(...args)};result=A.ownedPartySwaps(records,species,moves,opts)}finally{D.match=original}
 assert.equal(result.comparisons,600);assert.equal(result.considered,120);assert.equal(result.base.above,1);assert.equal(result.base.unknown,1);
 assert.ok(calls<=17*8,'each distinct defensive/offensive profile is computed once');
 assert.deepEqual(result.excluded,{consumed:1,reserved:1,form:1,level:2,reference:1,cap:1,other:1});
 const naive=team=>{
  const active=team.filter(p=>!p.aboveCap&&Number.isInteger(p.level)&&p.level>=1&&p.level<=100);
  return {gaps:D.types.filter(t=>active.some(p=>p.types.length&&D.match(t,p.types)>1)&&!active.some(p=>p.types.length&&D.match(t,p.types)<1)),noNeutral:D.types.filter(t=>!active.some(p=>p.attackTypes.some(a=>D.match(a,[t])>=1))),noSuper:D.types.filter(t=>!active.some(p=>p.attackTypes.some(a=>D.match(a,[t])>1))),unknown:active.filter(p=>!p.types.length).length,above:team.filter(p=>p.aboveCap).length};
 };
 assert.deepEqual(result.base,naive(result.party));
 for(let slot=0;slot<=4;slot++){
  const q=A.ownedPartySwaps(records,species,moves,{...opts,slot});
  for(const row of q.rows){const next=q.party.slice();next[slot]=row.candidate;const expected=naive(next);assert.deepEqual(row.after,expected);
   assert.equal(row.score,4*(q.base.above-expected.above)+3*(row.patched.length-row.newGaps.length)+2*(row.neutral.length-row.lostNeutral.length)+row.offense.length-row.lostOffense.length);
  }
 }
 assert.throws(()=>A.ownedPartySwaps(records,species,moves,{...opts,slot:5}),/Choose an existing party slot/);
 assert.equal(A.ownedPartySwaps([],species,moves,opts).comparisons,0);
 assert.equal(A.ownedPartySwaps(records,species,moves,{...opts,cap:null}).base.above,0);
});

test('incremental counter scoring equals full roster recomputation, including sparse and duplicate candidates',()=>{
 const assert=require('node:assert/strict');
 let seed=9173;const random=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)%n;
 const quality=c=>{const t=c?.best?.type??0;return t>1?3:t===1?2:t>0?1:0};
 function oracle(review,opts){
  const pool=new Map();
  review.rows.forEach((o,i)=>{if(o.status!=='Reference type matchup')return;for(const c of o.candidates||[]){
   if(opts.partyOnly&&!c.inParty)continue;
   if(!pool.has(c.id))pool.set(c.id,{id:c.id,inParty:c.inParty,level:c.level,matches:new Map()});
   pool.get(c.id).matches.set(i,c);
  }});
  const score=team=>review.rows.reduce((total,o,i)=>{
   const rows=team.map(c=>c.matches.get(i)).filter(Boolean);
   return total+Math.max(0,...rows.map(quality))*10+3*Number(rows.some(c=>quality(c)>=2&&c.incoming<=1))+5*Number(opts.resilience&&rows.filter(c=>quality(c)>=2).length>=2);
  },0);
  const chosen=(opts.fixedIds||[]).map(id=>pool.get(id));let current=score(chosen);
  while(!opts.fixedIds&&chosen.length<opts.size){
   const next=[...pool.values()].filter(c=>!chosen.includes(c)).map(c=>({c,value:score([...chosen,c])})).filter(v=>v.value>current)
    .sort((a,b)=>b.value-a.value||Number(b.c.inParty)-Number(a.c.inParty)||b.c.level-a.c.level||a.c.id.localeCompare(b.c.id))[0];
   if(!next)break;chosen.push(next.c);current=next.value;
  }
  return {ids:chosen.map(c=>c.id),score:current};
 }
 let comparisons=0;
 for(let sample=0;sample<72;sample++){
  const n=1+random(36),rows=Array.from({length:1+random(48)},(_,i)=>{
   const status=random(7)?'Reference type matchup':'Unknown';
   const candidates=Array.from({length:n},(_,j)=>{
    const type=[0,.25,.5,1,2,4][random(6)],best=random(6)?{id:1+random(25),type}:null;
    return {id:'p'+j,name:'P'+j,level:5+(j%8),inParty:j%3===0,types:['NORMAL'],incoming:[0,.5,1,2,4][random(5)],best,hits:best?[best]:[]};
   }).filter(()=>random(4));
   if(candidates.length&&sample%4===0)candidates.push({...candidates[0],best:{id:99,type:.5},hits:[{id:99,type:.5}]});
   return {name:'Opponent '+i,status,candidates,level:30};
  });
  const review={rows,cap:42};
  for(const partyOnly of [false,true])for(const resilience of [false,true]){
   const size=1+random(6),opts={size,partyOnly,resilience},expected=oracle(review,opts),actual=A.suggestCounterTeam(review,opts);
   assert.deepEqual({ids:actual.members.map(c=>c.id),score:actual.score},expected);comparisons++;
   if(expected.ids.length){
    const locked={...opts,fixedIds:expected.ids.slice().reverse()},lockedExpected=oracle(review,locked),lockedActual=A.suggestCounterTeam(review,locked);
    assert.deepEqual({ids:lockedActual.members.map(c=>c.id),score:lockedActual.score},lockedExpected);comparisons++;
   }
  }
 }
 assert.ok(comparisons>=288);
 assert.throws(()=>A.suggestCounterTeam({rows:[]},{fixedIds:['missing']}),/Locked individual unavailable/);
 assert.throws(()=>A.suggestCounterTeam({rows:[]},{fixedIds:['same','same']}),/Invalid locked league roster/);
});

test('teammate suggestions cache type profiles without changing coverage, learnset ties or filters',()=>{
 const assert=require('node:assert/strict'),D=require('../v5-dex-detail.js');
 const moves=[{id:1,name:'Low Fire',type:'FIRE',skill_damage_type:'Special',base_power:40},{id:2,name:'High Fire',type:'FIRE',skill_damage_type:'Special',base_power:90},{id:3,name:'Equal Fire',type:'FIRE',skill_damage_type:'Physical',base_power:90},{id:4,name:'Water',type:'WATER',skill_damage_type:'Special',base_power:80},{id:5,name:'Ground',type:'GROUND',skill_damage_type:'Physical',base_power:80},{id:6,name:'Status',type:'ICE',skill_damage_type:'Status',base_power:0}];
 const species=[{id:1,name:'Fire',types:['FIRE'],moves:[],obtainable:true},...['GRASS','GRASS','WATER','GROUND','BAD'].map((type,i)=>({id:i+2,name:'Candidate '+i,types:i===1?[type,type]:[type],obtainable:i!==3,tiers:[i%2===0?'OU':'NU'],moves:(i===1?[3,2,1,4,5,6,99]:[1,2,3,4,5,6,99,2]).map(id=>({id}))}))];
 const slots=[{speciesId:1,moveIds:[]}];
 const base=A.coverage(slots,species,moves);
 const expected=(p)=>{
  const remaining=base.uncovered.slice(),chosen=[],legal=p.moves.map(x=>moves.find(m=>m.id===x.id)).filter(m=>m&&m.base_power>0&&m.skill_damage_type!=='Status');
  for(let step=0;step<4;step++){
   const scored=legal.filter(m=>!chosen.includes(m.id)).map(m=>({m,hit:remaining.filter(t=>D.match(m.type,[t])>1)})).filter(x=>x.hit.length).sort((a,b)=>b.hit.length-a.hit.length||b.m.base_power-a.m.base_power);
   if(!scored.length)break;chosen.push(scored[0].m.id);for(const t of scored[0].hit)remaining.splice(remaining.indexOf(t),1);
  }
  const patches=base.gaps.filter(t=>D.match(t,p.types)<1),worsens=base.gaps.filter(t=>D.match(t,p.types)>1),covers=base.uncovered.filter(t=>!remaining.includes(t));
  return {id:p.id,name:p.name,types:p.types,patches,worsens,covers,moveIds:chosen,moves:chosen.map(id=>moves.find(m=>m.id===id).name),score:patches.length*3+covers.length-worsens.length*2};
 };
 for(const opts of [{},{obtainable:false},{tier:'OU'},{ownedIds:[3,4]}]){
  const ref=species.slice(1).filter(p=>p.types.every(t=>D.types.includes(t))&&(opts.obtainable===false||p.obtainable)&&(!opts.tier||p.tiers.includes(opts.tier))&&(!opts.ownedIds||opts.ownedIds.includes(p.id))).map(expected).sort((a,b)=>b.score-a.score||b.patches.length-a.patches.length||b.covers.length-a.covers.length||a.id-b.id);
  const actual=A.teammateCandidates(slots,species,moves,opts);assert.deepEqual(actual,{rows:ref,considered:ref.length,gaps:base.gaps});
 }
 const initial=A.teammateCandidates(slots,species,moves),a=initial.rows.find(x=>x.id===2),b=initial.rows.find(x=>x.id===3);
 assert.notStrictEqual(a.patches,b.patches);assert.notStrictEqual(a.worsens,b.worsens);
 a.patches.push('BAD');assert.ok(!b.patches.includes('BAD'));
 assert.ok(!A.teammateCandidates(slots,species,moves).rows.find(x=>x.id===2).patches.includes('BAD'));
});
