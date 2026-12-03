import { planFarmAndActivities } from '../v5-preview/farm-activity-bridge.mjs';
import activity from '../v5-preview/v5-activity-plan.js';
import scheduler from '../v5-preview/v5-berry-schedule.js';
function combinedTests(plan,activity,scheduler){
 const now="2026-12-02T12:00:00Z",start=Date.parse(now),M=60000,H=3600000;
 const q=(assetKey,amount)=>({assetKey,amount,basis:"asking",reviewed:true,currency:"pokeyen",observedAt:now});
 const b={id:"farm",scope:"s",cropId:"berry",plots:1,plotIds:["plot"],recipeReviewed:true,yieldReviewed:true,scheduleReviewed:true,accessReviewed:true,yieldPerPlot:{low:2,expected:4,high:6},reserveBerries:0,inputs:[{assetKey:"seed",quantity:1,ownedQuantity:0,purchaseQuote:q("seed",10)}],otherCostsReviewed:true,otherCashCost:0,saleQuote:q("berry",10),saleFeeReviewed:true,saleFee:0,visits:[{kind:"plant",start,end:start+10*M},{kind:"water",start:start+H,end:start+H+10*M},{kind:"harvest",start:start+2*H,end:start+2*H+10*M}]};
 const p={scope:"s",now,maxQuoteAgeMs:86400000,reserved:[],cashBudget:100,ownedInventory:[],start,end:start+3*H,objective:"expected"};
 const c={id:"manual",name:"Synthetic activity",manual:true,readyAt:start,minutes:20,reward:100,cost:5,maxRuns:3,repeatable:true,economicsReviewed:true,nonFarmReviewed:true,costReviewed:true,rewardReviewed:true};
 const a={start,hours:3,week:Array(7).fill("00:00-24:00"),candidates:[c],records:{},eligibleIds:[],completedRegions:[],blocked:[]};
 const e={activity,scheduler,rematch:{kind:()=>false}};
 const r=(bs=[b],policy=p,input=a,eng=e)=>plan(bs,policy,input,eng);
 const cases=[
 ["existing planner works",()=>r().status==="planned"&&r().activity.rows.length===3],
 ["farm visits preserved",()=>r().timeline.filter(x=>x.source==="farm").length===3],
 ["activities avoid visits",()=>r().activity.rows.every(row=>b.visits.every(v=>!(row.start<v.end&&row.end>v.start)))],
 ["combined active minutes",()=>r().activeMinutes===90],
 ["farm expected and activity net",()=>r().combinedEstimatedEconomicProfit.expected==="315"],
 ["low combined",()=>r().combinedEstimatedEconomicProfit.low==="295"],
 ["cash conservation",()=>r().cashRemaining==="75"],
 ["no realized profit",()=>r().realizedProfit===null&&!r().assumesReinvestment],
 ["no farms",()=>r([]).status==="planned"&&r([]).combinedEstimatedEconomicProfit.expected==="285"],
 ["horizon mismatch",()=>r([b],p,{...a,hours:2}).status==="blocked"],
 ["unreviewed rewards",()=>r([b],p,{...a,candidates:[{...c,rewardReviewed:false}]}).reason==="activity-review-required"],
 ["unreviewed farming overlap",()=>r([b],p,{...a,candidates:[{...c,nonFarmReviewed:false}]}).reason==="activity-review-required"],
 ["calendar conflict removes crop",()=>r([b],p,{...a,blocked:[{start,end:start+M}]}).selectedFarmIds.length===0],
 ["activity expenses over cash",()=>r([b],{...p,cashBudget:20}).reason==="combined-cash-budget"],
 ["farm visit outside available time",()=>r([b],p,{...a,week:Array(7).fill("")}).reason==="farm-availability-conflict"],
 ["travel review required",()=>r([b],p,{...a,travel:{origin:"test",sameMinutes:0,crossMinutes:0,sameCost:0,crossCost:0}}).reason==="farm-travel-review-required"],
 ["input unchanged",()=>a.blocked.length===0&&p.reserved.length===0]
 ];for(const [n,f] of cases)if(!f())throw Error(n);return cases.length;
}
console.log('Combined farm activity: '+combinedTests(planFarmAndActivities,activity,scheduler)+' checks passed');
