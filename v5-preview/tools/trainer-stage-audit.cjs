/* Offline, read-only trainer coverage audit. A missing field is not evidence that an opponent has none. */
'use strict';
const A=require('../v5-route-tools.js');
const H=require('../v5-historical-roster.js');
const named=x=>typeof x==='string'&&x.trim().length>0;
const validLevel=x=>Number.isInteger(x)&&x>=1&&x<=100;
const validReward=x=>Number.isInteger(x)&&x>=0;
function audit(routes,reference={}){
 const required=new Set(),rows=[],issues=[],regions={},seenAreas=new Set();
 for(const o of reference.objectives||[])if(o.classification==='mandatory'&&['battle','battle-all'].includes(o.kind))for(const t of o.targets||[])if(t[0]==='trainers')required.add(JSON.stringify([o.areaId,t[1]]));
 const counts=()=>({trainers:0,stages:0,sections:0,unresolvedSections:0,missingSpecies:0,missingLevels:0,missingMoves:0,missingAbility:0,missingHeldItem:0,unknownRewards:0,unassignedBattleStages:0,unassignedRewardAmounts:0,listedRematchWithoutStages:0,unknownRematchStatus:0,stageErrors:0,historicalLeads:0,historicalSpeciesEntries:0,historicalConflicts:0,historicalUnassigned:0,recordedGroupBattles:0,recordedGroupSlots:0});
 const total=counts(),historical=[],recordedGroups=[];
 function inc(region,key,n=1){total[key]+=n;region[key]+=n;}
 for(const route of routes){
  if(seenAreas.has(route.id))throw Error('Duplicate area '+route.id);seenAreas.add(route.id);
  const region=regions[route.region]??=counts(),ts=route.trainers||[],ids=new Map();
  for(const t of ts)ids.set(t.id,(ids.get(t.id)||0)+1);
  for(const g of A.observedRosterGroups(route)){
   const valid=g.rows.filter(b=>b.valid);inc(region,'recordedGroupBattles',valid.length);inc(region,'recordedGroupSlots',g.observedSlots);
   recordedGroups.push({areaId:route.id,region:route.region,floor:g.floor,label:g.label,complete:g.complete,rows:g.rows.map(b=>({order:b.order,team:b.team,clip:b.clip,reward:b.reward,rewardEvidence:b.rewardEvidence,candidates:b.candidates,valid:b.valid}))});
  }
  const seen=new Set();
  for(const t of ts){
   if(ids.get(t.id)!==1){if(!seen.has(t.id))issues.push({areaId:route.id,trainerId:t.id,reason:'Duplicate trainer identity'});seen.add(t.id);continue;}
   inc(region,'trainers');const lead=H.evidence(route,t,'initial');
   if(lead){inc(region,'historicalLeads');inc(region,'historicalSpeciesEntries',lead.composition.length);if(lead.conflict)inc(region,'historicalConflicts');if(lead.stageUnassigned)inc(region,'historicalUnassigned');historical.push({areaId:route.id,trainerId:t.id,trainer:t.name,region:route.region,...lead});}
   let stages;
   try{stages=A.battleStages(t);}catch(e){inc(region,'stageErrors');issues.push({areaId:route.id,trainerId:t.id,reason:e.message});continue;}
   if(t.rematchListed===true&&!stages.some(s=>s.id!=='initial'))inc(region,'listedRematchWithoutStages');
   if(t.rematchListed!==true&&t.rematchListed!==false)inc(region,'unknownRematchStatus');
   for(const stage of stages){
    // Post-story opponents have no initial encounter to verify.
    if(stage.id==='initial'&&t.postStoryOnly===true)continue;
    inc(region,'stages');const initial=stage.id==='initial',unassigned=initial&&t.stageUnresolved===true;if(unassigned)inc(region,'unassignedBattleStages');let sections;
    try{sections=A.trainerRosterSections(t,stage.id);}catch(e){inc(region,'stageErrors');issues.push({areaId:route.id,trainerId:t.id,stageId:stage.id,reason:e.message});continue;}
    const conditional=sections.some(s=>s.kind==='condition');
    if(!conditional&&!validReward(stage.listedReward))inc(region,'unknownRewards');if(unassigned&&validReward(stage.listedReward))inc(region,'unassignedRewardAmounts');
    for(const [index,section] of sections.entries()){
     inc(region,'sections');if(section.issue)inc(region,'unresolvedSections');
     if(section.kind==='condition'&&!validReward(section.listedReward))inc(region,'unknownRewards');
     const slots=(section.team||[]).map((p,i)=>{
      const missing={species:!named(p.species),level:!validLevel(p.level),moves:!Array.isArray(p.moves)||!p.moves.length||p.moves.some(m=>!named(m)),ability:!named(p.ability),heldItem:!Object.hasOwn(p,'heldItem')||(p.heldItem!==null&&!named(p.heldItem))};
      for(const [key,flag] of Object.entries(missing))if(flag)inc(region,{species:'missingSpecies',level:'missingLevels',moves:'missingMoves',ability:'missingAbility',heldItem:'missingHeldItem'}[key]);
      return {slot:i+1,species:p.species??null,level:p.level??null,missing};
     });
     const reward=section.kind==='condition'?section.listedReward:section.kind==='partner'?null:stage.listedReward;
     const rewardScope=section.kind==='partner'?'not separately attributed':section.kind==='condition'?'conditional encounter':unassigned?'unassigned source stage':'battle stage';
     const originalRewardStatus=section.kind==='partner'||section.kind==='condition'?null:initial&&named(t.rewardStatus)?t.rewardStatus:null;
     const rewardStatus=section.kind==='partner'?'Not separately attributed':!validReward(reward)?'Not recorded':unassigned?'Source-listed amount; battle stage unassigned': 'Source-listed amount; not a current payout guarantee';
     if(section.issue||slots.some(s=>Object.values(s.missing).some(Boolean))||(!validReward(reward)&&section.kind!=='partner'))rows.push({areaId:route.id,region:route.region,area:route.name,trainerId:t.id,trainer:t.name,stageId:stage.id,stage:stage.stage,sectionIndex:index,section:section.label,kind:section.kind,starter:section.starter??null,mandatory:stage.id==='initial'&&required.has(JSON.stringify([route.id,t.id])),source:section.source||stage.source||route.source?.revision||route.source?.url||null,listedReward:validReward(reward)?reward:null,rewardScope,rewardStatus,originalRewardStatus,stageUnassigned:unassigned,historicalLead:initial&&lead?{composition:lead.composition,sources:lead.sources,stageUnassigned:lead.stageUnassigned,conflict:lead.conflict}:null,issue:section.issue,slots});
    }
   }
  }
 }
 rows.sort((a,b)=>Number(b.mandatory)-Number(a.mandatory)||a.region.localeCompare(b.region)||a.areaId.localeCompare(b.areaId)||a.trainerId.localeCompare(b.trainerId)||a.stageId.localeCompare(b.stageId)||a.sectionIndex-b.sectionIndex);
 return {total,regions,rows,issues,historical,recordedGroups};
}
module.exports={audit};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),dir=path.join(__dirname,'..');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(dir,'v5-route-data.js'),'utf8')+'\nV5Routes;');
 const reference=JSON.parse(fs.readFileSync(path.join(dir,'reference','challenge-reference.json'),'utf8'));
 const result=audit(routes,reference);
 console.log(JSON.stringify(process.argv.includes('--all')?result:{total:result.total,regions:result.regions,issues:result.issues,mandatory:result.rows.filter(r=>r.mandatory),historical:result.historical,recordedGroups:result.recordedGroups},null,2));
}
