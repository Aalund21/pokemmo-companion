import { createDirectTradeTools } from '../v5-preview/direct-trade-reference.mjs';
function runDirectTests(factory){
 const t=factory(),now="2026-12-02T12:00:00Z",expiresAt="2026-12-03T12:00:00Z",scope="test-scope";
 const raw={object_id:"private-specimen",species_id:130,species_name:"Gyarados",iv:[31,31,20,0,31,31],ev:[0,252,0,0,4,252],ownerName:"private-name"};
 const extras={form:"normal",nature:"adamant",ability:"intimidate",gender:"female",shiny:false,alpha:false,hiddenAbility:false,level:50,eggGroup:"dragon",moves:["waterfall"],particles:[]};
 const ctx={scope,ownershipReviewed:true,tradeable:true,listingId:"listing-1",now,expiresAt};
 const owned=t.fromOwned(raw,extras,ctx),draft=t.listingDraft(owned,200000,ctx);
 const policy={staffAuthorized:true,sellerConsent:true,sellerIdentityReviewed:true,publicSellerAlias:"test-seller",now};
 const preview=t.publicListingPreview(draft,policy),active={...preview,status:"active"};
 const ev={scope,listingId:draft.id,privateSpecimenId:raw.object_id,tradeId:"trade-1",actualTotal:180000,currency:"pokeyen",occurredAt:"2026-12-02T13:00:00Z",completed:true,independentlyReviewed:true,feeReviewed:true,fee:0};
 const match=q=>t.search([active],q,now).length===1;
 const throws=f=>{try{f();return false}catch{return true}};
 const tests=[
 ["imports six IVs",()=>owned.attributes.ivs[1]===31],
 ["imports EVs",()=>owned.attributes.evs[1]===252],
 ["unknown stats remain unknown",()=>t.fromOwned(raw,{},ctx).attributes.alpha===null],
 ["ownership review required",()=>throws(()=>t.fromOwned(raw,extras,{...ctx,ownershipReviewed:false}))],
 ["gift/untradeable blocked",()=>throws(()=>t.listingDraft({...owned,tradeable:false},100,ctx))],
 ["unknown tradeability blocked",()=>throws(()=>t.listingDraft({...owned,tradeable:null},100,ctx))],
 ["cross scope blocked",()=>throws(()=>t.listingDraft(owned,100,{...ctx,scope:"other"}))],
 ["minimum comparable matches",()=>match(t.comparableSearch(owned))],
 ["exact comparable matches",()=>match(t.comparableSearch(owned,"exact"))],
 ["level match",()=>match({level:{min:50,max:50}})],
 ["price range",()=>match({price:{max:200000}})&&!match({price:{max:199999}})],
 ["perfect count",()=>match({perfectCount:{min:4}})&&!match({perfectCount:{min:5}})],
 ["nature filter",()=>!match({nature:"jolly"})],
 ["false boolean is real filter",()=>match({shiny:false})&&!match({shiny:true})],
 ["unknown boolean not false",()=>t.search([{...active,attributes:{...active.attributes,shiny:null}}],{shiny:false},now).length===0],
 ["move filter",()=>match({requiredMoves:["waterfall"]})&&!match({requiredMoves:["surf"]})],
 ["IV filter",()=>match({ivs:{hp:{min:31},attack:{min:31}}})&&!match({ivs:{defense:{min:31}}})],
 ["EV filter",()=>match({evs:{speed:{min:252}}})],
 ["invalid filter rejects",()=>!match({ivs:{hp:{min:32}}})&&!match({unsupported:true})],
 ["OR stat group",()=>match({statGroups:[{mode:"any",conditions:[{field:"ivs",stat:"defense",range:{min:31}},{field:"ivs",stat:"speed",range:{min:31}}]}]})],
 ["count stat group",()=>match({statGroups:[{mode:"count",min:2,conditions:[{field:"ivs",stat:"hp",range:{min:31}},{field:"ivs",stat:"speed",range:{min:31}},{field:"ivs",stat:"defense",range:{min:31}}]}]})],
 ["draft not searchable",()=>t.search([draft],{},now).length===0],
 ["expired listing hidden",()=>t.search([active],{},expiresAt).length===0],
 ["publication permission gate",()=>t.publicListingPreview(draft,{...policy,staffAuthorized:false})===null],
 ["seller consent gate",()=>t.publicListingPreview(draft,{...policy,sellerConsent:false})===null],
 ["preview excludes raw identifiers",()=>!JSON.stringify(preview).includes("private-")&&!JSON.stringify(preview).includes(scope)],
 ["no auto publication",()=>preview.status==="preview"],
 ["actual sale not ask",()=>t.recordCompletedTrade(draft,ev,{scope,now:"2026-12-02T14:00:00Z"}).transaction.total===180000],
 ["manual proof pending",()=>t.recordCompletedTrade(draft,{...ev,independentlyReviewed:false},{scope,now:"2026-12-02T14:00:00Z"}).status==="pending-review"],
 ["unknown fee not zero",()=>t.recordCompletedTrade(draft,{...ev,feeReviewed:false},{scope,now:"2026-12-02T14:00:00Z"}).transaction.fee===null],
 ["confirmed zero fee",()=>t.recordCompletedTrade(draft,ev,{scope,now:"2026-12-02T14:00:00Z"}).transaction.fee===0],
 ["duplicate sale blocked",()=>t.recordCompletedTrade(draft,ev,{scope,now:"2026-12-02T14:00:00Z",previousTradeIds:[ev.tradeId]}).status==="duplicate-review"],
 ["listing reuse blocked",()=>t.recordCompletedTrade(draft,ev,{scope,now:"2026-12-02T14:00:00Z",completedListingIds:[draft.id]}).status==="duplicate-review"],
 ["mismatched specimen blocked",()=>t.recordCompletedTrade(draft,{...ev,privateSpecimenId:"other"},{scope,now:"2026-12-02T14:00:00Z"}).status==="invalid-evidence"],
 ["different currency blocked",()=>t.recordCompletedTrade(draft,{...ev,currency:"usd"},{scope,now:"2026-12-02T14:00:00Z"}).status==="invalid-evidence"],
 ["future sale blocked",()=>t.recordCompletedTrade(draft,ev,{scope,now}).status==="invalid-evidence"],
 ["draft initial revision",()=>draft.revision===0],
 ["impossible calendar expiry",()=>throws(()=>t.listingDraft(owned,100,{...ctx,expiresAt:"2027-02-30T12:00:00Z"}))],
 ["sale not confirmed by listing disappearance",()=>t.recordCompletedTrade(draft,{...ev,completed:false},{scope,now:"2026-12-02T14:00:00Z"}).status==="pending-review"]
 ];
 for(const [n,c] of tests)if(!c())throw Error(n);return tests.length;
}
console.log('Direct trade: '+runDirectTests(createDirectTradeTools)+' checks passed');
