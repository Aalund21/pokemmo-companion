/* Single-pass dispatch prototype, only an injected test provider, no background schedule or network. */
'use strict';
const titles=Object.freeze({'Watering':'Check berry moisture','Harvest':'Check berry harvest','Personal resets':'Check activity reset','Battles':'Check battle eligibility','Raids':'Check raid eligibility'});
async function dispatchOnce(storage,provider,{limit=20,timeoutMs=10000}={}){
 if(!provider||typeof provider.send!=='function'||!Number.isInteger(limit)||limit<1||limit>100||!Number.isInteger(timeoutMs)||timeoutMs<1||timeoutMs>30000)throw Error('Invalid dispatch configuration');
 const stats={claimed:0,accepted:0,transient:0,permanent:0,skipped:0,uncertain:0};
 for(let i=0;i<limit;i++){
 const [job]=storage.claimReminderDispatch(1);if(!job)break;stats.claimed++;
 if(!storage.recheckReminderDispatch(job)||!Object.hasOwn(titles,job.category)){stats.skipped++;continue}
 let outcome='transient',timer;const controller=new AbortController();
 try{
 const result=await Promise.race([Promise.resolve().then(()=>provider.send({deviceId:job.deviceId,key:job.key,title:titles[job.category],body:'Open the companion and verify in game.',expiresAt:job.expiresAt},{signal:controller.signal})),new Promise(resolve=>{timer=setTimeout(()=>{controller.abort();resolve({outcome:'transient'})},timeoutMs)})]);
 if(['accepted','transient','permanent'].includes(result?.outcome))outcome=result.outcome;
 }catch{}finally{clearTimeout(timer)}
 try{storage.finishReminderDispatch(job,outcome);stats[outcome]++}catch(e){if(e.code!=='CONFLICT')throw e;stats.uncertain++}
 }
 return stats;
}
module.exports={dispatchOnce};
