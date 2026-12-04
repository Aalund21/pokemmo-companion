(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./v5-farm-roles.js'));else root.V5FarmBuild=factory(root.V5FarmRoles);})(globalThis,function factory(roles){
 const notes={
 breloom:[["Shroomish acquisition","Hoenn Petalburg Woods; check current encounter table.","https://pokemmo.fandom.com/wiki/Petalburg_Woods"],["Spore before evolution","MUST cancel evolution until Shroomish learns Spore at level 40. If evolved early, verify move tutor/relearner access and cost.","https://forums.pokemmo.com/index.php?/topic/190473-making-a-overworld-team-with-100k-pokeyen-guide-for-new-players/"],["False Swipe","Confirm TM compatibility and current vendor or tutor in game.","https://forums.pokemmo.com/index.php?/topic/153549-optimal-guide-to-pve-breloom-with-an-optimal-leveling-strategy/"],],
 ditto:[["Substitute before Transform","Community Ditto method uses Substitute first; verify actual encounter and turn order.","https://forums.pokemmo.com/index.php?/topic/106710-money-guide-ditto-farming-2nd-edition/&do=findComment&comment=2019143"]],
 recovery:[["Poison Heal","Review the ability and poison activation for the recovery setup.","https://forums.pokemmo.com/index.php?/topic/153549-optimal-guide-to-pve-breloom-with-an-optimal-leveling-strategy/"],["Toxic Orb","Historical BP shop listing; current price and access not established.","https://forums.pokemmo.com/index.php?/topic/119855-coin-and-battle-point-exchange-rates/"]],
 smeargle:[["Acquire Smeargle","Hoenn Artisan Cave is a community-listed encounter lead; confirm access.","https://pokemmo.shoutwiki.com/wiki/Horde"],["Teach moves with Sketch","Plan separate Sketch sessions for False Swipe, Spore and Soak; verify legal moves and current method.","https://forums.pokemmo.com/index.php?/topic/154451-the-smeargle-guide/"]],
 banette:[["Acquire Banette or Shuppet","Hoenn Sky Pillar / Mt. Pyre community encounter leads; confirm current access.","https://pokemmo.shoutwiki.com/wiki/Horde"],["Frisk and Thief","Choose Frisk; confirm Thief and an empty held-item slot before each theft.","https://pikammo.fr/Pokemmo/en/money/farming"]],
 meowth:[["Pay Day + Pickup","Confirm both on the same Pokémon; community guide describes this combination.","https://forums.pokemmo.com/index.php?/topic/126304-the-pay-day-pokemon-selection-pros-and-cons-included/"]],
 teddiursa:[["Sweet Scent + Pickup","Community guide lists both; verify clearing move and eligibility.","https://forums.pokemmo.com/index.php?/topic/106742-money-guide-community-pickup-guide-2nd-edition/"]],
 munchlax:[["Covet + Pickup","Check learnset, ability, empty slot and separate theft/Pickup outcomes.","https://forums.pokemmo.com/index.php?/topic/146969-optimal-pve-pickup-teddiursa-munchlax-meowth-and-pachirisu-with-leveling-strategies/"]]
 };
 function requirements(id){
  const p=roles.list().find(r=>r.id===id);if(!p)throw Error("Unknown farming preset");
  const fields=[{id:"party",label:p.pokemon?"Own accessible "+p.pokemon:"Assemble compatible party",kind:"party"},...p.moves.map((m,i)=>({id:"move-"+i,label:m,kind:"move"}))];
  if(p.ability)fields.push({id:"ability",label:p.ability,kind:"ability"});
  if(p.held)fields.push({id:"held",label:p.held,kind:"item"});
  if(p.role==="held")fields.push({id:"empty-slot",label:"Empty held-item slot on thief",kind:"condition"});
  fields.push({id:"evolution-review",label:"Check pre-evolution moves and required ability; cancel unsafe evolution attempts",kind:"condition"});fields.push({id:"target",label:"Confirm target compatibility and access",kind:"condition"},{id:"routine",label:"Verify routine and current patch",kind:"condition"});
  const excluded=p.evolutionPreset==="breloom"?[...(!p.ditto?["Substitute"]:[]),...(!p.recovery?["Poison Heal","Toxic Orb"]:[])]:[];
  const sourceNotes=[...(notes[p.evolutionPreset||id]||[]),...(p.ditto?notes.ditto:[]),...(p.recovery?notes.recovery:[])];
  return {preset:p,fields,excluded,notes:sourceNotes.map(([title,note,source])=>({title,note,source}))};
 }
 function assess(id,input){
  if(!input||typeof input.scope!=="string"||!input.scope.trim()||typeof input.patch!=="string"||!input.patch.trim())throw Error("Explicit character scope and patch required");
  const r=requirements(id),checks=input.checks??{};if(typeof checks!=="object"||Array.isArray(checks))throw Error("Invalid checks");
  const allowed=new Set(r.fields.map(f=>f.id));for(const k of Object.keys(checks))if(!allowed.has(k)||!["confirmed","missing","unknown"].includes(checks[k]))throw Error("Invalid requirement state");
  const fields=r.fields.map(f=>({...f,state:checks[f.id]??"unknown"})),missing=fields.filter(f=>f.state==="missing"),unknown=fields.filter(f=>f.state==="unknown");
  return {status:missing.length?"missing":unknown.length?"review":"manually-ready",fields,missing:missing.length,unknown:unknown.length,confirmed:fields.length-missing.length-unknown.length,scope:input.scope,patch:input.patch,routeEligible:false};
 }
 return {requirements,assess};
});
