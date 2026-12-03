import { createListingLifecycle } from '../v5-preview/direct-trade-lifecycle.mjs';
function runLifecycleTests(factory){
 const {transition:t,visible:v}=factory(), now="2026-12-02T12:00:00Z",expiresAt="2026-12-03T12:00:00Z";
 const l={id:"l",scope:"s",privateSpecimenId:"p",status:"draft",revision:0,channel:"direct",currency:"pokeyen",ask:100,createdAt:now,expiresAt};
 const c={now,scope:"s",actorAuthorized:true,staffAuthorized:true,sellerConsent:true,sellerIdentityReviewed:true,ownershipReviewed:true,tradeable:true,privateSpecimenId:"p",attributesUnchanged:true,ownershipObservedAt:now,maxOwnershipAgeMs:3600000,maxListingAgeMs:172800000,otherActiveSpecimenIds:[],usedTradeIds:[]};
 const a=t(l,{type:"activate",expectedRevision:0},c).listing;
 const sale={type:"report-sale",expectedRevision:1,tradeId:"t",actualTotal:80,occurredAt:now};
 const pending=t(a,sale,c).listing;
 const review={type:"review-sale",expectedRevision:2,accepted:true};
 const rc={...c,independentReviewerAuthorized:true,reviewedTradeId:"t",verifiedCompleted:true,verifiedActualTotal:80,verifiedOccurredAt:now,verifiedSpecimenId:"p"};
 const tests=[
 ["activate",()=>a.status==="active"&&a.revision===1],
 ["permission",()=>!t(l,{type:"activate",expectedRevision:0},{...c,staffAuthorized:false}).ok],
 ["consent",()=>!t(l,{type:"activate",expectedRevision:0},{...c,sellerConsent:false}).ok],
 ["wrong scope",()=>!t(l,{type:"activate",expectedRevision:0},{...c,scope:"x"}).ok],
 ["wrong revision",()=>!t(a,{type:"pause",expectedRevision:0},c).ok],
 ["duplicate listing",()=>!t(l,{type:"activate",expectedRevision:0},{...c,otherActiveSpecimenIds:["p"]}).ok],
 ["unknown duplicate state",()=>!t(l,{type:"activate",expectedRevision:0},{...c,otherActiveSpecimenIds:null}).ok],
 ["stale ownership",()=>!t(l,{type:"activate",expectedRevision:0},{...c,ownershipObservedAt:"2026-12-02T10:00:00Z"}).ok],
 ["future ownership",()=>!t(l,{type:"activate",expectedRevision:0},{...c,ownershipObservedAt:"2026-12-02T13:00:00Z"}).ok],
 ["changed stats",()=>!t(l,{type:"activate",expectedRevision:0},{...c,attributesUnchanged:false}).ok],
 ["untradeable",()=>!t(l,{type:"activate",expectedRevision:0},{...c,tradeable:false}).ok],
 ["price edit pauses",()=>t(a,{type:"edit-price",expectedRevision:1,ask:90},c).listing.status==="paused"],
 ["invalid price",()=>!t(a,{type:"edit-price",expectedRevision:1,ask:0},c).ok],
 ["pause",()=>t(a,{type:"pause",expectedRevision:1},c).listing.status==="paused"],
 ["early expire blocked",()=>!t(a,{type:"expire",expectedRevision:1},c).ok],
 ["expiry exact",()=>t(a,{type:"expire",expectedRevision:1},{...c,now:expiresAt}).listing.status==="expired"],
 ["renew requires valid expiry",()=>!t({...a,status:"expired"},{type:"activate",expectedRevision:1},{...c,now:expiresAt,ownershipObservedAt:expiresAt}).ok],
 ["absent Pokémon pauses not sold",()=>t(a,{type:"reconcile-ownership",expectedRevision:1},{...c,ownershipReviewed:false}).listing.status==="paused"],
 ["revoked consent pauses",()=>t(a,{type:"reconcile-ownership",expectedRevision:1},{...c,sellerConsent:false}).listing.status==="paused"],
 ["withdraw",()=>t(a,{type:"withdraw",expectedRevision:1},c).listing.status==="withdrawn"],
 ["report sale pending",()=>pending.status==="pending-sale"&&pending.pendingSale.actualTotal===80],
 ["future sale rejected",()=>!t(a,{...sale,occurredAt:expiresAt},c).ok],
 ["duplicate report",()=>!t(a,sale,{...c,usedTradeIds:["t"]}).ok],
 ["self review blocked",()=>!t(pending,review,c).ok],
 ["wrong verified price",()=>!t(pending,review,{...rc,verifiedActualTotal:100}).ok],
 ["approved manual trade",()=>t(pending,review,rc).listing.completedSale.actualTotal===80],
 ["reject sale pauses",()=>t(pending,{...review,accepted:false},rc).listing.status==="paused"],
 ["duplicate on review",()=>!t(pending,review,{...rc,usedTradeIds:["t"]}).ok],
 ["sold cannot reactivate",()=>!t({...a,status:"sold"},{type:"activate",expectedRevision:1},c).ok],
 ["visible active only",()=>v(a,{...c,ownershipCurrent:true})&&!v(pending,{...c,ownershipCurrent:true})],
 ["visibility expires",()=>!v(a,{...c,now:expiresAt,ownershipCurrent:true})],
 ["visibility revocation",()=>!v(a,{...c,sellerConsent:false,ownershipCurrent:true})],
 ["impossible calendar expiry",()=>!t({...l,expiresAt:"2027-02-30T12:00:00Z"},{type:"activate",expectedRevision:0},c).ok],
 ["immutable input",()=>l.status==="draft"&&l.revision===0&&a.status==="active"]
 ];
 for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Lifecycle: '+runLifecycleTests(createListingLifecycle)+' checks passed');
