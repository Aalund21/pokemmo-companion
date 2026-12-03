// Private offline bulk-lot state machine. Reservations conservatively lock entire selected asset identities, including stacks; no public listing, game trade or inventory write. Caller must authenticate scope, fresh reviewed snapshots, canonical sale IDs and independent evidence; commit the whole state atomically with revision CAS and shared reservation/dedup registry. Remaining inventory must be reviewed after each sale before reoffering. Rejected evidence pauses for manual resolution. No realized profit inferred.
export function createBulkLotLedger(){
 const key=s=>typeof s==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(s);
 const int=(n,min=1)=>Number.isSafeInteger(n)&&n>=min;
 const time=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s))return NaN;const n=Date.parse(s);return Number.isFinite(n)&&new Date(n).toISOString()===(s.includes(".")?s:s.replace("Z",".000Z"))?n:NaN};
 const copy=x=>JSON.parse(JSON.stringify(x));
 const units=rows=>rows.reduce((n,r)=>n+BigInt(r.quantity),0n);
 const eq=(a,b)=>JSON.stringify(a.map(x=>[x.id,x.quantity]).sort((a,b)=>a[0].localeCompare(b[0])))===JSON.stringify(b.map(x=>[x.id,x.quantity]).sort((a,b)=>a[0].localeCompare(b[0])));
 function initial(scope){if(!key(scope))throw Error("Invalid scope");return {scope,revision:0,lots:[],sales:[],usedTradeIds:[]};}
 function transition(state,action,c){
   const deny=reason=>({ok:false,reason,state});
   const now=time(c?.now);
   if(!state||state.scope!==c?.scope||c.actorAuthorized!==true||!Number.isFinite(now)||!int(state.revision,0)||!Array.isArray(state.lots)||!Array.isArray(state.sales)||!Array.isArray(state.usedTradeIds)||!action||action.expectedRevision!==state.revision)return deny("scope-or-revision");
   const lots=copy(state.lots),sales=copy(state.sales),usedTradeIds=[...state.usedTradeIds];
   const success=()=>({ok:true,state:{...state,revision:state.revision+1,lots,sales,usedTradeIds},published:false});
   const l=lots.find(x=>x.id===action.lotId);
   const validMembers=rows=>Array.isArray(rows)&&rows.length>0&&rows.length<=1000&&rows.every(r=>key(r?.id)&&int(r.quantity)&&typeof r.fingerprint==="string"&&r.fingerprint.length>0&&r.fingerprint.length<=20000)&&new Set(rows.map(r=>r.id)).size===rows.length;
   const reserved=()=>new Set(lots.filter(x=>["reserved","pending-sale","paused-review"].includes(x.status)).flatMap(x=>x.remaining.map(r=>r.id)));
   if(action.type==="reserve"){
     const d=action.draft,m=d?.privateSelection;
     if(!d||d.scope!==state.scope||d.status!=="draft"||d.channel!=="direct"||d.currency!=="pokeyen"||!key(d.id)||lots.some(x=>x.id===d.id)||!key(d.snapshotId)||d.snapshotId!==c.snapshotId||c.snapshotReviewed!==true||c.selectionReviewed!==true||!validMembers(m)||!Array.isArray(d.privateMemberIds)||d.privateMemberIds.length!==m.length||!m.every(r=>d.privateMemberIds.includes(r.id))||d.units!==units(m).toString()||!int(d.ask)||!["whole-lot","partial"].includes(d.saleMode)||!Number.isFinite(time(d.createdAt))||time(d.createdAt)>now||!Number.isFinite(time(d.expiresAt))||time(d.expiresAt)<=now||!Array.isArray(c.inventory)||!Array.isArray(c.otherReservedIds)||!Array.isArray(c.consumedIds))return deny("invalid-reviewed-draft");
     if(d.saleMode==="partial"&&(!int(d.unitAsk)||!int(d.minimumQuantity)||BigInt(d.minimumQuantity)>units(m)||BigInt(d.unitAsk)*units(m)!==BigInt(d.ask)))return deny("invalid-partial-price");
     const held=reserved();
     for(const r of m){
       const hits=c.inventory.filter(x=>x?.id===r.id);
       if(held.has(r.id)||c.otherReservedIds.includes(r.id)||c.consumedIds.includes(r.id)||hits.length!==1||hits[0].scope!==state.scope||hits[0].reviewed!==true||hits[0].tradeable!==true||hits[0].protected===true||hits[0].quantity!==r.quantity||hits[0].fingerprint!==r.fingerprint)return deny("inventory-conflict");
       // A sold stack remains locked until its reviewed post-sale quantity is acknowledged.
       if(sales.some(s=>s.members.some(x=>x.id===r.id)&&!s.reconciled))return deny("unreconciled-sale");
     }
     lots.push({id:d.id,scope:state.scope,status:"reserved",saleMode:d.saleMode,ask:d.ask,unitAsk:d.unitAsk,minimumQuantity:d.minimumQuantity,createdAt:d.createdAt,expiresAt:d.expiresAt,remaining:m.map(r=>({id:r.id,quantity:r.quantity,fingerprint:r.fingerprint})),pending:null});
     return success();
   }
   if(!l)return deny("unknown-lot");
   if(action.type==="withdraw"){
     if(l.status!=="reserved")return deny("pending-review-or-terminal");
     l.status="withdrawn";return success();
   }
   if(action.type==="expire"){
     if(l.status!=="reserved"||now<time(l.expiresAt))return deny("not-expired");
     l.status="expired";return success();
   }
   if(action.type==="report-sale"){
     if(l.status!=="reserved"||!key(action.tradeId)||usedTradeIds.includes(action.tradeId)||lots.some(x=>x.pending?.tradeId===action.tradeId)||!Number.isFinite(time(action.occurredAt))||time(action.occurredAt)<time(l.createdAt)||time(action.occurredAt)>now||!int(action.actualTotal)||!Array.isArray(action.members)||!action.members.length||new Set(action.members.map(x=>x?.id)).size!==action.members.length)return deny("sale-gate");
     if(action.members.some(x=>!key(x?.id)||!int(x.quantity)||!l.remaining.some(r=>r.id===x.id&&r.quantity>=x.quantity)))return deny("invalid-members");
     const n=units(action.members),all=units(l.remaining);
     if(l.saleMode==="whole-lot"&&(!eq(action.members,l.remaining)||n!==all)||l.saleMode==="partial"&&n<BigInt(l.minimumQuantity)&&n!==all)return deny("quantity-gate");
     l.pending={tradeId:action.tradeId,occurredAt:action.occurredAt,actualTotal:action.actualTotal,members:action.members.map(x=>({id:x.id,quantity:x.quantity})),fee:action.feeReviewed===true&&int(action.fee,0)&&action.fee<=action.actualTotal?action.fee:null};l.status="pending-sale";return success();
   }
   if(action.type==="review-sale"){
     const p=l.pending;
     if(l.status!=="pending-sale"||!p||c.independentReviewerAuthorized!==true||c.reviewedTradeId!==p.tradeId||usedTradeIds.includes(p.tradeId)||!Array.isArray(c.externalUsedTradeIds)||c.externalUsedTradeIds.includes(p.tradeId))return deny("review-gate");
     if(action.accepted===false){l.status="paused-review";return success();}
     if(action.accepted!==true||c.completedReviewed!==true||c.verifiedActualTotal!==p.actualTotal||c.verifiedOccurredAt!==p.occurredAt||!Array.isArray(c.verifiedMembers)||!eq(c.verifiedMembers,p.members))return deny("evidence-mismatch");
     const members=p.members.map(x=>({...x,quantityBefore:l.remaining.find(r=>r.id===x.id).quantity}));
     for(const x of p.members)l.remaining.find(r=>r.id===x.id).quantity-=x.quantity;
     l.remaining=l.remaining.filter(r=>r.quantity>0);
     sales.push({...p,members,lotId:l.id,scope:state.scope,currency:"pokeyen",channel:"direct",reconciled:false});usedTradeIds.push(p.tradeId);l.pending=null;l.status=l.remaining.length?"paused-review":"sold";return success();
   }
   if(action.type==="reconcile"){
     if(c.snapshotReviewed!==true||!Array.isArray(c.inventory)||c.completeInventoryReviewed!==true||!Array.isArray(c.otherReservedIds))return deny("inventory-review-required");
     const pending=sales.filter(s=>s.lotId===l.id&&!s.reconciled);
     if(!pending.length||!["paused-review","sold"].includes(l.status)||l.pending)return deny("no-completed-sale-to-reconcile");
     for(const s of pending)for(const m of s.members){
       const hits=c.inventory.filter(x=>x?.id===m.id),expected=m.quantityBefore-m.quantity;
       if(expected===0?hits.length!==0:hits.length!==1||hits[0].scope!==state.scope||hits[0].reviewed!==true||hits[0].quantity!==expected)return deny("remaining-stock-mismatch");
     }
     for(const r of l.remaining){
       const hits=c.inventory.filter(x=>x?.id===r.id);
       if(hits.length!==1||hits[0].scope!==state.scope||hits[0].reviewed!==true||hits[0].tradeable!==true||hits[0].protected===true||hits[0].quantity!==r.quantity||hits[0].fingerprint!==r.fingerprint||c.otherReservedIds.includes(r.id))return deny("remaining-stock-mismatch");
     }
     for(const s of pending)s.reconciled=true;
     if(l.remaining.length)l.status=now>=time(l.expiresAt)?"expired":"reserved";return success();
   }
   return deny("unknown-action");
 }
 return {initial,transition};
}
