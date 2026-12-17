/* Offline coverage inventory of the same bundled data that fills blank-profile cards. */
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const D=require('../v5-starter-dex.js');
const moves=require('../v5-dex-detail.js');
const abilities=require('../v5-dex-public-abilities.js');
const METHODS=['MACHINE','TUTOR','EGG','PRE_EVOLUTION'];
const number=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const text=v=>typeof v==='string'&&v.trim()!=='';
const bag=()=>Object.fromEntries(METHODS.map(m=>[m,0]));
const counter=()=>({species:0,levelUpSpecies:0,levelUpRows:0,selectedSpecies:0,selectedRows:0,
 abilitySpecies:0,hiddenSlotSpecies:0,encounterSpecies:0,encounterRows:0,numericEncounterSpecies:0,selectedByMethod:bag(),speciesByMethod:bag()});
function namesFromHtml(html){
 const m=html.match(/\bconst names=\x60([^\x60]+)\x60\.split\(/);
 if(!m)throw Error('Could not locate the exact bundled national names');
 return m[1].trim().split(/\s+/).map(s=>s.replaceAll('_',' '));
}
function domain(link){try{const u=new URL(link);return u.protocol==='https:'&&!u.username&&!u.password?u.hostname:null;}catch{return null;}}
function methodName(raw){const m=String(raw??'').trim().toUpperCase();return m==='PREVO'?'PRE_EVOLUTION':m;}
function rating(row){return ['rarity_morning','rarity_day','rarity_night'].some(k=>typeof row[k]==='string'&&/^\s*(?:\d+(?:\.\d+)?|\.\d+)\s*%\s*$/.test(row[k])&&parseFloat(row[k])<=100);}
function inventory(names,{select=moves.selectLearnset,ability=abilities.get,encounters=D.displayEncounterRows}={}){
 const index=D.build(names,[],[]),total=counter(),generations={},species=[],issues=[];
 for(const x of index.values()){
  const l=select(x.id,undefined,new Map(),{includeSelectedMethods:true,includeReviewedAdditions:true});
  const sourceCount=new Set((l.sourceURLs||[]).map(domain).filter(Boolean)).size;
  const seen=new Set(),methodCounts=bag();
  let levels=0,extras=0;
  for(const row of l.rows||[]){
   const method=methodName(row?.method),label=D.norm(row?.name),isLevel=method==='LEVEL';
   const id=[method,label,isLevel?row?.level:null].join('|');
   const fields=text(row?.name)&&text(row?.type)&&text(row?.category)&&number(row?.pp,1,99)&&
    (row.power===null||number(row.power,1,999))&&(row.accuracy===null||number(row.accuracy,1,100));
   if(!fields||(isLevel?!number(row?.level,1,100):!METHODS.includes(method)||row.level!==null)){
    issues.push({id:x.id,name:x.name,move:row?.name??null,reason:'invalid-move-metadata',method});continue;
   }
   if(seen.has(id)){issues.push({id:x.id,name:x.name,move:row.name,reason:'duplicate-method-row',method});continue;}
   seen.add(id);
   if(isLevel)levels++;else{extras++;methodCounts[method]++;}
  }
  if(extras&&sourceCount<2)issues.push({id:x.id,name:x.name,reason:'selected-sources-need-review'});
  const slots=ability(x.id)?.rows||[],areas=(encounters(x)||[]).filter(r=>text(r?.location_name)||text(r?.location_name_full));
  const hidden=slots.some(r=>r.slot==='hidden'),numeric=areas.some(rating);
  for(const c of [total,generations[x.generation]??=counter()]){
   c.species++;c.levelUpSpecies+=Number(levels>0);c.levelUpRows+=levels;c.selectedSpecies+=Number(extras>0);c.selectedRows+=extras;
   c.abilitySpecies+=Number(slots.length>0);c.hiddenSlotSpecies+=Number(hidden);c.encounterSpecies+=Number(areas.length>0);
   c.encounterRows+=areas.length;c.numericEncounterSpecies+=Number(numeric);
   for(const k of METHODS){c.selectedByMethod[k]+=methodCounts[k];c.speciesByMethod[k]+=Number(methodCounts[k]>0);}
  }
  species.push({id:x.id,name:x.name,generation:x.generation,levelRows:levels,selectedRows:extras,methods:methodCounts,
   abilityNames:slots.length,hasListedHiddenSlot:hidden,namedEncounterRows:areas.length,hasNumericEncounter:numeric});
 }
 return {schemaVersion:1,scope:'Bundled reference rows only. Does not measure completeness against the game, player imports, evolution/gift acquisition, or current spawn validity.',
  total,generations,species,issues,missingSelected:species.filter(x=>x.selectedRows===0).map(({id,name,generation})=>({id,name,generation}))};
}
function compare(before,after){
 const a=new Map(before.species.map(s=>[s.id,s])),b=new Map(after.species.map(s=>[s.id,s]));
 if(a.size!==649||b.size!==649||[...a.values()].some(x=>b.get(x.id)?.name!==x.name))throw Error('Baseline species identities do not match');
 const dimensions=['levelRows','selectedRows','abilityNames','namedEncounterRows'];
 const dropped=[],gained=[];
 for(const next of b.values()){
  const prior=a.get(next.id);
  for(const key of dimensions)if(next[key]!==prior[key]){
   const row={id:next.id,name:next.name,dimension:key,from:prior[key],to:next[key]};
   (next[key]<prior[key]?dropped:gained).push(row);
  }
 }
 return {dropped,gained: gained.length,newlyCoveredSelected:after.species.filter(s=>s.selectedRows>0&&!a.get(s.id).selectedRows).map(({id,name})=>({id,name}))};
}
if(require.main===module){
 const argv=process.argv.slice(2),want=argv.shift()??'--summary',baseline=argv.shift();
 if(!['--summary','--gaps','--all','--compare'].includes(want)||argv.length||(want==='--compare')!==Boolean(baseline))
  throw Error('Usage: node v5-preview/tools/dex-card-coverage.cjs [--summary | --gaps | --all | --compare baseline.json]');
 const x=inventory(namesFromHtml(fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8')));
 if(want==='--compare')x.comparison=compare(JSON.parse(fs.readFileSync(baseline,'utf8')),x);
 if(want!=='--all')delete x.species;
 if(want!=='--gaps'&&want!=='--all'){x.noSelectedSpecies=x.missingSelected.length;delete x.missingSelected;}
 console.log(JSON.stringify(x,null,2));
}
module.exports={namesFromHtml,inventory,compare};
