// Standalone offline reference policy. No fetch, import, writes or public publishing.
// Registry lineage deliberately conservative: downstream MMOBreeder and Hub are one source for Hub-backed data.
// approvedSources, staffMarketAuthorized and reviewed are trusted upstream inputs, never client authorization. Approval includes applicable rights/licensing; no source approved by this module.
// Fact versions, canonical IDs, comparable units, review status and observation timestamps require upstream validation. Freshness/tolerance are explicit policy inputs, not established PokeMMO thresholds.
// A comparison is not proof that external data are correct; no mutation of existing records.
export function referencePolicy() {
  // Fixed registry: no source may declare its own authority or upstream lineage.
  const registry = Object.freeze({
    official:{tier:1,scope:"pokemmo",lineage:"official",optional:false},
    verifiedPlayer:{tier:2,scope:"pokemmo",lineage:"companion-reviewed",optional:false},
    pokemmoWiki:{tier:3,scope:"pokemmo",lineage:"pokemmo-wiki",optional:true},
    hub:{tier:3,scope:"market",lineage:"hub-feed",optional:true},
    mmobreeder:{tier:3,scope:"market",lineage:"hub-feed",optional:true},
    pokemonDB:{tier:4,scope:"mainline",lineage:"pokemon-db",optional:true},
    pokeAPI:{tier:4,scope:"mainline",lineage:"poke-api",optional:true}
  });
  const source = id => typeof id==="string" && Object.hasOwn(registry,id) ? registry[id] : null;
  const enabled = (id,policy) => {
    const s=source(id);
    return !!s && (!s.optional || (Array.isArray(policy?.approvedSources) && policy.approvedSources.includes(id)));
  };
  const token = s=>typeof s==="string" && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(s);
  const time=s=>typeof s==="string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(s)?Date.parse(s):NaN;
  const positive=n=>Number.isSafeInteger(n)&&n>0;
  // Canonical scalar facts only. Complex values need domain normalization upstream.
  const factValue=v=>typeof v==="boolean" || (typeof v==="number"&&Number.isFinite(v)) || (typeof v==="string"&&v.length>0&&v.length<=512);
  const validFact=f=>f&&token(f.key)&&factValue(f.value)&&token(f.version)&&!!source(f.source);
  function reviewFact(current, candidate, policy={}) {
    const out=(status,reason)=>({status,reason,retained:current??null,autoOverwrite:false});
    if(!validFact(candidate))return out("rejected","invalid-fact");
    const s=source(candidate.source);
    if(!enabled(candidate.source,policy))return out("disabled","source-not-approved");
    if(s.scope==="market")return out("rejected","wrong-domain");
    if(current!=null&&(!validFact(current)||current.key!==candidate.key))return out("rejected","key-or-current-invalid");
    if(s.scope==="mainline")return out("comparison-only","original-game-not-pokemmo");
    if(candidate.version!==policy.targetVersion)return out("review-required","version-mismatch");
    const authoritative=s.tier<=2&&candidate.reviewed===true;
    if(!current)return out(authoritative?"review-new-authoritative":"review-new-reference","missing-fact");
    if(current.version!==candidate.version)return out("review-required","version-mismatch");
    if(Object.is(current.value,candidate.value))return out("corroborates","same-value");
    const existing=source(current.source);
    if(existing.tier<=2&&current.reviewed===true)return out("conflict-protected","verified-fact-retained");
    return out("review-required",authoritative?"authoritative-candidate":"reference-conflict");
  }
  function auditMarket(rows, query, policy={}) {
    if(!Array.isArray(rows)||!token(query?.assetKey)||!["lowest-asking","completed-unit-price"].includes(query.metric)||query.currency!=="pokeyen"||query.unit!=="one-item"||!positive(policy.maxAgeMs)||!Number.isFinite(time(policy.asOf))||!Number.isFinite(policy.tolerancePct)||policy.tolerancePct<0)throw TypeError("Invalid comparison scope or policy");
    const now=time(policy.asOf), audited=[];
    for(const r of rows){
      if(!r||r.assetKey!==query.assetKey||r.metric!==query.metric||r.currency!==query.currency||r.unit!==query.unit)continue;
      const s=source(r.source), observed=time(r.observedAt), fetched=time(r.fetchedAt);
      let status="fresh";
      if(!s||!enabled(r.source,policy))status="disabled";
      else if(!["market","pokemmo"].includes(s.scope)||s.scope==="pokemmo"&&r.source!=="verifiedPlayer")status="wrong-domain";
      else if(s.scope==="market"&&query.metric!=="lowest-asking")status="wrong-metric";
      else if(s.scope==="market"&&policy.staffMarketAuthorized!==true)status="disabled";
      else if(r.reviewed!==true||!positive(r.price)||!token(r.observationId))status="invalid";
      else if(!Number.isFinite(observed))status="unknown-observation-time";
      else if(observed>now||Number.isFinite(fetched)&&(fetched<observed||fetched>now))status="invalid-time";
      else if(now-observed>policy.maxAgeMs)status="stale";
      audited.push({source:r.source,observationId:r.observationId,price:r.price,observedAt:r.observedAt,lineage:s?.lineage??null,status});
    }
    const groups=new Map();
    for(const r of audited.filter(r=>r.status==="fresh")){
      const a=groups.get(r.lineage)??[];a.push(r);groups.set(r.lineage,a);
    }
    const independent=[];
    for(const [lineage,a] of groups){
      const latest=Math.max(...a.map(r=>time(r.observedAt))), same=a.filter(r=>time(r.observedAt)===latest);
      if(new Set(same.map(r=>r.price)).size!==1){for(const r of same)r.status="lineage-conflict";continue;}
      const chosen=[...same].sort((a,b)=>a.source.localeCompare(b.source)||a.observationId.localeCompare(b.observationId))[0];
      independent.push(chosen);
      for(const r of a)if(r!==chosen)r.status="same-lineage";
    }
    const baseline=independent.find(r=>r.source==="verifiedPlayer")??null;
    const comparisons=independent.filter(r=>r!==baseline).map(r=>{
      const deltaPct=baseline?(r.price-baseline.price)/baseline.price*100:null;
      return {source:r.source,lineage:r.lineage,deltaPct,assessment:deltaPct===null?"no-local-baseline":Math.abs(deltaPct)<=policy.tolerancePct?"within-tolerance":"review-discrepancy"};
    });
    return {audited,independentCount:independent.length,baseline,comparisons,autoOverwrite:false};
  }
  return {registry,reviewFact,auditMarket};
}
