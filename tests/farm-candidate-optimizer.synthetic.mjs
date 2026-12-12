import { optimizeFarmCandidates } from '../v5-preview/farm-candidate-optimizer.mjs';
function optimizationTests(opt){
 const now="2026-12-02T12:00:00Z",start=Date.parse(now),H=3600000,M=60000;
 const q=(assetKey,amount)=>({assetKey,amount,basis:"asking",reviewed:true,currency:"pokeyen",observedAt:now});
 const p={scope:"s",now,maxQuoteAgeMs:86400000,reserved:[],cashBudget:100,ownedInventory:[{assetKey:"seed",quantity:2}],start,end:start+72*H,objective:"expected"};
 const batch=(id,offset,cost,low,expected,high,plot="plot",owned=0)=>({id,scope:"s",cropId:"berry",plots:1,plotIds:[plot],recipeReviewed:true,yieldReviewed:true,scheduleReviewed:true,accessReviewed:true,yieldPerPlot:{low,expected,high},reserveBerries:0,inputs:[{assetKey:"seed",quantity:1,ownedQuantity:owned,purchaseQuote:q("seed",cost),ownedValueQuote:q("seed",cost)}],otherCostsReviewed:true,otherCashCost:0,saleQuote:q("berry",10),saleFeeReviewed:true,saleFee:0,visits:[{kind:"plant",start:start+offset*H,end:start+offset*H+10*M},{kind:"harvest",start:start+(offset+10)*H,end:start+(offset+10)*H+10*M}]});
 const a=batch("a",0,100,10,19,20),b=batch("b",0,50,8,11,12),c=batch("c",12,50,8,11,12);
 const r=(bs=[a,b,c],policy=p)=>opt(bs,policy);
 const cases=[
 ["beats greedy",()=>r().selectedIds.join(",")==="b,c"&&r().objectiveProfit==="120"],
 ["cash conserved",()=>r().portfolio.cashReserved==="100"],
 ["low scenario chooses lower downside",()=>r([a,b,c],{...p,objective:"low"}).objectiveProfit==="60"],
 ["no overlap same plot",()=>r([b,{...b,id:"d"}]).selectedIds.length===1],
 ["different plot same visit",()=>r([b,{...b,id:"d",plotIds:["other"]}]).selectedIds.length===1],
 ["nonoverlap same plots",()=>r([b,c]).selectedIds.length===2],
 ["stock limit",()=>r([batch("s1",0,50,8,11,12,"plot",1),batch("s2",12,50,8,11,12,"plot",1)],{...p,ownedInventory:[{assetKey:"seed",quantity:1}]}).selectedIds.length===1],
 ["unknown quote excluded",()=>r([{...a,saleQuote:null}]).excluded[0].reason==="unknown-economics"],
 ["nonpositive excluded",()=>r([batch("loss",0,50,1,2,3)]).selectedIds.length===0],
 ["duplicate IDs both excluded",()=>r([b,b]).excluded.length===2],
 ["outside horizon",()=>r([c],{...p,end:start+20*H}).excluded[0].reason==="outside-horizon"],
 ["existing appointments",()=>r([b],{...p,reserved:[{start,end:start+M}]}).excluded[0].reason==="visit-overlap"],
 ["zero cash empty",()=>r([b],{...p,cashBudget:0}).objectiveProfit==="0"],
 ["empty inputs",()=>r([]).optimalWithinCandidates&&r([]).selectedIds.length===0],
 ["tie prefers less cash",()=>r([batch("expensive",0,50,6,10,11),batch("cheaper",0,20,4,7,8)]).selectedIds[0]==="cheaper"],
 ["no actual profit",()=>r().realizedProfit===null],
 ["input unchanged",()=>a.inputs[0].quantity===1&&p.cashBudget===100],
 ["mutually exclusive schedule variants even on separate plots",()=>r([{...b,alternativeGroup:"same"},{...c,alternativeGroup:"same",plotIds:["other"]}]).selectedIds.length===1],
 ["separate variant groups remain compatible",()=>r([{...b,alternativeGroup:"first"},{...c,alternativeGroup:"second"}]).selectedIds.length===2],
 ["invalid alternative group excluded",()=>[null,"",{}, "has space"].every(alternativeGroup=>r([{...b,alternativeGroup}]).excluded[0].reason==="invalid-alternative-group")],
 ["candidate cap",()=>{try{r(Array(17).fill(b));return false}catch{return true}}]
 ];for(const [n,f] of cases)if(!f())throw Error(n);return cases.length;
}
console.log('Crop optimization: '+optimizationTests(optimizeFarmCandidates)+' checks passed');
