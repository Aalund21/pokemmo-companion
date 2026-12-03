import { createInventoryWealth } from './inventory-wealth-reference.mjs';
// Private, user-reviewed snapshots, not cash balances or realized profit. Same asset/fingerprint/quote basis only for comparable repricing; quantity changes priced at old/new endpoint, incomplete membership isolated. Snapshot IDs and scoped storage supplied by caller; no live sync. Retain unknown totals rather than zero. Local history bounded to 365 snapshots.
export function createWealthHistory(){
 const wealth=createInventoryWealth(),key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 const int=n=>Number.isSafeInteger(n)&&n>0;
 const stamp=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s))return NaN;const n=Date.parse(s);return Number.isFinite(n)&&new Date(n).toISOString()===(s.includes(".")?s:s.replace("Z",".000Z"))?n:NaN};
 const money=s=>typeof s==="string"&&/^(0|[1-9]\d{0,35})$/.test(s);
 function snapshot(view,context){
   if(!view||view.scope!==context?.scope||!key(context.scope)||!key(context.id)||!Number.isFinite(stamp(context.at))||context.reviewed!==true||!Array.isArray(view.groups)||view.groups.length>200||!money(view.knownEstimatedValue))throw Error("Invalid scoped wealth snapshot");
   const ids=new Set(),groups=new Set(),entries=[];let known=0n;
   for(const g of view.groups){
     if(!g||!key(g.id)||groups.has(g.id)||!["pokemon-box","item-inventory"].includes(g.kind)||!Array.isArray(g.entries)||g.entries.length>1000)throw Error("Invalid snapshot group");
     groups.add(g.id);
     for(const e of g.entries){
       if(!key(e?.id)||ids.has(e.id))throw Error("Duplicate snapshot asset");ids.add(e.id);
       const fingerprint=g.kind==="pokemon-box"?wealth.attrsKey(e.attributes):key(e.itemKey)?e.itemKey:null;
       const quantity=int(e.quantity)&&fingerprint!==null&&(g.kind!=="pokemon-box"||e.quantity===1)?e.quantity:null;
       const priced=quantity!==null&&int(e.unitPrice)&&money(e.total)&&BigInt(e.total)===BigInt(quantity)*BigInt(e.unitPrice)&&["confirmed-comparable","asking-comparable","manual-estimate"].includes(e.basis)&&Number.isFinite(stamp(e.observedAt))&&stamp(e.observedAt)<=stamp(context.at);
       if(priced)known+=BigInt(e.total);
       entries.push({id:e.id,groupId:g.id,kind:g.kind,fingerprint:quantity===null?null:fingerprint,quantity,unitPrice:priced?e.unitPrice:null,basis:priced?e.basis:null,observedAt:priced?e.observedAt:null});
     }
   }
   if(known!==BigInt(view.knownEstimatedValue))throw Error("Inconsistent snapshot subtotal");
   return {version:1,id:context.id,scope:context.scope,at:context.at,entries,groupIds:[...groups],knownEstimatedValue:known.toString(),totalEstimatedValue:view.totalEstimatedValue===known.toString()&&entries.every(e=>e.unitPrice!==null)?known.toString():null,inventoryComplete:context.completeMembershipReviewed===true&&view.unassigned===0&&view.groups.every(g=>g.completeMembership===true)&&entries.every(e=>e.quantity!==null)};
 }
 function validate(s,scope){
   if(!s||s.version!==1||s.scope!==scope||!key(s.id)||!Number.isFinite(stamp(s.at))||!Array.isArray(s.entries)||s.entries.length>50000||!Array.isArray(s.groupIds)||s.groupIds.some(x=>!key(x))||new Set(s.groupIds).size!==s.groupIds.length||!money(s.knownEstimatedValue)||typeof s.inventoryComplete!=="boolean")throw Error("Invalid historical snapshot");
   let known=0n;const ids=new Set();
   for(const e of s.entries){
     if(!key(e?.id)||ids.has(e.id)||!s.groupIds.includes(e.groupId)||!["pokemon-box","item-inventory"].includes(e.kind)||e.quantity!==null&&(!int(e.quantity)||typeof e.fingerprint!=="string"||!e.fingerprint||e.fingerprint.length>20000)||e.kind==="pokemon-box"&&e.quantity!==null&&e.quantity!==1||e.unitPrice!==null&&(!int(e.unitPrice)||e.quantity===null||!["confirmed-comparable","asking-comparable","manual-estimate"].includes(e.basis)||!Number.isFinite(stamp(e.observedAt))||stamp(e.observedAt)>stamp(s.at)))throw Error("Invalid snapshot entry");
     ids.add(e.id);if(e.unitPrice!==null)known+=BigInt(e.unitPrice)*BigInt(e.quantity);
   }
   if(known.toString()!==s.knownEstimatedValue||s.totalEstimatedValue!==null&&(s.totalEstimatedValue!==s.knownEstimatedValue||s.entries.some(e=>e.unitPrice===null))||s.inventoryComplete&&s.entries.some(e=>e.quantity===null))throw Error("Snapshot totals not consistent");
   return s;
 }
 function append(history,next,scope){
   if(!key(scope)||!Array.isArray(history)||history.length>=365)throw Error("Invalid or full local history");
   const rows=[...history,next].map(s=>validate(s,scope));
   if(new Set(rows.map(s=>s.id)).size!==rows.length||rows.some((s,i)=>i&&stamp(s.at)<=stamp(rows[i-1].at)))throw Error("Duplicate or out-of-order snapshot");
   return JSON.parse(JSON.stringify(rows));
 }
 function compare(before,after,scope){
   validate(before,scope);validate(after,scope);
   if(stamp(after.at)<=stamp(before.at)||after.id===before.id)throw Error("Compare distinct chronological snapshots");
   const old=new Map(before.entries.map(e=>[e.id,e])),current=new Map(after.entries.map(e=>[e.id,e]));
   let market=0n,quantity=0n,coverage=0n,changed=0n,incomparable=0n,added=0n,removed=0n;
   const moves=[],details=[];const complete=before.inventoryComplete&&after.inventoryComplete;
   const value=e=>e?.unitPrice===null||!e?0n:BigInt(e.unitPrice)*BigInt(e.quantity);
   for(const id of new Set([...old.keys(),...current.keys()])){
     const a=old.get(id),b=current.get(id),delta=value(b)-value(a);
     let reason;
     if(!a||!b){if(complete){if(b){added+=delta;reason="inventory-added"}else{removed+=delta;reason="inventory-removed"}}else{coverage+=delta;reason="membership-unresolved"}}
     else{
       if(a.groupId!==b.groupId)moves.push({id,from:a.groupId,to:b.groupId});
       if(a.quantity===null||b.quantity===null||a.unitPrice===null||b.unitPrice===null){coverage+=delta;reason="pricing-coverage-change"}
       else if(a.kind!==b.kind||a.fingerprint!==b.fingerprint){changed+=delta;reason="attributes-changed"}
       else if(a.basis!==b.basis){incomparable+=delta;reason="quote-basis-changed"}
       else{
         const shared=BigInt(Math.min(a.quantity,b.quantity)),p0=BigInt(a.unitPrice),p1=BigInt(b.unitPrice);
         market+=shared*(p1-p0);
         quantity+=(BigInt(b.quantity)-shared)*p1-(BigInt(a.quantity)-shared)*p0;
         reason="comparable";
       }
     }
     details.push({id,reason,knownValueChange:delta.toString()});
   }
   const delta=BigInt(after.knownEstimatedValue)-BigInt(before.knownEstimatedValue);
   if(market+quantity+coverage+changed+incomparable+added+removed!==delta)throw Error("Wealth reconciliation invariant");
   return {from:before.at,to:after.at,knownValueChange:delta.toString(),marketRepricing:market.toString(),quantityChange:quantity.toString(),inventoryAdded:added.toString(),inventoryRemoved:removed.toString(),pricingCoverageChange:coverage.toString(),attributesChanged:changed.toString(),incomparableQuoteChange:incomparable.toString(),moves,details,inventoryComplete:complete,fullyPriced:before.totalEstimatedValue!==null&&after.totalEstimatedValue!==null,realizedProfit:null};
 }
 function series(history,scope){
   if(!Array.isArray(history)||history.length>365)throw Error("Invalid local history");
   const rows=history.map(s=>validate(s,scope));
   if(new Set(rows.map(s=>s.id)).size!==rows.length||rows.some((s,i)=>i&&stamp(s.at)<=stamp(rows[i-1].at)))throw Error("Unordered history");
   return rows.map((s,i)=>({at:s.at,knownEstimatedValue:s.knownEstimatedValue,totalEstimatedValue:s.totalEstimatedValue,priced:s.entries.filter(e=>e.unitPrice!==null).length,unpriced:s.entries.filter(e=>e.unitPrice===null).length,change:i?compare(rows[i-1],s,scope):null}));
 }
 return {snapshot,append,compare,series};
}
