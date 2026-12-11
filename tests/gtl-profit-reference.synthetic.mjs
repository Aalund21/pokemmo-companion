import { reconcileGtlLedger } from '../v5-preview/gtl-profit-reference.mjs';
function runLedgerCases(calc){
 const scope="synthetic-a", window={start:"2026-12-01T00:00:00Z",end:"2026-12-08T00:00:00Z"};
 const p={scope,id:"p",verified:true,kind:"purchase",assetKey:"item:synthetic",currency:"pokeyen",quantity:3,total:100,feeVerified:true,fee:1,occurredAt:"2026-11-30T00:00:00Z"};
 const s={scope,id:"s",verified:true,kind:"sale",assetKey:p.assetKey,currency:"pokeyen",quantity:1,total:60,feeVerified:true,fee:2,occurredAt:"2026-12-02T00:00:00Z",allocations:[{purchaseId:"p",quantity:1}]};
 const s2={...s,id:"s2",quantity:2,total:120,fee:4,occurredAt:"2026-12-03T00:00:00Z",allocations:[{purchaseId:"p",quantity:2}]};
 const cases=[
 ["prior purchase cost",[p,s],r=>r.resolvedProfit==="25"&&r.grossSpending==="0"],
 ["partial remainder exact",[p,s,s2],r=>r.resolvedProfit==="73"&&r.completeProfit&&r.grossSales==="180"],
 ["unsorted imports",[s2,s,p],r=>r.resolvedProfit==="73"],
 ["overallocate",[p,s,s2,{...s,id:"s3",occurredAt:"2026-12-04T00:00:00Z"}],r=>r.resolvedProfit==="73"&&r.unresolvedSales===1],
 ["duplicate ID rejected",[p,s,s],r=>r.grossSales==="0"&&r.entries.filter(e=>e.status==="duplicate").length===2],
 ["different scope",[p,{...s,scope:"other"}],r=>r.grossSales==="0"],
 ["unverified sale",[p,{...s,verified:false}],r=>r.grossSales==="0"],
 ["unknown sale fee",[p,{...s,feeVerified:false}],r=>r.grossSales==="60"&&r.unresolvedSales===1&&!r.completeProfit],
 ["unknown purchase fee",[ {...p,feeVerified:false},s],r=>r.unresolvedSales===1],
 ["zero fee known",[ {...p,fee:0},{...s,fee:0}],r=>r.resolvedProfit==="27"],
 ["negative profit",[p,{...s,total:10}],r=>r.resolvedProfit==="-25"],
 ["missing allocation",[p,{...s,allocations:[]}],r=>r.grossSales==="60"&&r.unresolvedSales===1],
 ["cross asset",[p,{...s,assetKey:"item:other"}],r=>r.unresolvedSales===1],
 ["future purchase",[ {...p,occurredAt:"2026-12-05T00:00:00Z"},s],r=>r.unresolvedSales===1],
 ["same timestamp unresolved",[ {...p,occurredAt:s.occurredAt},s],r=>r.unresolvedSales===1],
 ["duplicate lot allocation",[p,{...s,quantity:2,allocations:[{purchaseId:"p",quantity:1},{purchaseId:"p",quantity:1}]}],r=>r.unresolvedSales===1],
 ["quantity mismatch",[p,{...s,quantity:2}],r=>r.unresolvedSales===1],
 ["listing not sale",[p,{...s,kind:"listing"}],r=>r.grossSales==="0"],
 ["collection not sale",[p,{...s,kind:"collect"}],r=>r.grossSales==="0"],
 ["period exclusive end",[p,{...s,occurredAt:window.end}],r=>r.grossSales==="0"],
 ["period inclusive start",[p,{...s,occurredAt:window.start}],r=>r.grossSales==="60"],
 ["purchase spend before fees",[ {...p,occurredAt:window.start},s],r=>r.grossSpending==="100"],
 ["missing timezone",[p,{...s,occurredAt:"2026-12-02T00:00:00"}],r=>r.grossSales==="0"],
 ["fee exceeds sale",[p,{...s,fee:61}],r=>r.unresolvedSales===1],
 ["unknown fee still consumes lot",[p,{...s,feeVerified:false},s2,{...s,id:"s3",occurredAt:"2026-12-04T00:00:00Z"}],r=>r.resolvedProfit==="48"&&r.unresolvedSales===2],
 ["multi lot",[p,{...p,id:"p2",quantity:1,total:50,fee:0},{...s,quantity:2,total:100,allocations:[{purchaseId:"p",quantity:1},{purchaseId:"p2",quantity:1}]}],r=>r.resolvedProfit==="15"],
 ["safe exact large aggregate",[ {...p,quantity:1,total:Number.MAX_SAFE_INTEGER,fee:0}, {...p,id:"p2",quantity:1,total:Number.MAX_SAFE_INTEGER,fee:0}, {...s,total:Number.MAX_SAFE_INTEGER,fee:0}, {...s,id:"s2",total:Number.MAX_SAFE_INTEGER,fee:0,allocations:[{purchaseId:"p2",quantity:1}]}],r=>r.grossSales==="18014398509481982"&&r.resolvedProfit==="0"],
 ["no assumptions on fee rate",[p,{...s,fee:3}],r=>r.resolvedProfit==="24"],
 ["unverified purchase blocks profit",[ {...p,verified:false},s],r=>r.unresolvedSales===1],
 ["unknown purchase price rejected",[ {...p,total:0},s],r=>r.unresolvedSales===1]
 ];
 for(const [name,records,check] of cases){const result=calc(records,scope,window);if(!check(result))throw new Error(name+" "+JSON.stringify(result));}
 return cases.length;
}
console.log('GTL profit reference: '+runLedgerCases(reconcileGtlLedger)+' checks passed');
