import { berryRunProgress } from './berry-run-progress.mjs';
// Local multi-action visit workflow. Stable reviewed occurrence IDs and cycle identities, no inferred readiness or automatic inventory changes. Caller supplies trusted reviewed route, durations, canonical event IDs and private scoped persistence. Snapshots are serializable, not automatically saved. No live log access. Replan must preserve occurrence identity and dependencies.
export function compileBerryWorkflow(route,visits,runId){
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 if(!route||!key(route.scope)||!key(runId)||!Number.isSafeInteger(route.start)||!Array.isArray(route.route)||!Array.isArray(visits)||visits.length!==route.route.length)throw Error("Invalid run workflow");
 const ids=new Set(),seen=new Map(),tasks=[];
 for(let i=0;i<route.route.length;i++){
   const stop=route.route[i],visit=visits[i];
   if(!visit||visit.stopId!==stop.id||visit.reviewed!==true||!Array.isArray(visit.actions)||!visit.actions.length||visit.actions.length>2000||!Number.isSafeInteger(stop.arrive)||!Number.isSafeInteger(stop.end)||stop.end<=stop.arrive||!Array.isArray(stop.targetIds))throw Error("Review each visit workflow and duration");
   const physical=new Set(stop.targetIds),visited=new Set();let total=0;
   for(const a of visit.actions){
     if(!a||!key(a.id)||ids.has(a.id)||!physical.has(a.plotId)||!key(a.cycleId)||!["harvest","plant","water","collect"].includes(a.action)||!Number.isSafeInteger(a.seconds)||a.seconds<1||!Array.isArray(a.requires)||new Set(a.requires).size!==a.requires.length||a.requires.some(id=>!seen.has(id)||seen.get(id).plotId!==a.plotId)||!Array.isArray(a.labels)||a.labels.some(s=>typeof s!=="string"||!s.trim()||s.length>100))throw Error("Invalid action occurrence");
     const previous=tasks.filter(t=>t.plotId===a.plotId).at(-1);
     if(previous&&!a.requires.includes(previous.id))throw Error("Sequential plot actions require their preceding occurrence");
     if(!previous&&a.action!==stop.action)throw Error("First plot action must match planned visit");
     if(previous&&(previous.action==="collect"||a.action==="collect"||a.action==="harvest"&&previous.action!=="water"||a.action==="plant"&&previous.action!=="harvest"||a.action==="water"&&!["plant","water"].includes(previous.action)))throw Error("Invalid same-visit action sequence");
     if(previous&&a.action==="plant"&&a.cycleId===previous.cycleId)throw Error("Replant needs a new cycle identity");
     if(previous&&a.action==="water"&&a.cycleId!==previous.cycleId)throw Error("Watering cycle mismatch");
     ids.add(a.id);visited.add(a.plotId);total+=a.seconds;
     const t={id:a.id,plotId:a.plotId,cycleId:a.cycleId,action:a.action,requires:[...a.requires],labels:[...a.labels],stopId:stop.id,node:stop.node,location:stop.location,region:stop.region,legs:tasks.at(-1)?.stopId===stop.id?[]:stop.legs,seconds:a.seconds};
     tasks.push(t);seen.set(a.id,t);
   }
   if(visited.size!==physical.size||total>(stop.end-stop.arrive)/1000)throw Error("Visit targets or duration not covered");
 }
 return {scope:route.scope,runId,start:route.start,tasks,automaticGameActions:false};
}
export function advanceBerryWorkflow(plan,snapshot,input,evidence){
 const deny=reason=>({status:"blocked",reason,state:snapshot});
 if(!plan||!input||input.scope!==plan.scope||input.runId!==plan.runId||!Array.isArray(plan.tasks)||!Number.isSafeInteger(input.now)||input.now<plan.start)return deny("invalid-scope-or-run");
 const signature=t=>JSON.stringify([t.plotId,t.cycleId,t.action,t.node,t.requires]);
 const tasks=new Map(plan.tasks.map(t=>[t.id,t]));
 if(tasks.size!==plan.tasks.length)return deny("duplicate-task");
 const state=snapshot??{scope:plan.scope,runId:plan.runId,records:[],events:[],startedAt:plan.start};
 if(state.scope!==plan.scope||state.runId!==plan.runId||!Number.isSafeInteger(state.startedAt)||state.startedAt>input.now||!Array.isArray(state.records)||!Array.isArray(state.events)||state.records.length>10000||state.events.length>10000)return deny("invalid-resume");
 const records=new Map();
 for(const r of state.records){
   if(!r||typeof r.id!=="string"||records.has(r.id)||!["completed","skipped"].includes(r.status)||typeof r.signature!=="string"||!Number.isSafeInteger(r.at)||r.at<state.startedAt||r.at>input.now)return deny("invalid-history");
   if(tasks.has(r.id)&&signature(tasks.get(r.id))!==r.signature)return deny("occurrence-identity-changed");
   records.set(r.id,r);
 }
 const completed=id=>records.get(id)?.status==="completed";
 const remaining=plan.tasks.filter(t=>!records.has(t.id));
 const active=remaining[0]?.requires.every(completed)?remaining[0]:null;
 // A replan may omit prior tasks, but cannot silently omit prerequisites or count historical actions as current work.
 if(plan.tasks.some(t=>t.requires.some(id=>!tasks.has(id)&&!completed(id))))return deny("missing-prerequisite");
 if(plan.tasks.some(t=>completed(t.id)&&t.requires.some(id=>!completed(id)||records.get(id).at>records.get(t.id).at)))return deny("invalid-prerequisite-history");
 if(state.events.some(x=>typeof x!=="string")||new Set(state.events).size!==state.events.length)return deny("invalid-event-history");
 const present=()=>({completed:plan.tasks.filter(t=>completed(t.id)).length,skipped:plan.tasks.filter(t=>records.get(t.id)?.status==="skipped").length,total:plan.tasks.length});
 const view=(status,extra={})=>({status,state,nextTask:active,counts:present(),done:remaining.length===0,blockedTasks:remaining.filter(t=>t.requires.some(id=>records.get(id)?.status==="skipped")).map(t=>t.id),...extra});
 if(input.type==="inspect")return view(active?"ready":remaining.length?"dependency-blocked":"finished");
 if(input.type!=="manual"&&input.type!=="skip"&&input.type!=="chat-candidate"&&input.type!=="review-chat")return deny("unknown-action");
 if(!active||input.taskId!==active.id)return deny("review-active-task");
 if(input.type==="skip"&&input.confirmed!==true)return deny("confirm-skip");
 if(input.type!=="skip"){
   if(input.type!=="chat-candidate"&&active.requires.some(id=>records.get(id).at>input.at))return deny("action-before-prerequisite");
   // Reuse existing evidence guards, mapping only the current occurrence, never all similar plots.
   const mini={scope:plan.scope,start:state.startedAt,route:[{id:active.stopId,action:active.action,targetIds:[active.id]}]};
   const result=berryRunProgress(mini,{scope:plan.scope,runId:plan.runId,completed:[],skipped:[],events:state.events},{...input,stopId:active.stopId,targetId:active.id,targetReferences:[{id:active.id,reviewed:true,labels:active.labels}]},evidence);
   if(result.status==="blocked")return deny(result.reason);
   if(input.type==="chat-candidate")return view("candidate",{candidate:result.candidate});
   if(result.status!=="reviewed")return deny("action-not-reviewed");
   if(input.type==="review-chat"){
     if(typeof input.canonicalEventId!=="string"||!input.canonicalEventId||input.canonicalEventId.length>128||input.canonicalEventReviewed!==true||state.events.includes("canonical:"+input.canonicalEventId))return deny("canonical-event-review");
     input={...input,eventKeys:[result.reviewedEvent.key,"canonical:"+input.canonicalEventId]};
   }
 }
 const next={...state,records:[...state.records,{id:active.id,signature:signature(active),status:input.type==="skip"?"skipped":"completed",at:input.type==="skip"?input.now:input.at}],events:[...state.events,...(input.type==="review-chat"?input.eventKeys:[])]};
 return advanceBerryWorkflow(plan,next,{scope:plan.scope,runId:plan.runId,now:input.now,type:"inspect"},evidence);
}
