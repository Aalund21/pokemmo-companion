import { farmPlotCapacityReference, compareRegisteredFarmPlots } from '../v5-preview/farm-plot-capacity-reference.mjs';
import plotReview from '../v5-preview/v5-plot-review.js';
function plotCapacityTests(reference,compare,plotReview){
 const ref=reference(),p={scope:"trainer-a",registryScope:"trainer-a",availabilityReviewed:true,confirmedAvailableIds:[]};
 let i=0;const plots=plotReview.mistraltonPreset([],true,()=>`plot-${++i}`).plots;
 const r=(ps=plots,policy=p)=>compare(ps,policy);
 const check=[
 ["working sum",()=>ref.workingReportedTotal===291],
 ["alternative sum",()=>ref.alternativeReportedTotal===289],
 ["not exact verified total",()=>ref.completeVerifiedTotal===null],
 ["Kanto unknown not zero",()=>ref.regions.find(x=>x.region==="Kanto").working===null],
 ["Johto unknown not zero",()=>ref.regions.find(x=>x.region==="Johto").working===null],
 ["all source keys resolvable",()=>ref.regions.every(x=>x.sources.every(k=>ref.sources[k])&&x.locations.every(l=>l.sources.every(k=>ref.sources[k])))],
 ["real Mistralton preset",()=>r().registeredTotal===72&&r().regions.find(x=>x.region==="Unova").locations[0].registered===72],
 ["Mistralton matches working count",()=>r().regions[0].locations[0].deltaFromWorking===0],
 ["no auto available",()=>r().confirmedAvailableTotal===0],
 ["unknown availability stays unknown",()=>r(plots,{...p,availabilityReviewed:false}).confirmedAvailableTotal===null],
 ["explicit available IDs",()=>r(plots,{...p,confirmedAvailableIds:[plots[0].id,plots[1].id]}).confirmedAvailableTotal===2],
 ["unknown available ID",()=>r(plots,{...p,confirmedAvailableIds:["unknown"]}).confirmedAvailableTotal===null],
 ["same plot duplicate",()=>r([...plots,plots[0]]).rejected.includes("duplicate-plot")&&!r([...plots,plots[0]]).countsTrusted],
 ["same position new ID",()=>r([...plots,{...plots[0],id:"duplicate",patch:plots[0].patch.toUpperCase()}]).registeredTotal===72],
 ["invalid region",()=>r([...plots,{...plots[0],id:"other",region:"unknown"}]).rejected.includes("invalid-plot")],
 ["scope isolation",()=>{try{r(plots,{...p,registryScope:"trainer-b"});return false}catch{return true}}],
 ["no automatic registration",()=>!r([]).autoRegister&&r([]).registeredTotal===0],
 ["registered data unchanged",()=>plots.length===72],
 ["location conflict retained",()=>ref.regions[0].locations[1].alternative===36&&ref.regions[0].locations[1].working===84],
 ["no invented Sinnoh locations",()=>ref.regions.find(x=>x.region==="Sinnoh").locations.length===0]
 ];for(const [n,f] of check)if(!f())throw Error(n);return check.length;
}
console.log('Plot capacity: '+plotCapacityTests(farmPlotCapacityReference,compareRegisteredFarmPlots,plotReview)+' checks passed');
