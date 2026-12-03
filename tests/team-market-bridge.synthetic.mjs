import { buildTeamMarketQueries } from '../v5-preview/team-market-bridge.mjs';
function runTeamMarketTests(build){
 const m=(id,type)=>({id,type,reviewed:true,available:true,category:"physical",power:80});
 const team=[{id:"owned",types:["water"],typesReviewed:true,moves:[m("water","water")]}];
 const targets=[{id:"grass",types:["grass"],reviewed:true},{id:"rock",types:["rock"],reviewed:true}];
 const c={id:"candidate",speciesId:123,types:["bug","flying"],typesReviewed:true,moves:[m("bug","bug")],availabilityReviewed:true,available:true,level:20,cost:1200,marketMappingReviewed:true,reservedBuildCost:200,buildRequirementsReviewed:true,buildFilters:{nature:"adamant",ivs:{attack:{min:25}}}};
 const p={budget:1500,levelCap:25};
 const r=(cs=[c],policy=p,party=team)=>build(party,targets,cs,policy);
 const sample=r().results[0];
 const cases=[
 ["build bridge",()=>sample.candidateId==="candidate"&&sample.query.speciesId===123],
 ["budget reserve",()=>sample.query.price.max===1300],
 ["level cap",()=>sample.query.level.max===25],
 ["explicit build requirements",()=>sample.query.ivs.attack.min===25&&sample.query.nature==="adamant"],
 ["coverage included",()=>sample.newlyCovered.includes("grass")],
 ["no automatic purchase",()=>r().autoPurchase===false&&sample.requiresIndividualReview],
 ["unknown mapping blocked",()=>r([{...c,marketMappingReviewed:false}]).results.length===0],
 ["unknown build requirements blocked",()=>r([{...c,buildRequirementsReviewed:false}]).results.length===0],
 ["unknown availability blocked",()=>r([{...c,available:false}]).results.length===0],
 ["no room for purchase",()=>r([{...c,reservedBuildCost:1500,cost:1500}]).results.length===0],
 ["total cost over budget",()=>r([{...c,cost:1501}]).results.length===0],
 ["invalid reserve",()=>r([{...c,reservedBuildCost:-1}]).results.length===0],
 ["reserve exceeds estimate",()=>r([{...c,reservedBuildCost:1300,cost:1200}]).results.length===0],
 ["candidate above cap",()=>r([{...c,level:26}]).results.length===0],
 ["conflicting candidate ID",()=>r([c,{...c,speciesId:124}]).results.length===0],
 ["species override rejected",()=>r([{...c,buildFilters:{speciesId:999}}]).results.length===0],
 ["price override rejected",()=>r([{...c,buildFilters:{price:{max:999999}}}]).results.length===0],
 ["level override rejected",()=>r([{...c,buildFilters:{level:{max:100}}}]).results.length===0],
 ["bad IV rejected",()=>r([{...c,buildFilters:{ivs:{attack:{min:32}}}}]).results.length===0],
 ["no verified benefit",()=>r([{...c,types:["water"],moves:[m("water","water")]}]).results.length===0],
 ["unreviewed move blocked",()=>r([{...c,moves:[{...c.moves[0],reviewed:false}]}]).results.length===0],
 ["full team no replacement",()=>r([c],p,Array.from({length:6},(_,i)=>({...team[0],id:`owned-${i}`}))).results.length===0],
 ["original filters unchanged",()=>!Object.hasOwn(c.buildFilters,"price")],
 ["no unreviewed purchase method",()=>sample.requiresIndividualReview===true]
 ];
 for(const [n,f] of cases)if(!f())throw Error(n);return cases.length;
}
console.log('Team market bridge: '+runTeamMarketTests(buildTeamMarketQueries)+' checks passed');
