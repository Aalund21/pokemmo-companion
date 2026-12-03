import { makeTeamCoverage } from './team-coverage-reference.mjs';
import { makeSavedMarketSearches } from './saved-market-searches.mjs';
// Offline type-only bridge: reviewed candidate species, legal moves, required build filters and cost estimates supplied upstream. A matching listing is not proof of learnability, total cost, availability or individual suitability. Reserved build cost reduces purchase ceiling. No purchasing, posting or live access.
export function buildTeamMarketQueries(team,targets,candidates,policy){
 const engine=makeTeamCoverage();
 const market=makeSavedMarketSearches();
 const validMoney=n=>Number.isSafeInteger(n)&&n>=0;
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 if(!Array.isArray(candidates)||!validMoney(policy?.budget)||!Number.isSafeInteger(policy?.levelCap)||policy.levelCap<1||policy.levelCap>100)throw TypeError("Invalid search constraints");
 const byId=new Map(), ambiguous=new Set();
 for(const c of candidates){if(!c||!key(c.id))continue;if(byId.has(c.id))ambiguous.add(c.id);byId.set(c.id,c);}
 // A candidate needs a reviewed acquisition/build path; listing price is not total build cost.
 const eligible=[...byId.values()].filter(c=>!ambiguous.has(c.id)&&c.marketMappingReviewed===true&&Number.isSafeInteger(c.speciesId)&&c.speciesId>0&&validMoney(c.reservedBuildCost)&&c.reservedBuildCost<policy.budget&&validMoney(c.cost)&&c.cost>=c.reservedBuildCost&&c.buildRequirementsReviewed===true&&c.buildFilters&&typeof c.buildFilters==="object"&&!Array.isArray(c.buildFilters));
 const ranked=engine.suggest(team,targets,eligible,{budget:policy.budget,levelCap:policy.levelCap,replaceId:policy.replaceId??null});
 const results=[];
 for(const r of ranked){
   const c=byId.get(r.id);
   if(r.superGain<=0&&r.neutralGain<=0&&r.defenseGain<=0)continue;
   const filters=c.buildFilters;
   // No caller-provided species/price overriding the reviewed candidate and remaining budget.
   if(Object.hasOwn(filters,"speciesId")||Object.hasOwn(filters,"price")||Object.hasOwn(filters,"level"))continue;
   const query={...JSON.parse(JSON.stringify(filters)),speciesId:c.speciesId,price:{max:policy.budget-c.reservedBuildCost},level:{min:1,max:policy.levelCap}};
   if(!market.validateQuery(query))continue;
   results.push({candidateId:c.id,query,estimatedTotalCost:c.cost,reservedBuildCost:c.reservedBuildCost,superGain:r.superGain,neutralGain:r.neutralGain,defenseGain:r.defenseGain,newlyCovered:r.newlyCovered,lostCoverage:r.lostCoverage,repaired:r.repaired,introduced:r.introduced,requiresIndividualReview:true});
 }
 return {results,typeOnly:true,autoPurchase:false};
}
