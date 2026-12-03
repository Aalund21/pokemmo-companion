import { createInventoryWealth } from './inventory-wealth-reference.mjs';
// Private one-character receipt reconciliation for Pokémon-only sales (up to 60), no raw exports shared. Fully matched means reviewed agreement, independently reviewed linked receipt and local complete snapshots agree, not server proof or fraud detection. Caller must establish actual identity continuity/mapping, reviewed full attributes, authenticated receipt provenance, isolated interval and canonical dedup; no assumptions about real export IDs or box fields. No live monitoring, publication, rating or automatic settlement.
export function reconcileTradeReceipt(manifest, before, after, receipt, policy){
 const wealth=createInventoryWealth();
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 const int=(x,min=1)=>Number.isSafeInteger(x)&&x>=min;
 const stamp=x=>{if(typeof x!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(x))return NaN;const n=Date.parse(x);return Number.isFinite(n)&&new Date(n).toISOString()===(x.includes(".")?x:x.replace("Z",".000Z"))?n:NaN};
 const now=stamp(policy?.now),start=stamp(manifest?.agreedAt);
 if(!key(policy?.scope)||!Number.isFinite(now)||!int(policy.maxSnapshotGapMs)||!int(policy.maxReceiptAgeMs)||!manifest||manifest.scope!==policy.scope||!key(manifest.id)||!key(manifest.counterpartyToken)||!["buyer","seller"].includes(manifest.side)||manifest.agreementReviewed!==true||manifest.currency!=="pokeyen"||!int(manifest.agreedPayment)||!Number.isFinite(start)||start>now||!Array.isArray(manifest.members)||!manifest.members.length||manifest.members.length>60)throw Error("Review the exact scoped trade agreement");
 const wanted=new Map(),localIds=new Set();
 for(const m of manifest.members){
   if(!key(m?.token)||wanted.has(m.token)||!key(m.localId)||localIds.has(m.localId)||wealth.attrsKey(m.attributes)===null||m.attributesReviewed!==true||m.groupId!==undefined&&!key(m.groupId))throw Error("Review unique manifest identities and attributes");
   wanted.set(m.token,{token:m.token,localId:m.localId,fp:wealth.attrsKey(m.attributes),groupId:m.groupId??null});localIds.add(m.localId);
 }
 const warnings=[],unresolved=[],details=[];
 const warn=(reason,token=null)=>warnings.push({reason,token});
 const unknown=(reason,token=null)=>unresolved.push({reason,token});
 function read(s){
   if(!s)return null;
   if(s.scope!==policy.scope||s.reviewed!==true||s.source!=="reviewed-official-owned-export"||!key(s.id)||!Number.isFinite(stamp(s.at))||stamp(s.at)>now||!Array.isArray(s.records)||s.records.length>50000)throw Error("Invalid private snapshot");
   const records=new Map();
   for(const r of s.records){
     if(!key(r?.id)||records.has(r.id)||wealth.attrsKey(r.attributes)===null||r.groupId!==undefined&&!key(r.groupId))throw Error("Ambiguous snapshot asset");
     records.set(r.id,{fp:wealth.attrsKey(r.attributes),groupId:r.groupId??null,groupReviewed:r.groupReviewed===true,attributesReviewed:r.attributesReviewed===true});
   }
   return {id:s.id,at:stamp(s.at),complete:s.completeReviewed===true,records};
 }
 const a=read(before),b=read(after);
 const interval=!!a&&!!b&&a.id!==b.id&&a.at>=start&&b.at>a.at&&b.at-a.at<=policy.maxSnapshotGapMs&&a.complete&&b.complete&&policy.snapshotIntervalReviewed===true;
 const stable=policy.localIdentityContinuityReviewed===true&&policy.manifestIdentityMappingReviewed===true;
 if(!interval)unknown("snapshot-interval-incomplete");
 if(!stable)unknown("identity-continuity-unverified");
 const trusted=!!receipt&&receipt.scope===policy.scope&&receipt.manifestId===manifest.id&&receipt.counterpartyToken===manifest.counterpartyToken&&receipt.side===manifest.side&&key(receipt.tradeId)&&receipt.currency==="pokeyen"&&receipt.independentlyReviewed===true&&receipt.completedReviewed===true&&receipt.transactionLinkReviewed===true&&Number.isFinite(stamp(receipt.occurredAt))&&stamp(receipt.occurredAt)>=start&&stamp(receipt.occurredAt)<=now&&now-stamp(receipt.occurredAt)<=policy.maxReceiptAgeMs&&(!interval||stamp(receipt.occurredAt)>=a.at&&stamp(receipt.occurredAt)<=b.at)&&Array.isArray(policy.usedTradeIds)&&!policy.usedTradeIds.includes(receipt.tradeId);
 if(!trusted)unknown("completed-transaction-not-confirmed");
 if(trusted){
   if(receipt.paymentReviewed!==true||!int(receipt.actualPayment))unknown("payment-unverified");
   else if(receipt.actualPayment!==manifest.agreedPayment)warn("payment-mismatch");
 }
 let actual=null;
 if(trusted&&receipt.membersCompleteReviewed===true&&Array.isArray(receipt.members)&&receipt.members.length<=60){
   actual=new Map();
   for(const r of receipt.members){
     if(!key(r?.token)||actual.has(r.token)||r.identityReviewed!==true||r.attributesReviewed!==true||wealth.attrsKey(r.attributes)===null){actual=null;break;}
     actual.set(r.token,wealth.attrsKey(r.attributes));
   }
 }
 if(!actual)unknown("receipt-members-unverified");
 else{
   for(const [token,m] of wanted){if(!actual.has(token))warn("receipt-member-missing",token);else if(actual.get(token)!==m.fp)warn("receipt-attributes-mismatch",token);}
   for(const token of actual.keys())if(!wanted.has(token))warn("receipt-unexpected-member",token);
 }
 let matched=0;
 for(const m of wanted.values()){
   let status="unverified";
   if(interval&&stable){
     const old=a.records.get(m.localId),current=b.records.get(m.localId);
     if(manifest.side==="seller"){
       if(!old)warn("seller-pretrade-member-not-matched",m.token);
       else if(!old.attributesReviewed)unknown("seller-attributes-unverified",m.token);
       else if(old.fp!==m.fp)warn("seller-pretrade-member-not-matched",m.token);
       else if(m.groupId!==null&&(!old.groupReviewed||old.groupId===null))unknown("seller-box-unverified",m.token);
       else if(m.groupId!==null&&old.groupId!==m.groupId)warn("seller-box-mismatch",m.token);
       else if(current)warn("expected-seller-member-still-owned",m.token);
       else{status="inventory-matched";matched++;}
     }else{
       if(old)warn("buyer-member-already-owned",m.token);
       else if(!current)warn("expected-buyer-member-not-found",m.token);
       else if(!current.attributesReviewed)unknown("buyer-attributes-unverified",m.token);
       else if(current.fp!==m.fp)warn("buyer-attributes-mismatch",m.token);
       else{status="inventory-matched";matched++;}
     }
   }
   details.push({token:m.token,status});
 }
 if(interval&&stable){
   const unexpected=new Set();for(const [id,r] of a.records){if(localIds.has(id))continue;const other=b.records.get(id);if(!other||other.fp!==r.fp)unexpected.add(id);}
   for(const id of b.records.keys())if(!localIds.has(id)&&!a.records.has(id))unexpected.add(id);
   if(unexpected.size)unknown("other-inventory-changes-require-review");
 }
 const status=warnings.length?"discrepancy":unresolved.length?"partial":"fully-matched";
 return {scope:policy.scope,manifestId:manifest.id,status,expectedMembers:wanted.size,inventoryMatchedMembers:matched,expectedPayment:manifest.agreedPayment,reviewedActualPayment:trusted&&receipt.paymentReviewed===true&&int(receipt.actualPayment)?receipt.actualPayment:null,tradeId:trusted?receipt.tradeId:null,warnings,unresolved,details,publicFeedbackEnabled:false,automaticallySettled:false,guaranteesLegitimacy:false};
}
