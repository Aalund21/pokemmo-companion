(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.V5EvolutionGuard=factory();})(globalThis,function factory(){
 const spore="https://forums.pokemmo.com/index.php?/topic/153549-optimal-guide-to-pve-breloom-with-an-optimal-leveling-strategy/",pickup="https://www.pikammo.fr/Pokemmo/en/abilities/pickup",guide="https://forums.pokemmo.com/index.php?/topic/146969-optimal-pve-pickup-teddiursa-munchlax-meowth-and-pachirisu-with-leveling-strategies/";
 const rows=[{preset:"breloom",from:"Shroomish",to:"Breloom",kind:"move-before-evolution",move:"Spore",learnLevel:40,evolutionLevel:23,source:spore,note:"Cancel evolution attempts until Spore is actually learned. Earlier evolution may require a move tutor; verify service and cost."},...[
 ["meowth","Meowth","Persian"],["teddiursa","Teddiursa","Ursaring"],["munchlax","Munchlax","Snorlax"]
 ].map(([preset,from,to])=>({preset,from,to,kind:"retain-ability",ability:"Pickup",source:pickup,additionalSource:guide,note:"MUST cancel evolution for this Pickup build. Evolved form lacks Pickup; no ability pill can supply an unavailable ability."}))];
 const norm=x=>typeof x==="string"?x.trim().toLowerCase():"";
 function list(preset){return rows.filter(r=>!preset||r.preset===norm(preset)).map(r=>({...r}));}
 function assess(input){
  if(!input||!norm(input.preset)||!norm(input.currentSpecies)||!norm(input.nextSpecies))throw Error("Select build and evolution stages");
  const r=rows.find(r=>r.preset===norm(input.preset)&&norm(r.from)===norm(input.currentSpecies)&&norm(r.to)===norm(input.nextSpecies));
  if(r?.kind==="retain-ability")return {status:"must-cancel",reason:"Evolution removes required "+r.ability+" for this build.",rule:{...r}};
  if(r?.kind==="move-before-evolution"&&input.moveLearned!==true)return {status:"must-cancel",reason:"Learn "+r.move+" on "+r.from+" before evolving.",rule:{...r}};
  if(input.reviewed===true&&(input.requiredMovesRetained===false||input.requiredAbilityAvailable===false))return {status:"must-cancel",reason:input.requiredMovesRetained===false&&input.requiredAbilityAvailable===false?"Evolution would lose required moves and ability for this build.":input.requiredMovesRetained===false?"Evolution would lose a required move for this build.":"Evolution would lose the required ability for this build.",rule:r?{...r}:null};
  if(input.reviewed!==true||input.requiredMovesRetained!==true||input.requiredAbilityAvailable!==true)return {status:"hold-for-review",reason:"Check current and evolved species learnsets, retained moves and required ability before allowing evolution.",rule:r?{...r}:null};
  return {status:"manually-cleared",reason:"Manually confirmed requirements; no automatic game action.",rule:r?{...r}:null};
 }
 return {list,assess};
});
