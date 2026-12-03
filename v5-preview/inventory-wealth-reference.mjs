// Local inventory wealth estimates and private bulk sale drafts. Caller supplies reviewed named box membership, canonical scoped asset identities, current tradeability and comparable quote fingerprints. No live market data, publishing, actual sale or account sync. Quotes are per unit, not guaranteed proceeds. Fingerprint captures known attributes, not proof of complete valuation. Incomplete or conflicting estimates remain unknown. Group totals include protected assets; drafts exclude them. Revalidate snapshot, quote and reservations before any eventual publication.
export function createInventoryWealth(){
 const key=s=>typeof s==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(s);
 const int=(n,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
 const timestamp=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s))return NaN;const n=Date.parse(s);return Number.isFinite(n)&&new Date(n).toISOString()===s.replace(/Z$/,s.includes(".")?"Z":".000Z")?n:NaN};
 const str=n=>n===null?null:n.toString();
 const attrsKey=a=>{
   if(!a||!int(a.speciesId,1)||!Array.isArray(a.ivs)||a.ivs.length!==6||!a.ivs.every(v=>int(v,0,31))||!Array.isArray(a.evs)||a.evs.length!==6||!a.evs.every(v=>int(v,0,252))||a.evs.reduce((s,v)=>s+v,0)>510)return null;
   const fields=["form","nature","ability","gender","shiny","alpha","hiddenAbility","eggGroup","level","tier","moves","particles"];
   if(fields.some(f=>a[f]!==null&&a[f]!==undefined&&( ["shiny","alpha","hiddenAbility"].includes(f)?typeof a[f]!=="boolean":f==="level"?!int(a[f],1,100):["moves","particles"].includes(f)?!Array.isArray(a[f])||a[f].length>100||!a[f].every(key):!key(a[f]))))return null;
   return JSON.stringify([a.speciesId,a.ivs,a.evs,...fields.map(f=>Array.isArray(a[f])?[...a[f]].sort():a[f]??null)]);
 };
 function assess(groups,owned,quotes,policy){
   if(!key(policy?.scope)||policy.inventoryReviewed!==true||!Number.isFinite(timestamp(policy.now))||!int(policy.maxQuoteAgeMs,1)||!Array.isArray(groups)||groups.length>200||!Array.isArray(owned)||owned.length>50000||!Array.isArray(quotes)||quotes.length>100000||!Array.isArray(policy.reservedIds)||!Array.isArray(policy.protectedIds))throw Error("Review private inventory scope and quote policy");
   const groupIds=new Set(),membership=new Set(),assets=new Map(),dups=new Set();
   for(const a of owned){
     if(a?.scope!==policy.scope||!key(a.id))continue;
     if(assets.has(a.id))dups.add(a.id);assets.set(a.id,a);
   }
   const qBy=new Map(),now=timestamp(policy.now);
   for(const q of quotes){
     if(q?.scope!==policy.scope||!key(q.assetId)||q.reviewed!==true||q.currency!=="pokeyen"||!int(q.unitPrice,1)||!["confirmed-comparable","asking-comparable","manual-estimate"].includes(q.basis)||!Number.isFinite(timestamp(q.observedAt))||timestamp(q.observedAt)>now||now-timestamp(q.observedAt)>policy.maxQuoteAgeMs)continue;
     if(!qBy.has(q.assetId))qBy.set(q.assetId,[]);qBy.get(q.assetId).push(q);
   }
   let total=0n,unknown=0,knownRows=0;
   const rows=groups.map(g=>{
     if(!g||g.scope!==policy.scope||!key(g.id)||groupIds.has(g.id)||g.membershipReviewed!==true||!Array.isArray(g.memberIds)||g.memberIds.length>1000||!g.memberIds.every(key)||!["pokemon-box","item-inventory"].includes(g.kind))throw Error("Review group membership");
     groupIds.add(g.id);
     let known=0n,missing=0,priced=0;
     const entries=g.memberIds.map(id=>{
       if(membership.has(id))throw Error("Inventory asset belongs to more than one group");membership.add(id);
       const a=assets.get(id),pokemon=g.kind==="pokemon-box";
       const fingerprint=pokemon?attrsKey(a?.attributes):key(a?.itemKey)?a.itemKey:null;
       const quantity=pokemon?1:a?.quantity;
       const valid=a&&!dups.has(id)&&a.kind===(pokemon?"pokemon":"item")&&a.identityReviewed===true&&fingerprint!==null&&int(quantity,1);
       if(!valid){missing++;return {id,status:"unresolved-inventory",quantity:null,unitPrice:null,total:null};}
       const matches=(qBy.get(id)??[]).filter(q=>q.fingerprint===fingerprint&&q.comparabilityReviewed===true);
       const quote=matches.length===1?matches[0]:null;
       const amount=quote?BigInt(quote.unitPrice)*BigInt(quantity):null;
       if(amount===null)missing++;else{known+=amount;priced++;}
       const status=policy.protectedIds.includes(id)?"protected":policy.reservedIds.includes(id)?"reserved":a.tradeable!==true?"tradeability-unconfirmed":"eligible";
       return {id,status,quantity,unitPrice:quote?.unitPrice??null,total:str(amount),basis:quote?.basis??null,observedAt:quote?.observedAt??null,quoteProvenance:quote?JSON.stringify([quote.basis,quote.observedAt,quote.unitPrice,quote.fingerprint,quote.provenanceFingerprint??null,quote.method??null,quote.sampleCount??null]):null,attributes:pokemon?a.attributes:null,itemKey:pokemon?null:a.itemKey};
     });
     total+=known;unknown+=missing;knownRows+=priced;
     return {id:g.id,kind:g.kind,entries,priced,unpriced:missing,completeMembership:g.completeMembership===true,knownEstimatedValue:str(known),totalEstimatedValue:g.completeMembership===true&&!missing?str(known):null};
   });
   const unassigned=[...assets.keys()].filter(id=>!membership.has(id)).length;
   return {scope:policy.scope,groups:rows,knownEstimatedValue:str(total),totalEstimatedValue:policy.completeInventory===true&&rows.every(g=>g.totalEstimatedValue!==null)&&!unassigned?str(total):null,priced:knownRows,unpriced:unknown,unassigned,realized:false};
 }
 function bulkDraft(view,request,policy){
   if(!view||view.scope!==policy?.scope||!request||!key(request.id)||!["whole-group","selected"].includes(request.selection)||!["whole-lot","partial"].includes(request.saleMode)||!int(request.ask,1)||!Number.isFinite(timestamp(policy.now))||!Number.isFinite(timestamp(request.expiresAt))||timestamp(request.expiresAt)<=timestamp(policy.now))throw Error("Invalid bulk draft");
   const g=view.groups.find(g=>g.id===request.groupId);if(!g)throw Error("Unknown inventory group");
   if(request.selection==="whole-group"&&!g.completeMembership)throw Error("Review whole group membership");
   if(request.selection==="selected"&&(!Array.isArray(request.ids)||new Set(request.ids).size!==request.ids.length||!request.ids.every(id=>g.entries.some(r=>r.id===id))))throw Error("Invalid selection");
   const entries=request.selection==="whole-group"?g.entries:g.entries.filter(r=>request.ids.includes(r.id));
   if(!entries.length||entries.some(r=>r.status!=="eligible"))throw Error("Resolve protected, reserved or untradeable selections");
   const units=entries.reduce((s,r)=>s+BigInt(r.quantity),0n);
   if(request.saleMode==="partial"&&(!int(request.unitAsk,1)||!int(request.minimumQuantity,1)||BigInt(request.minimumQuantity)>units||BigInt(request.unitAsk)*units!==BigInt(request.ask)))throw Error("Review partial-sale unit price and quantity");
   if(request.saleMode==="partial"&&(g.kind==="item-inventory"?new Set(entries.map(r=>r.itemKey)).size!==1:new Set(entries.map(r=>r.attributes.speciesId)).size!==1))throw Error("Partial lots require a single item or species");
   return {id:request.id,scope:view.scope,privateGroupId:g.id,privateMemberIds:entries.map(r=>r.id),units:str(units),currency:"pokeyen",ask:request.ask,unitAsk:request.saleMode==="partial"?request.unitAsk:null,minimumQuantity:request.saleMode==="partial"?request.minimumQuantity:null,saleMode:request.saleMode,knownEstimatedValue:str(entries.reduce((s,r)=>s+BigInt(r.total??0),0n)),totalEstimatedValue:entries.some(r=>r.total===null)?null:str(entries.reduce((s,r)=>s+BigInt(r.total),0n)),status:"draft",revision:0,createdAt:policy.now,expiresAt:request.expiresAt,channel:"direct",published:false};
 }
 return {attrsKey,assess,bulkDraft};
}
