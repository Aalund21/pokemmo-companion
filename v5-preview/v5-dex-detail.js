/* PokeMMO 17-type matchup math and export summary helpers. */
const V5DexDetail=(function dex(levelup,selected){
 if(!levelup||!selected)throw Error('Pokédex move data must load before detail logic');
 const {reviewedExtraMoves,nonLevelReviewNotes,reviewedLny2026MachineSource,reviewedLny2026Machines,reviewedBreedingMoves}=selected;
 const types=['NORMAL','FIGHTING','FLYING','POISON','GROUND','ROCK','BUG','GHOST','STEEL','FIRE','WATER','GRASS','ELECTRIC','PSYCHIC','ICE','DRAGON','DARK'];
 const chart={
 NORMAL:[[],['ROCK','STEEL'],['GHOST']],FIGHTING:[['NORMAL','ROCK','STEEL','ICE','DARK'],['FLYING','POISON','BUG','PSYCHIC'],['GHOST']],FLYING:[['FIGHTING','BUG','GRASS'],['ROCK','STEEL','ELECTRIC'],[]],POISON:[['GRASS'],['POISON','GROUND','ROCK','GHOST'],['STEEL']],GROUND:[['POISON','ROCK','STEEL','FIRE','ELECTRIC'],['BUG','GRASS'],['FLYING']],ROCK:[['FLYING','BUG','FIRE','ICE'],['FIGHTING','GROUND','STEEL'],[]],BUG:[['GRASS','PSYCHIC','DARK'],['FIGHTING','FLYING','POISON','GHOST','STEEL','FIRE'],[]],GHOST:[['GHOST','PSYCHIC'],['STEEL','DARK'],['NORMAL']],STEEL:[['ROCK','ICE'],['STEEL','FIRE','WATER','ELECTRIC'],[]],FIRE:[['BUG','STEEL','GRASS','ICE'],['ROCK','FIRE','WATER','DRAGON'],[]],WATER:[['GROUND','ROCK','FIRE'],['WATER','GRASS','DRAGON'],[]],GRASS:[['GROUND','ROCK','WATER'],['FLYING','POISON','BUG','STEEL','FIRE','GRASS','DRAGON'],[]],ELECTRIC:[['FLYING','WATER'],['GRASS','ELECTRIC','DRAGON'],['GROUND']],PSYCHIC:[['FIGHTING','POISON'],['STEEL','PSYCHIC'],['DARK']],ICE:[['FLYING','GROUND','GRASS','DRAGON'],['STEEL','FIRE','WATER','ICE'],[]],DRAGON:[['DRAGON'],['STEEL'],[]],DARK:[['GHOST','PSYCHIC'],['FIGHTING','STEEL','DARK'],[]]};
 function match(attack,defenders){if(!types.includes(attack)||!Array.isArray(defenders)||!defenders.length||defenders.length>2||defenders.some(x=>!types.includes(x)))throw Error('Unknown type');const [strong,weak,immune]=chart[attack];return [...new Set(defenders)].reduce((n,t)=>n*(immune.includes(t)?0:strong.includes(t)?2:weak.includes(t)?.5:1),1)}
 function defense(defenders){return [4,2,1,.5,.25,0].map(mult=>({mult,types:types.filter(a=>match(a,defenders)===mult)}))}
 function family(id,index){if(!index.sp.has(id))throw Error('Unknown species');const seen=new Set([id]),queue=[id],edges=new Map();for(let n=0;n<queue.length;n++){let k=queue[n];for(const {species,record} of index.incoming.get(k)||[]){let from=species.id;edges.set(JSON.stringify([from,record.id,record.type,record.val]),{from,to:record.id,record});if(!seen.has(from)){seen.add(from);queue.push(from)}}for(const record of index.sp.get(k)?.evolutions||[]){edges.set(JSON.stringify([k,record.id,record.type,record.val]),{from:k,to:record.id,record});if(index.sp.has(record.id)&&!seen.has(record.id)){seen.add(record.id);queue.push(record.id)}}}return {nodes:queue.map(k=>index.sp.get(k)),edges:[...edges.values()]}}
 const statKeys=['hp','attack','defense','sp_attack','sp_defense','speed'];
 function summary(p){let stats=statKeys.map(k=>({key:k,value:Number.isFinite(p.stats?.[k])?p.stats[k]:null,ev:Number.isFinite(p.yields?.['ev_'+k])?p.yields['ev_'+k]:null}));return {stats,total:stats.every(s=>s.value!==null)?stats.reduce((n,s)=>n+s.value,0):null,gender:p.gender_ratio===255?'Genderless':p.gender_ratio===254?'Female only':p.gender_ratio===0?'Male only':null,genderRaw:p.gender_ratio??null}}
 function moveDetails(entry,move){
  const value=typeof move?.skill_damage_type==='string'?move.skill_damage_type.toLowerCase():'';
  const categories={physical:'Physical',special:'Special',status:'Status'};
  const category=Object.hasOwn(categories,value)?categories[value]:null;
  // The official export uses 1 for non-standard power and 101 when accuracy
  // is not a displayed percentage. Normalize the card model, not the raw import.
  const power=move?.base_power===1?null:move?.base_power??null;
  const accuracy=move?.base_accuracy===101?null:move?.base_accuracy??null;
  return {name:entry.name||move?.name||'#'+entry.id,method:entry.type??'Unknown',level:entry.level??null,type:move?.type??null,
   power,pp:move?.base_pp??null,accuracy,category,known:!!move};
 }
 // December 31 official balancing facts apply to move metadata, not
 // learnset compatibility. Keep historical snapshots and private imports
 // unchanged; the current card projection carries its own dated source.
 const balanceSource='https://forums.pokemmo.com/index.php?/topic/202544-changelog-december-31st-2026/';
 const balanceMoves=Object.freeze({
  'Rock Slide':{accuracy:95,note:'Flinch chance 20%'},'Crabhammer':{accuracy:95},
  'Screech':{accuracy:100},'Metal Sound':{accuracy:100},'Steel Wing':{accuracy:100},'Frost Breath':{accuracy:100},
  'Slash':{power:80},'Bone Rush':{power:30},'Night Daze':{power:90},'Iron Head':{note:'Flinch chance 20%'},
  'Growth':{type:'GRASS'},'Protect':{pp:5},'Sandstorm':{pp:5},'Wish':{pp:5},
  'Fake Out':{note:'Available only on the first turn on the field, except contests'}
 });
 function currentLearnset(selected){
  if(!selected||!['public','imported'].includes(selected.kind)||!Array.isArray(selected.rows))return selected;
  const fields={type:'Type',power:'Power',accuracy:'Accuracy',pp:'PP'};
  let changed=false;
  const rows=selected.rows.map(r=>{
   if(r?.known!==true||!Object.hasOwn(balanceMoves,r.name))return r;
   const {note,...values}=balanceMoves[r.name];
   changed=true;
   const parts=Object.entries(values).map(([k,v])=>fields[k]+' '+v);
   if(note)parts.push(note);
   return {...r,...(selected.kind==='public'?values:{}),balancePatch:selected.kind==='public'?note||null:parts.join(' · ')};
  });
  return changed?{...selected,rows,balanceSource}:selected;
 }
 function reviewedLearnset(id){
  const pair=levelup.get(id);
  if(!pair)return null;
  const [sourceURLs,list]=pair;
  return {sourceURLs,rows:list.map(([level,name,type,category,power,accuracy,pp])=>
   ({level,name,type,category,power,accuracy,pp,method:'level',known:true,publicReference:true}))};
 }
 function selectLearnset(id,imported,catalog,{includeSelectedMethods=false,includeReviewedAdditions=false}={}){
  if(Array.isArray(imported))return {kind:'imported',sourceURLs:[],rows:imported.map(m=>moveDetails(m,catalog.get(m.id)))};
  const ref=reviewedLearnset(id),extra=includeSelectedMethods?reviewedExtraMoves.get(id):null;
  if(extra){
   const [slug,moves,reviewedSources]=extra;
   const sourceURLs=reviewedSources?[...reviewedSources]:['https://pikammo.fr/Pokemmo/en/pokedex/'+slug,'https://mmobreeder.com/pokemon/'+slug];
   if(id===286)sourceURLs.push('https://forums.pokemmo.com/index.php?%2Ftopic%2F190473-making-a-overworld-team-with-100k-pokeyen-guide-for-new-players%2F=&comment=2184330&do=findComment');
   if(id===503)sourceURLs.push('https://forums.pokemmo.com/index.php?%2Ftopic%2F157054-pokemmo-tutor-moves-listing-and-requirements-2nd-edition%2F=');
   const patchMoves=includeReviewedAdditions?reviewedLny2026Machines.get(id)||[]:[];
   if(patchMoves.length)sourceURLs.push(reviewedLny2026MachineSource);
   const breeding=includeReviewedAdditions?reviewedBreedingMoves.get(id):null;
   if(breeding)sourceURLs.push('https://mmobreeder.com/pokemon/'+breeding[0]);
   return {kind:'public',selectedMethods:true,sourceURLs:[...new Set([...(ref?.sourceURLs||[]),...sourceURLs])],
    rows:[...(ref?.rows||[]),...[...moves,...patchMoves,...(breeding?.[1]||[])].map(([method,name,type,category,power,accuracy,pp])=>
     ({level:null,name,type,category,power,accuracy,pp,method,known:true,publicReference:true}))]};
  }
  const review=includeSelectedMethods?nonLevelReviewNotes.get(id):null;
  if(ref&&review){
   const [status,note,sourceURLs=[],documentedTMs]=review;
   return {kind:'public',...ref,nonLevelReview:{status,note,...(documentedTMs?{documentedTMs:[...documentedTMs]}:{})},sourceURLs:[...new Set([...ref.sourceURLs,...sourceURLs])]};
  }
  return ref?{kind:'public',...ref}:{kind:'unavailable',sourceURLs:[],rows:[]};
 }
function genderPercentages(code){
 const female={0:0,31:12.5,63:25,127:50,191:75,254:100};
 if(!Number.isInteger(code))return null;
 if(code===255)return {male:null,female:null,genderless:true};
 return Object.hasOwn(female,code)?{male:100-female[code],female:female[code],genderless:false}:null;
 }
 function genderLabel(code){const q=genderPercentages(code);return !q?null:q.genderless?'Genderless':q.male+'% male / '+q.female+'% female'}
 function genderProfile(code){
  // Use only recognized integer codes; absence is not genderless.
  if(!Number.isInteger(code))return {known:false,label:null,symbols:''};
  const label=genderLabel(code);
  if(!label)return {known:false,label:null,symbols:''};
  return {known:true,label,symbols:code===255?'':code===0?'♂':code===254?'♀':'♂ ♀'};
 }
 const abilityList=x=>Array.isArray(x)?x:[];
 const abilityText=x=>typeof x==='string'?x.trim():'';
 const abilityKey=x=>abilityText(x).normalize('NFKC').toLowerCase().replace(/\s+/g,' ');
 const abilitySources={
  release:'https://forums.pokemmo.com/index.php?/topic/150494-changelog-15102022-pokemmos-10th-anniversary-part-3/',
  breeding:'https://forums.pokemmo.com/index.php?/topic/161120-breeding-guide-for-hidden-ability-ha-shiny-ot/',
  items:'https://forums.pokemmo.com/index.php?/topic/111967-pokemmo-item-dex-2nd-edition/&do=findComment&comment=1734808'
 };
 function abilityRows(p){
  const by=new Map();
  for(const a of abilityList(p?.abilities)){
   const name=abilityText(a?.name??a),key=abilityKey(name);
   if(!key||name.length>100||/[\x00-\x1f\x7f]/.test(name))continue;
   const slot=a?.is_hidden===true?'hidden':a?.is_hidden===false?'ordinary':'unknown',abilityId=Number.isSafeInteger(a?.id)&&a.id>0?a.id:null;
   if(!by.has(key))by.set(key,{name,key,slot,abilityId,identityConflict:false});
   else {const prior=by.get(key);if(prior.slot!==slot)prior.slot='unknown';if(prior.abilityId!==null&&abilityId!==null&&prior.abilityId!==abilityId)prior.identityConflict=true;prior.abilityId??=abilityId;}
  }
  return [...by.values()];
 }
 function abilityEncounters(p){
  const by=new Map();
  for(const l of abilityList(p?.locations)){
   const area=abilityText(l?.location_name_full)||abilityText(l?.location_name);if(!area)continue;
   const min=l.min_level,max=l.max_level;
   const slot={region:abilityText(l.region_name)||null,area,method:abilityText(l.type)||null,season:abilityText(l.season)||null,
    levels:Number.isSafeInteger(min)&&Number.isSafeInteger(max)&&min>0&&max>=min?[min,max]:null,
    horde:l.is_horde_5x===true?5:l.is_horde_3x===true?3:null,
    rarities:[['Morning',abilityText(l.rarity_morning)],['Day',abilityText(l.rarity_day)],['Night',abilityText(l.rarity_night)]].filter(x=>x[1])};
   by.set(JSON.stringify(slot),slot);
  }
  return [...by.values()];
 }
 function abilityLookup(index,id,name){
  const target=index?.sp?.get(id),selected=abilityRows(target).find(a=>a.key===abilityKey(name));if(!selected||selected.identityConflict)return null;
  const line=family(id,index),sameLine=new Set(line.nodes.map(x=>x.id)),carriers=[];
  for(const p of index.sp.values()){
   const row=abilityRows(p).find(a=>a.key===selected.key);if(!row||row.identityConflict||selected.abilityId!==null&&row.abilityId!==null&&selected.abilityId!==row.abilityId)continue;
   const encounters=abilityEncounters(p);
   carriers.push({id:p.id,name:p.name,slot:row.slot,match:selected.abilityId!==null&&row.abilityId!==null?'id-and-name':'name-only',sameLine:sameLine.has(p.id),encounters,obtainable:p.obtainable===true});
  }
  carriers.sort((a,b)=>Number(b.id===id)-Number(a.id===id)||Number(b.sameLine)-Number(a.sameLine)||Number(b.encounters.length>0)-Number(a.encounters.length>0)||a.name.localeCompare(b.name)||a.id-b.id);
  const hasMultiple=abilityRows(target).filter(x=>x.slot==='ordinary').length>=2;
  const parentsOf=new Set(line.edges.filter(e=>sameLine.has(e.from)&&sameLine.has(e.to)).map(e=>e.to));
  const earlier=line.nodes.filter(p=>p.id!==id&&!parentsOf.has(p.id)).map(p=>({id:p.id,name:p.name}));
  return {target:{id,name:target.name},ability:selected,carriers,hasMultiple,earlier,eggGroups:[...new Set(abilityList(target.egg_groups).map(abilityText).filter(Boolean))],
   // A species reference is not a current encounter result, parent preview, or hidden unlock.
   guaranteesAbility:false,certifiesPair:false,sources:abilitySources};
 }
return {types,match,defense,family,summary,moveDetails,reviewedLearnset,selectLearnset,currentLearnset,genderLabel,genderProfile,genderPercentages,abilityRows,abilityEncounters,abilityLookup};
})(typeof module!=='undefined'&&module.exports?require('./v5-dex-levelup-data.js'):globalThis.V5DexLevelupData,typeof module!=='undefined'&&module.exports?require('./v5-dex-selected-moves-data.js'):globalThis.V5DexSelectedMovesData);
if(typeof module!=='undefined'&&module.exports)module.exports=V5DexDetail;
