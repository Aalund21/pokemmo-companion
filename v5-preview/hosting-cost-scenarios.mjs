// Planning model, NOT load benchmark. Railway container rates as checked 2026-12-02: https://docs.railway.com/pricing/plans . Excludes extras, taxes, VM/agent pricing, separate backup services. Storage usage versus allocated plan maximum is a screening warning, not capacity assurance. Arrays: average RAM GB, average vCPU, volume GB, monthly egress GB. Scenario workloads are assumptions only.
export function estimateRailwayUsage({plan,ramGB,vcpu,storageGB,egressGB}){
 const fields=[ramGB,vcpu,storageGB,egressGB];
 if(!["hobby","pro"].includes(plan)||fields.some(n=>typeof n!=="number"||!Number.isFinite(n)||n<0))throw Error("Use nonnegative measured or assumed monthly averages");
 const costs={memory:ramGB*10,cpu:vcpu*20,storage:storageGB*.15,egress:egressGB*.05},usage=Object.values(costs).reduce((s,n)=>s+n,0),minimum=plan==="hobby"?5:20;
 return {costs,usage,minimum,monthly:Math.max(usage,minimum),plan,volumeLimitWarning:plan==="hobby"&&storageGB>5};
}
export function hostingScenarios(){
 const rows=[[3,"hobby",[.25,.015,.1,.09],[.5,.05,.2,.3]],[20,"hobby",[.3,.02,.2,.6],[.65,.1,.5,2]],[50,"hobby",[.4,.04,.5,1.5],[.8,.15,1,5]],[100,"hobby",[.5,.06,1,3],[1,.25,2,10]],[500,"pro",[.8,.15,3,15],[2,.6,10,50]],[3000,"pro",[1.5,.5,15,90],[5,2,60,300]],[5000,"pro",[2,.8,25,150],[8,3,100,500]]];
 return rows.map(([dailyActive,plan,low,high])=>({dailyActive,plan,lowResources:low,highResources:high,low:estimateRailwayUsage({plan,ramGB:low[0],vcpu:low[1],storageGB:low[2],egressGB:low[3]}).monthly,high:estimateRailwayUsage({plan,ramGB:high[0],vcpu:high[1],storageGB:high[2],egressGB:high[3]}).monthly}));
}
