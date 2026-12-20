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
/* Reject ambiguous import identities instead of recommending one individual twice. */
function eligibleOwned(owned,excluded){
 if(!Array.isArray(owned)||!Array.isArray(excluded))throw Error('Invalid owned Pokémon snapshot');
 const blocked=new Set(excluded),seen=new Set(),rows=[];
 for(const row of owned){
  const id=row?.object_id;
  if(typeof id!=='string'||!id.trim())throw Error('Owned Pokémon identity missing — refresh the import');
  if(blocked.has(id))continue;
  if(seen.has(id))throw Error('Duplicate owned Pokémon identity — refresh the import');
  seen.add(id);rows.push(row);
 }
 return rows;
}
// Group eligible imports once, rather than scanning every owned record per species.
function ownedBySpecies(owned){
 const groups=new Map();
 for(const row of owned){const id=row.species_id;let group=groups.get(id);if(!group){group=[];groups.set(id,group)}group.push(row)}
 return groups;
}
// Collect exact move IDs in catalog order for every requested role in one pass.
function roleMoveIds(idx,requested){
 const results=requested.map(()=>new Set()),byName=new Map();
 requested.forEach((key,i)=>{
  for(const name of roles[key].moves){
   const k=norm(name);let lists=byName.get(k);
   if(!lists){lists=[];byName.set(k,lists)}
   lists.push(results[i]);
  }
 });
 if(byName.size)for(const move of idx.mv.values()){
  for(const list of byName.get(norm(move.name))||[])list.add(move.id);
 }
 return results;
}
function candidates(idx,owned,role,{excluded=[],query='',ownedOnly=false}={}){
 const rule=roles[role];if(!Object.hasOwn(roles,role))throw Error('Choose a farming role');
 const bySpecies=ownedBySpecies(eligibleOwned(owned,excluded));
 const abilities=new Set(rule.abilities.map(norm)),[moveIds]=roleMoveIds(idx,[role]),q=norm(query);
 const out=[];
 for(const p of idx.sp.values()){
  if(q&&!norm(p.name).includes(q))continue;
  const actual=bySpecies.get(p.id);
  if(ownedOnly&&!actual?.length)continue;
  const possibleAbilities=(p.abilities||[]).filter(a=>abilities.has(norm(a.name))).map(a=>a.name);
  const learn=(p.moves||[]).filter(m=>moveIds.has(m.id)).map(m=>({id:m.id,name:idx.mv.get(m.id).name,method:m.type??null,level:m.level??null,basePP:idx.mv.get(m.id).base_pp??null}));
  if(!possibleAbilities.length&&!learn.length)continue;
  const matches=(actual||[]).map(o=>{
   const actualAbility=possibleAbilities.find(a=>norm(a)===norm(o.ability_name))||null,actualMoves=(o.moves||[]).filter(m=>moveIds.has(m.move_id)&&learn.some(l=>l.id===m.move_id)).map(m=>({id:m.move_id,name:idx.mv.get(m.move_id).name,basePP:idx.mv.get(m.move_id).base_pp??null}));
   const matched=Boolean(actualAbility)||actualMoves.length>0;
   return {id:o.object_id,level:o.level??null,ability:o.ability_name??null,heldItem:o.held_item_name??null,actualAbility,actualMoves,matched,slotReview:role==='held'?(o.held_item_name? 'Occupied or reported item — review':'Held slot needs confirmation'):null};
  });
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
/* Role cover: one ability per member, at most four distinct moves, never treat planned setups as actual. */
function combine(idx,owned,requested,{excluded=[],maxSlots=6,allowSetup=false,allowNew=false}={}){
 if(!Array.isArray(requested)||!requested.length||requested.length>8||new Set(requested).size!==requested.length||requested.some(k=>!Object.hasOwn(roles,k))||!Number.isInteger(maxSlots)||maxSlots<1||maxSlots>6)throw Error('Choose distinct roles and one to six team slots');
 const bySpecies=ownedBySpecies(eligibleOwned(owned,excluded));
 const full=(1<<requested.length)-1,groups=[],pop=x=>{let n=0;while(x){x&=x-1;n++}return n};
 const matchingMoves=roleMoveIds(idx,requested);
 function variants(p,o,learned){
  const known=(o?.moves||[]).map(m=>m.move_id);
  const moveChoices=requested.map((k,i)=>[...matchingMoves[i]].filter(id=>learned.has(id)&&(allowSetup||!o||known.includes(id))));
  const options=o?[o.ability_name??null]:[null,...new Set((p.abilities||[]).map(a=>a.name).filter(a=>requested.some(k=>roles[k].abilities.some(n=>norm(n)===norm(a)))))];
  const best=new Map();
  for(const ability of options){
   // Keep a single consistent ability; never combine alternative abilities.
   let base=0;for(let i=0;i<requested.length;i++)if(roles[requested[i]].abilities.some(a=>norm(a)===norm(ability)))base|=1<<i;
   function visit(i,mask,moves){
    if(i===requested.length){if(!mask)return;const missing=moves.filter(id=>!known.includes(id)),setup=missing.length+(o?0:1),v={id:o?.object_id??null,speciesId:p.id,name:p.name,owned:!!o,ability,moves:moves.map(id=>({id,name:idx.mv.get(id).name,known:known.includes(id)})),mask,setup,heldItem:o?.held_item_name??null,review:requested.filter((k,j)=>mask&(1<<j)).map(k=>roles[k].note)};const old=best.get(mask);if(!old||setup<old.setup)best.set(mask,v);return}
    visit(i+1,mask,moves);
    for(const id of moveChoices[i]){const next=moves.includes(id)?moves:[...moves,id];if(next.length<=4)visit(i+1,mask|1<<i,next)}
   }
   visit(0,base,[]);
  }
  return [...best.values()];
 }
 for(const p of idx.sp.values()){
  const actual=bySpecies.get(p.id)||[],canAdd=allowNew&&p.obtainable===true;
  if(!actual.length&&!canAdd)continue;
  const learned=new Set((p.moves||[]).map(m=>m.id));
  for(const o of actual){const v=variants(p,o,learned);if(v.length)groups.push(v)}
  if(canAdd){const v=variants(p,null,learned);if(v.length)groups.push(v)}
 }
 // Each group is a distinct owned individual or one potential new member; at most one variant per group.
 const dp=Array.from({length:maxSlots+1},()=>new Map());dp[0].set(0,{team:[],setup:0,newCount:0});
 for(const variants of groups)for(let slots=maxSlots;slots>=1;slots--)for(const [mask,z] of dp[slots-1])for(const v of variants){
  const next=mask|v.mask;if(next===mask)continue;
  const setup=z.setup+v.setup,newCount=z.newCount+Number(!v.owned),old=dp[slots].get(next);
  if(!old||newCount<old.newCount||newCount===old.newCount&&setup<old.setup)dp[slots].set(next,{team:[...z.team,v],setup,newCount});
 }
 let best={mask:0,team:[],setup:0,newCount:0};
 for(let slots=1;slots<=maxSlots;slots++)for(const [mask,z] of dp[slots]){
  if(pop(mask)>pop(best.mask)||pop(mask)===pop(best.mask)&&(slots<best.team.length||slots===best.team.length&&(z.newCount<best.newCount||z.newCount===best.newCount&&z.setup<best.setup)))best={mask,...z};
 }
 return {team:best.team.map(v=>({...v,roles:requested.filter((_,i)=>v.mask&(1<<i))})),covered:requested.filter((_,i)=>best.mask&(1<<i)),missing:requested.filter((_,i)=>!(best.mask&(1<<i))),complete:best.mask===full,setup:best.setup,newCount:best.newCount,notice:'Minimizes slots after maximizing role coverage, then new members and estimated setup changes. One ability and up to four selected moves per Pokémon; other existing moves may need replacement. Role coverage is not proof of simultaneous activation, access, teachability, or battle success.'};
}
return {roles,candidates,budget,combine};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5FarmTeam;
