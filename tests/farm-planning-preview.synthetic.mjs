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
 ["reschedule around existing appointment",()=>{const v=r().visits[0],blocked=[[v.start,v.end]],o=r({...p,blocked});return o.result.selectedIds.length===1&&o.visits[0].start>=v.end&&!o.visits.some(x=>x.start<v.end&&x.end>v.start)&&blocked[0][0]===v.start}],
 ["overlapping reservations",()=>{const blocked=[[start,start+1800000],[start+600000,start+3600000]],o=r({...p,blocked});return o.result.selectedIds.length===1&&o.visits.every(v=>v.start>=start+3600000)}],
 ["fully reserved horizon",()=>{const o=r({...p,blocked:[[start,start+48*3600000]]});return !o.result.selectedIds.length&&!o.visits.length&&o.skipped[0].reason==="no-fitting-schedule"}],
 ["reject invalid reservations",()=>[null,{},[[start,start]],[[start+1,start]],[[start,Infinity]],[[start+.5,start+1000]],Array.from({length:2001},()=>[start,start+1])].every(blocked=>throws(()=>r({...p,blocked})))],
 ["automatic stagger across 2–8 patches",()=>{for(let n=2;n<=8;n++){const crops=Array.from({length:n},(_,i)=>({...c,id:"crop-"+i,plotGroup:"patch-"+i,seeds:[{...c.seeds[0],owned:0}]})),input={...p,crops,cashBudget:40000,stock:[]},before=JSON.stringify(input),o=r(input);if(o.result.selectedIds.length!==n||new Set(o.result.selectedIds).size!==n||o.scheduleAlternatives>16||o.result.objectiveProfit!==String(5800*n)||o.visits.some((v,i)=>i&&v.start<o.visits[i-1].end)||o.result.portfolio.accepted.some(a=>!o.result.selectedIds.includes(a.id))||JSON.stringify(input)!==before)return false;}return true;}],
 ["shared stock cannot be counted twice",()=>r({...p,cashBudget:10000,crops:[c,{...c,id:"second",plotGroup:"other"}]}).result.selectedIds.length===1],
 ["alternatives respect cash cap",()=>r({...p,cashBudget:3000,stock:[],crops:[c,{...c,id:"second",plotGroup:"other"}].map(x=>({...x,seeds:[{...x.seeds[0],owned:0}]}))}).result.selectedIds.length===0],
 ["excluded alternatives collapse to original crop IDs",()=>{const o=r({...p,cashBudget:0,crops:[c,{...c,id:"second:0",plotGroup:"other"}]});return o.result.excluded.length===2&&o.result.excluded.every(x=>["crop-a","second:0"].includes(x.id)&&x.reason==="individual-resource-limit")}],
 ["selected IDs and visit IDs agree",()=>{const o=r({...p,cashBudget:10000,stock:[],crops:[c,{...c,id:"second:0",plotGroup:"other"}].map(x=>({...x,seeds:[{...x.seeds[0],owned:0}]}))});return o.result.selectedIds.length===2&&o.visits.every(v=>o.result.selectedIds.includes(v.id))}],
 ["outside horizon",()=>r({...p,hours:24,crops:[{...c,earliestHours:20}]}).skipped.length===1]
 ];for(const [n,f] of cases)if(!f())throw Error(n);return cases.length;
}
console.log('Farm preview: '+previewTests(runFarmPreview,scheduler)+' checks passed');
