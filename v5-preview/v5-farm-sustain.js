(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5FarmSustain=factory();})(globalThis,function factory(){
 const references=[
 {id:"poison-heal",label:"Poison Heal + Toxic Orb",authority:"community",source:"https://forums.pokemmo.com/index.php?/topic/153549-optimal-guide-to-pve-breloom-with-an-optimal-leveling-strategy/",note:"Community catching build; record actual activation timing and HP restoration. Do not assume poison persists after a recovery stop."},
 {id:"poison-heal-rate",label:"Poison Heal restoration",authority:"community",source:"https://mmoshowdown.com/dex/pokemon/breloom/",note:"Reference describes one eighth maximum HP per poisoned turn. Use measured integer HP, not assumed rounding."},
 {id:"sweet-scent-bag",label:"Sweet Scent inventory refill",authority:"official-changelog",source:"https://forums.pokemmo.com/index.php?/topic/189893-changelog-shiny-wars-2025/",note:"2025 update documents inventory Leppa/Ether auto-replenishment for Sweet Scent. Not a generic auto-refill for every move."},
 {id:"held-leppa",label:"Held Leppa Berry",authority:"community",source:"https://forums.pokemmo.com/index.php?/profile/159452-pellakos/content/",note:"Held-item consumption and restocking are separate from the inventory Sweet Scent feature. Confirm actual trigger, restock and stock use."}
 ];
 const whole=(x,k,min=0,max=1000000)=>{if(!Number.isSafeInteger(x)||x<min||x>max)throw Error("Invalid "+k);return x;};
 const num=(x,k,min=0,max=1e9)=>{if(typeof x!=="number"||!Number.isFinite(x)||x<min||x>max)throw Error("Invalid "+k);return x;};
 function hp(input){
  const max=whole(input.maxHP,"max HP",1,10000),initial=whole(input.initialHP,"initial HP",1,max),attempts=whole(input.attempts,"attempts",1,10000),reserve=whole(input.reserveHP,"minimum HP reserve",0,max-1);
  if(input.confirmed!==true||!Array.isArray(input.turns)||!input.turns.length||input.turns.length>100)return {status:"unresolved",reason:"Confirm measured ordered HP events and matching conditions"};
  const turns=input.turns.map(t=>{if(!["damage","cost","heal","poison-heal","poison-on","poison-off"].includes(t.kind))throw Error("Unknown HP event");return {kind:t.kind,amount:["poison-on","poison-off"].includes(t.kind)?0:whole(t.amount,"observed HP change",0,max)};});
  if(typeof input.initialPoisoned!=="boolean")throw Error("Confirm initial poison state");
  let current=initial,poisoned=input.initialPoisoned,completed=0,healed=0,wasted=0,reason=null,lowest=initial;
  outer:for(let a=0;a<attempts;a++){
   for(const t of turns){
    if(t.kind==="poison-on"){poisoned=true;continue;}if(t.kind==="poison-off"){poisoned=false;continue;}
    if(t.kind==="damage"||t.kind==="cost"){if(t.kind==="cost"&&current<=t.amount){reason="HP cost unavailable";break outer;}current=Math.max(0,current-t.amount);lowest=Math.min(lowest,current);if(current<=reserve){reason=current===0?"Fainted before recovery":"HP reserve reached before recovery";break outer;}continue;}
    if(t.kind==="poison-heal"&&!poisoned)continue;
    const gain=Math.min(max-current,t.amount);current+=gain;healed+=gain;wasted+=t.amount-gain;
   }completed++;
  }
  return {status:completed===attempts?"complete":"partial",reason,completedAttempts:completed,endingHP:current,lowestHP:lowest,healedHP:healed,wastedHP:wasted,poisoned,scope:"Replay of manually confirmed ordered events; not a damage or wild encounter prediction."};
 }
 function berry(input){
  const max=whole(input.maxPP,"max PP",1,999),start=whole(input.initialPP,"initial PP",0,max),use=whole(input.ppPerAttempt,"PP per attempt",1,max),attempts=whole(input.attempts,"attempts",1,10000),amount=whole(input.restorePP,"measured restored PP",1,999),stock=whole(input.stock,"total available berries",0,100000),seconds=num(input.secondsPerAttempt,"seconds per attempt",.001),price=num(input.unitCost,"berry value"),overhead=num(input.secondsPerBerry,"measured overhead"),trigger=whole(input.triggerPP,"trigger PP",0,max-1);
  if(input.confirmed!==true||!["held","sweet-scent-bag","manual"].includes(input.mode))return {status:"unresolved",reason:"Confirm recovery mode and measured effect"};
  if(input.mode==="sweet-scent-bag"&&String(input.move).trim().toLowerCase()!=="sweet scent")throw Error("Inventory auto-refill reference is specific to Sweet Scent");
  if(input.mode==="held"&&typeof input.restockConfirmed!=="boolean")throw Error("Explicit held-item restock state required");
  let pp=start,used=0,done=0,wasted=0,reason=null;
  const limit=input.mode==="held"&&!input.restockConfirmed?Math.min(1,stock):stock;
  const refill=()=>{if(used>=limit||pp===max)return false;const gain=Math.min(amount,max-pp);pp+=gain;wasted+=amount-gain;used++;return true;};
  while(done<attempts){
   if(pp<use){if(input.mode==="held"){reason="Insufficient PP before move; held trigger does not fire before attempt";break;}if(!refill()){reason="PP or inventory exhausted";break;}continue;}
   pp-=use;done++;
   if(input.mode==="held"&&pp<=trigger)refill();
  }
  return {status:done===attempts?"complete":"partial",reason,completedAttempts:done,endingPP:pp,berriesUsed:used,remainingStock:stock-used,wastedPP:wasted,cost:used*price,totalSeconds:done*seconds+used*overhead,scope:"One move, measured trigger and refill, finite total stock; no inferred restock or game action."};
 }
 return {references:()=>references.map(r=>({...r})),hp,berry};
});
