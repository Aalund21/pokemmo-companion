import { createDirectTradeTools } from '../v5-preview/direct-trade-reference.mjs';
import { createListingLifecycle } from '../v5-preview/direct-trade-lifecycle.mjs';
import { createInventoryWealth } from '../v5-preview/inventory-wealth-reference.mjs';

import { createFilteredLots } from '../v5-preview/inventory-filtered-lots.mjs';
import { createBulkLotLedger } from '../v5-preview/inventory-bulk-ledger.mjs';
function tradeIntegrationTests(){
 const scope="scope",now="2026-12-02T12:00:00Z",expiresAt="2026-12-03T12:00:00Z";
 const trade=createDirectTradeTools(),lifecycle=createListingLifecycle(),wealth=createInventoryWealth(),filter=createFilteredLots(),ledger=createBulkLotLedger();
 const o=trade.fromOwned({object_id:"p",species_id:132,iv:[31,31,0,0,0,31],ev:[0,0,0,0,0,0]}, {nature:"jolly"},{scope,ownershipReviewed:true,tradeable:true});
 const d=trade.listingDraft(o,100,{scope,listingId:"single",now,expiresAt});
 const context={scope,now,actorAuthorized:true,staffAuthorized:true,sellerConsent:true,sellerIdentityReviewed:true,ownershipReviewed:true,tradeable:true,privateSpecimenId:"p",attributesUnchanged:true,ownershipObservedAt:now,maxOwnershipAgeMs:3600000,maxListingAgeMs:172800000,otherActiveSpecimenIds:[],usedTradeIds:[]};
 const active=lifecycle.transition(d,{type:"activate",expectedRevision:0},context);
 const fp=wealth.attrsKey(o.attributes);
 const owned=[{id:"p",scope,kind:"pokemon",attributes:o.attributes,identityReviewed:true,tradeable:true},{id:"p2",scope,kind:"pokemon",attributes:o.attributes,identityReviewed:true,tradeable:true}];
 const groups=[{id:"box",scope,kind:"pokemon-box",memberIds:["p","p2"],membershipReviewed:true,completeMembership:true}];
 const quotes=owned.map(x=>({scope,assetId:x.id,fingerprint:fp,unitPrice:100,basis:"asking-comparable",reviewed:true,comparabilityReviewed:true,currency:"pokeyen",observedAt:now}));
 const view=wealth.assess(groups,owned,quotes,{scope,now,maxQuoteAgeMs:3600000,inventoryReviewed:true,completeInventory:true,protectedIds:[],reservedIds:[]});
 const selectCtx={scope,snapshotId:"snapshot",groupIds:["box"],now,selectionReviewed:true};
 const selection=filter.select(view,{kind:"pokemon",attributes:{speciesId:132,perfectCount:{min:3}}},selectCtx);
 const draft=filter.draft(view,selection,{id:"bulk",ids:["p","p2"],ask:200,saleMode:"partial",unitAsk:100,minimumQuantity:1,expiresAt},selectCtx);
 const c={...selectCtx,actorAuthorized:true,snapshotReviewed:true,inventory:owned.map(x=>({id:x.id,scope,quantity:1,fingerprint:fp,reviewed:true,tradeable:true})),otherReservedIds:[],consumedIds:[]};
 const empty=ledger.initial(scope);
 const go=(s,a,ctx=c)=>ledger.transition(s,{expectedRevision:s.revision,...a},ctx);
 const reserved=go(empty,{type:"reserve",draft});
 const report={type:"report-sale",lotId:"bulk",tradeId:"sale1",actualTotal:90,occurredAt:now,members:[{id:"p",quantity:1}]};
 const pending=go(reserved.state,report).state;
 const reviewed=go(pending,{type:"review-sale",lotId:"bulk",accepted:true},{...c,independentReviewerAuthorized:true,reviewedTradeId:"sale1",externalUsedTradeIds:[],completedReviewed:true,verifiedActualTotal:90,verifiedOccurredAt:now,verifiedMembers:report.members});
 const after=go(reviewed.state,{type:"reconcile",lotId:"bulk"},{...c,completeInventoryReviewed:true,inventory:c.inventory.slice(1)});
 const cases=[
 ["actual draft activates",()=>active.ok&&active.listing.status==="active"],
 ["actual filtered draft reserves",()=>reserved.ok&&reserved.state.lots[0].remaining.length===2],
 ["single listing reservation blocks bulk",()=>!go(empty,{type:"reserve",draft},{...c,otherReservedIds:["p"]}).ok],
 ["one Pokémon actual sale",()=>reviewed.ok&&reviewed.state.sales[0].actualTotal===90&&reviewed.state.sales[0].fee===null],
 ["only unsold Pokémon remain",()=>after.ok&&after.state.lots[0].remaining[0].id==="p2"],
 ["future trade consistent",()=>{const e={scope,listingId:d.id,privateSpecimenId:"p",tradeId:"t",actualTotal:90,currency:"pokeyen",occurredAt:expiresAt,completed:true,independentlyReviewed:true};return trade.recordCompletedTrade(d,e,{scope,now}).status==="invalid-evidence"&&!lifecycle.transition(active.listing,{type:"report-sale",expectedRevision:1,tradeId:"t",actualTotal:90,occurredAt:expiresAt},context).ok}],
 ["no changes to owned inputs",()=>owned.length===2&&view.totalEstimatedValue==="200"]
 ];for(const [n,f] of cases)if(!f())throw Error(n);return cases.length;
}
console.log('Trade integration: '+tradeIntegrationTests()+' checks passed');
