const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js');
const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');
test('hosted trainer backlog preserves 40 gym references and sourced rematch metadata',()=>{A.validate(routes);const trainers=routes.flatMap(r=>r.trainers);a.equal(trainers.length,1969);a.equal(trainers.filter(t=>t.id.startsWith('npc:kanto:saffron-city:dojo-')).length,5);const gyms=trainers.filter(t=>t.gymActivityId);a.equal(gyms.length,40);a.equal(new Set(gyms.map(t=>t.gymActivityId)).size,40);a.equal(trainers.reduce((n,t)=>n+A.battleStages(t).length-1,0),624);const brock=gyms.find(t=>t.gymActivityId==='gym:Kanto:0');a.equal(brock.team[0].level,10);a.equal(brock.rematchStages.length,5);const b=A.selectBattleStage(brock,'rematch:'+brock.rematchStages[0].stage);a.equal(b.battleFormat,'doubles');a.ok(b.battleStageReference.startsWith('https://'));a.equal(b.team.length,6);});

test('conditional story cards and post-story-only references do not become generic initial rosters',()=>{const ts=routes.flatMap(r=>r.trainers);for(const t of ts.filter(t=>A.conditionalStoryRosters(t).length)){const rows=A.trainerRosterSections(t);a.equal(rows.length,A.conditionalStoryRosters(t).length);a.ok(rows.every(r=>r.kind==='condition'&&r.source&&r.team.length));}for(const t of ts.filter(t=>t.postStoryOnly)){a.equal(A.trainerRosterSections(t)[0].team.length,0);a.match(A.trainerRosterSections(t)[0].issue,/Post-story/);}});
test('gym timer resolves canonical trainer reference by stable ID',()=>{const R=require('../v5-rematch.js');const q=R.opponentReference({id:'gym:Kanto:0',region:'Kanto'},routes,A);a.equal(q.target.entry.gymActivityId,'gym:Kanto:0');a.equal(q.area.id,'kanto:pewter-city');});

test('all rematch-listed gym references cover five distinct teams per individual leader, including three Striaton leaders',()=>{const gyms=routes.flatMap(r=>r.trainers).filter(t=>t.gymActivityId),eligible=gyms.filter(t=>t.rematchListed===true);a.equal(eligible.length,39);a.equal(eligible.reduce((n,t)=>n+t.rematchStages.length,0),205);for(const t of eligible){const stages=t.rematchStages;a.equal(stages.length,t.gymActivityId==='gym:Unova:0'?15:5,t.name);a.equal(new Set(stages.map(s=>s.team.map(p=>p.species).sort().join('|'))).size,stages.length,t.name);for(const s of stages){a.equal(s.team.length,6);a.ok(s.team.every(p=>p.species));a.ok(s.source.startsWith('https://')&&s.scaling&&s.rotation);a.equal(s.format,'doubles');}}const trio=eligible.find(t=>t.gymActivityId==='gym:Unova:0');for(const name of ['Cilan','Chili','Cress'])a.equal(trio.rematchStages.filter(s=>s.stage.startsWith(name+' ')).length,5);a.equal(trio.rematchStages.find(s=>s.stage==='Cress gym rotation team 3').listedReward,null);a.equal(Object.hasOwn(trio.rematchStages.find(s=>s.stage==='Cilan gym rotation team 1').team.find(p=>p.species==='Breloom'),'heldItem'),false);const giovanni=gyms.find(t=>t.gymActivityId==='gym:Kanto:7');a.equal(giovanni.rematchListed,false);a.equal(A.battleStages(giovanni).length,1);});

test('Alder and Karen retain eight distinct sourced league rematch reference teams',()=>{for(const [area,name] of [['unova:pokemon-league','Champion Alder'],['johto:indigo-plateau','Elite Four Karen']]){const t=routes.find(r=>r.id===area).trainers.find(t=>t.name===name);a.equal(t.rematchStages.length,8);a.equal(new Set(t.rematchStages.map(s=>s.team.map(p=>p.species).sort().join('|'))).size,8);for(const s of t.rematchStages.slice(-1)){a.equal(s.team.length,6);a.ok(s.team.every(p=>p.level===100&&p.moves.length===4&&p.ability&&p.heldItem));a.ok(s.source.includes('oldid='));}if(name==='Champion Alder'){a.equal(t.team.length,0);a.equal(t.postStoryOnly,true);a.equal(t.rematchStages[7].listedBattlePoints,2000);}}});

