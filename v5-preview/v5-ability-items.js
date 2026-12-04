/* Source-backed ability item references and conditional manual-cost comparison.
 No game access, live prices, inventory edits or release/compatibility guarantees. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5AbilityItems=api})(globalThis,function(){
'use strict';
const sources=Object.freeze({
 pill:'https://www.pikammo.fr/Pokemmo/en/items/ability-pill',
 patch:'https://pokemmo.shoutwiki.com/w/index.php?title=Ability_Patch&oldid=65480',
 pearl:'https://www.pikammo.fr/Pokemmo/en/items/prismatic-pearl',
 official:'https://forums.pokemmo.com/index.php?/topic/150494-changelog-15102022-pokemmos-10th-anniversary-part-3/',
 baron:'https://forums.pokemmo.com/index.php?/topic/150984-eng-es-the-full-baron-sheet-guide-locations-and-pearl-exchange-rate/'
});
const starters=Object.freeze([
 ['Grass',1,3,'Kanto'],['Fire',4,6,'Kanto'],['Water',7,9,'Kanto'],
 ['Grass',152,154,'Johto'],['Fire',155,157,'Johto'],['Water',158,160,'Johto'],
 ['Grass',252,254,'Hoenn'],['Fire',255,257,'Hoenn'],['Water',258,260,'Hoenn'],
 ['Grass',387,389,'Sinnoh'],['Fire',390,392,'Sinnoh'],['Water',393,395,'Sinnoh'],
 ['Grass',495,497,'Unova'],['Fire',498,500,'Unova'],['Water',501,503,'Unova']
]);
function patchReference(id){
 if(!Number.isInteger(id))return null;
 const row=starters.find(([,a,b])=>id>=a&&id<=b);if(!row)return null;
 const [type,first,,region]=row;
 return {type,region,baseId:first,status:first===255?'source-excluded':id===first?'source-listed-base':'evolved-stage-review',source:sources.patch};
}
const quote=x=>x==null||String(x).trim()===''?null:typeof x!=='boolean'&&Number.isSafeInteger(Number(x))&&Number(x)>=0&&Number(x)<=1e9?Number(x):null;
const count=x=>{const n=quote(x);return n!==null&&n>0&&n<=100?n:null};
function sum(...v){return v.some(x=>x===null)||!Number.isSafeInteger(v.reduce((a,b)=>a+b,0))?null:v.reduce((a,b)=>a+b,0)}
function compare(speciesId,input={}){
 const patch=patchReference(speciesId),rows=[],goal=input.goal,access=input.access;
 const row=(id,name,status,cost,note)=>rows.push({id,name,status,cost,note});
 const pill=quote(input.pillPrice),pearl=quote(input.pearlPrice),n=count(input.pearlCount),donor=quote(input.donorCost),patchPrice=quote(input.patchPrice),breed=quote(input.breedCost);
 const post=input.activation==='needed'?pill:input.activation==='not-needed'?0:null;
 if(!['ordinary','hidden'].includes(goal)||!['unlocked','locked','unknown'].includes(access))return {rows,patch,comparable:[],status:'review-goal'};
 if(input.active==='matches'&&(goal==='ordinary'||access==='unlocked'))row('keep','Keep existing Pokémon','candidate',0,'Confirm current ability is the desired one.');
 else if(goal==='ordinary'||access==='unlocked')row('pill','Ability Pill','candidate',pill,'Existing accessible ability only; confirm exact ability choice.');
 else row('pill','Ability Pill',access==='unknown'?'review':'blocked',null,'Cannot create hidden ability access. Confirm the diamond/unlock indicator.');
 if(goal==='hidden'&&access!=='unlocked'){
  if(patch?.status==='source-listed-base')row('patch','Ability Patch ('+patch.type+')',access==='locked'?'candidate':'review',sum(patchPrice,post),'Regional Pokédex reward or trade; confirm current release, eligibility and whether a subsequent Pill is needed.');
  else if(patch)row('patch','Ability Patch ('+patch.type+')',patch.status==='source-excluded'?'blocked':'review',null,patch.status==='source-excluded'?'Source excludes Torchic line; recheck current game before spending.':'Source names the base starter; verify this evolved stage directly.');
  row('pearl','Prismatic Pearl transfer',access==='locked'&&input.donorConfirmed===true?'candidate':'review',sum(n===null||pearl===null?null:n*pearl,donor,post),'Confirm same-line eligible donor with HA access, exact Pearl quantity and loss of donor HA. Recipient retains existing Pokémon; donor cost includes lost HA value.');
 }
 row('breed','Breed replacement',input.breedReviewed===true?'candidate':'review',breed,'All-in replacement estimate, including parents, items, gender, evolution and ability activation; both parents consumed. Not equivalent if preserving current OT or particles matters.');
 const comparable=rows.filter(r=>r.status==='candidate'&&r.cost!==null).sort((a,b)=>a.cost-b.cost);
 return {rows,patch,comparable,status:'conditional-estimates'};
}
return {sources,patchReference,compare};
});