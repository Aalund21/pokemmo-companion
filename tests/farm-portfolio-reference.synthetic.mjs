import { reviewFarmPortfolio } from '../v5-preview/farm-portfolio-reference.mjs';
function portfolioTests(review){
 const now="2026-12-02T12:00:00Z",start=Date.parse(now),H=3600000,M=60000;
 const q=(assetKey,amount)=>({assetKey,amount,basis:"asking",reviewed:true,currency:"pokeyen",observedAt:now});
 const p={scope:"s",now,maxQuoteAgeMs:86400000,reserved:[],cashBudget:5000,ownedInventory:[{assetKey:"seed",quantity:24}]};
 const b={id:"batch",scope:"s",cropId:"berry",plots:12,plotIds:Array.from({length:12},(_,i)=>`plot-${i}`),recipeReviewed:true,yieldReviewed:true,scheduleReviewed:true,accessReviewed:true,yieldPerPlot:{low:3,expected:5,high:7},reserveBerries:12,inputs:[{assetKey:"seed",quantity:36,ownedQuantity:12,purchaseQuote:q("seed",100),ownedValueQuote:q("seed",80)}],otherCostsReviewed:true,otherCashCost:100,saleQuote:q("berry",200),saleFeeReviewed:true,saleFee:100,visits:[{kind:"plant",start,end:start+10*M},{kind:"water",start:start+8*H,end:start+8*H+10*M},{kind:"harvest",start:start+20*H,end:start+20*H+10*M}]};
 const second={...b,id:"second",visits:b.visits.map(v=>({...v,start:v.start+24*H,end:v.end+24*H}))};
 const r=(bs=[b,second],policy=p)=>review(bs,policy);
 const cases=[
 ["two batches accepted",()=>r().accepted.length===2],
 ["cash reserved",()=>r().cashReserved==="5000"&&r().cashRemaining==="0"],
 ["seed reserved",()=>r().ownedRemaining[0].quantity==="0"],
 ["combined scenario",()=>r().estimatedEconomicProfit.expected==="12080"],
 ["stock limit",()=>r([b,second],{...p,ownedInventory:[{assetKey:"seed",quantity:12}]}).rejected[0].reason==="owned-stock"],
 ["cash limit",()=>r([b,second],{...p,cashBudget:4999}).rejected[0].reason==="cash-budget"],
 ["no projected sale reinvestment",()=>r([b,second],{...p,cashBudget:2500}).accepted.length===1&&!r().assumesReinvestment],
 ["plot conflict",()=>r([b,{...b,id:"overlap"}]).rejected[0].reason==="plot-overlap"],
 ["duplicate ID",()=>r([b,b]).rejected[0].reason==="duplicate-or-invalid-id"],
 ["unknown cash blocks",()=>r([{...b,inputs:[{...b.inputs[0],purchaseQuote:null}]}]).rejected[0].reason==="cash-cost-unknown"],
 ["unknown sale stays unknown",()=>r([{...b,saleQuote:null},second]).estimatedEconomicProfit.expected===null],
 ["rejected batch doesn't consume stock",()=>r([{...b,accessReviewed:false},second]).ownedRemaining[0].quantity==="12"],
 ["no realized profit",()=>r().realizedProfit===null],
 ["inventory unchanged",()=>p.ownedInventory[0].quantity===24],
 ["empty portfolio",()=>r([]).cashRemaining==="5000"&&r([]).estimatedEconomicProfit.expected==="0"]
 ];for(const [n,f] of cases)if(!f())throw Error(n);return cases.length;
}
console.log('Farm portfolio: '+portfolioTests(reviewFarmPortfolio)+' checks passed');
