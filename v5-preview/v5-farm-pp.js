(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5FarmPP=factory();})(globalThis,function factory(){
 const whole=(x,n,min=0,max=1000000)=>{if(!Number.isSafeInteger(x)||x<min||x>max)throw Error("Invalid "+n);return x;};
 const text=(x,n)=>{if(typeof x!=="string"||!x.trim()||x.length>120)throw Error("Invalid "+n);return x.trim();};
 function budget(input){
  if(!Array.isArray(input.moves)||!input.moves.length||input.moves.length>24)throw Error("Enter 1–24 team move pools");
  const pools=new Map();
  for(const m of input.moves){const member=text(m.member,"party member"),move=text(m.move,"move"),id=JSON.stringify([member,move.toLowerCase()]);if(pools.has(id))throw Error("Duplicate member/move pool");const max=whole(m.maxPP,"maximum PP",1,999),current=whole(m.currentPP,"current PP",0,max),uses=m.ppPerAttempt===null?null:whole(m.ppPerAttempt,"PP consumed per attempt",0,999);pools.set(id,{member,move,max,current,uses});}
  const rows=[...pools.values()].map(m=>({...m,fullAttempts:m.uses===null||m.uses===0?null:Math.floor(m.max/m.uses),initialAttempts:m.uses===null||m.uses===0?null:Math.floor(m.current/m.uses)}));
  const active=rows.filter(m=>m.uses>0),unknown=rows.some(m=>m.uses===null);
  if(unknown||!active.length)return {status:unknown?"unknown-consumption":"no-pp-limiting-move",rows,capacity:null,initial:null};
  const capacity=Math.min(...active.map(r=>r.fullAttempts)),initial=Math.min(...active.map(r=>r.initialAttempts));
  return {status:capacity===0?"insufficient-full-pool":"modeled",rows,capacity,initial,limitingMoves:active.filter(r=>r.fullAttempts===capacity).map(r=>({member:r.member,move:r.move})),assumption:"Fixed measured PP cost per attempt; all used moves fully restored at healing. HP, status, battle changes, abilities and held-item triggers not inferred."};
 }
 function routeUnits(result,attempts){whole(attempts,"attempts per visit",1,1000);if(result.status!=="modeled")return null;return {capacity:result.capacity,initial:result.initial,healUnits:attempts,splitRequired:attempts>result.capacity};}
 return {budget,routeUnits};
});
