const test=require('node:test'),a=require('node:assert/strict'),{audit}=require('../tools/trainer-stage-audit.cjs');
const mon=(species,level,more={})=>({species,level,...more});
const t=(id,team,extra={})=>({id,name:id,team,listedReward:null,...extra});
const r=(id,trainers)=>({id,region:'Unova',name:id,source:{revision:'https://example.test/rev'},trainers});
test('initial and rematch stages stay separate and only initial receives mandatory classification',()=>{
 const x=audit([r('area',[t('trainer',[mon(null,12)],{listedReward:0,rematchListed:true,rematchStages:[{stage:'Later',team:[mon('Pikachu',null,{heldItem:null,ability:'Static',moves:['Growl']})],listedReward:null}]})])],{objectives:[{classification:'mandatory',kind:'battle',areaId:'area',targets:[['trainers','trainer']]}]});
 a.equal(x.total.trainers,1);a.equal(x.total.stages,2);a.equal(x.total.missingSpecies,1);a.equal(x.total.missingLevels,1);a.equal(x.total.missingHeldItem,1);a.equal(x.total.unknownRewards,1);a.equal(x.rows[0].listedReward,0);a.equal(x.rows[0].mandatory,true);a.equal(x.rows[1].mandatory,false);a.equal(x.rows[1].rewardStatus,'Not recorded');
});
test('post-story opponents do not acquire a fictitious initial battle and partner rewards are not attributed',()=>{
 const x=audit([r('area',[t('post',[],{postStoryOnly:true,rematchListed:true,rematchStages:[{stage:'Later',team:[mon('Pikachu',12)],listedReward:3}]}),t('pair',[mon('Patrat',9)],{partnerTeam:[mon('Pikachu',9)],listedReward:10})])]);
 a.equal(x.total.stages,2);a.equal(x.total.sections,3);a.equal(x.total.unknownRewards,0);const p=x.rows.find(r=>r.kind==='partner');a.equal(p.listedReward,null);a.equal(p.rewardScope,'not separately attributed');
});
test('conditional and starter variants retain their individual roster and source scope',()=>{
 const x=audit([r('area',[t('conditional',[],{conditionalStoryRosters:[{id:'a',label:'Condition',opponent:'Opponent',source:'https://example.test/condition',listedReward:25,team:[mon('Pikachu',9)]}]}),t('variant',[mon(null,9)],{teamVariants:[{starter:'Fire',species:['Patrat']},{starter:'Water',team:[mon(null,10)]}]})])]);
 a.equal(x.total.sections,3);a.equal(x.total.missingSpecies,1);a.equal(x.rows.find(r=>r.kind==='condition').source,'https://example.test/condition');a.equal(x.rows.find(r=>r.kind==='condition').listedReward,25);a.equal(x.rows.find(r=>r.starter==='Fire').slots[0].species,'Patrat');
});
test('duplicate identities, invalid stages, and rematch coverage are distinguishable',()=>{
 const x=audit([r('area',[t('dup',[]),t('dup',[]),t('bad',[],{rematchStages:[{stage:'',team:[],listedReward:null}]}),t('listed',[],{rematchListed:true}),t('unknown',[],{})])]);
 a.equal(x.issues.length,2);a.equal(x.total.stageErrors,1);a.equal(x.total.listedRematchWithoutStages,1);a.equal(x.total.unknownRematchStatus,1);a.equal(x.total.unresolvedSections,2);a.throws(()=>audit([r('a',[]),r('a',[])]),/Duplicate area/);
});


test('unassigned amounts remain distinct from verified first-stage rewards and preserve original caveat',()=>{
 const x=audit([r('area',[t('unassigned',[mon(null,18)],{stageUnresolved:true,listedReward:400,rewardStatus:'Source-listed payout; actual battle stage unverified',rematchListed:true,rematchStages:[{stage:'Later',team:[mon('Pikachu',25)],listedReward:500}]}),t('missing',[],{stageUnresolved:true}),t('first',[mon(null,9)],{listedReward:0,rewardStatus:'Source-listed initial payout'})])]);
 a.equal(x.total.unassignedBattleStages,2);a.equal(x.total.unassignedRewardAmounts,1);a.equal(x.total.unknownRewards,1);const u=x.rows.find(r=>r.trainerId==='unassigned'&&r.stageId==='initial');a.equal(u.listedReward,400);a.equal(u.rewardScope,'unassigned source stage');a.equal(u.stageUnassigned,true);a.equal(u.originalRewardStatus,'Source-listed payout; actual battle stage unverified');a.match(u.rewardStatus,/stage unassigned/);const later=x.rows.find(r=>r.trainerId==='unassigned'&&r.stageId==='rematch:Later');a.equal(later.originalRewardStatus,null);a.equal(later.stageUnassigned,false);a.equal(later.rewardScope,'battle stage');a.equal(x.rows.find(r=>r.trainerId==='first').listedReward,0);
});


test('historical leads remain review aids and never reduce missing species counts',()=>{
 const actual=require('../routes/unova-route-2.json'),x=audit([actual]),jimmy=x.rows.find(r=>r.trainerId.endsWith(':jimmy')&&r.stageId==='initial');
 a.ok(x.total.historicalLeads>=3);a.deepEqual(jimmy.historicalLead.composition,['Patrat']);a.equal(jimmy.slots[0].missing.species,true);a.ok(x.total.missingSpecies>=3);
 a.ok(x.rows.filter(r=>r.stageId!=='initial').every(r=>r.historicalLead===null));
});
test('recorded group evidence is counted once per recorded encounter and not assigned to source trainers',()=>{
 const actual=require('../routes/unova-dragonspiral-tower.json'),x=audit([actual]);
 a.equal(x.total.recordedGroupBattles,7);a.equal(x.total.recordedGroupSlots,9);a.equal(x.recordedGroups.length,2);
 a.equal(x.total.missingSpecies,9);a.equal(x.rows.filter(r=>r.stageId==='initial').reduce((n,r)=>n+r.slots.filter(s=>s.missing.species).length,0),9);a.equal(x.rows.filter(r=>r.stageId!=='initial').reduce((n,r)=>n+r.slots.filter(s=>s.missing.species).length,0),0);a.deepEqual(actual.trainers.filter(t=>t.id.endsWith(':grunt-1')||t.id.endsWith(':grunt-2')||t.id.endsWith(':grunt-3')||t.id.endsWith(':grunt-6')||t.id.endsWith(':grunt-7')||t.id.endsWith(':grunt-8')||t.id.endsWith(':grunt-9')).flatMap(t=>t.team.map(p=>p.species)),Array(9).fill(null));for(const t of actual.trainers.filter(t=>t.rematchStages?.length)){const s=t.rematchStages.find(s=>s.stage==='8 Badges');a.equal(s.team.length,6);a.ok(s.team.every(p=>p.species));a.match(s.source,/oldid=/);a.match(s.teamStatus,/not independently verified/);}a.equal(x.recordedGroups[0].rows[0].candidates.length,3);
});
