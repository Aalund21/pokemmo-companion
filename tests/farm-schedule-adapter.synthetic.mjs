import { farmScheduleAdapter } from '../v5-preview/farm-schedule-adapter.mjs';
import scheduler from '../v5-preview/v5-berry-schedule.js';
function adapterTests(adapt,scheduler){
 const start=Date.parse("2026-12-02T12:00:00Z"),H=3600000,M=60000;
 const c={plant:start,mature:start+20*H,harvest:start+20*H,deadline:start+28*H,water:[start+8*H],initial:true,durations:{plant:10,water:15,harvest:20},activeMinutes:45};
 const b={scope:"s",id:"batch",plots:12},r={scope:"s",timingReviewed:true,berryName:"Test berry"};
 const go=(choice=c,batch=b,review=r,s=scheduler)=>adapt(choice,batch,review,s);
 const cases=[
 ["real scheduler tasks",()=>go().status==="planned"&&go().batch.visits.length===3],
 ["per-visit durations",()=>go().activeMinutes===45&&go().batch.visits[1].end-go().batch.visits[1].start===15*M],
 ["elapsed including harvest",()=>go().elapsedMinutes===1220],
 ["initial watering carried",()=>go().initialWater===true],
 ["review gate",()=>go(c,b,{...r,timingReviewed:false}).status==="blocked"],
 ["scope gate",()=>go(c,b,{...r,scope:"other"}).status==="blocked"],
 ["before maturity",()=>go({...c,harvest:c.mature-M}).status==="blocked"],
 ["harvest deadline",()=>go({...c,deadline:c.harvest+M}).status==="blocked"],
 ["watering deadline",()=>go({...c,water:[c.mature-M]}).status==="blocked"],
 ["watering overlap",()=>go({...c,water:[start+M]}).status==="blocked"],
 ["fractional duration",()=>go({...c,durations:{...c.durations,water:1.5}}).status==="blocked"],
 ["active mismatch",()=>go({...c,activeMinutes:44}).status==="blocked"],
 ["wrong task count",()=>go(c,b,r,{visitTasks:()=>[]}).status==="blocked"],
 ["input unchanged",()=>b.visits===undefined&&!go().actualInventoryChanged],
 ["scheduler plan interoperability",()=>{const result=scheduler.plan({week:Array(7).fill("00:00-24:00"),start,horizon:1,...scheduler.presets.leppa,buffer:0,duration:10,limit:1});return result.choices.length===1&&go(result.choices[0]).status==="planned";}]
 ];for(const [n,f] of cases)if(!f())throw Error(n);return cases.length;
}
console.log('Farm schedule adapter: '+adapterTests(farmScheduleAdapter,scheduler)+' checks passed');
