/* Resource estimates from user-reviewed durations, costs and PP rules. */
const V5HuntResources=(function(){
'use strict';
function whole(x,min,max,label){if(x===''||x===null||x===undefined||!Number.isSafeInteger(Number(x))||Number(x)<min||Number(x)>max)throw Error('Invalid '+label);return Number(x)}
function repels(steps,items){
 steps=whole(steps,0,1000000,'covered steps');
 if(!Array.isArray(items)||!items.length||items.length>10)throw Error('Choose 1–10 repel options');
 const rows=items.map(x=>{const duration=whole(x.duration,1,1000000,'repel duration'),stock=whole(x.stock,0,1000000,'owned quantity'),price=whole(x.price,0,1e9,'unit price'),count=Math.ceil(steps/duration),buy=Math.max(0,count-stock);return {name:String(x.name),duration,stock,price,count,buy,cost:buy*price,value:count*price,unused:count*duration-steps}});
 return {steps,rows,best:rows.slice().sort((a,b)=>a.cost-b.cost||a.value-b.value||a.unused-b.unused)[0]};
}
function scent(input){
 const goal=whole(input.hordes,0,100000,'planned hordes'),maxPP=whole(input.maxPP,1,1000,'maximum PP'),initialPP=whole(input.initialPP,0,maxPP,'starting PP'),perUse=whole(input.perUse,1,maxPP,'PP per successful use'),restorePP=whole(input.restorePP,1,maxPP,'PP restored per item'),stock=whole(input.stock,0,100000,'restoration stock'),price=whole(input.price,0,1e9,'restoration cost'),heals=whole(input.heals,0,100000,'planned full heals');
 // Simulate spending PP and restoring only when too low to cast. Full heals first, then items.
 let pp=initialPP,usedHeals=0,usedItems=0,casts=0,wastedPP=0;
 while(casts<goal){if(pp>=perUse){pp-=perUse;casts++;continue}
 if(usedHeals<heals){pp=maxPP;usedHeals++;continue}
 const restored=Math.min(maxPP-pp,restorePP);wastedPP+=restorePP-restored;pp+=restored;usedItems++}
 return {goal,initialCasts:Math.floor(initialPP/perUse),castsPerFull:Math.floor(maxPP/perUse),usedHeals,usedItems,buy:Math.max(0,usedItems-stock),cost:Math.max(0,usedItems-stock)*price,remainingPP:pp,wastedPP};
}
function huntOdds(input){
 const encounters=whole(input.encounters,0,100000000,'encounter count'),perEncounter=whole(input.perEncounter,1,5,'Pokémon per encounter'),denominator=whole(input.denominator,1,1000000000,'odds denominator'),targetPercent=Number(input.targetPercent),seconds=Number(input.seconds);
 if(input.targetPercent===''||!Number.isFinite(targetPercent)||targetPercent<=0||targetPercent>=100||input.seconds===''||!Number.isFinite(seconds)||seconds<=0||seconds>3600)throw Error('Choose a probability below 100% and positive encounter duration');
 const p=1/denominator,n=encounters*perEncounter,chance=n===0?0:p===1?1:-Math.expm1(n*Math.log1p(-p)),required=p===1?1:Math.ceil(Math.log1p(-targetPercent/100)/Math.log1p(-p)),battles=Math.ceil(required/perEncounter);
 return {encounters,pokemon:n,chance,requiredPokemon:required,requiredEncounters:battles,activeHours:encounters*seconds/3600,targetHours:battles*seconds/3600};
}
function fishing(input){
 const casts=whole(input.casts,1,100000,'planned casts'),bite=Number(input.bitePercent),target=Number(input.targetPercent),seconds=Number(input.castSeconds),battle=Number(input.battleSeconds);
 if([input.bitePercent,input.targetPercent,input.castSeconds,input.battleSeconds].some(x=>x===''||x==null)||![bite,target].every(x=>Number.isFinite(x)&&x>=0&&x<=100)||!Number.isFinite(seconds)||seconds<=0||seconds>3600||!Number.isFinite(battle)||battle<0||battle>3600)throw Error('Enter valid observed fishing assumptions');
 const encounters=casts*bite/100,p=bite*target/10000,minutes=(casts*seconds+encounters*battle)/60;
 return {casts,expectedEncounters:encounters,expectedTargets:casts*p,chance:p===1?1:-Math.expm1(casts*Math.log1p(-p)),minutes,targetsPerHour:casts*p*60/minutes};
}
function catchBudget(input,items){
 const targets=whole(input.targets,1,10000,'target encounters'),throws=whole(input.throws,1,1000,'throw limit');
 if(!Array.isArray(items)||!items.length||items.length>20)throw Error('Choose 1–20 ball options');
 const rows=items.map(x=>{const chance=Number(x.chance)/100,stock=whole(x.stock,0,1000000,'owned balls'),price=whole(x.price,0,1e9,'unit price');if(x.chance===''||x.chance==null||!Number.isFinite(chance)||chance<=0||chance>1)throw Error('Enter catch probability per throw above zero and at most 100%');
 const success=chance===1?1:-Math.expm1(throws*Math.log1p(-chance)),expected=targets*success/chance,maxBalls=targets*throws,expectedBalls=Math.min(maxBalls,Math.ceil(expected-1e-9)),buy=Math.max(0,maxBalls-stock);
 return {name:String(x.name),chance,success,expectedCaught:targets*success,allCaughtProbability:Math.pow(success,targets),expectedBalls:expected,expectedConsumedValue:expected*price,expectedPlanningPurchase:Math.max(0,expectedBalls-stock)*price,maxBalls,buy,maxPurchase:buy*price,costPerExpectedCatch:price/chance};});
 return {targets,throws,rows:rows.sort((a,b)=>b.success-a.success||a.expectedConsumedValue-b.expectedConsumedValue)};
}
return {repels,scent,huntOdds,fishing,catchBudget};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5HuntResources;
