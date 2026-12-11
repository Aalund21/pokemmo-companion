// Pure offline historical aggregation; not wired to app. Input is reviewed, canonical, rights-cleared synthetic/authorized evidence only, never pooled private logs.
// Upstream must authenticate evidence, canonical event keys, source/lineage, exact asset/variant, collection times, consent and deduplication across accounts. For asking mirrors, eventKey must identify the same upstream snapshot; no independent source credit for mirrors.
// UTC fixed buckets, unweighted median of observed unit prices, not a volume-weighted market price. Counts are accepted observations, not full market volume. ConfirmedUnits is only the quantity represented by accepted sales. Min sample threshold explicitly chosen upstream. No default forecast or publishing.
export function summarizeMarketHistory(records, query, policy) {
  const token=s=>typeof s==="string"&&/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,127}$/.test(s);
  const positive=n=>Number.isSafeInteger(n)&&n>0;
  const ts=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(s)?Date.parse(s):NaN;
  const metrics=["confirmed","estimated","lowest-asking"];
  const registry={verifiedPlayer:"companion-reviewed",hub:"hub-feed",mmobreeder:"hub-feed"};
  const from=ts(query?.from), to=ts(query?.to), step=query?.bucketMs;
  if(!Array.isArray(records)||!token(query?.assetKey)||query.currency!=="pokeyen"||!Number.isFinite(from)||!Number.isFinite(to)||from>=to||!positive(step)||(to-from)%step!==0||(to-from)/step>366||!positive(policy?.minSamples)||!Array.isArray(policy?.approvedSources))throw TypeError("Invalid history query or policy");
  const rejected={invalid:0,disabled:0,duplicate:0,conflict:0,superseded:0};
  const groups=new Map();
  for(const r of records){
    if(!r||r.assetKey!==query.assetKey||r.currency!==query.currency)continue;
    const stamp=ts(r.observedAt);
    if(!Number.isFinite(stamp)){rejected.invalid++;continue;}
    if(stamp<from||stamp>=to)continue;
    if(!Object.hasOwn(registry,r.source)||!metrics.includes(r.metric)||r.reviewed!==true||!token(r.eventKey)||!positive(r.total)||!positive(r.quantity)){rejected.invalid++;continue;}
    const external=r.source!=="verifiedPlayer";
    if((external||r.metric==="estimated")&&(policy.staffMarketAuthorized!==true||!policy.approvedSources.includes(r.source))){rejected.disabled++;continue;}
    if(external&&r.metric!=="lowest-asking"){rejected.invalid++;continue;}
    if(r.metric==="lowest-asking"&&r.quantity!==1){rejected.invalid++;continue;}
    // An authorized asking feed must have a collection timestamp. A fetch timestamp is not a substitute.
    // Canonical event keys are independently reviewed upstream; never generated from raw prices alone.
    const k=r.metric==="lowest-asking"?`ask:${registry[r.source]}:${r.eventKey}`:`tx:${r.metric}:${r.eventKey}`;
    const a=groups.get(k)??[];a.push({metric:r.metric,eventKey:r.eventKey,source:r.source,lineage:registry[r.source],stamp,total:r.total,quantity:r.quantity});groups.set(k,a);
  }
  const unique=[];
  for(const a of groups.values()){
    const first=a[0];
    if(a.some(x=>x.stamp!==first.stamp||x.total!==first.total||x.quantity!==first.quantity)){rejected.conflict+=a.length;continue;}
    rejected.duplicate+=a.length-1;unique.push(first);
  }
  const confirmedKeys=new Set(unique.filter(r=>r.metric==="confirmed").map(r=>r.eventKey));
  const series=Object.fromEntries(metrics.map(metric=>[metric,Array.from({length:(to-from)/step},(_,i)=>({start:new Date(from+i*step).toISOString(),end:new Date(from+(i+1)*step).toISOString(),rows:[]}))]));
  for(const r of unique){
    if(r.metric==="estimated"&&confirmedKeys.has(r.eventKey)){rejected.superseded++;continue;}
    series[r.metric][Math.floor((r.stamp-from)/step)].rows.push(r);
  }
  for(const metric of metrics){
    let previous=null;
    series[metric]=series[metric].map(b=>{
      const values=b.rows.map(r=>r.total/r.quantity).sort((a,b)=>a-b),n=values.length;
      const median=n?(values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2:null;
      const eligible=n>=policy.minSamples;
      const delta=eligible&&previous?.eligible&&previous.median>0?(median/previous.median-1)*100:null;
      const out={start:b.start,end:b.end,count:n,independentLineages:new Set(b.rows.map(r=>r.lineage)).size,medianUnitPrice:median,minUnitPrice:n?values[0]:null,maxUnitPrice:n?values[n-1]:null,eligible,changePct:delta,confirmedUnits:metric==="confirmed"?b.rows.reduce((s,r)=>s+BigInt(r.quantity),0n).toString():null};
      previous={eligible,median};return out;
    });
  }
  return {assetKey:query.assetKey,currency:query.currency,series,rejected,autoPublish:false};
}
