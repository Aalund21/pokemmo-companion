'use strict';
const test=require('node:test'),a=require('node:assert/strict'),A=require('../v5-route-tools.js');
test('trainer metadata audit counts canonical sections and explicit none or level ranges correctly',()=>{
 const full={species:'Known',level:50,moves:['A','B','C','D'],ability:'Ability',heldItem:null},range={...full,level:null,levelRange:{min:50,max:80}},partial={...full,moves:['Transform']},missing={species:'Gap',level:null,moves:[]};
 const r={id:'synthetic',name:'Area',region:'Sinnoh',source:{url:'https://example.com'},trainers:[{id:'first',name:'First',team:[full,range,partial,missing,{species:null}],listedReward:0,rematchListed:true},{id:'variant',name:'Variant',team:[{species:'Placeholder'}],teamVariants:[{starter:'Turtwig',team:[full],species:['Known']}],listedReward:0},{id:'later',name:'Later',postStoryOnly:true,team:[],listedReward:null,rematchStages:[{stage:'Later',team:[full],listedReward:0}]}]};
 const before=JSON.stringify(r),q=A.trainerDetailGaps([r]);a.equal(q.counts.knownSlots,6);a.equal(q.counts.stages,3);a.equal(q.counts.sections,3);a.equal(q.counts.missingLevel,1);a.equal(q.counts.missingMoves,1);a.equal(q.counts.partialMoves,1);a.equal(q.counts.missingAbility,1);a.equal(q.counts.missingItem,1);a.equal(q.counts.unlistedRematch,1);a.equal(q.regions.Sinnoh.knownSlots,6);a.equal(JSON.stringify(r),before);a.ok(q.rows.every(x=>x.slots.every(p=>p.species!=='Placeholder')));
});
test('metadata audit preserves partner and phase scope and excludes unresolved initial placeholders',()=>{
 const full={species:'Known',level:50,moves:['A','B','C','D'],ability:'Ability',heldItem:'None'},bad={...full,levelRange:{min:90,max:30},level:null,moves:['A',null],heldItem:''};
 const r={id:'a',name:'Area',region:'Kanto',trainers:[{id:'pair',name:'Pair',team:[full],partnerTeam:[bad],listedReward:0},{id:'phase',name:'Phase',team:[full],battlePhases:[{name:'First',team:[full]},{name:'Second',team:[bad]}],listedReward:0},{id:'unknown',name:'Unknown',team:[bad],stageUnresolved:true,listedReward:null}]};
 const q=A.trainerDetailGaps([r]);a.equal(q.counts.knownSlots,4);a.equal(q.counts.unresolvedSections,1);a.equal(q.counts.missingLevel,2);a.equal(q.counts.missingMoves,2);a.equal(q.counts.partialMoves,0);a.equal(q.counts.missingItem,2);a.ok(q.rows.some(x=>x.kind==='partner'));a.ok(q.rows.some(x=>x.kind==='phase'));a.ok(q.rows.some(x=>x.issue));
});
