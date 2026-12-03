// Type-only PokeMMO coverage prototype. Chart facts: https://pokemmo.shoutwiki.com/w/index.php?title=Type&oldid=61502 (CC BY 4.0); accessed 2026-12-02. Independently written logic; concept reference https://pokemondb.net/tools/type-coverage.
// Not a damage calculator. No ability/item/weather/STAB/power/accuracy/battle-specific overrides applied. Caller supplies reviewed legal moves, targets, current progression and costs; no invented learnsets. Community type chart needs in-game verification before authoritative use.
export function makeTeamCoverage(){
 const table={
 normal:[[],["rock","steel"],["ghost"]],
 fighting:[["normal","rock","steel","ice","dark"],["flying","poison","bug","psychic"],["ghost"]],
 flying:[["fighting","bug","grass"],["rock","steel","electric"],[]],
 poison:[["grass"],["poison","ground","rock","ghost"],["steel"]],
 ground:[["poison","rock","steel","fire","electric"],["bug","grass"],["flying"]],
 rock:[["flying","bug","fire","ice"],["fighting","ground","steel"],[]],
 bug:[["grass","psychic","dark"],["fighting","flying","poison","ghost","steel","fire"],[]],
 ghost:[["ghost","psychic"],["steel","dark"],["normal"]],
 steel:[["rock","ice"],["steel","fire","water","electric"],[]],
 fire:[["bug","steel","grass","ice"],["rock","fire","water","dragon"],[]],
 water:[["ground","rock","fire"],["water","grass","dragon"],[]],
 grass:[["ground","rock","water"],["flying","poison","bug","steel","fire","grass","dragon"],[]],
 electric:[["flying","water"],["grass","electric","dragon"],["ground"]],
 psychic:[["fighting","poison"],["steel","psychic"],["dark"]],
 ice:[["flying","ground","grass","dragon"],["steel","fire","water","ice"],[]],
 dragon:[["dragon"],["steel"],[]],
 dark:[["ghost","psychic"],["fighting","steel","dark"],[]]
 };
 const types=Object.keys(table),validType=x=>Object.hasOwn(table,x);
 const validTypes=a=>Array.isArray(a)&&a.length>=1&&a.length<=2&&new Set(a).size===a.length&&a.every(validType);
 const key=x=>typeof x==="string"&&/^[a-zA-Z0-9_.:-]{1,128}$/.test(x);
 const memberValid=m=>m&&key(m.id)&&validTypes(m.types)&&m.typesReviewed===true&&Array.isArray(m.moves)&&m.moves.length<=4&&new Set(m.moves.map(x=>x?.id)).size===m.moves.length;
 const moveValid=m=>m&&key(m.id)&&validType(m.type)&&m.reviewed===true&&m.available===true&&["physical","special"].includes(m.category)&&Number.isFinite(m.power)&&m.power>0;
 function multiplier(attack,defenders){
   if(!validType(attack)||!validTypes(defenders))return null;
   const [strong,weak,immune]=table[attack];
   return defenders.reduce((v,d)=>v*(immune.includes(d)?0:strong.includes(d)?2:weak.includes(d)?.5:1),1);
 }
 const categorize=n=>n===null?"unknown":n===0?"immune":n<1?"resisted":n===1?"neutral":"super";
 function analyze(team,targets){
   if(!Array.isArray(team)||team.length>6||team.some(m=>!memberValid(m))||new Set(team.map(m=>m.id)).size!==team.length||!Array.isArray(targets))throw TypeError("Invalid team or targets");
   const moves=team.flatMap(m=>m.moves.filter(moveValid).map(x=>({...x,memberId:m.id})));
   const offense=targets.map(t=>{
     if(!t||!key(t.id)||t.reviewed!==true||!validTypes(t.types))return {id:t?.id??null,best:null,category:"unknown",moves:[]};
     const scores=moves.map(m=>({memberId:m.memberId,moveId:m.id,multiplier:multiplier(m.type,t.types)}));
     const best=scores.length?Math.max(...scores.map(s=>s.multiplier)):null;
     return {id:t.id,best,category:categorize(best),moves:scores.filter(s=>s.multiplier===best)};
   });
   const defense=types.map(attack=>{
     const values=team.map(m=>({memberId:m.id,multiplier:multiplier(attack,m.types)}));
     return {attack,weak:values.filter(v=>v.multiplier>1).map(v=>v.memberId),resist:values.filter(v=>v.multiplier>0&&v.multiplier<1).map(v=>v.memberId),immune:values.filter(v=>v.multiplier===0).map(v=>v.memberId),uncovered:values.some(v=>v.multiplier>1)&&!values.some(v=>v.multiplier<1)};
   });
   return {offense,defense,counts:Object.fromEntries(["immune","resisted","neutral","super","unknown"].map(k=>[k,offense.filter(x=>x.category===k).length])),excludedMoves:team.reduce((n,m)=>n+m.moves.filter(x=>!moveValid(x)).length,0),typeOnly:true};
 }
 function suggest(team,targets,candidates,{levelCap,budget,replaceId=null}={}){
   if(!Array.isArray(candidates)||!Number.isFinite(levelCap)||!Number.isFinite(budget)||budget<0||levelCap<1)throw TypeError("Invalid recommendation constraints");
   const before=analyze(team,targets);
   if(replaceId!==null&&!team.some(m=>m.id===replaceId))throw TypeError("Unknown team member");
   if(team.length>=6&&replaceId===null)return [];
   const base=team.filter(m=>m.id!==replaceId);
   const eligible=candidates.filter(c=>memberValid(c)&&c.availabilityReviewed===true&&c.available===true&&c.moves.every(moveValid)&&c.moves.length>0&&Number.isFinite(c.level)&&c.level>=1&&c.level<=levelCap&&Number.isFinite(c.cost)&&c.cost>=0&&c.cost<=budget&&!base.some(m=>m.id===c.id));
   return eligible.map(c=>{
     const after=analyze([...base,c],targets);
     const superGain=after.counts.super-before.counts.super,neutralGain=after.counts.neutral+after.counts.super-before.counts.neutral-before.counts.super;
     const repaired=before.defense.filter((d,i)=>d.uncovered&&!after.defense[i].uncovered).map(d=>d.attack);
     const introduced=after.defense.filter((d,i)=>d.uncovered&&!before.defense[i].uncovered).map(d=>d.attack);
     return {id:c.id,superGain,neutralGain,defenseGain:repaired.length-introduced.length,repaired,introduced,newlyCovered:after.offense.filter((x,i)=>x.best>=2&&(before.offense[i].best??0)<2).map(x=>x.id),lostCoverage:before.offense.filter((x,i)=>x.best>=2&&(after.offense[i].best??0)<2).map(x=>x.id),cost:c.cost};
   }).sort((a,b)=>b.superGain-a.superGain||b.neutralGain-a.neutralGain||b.defenseGain-a.defenseGain||a.cost-b.cost||a.id.localeCompare(b.id));
 }
 return {types,multiplier,analyze,suggest};
}
