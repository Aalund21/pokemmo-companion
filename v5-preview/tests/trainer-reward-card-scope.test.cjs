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
 for(const marker of ['trainerStageRewardLabel(x.trainer,s)','trainerStageRewardLabel(x,{id:',"trainerStageRewardLabel(x,{...s,id:",'trainerStageRewardLabel(t,s)','trainerStageRewardLabel(t,selected)','listed for this condition'])a.ok(ui.includes(marker),marker);
});

test('reference-only preparation shares stage controls but skips matchup calculation',()=>{
 const begin=ui.indexOf('function prepPanel('),end=ui.indexOf('function connectionPanel(',begin),stages=[{id:'initial',stage:'Story'},{id:'rematch:Later',stage:'Later'}],calls=[];
 const prefs={prepStage:'initial'},deps={A:{battleStages:()=>stages,selectBattleStage:(tr,stage)=>({battleStage:stage,battleFormat:tr.battleFormat}),conditionalStoryRosters:tr=>tr.conditionalStoryRosters||[]},prefs:()=>prefs,v5Data:()=>[],V:()=>({drafts:{}}),selectedStarter:()=>'',V5TeamTools:{trainerPreparation:()=>{calls.push('matchups');return {known:0,unknown:0,teamSize:0,rows:[]}}},esc:String,card:(title,body)=>title+body,initialTrainerLocation:()=>'<location>',select:()=>'<stage>',trainerStageRewardLabel:(_,s)=>s.stage,stageMetadata:s=>s.stage,btn:()=>''};
 for(const name of ['brycenEvidencePanel','trainerRewardPanel','selectedVariantDetails','historicalRosterDetails','dec03TrainerPanel','rematchRegistration','trainerStoryLinks','rematchGuidePanel','regionalStarterForm','observedGroupPrep','recordedRosterPanel','storyPanel','counterTeamPanel','ownedCounterPanel'])deps[name]=()=> '';
 const render=new Function(...Object.keys(deps),ui.slice(begin,end)+';return prepPanel;')(...Object.values(deps)),r={region:'Unova',name:'Area'};
 for(const trainer of [{name:'Conditional',conditionalStoryRosters:[{}]},{name:'Post-story',postStoryOnly:true},{name:'Doubles',battleFormat:'doubles'}]){
  const h=render(r,trainer);a.match(h,/automatic singles counter predictions are withheld/);a.match(h,/<location>/);a.match(h,/data-library-stage/);a.equal(calls.length,0);
 }
 const h=render(r,{name:'Ordinary'});a.match(h,/slots with matchup data/);a.match(h,/data-library-stage/);a.deepEqual(calls,['matchups']);
 prefs.prepStage='rematch:Later';const later=render(r,{name:'Post-story',postStoryOnly:true});a.match(later,/slots with matchup data/);a.deepEqual(calls,['matchups','matchups']);
});

test('multiple roster sections reuse one render-local reference lookup; next render reads fresh imports',()=>{
 const a0=ui.indexOf('function rosterReferenceReader('),a1=ui.indexOf('function panelEvidence(',a0),b0=ui.indexOf('function rosterSectionMarkup('),b1=ui.indexOf('function dec03ItemPanel(',b0);
 const reads={species:0,moves:0,index:0},imports={species:[{name:'Pikachu',types:['ELECTRIC']}],moves:[{name:'Thunderbolt',type:'ELECTRIC',skill_damage_type:'Special'}]};
 const row={label:'Roster',kind:'team',team:[{species:'Pikachu',moves:['Thunderbolt'],level:12}]};
 const stages=[{id:'initial',stage:'Story'},{id:'rematch:Later',stage:'Later'}],routes={...A,battleStages:()=>stages,trainerRosterSections:()=>[row,row],trainerMoveIndex:rows=>{reads.index++;return A.trainerMoveIndex(rows)}};
 const deps={A:routes,v5Data:k=>{reads[k]++;return imports[k]},esc:String,L:(_,label)=>label,money:String,brycenEvidencePanel:()=>'',dec03TrainerPanel:()=>'',trainerStageRewardLabel:()=>'',stageMetadata:()=>''};
 const api=new Function(...Object.keys(deps),ui.slice(a0,a1)+ui.slice(b0,b1)+';return {rosterReferenceReader,fullRoster,rosterSectionMarkup};')(...Object.values(deps));
 const t={id:'trainer'},r={id:'area'},refs=api.rosterReferenceReader();
 a.deepEqual(reads,{species:0,moves:0,index:0});
 const first=api.fullRoster(t,r,refs);a.match(first,/ELECTRIC/);a.match(first,/Thunderbolt/);a.equal(api.fullRoster(t,r,refs),first);a.deepEqual(reads,{species:1,moves:1,index:1});
 imports.species=[{name:'Pikachu',types:['NORMAL']}];imports.moves=[];const second=api.fullRoster(t,r);a.match(second,/NORMAL/);a.deepEqual(reads,{species:2,moves:2,index:2});a.notEqual(first,second);
 const blank=api.rosterReferenceReader();api.rosterSectionMarkup({label:'Unknown',issue:'Missing roster'},r,t,'initial',blank);a.deepEqual(reads,{species:2,moves:2,index:2});
 a.match(ui,/fullRoster\(x,r,getRosterReferences\)/);
});
