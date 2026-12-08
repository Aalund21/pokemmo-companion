'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../v5-route-tools.js'),routes=new Function(fs.readFileSync(path.join(__dirname,'..','v5-route-data.js'),'utf8')+'\nreturn V5Routes')();
test('indexed trainer catalog preserves direct search order, roster stages and filters',()=>{
 const index=A.trainerReferenceIndex(routes),expected=[...new Map(routes.flatMap(r=>r.trainers.flatMap(t=>A.battleStages(t).map(s=>[s.id,s.stage])))).entries()];
 assert.deepEqual(index.stages,expected);
 const cases=[{},...['Kanto','Johto','Hoenn','Sinnoh','Unova'].map(region=>({region})),...['all','rematch','stages','unknown','roster-gaps'].map(filter=>({filter})),...['Bianca','Route 8','Lass','Gym','é','nothing matches'].map(query=>({query})),...index.stages.map(([stage])=>({stage})),{region:'Unova',query:'Bianca',filter:'all',stage:'initial'}];
 for(const q of cases)assert.deepEqual(index.search(q),A.trainerReferences(routes,q),JSON.stringify(q));
 assert.throws(()=>index.search({filter:'invalid'}),/Invalid trainer filter/);
 const first=index.search()[0];first.stages[0].stage='Changed display copy';
 assert.deepEqual(index.search(),A.trainerReferences(routes));
});


test('roster gap filter targets only stages with unnamed species or unresolved roster and excludes fictitious post-story initial battles',()=>{
 const known=[{species:'Pikachu',level:12}],missing=[{species:null,level:12}],base={region:'Unova',id:'test:area',name:'Test area'};
 const t=(id,team,extra={})=>({id,name:id,team,listedReward:null,...extra});
 const route={...base,trainers:[t('complete',known),t('story-gap',missing,{rematchStages:[{stage:'Later',team:known,listedReward:1}]}),t('later-gap',known,{rematchStages:[{stage:'Later',team:missing,listedReward:1}]}),t('post-only',[],{postStoryOnly:true,rematchStages:[{stage:'Later',team:known,listedReward:1}]})]};
 const q={filter:'roster-gaps'},index=A.trainerReferenceIndex([route]),rows=index.search(q);
 assert.deepEqual(rows.map(r=>[r.trainer.id,r.stages.map(s=>s.id)]),[['story-gap',['initial']],['later-gap',['rematch:Later']]]);
 assert.deepEqual(index.search({...q,stage:'initial'}).map(r=>r.trainer.id),['story-gap']);
 assert.deepEqual(index.search({...q,stage:'rematch:Later'}).map(r=>r.trainer.id),['later-gap']);
 assert.deepEqual(rows,A.trainerReferences([route],q));
});

test('coverage counts known slots, missing names and unresolved sections separately by stage',()=>{
 const known={species:'Pikachu',level:12},unknown={species:' ',level:12};
 const t={id:'coverage',name:'Coverage',team:[known,unknown],partnerTeam:[{species:null}],rematchStages:[{stage:'Later',team:[known],listedReward:1}]};
 assert.deepEqual(A.trainerStageRosterCoverage(t,'initial'),{listed:1,missing:2,unresolved:0,applicable:true});
 assert.deepEqual(A.trainerStageRosterCoverage(t,'rematch:Later'),{listed:1,missing:0,unresolved:0,applicable:true});
 assert.deepEqual(A.trainerStageRosterCoverage({...t,team:[],partnerTeam:[known]},'initial'),{listed:1,missing:0,unresolved:1,applicable:true});
 assert.deepEqual(A.trainerStageRosterCoverage({...t,postStoryOnly:true},'initial'),{listed:0,missing:0,unresolved:0,applicable:false});
 assert.deepEqual(A.trainerStageRosterCoverage({...t,team:[known],partnerTeam:null,teamVariants:[{starter:'Grass',team:[known]},{starter:'Fire',team:[unknown]}]},'initial'),{listed:1,missing:1,unresolved:0,applicable:true});
});

 test('Roxanne five pinned gym rotations preserve story team and scaled level ranges',()=>{
 const t=routes.find(r=>r.id==='hoenn:rustboro-city').trainers.find(t=>t.id==='npc:hoenn:rustboro-city:gym-leader-roxanne');
 assert.deepEqual(t.team.map(p=>[p.species,p.level]),[['Aron',12],['Geodude',12],['Nosepass',15]]);
 const stages=A.battleStages(t).slice(1);assert.equal(stages.length,5);
 for(const s of stages){assert.equal(s.source,'https://pokemmo.shoutwiki.com/w/index.php?title=Roxanne&oldid=70155');assert.equal(s.listedReward,8632);assert.equal(s.format,'doubles');assert.deepEqual(s.trainerItems,[{name:'Full Restore',quantity:2}]);assert.equal(s.team.length,6);assert.ok(s.team.every(p=>p.level===null&&p.levelRange.max-p.levelRange.min===30&&p.moves.length===4&&p.ability&&p.heldItem));assert.equal(A.trainerStageRosterCoverage(t,s.id).listed,6);}
 assert.deepEqual(stages[1].team.map(p=>p.species),['Gigalith','Steelix','Carracosta','Rampardos','Bastiodon','Probopass']);assert.match(t.note,/not treat as a sixth team/);
});

test('Sinnoh community rematch references retain separate story teams and uncertain historical snapshots',()=>{
 for(const id of ["npc:sinnoh:veilstone-city:gym-leader-maylene","npc:sinnoh:pastoria-city:gym-leader-crasher-wake"]){const t=routes.flatMap(r=>r.trainers).find(t=>t.id===id);assert.equal(t.team.length,4);assert.equal(t.rematchStages.length,5);assert.ok(t.rematchStages.every(s=>s.team.length===6&&s.listedReward===null&&s.format==='doubles'&&/Historical community/.test(s.rotation)&&/not fixed/.test(s.scaling)));for(const s of A.battleStages(t).slice(1))assert.equal(A.trainerStageRosterCoverage(t,s.id).listed,6);}
 const maylene=routes.flatMap(r=>r.trainers).find(t=>t.id==='npc:sinnoh:veilstone-city:gym-leader-maylene');assert.equal(maylene.rematchStages[1].team.find(p=>p.species==='Toxicroak').level,null);
});

test('Misty team five missing held items remain unknown, not explicit none',()=>{const t=routes.flatMap(r=>r.trainers).find(t=>t.gymActivityId==='gym:Kanto:1');const s=A.battleStages(t).find(s=>s.stage==='Gym rotation team 5');assert.equal(s.team.length,6);assert.equal(s.team[0].heldItem,'Damp Rock');assert.ok(s.team.slice(1).every(p=>!Object.hasOwn(p,'heldItem')&&A.trainerHeldItemLabel(p)==='Not recorded'));assert.equal(s.listedReward,null);assert.match(s.rotation,/historical details remain separate/);});
