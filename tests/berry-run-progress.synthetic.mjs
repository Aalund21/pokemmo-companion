import { berryRunProgress } from '../v5-preview/berry-run-progress.mjs';
import evidence from '../v5-preview/v5-evidence.js';
function progressTests(progress,engine){
 const start=1000000000,now=start+60000;
 const run={scope:"s",start,route:[{id:"bed",action:"harvest",targetIds:["p1","p2"]},{id:"wild",action:"collect",targetIds:["w"]}]};
 const base={scope:"s",runId:"run",now,stopId:"bed",type:"chat-candidate",importAuthorized:true,personalScopeReviewed:true,sourceScope:"s",importId:"file-a",row:{line:1,channel:"system",text:"You harvested 5 x Leppa Berry!"},targetReferences:[{id:"p1",reviewed:true,labels:["Leppa Berry"]},{id:"p2",reviewed:true,labels:["Leppa Berry"]}],usedEventKeys:[]};
 const review={...base,type:"review-chat",targetId:"p1",confirmed:true,locationConfirmed:true,targetIdentityReviewed:true,at:now,quantity:5};
 const r=(input=base,prev=null)=>progress(run,prev,input,engine),first=r(review);
 const second=r({...review,targetId:"p2",row:{...base.row,line:2}},first.state);
 const tests=[
 ["ambiguous message suggests both",()=>r().candidate.targetIds.length===2],
 ["candidate not applied",()=>r().completedTargets===0],
 ["explicit target completion",()=>first.completedTargets===1&&first.nextStop.id==="bed"],
 ["second plot advances stop",()=>second.nextStop.id==="wild"&&second.completedTargets===2],
 ["replay blocked",()=>r({...review,targetId:"p2"},first.state).reason==="duplicate-chat-event"],
 ["cross run replay blocked",()=>r({...review,usedEventKeys:[first.reviewedEvent.key]}).reason==="duplicate-chat-event"],
 ["wrong scope",()=>r({...base,sourceScope:"other"}).status==="blocked"],
 ["unapproved import",()=>r({...base,importAuthorized:false}).status==="blocked"],
 ["non-system excluded",()=>r({...base,row:{...base.row,channel:"global"}}).status==="blocked"],
 ["quantity mismatch",()=>r({...review,quantity:6}).reason==="quantity-mismatch"],
 ["location review required",()=>r({...review,locationConfirmed:false}).status==="blocked"],
 ["wrong item",()=>r({...base,row:{...base.row,text:"You harvested 5 x Oran Berry!"}}).status==="blocked"],
 ["not active stop",()=>r({...base,stopId:"wild"}).status==="blocked"],
 ["manual fallback",()=>r({scope:"s",runId:"run",now,stopId:"bed",type:"manual",targetId:"p1",confirmed:true,locationConfirmed:true,at:now}).completedTargets===1],
 ["skip distinct from completion",()=>r({...base,type:"skip",targetId:"p1",confirmed:true}).completedTargets===0],
 ["wild pickup completion",()=>{const x=r({...review,stopId:"wild",targetId:"w",row:{line:3,channel:"system",text:"You obtained 1 x Razz Berry!"},targetReferences:[{id:"w",reviewed:true,labels:["Razz Berry"]}],quantity:1},second.state);return x.done&&x.completedTargets===3}],
 ["no raw chat retained",()=>!JSON.stringify(first.state).includes("You harvested")],
 ["future timestamp rejected",()=>r({...review,at:now+1}).status==="blocked"],
 ["different run cannot resume",()=>r({...base,runId:"other"},first.state).status==="blocked"]
 ];for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Berry progress: '+progressTests(berryRunProgress,evidence)+' checks passed');