test('Flint has eight sourced wiki compositions plus a distinct historical reference without changing prior stage IDs',()=>{const t=routes.find(r=>r.id==='sinnoh:pokemon-league').trainers.find(t=>t.name==='Elite Four Flint');a.equal(t.rematchStages.length,9);a.equal(t.rematchStages[0].stage,'Partial reference — Rematch');a.equal(t.rematchStages[0].listedReward,null);const s=t.rematchStages.slice(1);a.equal(s[0].stage,'Partial reference — Team 2');a.ok(s[0].rotation.includes('Wiki Team 1'));a.equal(s[0].team[0].species,'Heat Rotom');a.equal(s[0].team[0].moves.length,3);a.equal(s[1].team[0].moves.length,3);a.equal(new Set(s.map(x=>x.team.map(p=>p.species).sort().join('|'))).size,8);for(const x of s){a.equal(x.listedReward,0);a.equal(x.team.length,6);a.ok(x.source.includes('oldid=67102'));a.ok(x.team.every(p=>p.species&&p.ability&&p.heldItem&&p.moves.length>=3));}});

test('champion rematch cards expose existing source-listed BP consistently across all five leagues',()=>{const expected=[['kanto:indigo-plateau','Champion Gary',4],['johto:indigo-plateau','Champion Lance',6],['hoenn:ever-grande-city','Champion Wallace',8],['sinnoh:pokemon-league','Champion Cynthia',8],['unova:pokemon-league','Champion Alder',8]];for(const [id,name,count] of expected){const t=routes.find(r=>r.id===id).trainers.find(t=>t.name===name);a.equal(t.rematchStages.length,count);for(const s of t.rematchStages){const stage=A.selectBattleStage(t,'rematch:'+s.stage);a.equal(stage.battleListedBattlePoints,2000);a.equal(stage.listedReward,66000);a.ok(stage.battleScaling.includes('unverified'));}a.equal(A.selectBattleStage(t,'initial').battleListedBattlePoints,null);}const g=routes.find(r=>r.id==='kanto:indigo-plateau').trainers.find(t=>t.name==='Champion Gary');for(const s of g.rematchStages){a.deepEqual(Array.from(s.teamVariants,v=>v.starter).sort(),['Bulbasaur','Charmander','Squirtle']);for(const v of s.teamVariants){a.equal(v.team.length,6);a.ok(v.team.every(p=>p.species));}}});

test('post-story rerun observations remain separate from initial rewards and rematch eligibility',()=>{const entries=[["unova:shopping-mall-nine","npc:unova:shopping-mall-nine:rich-boy-manuel",6120,false],["unova:shopping-mall-nine","npc:unova:shopping-mall-nine:lady-isabel",6120,false],["unova:route-10","npc:unova:route-10:johan",4452,false],["unova:route-10","npc:unova:route-10:karla",4950,false],["unova:route-10","npc:unova:route-10:cheyenne",4452,false],["unova:route-10","npc:unova:route-10:chester",4950,false],["unova:route-13","npc:unova:route-13:gentleman-yan",8100,true],["unova:route-13","npc:unova:route-13:socialite-marian",8100,true],["sinnoh:route-214","npc:sinnoh:route-214:pi-carlos",9000,true],["sinnoh:route-215","npc:sinnoh:route-215:ace-trainer-dennis",4704,true],["sinnoh:route-215","npc:sinnoh:route-215:ace-trainer-maya",4704,true],["sinnoh:route-222","npc:sinnoh:route-222:rich-boy-trey",6360,true],["sinnoh:route-212","npc:sinnoh:route-212:socialite-reina",6000,true],["sinnoh:route-212","npc:sinnoh:route-212:gentleman-jeremy",5880,true],["sinnoh:route-212","npc:sinnoh:route-212:rich-boy-jason",6000,false],["sinnoh:route-212","npc:sinnoh:route-212:lady-melissa",6000,true],["sinnoh:route-226","npc:sinnoh:route-226:ace-trainer-graham",5568,false],["sinnoh:route-225","npc:sinnoh:route-225:pokemon-ranger-dwayne",5220,false],["sinnoh:route-225","npc:sinnoh:route-225:ace-trainer-rodolfo",5472,true],["sinnoh:route-225","npc:sinnoh:route-225:ace-trainer-quinn",5472,false],["sinnoh:route-210","npc:sinnoh:route-210:belle-pa-ava-matt",7896,false],["sinnoh:route-210","npc:sinnoh:route-210:ace-trainer-alyssa",4800,false],["sinnoh:route-210","npc:sinnoh:route-210:double-team-zac-jen",6000,false],["sinnoh:route-210","npc:sinnoh:route-210:ace-trainer-ernest",4896,false],["sinnoh:route-210","npc:sinnoh:route-210:veteran-brian",6240,true],["sinnoh:route-229","npc:sinnoh:route-229:ace-trainer-felix",5472,false],["sinnoh:route-229","npc:sinnoh:route-229:ace-trainer-dana",5472,false]];for(const [area,id,payout,flag] of entries){const t=routes.find(r=>r.id===area).trainers.find(t=>t.id===id);a.equal(t.rematchListed,flag);a.ok(t.note.includes(payout.toLocaleString('en-US')+' Pokéyen'));a.ok(t.note.includes('Not a base or guaranteed payout'));a.ok(t.note.includes('https://crescentschaos.github.io/pokemmo-resources/tools/trainerrerun/'));a.equal(A.battleStages(t).length,1);}});

