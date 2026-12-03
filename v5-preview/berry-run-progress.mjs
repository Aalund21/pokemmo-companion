// Offline run progress bridge to existing provisional V5Evidence.logTrackerEvent. No live reading, inferred location or automatic whole-bed completion. Reviewed import scope, event identity and target references supplied upstream. Canonical dedup across import copies and persistence must be handled by caller; import/line keys alone do not identify a copied event. No raw chat stored, no actual inventory or reset writes.
export function berryRunProgress(run,previous,input,evidenceEngine){
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 const norm=x=>typeof x==="string"?x.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
 const fail=reason=>({status:"blocked",reason,state:previous});
 if(!run||!key(run.scope)||!Array.isArray(run.route)||!input||input.scope!==run.scope||!key(input.runId)||!Number.isSafeInteger(input.now)||!Number.isSafeInteger(run.start))return fail("invalid-run");
 const state=previous??{scope:run.scope,runId:input.runId,completed:[],skipped:[],events:[]};
 if(state.scope!==run.scope||state.runId!==input.runId||!Array.isArray(state.completed)||!Array.isArray(state.skipped)||!Array.isArray(state.events))return fail("scope-or-run-mismatch");
 const all=run.route.flatMap(s=>s.targetIds.map(id=>({id,stopId:s.id,action:s.action})));
 if(new Set(all.map(x=>x.id)).size!==all.length)return fail("ambiguous-targets");
 const next=()=>run.route.find(s=>s.targetIds.some(id=>!state.completed.includes(id)&&!state.skipped.includes(id)))??null;
 const active=next();
 const out=(status,patch={},extra={})=>{
   const updated={...state,...patch},stop=run.route.find(s=>s.targetIds.some(id=>!updated.completed.includes(id)&&!updated.skipped.includes(id)))??null;
   return {status,state:updated,nextStop:stop,done:!stop,completedTargets:updated.completed.length,totalTargets:all.length,...extra};
 };
 if(input.type==="inspect")return out("ready");
 if(!active)return out("finished");
 if(input.stopId!==active.id)return fail("review-active-stop");
 const outstanding=active.targetIds.filter(id=>!state.completed.includes(id)&&!state.skipped.includes(id));
 if(input.type==="skip"){
   if(input.confirmed!==true||!outstanding.includes(input.targetId))return fail("confirm-skip");
   return out("skipped",{skipped:[...state.skipped,input.targetId]});
 }
 if(input.type==="manual"){
   if(input.confirmed!==true||input.locationConfirmed!==true||!outstanding.includes(input.targetId)||!Number.isSafeInteger(input.at)||input.at<run.start||input.at>input.now)return fail("review-manual-action");
   return out("reviewed",{completed:[...state.completed,input.targetId]});
 }
 if(input.type!=="chat-candidate"&&input.type!=="review-chat")return fail("unknown-action");
 // Only an already imported, user-authorized System line is accepted. No file or client access.
 if(input.importAuthorized!==true||input.personalScopeReviewed!==true||input.sourceScope!==run.scope||!key(input.importId)||!Number.isSafeInteger(input.row?.line)||input.row.line<1||input.row.channel!=="system"||!evidenceEngine||typeof evidenceEngine.logTrackerEvent!=="function")return fail("unapproved-chat-evidence");
 const parsed=evidenceEngine.logTrackerEvent(input.row);
 const expectedKind=active.action==="collect"?"item":active.action;
 if(!parsed||parsed.kind!==expectedKind||!["item","water","harvest"].includes(parsed.kind))return fail("no-matching-chat-action");
 if(!Array.isArray(input.targetReferences))return fail("missing-target-reference");
 const hits=outstanding.filter(id=>{
   const refs=input.targetReferences.filter(r=>r?.id===id&&r.reviewed===true);
   return refs.length===1&&Array.isArray(refs[0].labels)&&refs[0].labels.some(label=>norm(label)===norm(parsed.name));
 });
 const eventKey=JSON.stringify([input.importId,input.row.line]);
 if(state.events.includes(eventKey)||Array.isArray(input.usedEventKeys)&&input.usedEventKeys.includes(eventKey))return fail("duplicate-chat-event");
 if(!hits.length)return fail("no-matching-target");
 if(input.type==="chat-candidate")return out("candidate",{}, {candidate:{kind:parsed.kind,name:parsed.name,quantity:parsed.qty,targetIds:hits},requiresReview:true});
 if(input.confirmed!==true||input.locationConfirmed!==true||input.targetIdentityReviewed!==true||!hits.includes(input.targetId)||!Number.isSafeInteger(input.at)||input.at<run.start||input.at>input.now||!Array.isArray(input.usedEventKeys))return fail("review-chat-target");
 if(input.quantity!==undefined&&parsed.qty!==input.quantity)return fail("quantity-mismatch");
 // One reviewed message advances one explicitly identified target, never an entire bed by inference.
 return out("reviewed",{completed:[...state.completed,input.targetId],events:[...state.events,eventKey]},{reviewedEvent:{key:eventKey,targetId:input.targetId,at:input.at,kind:parsed.kind,quantity:parsed.qty,source:"reviewed-local-log"}});
}
