import { projectSeedCycles } from '../v5-preview/seed-cycle-reference.mjs';
function seedTests(project){
 const base=Date.parse("2026-12-02T12:00:00Z"),H=3600000;
 const c={id:"c1",berryKey:"berry",plots:12,start:base,end:base+20*H,recipeReviewed:true,yieldReviewed:true,extractionReviewed:true,scheduleReviewed:true,accessReviewed:true,seedsPerPlot:[{assetKey:"seed-a",quantity:2},{assetKey:"seed-b",quantity:1}],tools:[{assetKey:"tool",quantity:12}],extractBerries:12,reserveBerries:6,cashCost:100,costReviewed:true,harvest:{low:2,expected:4,high:6},extraction:{low:[{assetKey:"seed-a",quantity:12},{assetKey:"seed-b",quantity:6}],expected:[{assetKey:"seed-a",quantity:24},{assetKey:"seed-b",quantity:12}],high:[{assetKey:"seed-a",quantity:36},{assetKey:"seed-b",quantity:18}]}};
 const second={...c,id:"c2",start:c.end,end:c.end+20*H};
 const plan={scope:"s",stockReviewed:true,stock:[{assetKey:"seed-a",quantity:24},{assetKey:"seed-b",quantity:12},{assetKey:"tool",quantity:24}],cashBudget:200,cycles:[c,second]};
 const r=(x=plan,p={scope:"s"})=>project(x,p),expected=()=>r().scenarios.expected;
 const stock=(s,k)=>s.projectedStock.find(x=>x.assetKey===k)?.quantity;
 const tests=[
 ["expected two cycles",()=>expected().completedCycles===2],
 ["low shortage",()=>r().scenarios.low.blocked.reason==="stock-shortage"],
 ["high surplus seed",()=>stock(r().scenarios.high,"seed-a")==="48"],
 ["expected replenishes exact recipe",()=>stock(expected(),"seed-a")==="24"&&stock(expected(),"seed-b")==="12"],
 ["tools consumed",()=>stock(expected(),"tool")==="0"],
 ["berry reserve",()=>stock(expected(),"berry")==="12"],
 ["berries available for sale",()=>expected().rows[0].availableToSell==="30"],
 ["cash expense",()=>expected().cashRemaining==="0"],
 ["no reinvestment",()=>r({...plan,cashBudget:100}).scenarios.expected.blocked.reason==="cash-shortage"],
 ["no actual stock changes",()=>!r().actualInventoryChanged&&plan.stock[0].quantity===24],
 ["no guaranteed yield",()=>!r().guaranteedYield],
 ["scope gate",()=>r(plan,{scope:"other"}).status==="blocked"],
 ["unreviewed inventory",()=>r({...plan,stockReviewed:false}).status==="blocked"],
 ["unreviewed extraction",()=>r({...plan,cycles:[{...c,extractionReviewed:false}]}).status==="blocked"],
 ["unreviewed schedule",()=>r({...plan,cycles:[{...c,scheduleReviewed:false}]}).status==="blocked"],
 ["overlap",()=>r({...plan,cycles:[c,{...second,start:c.start}]}).status==="blocked"],
 ["duplicate cycle",()=>r({...plan,cycles:[c,{...second,id:c.id}]}).status==="blocked"],
 ["duplicate inventory",()=>r({...plan,stock:[...plan.stock,plan.stock[0]]}).status==="blocked"],
 ["wrong seed type",()=>r({...plan,stock:[{assetKey:"other",quantity:999},...plan.stock.slice(1)]}).scenarios.expected.blocked.reason==="stock-shortage"],
 ["tool shortage",()=>r({...plan,stock:plan.stock.slice(0,2)}).scenarios.expected.blocked.reason==="stock-shortage"],
 ["harvest shortfall",()=>r({...plan,cycles:[{...c,extractBerries:30}]}).scenarios.low.blocked.reason==="harvest-shortfall"],
 ["no phantom seeds",()=>r({...plan,cycles:[{...c,extractBerries:0}]}).status==="blocked"],
 ["zero extraction valid",()=>r({...plan,cycles:[{...c,extractBerries:0,extraction:{low:[],expected:[],high:[]},tools:[]}]}).scenarios.expected.completedCycles===1],
 ["duplicate recipe",()=>r({...plan,cycles:[{...c,seedsPerPlot:[c.seedsPerPlot[0],c.seedsPerPlot[0]]}]}).status==="blocked"],
 ["asset role conflict",()=>r({...plan,cycles:[{...c,seedsPerPlot:[{assetKey:"berry",quantity:1}]}]}).status==="blocked"],
 ["unknown cash",()=>r({...plan,cycles:[{...c,costReviewed:false}]}).status==="blocked"]
 ];for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Seed cycles: '+seedTests(projectSeedCycles)+' checks passed');