test('Route 127 source-listed cards recover exact named species without asserting gameplay verification',()=>{
 const r=routes.find(r=>r.id==='hoenn:route-127');
 const expected={'triathlete-camden':['Staryu','Staryu'],'triathlete-donny':['Staryu','Wingull'],'fisherman-jonah':['Tentacool','Sharpedo','Wailmer'],'fisherman-roger':['Gyarados','Magikarp','Magikarp'],'fisherman-henry':['Carvanha','Tentacruel'],'bird-keeper-aidan':['Swellow','Skarmory'],'cooltrainer-athena':['Linoone','Manectric']};
 a.equal(r.trainers.length,8);
 for(const [id,team] of Object.entries(expected)){const t=r.trainers.find(t=>t.id==='npc:hoenn:route-127:'+id);a.deepEqual(Array.from(t.team,p=>p.species),team);a.ok(t.team.every(p=>Number.isInteger(p.level))); }
 a.equal(r.trainers.find(t=>t.id.endsWith('black-belt-koji')).stageUnresolved,true);
 a.match(r.coverage.trainers,/Partial:.*unverified/);
});

test('ten expanded references retain existing stage and condition boundaries and identify source-listed species',()=>{
 const expected=[
 ['hoenn:route-117',0,0],['hoenn:route-111',0,0],['hoenn:route-121',0,0],
 ['johto:route-26',0,0],['johto:route-34',0,0],['unova:route-7',0,0],
 ['sinnoh:victory-road',0,0],['kanto:victory-road',0,0],['hoenn:route-123',0,0],['hoenn:route-119',3,0]
 ];
 for(const [id,initial,rematch] of expected){
  const ts=routes.find(r=>r.id===id).trainers;
  a.equal(ts.flatMap(t=>t.team).filter(p=>!p.species).length,initial,id);
  a.equal(ts.flatMap(t=>t.rematchStages||[]).flatMap(s=>s.team).filter(p=>!p.species).length,rematch,id);
 }
 const ts=routes.find(r=>r.id==='johto:route-26').trainers;
 a.ok(ts.every(t=>t.rematchListed===null&&t.stageUnresolved&&t.rematchStages[0].stage==='After Johto Elite Four'));
 const u=routes.find(r=>r.id==='unova:route-7').trainers.find(t=>t.name==='Ace Trainer Elmer');
 a.equal(u.rematchStages[0].stage,'8 Badges');
 a.deepEqual(Array.from(u.rematchStages[0].team,p=>p.species),['Excadrill','Kingdra','Eelektross','Honchkrow','Conkeldurr','Volcarona']);
 const s=routes.find(r=>r.id==='sinnoh:victory-road').trainers.find(t=>t.name==='Ace Trainer Micah');
 a.match(s.note,/After obtaining Sinnoh National Pokédex/);
 a.equal(s.rematchListed,false);
 const k=routes.find(r=>r.id==='kanto:victory-road').trainers.find(t=>t.name==='Juggler Gregory');
 a.equal(k.floor,'2F');a.equal(k.team[0].species,'Mr. Mime');
});

