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
return {repels,scent};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5HuntResources;
