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