test('Hoenn coastal, northern and Mt. Pyre teams preserve access and distinct unresolved anonymous actors',()=>{
 for(const id of ['hoenn:route-109','hoenn:route-115','hoenn:route-120']){
  const ts=routes.find(r=>r.id===id).trainers;
  a.ok(ts.every(t=>t.team.every(p=>p.species)&& (t.rematchStages||[]).every(s=>s.team.every(p=>p.species))),id);
 }
 const coast=routes.find(r=>r.id==='hoenn:route-109').trainers;
 a.equal(coast.find(t=>t.name==='Tuber Simon').floor,'Seashore House');
 a.equal(coast.find(t=>t.name==='Bird Keeper Elijah').floor,'Southern Island');
 const m=routes.find(r=>r.id==='hoenn:mt-pyre').trainers;
 const aqs=m.filter(t=>t.name.startsWith('Team Aqua Grunt'));
 a.equal(aqs.length,4);a.ok(aqs.every(t=>t.team.every(p=>p.species===null)));
 const g=m.find(t=>t.name==='Pokémon Breeder Gabrielle');
 a.equal(g.floor,'3F');a.deepEqual(Array.from(g.team,p=>p.species),['Lotad','Taillow','Skitty','Zigzagoon','Poochyena','Seedot']);
 a.equal(g.rematchStages[1].stage,'Postgame');
});

test('18 further named area rosters preserve section, access, source identity and unresolved anonymous actors',()=>{
 const expected=[['hoenn:route-104',0],['hoenn:route-116',0],['johto:union-cave',0],['unova:pinwheel-forest',6],['unova:chargestone-cave',17],['kanto:route-24',1],['johto:route-39',0],['kanto:rock-tunnel',0],['sinnoh:route-210',1],['sinnoh:route-212',0],['johto:route-45',0],['kanto:route-16',0],['unova:route-13',0],['kanto:route-8',0],['hoenn:route-113',0],['sinnoh:stark-mountain',0],['hoenn:victory-road',0],['kanto:s-s-anne',4]];
 for(const [id,missing] of expected){const t=routes.find(r=>r.id===id).trainers;a.equal(t.flatMap(t=>t.team).filter(p=>!p.species).length,missing,id);a.equal(t.flatMap(t=>t.rematchStages||[]).flatMap(s=>s.team).filter(p=>!p.species).length,0,id);}
 const get=(id,name)=>routes.find(r=>r.id===id).trainers.find(t=>t.name===name);
 const c=get('hoenn:route-104','Lady Cindy');a.equal(c.location,'South');a.equal(c.sourceTableSection,'South Section');a.equal(c.rematchStages[0].stage,'Five badges');a.deepEqual(Array.from(c.rematchStages[0].team,p=>p.species),['Ninetales','Linoone']);
 const j=get('hoenn:route-116','Lass Janice');a.deepEqual(Array.from(j.requires),['Cut']);
 const a1=get('kanto:s-s-anne','Youngster Tyler'),a2=get('kanto:s-s-anne','Lass Ann');a.equal(a1.team[0].species,'Nidoran♂');a.equal(a2.team[0].species,'Nidoran♀');a.equal(a1.floor,'1F');
 const bruce=get('sinnoh:route-210','Ninja Boy Bruce'),joel=get('sinnoh:route-210','Ninja Boy Joel');a.ok(bruce.team.every(p=>p.species===null));a.deepEqual(Array.from(joel.team,p=>p.species),['Zubat','Skorupi','Stunky','Golbat']);a.equal(joel.floor,'Fog');
 const kentaro=get('unova:pinwheel-forest','Kentaro');a.equal(kentaro.sourceTrainerName,'Youngster Kentaro');a.equal(kentaro.team[0].species,'Timburr');a.match(kentaro.note,/canonical class unresolved/);
 for(const id of ['unova:pinwheel-forest','unova:chargestone-cave'])a.ok(routes.find(r=>r.id===id).trainers.filter(t=>t.name==='Team Plasma Grunt').every(t=>t.team.every(p=>p.species===null)));
 const danny=get('sinnoh:route-212','Policeman Danny');a.match(danny.note,/Night only/);a.equal(danny.sourceTrainerName,'Officer Danny(Night only)');
});
