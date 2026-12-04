/* Candidate roles based on exact imported abilities and move IDs, never assumed battle effectiveness. */
const V5FarmTeam=(function(){
'use strict';
const roles=Object.freeze({
 held:{label:'Held-item collector',abilities:[],moves:['Thief','Covet'],note:'Check held-item slot is empty and current move restrictions.'},
 frisk:{label:'Held-item scout',abilities:['Frisk'],moves:[],note:'Verify current Frisk behavior and lead/battle position.'},
 pickup:{label:'Pickup collector',abilities:['Pickup'],moves:[],note:'Verify regional loot and current activation requirements.'},
 rock:{label:'Rock Smash field user',abilities:[],moves:['Rock Smash'],note:'Badge and regional field access must be checked separately.'},
 scent:{label:'Horde caller',abilities:[],moves:['Sweet Scent'],note:'Check weather, location and PP cost.'},
 catch:{label:'HP reduction for catching',abilities:[],moves:['False Swipe'],note:'Check type immunity and actual catch strategy.'},
 sleep:{label:'Sleep support',abilities:[],moves:['Spore','Sleep Powder','Hypnosis','Sing','Yawn'],note:'Check accuracy, immunity and current battle rules.'},
 fish:{label:'Fishing support',abilities:['Sticky Hold','Suction Cups'],moves:[],note:'Historical field ability references; confirm current effect.'}
});
const norm=x=>String(x??'').trim().toLowerCase();
function candidates(idx,owned,role,{excluded=[],query='',ownedOnly=false}={}){
 const rule=roles[role];if(!Object.hasOwn(roles,role))throw Error('Choose a farming role');
 const names=new Set(rule.moves.map(norm)),abilities=new Set(rule.abilities.map(norm)),moveIds=new Set([...idx.mv.values()].filter(m=>names.has(norm(m.name))).map(m=>m.id)),blocked=new Set(excluded),q=norm(query);
 const out=[];
 for(const p of idx.sp.values()){
  const possibleAbilities=(p.abilities||[]).filter(a=>abilities.has(norm(a.name))).map(a=>a.name);
  const learn=(p.moves||[]).filter(m=>moveIds.has(m.id)).map(m=>({id:m.id,name:idx.mv.get(m.id).name,method:m.type??null,level:m.level??null,basePP:idx.mv.get(m.id).base_pp??null}));
  if(!possibleAbilities.length&&!learn.length)continue;
  if(q&&!norm(p.name).includes(q))continue;
  const matches=owned.filter(o=>o.species_id===p.id&&!blocked.has(o.object_id)).map(o=>{
   const actualAbility=possibleAbilities.find(a=>norm(a)===norm(o.ability_name))||null,actualMoves=(o.moves||[]).filter(m=>moveIds.has(m.move_id)&&learn.some(l=>l.id===m.move_id)).map(m=>({id:m.move_id,name:idx.mv.get(m.move_id).name,basePP:idx.mv.get(m.move_id).base_pp??null}));
   const matched=Boolean(actualAbility)||actualMoves.length>0;
   return {id:o.object_id,level:o.level??null,ability:o.ability_name??null,heldItem:o.held_item_name??null,actualAbility,actualMoves,matched,slotReview:role==='held'?(o.held_item_name? 'Occupied or reported item — review':'Held slot needs confirmation'):null};
  });
  if(ownedOnly&&!matches.length)continue;
  out.push({id:p.id,name:p.name,obtainable:p.obtainable??null,possibleAbilities:[...new Set(possibleAbilities)],learn,matches,readySnapshot:matches.some(o=>o.matched)});
 }
 return {role,rule,rows:out.sort((a,b)=>Number(b.readySnapshot)-Number(a.readySnapshot)||Number(b.matches.length>0)-Number(a.matches.length>0)||Number(b.obtainable===true)-Number(a.obtainable===true)||a.name.localeCompare(b.name)),notice:'Candidates only. Imported species learnsets do not prove a move is currently teachable, a form has the ability, or a battle will succeed. Owned snapshots may be stale.'};
}
function budget(input,R){
 const attempts=Number(input.attempts),uses=Number(input.usesPerAttempt),maxPP=Number(input.maxPP),initialPP=Number(input.initialPP),restorePP=Number(input.restorePP),stock=Number(input.stock),price=Number(input.price),heals=Number(input.heals),healSeconds=Number(input.healSeconds),restoreSeconds=Number(input.restoreSeconds);
 if([input.attempts,input.usesPerAttempt,input.maxPP,input.initialPP,input.restorePP,input.stock,input.price,input.heals,input.healSeconds,input.restoreSeconds].some(x=>x===''||x==null)||!Number.isSafeInteger(attempts)||attempts<1||attempts>10000||!Number.isSafeInteger(uses)||uses<1||uses>10||attempts*uses>100000||![healSeconds,restoreSeconds].every(x=>Number.isFinite(x)&&x>=0&&x<=3600))throw Error('Enter valid attempt, PP and recovery assumptions');
 const q=R.scent({hordes:attempts*uses,maxPP,initialPP,perUse:1,restorePP,stock,price,heals});
 return {...q,attempts,usesPerAttempt:uses,recoverySeconds:q.usedHeals*healSeconds+q.usedItems*restoreSeconds,notice:'One PP per planned move use; enter multiple uses per attempt as needed. Healing and restoration durations are estimates; no automatic actions.'};
}
return {roles,candidates,budget};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5FarmTeam;
