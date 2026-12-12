(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5DropFarm=factory();})(globalThis,function farmFactory(){
 function number(x,label,{integer=false,min=0,max=1e12}={}){if(typeof x!=="number"||!Number.isFinite(x)||x<min||x>max||(integer&&!Number.isSafeInteger(x)))throw Error("Invalid "+label);return x;}
 function scenario(input){
   const {probability,itemsPerSuccess}=input;
   const attempts=number(input.attempts,"attempt count",{integer:true,min:1,max:1000000});
   const secondsPerAttempt=number(input.secondsPerAttempt,"attempt duration",{min:.001});
   const travelSeconds=number(input.travelSeconds,"travel duration"),healSeconds=number(input.healSeconds,"healing duration"),waitSeconds=number(input.waitSeconds,"respawn or other waiting duration");
   const supplyCost=number(input.supplyCost,"supply cost"),travelCost=number(input.travelCost,"travel cost"),healingCost=number(input.healingCost,"healing cost"),saleFeeRate=number(input.saleFeeRate,"sale fee",{max:1});
   const unitPrice=input.unitPrice===null?null:number(input.unitPrice,"unit price");
   const totalSeconds=attempts*secondsPerAttempt+travelSeconds+healSeconds+waitSeconds,cost=supplyCost+travelCost+healingCost;
   const p=probability===null?null:number(probability,"drop probability",{max:1}),quantity=itemsPerSuccess===null?null:number(itemsPerSuccess,"average items per successful attempt",{min:1});
   const successes=p===null?null:p*attempts,expectedItems=successes===null||quantity===null?null:successes*quantity;
   const net=expectedItems===null||unitPrice===null?null:expectedItems*unitPrice*(1-saleFeeRate)-cost;
   return {totalSeconds,cost,expectedSuccessfulAttempts:successes,expectedItems,itemsPerHour:expectedItems===null?null:expectedItems*3600/totalSeconds,net,netPerHour:net===null?null:net*3600/totalSeconds};
 }
 function compare(rows){
   if(!Array.isArray(rows))throw Error("Expected scenarios");
   return rows.map(row=>({id:row.id,...scenario(row)})).sort((a,b)=>a.netPerHour===null?(b.netPerHour===null?0:1):b.netPerHour===null?-1:b.netPerHour-a.netPerHour);
 }
 return {scenario,compare};
});
