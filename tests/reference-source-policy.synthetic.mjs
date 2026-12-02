import { referencePolicy } from '../v5-preview/reference-source-policy.mjs';
function runSourceCases(factory){
 const {reviewFact:r,auditMarket:m}=factory();
 const p={approvedSources:["hub","mmobreeder","pokemonDB","pokeAPI","pokemmoWiki"],staffMarketAuthorized:true,targetVersion:"v1",asOf:"2026-12-02T18:00:00Z",maxAgeMs:21600000,tolerancePct:10};
 const f={key:"species:example:base-speed",value:80,version:"v1",source:"verifiedPlayer",reviewed:true};
 const q={assetKey:"item:example",metric:"lowest-asking",currency:"pokeyen",unit:"one-item"};
 const local={...q,source:"verifiedPlayer",reviewed:true,observationId:"local1",price:100,observedAt:"2026-12-02T15:00:00Z",fetchedAt:"2026-12-02T16:00:00Z"};
 const hub={...local,source:"hub",observationId:"hub1",price:105};
 const downstream={...hub,source:"mmobreeder",observationId:"mirror1"};
 const cases=[
 ["official conflict retained",()=>r(f,{...f,source:"official",value:81},p).status==="conflict-protected"],
 ["mainline conflict comparison",()=>r(f,{...f,source:"pokemonDB",value:90},p).status==="comparison-only"],
 ["mainline missing fact not adopted",()=>r(null,{...f,source:"pokeAPI"},p).status==="comparison-only"],
 ["mainline disabled",()=>r(f,{...f,source:"pokeAPI"},{}).status==="disabled"],
 ["wiki cannot replace verified",()=>r(f,{...f,source:"pokemmoWiki",value:90},p).status==="conflict-protected"],
 ["same verified value corroborates",()=>r(f,{...f,source:"official"},p).status==="corroborates"],
 ["official missing candidate requires review",()=>r(null,{...f,source:"official"},p).status==="review-new-authoritative"],
 ["unreviewed official candidate",()=>r(null,{...f,source:"official",reviewed:false},p).status==="review-new-reference"],
 ["version mismatch",()=>r(f,{...f,version:"v2"},p).status==="review-required"],
 ["fact key mismatch",()=>r(f,{...f,key:"other"},p).status==="rejected"],
 ["market fact rejected",()=>r(f,{...f,source:"hub"},p).status==="rejected"],
 ["no overwrite",()=>r(f,{...f,source:"official",value:70},p).autoOverwrite===false],
 ["unknown source rejected",()=>r(f,{...f,source:"toString"},p).status==="rejected"],
 ["hub opt-in disabled by default",()=>m([local,hub],q,{...p,approvedSources:[]}).audited[1].status==="disabled"],
 ["staff authorization disabled",()=>m([local,hub],q,{...p,staffMarketAuthorized:false}).audited[1].status==="disabled"],
 ["own baseline independent of providers",()=>m([local],q,p).baseline.price===100],
 ["same-feed mirrors not independent",()=>m([local,hub,downstream],q,p).independentCount===2],
 ["within tolerance",()=>m([local,hub],q,p).comparisons[0].assessment==="within-tolerance"],
 ["large difference flagged",()=>m([local,{...hub,price:130}],q,p).comparisons[0].assessment==="review-discrepancy"],
 ["fresh fetch not fresh observation",()=>m([local,{...hub,observedAt:"2026-12-01T15:00:00Z"}],q,p).audited[1].status==="stale"],
 ["missing observation time",()=>m([local,{...hub,observedAt:null}],q,p).audited[1].status==="unknown-observation-time"],
 ["timezone required",()=>m([{...hub,observedAt:"2026-12-02T15:00:00"}],q,p).audited[0].status==="unknown-observation-time"],
 ["future data rejected",()=>m([{...hub,observedAt:"2026-12-03T15:00:00Z"}],q,p).audited[0].status==="invalid-time"],
 ["fetch before observation rejected",()=>m([{...hub,fetchedAt:"2026-12-02T14:00:00Z"}],q,p).audited[0].status==="invalid-time"],
 ["same-lineage conflicting same-time values",()=>m([local,hub,{...downstream,price:150}],q,p).independentCount===1],
 ["different assets not compared",()=>m([local,{...hub,assetKey:"other"}],q,p).audited.length===1],
 ["different metric excluded",()=>m([local,{...hub,metric:"completed-unit-price"}],q,p).audited.length===1],
 ["Hub cannot attest sale",()=>m([{...hub,metric:"completed-unit-price"}],{...q,metric:"completed-unit-price"},p).audited[0].status==="wrong-metric"],
 ["no baseline means no validation",()=>m([hub],q,p).comparisons[0].assessment==="no-local-baseline"],
 ["invalid price excluded",()=>m([{...hub,price:-1}],q,p).independentCount===0],
 ["source declared lineage ignored",()=>m([local,hub,{...downstream,lineage:"fake"}],q,p).independentCount===2],
 ["unreviewed observation excluded",()=>m([{...hub,reviewed:false}],q,p).independentCount===0],
 ["private extras not projected",()=>!JSON.stringify(m([{...local,playerName:"private-fixture"}],q,p)).includes("private-fixture")],
 ["price cannot overwrite baseline",()=>m([local,hub],q,p).autoOverwrite===false],
 ["mainline cannot supply market",()=>m([{...hub,source:"pokemonDB"}],q,p).audited[0].status==="wrong-domain"]
 ];
 for(const [name,check] of cases)if(!check())throw Error(name);
 return cases.length;
}
console.log('Reference policy: '+runSourceCases(referencePolicy)+' checks passed');
