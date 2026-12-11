import { estimateBreedingPlan } from '../v5-preview/breeding-profit-reference.mjs';
function runBreedingCases(calc){
 const now="2026-12-02T12:00:00Z",scope="synthetic",q=(amount,basis="asking")=>({amount,basis,reviewed:true,currency:"pokeyen",observedAt:now});
 const p={scope,now,maxQuoteAgeMs:86400000};
 const owned={scope,id:"a",kind:"owned",availabilityReviewed:true,eligible:true,basisReviewed:true,costBasis:100,opportunityQuote:q(150)};
 const bought={scope,id:"b",kind:"purchase",availabilityReviewed:true,eligible:true,purchaseQuote:q(200)};
 const step={parents:["a","b"],outputId:"c",rulesReviewed:true,pairingValid:true,outcomeReviewed:true,costsReviewed:true,costs:[{id:"brace",kind:"brace",quantity:2,quote:q(25)}]};
 const plan={scope,parents:[owned,bought],steps:[step],finalId:"c",saleQuote:{...q(500),targetReviewed:true},saleFeeReviewed:true,saleFee:10};
 const r=(x=plan,policy=p)=>calc(x,policy);
 const cases=[
 ["cash cost",()=>r().cashCost==="250"],
 ["historical basis",()=>r().costBasis==="350"],
 ["opportunity cost",()=>r().economicCost==="400"],
 ["estimated profit",()=>r().estimatedProfit==="140"],
 ["economic profit",()=>r().estimatedEconomicProfit==="90"],
 ["cash surplus",()=>r().cashSurplus==="240"],
 ["no actual sale",()=>r().realizedProfit===null&&!r().autoRank],
 ["loss preserved",()=>r({...plan,saleQuote:{...q(100),targetReviewed:true}}).estimatedProfit==="-260"],
 ["owned unknown basis",()=>r({...plan,parents:[{...owned,basisReviewed:false},bought]}).estimatedProfit===null],
 ["owned unknown opportunity",()=>r({...plan,parents:[{...owned,opportunityQuote:null},bought]}).estimatedEconomicProfit===null],
 ["unknown parent quote",()=>r({...plan,parents:[owned,{...bought,purchaseQuote:null}]}).cashCost===null],
 ["unknown fee",()=>r({...plan,saleFeeReviewed:false}).estimatedProfit===null],
 ["explicit zero fee",()=>r({...plan,saleFee:0}).estimatedProfit==="150"],
 ["unreviewed target price",()=>r({...plan,saleQuote:{...plan.saleQuote,targetReviewed:false}}).status==="price-unresolved"],
 ["stale sale price",()=>r({...plan,saleQuote:{...plan.saleQuote,observedAt:"2026-11-29T12:00:00Z"}}).status==="price-unresolved"],
 ["future quote",()=>r({...plan,saleQuote:{...plan.saleQuote,observedAt:"2026-12-03T12:00:00Z"}}).status==="price-unresolved"],
 ["wrong currency",()=>r({...plan,saleQuote:{...plan.saleQuote,currency:"usd"}}).status==="price-unresolved"],
 ["wrong scope",()=>r(plan,{...p,scope:"other"}).status==="blocked"],
 ["foreign parent",()=>r({...plan,parents:[{...owned,scope:"other"},bought]}).status==="blocked"],
 ["duplicate parent",()=>r({...plan,parents:[owned,{...bought,id:"a"}]}).status==="blocked"],
 ["same parent pair",()=>r({...plan,steps:[{...step,parents:["a","a"]}]}).status==="blocked"],
 ["unreviewed pairing",()=>r({...plan,steps:[{...step,pairingValid:false}]}).status==="blocked"],
 ["unknown outcomes",()=>r({...plan,steps:[{...step,outcomeReviewed:false}]}).status==="blocked"],
 ["unknown costs",()=>r({...plan,steps:[{...step,costsReviewed:false}]}).status==="blocked"],
 ["duplicate cost",()=>r({...plan,steps:[{...step,costs:[step.costs[0],step.costs[0]]}]}).status==="blocked"],
 ["unpriced cost",()=>r({...plan,steps:[{...step,costs:[{...step.costs[0],quote:null}]}]}).cashCost===null],
 ["unused parent blocked",()=>r({...plan,parents:[owned,bought,{...bought,id:"d"}]}).status==="blocked"],
 ["consumed parent cannot recur",()=>r({...plan,steps:[step,{...step,parents:["a","c"],outputId:"d"}],finalId:"d"}).status==="blocked"],
 ["output collision",()=>r({...plan,steps:[{...step,outputId:"a"}],finalId:"a"}).status==="blocked"],
 ["multi-stage conservation",()=>{const out=r({...plan,parents:[owned,bought,{...bought,id:"d",purchaseQuote:q(60)}],steps:[step,{...step,parents:["c","d"],outputId:"e",costs:[]}],finalId:"e"});return out.cashCost==="310"&&out.costBasis==="410"&&out.steps.length===2;}],
 ["source preserved",()=>r().saleQuoteBasis==="asking"],
 ["input immutable",()=>plan.parents.length===2&&step.parents[0]==="a"]
 ];for(const [n,f] of cases)if(!f())throw Error(n);return cases.length;
}
console.log('Breeding profit: '+runBreedingCases(estimateBreedingPlan)+' checks passed');
