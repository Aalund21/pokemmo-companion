import { createScopedExportRouter } from './scoped-export-routing.mjs';
import { partitionOwnedExport } from './scoped-owned-export.mjs';
// Local atomic state transition reference, owned exports only. Caller authenticates installation owner, exact complete file digest and reviewed identity/timestamp mapping. Never persists raw dump, credentials or unreviewed fields; normalized private records are held locally. Save entire resulting state atomically via CAS; do not sync to public service. Conflicting cross-character copies are excluded from combined inventory views until refreshed. No filesystem access or live monitoring.
export function createScopedImportQueue(){
 const router=createScopedExportRouter(),key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x),hash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
 const int=x=>Number.isSafeInteger(x)&&x>=0,copy=x=>JSON.parse(JSON.stringify(x));
 const dest=(a,c=null)=>JSON.stringify([a,c]);
 function initial(owner){if(!key(owner))throw Error("Invalid local installation owner");return {owner,revision:0,pending:[],checkpoints:[],payloads:[],receipts:[]}}
 function transition(state,action,ctx){
   const deny=reason=>({ok:false,reason,state});
   if(!state||!key(state.owner)||state.owner!==ctx?.owner||ctx.localOwnerReviewed!==true||!int(state.revision)||state.revision>=Number.MAX_SAFE_INTEGER||action?.expectedRevision!==state.revision||!int(ctx.now)||!Array.isArray(state.pending)||!Array.isArray(state.checkpoints)||!Array.isArray(state.payloads)||!Array.isArray(state.receipts))return deny("scope-or-revision-conflict");
   const next=copy(state),done=(status,extra={})=>({ok:true,status,state:{...next,revision:state.revision+1},...extra});
   const row=next.pending.find(x=>x.id===action.id);
   if(action.type==="stage-owned"){
     const c=action.candidate;
     if(!key(action.id)||row||!c||!hash(c.digest)||!key(c.sourceId)||!key(c.fileId)||!int(c.exportedAt)||c.exportedAt>ctx.now||c.completeReadReviewed!==true||c.exportTimestampReviewed!==true||!["manual","automatic"].includes(c.readMode)||!Array.isArray(ctx.sources)||ctx.importAuthorized!==true||c.readMode==="automatic"&&ctx.automaticExportReadAuthorized!==true)return deny("invalid-staged-export");
     const source=ctx.sources.filter(s=>s?.id===c.sourceId&&s.folderApproved===true&&s.exportReadApproved===true);if(source.length!==1)return deny("source-not-approved");
     if(next.pending.some(x=>x.candidate.digest===c.digest))return deny("already-staged");
     if(next.receipts.length>=10000||next.pending.length>=20)return deny("local-queue-limit");
     const partition=partitionOwnedExport(action.normalized);
     if(partition.status!=="partitioned")return deny(partition.reason);
     // Source adapter must bind the normalized payload to the actual complete bytes; the queue never hashes invented data.
     if(ctx.payloadDigestBindingReviewed!==true)return deny("payload-digest-binding-unreviewed");
     const parts=partition.parts.map(p=>({kind:p.kind,schemaReviewed:true,completeReviewed:true,identity:copy(c.identities?.[p.kind]??null)}));
     const candidate={sourceId:c.sourceId,fileId:c.fileId,digest:c.digest,exportedAt:c.exportedAt,completeReadReviewed:true,exportTimestampReviewed:true,readMode:c.readMode,parts};
     next.pending.push({id:action.id,candidate,parts:partition.parts,battleBoxRequiresReview:partition.battleBoxRequiresReview,approval:null});
     return done("staged");
   }
   if(!row)return deny("unknown-pending-export");
   if(action.type==="discard"){next.pending=next.pending.filter(x=>x.id!==row.id);return done("discarded");}
   if(action.type==="confirm-owner"){
     if(action.confirmed!==true||action.digest!==row.candidate.digest||!key(action.accountId)||!key(action.characterId)||!Array.isArray(ctx.profiles)||!ctx.profiles.some(p=>p.accountId===action.accountId&&p.characterId===action.characterId&&p.ownerReviewed===true)||!int(action.expiresAt)||action.expiresAt<ctx.now||action.expiresAt-ctx.now>15*60*1000)return deny("confirm-exact-export-and-owner");
     if(row.approval&& (row.approval.accountId!==action.accountId||row.approval.characterId!==action.characterId))return deny("discard-and-review-again");
     row.approval={accountId:action.accountId,characterId:action.characterId,expiresAt:action.expiresAt};
     return done("owner-confirmed");
   }
   if(action.type==="commit"){
     const approvals=row.approval?row.candidate.parts.map(p=>({digest:row.candidate.digest,sourceId:row.candidate.sourceId,fileId:row.candidate.fileId,kind:p.kind,confirmed:true,...row.approval})):[];
     const plan=router.route(row.candidate,{...ctx,approvals,checkpoints:next.checkpoints});
     if(!["ready-for-atomic-import","duplicate"].includes(plan.status))return deny(plan.reason);
     const targets=plan.destinations.map(d=>[d.destination,d.kind]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
     const prior=next.receipts.find(r=>r.digest===plan.digest);
     if(prior&&JSON.stringify(prior.targets)!==JSON.stringify(targets))return deny("previously-imported-digest-owner-conflict");
     if(prior&&plan.status!=="duplicate")return deny("previously-imported-export");
     if(plan.status==="duplicate"){next.pending=next.pending.filter(x=>x.id!==row.id);return done("duplicate");}
     try{
       const checkpoints=router.commitPlan(plan,next.checkpoints,{atomicStoreAuthorized:ctx.atomicStoreAuthorized===true}).checkpoints;
       for(const d of plan.destinations.filter(d=>d.action==="import")){
         const part=row.parts.find(p=>p.kind===d.kind);if(!part)throw Error("Missing payload");
         next.payloads=next.payloads.filter(p=>p.destination!==d.destination||p.kind!==d.kind);
         next.payloads.push({destination:d.destination,kind:d.kind,digest:plan.digest,records:copy(part.records)});
       }
       next.checkpoints=checkpoints;
       // Detect stale copies of shared PC assets in another character's old snapshot. Never delete the other character's data silently.
       const account=JSON.parse(plan.destinations[0].destination)[0],owners=new Map(),conflicts=new Set();
       for(const p of next.payloads){if(JSON.parse(p.destination)[0]!==account)continue;for(const r of p.records){if(owners.has(r.object_id)&&owners.get(r.object_id)!==p.destination)conflicts.add(r.object_id);else owners.set(r.object_id,p.destination);}}
       next.receipts.push({digest:plan.digest,targets,exportedAt:plan.exportedAt});
       next.pending=next.pending.filter(x=>x.id!==row.id);
       return done("imported",{conflictCount:conflicts.size,affectedAccount:account});
     }catch(e){return deny("atomic-plan-rejected")}
   }
   return deny("unknown-action");
 }
 function accountView(state,account,character,ctx){
   if(state?.owner!==ctx?.owner||ctx.localOwnerReviewed!==true||!key(account)||!key(character)||!Array.isArray(ctx.profiles)||!ctx.profiles.some(p=>p.accountId===account&&p.characterId===character&&p.ownerReviewed===true))throw Error("Review account and character");
   const personal=state.payloads.find(p=>p.destination===dest(account,character)&&p.kind==="owned-character"),shared=state.payloads.find(p=>p.destination===dest(account)&&p.kind==="owned-account");
   const counts=new Map();
   for(const p of state.payloads.filter(p=>JSON.parse(p.destination)[0]===account))for(const r of p.records)counts.set(r.object_id,(counts.get(r.object_id)??0)+1);
   const conflictCount=[...counts.values()].filter(n=>n>1).length,project=p=>p?{records:p.records.filter(r=>counts.get(r.object_id)===1),digest:p.digest,excludedConflicts:p.records.filter(r=>counts.get(r.object_id)>1).length}:null;
   return copy({personal:project(personal),shared:project(shared),conflictCount,complete:!!personal&&!!shared&&conflictCount===0,progressInferred:false});
 }
 return {initial,transition,accountView};
}
