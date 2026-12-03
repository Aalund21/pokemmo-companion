import { reconcileTradeReceipt } from '../v5-preview/trade-receipt-reconciliation.mjs';
function receiptTests(reconcile){
 const scope="s",agreedAt="2026-12-02T12:00:00Z",pre="2026-12-02T12:01:00Z",tradeAt="2026-12-02T12:02:00Z",post="2026-12-02T12:03:00Z",now="2026-12-02T12:04:00Z";
 const attrs={speciesId:132,ivs:[31,31,0,0,0,31],evs:[0,0,0,0,0,0],nature:"jolly"};
 const m={id:"manifest",scope,counterpartyToken:"other-trader",side:"seller",agreementReviewed:true,currency:"pokeyen",agreedPayment:100,agreedAt,members:[{token:"member",localId:"p",attributes:attrs,attributesReviewed:true,groupId:"box"}]};
 const row={id:"p",attributes:attrs,attributesReviewed:true,groupId:"box",groupReviewed:true};
 const snap=(id,at,records)=>({id,scope,at,records,reviewed:true,source:"reviewed-official-owned-export",completeReviewed:true});
 const a=snap("before",pre,[row]),b=snap("after",post,[]);
 const receipt={scope,manifestId:"manifest",counterpartyToken:"other-trader",side:"seller",tradeId:"trade",currency:"pokeyen",independentlyReviewed:true,completedReviewed:true,transactionLinkReviewed:true,occurredAt:tradeAt,paymentReviewed:true,actualPayment:100,membersCompleteReviewed:true,members:[{token:"member",attributes:attrs,identityReviewed:true,attributesReviewed:true}]};
 const p={scope,now,maxSnapshotGapMs:600000,maxReceiptAgeMs:600000,snapshotIntervalReviewed:true,localIdentityContinuityReviewed:true,manifestIdentityMappingReviewed:true,usedTradeIds:[]};
 const r=(manifest=m,before=a,after=b,e=receipt,policy=p)=>reconcile(manifest,before,after,e,policy);
 const throws=f=>{try{f();return false}catch{return true}};
 const tests=[
 ["exact seller match",()=>r().status==="fully-matched"&&r().inventoryMatchedMembers===1],
 ["buyer match",()=>r({...m,side:"buyer"},snap("before",pre,[]),snap("after",post,[row]),{...receipt,side:"buyer"}).status==="fully-matched"],
 ["missing receipt partial",()=>r(m,a,b,null).status==="partial"],
 ["identity continuity needed",()=>r(m,a,b,receipt,{...p,localIdentityContinuityReviewed:false}).status==="partial"],
 ["mapping needed",()=>r(m,a,b,receipt,{...p,manifestIdentityMappingReviewed:false}).status==="partial"],
 ["incomplete snapshot",()=>r(m,a,{...b,completeReviewed:false}).status==="partial"],
 ["unreviewed interval",()=>r(m,a,b,receipt,{...p,snapshotIntervalReviewed:false}).status==="partial"],
 ["seller still owns member",()=>r(m,a,{...b,records:[row]}).warnings.some(x=>x.reason==="expected-seller-member-still-owned")],
 ["incorrect box",()=>r(m,{...a,records:[{...row,groupId:"wrong"}]}).warnings.some(x=>x.reason==="seller-box-mismatch")],
 ["unknown box partial",()=>r(m,{...a,records:[{...row,groupReviewed:false}]}).status==="partial"],
 ["payment mismatch",()=>r(m,a,b,{...receipt,actualPayment:99}).status==="discrepancy"],
 ["unknown payment",()=>r(m,a,b,{...receipt,paymentReviewed:false}).status==="partial"],
 ["wrong receipt counterparty",()=>r(m,a,b,{...receipt,counterpartyToken:"different"}).status==="partial"],
 ["receipt not independently reviewed",()=>r(m,a,b,{...receipt,independentlyReviewed:false}).status==="partial"],
 ["receipt duplicate",()=>r(m,a,b,receipt,{...p,usedTradeIds:["trade"]}).status==="partial"],
 ["receipt missing member",()=>r(m,a,b,{...receipt,members:[]}).warnings.some(x=>x.reason==="receipt-member-missing")],
 ["receipt incorrect IVs",()=>r(m,a,b,{...receipt,members:[{...receipt.members[0],attributes:{...attrs,ivs:[0,31,0,0,0,31]}}]}).status==="discrepancy"],
 ["receipt unexpected member",()=>r(m,a,b,{...receipt,members:[...receipt.members,{...receipt.members[0],token:"extra"}]}).status==="discrepancy"],
 ["duplicate receipt member partial",()=>r(m,a,b,{...receipt,members:[...receipt.members,...receipt.members]}).status==="partial"],
 ["unrelated inventory loss partial",()=>r(m,{...a,records:[row,{...row,id:"extra"}]}).status==="partial"],
 ["buyer already owns",()=>r({...m,side:"buyer"},a,{...b,records:[row]},{...receipt,side:"buyer"}).status==="discrepancy"],
 ["buyer wrong nature",()=>r({...m,side:"buyer"},snap("before",pre,[]),snap("after",post,[{...row,attributes:{...attrs,nature:"timid"}}]),{...receipt,side:"buyer"}).status==="discrepancy"],
 ["future receipt partial",()=>r(m,a,b,{...receipt,occurredAt:"2026-12-02T13:00:00Z"}).status==="partial"],
 ["receipt outside snapshots",()=>r(m,a,b,{...receipt,occurredAt:now}).status==="partial"],
 ["wrong snapshot scope blocked",()=>throws(()=>r(m,{...a,scope:"other"}))],
 ["duplicate local identity blocked",()=>throws(()=>r({...m,members:[...m.members,{...m.members[0],token:"another"}]}))],
 ["private no guarantee",()=>!r().publicFeedbackEnabled&&!r().automaticallySettled&&!r().guaranteesLegitimacy],
 ["seller unknown attributes partial",()=>r(m,{...a,records:[{...row,attributesReviewed:false}]}).status==="partial"],
 ["unrelated incoming asset partial",()=>r(m,a,{...b,records:[{...row,id:"extra"}]}).status==="partial"],
 ["full sixty member receipt",()=>{const members=Array.from({length:60},(_,i)=>({...m.members[0],token:"member-"+i,localId:"p-"+i}));const records=members.map(x=>({...row,id:x.localId}));const rm=members.map(x=>({...receipt.members[0],token:x.token}));const z=r({...m,members},{...a,records},b,{...receipt,members:rm});return z.status==="fully-matched"&&z.inventoryMatchedMembers===60;}],
 ["one substitution in sixty flags discrepancy",()=>{const members=Array.from({length:60},(_,i)=>({...m.members[0],token:"member-"+i,localId:"p-"+i}));const records=members.map(x=>({...row,id:x.localId}));const rm=members.map((x,i)=>({...receipt.members[0],token:i===59?"unexpected":x.token}));const z=r({...m,members},{...a,records},b,{...receipt,members:rm});return z.status==="discrepancy"&&z.warnings.length===2;}],
 ["no raw local ID in result",()=>!JSON.stringify(r()).includes('"localId"')]
 ];for(const [name,f] of tests)if(!f())throw Error(name);return tests.length;
}
console.log('Receipt reconciliation: '+receiptTests(reconcileTradeReceipt)+' checks passed');
