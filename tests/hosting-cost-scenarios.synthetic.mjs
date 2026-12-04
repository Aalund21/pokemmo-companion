import { estimateRailwayUsage, hostingScenarios } from '../v5-preview/hosting-cost-scenarios.mjs';
function hostingTests(){
 const rows=hostingScenarios(),q=estimateRailwayUsage({plan:"hobby",ramGB:1,vcpu:1,storageGB:10,egressGB:100});
 const tests=[["rates",()=>q.monthly===36.5],["hobby minimum",()=>rows[0].low===5],["pro minimum",()=>rows[4].low===20],["3000 upper",()=>rows[5].high===114],["5000 upper",()=>rows[6].high===180],["volume warning",()=>q.volumeLimitWarning],["no double subscription",()=>q.usage===q.monthly],["invalid inputs",()=>{try{estimateRailwayUsage({plan:"pro",ramGB:-1,vcpu:0,storageGB:0,egressGB:0});return false}catch{return true}}]];
 for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Hosting estimates: '+hostingTests()+' checks passed');
