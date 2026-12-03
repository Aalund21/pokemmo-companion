// Offline state transition reference. No public publishing or persistence. Server must authenticate all actors, permission flags, ownership, revisions and evidence; apply transitions and dedup atomically across accounts. Listing state is not itself transaction proof. Explicit caller-configured age limits; no established defaults.
export function createListingLifecycle(){
 const key=x=>typeof x==="string"&&/^[a-zA-Z0-9_.:-]{1,128}$/.test(x);
 const time=x=>{if(typeof x!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(x))return NaN;const n=Date.parse(x),canonical=x.includes(".")?x.replace(/\.(\d{1,3})Z$/,(_,v)=>"."+v.padEnd(3,"0")+"Z"):x.replace("Z",".000Z");return Number.isFinite(n)&&new Date(n).toISOString()===canonical?n:NaN};
 const price=x=>Number.isSafeInteger(x)&&x>0;
 const states=["draft","active","paused","expired","withdrawn","pending-sale","sold"];
 function transition(listing,action,context={}){
   const deny=reason=>({ok:false,reason,listing});
   const now=time(context.now);
   if(!listing||!key(listing.id)||!key(listing.scope)||!key(listing.privateSpecimenId)||listing.channel!=="direct"||listing.currency!=="pokeyen"||!states.includes(listing.status)||!Number.isSafeInteger(listing.revision)||listing.revision<0||!Number.isFinite(time(listing.createdAt))||!Number.isFinite(time(listing.expiresAt))||!Number.isFinite(now)||now<time(listing.updatedAt??listing.createdAt)||!price(listing.ask)||!action)return deny("invalid");
   if(context.scope!==listing.scope||context.actorAuthorized!==true)return deny("scope");
   if(action.expectedRevision!==listing.revision)return deny("revision-conflict");
   if(listing.status==="sold"||listing.status==="withdrawn")return deny("terminal");
   const next=patch=>({ok:true,listing:{...listing,...patch,revision:listing.revision+1,updatedAt:context.now}});
   const expired=now>=time(listing.expiresAt);
   const approved=context.staffAuthorized===true&&context.sellerConsent===true&&context.sellerIdentityReviewed===true;
   const currentOwnership=context.ownershipReviewed===true&&context.tradeable===true&&context.privateSpecimenId===listing.privateSpecimenId&&context.attributesUnchanged===true&&Number.isSafeInteger(context.maxOwnershipAgeMs)&&context.maxOwnershipAgeMs>0&&Number.isFinite(time(context.ownershipObservedAt))&&time(context.ownershipObservedAt)<=now&&now-time(context.ownershipObservedAt)<=context.maxOwnershipAgeMs;
   const allowedExpiry=x=>Number.isFinite(time(x))&&time(x)>now&&Number.isSafeInteger(context.maxListingAgeMs)&&context.maxListingAgeMs>0&&time(x)-now<=context.maxListingAgeMs;
   switch(action.type){
     case "activate":
       if(!["draft","paused","expired"].includes(listing.status)||!approved||!currentOwnership||!allowedExpiry(action.expiresAt??listing.expiresAt))return deny("activation-gate");
       if(!Array.isArray(context.otherActiveSpecimenIds)||context.otherActiveSpecimenIds.includes(listing.privateSpecimenId))return deny("duplicate-or-unknown-inventory");
       return next({status:"active",expiresAt:action.expiresAt??listing.expiresAt});
     case "edit-price":
       if(!["draft","active","paused","expired"].includes(listing.status)||!price(action.ask))return deny("edit-gate");
       return next({ask:action.ask,status:listing.status==="active"?"paused":listing.status});
     case "pause":
       return listing.status==="active"?next({status:"paused"}):deny("pause-gate");
     case "expire":
       return expired&&["active","paused","draft"].includes(listing.status)?next({status:"expired"}):deny("expiry-gate");
     case "reconcile-ownership":
       // An absent specimen in an import is NOT proof of a sale.
       return listing.status==="active"&&(!currentOwnership||!approved)?next({status:"paused"}):deny("no-change");
     case "withdraw":
       return ["draft","active","paused","expired"].includes(listing.status)?next({status:"withdrawn"}):deny("withdraw-gate");
     case "report-sale":
       if(!["draft","active","paused","expired"].includes(listing.status)||!key(action.tradeId)||!price(action.actualTotal)||!Number.isFinite(time(action.occurredAt))||time(action.occurredAt)<time(listing.createdAt)||time(action.occurredAt)>now||!Array.isArray(context.usedTradeIds)||context.usedTradeIds.includes(action.tradeId))return deny("sale-gate");
       return next({status:"pending-sale",pendingSale:{tradeId:action.tradeId,actualTotal:action.actualTotal,occurredAt:action.occurredAt}});
     case "review-sale":
       if(listing.status!=="pending-sale"||context.independentReviewerAuthorized!==true||!key(context.reviewedTradeId)||context.reviewedTradeId!==listing.pendingSale?.tradeId||!Array.isArray(context.usedTradeIds)||context.usedTradeIds.includes(context.reviewedTradeId))return deny("review-gate");
       if(action.accepted===false)return next({status:"paused",pendingSale:null});
       if(action.accepted!==true||context.verifiedCompleted!==true||context.verifiedActualTotal!==listing.pendingSale.actualTotal||context.verifiedOccurredAt!==listing.pendingSale.occurredAt||context.verifiedSpecimenId!==listing.privateSpecimenId)return deny("evidence-gate");
       return next({status:"sold",completedSale:{...listing.pendingSale,currency:"pokeyen",channel:"direct"},pendingSale:null});
     default:return deny("unknown-action");
   }
 }
 function visible(listing,context){
   const now=time(context?.now);
   return listing?.status==="active"&&context.staffAuthorized===true&&context.sellerConsent===true&&Number.isFinite(now)&&Number.isFinite(time(listing.expiresAt))&&now<time(listing.expiresAt)&&context.ownershipCurrent===true;
 }
 return {transition,visible};
}
