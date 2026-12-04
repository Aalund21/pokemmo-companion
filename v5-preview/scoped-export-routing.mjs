// Offline routing contract, not a filesystem watcher. File metadata stability is only a readiness hint; caller must verify complete read, content digest, actual supported schema, authenticated owner mapping and export timestamp. Unknown identity requires per-file explicit approval. Profile selection/filename never establish ownership. Separate accountPC and character scopes; public references separate. Actual payload and checkpoint writes must be one authenticated atomic transaction. No live game/log access or automatic reads enabled by this module.
export function createScopedExportRouter(){
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 const hash=x=>typeof x==="string"&&/^[a-f0-9]{64}$/.test(x);
 const int=(x,min=0)=>Number.isSafeInteger(x)&&x>=min;
 const kinds={"owned-character":"character","owned-account":"account","encounters":"character","pokedex":"character","story":"character","species":"reference","moves":"reference","items":"reference","strings":"reference"};
 const scope=(account,character=null)=>JSON.stringify([account,character]);
 function discover(previous,current,source,policy){
   if(!source||!key(source.id)||source.folderApproved!==true||policy?.metadataDiscoveryApproved!==true)return {status:"disabled",readAllowed:false};
   const valid=x=>x&&key(x.fileId)&&x.sourceId===source.id&&int(x.size,1)&&x.size<=128*1024*1024&&int(x.modified)&&int(x.observedAt)&&x.modified<=x.observedAt;
   if(!valid(current)||!valid(previous)||previous.fileId!==current.fileId||previous.size!==current.size||previous.modified!==current.modified||!int(policy.quietMs,1000)||current.observedAt-previous.observedAt<policy.quietMs||current.observedAt-current.modified<policy.quietMs)return {status:"waiting-for-stable-file",readAllowed:false};
   return {status:"stable-candidate",readAllowed:source.exportReadApproved===true&&policy.automaticExportReadAuthorized===true,sourceId:source.id,fileId:current.fileId,size:current.size,modified:current.modified};
 }
 function route(candidate,context){
   const hold=reason=>({status:"hold",reason,destinations:[],writes:false});
   if(!candidate||!key(candidate.sourceId)||!key(candidate.fileId)||!hash(candidate.digest)||!int(candidate.exportedAt)||!int(context?.now)||candidate.exportedAt>context.now||candidate.completeReadReviewed!==true||candidate.exportTimestampReviewed!==true||!Array.isArray(candidate.parts)||!candidate.parts.length||candidate.parts.length>12)return hold("invalid-or-incomplete-export");
   if(!Array.isArray(context.profiles)||!Array.isArray(context.sources)||!Array.isArray(context.checkpoints)||!Array.isArray(context.approvals))return hold("routing-context-unavailable");
   const source=context.sources.filter(s=>s?.id===candidate.sourceId&&s.folderApproved===true);
   if(source.length!==1||source[0].exportReadApproved!==true||context.importAuthorized!==true)return hold("source-not-approved");
   if(candidate.readMode==="automatic"&&context.automaticExportReadAuthorized!==true||!["automatic","manual"].includes(candidate.readMode))return hold("read-mode-not-approved");
   const accounts=new Map(),characters=new Set();
   for(const p of context.profiles){if(!key(p?.accountId)||!key(p.characterId)||p.ownerReviewed!==true||characters.has(scope(p.accountId,p.characterId)))return hold("invalid-profile-registry");characters.add(scope(p.accountId,p.characterId));if(!accounts.has(p.accountId))accounts.set(p.accountId,new Set());accounts.get(p.accountId).add(p.characterId);}
   const destinations=[],seen=new Set();
   for(const part of candidate.parts){
     const level=Object.hasOwn(kinds,part?.kind)?kinds[part.kind]:null;
     if(!level||part.schemaReviewed!==true||part.completeReviewed!==true||seen.has(part.kind))return hold("unsupported-or-ambiguous-part");seen.add(part.kind);
     if(["pokedex","story"].includes(part.kind)&&part.authoritativeProgressReviewed!==true)return hold("progress-export-not-verified");
     let account=null,character=null;
     if(level!=="reference"){
       const id=part.identity;
       const authoritative=id?.authority==="reviewed-official-export-identity"&&id.verified===true&&key(id.accountId)&&(level==="account"||key(id.characterId));
       const approvals=context.approvals.filter(x=>x?.digest===candidate.digest&&x.sourceId===candidate.sourceId&&x.fileId===candidate.fileId&&x.kind===part.kind&&x.confirmed===true&&int(x.expiresAt)&&x.expiresAt>=context.now&&key(x.accountId)&&(level==="account"||key(x.characterId)));
       if(approvals.length>1)return hold("ambiguous-ownership-approval");
       const approved=approvals[0];
       if(authoritative&&approved&&(id.accountId!==approved.accountId||level==="character"&&id.characterId!==approved.characterId))return hold("ownership-conflict");
       if(!authoritative&&!approved)return hold("confirm-export-owner");
       account=authoritative?id.accountId:approved.accountId;character=level==="character"?(authoritative?id.characterId:approved.characterId):null;
       if(!accounts.has(account)||level==="character"&&!characters.has(scope(account,character)))return hold("unknown-owner");
       if(source[0].accountId!==undefined&&source[0].accountId!==account||level==="character"&&source[0].characterId!==undefined&&source[0].characterId!==character)return hold("source-owner-conflict");
     }
     const destination=level==="reference"?"reference":scope(account,character);
     const checkpoint=context.checkpoints.filter(c=>c?.destination===destination&&c.kind===part.kind);
     if(checkpoint.length>1)return hold("ambiguous-checkpoint");
     const last=checkpoint[0];
     if(last&&(!hash(last.digest)||!int(last.exportedAt)||!int(last.revision)))return hold("invalid-checkpoint");
     if(last?.digest===candidate.digest){destinations.push({destination,kind:part.kind,action:"duplicate",expectedRevision:last.revision});continue;}
     if(last&&candidate.exportedAt<=last.exportedAt)return hold("stale-or-out-of-order-export");
     destinations.push({destination,kind:part.kind,action:"import",expectedRevision:last?.revision??0});
   }
   // An owned dump's character and account sections must agree; never combine scopes from one file.
   const privateOwners=destinations.filter(d=>d.destination!=="reference").map(d=>JSON.parse(d.destination));
   if(new Set(privateOwners.map(x=>x[0])).size>1)return hold("mixed-account-ownership");
   if(new Set(privateOwners.filter(x=>x[1]!==null).map(x=>x[1])).size>1)return hold("mixed-character-ownership");
   return {status:destinations.every(d=>d.action==="duplicate")?"duplicate":"ready-for-atomic-import",digest:candidate.digest,exportedAt:candidate.exportedAt,destinations,writes:false};
 }
 function commitPlan(plan,current,context){
   if(plan?.status!=="ready-for-atomic-import"||!Array.isArray(current)||context?.atomicStoreAuthorized!==true||!hash(plan.digest)||!int(plan.exportedAt)||!Array.isArray(plan.destinations))throw Error("No authorized atomic import");
   const next=current.map(c=>({...c}));
   for(const d of plan.destinations){
     const matches=next.filter(c=>c.destination===d.destination&&c.kind===d.kind);
     if(matches.length>1||(matches[0]?.revision??0)!==d.expectedRevision)throw Error("Destination changed; re-evaluate entire export");
     if(d.action==="duplicate"){if(matches[0]?.digest!==plan.digest)throw Error("Duplicate changed");continue;}
     if(d.action!=="import"||matches[0]&&matches[0].exportedAt>=plan.exportedAt)throw Error("Stale import plan");
     const checkpoint={destination:d.destination,kind:d.kind,digest:plan.digest,exportedAt:plan.exportedAt,revision:d.expectedRevision+1};
     if(matches.length)next[next.indexOf(matches[0])]=checkpoint;else next.push(checkpoint);
   }
   return {checkpoints:next,requiresAtomicPayloadWrite:true}; // caller must atomically commit payload AND checkpoints
 }
 return {discover,route,commitPlan};
}
