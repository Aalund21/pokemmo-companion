const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),A=require('../v5-route-tools.js');
const routes=vm.runInNewContext(fs.readFileSync(require.resolve('../v5-route-data.js'),'utf8')+'\nV5Routes;');
test('Stark Mountain commanders are separately attributed post-story references',()=>{
 const r=routes.find(r=>r.id==='sinnoh:stark-mountain');a.equal(JSON.stringify(r),JSON.stringify(require('../routes/sinnoh-stark-mountain.json')));A.validate(routes);
 for(const [name,ace,revision] of [['Mars','Purugly',62343],['Jupiter','Skuntank',62366]]){const t=r.trainers.find(t=>t.name==='Commander '+name);a.equal(t.postStoryOnly,true);a.equal(t.rematchListed,false);a.equal(t.team.length,0);a.equal(t.listedReward,null);const stages=A.battleStages(t);a.equal(stages.length,2);a.equal(stages[0].team.length,0);a.equal(stages[1].listedReward,4640);a.equal(stages[1].team.length,5);a.equal(stages[1].team[4].species,ace);a.ok(t.source.endsWith('oldid=65898'));a.equal(stages[1].source,t.source);a.equal(t.floor,'Interior 1');for(const p of stages[1].team){a.equal(p.moves.length,4);a.ok(p.ability&&p.heldItem&&p.level>=55&&p.level<=58);}a.match(A.trainerRosterSections(t,'initial')[0].issue,/Post-story opponent only/);a.equal(require('../tools/trainer-stage-audit.cjs').audit([r]).rows.filter(x=>x.trainerId===t.id&&x.stageId==='initial').length,0);}
});

test('Stark Mountain adds four previously truncated ordinary trainer cards with exact source-listed species and levels',()=>{
 const r=routes.find(r=>r.id==='sinnoh:stark-mountain');a.equal(r.trainers.length,19);
 for(const [name,levels,species,reward] of [['Ace Trainer Skylar',[58,59,58],['Loudred','Rampardos','Pelipper'],3776],['Ace Trainer Natasha',[58,59,58],['Wigglytuff','Gardevoir','Medicham'],3776],['Dragon Tamer Drake',[57,57,57],['Gible','Gabite','Dragonair'],2736],['Black Belt Jarrett',[60],['Machamp'],1440]]){const t=r.trainers.find(t=>t.name===name);a.equal(t.floor,'Interior 2');a.equal(JSON.stringify(t.team.map(p=>p.level)),JSON.stringify(levels));a.equal(JSON.stringify(t.team.map(p=>p.species)),JSON.stringify(species));a.equal(t.sourceTableSection,'Interior 2');a.match(t.source,/oldid=65898$/);a.match(t.teamStatus,/not independently verified/);a.equal(t.listedReward,reward);a.equal(t.rematchListed,false);}
});

