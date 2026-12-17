/* PokeMMO 17-type matchup math and export summary helpers. */
const V5DexDetail=(function dex(){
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
  return {name:entry.name||move?.name||'#'+entry.id,method:entry.type??'Unknown',level:entry.level??null,type:move?.type??null,
   power:move?.base_power??null,pp:move?.base_pp??null,accuracy:move?.base_accuracy??null,category,known:!!move};
 }
 // Small public reference for the reviewed prototype species only. Never blend a
 // public ladder (or its move metadata) into an imported species learnset.
 const reviewedMoveSources=Object.freeze([
  'https://pikammo.fr/Pokemmo/en/pokedex/bulbasaur','https://mmobreeder.com/pokemon/bulbasaur'
 ]);
 const bulbasaur=[
  [1,'Growl','NORMAL','Status',null,100,40],[1,'Tackle','NORMAL','Physical',40,100,35],
  [3,'Growl','NORMAL','Status',null,100,40],[3,'Vine Whip','GRASS','Physical',45,100,25],
  [6,'Growth','NORMAL','Status',null,null,20],[9,'Leech Seed','GRASS','Status',null,90,10],
  [12,'Razor Leaf','GRASS','Physical',55,95,25],[14,'Poison Powder','POISON','Status',null,75,35],
  [14,'Sleep Powder','GRASS','Status',null,75,15],[18,'Seed Bomb','GRASS','Physical',80,100,15],
  [18,'Take Down','NORMAL','Physical',90,85,20],[24,'Sweet Scent','NORMAL','Status',null,100,20],
  [27,'Synthesis','GRASS','Status',null,null,5],[30,'Magical Leaf','GRASS','Special',60,null,20],
  [30,'Worry Seed','GRASS','Status',null,100,10],[32,'Double-Edge','NORMAL','Physical',120,100,15],
  [33,'Power Whip','GRASS','Physical',120,85,10],[36,'Solar Beam','GRASS','Special',120,100,10],
  [40,'Amnesia','PSYCHIC','Status',null,null,20],[42,'Sludge Wave','POISON','Special',95,100,10]
 ];
 const breloomSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/breloom','https://mmobreeder.com/pokemon/breloom']);
 const breloom=[
  [1,'Absorb','GRASS','Special',20,100,25],[1,'Growth','NORMAL','Status',null,null,20],
  [1,'Leech Seed','GRASS','Status',null,90,10],[1,'Mach Punch','FIGHTING','Physical',40,100,30],
  [1,'Poison Powder','POISON','Status',null,75,35],[1,'Stun Spore','GRASS','Status',null,75,30],
  [1,'Tackle','NORMAL','Physical',40,100,35],[1,'Toxic','POISON','Status',null,90,10],
  [5,'Stun Spore','GRASS','Status',null,75,30],[8,'Leech Seed','GRASS','Status',null,90,10],
  [12,'Mega Drain','GRASS','Special',40,100,15],[15,'Headbutt','NORMAL','Physical',70,100,15],
  [19,'Feint','NORMAL','Physical',30,100,10],[22,'Counter','FIGHTING','Physical',null,100,20],
  [23,'Mach Punch','FIGHTING','Physical',40,100,30],[28,'Force Palm','FIGHTING','Physical',60,100,10],
  [33,'Mind Reader','NORMAL','Status',null,null,5],[33,'Worry Seed','GRASS','Status',null,100,10],
  [39,'Brick Break','FIGHTING','Physical',75,100,15],[39,'Drain Punch','FIGHTING','Physical',75,100,10],
  [39,'Sky Uppercut','FIGHTING','Physical',85,90,15],[44,'Seed Bomb','GRASS','Physical',80,100,15],
  [50,'Dynamic Punch','FIGHTING','Physical',100,50,5],[55,'Focus Punch','FIGHTING','Physical',150,100,20]
 ];
 const ivysaurSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/ivysaur','https://mmobreeder.com/pokemon/ivysaur']);
 const ivysaur=[
  [1,"Growl","NORMAL","Status",null,100,40],
  [1,"Growth","NORMAL","Status",null,null,20],
  [1,"Leech Seed","GRASS","Status",null,90,10],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Vine Whip","GRASS","Physical",45,100,25],
  [3,"Growl","NORMAL","Status",null,100,40],
  [3,"Vine Whip","GRASS","Physical",45,100,25],
  [6,"Growth","NORMAL","Status",null,null,20],
  [9,"Leech Seed","GRASS","Status",null,90,10],
  [12,"Razor Leaf","GRASS","Physical",55,95,25],
  [14,"Poison Powder","POISON","Status",null,75,35],
  [14,"Sleep Powder","GRASS","Status",null,75,15],
  [20,"Seed Bomb","GRASS","Physical",80,100,15],
  [22,"Take Down","NORMAL","Physical",90,85,20],
  [30,"Magical Leaf","GRASS","Special",60,null,20],
  [30,"Sweet Scent","NORMAL","Status",null,100,20],
  [35,"Synthesis","GRASS","Status",null,null,5],
  [40,"Amnesia","PSYCHIC","Status",null,null,20],
  [40,"Worry Seed","GRASS","Status",null,100,10],
  [42,"Sludge Wave","POISON","Special",95,100,10],
  [45,"Double-Edge","NORMAL","Physical",120,100,15],
  [45,"Power Whip","GRASS","Physical",120,85,10],
  [50,"Solar Beam","GRASS","Special",120,100,10]
 ];
 const venusaurSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/venusaur','https://mmobreeder.com/pokemon/venusaur']);
 const venusaur=[
  [1,"Amnesia","PSYCHIC","Status",null,null,20],
  [1,"Growl","NORMAL","Status",null,100,40],
  [1,"Growth","NORMAL","Status",null,null,20],
  [1,"Leech Seed","GRASS","Status",null,90,10],
  [1,"Petal Dance","GRASS","Special",120,100,10],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Vine Whip","GRASS","Physical",45,100,25],
  [3,"Growl","NORMAL","Status",null,100,40],
  [3,"Vine Whip","GRASS","Physical",45,100,25],
  [6,"Growth","NORMAL","Status",null,null,20],
  [9,"Leech Seed","GRASS","Status",null,90,10],
  [12,"Razor Leaf","GRASS","Physical",55,95,25],
  [14,"Poison Powder","POISON","Status",null,75,35],
  [14,"Sleep Powder","GRASS","Status",null,75,15],
  [20,"Seed Bomb","GRASS","Physical",80,100,15],
  [22,"Take Down","NORMAL","Physical",90,85,20],
  [30,"Magical Leaf","GRASS","Special",60,null,20],
  [30,"Sweet Scent","NORMAL","Status",null,100,20],
  [32,"Petal Dance","GRASS","Special",120,100,10],
  [35,"Synthesis","GRASS","Status",null,null,5],
  [42,"Sludge Wave","POISON","Special",95,100,10],
  [44,"Worry Seed","GRASS","Status",null,100,10],
  [45,"Double-Edge","NORMAL","Physical",120,100,15],
  [55,"Solar Beam","GRASS","Special",120,100,10]
 ];
 const shroomishSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/shroomish','https://mmobreeder.com/pokemon/shroomish']);
 const shroomish=[
  [1,"Absorb","GRASS","Special",20,100,25],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [5,"Stun Spore","GRASS","Status",null,75,30],
  [8,"Leech Seed","GRASS","Status",null,90,10],
  [12,"Mega Drain","GRASS","Special",40,100,15],
  [15,"Headbutt","NORMAL","Physical",70,100,15],
  [19,"Poison Powder","POISON","Status",null,75,35],
  [22,"Worry Seed","GRASS","Status",null,100,10],
  [26,"Giga Drain","GRASS","Special",75,100,10],
  [29,"Growth","NORMAL","Status",null,null,20],
  [33,"Toxic","POISON","Status",null,90,10],
  [36,"Seed Bomb","GRASS","Physical",80,100,15],
  [40,"Spore","GRASS","Status",null,100,15]
 ];
 const oshawottSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/oshawott','https://mmobreeder.com/pokemon/oshawott']);
 const oshawott=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [5,"Tail Whip","NORMAL","Status",null,100,30],
  [7,"Water Gun","WATER","Special",40,100,25],
  [11,"Soak","WATER","Status",null,100,20],
  [11,"Water Sport","WATER","Status",null,null,15],
  [13,"Focus Energy","NORMAL","Status",null,null,30],
  [17,"Razor Shell","WATER","Physical",75,95,10],
  [19,"Fury Cutter","BUG","Physical",40,95,20],
  [23,"Water Pulse","WATER","Special",60,100,20],
  [25,"Aerial Ace","FLYING","Physical",60,null,20],
  [25,"Revenge","FIGHTING","Physical",60,100,10],
  [25,"Slash","NORMAL","Physical",70,100,20],
  [29,"Aqua Jet","WATER","Physical",40,100,20],
  [31,"Encore","NORMAL","Status",null,100,5],
  [35,"Aqua Tail","WATER","Physical",90,90,10],
  [37,"Retaliate","NORMAL","Physical",70,100,5],
  [41,"Swords Dance","NORMAL","Status",null,null,20],
  [43,"Hydro Pump","WATER","Special",110,80,5]
 ];
 const dewottSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/dewott','https://mmobreeder.com/pokemon/dewott']);
 const dewott=[
  [1,"Soak","WATER","Status",null,100,20],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Tail Whip","NORMAL","Status",null,100,30],
  [1,"Water Gun","WATER","Special",40,100,25],
  [1,"Water Sport","WATER","Status",null,null,15],
  [5,"Tail Whip","NORMAL","Status",null,100,30],
  [7,"Water Gun","WATER","Special",40,100,25],
  [11,"Water Sport","WATER","Status",null,null,15],
  [13,"Focus Energy","NORMAL","Status",null,null,30],
  [18,"Razor Shell","WATER","Physical",75,95,10],
  [21,"Fury Cutter","BUG","Physical",40,95,20],
  [25,"Slash","NORMAL","Physical",70,100,20],
  [26,"Water Pulse","WATER","Special",60,100,20],
  [29,"Aerial Ace","FLYING","Physical",60,null,20],
  [29,"Revenge","FIGHTING","Physical",60,100,10],
  [34,"Aqua Jet","WATER","Physical",40,100,20],
  [37,"Encore","NORMAL","Status",null,100,5],
  [42,"Aqua Tail","WATER","Physical",90,90,10],
  [45,"Retaliate","NORMAL","Physical",70,100,5],
  [50,"Swords Dance","NORMAL","Status",null,null,20],
  [53,"Hydro Pump","WATER","Special",110,80,5]
 ];
 const samurottSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/samurott','https://mmobreeder.com/pokemon/samurott']);
 const samurott=[
  [1,"Megahorn","BUG","Physical",120,85,10],
  [1,"Soak","WATER","Status",null,100,20],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Tail Whip","NORMAL","Status",null,100,30],
  [1,"Water Gun","WATER","Special",40,100,25],
  [1,"Water Sport","WATER","Status",null,null,15],
  [5,"Tail Whip","NORMAL","Status",null,100,30],
  [7,"Water Gun","WATER","Special",40,100,25],
  [11,"Water Sport","WATER","Status",null,null,15],
  [13,"Focus Energy","NORMAL","Status",null,null,30],
  [18,"Razor Shell","WATER","Physical",75,95,10],
  [21,"Fury Cutter","BUG","Physical",40,95,20],
  [25,"Water Pulse","WATER","Special",60,100,20],
  [29,"Aerial Ace","FLYING","Physical",60,null,20],
  [29,"Revenge","FIGHTING","Physical",60,100,10],
  [34,"Aqua Jet","WATER","Physical",40,100,20],
  [36,"Slash","NORMAL","Physical",70,100,20],
  [39,"Encore","NORMAL","Status",null,100,5],
  [46,"Aqua Tail","WATER","Physical",90,90,10],
  [51,"Retaliate","NORMAL","Physical",70,100,5],
  [58,"Swords Dance","NORMAL","Status",null,null,20],
  [63,"Hydro Pump","WATER","Special",110,80,5]
 ];
 function reviewedLearnset(id){
  const pair=id===1?[reviewedMoveSources,bulbasaur]:id===2?[ivysaurSources,ivysaur]:id===3?[venusaurSources,venusaur]:id===285?[shroomishSources,shroomish]:id===286?[breloomSources,breloom]:id===501?[oshawottSources,oshawott]:id===502?[dewottSources,dewott]:id===503?[samurottSources,samurott]:null;
  if(!pair)return null;
  const [sourceURLs,list]=pair;
  return {sourceURLs,rows:list.map(([level,name,type,category,power,accuracy,pp])=>
   ({level,name,type,category,power,accuracy,pp,method:'level',known:true,publicReference:true}))};
 }
 // A deliberately partial set of cross-checked non-level methods, not a full compatibility export.
 const utilityTutorRows=[
  ['TUTOR','Snore','NORMAL','Special',50,100,15],
  ['TUTOR','Synthesis','GRASS','Status',null,null,5],
  ['TUTOR','Worry Seed','GRASS','Status',null,100,10]
 ];
 const utilitySubstitute=['MACHINE','Substitute','NORMAL','Status',null,null,10];
 const reviewedExtraMoves=new Map([
  [46,['paras',[
   ["MACHINE","Substitute","NORMAL","Status",null,null,10],
   ["MACHINE","Rock Smash","FIGHTING","Physical",40,100,15],
   ["EGG","Leech Seed","GRASS","Status",null,90,10],
   ["EGG","Wide Guard","ROCK","Status",null,null,10],
   ["EGG","Pursuit","DARK","Physical",40,100,20],
   ["TUTOR","After You","NORMAL","Status",null,null,15],
   ["TUTOR","Synthesis","GRASS","Status",null,null,5],
   ["TUTOR","Worry Seed","GRASS","Status",null,100,10]
  ]]],
  [47,['parasect',[
   ["MACHINE","Substitute","NORMAL","Status",null,null,10],
   ["MACHINE","Rock Smash","FIGHTING","Physical",40,100,15],
   ["TUTOR","After You","NORMAL","Status",null,null,15],
   ["TUTOR","Synthesis","GRASS","Status",null,null,5],
   ["TUTOR","Worry Seed","GRASS","Status",null,100,10]
  ]]],
  [54,['psyduck',[
   ["MACHINE","Surf","WATER","Special",90,100,15],
   ["MACHINE","Waterfall","WATER","Physical",80,100,15],
   ["MACHINE","Scald","WATER","Special",80,100,15],
   ["EGG","Simple Beam","NORMAL","Status",null,100,15],
   ["EGG","Yawn","NORMAL","Status",null,null,10],
   ["TUTOR","Hypnosis","PSYCHIC","Status",null,60,20],
   ["TUTOR","Signal Beam","BUG","Special",75,100,15],
   ["TUTOR","Aqua Tail","WATER","Physical",90,90,10]
  ]]],
  [55,['golduck',[
   ["MACHINE","Surf","WATER","Special",90,100,15],
   ["MACHINE","Waterfall","WATER","Physical",80,100,15],
   ["MACHINE","Scald","WATER","Special",80,100,15],
   ["MACHINE","Substitute","NORMAL","Status",null,null,10],
   ["TUTOR","Hypnosis","PSYCHIC","Status",null,60,20],
   ["TUTOR","Signal Beam","BUG","Special",75,100,15],
   ["TUTOR","Aqua Tail","WATER","Physical",90,90,10]
  ]]],
  [553,['krookodile',[
   ["MACHINE","Rock Slide","ROCK","Physical",75,90,10],
   ["MACHINE","Rock Smash","FIGHTING","Physical",40,100,15],
   ["MACHINE","Strength","NORMAL","Physical",80,100,15],
   ["TUTOR","Aqua Tail","WATER","Physical",90,90,10],
   ["TUTOR","Block","NORMAL","Status",null,null,5],
   ["TUTOR","Snore","NORMAL","Special",50,100,15]
  ]]],
  [580,['ducklett',[
   ["MACHINE","Fly","FLYING","Physical",90,95,15],
   ["MACHINE","Surf","WATER","Special",90,100,15],
   ["MACHINE","Roost","FLYING","Status",null,null,5],
   ["MACHINE","Scald","WATER","Special",80,100,15],
   ["EGG","Aqua Jet","WATER","Physical",40,100,20],
   ["TUTOR","Snore","NORMAL","Special",50,100,15]
  ]]],
  [581,['swanna',[
   ["MACHINE","Fly","FLYING","Physical",90,95,15],
   ["MACHINE","Surf","WATER","Special",90,100,15],
   ["MACHINE","Roost","FLYING","Status",null,null,5],
   ["MACHINE","Scald","WATER","Special",80,100,15],
   ["TUTOR","Snore","NORMAL","Special",50,100,15]
  ]]],
  [279,['pelipper',[
   ["MACHINE","Surf","WATER","Special",90,100,15],
   ["MACHINE","Roost","FLYING","Status",null,null,5],
   ["MACHINE","Scald","WATER","Special",80,100,15],
   ["MACHINE","Waterfall","WATER","Physical",80,100,15],
   ["TUTOR","Twister","DRAGON","Special",40,100,20],
   ["TUTOR","Snore","NORMAL","Special",50,100,15]
  ]]],
  [264,['linoone',[
   ["MACHINE","Rock Smash","FIGHTING","Physical",40,100,15],
   ["MACHINE","Strength","NORMAL","Physical",80,100,15],
   ["MACHINE","Surf","WATER","Special",90,100,15],
   ["MACHINE","Substitute","NORMAL","Status",null,null,10],
   ["TUTOR","Covet","NORMAL","Physical",60,100,25],
   ["TUTOR","Defense Curl","NORMAL","Status",null,null,40],
   ["TUTOR","Last Resort","NORMAL","Physical",140,100,5]
  ]]],
  [530,['excadrill',[
   ["MACHINE","Rock Slide","ROCK","Physical",75,90,10],
   ["MACHINE","Rock Smash","FIGHTING","Physical",40,100,15],
   ["MACHINE","Strength","NORMAL","Physical",80,100,15],
   ["MACHINE","Substitute","NORMAL","Status",null,null,10],
   ["TUTOR","Magnet Rise","ELECTRIC","Status",null,null,10],
   ["TUTOR","Snore","NORMAL","Special",50,100,15]
  ]]],
  [285,['shroomish',[utilitySubstitute,['EGG','Wake-Up Slap','FIGHTING','Physical',70,100,10],...utilityTutorRows]]],
  [286,['breloom',[
   ['MACHINE','False Swipe','NORMAL','Physical',40,100,40],utilitySubstitute,
   ['MACHINE','Thunder Punch','ELECTRIC','Physical',75,100,15],...utilityTutorRows,
   ['PREVO','Spore','GRASS','Status',null,100,15],['PREVO','Giga Drain','GRASS','Special',75,100,10]
  ]]],
  [503,['samurott',[
   ['MACHINE','Waterfall','WATER','Physical',80,100,15],
   ['MACHINE','Whirlpool','WATER','Special',35,85,15],
   ['MACHINE','X-Scissor','BUG','Physical',80,100,15],
   ['TUTOR','Aqua Tail','WATER','Physical',90,90,10],
   ['TUTOR','Block','NORMAL','Status',null,null,5],
   ['TUTOR','Covet','NORMAL','Physical',60,100,25],
   ['TUTOR','Hydro Cannon','WATER','Special',150,90,5],
   utilityTutorRows[0],['TUTOR','Water Pledge','WATER','Special',80,100,10]
  ]]]
 ]);
 function selectLearnset(id,imported,catalog,{includeSelectedMethods=false}={}){
  if(Array.isArray(imported))return {kind:'imported',sourceURLs:[],rows:imported.map(m=>moveDetails(m,catalog.get(m.id)))};
  const ref=reviewedLearnset(id),extra=includeSelectedMethods?reviewedExtraMoves.get(id):null;
  if(extra){
   const [slug,moves]=extra;
   const sourceURLs=['https://pikammo.fr/Pokemmo/en/pokedex/'+slug,'https://mmobreeder.com/pokemon/'+slug];
   if(id===286)sourceURLs.push('https://forums.pokemmo.com/index.php?%2Ftopic%2F190473-making-a-overworld-team-with-100k-pokeyen-guide-for-new-players%2F=&comment=2184330&do=findComment');
   if(id===503)sourceURLs.push('https://forums.pokemmo.com/index.php?%2Ftopic%2F157054-pokemmo-tutor-moves-listing-and-requirements-2nd-edition%2F=');
   return {kind:'public',selectedMethods:true,sourceURLs:[...new Set([...(ref?.sourceURLs||[]),...sourceURLs])],
    rows:[...(ref?.rows||[]),...moves.map(([method,name,type,category,power,accuracy,pp])=>
     ({level:null,name,type,category,power,accuracy,pp,method,known:true,publicReference:true}))]};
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
return {types,match,defense,family,summary,moveDetails,reviewedLearnset,selectLearnset,genderLabel,genderProfile,genderPercentages,abilityRows,abilityEncounters,abilityLookup};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5DexDetail;
