import { createDirectTradeTools } from './direct-trade-reference.mjs';
import { makeSavedMarketSearches } from './saved-market-searches.mjs';
// Private offline matching of reviewed owned specimens against authenticated public wanted projections. Buyer cap is not a firm offer or sale. No publication, contact, purchasing or client access. Caller supplies trusted scope, permissions, identity, ownership and canonical stats.
export function matchOwnedToWanted(owned,wanted,policy){
 const market=makeSavedMarketSearches(),trade=createDirectTradeTools();
 const key=s=>typeof s==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(s);
 const pos=n=>Number.isSafeInteger(n)&&n>0;
 const stamp=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(s)?Date.parse(s):NaN;
 const now=stamp(policy?.now);
 const out=(status,matches=[])=>({status,matches,autoContact:false,autoList:false,autoSell:false});
 if(!owned||owned.scope!==policy?.scope||!key(owned.privateSpecimenId)||!Array.isArray(wanted)||!Number.isFinite(now)||!pos(policy?.minimumAsk))return out("invalid");
 if(policy.staffAuthorized!==true||policy.directoryReadAuthorized!==true)return out("disabled");
 if(owned.tradeable!==true||policy.ownershipCurrent!==true||policy.attributesReviewed!==true)return out("review-ownership");
 const count=new Map();for(const w of wanted)if(key(w?.id))count.set(w.id,(count.get(w.id)||0)+1);
 const results=[];
 for(const w of wanted){
   if(!w||!key(w.id)||count.get(w.id)!==1||w.reviewedProjection!==true||w.status!=="active"||w.currency!=="pokeyen"||!key(w.buyerAlias)||w.buyerAlias===policy.ownPublicAlias||!Number.isFinite(stamp(w.expiresAt))||stamp(w.expiresAt)<=now||!pos(w.maxPrice)||!market.validateQuery(w.query)||w.query.price?.max!==w.maxPrice)continue;
   const proposed=Math.max(policy.minimumAsk,w.query.price?.min??1);
   if(proposed>w.maxPrice)continue;
   // Reuse the same matching rules as the seller directory, using a hypothetical price only.
   const synthetic={id:"local-comparison",status:"active",channel:"direct",currency:"pokeyen",ask:proposed,expiresAt:w.expiresAt,attributes:owned.attributes};
   if(!trade.search([synthetic],w.query,policy.now).length)continue;
   results.push({wantedId:w.id,buyerAlias:w.buyerAlias,minimumCompatibleAsk:proposed,buyerMaxPrice:w.maxPrice,expiresAt:w.expiresAt,requiresManualNegotiation:true});
 }
 results.sort((a,b)=>b.buyerMaxPrice-a.buyerMaxPrice||a.wantedId.localeCompare(b.wantedId));
 return out("reviewed",results);
}
