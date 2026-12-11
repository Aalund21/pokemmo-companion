import { makeTeamCoverage } from './team-coverage-reference.mjs';
// Offline type-only recommendation; not damage simulation. Caller supplies reviewed current moves, learnability, regional access, cost, HM/utility replacement safety and level caps. No mutation or game access.
export function recommendMoveChanges(team,targets,options,policy){
 const coverage=makeTeamCoverage();
 const baseline=coverage.analyze(team,targets);
 const positive=n=>Number.isFinite(n)&&n>0;
 if(!Array.isArray(options)||!Number.isSafeInteger(policy?.budget)||policy.budget<0||!Number.isSafeInteger(policy?.levelCap)||policy.levelCap<1||policy.levelCap>100)throw TypeError("Invalid move recommendation policy");
 const validId=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 const recommendations=[],blocked={invalid:0,unavailable:0,protected:0,duplicate:0,noImprovement:0};
 const seen=new Set();
 for(const o of options){
   if(!o||!validId(o.memberId)||!validId(o.move?.id)||!coverage.types.includes(o.move.type)||!["physical","special"].includes(o.move.category)||!positive(o.move.power)||!Number.isSafeInteger(o.cost)||o.cost<0||!Number.isSafeInteger(o.minLevel)||o.minLevel<1){blocked.invalid++;continue;}
   const member=team.find(m=>m.id===o.memberId);
   if(!member||!Number.isSafeInteger(member.level)||member.level<1||member.level>policy.levelCap||o.minLevel>member.level||o.cost>policy.budget||o.learnabilityReviewed!==true||o.progressionReviewed!==true||o.available!==true||o.move.reviewed!==true||o.move.available!==true){blocked.unavailable++;continue;}
   if(member.moves.some(m=>m.id===o.move.id)){blocked.duplicate++;continue;}
   // No implicit replacement of an HM, utility move or unknown slot. Require explicit review.
   const slots=member.moves.length<4?[null]:member.moves.filter(m=>m.replacementReviewed===true&&m.protected===false).map(m=>m.id);
   if(!slots.length){blocked.protected++;continue;}
   for(const slot of slots){
     const k=JSON.stringify([o.memberId,o.move.id,slot]);
     if(seen.has(k)){blocked.duplicate++;continue;}seen.add(k);
     const updated=team.map(m=>m.id===member.id?{...m,moves:[...m.moves.filter(x=>x.id!==slot),o.move]}:m);
     const result=coverage.analyze(updated,targets);
     const improved=[],worsened=[],newSuper=[],lostSuper=[];
     for(let i=0;i<result.offense.length;i++){
       const old=baseline.offense[i],next=result.offense[i];
       if(old.best===null||next.best===null)continue;
       if(next.best>old.best)improved.push(next.id);
       if(next.best<old.best)worsened.push(next.id);
       if(next.best>=2&&old.best<2)newSuper.push(next.id);
       if(next.best<2&&old.best>=2)lostSuper.push(next.id);
     }
     if(!improved.length){blocked.noImprovement++;continue;}
     const neutralGain=result.counts.neutral+result.counts.super-baseline.counts.neutral-baseline.counts.super;
     // Role fit is only a secondary indicator, not a damage estimate.
     const attack=member.attack,special=member.specialAttack;
     const roleFit=positive(attack)&&positive(special)?(o.move.category==="physical"?attack:special)/Math.max(attack,special):null;
     recommendations.push({memberId:member.id,moveId:o.move.id,replaces:slot,cost:o.cost,superGain:result.counts.super-baseline.counts.super,neutralGain,newSuper,lostSuper,improved,worsened,roleFit,requiresReview:true});
   }
 }
 recommendations.sort((a,b)=>b.superGain-a.superGain||b.neutralGain-a.neutralGain||a.worsened.length-b.worsened.length||b.improved.length-a.improved.length||(b.roleFit??-1)-(a.roleFit??-1)||a.cost-b.cost||a.moveId.localeCompare(b.moveId));
 return {recommendations,blocked,typeOnly:true,autoApply:false};
}
