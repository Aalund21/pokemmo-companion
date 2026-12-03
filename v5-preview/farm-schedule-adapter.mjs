// Adapter for existing V5BerrySchedule; explicit reviewed timing required, does not verify actual berry mechanics or mutate calendar/inventory. Caller supplies scheduler instance. No default timings.
export function farmScheduleAdapter(choice, batch, review, scheduler){
 const minute=60000, valid=x=>Number.isSafeInteger(x)&&x>0&&x%minute===0;
 const fail=reason=>({status:"blocked",reason,batch:null});
 if(!choice||!batch||!review||review.scope!==batch.scope||review.timingReviewed!==true||typeof review.berryName!=="string"||!review.berryName.trim()||!scheduler||typeof scheduler.visitTasks!=="function")return fail("review-required");
 if(![choice.plant,choice.mature,choice.harvest,choice.deadline].every(valid)||choice.plant>=choice.mature||choice.harvest<choice.mature||choice.deadline<=choice.harvest||!Array.isArray(choice.water)||choice.water.length>10||!choice.water.every(valid)||typeof choice.initial!=="boolean"||!choice.durations||!["plant","water","harvest"].every(k=>Number.isSafeInteger(choice.durations[k])&&choice.durations[k]>=1&&choice.durations[k]<=120))return fail("invalid-choice");
 if(choice.water.some(t=>t<=choice.plant||t+choice.durations.water*minute>choice.mature)||choice.harvest+choice.durations.harvest*minute>choice.deadline)return fail("deadline-conflict");
 let tasks;
 try{tasks=scheduler.visitTasks(choice,review.berryName);}catch{return fail("invalid-visits");}
 const kinds=["plant",...choice.water.map(()=>"water"),"harvest"],expected=[choice.plant,...choice.water,choice.harvest];
 if(!Array.isArray(tasks)||tasks.length!==kinds.length||tasks.some((t,i)=>t?.at!==expected[i]||t.minutes!==choice.durations[kinds[i]]))return fail("adapter-mismatch");
 const visits=tasks.map((t,i)=>({kind:kinds[i],start:t.at,end:t.at+t.minutes*minute}));
 if(visits.some((v,i)=>i>0&&v.start<visits[i-1].end))return fail("visit-overlap");
 const activeMinutes=visits.reduce((n,v)=>n+(v.end-v.start)/minute,0);
 if(choice.activeMinutes!==undefined&&choice.activeMinutes!==activeMinutes)return fail("duration-mismatch");
 return {status:"planned",batch:{...batch,visits,scheduleReviewed:true},activeMinutes,elapsedMinutes:(visits.at(-1).end-visits[0].start)/minute,initialWater:choice.initial,actualInventoryChanged:false};
}
