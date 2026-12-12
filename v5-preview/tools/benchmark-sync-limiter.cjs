'use strict';
// Synthetic local-only CPU benchmark. No server, real accounts, filesystem data or external network.
const {performance}=require('node:perf_hooks'),{limiter}=require('../sync-http.cjs');
function previous({clock,windowMs,maxKeys}){
 const buckets=new Map();
 return (key,limit)=>{const now=clock();for(const [k,v] of buckets)if(v.until<=now)buckets.delete(k);let b=buckets.get(key);if(!b){if(buckets.size>=maxKeys)return false;b={count:0,until:now+windowMs};buckets.set(key,b)}if(b.count>=limit)return false;b.count++;return true};
}
function run(make,clients,rounds){
 let time=0;const l=make({clock:()=>time,windowMs:100,maxKeys:clients});
 const keys=Array.from({length:clients},(_,i)=>'synthetic-'+i);
 let allowed=0,denied=0;const cpu=process.cpuUsage(),start=performance.now();
 for(let round=0;round<rounds;round++){
  time=round*100;
  for(const key of keys){if(l(key,1))allowed++;else denied++;}
  for(const key of keys){if(l(key,1))allowed++;else denied++;}
 }
 const elapsedMs=performance.now()-start,used=process.cpuUsage(cpu);
 if(allowed!==clients*rounds||denied!==clients*rounds)throw Error('Rate limiter changed decisions');
 return {elapsedMs,cpuMs:(used.user+used.system)/1000,allowed,denied};
}
const rows=[];
for(const clients of [3,20,50,100,500,2000]){
 const rounds=10;run(previous,Math.min(clients,100),2);run(limiter,Math.min(clients,100),2);
 const baseline=run(previous,clients,rounds),optimized=run(limiter,clients,rounds);
 rows.push({clients,requests:clients*rounds*2,baselineMs:+baseline.elapsedMs.toFixed(3),optimizedMs:+optimized.elapsedMs.toFixed(3),baselineCpuMs:+baseline.cpuMs.toFixed(3),optimizedCpuMs:+optimized.cpuMs.toFixed(3)});
}
console.log(JSON.stringify({node:process.version,scope:'rate limiter microbenchmark only; not server capacity or cost',rows},null,2));
