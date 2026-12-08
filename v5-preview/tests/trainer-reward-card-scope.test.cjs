const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),A=require('../v5-route-tools.js');
const ui=fs.readFileSync(require.resolve('../v5-route-library-ui.js'),'utf8');
const start=ui.indexOf('function trainerStageRewardLabel('),end=ui.indexOf('function stageMetadata(',start);
a.ok(start>=0&&end>start);
const label=new Function('A','money',ui.slice(start,end)+';return trainerStageRewardLabel;')(A,n=>n+' Pokéyen');
test('initial payout caveats and unresolved stage remain visible without leaking to rematches',()=>{
 const t={stageUnresolved:true,rewardStatus:'Source-listed payout; stage unverified',listedReward:400,team:[],rematchStages:[{stage:'Later',team:[],listedReward:800}]};
 const [initial,later]=A.battleStages(t);
 a.match(label(t,initial),/400 Pokéyen listed · Battle stage unassigned · Source-listed payout; stage unverified/);
 a.equal(label(t,later),'800 Pokéyen listed');a.equal(label({}, {id:'initial',listedReward:0}),'0 Pokéyen listed');
 a.equal(label({}, {id:'initial',listedReward:null}),'Reward unknown');
 a.equal(label({}, {id:'initial',listedReward:undefined}),'Reward unknown');
});
test('post-story and conditional opponents do not get fictitious initial payout',()=>{
 a.equal(label({postStoryOnly:true},{id:'initial',listedReward:123}),'No initial story battle');
 const t={conditionalStoryRosters:[{id:'a',label:'Condition',opponent:'Opponent',source:'https://example.test/condition',listedReward:25,team:[{species:'Pikachu',level:9}]}]};
 a.equal(label(t,{id:'initial',listedReward:999}),'See condition-specific listed rewards');
 a.equal(label(t,{id:'rematch:Later',listedReward:100}),'100 Pokéyen listed');
});
test('lookup, compact area rows, full roster and preparation use the scoped payout formatter',()=>{
 for(const marker of ['trainerStageRewardLabel(x.trainer,s)','trainerStageRewardLabel(x,{id:',"trainerStageRewardLabel(x,{...s,id:",'trainerStageRewardLabel(t,s)','trainerStageRewardLabel(t,selected)','trainerStageRewardLabel(t,stages.find(x=>x.id===stage))','listed for this condition'])a.ok(ui.includes(marker),marker);
});
