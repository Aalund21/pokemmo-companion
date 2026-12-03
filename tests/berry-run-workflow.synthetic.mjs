import { compileBerryWorkflow, advanceBerryWorkflow } from '../v5-preview/berry-run-workflow.mjs';
import evidence from '../v5-preview/v5-evidence.js';
function workflowTests(compile,advance,evidence){
 const start=1000000000,now=start+60000;
 const route={scope:"s",start,route:[{id:"bed",node:"farm",location:"Test farm",region:"Unova",action:"harvest",targetIds:["p"],arrive:start,end:start+60000,legs:[]}]};
 const h={id:"h",plotId:"p",cycleId:"old",action:"harvest",seconds:10,requires:[],labels:["Leppa Berry"]};
 const p={id:"p-new",plotId:"p",cycleId:"new",action:"plant",seconds:10,requires:["h"],labels:["Leppa Berry"]};
 const w={id:"w",plotId:"p",cycleId:"new",action:"water",seconds:10,requires:["p-new"],labels:["Leppa Berry"]};
 const visits=[{stopId:"bed",reviewed:true,actions:[h,p,w]}],plan=compile(route,visits,"run");
 const base={scope:"s",runId:"run",now,type:"inspect"};
 const action=(id,type="manual",extra={})=>({...base,taskId:id,type,confirmed:true,locationConfirmed:true,at:now,...extra});
 const r=(input=base,state=null,pl=plan)=>advance(pl,state,input,evidence);
 const first=r(action("h")),second=r(action("p-new"),first.state),third=r(action("w"),second.state);
 const chat=action("h","review-chat",{importAuthorized:true,personalScopeReviewed:true,sourceScope:"s",importId:"import",row:{line:1,channel:"system",text:"You harvested 5 x Leppa Berry!"},targetIdentityReviewed:true,usedEventKeys:[],quantity:5,canonicalEventId:"event1",canonicalEventReviewed:true});
 const throws=f=>{try{f();return false}catch{return true}};
 const tests=[
 ["three actions one plot",()=>plan.tasks.length===3],
 ["harvest first",()=>r().nextTask.id==="h"],
 ["replant after harvest",()=>first.nextTask.id==="p-new"&&first.counts.completed===1],
 ["water after replant",()=>second.nextTask.id==="w"],
 ["finish all",()=>third.done&&third.counts.completed===3],
 ["no premature water",()=>r(action("w"),first.state).status==="blocked"],
 ["skip blocks dependent",()=>r(action("h","skip")).status==="dependency-blocked"],
 ["skip no credit",()=>r(action("h","skip")).counts.completed===0],
 ["replant new cycle required",()=>throws(()=>compile(route,[{...visits[0],actions:[h,{...p,cycleId:"old"},w]}],"run"))],
 ["water correct cycle",()=>throws(()=>compile(route,[{...visits[0],actions:[h,p,{...w,cycleId:"old"}]}],"run"))],
 ["duration validated",()=>throws(()=>compile(route,[{...visits[0],actions:[{...h,seconds:100},p,w]}],"run"))],
 ["missing dependency",()=>throws(()=>compile(route,[{...visits[0],actions:[h,{...p,requires:[]},w]}],"run"))],
 ["different action same ID blocked on replan",()=>r(base,first.state,{...plan,tasks:[{...plan.tasks[0],action:"water"}]}).reason==="occurrence-identity-changed"],
 ["new water occurrence not complete",()=>{const repl={...plan,tasks:[{...plan.tasks[2],id:"water-next",requires:[]}]};return r(base,first.state,repl).nextTask.id==="water-next"&&r(base,first.state,repl).counts.completed===0;}],
 ["resume same workflow",()=>r(base,JSON.parse(JSON.stringify(second.state))).nextTask.id==="w"],
 ["scope mismatch",()=>r({...base,scope:"other"},first.state).status==="blocked"],
 ["cross-run resume blocked",()=>r(base,{...first.state,runId:"other"}).status==="blocked"],
 ["chat candidate no progress",()=>r({...chat,type:"chat-candidate"}).counts.completed===0],
 ["reviewed chat advances",()=>r(chat).nextTask.id==="p-new"],
 ["canonical evidence gate",()=>r({...chat,canonicalEventReviewed:false}).reason==="canonical-event-review"],
 ["canonical copy replay",()=>r({...chat,importId:"copy"}, {...r(chat).state,records:[]}).reason==="canonical-event-review"],
 ["no raw chat snapshot",()=>!JSON.stringify(r(chat).state).includes("You harvested")],
 ["missing historical prerequisite",()=>r(base,null,{...plan,tasks:[plan.tasks[2]]}).reason==="missing-prerequisite"],
 ["no game action",()=>plan.automaticGameActions===false],
 ["dependent timestamp",()=>r(action("p-new","manual",{at:start}),first.state).reason==="action-before-prerequisite"],
 ["invalid completed history",()=>r(base,{...second.state,records:second.state.records.slice(1)}).reason==="invalid-prerequisite-history"],
 ["event history duplication",()=>r(base,{...first.state,events:["e","e"]}).reason==="invalid-event-history"]
 ];for(const [name,f] of tests)if(!f())throw Error(name);return tests.length;
}
console.log('Berry workflow: '+workflowTests(compileBerryWorkflow,advanceBerryWorkflow,evidence)+' checks passed');
