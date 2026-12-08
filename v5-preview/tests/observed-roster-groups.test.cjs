const {test}=require('node:test'),assert=require('node:assert/strict'),A=require('../v5-route-tools.js');
const slot=(species,level)=>({species,level}),trainer=(id,floor,team)=>({id,floor,team}),battle=(order,team)=>({order,team,clip:'sample',start:0,end:1});
const route={trainers:[trainer('a','4F',[slot(null,34)]),trainer('b','4F',[slot(null,34)]),trainer('c','6F',[slot(null,34)]),trainer('d','4F',[slot('Liepard',34)])],gameplayEvidence:{battleGroups:[{floor:'4F',sourceIds:['a','b'],battles:[battle(1,[slot('Watchog',34)]),battle(2,[slot('Scraggy',34)])]}]}};
test('compatible group coverage retains all possible NPC identities and never assigns encounter order to source IDs',()=>{const g=A.observedRosterGroups(route)[0];assert.equal(g.complete,true);assert.equal(g.observedSlots,2);assert.deepEqual(g.rows.map(b=>b.candidates),[['a','b'],['a','b']]);assert.equal(route.trainers[0].team[0].species,null);});
test('floor, level, team size and already known species restrict compatibility',()=>{const r={...route,gameplayEvidence:{battleGroups:[{floor:'4F',sourceIds:['a','c','d'],battles:[battle(1,[slot('Watchog',34)]),battle(2,[slot('Liepard',34)]),battle(3,[slot('Scraggy',33)])]}]}};const g=A.observedRosterGroups(r)[0];assert.equal(g.complete,false);assert.deepEqual(g.rows.map(b=>b.candidates),[['a'],['a','d'],[]]);});
test('matching counts alone cannot establish complete group coverage',()=>{const r={...route,gameplayEvidence:{battleGroups:[{floor:'4F',sourceIds:['a','d'],battles:[battle(1,[slot('Watchog',34)]),battle(2,[slot('Scraggy',34)])]}]}};assert.equal(A.observedRosterGroups(r)[0].complete,false);});
test('different roster orders can be compared as level and known-species multisets',()=>{const r={trainers:[trainer('a','4F',[slot('Watchog',33),slot(null,34)])],gameplayEvidence:{battleGroups:[{floor:'4F',sourceIds:['a'],battles:[battle(1,[slot('Scraggy',34),slot('Watchog',33)])]}]}};assert.equal(A.observedRosterGroups(r)[0].complete,true);});


test('duplicate source identities and non-initial or special battle records cannot establish group coverage',()=>{
 const g={floor:'4F',sourceIds:['a'],battles:[battle(1,[slot('Watchog',34)])]};
 const source=trainer('a','4F',[slot(null,34)]);
 for(const trainers of [[source,source],[{...source,postStoryOnly:true}],[{...source,partnerTeam:[slot('Pikachu',34)]}],[{...source,conditionalStoryRosters:[{}]}],[{...source,team:null}]]){
  const x=A.observedRosterGroups({trainers,gameplayEvidence:{battleGroups:[g]}})[0];assert.equal(x.complete,false);assert.deepEqual(x.rows[0].candidates,[]);
 }
 const x=A.observedRosterGroups({trainers:[source],gameplayEvidence:{battleGroups:[{...g,sourceIds:['a','a']}]}})[0];assert.equal(x.complete,false);
});
test('recorded group rewards preserve evidence and unknown amounts',()=>{
 const g={...route.gameplayEvidence.battleGroups[0],battles:[{...battle(1,[slot('Watchog',34)]),reward:1360,rewardEvidence:'Direct victory message'},{...battle(2,[slot('Scraggy',34)]),reward:-1}]};
 const rows=A.observedRosterGroups({...route,gameplayEvidence:{battleGroups:[g]}})[0].rows;
 assert.equal(rows[0].reward,1360);assert.equal(rows[0].rewardEvidence,'Direct victory message');assert.equal(rows[1].reward,null);assert.equal(rows[1].rewardEvidence,null);
 const ui=require('node:fs').readFileSync(require.resolve('../v5-route-library-ui.js'),'utf8'),start=ui.indexOf('function observedGroupRewardMarkup('),end=ui.indexOf('function observedGroupPrep(',start);
 const render=new Function('money','esc',ui.slice(start,end)+';return observedGroupRewardMarkup;')(n=>String(n),String);
 assert.match(render(rows[0]),/1360.*Recorded\/source-listed reward/);assert.match(render(rows[0]),/Direct victory message/);assert.match(render(rows[1]),/Reward amount not recorded/);assert.match(render(rows[1]),/Reward evidence not recorded/);assert.ok(ui.includes('+observedGroupRewardMarkup(b)+rosterCards(b.team)'));
});
