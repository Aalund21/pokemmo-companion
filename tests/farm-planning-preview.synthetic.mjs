import { runFarmPreview } from '../v5-preview/farm-planning-preview.mjs';
import scheduler from '../v5-preview/v5-berry-schedule.js';
function previewTests(run,scheduler){
 const start=Date.parse("2026-12-02T12:00:00Z");
 const c={id:"crop-a",cropId:"example-berry",plotGroup:"patch-a",plots:12,earliestHours:0,timing:{growth:20,water:"8-12",initial:true,maxGap:12,wilt:8,duration:10,buffer:0},low:3,expected:5,high:7,reserve:12,salePrice:200,saleFee:100,otherCost:100,seeds:[{assetKey:"seed",perPlot:3,owned:12,purchasePrice:100,ownedValue:80}]};
 const p={planningOnly:true,start,hours:48,cashBudget:5000,objective:"expected",week:Array(7).fill("00:00-24:00"),stock:[{assetKey:"seed",quantity:12}],crops:[c]};
 const r=(input=p)=>run(input,scheduler);const throws=f=>{try{f();return false}catch{return true}};
 const cases=[
 ["end-to-end scheduler and optimizer",()=>r().result.selectedIds[0]==="crop-a"],
 ["expected result",()=>r().result.objectiveProfit==="6040"],
 ["timeline includes watering",()=>r().visits.some(v=>v.kind==="water")],
 ["no overlap with same plots",()=>r({...p,crops:[c,{...c,id:"crop-b"}]}).result.selectedIds.length===1],
 ["budget restriction",()=>r({...p,cashBudget:0}).result.selectedIds.length===0],
 ["stock restriction",()=>r({...p,stock:[]}).result.selectedIds.length===0],
 ["unavailable schedule",()=>r({...p,week:Array(7).fill("")}).skipped[0].reason==="no-fitting-schedule"],
 ["low objective",()=>r({...p,objective:"low"}).result.objectiveProfit==="1240"],
 ["invalid crop",()=>throws(()=>r({...p,crops:[{...c,low:9}]}))],
 ["invalid seed quantity",()=>throws(()=>r({...p,crops:[{...c,seeds:[{...c.seeds[0],perPlot:0}]}]}))],
 ["duplicate candidate",()=>throws(()=>r({...p,crops:[c,c]}))],
 ["explicit simulation flag",()=>throws(()=>r({...p,planningOnly:false}))],
 ["no actual changes",()=>!r().actualInventoryChanged&&p.stock[0].quantity===12],
 ["outside horizon",()=>r({...p,hours:24,crops:[{...c,earliestHours:20}]}).skipped.length===1]
 ];for(const [n,f] of cases)if(!f())throw Error(n);return cases.length;
}
console.log('Farm preview: '+previewTests(runFarmPreview,scheduler)+' checks passed');
