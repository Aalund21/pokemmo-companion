(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5FarmRoles=factory();})(globalThis,function factory(){
 const pickup="https://forums.pokemmo.com/index.php?/topic/146969-optimal-pve-pickup-teddiursa-munchlax-meowth-and-pachirisu-with-leveling-strategies/",money="https://forums.pokemmo.com/index.php?/topic/106650-in-depth-money-making-guide-multiple-methods-2nd-edition/",horde="https://forums.pokemmo.com/index.php?/topic/73932-general-hordes-guide/",ev="https://forums.pokemmo.com/index.php?/topic/77490-simple-ev-training-leveling-guide-using-horde/";
 const rows=[
 ...[
  {id:"breloom",variant:"General catcher",ditto:false,recovery:false},
  {id:"breloom-ditto",variant:"Ditto catcher",ditto:true,recovery:false},
  {id:"breloom-recovery",variant:"Poison Heal catcher",ditto:false,recovery:true},
  {id:"breloom-ditto-recovery",variant:"Ditto + Poison Heal catcher",ditto:true,recovery:true}
 ].map(v=>({...v,role:"catch",pokemon:"Breloom",evolutionPreset:"breloom",moves:["False Swipe","Spore",...(v.ditto?["Substitute"]:[])],ability:v.recovery?"Poison Heal":null,held:v.recovery?"Toxic Orb":null,source:v.ditto?"https://forums.pokemmo.com/index.php?/topic/106710-money-guide-ditto-farming-2nd-edition/&do=findComment&comment=2019143":"https://forums.pokemmo.com/index.php?/topic/153549-optimal-guide-to-pve-breloom-with-an-optimal-leveling-strategy/",check:"Confirm target immunity, speed and incoming damage."+ (v.ditto?" Review Substitute before Transform for this Ditto method.":"")+(v.recovery?" Confirm Poison Heal and poison activation.":"")})),
 {id:"smeargle",role:"catch",pokemon:"Smeargle",moves:["False Swipe","Spore","Soak"],ability:null,held:null,source:"https://forums.pokemmo.com/index.php?/topic/154451-the-smeargle-guide/",check:"Confirm Sketch access, target restrictions and selected fourth move."},
 {id:"meowth",role:"money",pokemon:"Meowth",moves:["Pay Day"],ability:"Pickup",held:null,source:pickup,check:"Count Pay Day cash and Pickup items separately; verify eligibility."},
 {id:"banette",role:"held",pokemon:"Banette",moves:["Thief"],ability:"Frisk",held:null,source:money,check:"Verify empty held-item slot, target eligibility and successful theft."},
 {id:"teddiursa",role:"pickup",pokemon:"Teddiursa",moves:["Sweet Scent"],ability:"Pickup",held:null,source:pickup,check:"Confirm horde access, clearing move and Pickup eligibility."},
 {id:"munchlax",role:"held",pokemon:"Munchlax",moves:["Covet"],ability:"Pickup",held:null,source:pickup,check:"Separate stolen items from post-battle Pickup."},
 {id:"horde",role:"horde",pokemon:null,moves:["Sweet Scent","Surf or Earthquake (compatible attacker)"],ability:null,held:null,source:horde,check:"Confirm actual horde size, attack coverage, and PP cost."},
 {id:"ev",role:"ev",pokemon:null,moves:["Sweet Scent","Compatible spread attack"],ability:null,held:"Macho Brace (candidate)",source:ev,check:"Record actual EV gain on intended recipient; do not assume every horde yields same EVs."},
 {id:"shiny",role:"shiny",pokemon:null,moves:["Sweet Scent"],ability:null,held:null,source:horde,check:"Count individual Pokémon inspected, not just battles. No shiny odds inferred."}
 ];
 const copy=r=>({...r,moves:[...r.moves]});
 const num=(v,k,min=0,max=1e12)=>{if(typeof v!=="number"||!Number.isFinite(v)||v<min||v>max)throw Error("Invalid "+k);return v;};
 const integer=(v,k,min=0,max=10000000)=>{num(v,k,min,max);if(!Number.isSafeInteger(v))throw Error("Invalid "+k);return v;};
 const maybe=(v,k,max)=>v===null?null:integer(v,k,0,max);
 function list(role=""){return rows.filter(r=>!role||r.role===role).map(copy);}
 function measure(s){
  const battles=integer(s.battles,"battles",1),individuals=integer(s.individuals,"individuals",battles),defeated=maybe(s.defeated,"defeated",individuals),caught=maybe(s.caught,"caught",individuals);
  if(defeated!==null&&caught!==null&&defeated+caught>individuals)throw Error("Caught and defeated counts overlap");
  const seconds=num(s.seconds,"elapsed seconds",.001),cash=s.cash===null?null:num(s.cash,"cash"),cost=num(s.cost,"cost"),itemValue=s.itemValue===null?null:num(s.itemValue,"net item value"),evs=maybe(s.evs,"observed target EVs",10000000),pickup=maybe(s.pickupBattles,"Pickup-success battles",battles),held=maybe(s.heldSuccesses,"held-item successes",individuals);
  const hour=3600/seconds,net=cash===null||itemValue===null?null:cash+itemValue-cost;
  return {battlesPerHour:battles*hour,individualsPerHour:individuals*hour,catchesPerHour:caught===null?null:caught*hour,evPerHour:evs===null?null:evs*hour,pickupPerBattle:pickup===null?null:pickup/battles,heldPerInspected:held===null?null:held/individuals,net,netPerHour:net===null?null:net*hour,seconds,scope:"Observed session only; elapsed time includes travel, recovery and inventory handling. Held rate uses all inspected Pokémon, not eligible-holder odds."};
 }
 return {list,measure};
});
