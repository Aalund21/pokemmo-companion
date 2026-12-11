import { createBulkLotLedger } from '../v5-preview/inventory-bulk-ledger.mjs';
function bulkLedgerTests(factory){
 const api=factory(),scope="s",now="2026-12-02T12:00:00Z",expiry="2026-12-03T12:00:00Z";
 const member={id:"stack",quantity:10,fingerprint:"berry"},inv={...member,scope,reviewed:true,tradeable:true};
 const draft={id:"lot",scope,status:"draft",channel:"direct",currency:"pokeyen",snapshotId:"snap",privateSelection:[member],privateMemberIds:["stack"],units:"10",ask:100,unitAsk:10,minimumQuantity:3,saleMode:"partial",createdAt:now,expiresAt:expiry};
 const ctx={scope,now,actorAuthorized:true,snapshotId:"snap",snapshotReviewed:true,selectionReviewed:true,inventory:[inv],otherReservedIds:[],consumedIds:[]};
 const empty=api.initial(scope),go=(s,a,c=ctx)=>api.transition(s,{expectedRevision:s.revision,...a},c);
 const r=go(empty,{type:"reserve",draft}).state;
 const report={type:"report-sale",lotId:"lot",tradeId:"trade",occurredAt:now,actualTotal:27,members:[{id:"stack",quantity:3}],feeReviewed:true,fee:0};
 const pending=go(r,report).state;
 const review={type:"review-sale",lotId:"lot",accepted:true},rc={...ctx,independentReviewerAuthorized:true,reviewedTradeId:"trade",externalUsedTradeIds:[],completedReviewed:true,verifiedActualTotal:27,verifiedOccurredAt:now,verifiedMembers:report.members};
 const sold=go(pending,review,rc).state;
 const reconcile={type:"reconcile",lotId:"lot"},post={...ctx,completeInventoryReviewed:true,inventory:[{...inv,quantity:7}]};
 const resumed=go(sold,reconcile,post).state;
 const tests=[
 ["reserve full stack",()=>r.lots[0].remaining[0].quantity===10],
 ["duplicate reserve blocked",()=>!go(r,{type:"reserve",draft:{...draft,id:"other"}}).ok],
 ["stale revision blocked",()=>!go(r,{type:"withdraw",lotId:"lot",expectedRevision:0}).ok],
 ["other reservation blocked",()=>!go(empty,{type:"reserve",draft},{...ctx,otherReservedIds:["stack"]}).ok],
 ["changed quantity blocked",()=>!go(empty,{type:"reserve",draft},{...ctx,inventory:[{...inv,quantity:9}]}).ok],
 ["protected blocked",()=>!go(empty,{type:"reserve",draft},{...ctx,inventory:[{...inv,protected:true}]}).ok],
 ["partial pending no sale",()=>pending.sales.length===0&&pending.lots[0].status==="pending-sale"],
 ["minimum quantity",()=>!go(r,{...report,members:[{id:"stack",quantity:2}]}).ok],
 ["oversell",()=>!go(r,{...report,members:[{id:"stack",quantity:11}]}).ok],
 ["future trade",()=>!go(r,{...report,occurredAt:expiry}).ok],
 ["withdraw pending blocked",()=>!go(pending,{type:"withdraw",lotId:"lot"}).ok],
 ["independent review required",()=>!go(pending,review).ok],
 ["exact evidence",()=>!go(pending,review,{...rc,verifiedActualTotal:30}).ok],
 ["actual proceeds not asking",()=>sold.sales[0].actualTotal===27&&sold.sales[0].fee===0],
 ["remaining seven",()=>sold.lots[0].remaining[0].quantity===7],
 ["pause before reoffer",()=>sold.lots[0].status==="paused-review"],
 ["old snapshot blocked",()=>!go(sold,reconcile,{...ctx,completeInventoryReviewed:true}).ok],
 ["reconciled resume",()=>resumed.lots[0].status==="reserved"&&resumed.sales[0].reconciled],
 ["trade replay",()=>!go(resumed,report).ok],
 ["external trade replay",()=>!go(pending,review,{...rc,externalUsedTradeIds:["trade"]}).ok],
 ["whole lot requires all",()=>{const l=go(empty,{type:"reserve",draft:{...draft,saleMode:"whole-lot"}}).state;return !go(l,report).ok}],
 ["expire releases reservation",()=>go(r,{type:"expire",lotId:"lot"},{...ctx,now:expiry}).state.lots[0].status==="expired"],
 ["scope isolation",()=>!go(r,{type:"withdraw",lotId:"lot"},{...ctx,scope:"other"}).ok],
 ["no actual game actions",()=>empty.lots.length===0&&go(empty,{type:"reserve",draft}).published===false],
 ["final remainder below minimum permitted",()=>{const s={...resumed,lots:[{...resumed.lots[0],minimumQuantity:8}]};return go(s,{...report,tradeId:"trade2",members:[{id:"stack",quantity:7}]}).ok}]
 ];for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Bulk ledger: '+bulkLedgerTests(createBulkLotLedger)+' checks passed');
