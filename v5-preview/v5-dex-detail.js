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
 const charmanderSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/charmander','https://mmobreeder.com/pokemon/charmander']);
 const charmander=[
  [1,"Scratch","NORMAL","Physical",40,100,35],
  [1,"Growl","NORMAL","Status",null,100,40],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [4,"Ember","FIRE","Special",40,100,25],
  [8,"Smokescreen","NORMAL","Status",null,100,20],
  [12,"Dragon Breath","DRAGON","Special",60,100,20],
  [13,"Metal Claw","STEEL","Physical",50,95,35],
  [15,"Leer","NORMAL","Status",null,100,30],
  [17,"Fire Fang","FIRE","Physical",65,95,15],
  [18,"Fury Swipes","NORMAL","Physical",18,80,15],
  [20,"Slash","NORMAL","Physical",70,100,20],
  [20,"Fire Spin","FIRE","Special",35,85,15],
  [22,"Rage","NORMAL","Physical",20,100,20],
  [22,"Dragon Rage","DRAGON","Special",null,100,10],
  [24,"Flamethrower","FIRE","Special",90,100,15],
  [28,"Flame Burst","FIRE","Special",70,100,15],
  [28,"Scary Face","NORMAL","Status",null,100,10],
  [36,"Inferno","FIRE","Special",100,50,5],
  [40,"Flare Blitz","FIRE","Physical",120,100,15],
  [42,"Dragon Rush","DRAGON","Physical",100,75,10]
 ];
 const charmeleonSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/charmeleon','https://mmobreeder.com/pokemon/charmeleon']);
 const charmeleon=[
  [1,"Scratch","NORMAL","Physical",40,100,35],
  [1,"Growl","NORMAL","Status",null,100,40],
  [1,"Ember","FIRE","Special",40,100,25],
  [1,"Smokescreen","NORMAL","Status",null,100,20],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [4,"Ember","FIRE","Special",40,100,25],
  [8,"Smokescreen","NORMAL","Status",null,100,20],
  [12,"Dragon Breath","DRAGON","Special",60,100,20],
  [13,"Metal Claw","STEEL","Physical",50,95,35],
  [15,"Leer","NORMAL","Status",null,100,30],
  [17,"Fire Fang","FIRE","Physical",65,95,15],
  [20,"Fury Swipes","NORMAL","Physical",18,80,15],
  [20,"Fire Spin","FIRE","Special",35,85,15],
  [24,"Rage","NORMAL","Physical",20,100,20],
  [24,"Slash","NORMAL","Physical",70,100,20],
  [26,"Dragon Rage","DRAGON","Special",null,100,10],
  [30,"Flamethrower","FIRE","Special",90,100,15],
  [32,"Flame Burst","FIRE","Special",70,100,15],
  [37,"Scary Face","NORMAL","Status",null,100,10],
  [42,"Dragon Rush","DRAGON","Physical",100,75,10],
  [48,"Inferno","FIRE","Special",100,50,5],
  [54,"Flare Blitz","FIRE","Physical",120,100,15]
 ];
 const charizardSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/charizard','https://mmobreeder.com/pokemon/charizard']);
 const charizard=[
  [1,"Scratch","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Growl","NORMAL","Status",null,100,40],
  [1,"Ember","FIRE","Special",40,100,25],
  [1,"Smokescreen","NORMAL","Status",null,100,20],
  [1,"Metal Claw","STEEL","Physical",50,95,35],
  [1,"Heat Wave","FIRE","Special",95,90,10],
  [1,"Dragon Claw","DRAGON","Physical",80,100,15],
  [1,"Flare Blitz","FIRE","Physical",120,100,15],
  [1,"Air Slash","FLYING","Special",75,95,15],
  [1,"Shadow Claw","GHOST","Physical",70,100,15],
  [1,"Wing Attack","FLYING","Physical",60,100,35],
  [1,"Counter","FIGHTING","Physical",null,100,20],
  [1,"Crunch","DARK","Physical",80,100,15],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [4,"Ember","FIRE","Special",40,100,25],
  [8,"Smokescreen","NORMAL","Status",null,100,20],
  [12,"Dragon Breath","DRAGON","Special",60,100,20],
  [13,"Metal Claw","STEEL","Physical",50,95,35],
  [15,"Leer","NORMAL","Status",null,100,30],
  [17,"Fire Fang","FIRE","Physical",65,95,15],
  [20,"Rage","NORMAL","Physical",20,100,20],
  [20,"Fury Swipes","NORMAL","Physical",18,80,15],
  [20,"Fire Spin","FIRE","Special",35,85,15],
  [24,"Slash","NORMAL","Physical",70,100,20],
  [26,"Dragon Rage","DRAGON","Special",null,100,10],
  [30,"Flamethrower","FIRE","Special",90,100,15],
  [32,"Flame Burst","FIRE","Special",70,100,15],
  [36,"Wing Attack","FLYING","Physical",60,100,35],
  [39,"Scary Face","NORMAL","Status",null,100,10],
  [42,"Dragon Rush","DRAGON","Physical",100,75,10],
  [54,"Inferno","FIRE","Special",100,50,5],
  [54,"Flare Blitz","FIRE","Physical",120,100,15],
  [71,"Heat Wave","FIRE","Special",95,90,10]
 ];
 const pikachuSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/pikachu','https://mmobreeder.com/pokemon/pikachu']);
 const pikachu=[
  [1,"Nasty Plot","DARK","Status",null,null,20],
  [1,"Tail Whip","NORMAL","Status",null,100,30],
  [1,"Growl","NORMAL","Status",null,100,40],
  [1,"Quick Attack","NORMAL","Physical",40,100,30],
  [1,"Sweet Kiss","NORMAL","Status",null,75,10],
  [1,"Charm","NORMAL","Status",null,100,20],
  [1,"Thunder Shock","ELECTRIC","Special",40,100,30],
  [4,"Thunder Wave","ELECTRIC","Status",null,90,20],
  [5,"Growl","NORMAL","Status",null,100,40],
  [6,"Quick Attack","NORMAL","Physical",40,100,30],
  [8,"Double Team","NORMAL","Status",null,null,15],
  [9,"Double Kick","FIGHTING","Physical",30,100,30],
  [12,"Electro Ball","ELECTRIC","Special",null,100,10],
  [16,"Feint","NORMAL","Physical",30,100,10],
  [16,"Spark","ELECTRIC","Physical",65,100,20],
  [18,"Light Screen","PSYCHIC","Status",null,null,30],
  [21,"Thunderbolt","ELECTRIC","Special",90,100,15],
  [24,"Agility","PSYCHIC","Status",null,null,30],
  [24,"Slam","NORMAL","Physical",80,75,20],
  [26,"Swift","NORMAL","Special",60,null,20],
  [28,"Iron Tail","STEEL","Physical",100,75,15],
  [30,"Thunder","ELECTRIC","Special",110,70,10],
  [30,"Charge","ELECTRIC","Status",null,null,20],
  [32,"Discharge","ELECTRIC","Special",80,100,15],
  [50,"Wild Charge","ELECTRIC","Physical",90,100,15]
 ];
 const squirtleSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/squirtle','https://mmobreeder.com/pokemon/squirtle']);
 const squirtle=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Tail Whip","NORMAL","Status",null,100,30],
  [3,"Water Gun","WATER","Special",40,100,25],
  [4,"Tail Whip","NORMAL","Status",null,100,30],
  [6,"Withdraw","WATER","Status",null,null,40],
  [9,"Rapid Spin","NORMAL","Physical",50,100,40],
  [9,"Bubble","WATER","Special",40,100,30],
  [12,"Bite","DARK","Physical",60,100,25],
  [15,"Water Pulse","WATER","Special",60,100,20],
  [15,"Bubble Beam","WATER","Special",65,100,20],
  [18,"Protect","NORMAL","Status",null,null,10],
  [20,"Icy Wind","ICE","Special",55,95,15],
  [21,"Rain Dance","WATER","Status",null,null,5],
  [24,"Aqua Tail","WATER","Physical",90,90,10],
  [27,"Shell Smash","NORMAL","Status",null,null,15],
  [30,"Iron Defense","STEEL","Status",null,null,15],
  [30,"Aqua Ring","WATER","Status",null,null,20],
  [33,"Hydro Pump","WATER","Special",110,80,5],
  [35,"Aqua Jet","WATER","Physical",40,100,20],
  [36,"Headbutt","NORMAL","Physical",70,100,15],
  [36,"Skull Bash","NORMAL","Physical",130,100,10]
 ];
 const wartortleSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/wartortle','https://mmobreeder.com/pokemon/wartortle']);
 const wartortle=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Tail Whip","NORMAL","Status",null,100,30],
  [1,"Water Gun","WATER","Special",40,100,25],
  [1,"Withdraw","WATER","Status",null,null,40],
  [1,"Bubble","WATER","Special",40,100,30],
  [3,"Water Gun","WATER","Special",40,100,25],
  [4,"Tail Whip","NORMAL","Status",null,100,30],
  [9,"Rapid Spin","NORMAL","Physical",50,100,40],
  [9,"Bubble","WATER","Special",40,100,30],
  [10,"Withdraw","WATER","Status",null,null,40],
  [12,"Bite","DARK","Physical",60,100,25],
  [15,"Water Pulse","WATER","Special",60,100,20],
  [15,"Bubble Beam","WATER","Special",65,100,20],
  [20,"Protect","NORMAL","Status",null,null,10],
  [20,"Icy Wind","ICE","Special",55,95,15],
  [25,"Rain Dance","WATER","Status",null,null,5],
  [30,"Aqua Tail","WATER","Physical",90,90,10],
  [30,"Aqua Ring","WATER","Status",null,null,20],
  [35,"Shell Smash","NORMAL","Status",null,null,15],
  [35,"Aqua Jet","WATER","Physical",40,100,20],
  [40,"Iron Defense","STEEL","Status",null,null,15],
  [45,"Hydro Pump","WATER","Special",110,80,5],
  [46,"Headbutt","NORMAL","Physical",70,100,15],
  [50,"Skull Bash","NORMAL","Physical",130,100,10]
 ];
 const blastoiseSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/blastoise','https://mmobreeder.com/pokemon/blastoise']);
 const blastoise=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Tail Whip","NORMAL","Status",null,100,30],
  [1,"Water Gun","WATER","Special",40,100,25],
  [1,"Withdraw","WATER","Status",null,null,40],
  [1,"Flash Cannon","STEEL","Special",80,100,10],
  [1,"Fake Out","NORMAL","Physical",40,100,10],
  [1,"Aqua Jet","WATER","Physical",40,100,20],
  [1,"Bubble","WATER","Special",40,100,30],
  [3,"Water Gun","WATER","Special",40,100,25],
  [4,"Tail Whip","NORMAL","Status",null,100,30],
  [9,"Rapid Spin","NORMAL","Physical",50,100,40],
  [9,"Bubble","WATER","Special",40,100,30],
  [10,"Withdraw","WATER","Status",null,null,40],
  [12,"Bite","DARK","Physical",60,100,25],
  [15,"Water Pulse","WATER","Special",60,100,20],
  [15,"Bubble Beam","WATER","Special",65,100,20],
  [20,"Protect","NORMAL","Status",null,null,10],
  [20,"Icy Wind","ICE","Special",55,95,15],
  [25,"Rain Dance","WATER","Status",null,null,5],
  [30,"Aqua Tail","WATER","Physical",90,90,10],
  [30,"Aqua Ring","WATER","Status",null,null,20],
  [35,"Shell Smash","NORMAL","Status",null,null,15],
  [40,"Iron Defense","STEEL","Status",null,null,15],
  [49,"Hydro Pump","WATER","Special",110,80,5],
  [54,"Headbutt","NORMAL","Physical",70,100,15],
  [56,"Skull Bash","NORMAL","Physical",130,100,10]
 ];
 const snivySources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/snivy','https://mmobreeder.com/pokemon/snivy']);
 const snivy=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [4,"Leer","NORMAL","Status",null,100,30],
  [7,"Vine Whip","GRASS","Physical",45,100,25],
  [10,"Wrap","NORMAL","Physical",15,90,20],
  [13,"Growth","NORMAL","Status",null,null,20],
  [16,"Leaf Tornado","GRASS","Special",65,90,10],
  [16,"Magical Leaf","GRASS","Special",60,null,20],
  [19,"Leech Seed","GRASS","Status",null,90,10],
  [22,"Mega Drain","GRASS","Special",40,100,15],
  [25,"Slam","NORMAL","Physical",80,75,20],
  [28,"Leaf Blade","GRASS","Physical",90,100,15],
  [31,"Coil","POISON","Status",null,null,20],
  [34,"Giga Drain","GRASS","Special",75,100,10],
  [37,"Wring Out","NORMAL","Special",null,100,5],
  [37,"Gastro Acid","POISON","Status",null,100,10],
  [40,"Leaf Storm","GRASS","Special",130,90,5]
 ];
 const servineSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/servine','https://mmobreeder.com/pokemon/servine']);
 const servine=[
  [1,"Vine Whip","GRASS","Physical",45,100,25],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Wrap","NORMAL","Physical",15,90,20],
  [1,"Leer","NORMAL","Status",null,100,30],
  [4,"Leer","NORMAL","Status",null,100,30],
  [7,"Vine Whip","GRASS","Physical",45,100,25],
  [10,"Wrap","NORMAL","Physical",15,90,20],
  [13,"Growth","NORMAL","Status",null,null,20],
  [16,"Leaf Tornado","GRASS","Special",65,90,10],
  [16,"Magical Leaf","GRASS","Special",60,null,20],
  [20,"Leech Seed","GRASS","Status",null,90,10],
  [24,"Mega Drain","GRASS","Special",40,100,15],
  [28,"Slam","NORMAL","Physical",80,75,20],
  [32,"Leaf Blade","GRASS","Physical",90,100,15],
  [36,"Coil","POISON","Status",null,null,20],
  [40,"Giga Drain","GRASS","Special",75,100,10],
  [44,"Wring Out","NORMAL","Special",null,100,5],
  [44,"Gastro Acid","POISON","Status",null,100,10],
  [48,"Leaf Storm","GRASS","Special",130,90,5]
 ];
 const serperiorSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/serperior','https://mmobreeder.com/pokemon/serperior']);
 const serperior=[
  [1,"Vine Whip","GRASS","Physical",45,100,25],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Wrap","NORMAL","Physical",15,90,20],
  [1,"Leer","NORMAL","Status",null,100,30],
  [4,"Leer","NORMAL","Status",null,100,30],
  [7,"Vine Whip","GRASS","Physical",45,100,25],
  [10,"Wrap","NORMAL","Physical",15,90,20],
  [13,"Growth","NORMAL","Status",null,null,20],
  [16,"Leaf Tornado","GRASS","Special",65,90,10],
  [16,"Magical Leaf","GRASS","Special",60,null,20],
  [20,"Leech Seed","GRASS","Status",null,90,10],
  [24,"Mega Drain","GRASS","Special",40,100,15],
  [28,"Slam","NORMAL","Physical",80,75,20],
  [32,"Leaf Blade","GRASS","Physical",90,100,15],
  [38,"Coil","POISON","Status",null,null,20],
  [44,"Giga Drain","GRASS","Special",75,100,10],
  [50,"Wring Out","NORMAL","Special",null,100,5],
  [50,"Gastro Acid","POISON","Status",null,100,10],
  [56,"Leaf Storm","GRASS","Special",130,90,5]
 ];
 const tepigSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/tepig','https://mmobreeder.com/pokemon/tepig']);
 const tepig=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Tail Whip","NORMAL","Status",null,100,30],
  [3,"Tail Whip","NORMAL","Status",null,100,30],
  [6,"Ember","FIRE","Special",40,100,25],
  [9,"Odor Sleuth","NORMAL","Status",null,null,40],
  [9,"Endure","NORMAL","Status",null,null,10],
  [10,"Rollout","ROCK","Physical",30,90,20],
  [13,"Defense Curl","NORMAL","Status",null,null,40],
  [13,"Smokescreen","NORMAL","Status",null,100,20],
  [15,"Flame Charge","FIRE","Physical",50,100,20],
  [15,"Flame Wheel","FIRE","Physical",60,100,25],
  [19,"Smog","POISON","Special",30,70,20],
  [20,"Fire Spin","FIRE","Special",35,85,15],
  [24,"Focus Energy","NORMAL","Status",null,null,30],
  [25,"Take Down","NORMAL","Physical",90,85,20],
  [27,"Heat Crash","FIRE","Physical",null,100,10],
  [29,"Flamethrower","FIRE","Special",90,100,15],
  [31,"Assurance","DARK","Physical",60,100,10],
  [37,"Head Smash","ROCK","Physical",150,80,5],
  [39,"Roar","NORMAL","Status",null,null,20],
  [43,"Flare Blitz","FIRE","Physical",120,100,15]
 ];
 const pigniteSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/pignite','https://mmobreeder.com/pokemon/pignite']);
 const pignite=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Tail Whip","NORMAL","Status",null,100,30],
  [1,"Ember","FIRE","Special",40,100,25],
  [1,"Odor Sleuth","NORMAL","Status",null,null,40],
  [1,"Endure","NORMAL","Status",null,null,10],
  [3,"Tail Whip","NORMAL","Status",null,100,30],
  [6,"Ember","FIRE","Special",40,100,25],
  [9,"Odor Sleuth","NORMAL","Status",null,null,40],
  [10,"Rollout","ROCK","Physical",30,90,20],
  [13,"Defense Curl","NORMAL","Status",null,null,40],
  [13,"Smokescreen","NORMAL","Status",null,100,20],
  [15,"Flame Charge","FIRE","Physical",50,100,20],
  [15,"Flame Wheel","FIRE","Physical",60,100,25],
  [17,"Arm Thrust","FIGHTING","Physical",15,100,20],
  [20,"Smog","POISON","Special",30,70,20],
  [20,"Fire Spin","FIRE","Special",35,85,15],
  [24,"Focus Energy","NORMAL","Status",null,null,30],
  [28,"Take Down","NORMAL","Physical",90,85,20],
  [29,"Flamethrower","FIRE","Special",90,100,15],
  [31,"Heat Crash","FIRE","Physical",null,100,10],
  [36,"Assurance","DARK","Physical",60,100,10],
  [36,"Bulk Up","FIGHTING","Status",null,null,20],
  [44,"Head Smash","ROCK","Physical",150,80,5],
  [47,"Roar","NORMAL","Status",null,null,20],
  [50,"Flare Blitz","FIRE","Physical",120,100,15]
 ];
 const emboarSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/emboar','https://mmobreeder.com/pokemon/emboar']);
 const emboar=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Tail Whip","NORMAL","Status",null,100,30],
  [1,"Ember","FIRE","Special",40,100,25],
  [1,"Arm Thrust","FIGHTING","Physical",15,100,20],
  [1,"Odor Sleuth","NORMAL","Status",null,null,40],
  [1,"Hammer Arm","FIGHTING","Physical",100,90,10],
  [3,"Tail Whip","NORMAL","Status",null,100,30],
  [6,"Ember","FIRE","Special",40,100,25],
  [9,"Odor Sleuth","NORMAL","Status",null,null,40],
  [10,"Rollout","ROCK","Physical",30,90,20],
  [13,"Defense Curl","NORMAL","Status",null,null,40],
  [13,"Smokescreen","NORMAL","Status",null,100,20],
  [15,"Flame Charge","FIRE","Physical",50,100,20],
  [15,"Flame Wheel","FIRE","Physical",60,100,25],
  [20,"Smog","POISON","Special",30,70,20],
  [20,"Fire Spin","FIRE","Special",35,85,15],
  [24,"Focus Energy","NORMAL","Status",null,null,30],
  [28,"Take Down","NORMAL","Physical",90,85,20],
  [29,"Flamethrower","FIRE","Special",90,100,15],
  [31,"Heat Crash","FIRE","Physical",null,100,10],
  [36,"Bulk Up","FIGHTING","Status",null,null,20],
  [38,"Assurance","DARK","Physical",60,100,10],
  [45,"Close Combat","FIGHTING","Physical",120,100,5],
  [50,"Head Smash","ROCK","Physical",150,80,5],
  [50,"Flare Blitz","FIRE","Physical",120,100,15],
  [55,"Roar","NORMAL","Status",null,null,20]
 ];
 const patratSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/patrat','https://mmobreeder.com/pokemon/patrat']);
 const patrat=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [3,"Leer","NORMAL","Status",null,100,30],
  [6,"Bite","DARK","Physical",60,100,25],
  [8,"Bide","NORMAL","Physical",null,null,10],
  [11,"Detect","FIGHTING","Status",null,null,5],
  [13,"Sand Attack","GROUND","Status",null,100,15],
  [16,"Crunch","DARK","Physical",80,100,15],
  [18,"Hypnosis","PSYCHIC","Status",null,60,20],
  [21,"Super Fang","NORMAL","Physical",null,90,10],
  [23,"After You","NORMAL","Status",null,null,15],
  [26,"Focus Energy","NORMAL","Status",null,null,30],
  [28,"Work Up","NORMAL","Status",null,null,30],
  [31,"Hyper Fang","NORMAL","Physical",80,90,15],
  [33,"Nasty Plot","DARK","Status",null,null,20],
  [36,"Mean Look","NORMAL","Status",null,null,5],
  [38,"Baton Pass","NORMAL","Status",null,null,40],
  [41,"Slam","NORMAL","Physical",80,75,20]
 ];
 const watchogSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/watchog','https://mmobreeder.com/pokemon/watchog']);
 const watchog=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Bite","DARK","Physical",60,100,25],
  [1,"Low Kick","FIGHTING","Physical",null,100,20],
  [3,"Leer","NORMAL","Status",null,100,30],
  [6,"Bite","DARK","Physical",60,100,25],
  [8,"Bide","NORMAL","Physical",null,null,10],
  [11,"Detect","FIGHTING","Status",null,null,5],
  [13,"Sand Attack","GROUND","Status",null,100,15],
  [16,"Crunch","DARK","Physical",80,100,15],
  [18,"Hypnosis","PSYCHIC","Status",null,60,20],
  [20,"Confuse Ray","GHOST","Status",null,100,10],
  [21,"Super Fang","NORMAL","Physical",null,90,10],
  [25,"After You","NORMAL","Status",null,null,15],
  [26,"Focus Energy","NORMAL","Status",null,null,30],
  [28,"Work Up","NORMAL","Status",null,null,30],
  [32,"Psych Up","NORMAL","Status",null,null,10],
  [33,"Nasty Plot","DARK","Status",null,null,20],
  [36,"Hyper Fang","NORMAL","Physical",80,90,15],
  [40,"Iron Tail","STEEL","Physical",100,75,15],
  [43,"Mean Look","NORMAL","Status",null,null,5],
  [46,"Baton Pass","NORMAL","Status",null,null,40],
  [46,"Take Down","NORMAL","Physical",90,85,20],
  [50,"Slam","NORMAL","Physical",80,75,20],
  [50,"Double-Edge","NORMAL","Physical",120,100,15]
 ];
 const lillipupSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/lillipup','https://mmobreeder.com/pokemon/lillipup']);
 const lillipup=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [4,"Work Up","NORMAL","Status",null,null,30],
  [5,"Odor Sleuth","NORMAL","Status",null,null,40],
  [8,"Bite","DARK","Physical",60,100,25],
  [12,"Retaliate","NORMAL","Physical",70,100,5],
  [24,"Crunch","DARK","Physical",80,100,15],
  [28,"Take Down","NORMAL","Physical",90,85,20],
  [32,"Helping Hand","NORMAL","Status",null,null,20],
  [36,"Reversal","FIGHTING","Physical",null,100,15],
  [40,"Roar","NORMAL","Status",null,null,20],
  [44,"Last Resort","NORMAL","Physical",140,100,5],
  [48,"Giga Impact","NORMAL","Physical",150,90,5]
 ];
 const herdierSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/herdier','https://mmobreeder.com/pokemon/herdier']);
 const herdier=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Bite","DARK","Physical",60,100,25],
  [1,"Odor Sleuth","NORMAL","Status",null,null,40],
  [1,"Work Up","NORMAL","Status",null,null,30],
  [5,"Odor Sleuth","NORMAL","Status",null,null,40],
  [8,"Bite","DARK","Physical",60,100,25],
  [12,"Retaliate","NORMAL","Physical",70,100,5],
  [20,"Work Up","NORMAL","Status",null,null,30],
  [30,"Crunch","DARK","Physical",80,100,15],
  [36,"Take Down","NORMAL","Physical",90,85,20],
  [42,"Helping Hand","NORMAL","Status",null,null,20],
  [48,"Reversal","FIGHTING","Physical",null,100,15],
  [54,"Roar","NORMAL","Status",null,null,20],
  [60,"Last Resort","NORMAL","Physical",140,100,5],
  [66,"Giga Impact","NORMAL","Physical",150,90,5]
 ];
 const stoutlandSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/stoutland','https://mmobreeder.com/pokemon/stoutland']);
 const stoutland=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Bite","DARK","Physical",60,100,25],
  [1,"Odor Sleuth","NORMAL","Status",null,null,40],
  [1,"Thunder Fang","ELECTRIC","Physical",65,95,15],
  [1,"Ice Fang","ICE","Physical",65,95,15],
  [1,"Fire Fang","FIRE","Physical",65,95,15],
  [1,"Work Up","NORMAL","Status",null,null,30],
  [5,"Odor Sleuth","NORMAL","Status",null,null,40],
  [8,"Bite","DARK","Physical",60,100,25],
  [12,"Retaliate","NORMAL","Physical",70,100,5],
  [20,"Work Up","NORMAL","Status",null,null,30],
  [30,"Crunch","DARK","Physical",80,100,15],
  [38,"Take Down","NORMAL","Physical",90,85,20],
  [46,"Helping Hand","NORMAL","Status",null,null,20],
  [54,"Reversal","FIGHTING","Physical",null,100,15],
  [62,"Roar","NORMAL","Status",null,null,20],
  [70,"Last Resort","NORMAL","Physical",140,100,5],
  [78,"Giga Impact","NORMAL","Physical",150,90,5]
 ];
 const blitzleSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/blitzle','https://mmobreeder.com/pokemon/blitzle']);
 const blitzle=[
  [1,"Quick Attack","NORMAL","Physical",40,100,30],
  [4,"Tail Whip","NORMAL","Status",null,100,30],
  [8,"Charge","ELECTRIC","Status",null,null,20],
  [11,"Shock Wave","ELECTRIC","Special",60,null,20],
  [15,"Thunder Wave","ELECTRIC","Status",null,90,20],
  [18,"Flame Charge","FIRE","Physical",50,100,20],
  [22,"Pursuit","DARK","Physical",40,100,20],
  [22,"Spark","ELECTRIC","Physical",65,100,20],
  [25,"Stomp","NORMAL","Physical",65,100,20],
  [29,"Discharge","ELECTRIC","Special",80,100,15],
  [33,"Agility","PSYCHIC","Status",null,null,30],
  [35,"Wild Charge","ELECTRIC","Physical",90,100,15],
  [40,"Thrash","NORMAL","Physical",120,100,10]
 ];
 const zebstrikaSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/zebstrika','https://mmobreeder.com/pokemon/zebstrika']);
 const zebstrika=[
  [1,"Tail Whip","NORMAL","Status",null,100,30],
  [1,"Thunder Wave","ELECTRIC","Status",null,90,20],
  [1,"Quick Attack","NORMAL","Physical",40,100,30],
  [1,"Charge","ELECTRIC","Status",null,null,20],
  [4,"Tail Whip","NORMAL","Status",null,100,30],
  [8,"Charge","ELECTRIC","Status",null,null,20],
  [11,"Shock Wave","ELECTRIC","Special",60,null,20],
  [15,"Thunder Wave","ELECTRIC","Status",null,90,20],
  [18,"Flame Charge","FIRE","Physical",50,100,20],
  [22,"Pursuit","DARK","Physical",40,100,20],
  [25,"Spark","ELECTRIC","Physical",65,100,20],
  [31,"Stomp","NORMAL","Physical",65,100,20],
  [36,"Discharge","ELECTRIC","Special",80,100,15],
  [42,"Agility","PSYCHIC","Status",null,null,30],
  [47,"Wild Charge","ELECTRIC","Physical",90,100,15],
  [53,"Thrash","NORMAL","Physical",120,100,10]
 ];
 const roggenrolaSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/roggenrola','https://mmobreeder.com/pokemon/roggenrola']);
 const roggenrola=[
  [1,"Sand Attack","GROUND","Status",null,100,15],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [4,"Harden","NORMAL","Status",null,null,30],
  [7,"Sand Attack","GROUND","Status",null,100,15],
  [8,"Stealth Rock","ROCK","Status",null,null,20],
  [12,"Mud-Slap","GROUND","Special",20,100,10],
  [16,"Smack Down","ROCK","Physical",50,100,15],
  [20,"Iron Defense","STEEL","Status",null,null,15],
  [24,"Headbutt","NORMAL","Physical",70,100,15],
  [28,"Rock Slide","ROCK","Physical",75,90,10],
  [32,"Rock Blast","ROCK","Physical",25,90,10],
  [36,"Sandstorm","ROCK","Status",null,null,10],
  [40,"Stone Edge","ROCK","Physical",100,80,5],
  [44,"Explosion","NORMAL","Physical",250,100,5]
 ];
 const boldoreSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/boldore','https://mmobreeder.com/pokemon/boldore']);
 const boldore=[
  [1,"Sand Attack","GROUND","Status",null,100,15],
  [1,"Headbutt","NORMAL","Physical",70,100,15],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Harden","NORMAL","Status",null,null,30],
  [1,"Power Gem","ROCK","Special",80,100,20],
  [1,"Stealth Rock","ROCK","Status",null,null,20],
  [4,"Harden","NORMAL","Status",null,null,30],
  [7,"Sand Attack","GROUND","Status",null,100,15],
  [12,"Mud-Slap","GROUND","Special",20,100,10],
  [16,"Smack Down","ROCK","Physical",50,100,15],
  [20,"Iron Defense","STEEL","Status",null,null,15],
  [24,"Headbutt","NORMAL","Physical",70,100,15],
  [30,"Rock Slide","ROCK","Physical",75,90,10],
  [36,"Rock Blast","ROCK","Physical",25,90,10],
  [36,"Stealth Rock","ROCK","Status",null,null,20],
  [42,"Sandstorm","ROCK","Status",null,null,10],
  [48,"Stone Edge","ROCK","Physical",100,80,5],
  [54,"Explosion","NORMAL","Physical",250,100,5]
 ];
 const gigalithSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/gigalith','https://mmobreeder.com/pokemon/gigalith']);
 const gigalith=[
  [1,"Sand Attack","GROUND","Status",null,100,15],
  [1,"Headbutt","NORMAL","Physical",70,100,15],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Harden","NORMAL","Status",null,null,30],
  [1,"Power Gem","ROCK","Special",80,100,20],
  [1,"Stealth Rock","ROCK","Status",null,null,20],
  [4,"Harden","NORMAL","Status",null,null,30],
  [7,"Sand Attack","GROUND","Status",null,100,15],
  [12,"Mud-Slap","GROUND","Special",20,100,10],
  [16,"Smack Down","ROCK","Physical",50,100,15],
  [20,"Iron Defense","STEEL","Status",null,null,15],
  [24,"Headbutt","NORMAL","Physical",70,100,15],
  [25,"Power Gem","ROCK","Special",80,100,20],
  [30,"Rock Slide","ROCK","Physical",75,90,10],
  [36,"Rock Blast","ROCK","Physical",25,90,10],
  [36,"Stealth Rock","ROCK","Status",null,null,20],
  [42,"Sandstorm","ROCK","Status",null,null,10],
  [48,"Stone Edge","ROCK","Physical",100,80,5],
  [54,"Explosion","NORMAL","Physical",250,100,5]
 ];
 const drilburSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/drilbur','https://mmobreeder.com/pokemon/drilbur']);
 const drilbur=[
  [1,"Scratch","NORMAL","Physical",40,100,35],
  [1,"Mud-Slap","GROUND","Special",20,100,10],
  [1,"Rapid Spin","NORMAL","Physical",50,100,40],
  [1,"Mud Sport","GROUND","Status",null,null,15],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Mud Shot","GROUND","Special",55,95,15],
  [4,"Scratch","NORMAL","Physical",40,100,35],
  [5,"Rapid Spin","NORMAL","Physical",50,100,40],
  [7,"Metal Claw","STEEL","Physical",50,95,35],
  [8,"Mud-Slap","GROUND","Special",20,100,10],
  [8,"Hone Claws","DARK","Status",null,null,15],
  [12,"Fury Swipes","NORMAL","Physical",18,80,15],
  [13,"Sand Tomb","GROUND","Physical",35,85,15],
  [18,"Bulldoze","GROUND","Physical",60,100,20],
  [20,"Sandstorm","ROCK","Status",null,null,10],
  [24,"Crush Claw","NORMAL","Physical",75,95,10],
  [24,"Slash","NORMAL","Physical",70,100,20],
  [28,"Rock Slide","ROCK","Physical",75,90,10],
  [28,"Dig","GROUND","Physical",80,100,10],
  [36,"Swords Dance","NORMAL","Status",null,null,20],
  [40,"Drill Run","GROUND","Physical",80,95,10],
  [44,"Earthquake","GROUND","Physical",100,100,10],
  [48,"Fissure","GROUND","Physical",null,30,5]
 ];
 const excadrillSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/excadrill','https://mmobreeder.com/pokemon/excadrill']);
 const excadrill=[
  [1,"Scratch","NORMAL","Physical",40,100,35],
  [1,"Horn Drill","NORMAL","Physical",null,30,5],
  [1,"Mud-Slap","GROUND","Special",20,100,10],
  [1,"Rapid Spin","NORMAL","Physical",50,100,40],
  [1,"Mud Sport","GROUND","Status",null,null,15],
  [1,"Hone Claws","DARK","Status",null,null,15],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Mud Shot","GROUND","Special",55,95,15],
  [5,"Rapid Spin","NORMAL","Physical",50,100,40],
  [7,"Metal Claw","STEEL","Physical",50,95,35],
  [8,"Mud-Slap","GROUND","Special",20,100,10],
  [12,"Fury Swipes","NORMAL","Physical",18,80,15],
  [13,"Sand Tomb","GROUND","Physical",35,85,15],
  [16,"Rock Blast","ROCK","Physical",25,90,10],
  [18,"Bulldoze","GROUND","Physical",60,100,20],
  [20,"Sandstorm","ROCK","Status",null,null,10],
  [22,"Hone Claws","DARK","Status",null,null,15],
  [24,"Crush Claw","NORMAL","Physical",75,95,10],
  [24,"Slash","NORMAL","Physical",70,100,20],
  [26,"X-Scissor","BUG","Physical",80,100,15],
  [28,"Rock Slide","ROCK","Physical",75,90,10],
  [28,"Dig","GROUND","Physical",80,100,10],
  [31,"Horn Drill","NORMAL","Physical",null,30,5],
  [36,"Swords Dance","NORMAL","Status",null,null,20],
  [40,"Drill Run","GROUND","Physical",80,95,10],
  [46,"Earthquake","GROUND","Physical",100,100,10],
  [50,"Megahorn","BUG","Physical",120,85,10],
  [58,"Fissure","GROUND","Physical",null,30,5]
 ];
 const sandileSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/sandile','https://mmobreeder.com/pokemon/sandile']);
 const sandile=[
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Rage","NORMAL","Physical",20,100,20],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [3,"Sand Attack","GROUND","Status",null,100,15],
  [6,"Hone Claws","DARK","Status",null,null,15],
  [9,"Sand Tomb","GROUND","Physical",35,85,15],
  [12,"Scary Face","NORMAL","Status",null,100,10],
  [15,"Bite","DARK","Physical",60,100,25],
  [16,"Assurance","DARK","Physical",60,100,10],
  [18,"Torment","DARK","Status",null,100,15],
  [19,"Mud-Slap","GROUND","Special",20,100,10],
  [21,"Dig","GROUND","Physical",80,100,10],
  [22,"Embargo","DARK","Status",null,100,15],
  [24,"Swagger","NORMAL","Status",null,85,15],
  [24,"Take Down","NORMAL","Physical",90,85,20],
  [27,"Crunch","DARK","Physical",80,100,15],
  [30,"Sandstorm","ROCK","Status",null,null,10],
  [33,"Foul Play","DARK","Physical",95,100,15],
  [36,"Earthquake","GROUND","Physical",100,100,10],
  [36,"Iron Tail","STEEL","Physical",100,75,15],
  [39,"Thrash","NORMAL","Physical",120,100,10],
  [50,"Double-Edge","NORMAL","Physical",120,100,15]
 ];
 const krokorokSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/krokorok','https://mmobreeder.com/pokemon/krokorok']);
 const krokorok=[
  [1,"Sand Attack","GROUND","Status",null,100,15],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Bite","DARK","Physical",60,100,25],
  [1,"Rage","NORMAL","Physical",20,100,20],
  [1,"Hone Claws","DARK","Status",null,null,15],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [7,"Sand Attack","GROUND","Status",null,100,15],
  [9,"Sand Tomb","GROUND","Physical",35,85,15],
  [12,"Scary Face","NORMAL","Status",null,100,10],
  [15,"Bite","DARK","Physical",60,100,25],
  [16,"Assurance","DARK","Physical",60,100,10],
  [18,"Torment","DARK","Status",null,100,15],
  [19,"Mud-Slap","GROUND","Special",20,100,10],
  [21,"Dig","GROUND","Physical",80,100,10],
  [22,"Embargo","DARK","Status",null,100,15],
  [24,"Swagger","NORMAL","Status",null,85,15],
  [24,"Take Down","NORMAL","Physical",90,85,20],
  [27,"Crunch","DARK","Physical",80,100,15],
  [32,"Sandstorm","ROCK","Status",null,null,10],
  [35,"Foul Play","DARK","Physical",95,100,15],
  [36,"Iron Tail","STEEL","Physical",100,75,15],
  [42,"Earthquake","GROUND","Physical",100,100,10],
  [47,"Thrash","NORMAL","Physical",120,100,10],
  [50,"Double-Edge","NORMAL","Physical",120,100,15]
 ];
 const krookodileSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/krookodile','https://mmobreeder.com/pokemon/krookodile']);
 const krookodile=[
  [1,"Sand Attack","GROUND","Status",null,100,15],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Bite","DARK","Physical",60,100,25],
  [1,"Rage","NORMAL","Physical",20,100,20],
  [1,"Hone Claws","DARK","Status",null,null,15],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [7,"Sand Attack","GROUND","Status",null,100,15],
  [9,"Sand Tomb","GROUND","Physical",35,85,15],
  [12,"Scary Face","NORMAL","Status",null,100,10],
  [15,"Bite","DARK","Physical",60,100,25],
  [16,"Assurance","DARK","Physical",60,100,10],
  [18,"Torment","DARK","Status",null,100,15],
  [19,"Mud-Slap","GROUND","Special",20,100,10],
  [21,"Dig","GROUND","Physical",80,100,10],
  [22,"Embargo","DARK","Status",null,100,15],
  [24,"Swagger","NORMAL","Status",null,85,15],
  [24,"Take Down","NORMAL","Physical",90,85,20],
  [27,"Crunch","DARK","Physical",80,100,15],
  [32,"Sandstorm","ROCK","Status",null,null,10],
  [35,"Foul Play","DARK","Physical",95,100,15],
  [36,"Iron Tail","STEEL","Physical",100,75,15],
  [42,"Earthquake","GROUND","Physical",100,100,10],
  [50,"Double-Edge","NORMAL","Physical",120,100,15],
  [51,"Thrash","NORMAL","Physical",120,100,10],
  [58,"Outrage","DRAGON","Physical",90,100,10]
 ];
 const joltikSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/joltik','https://mmobreeder.com/pokemon/joltik']);
 const joltik=[
  [1,"Absorb","GRASS","Special",20,100,25],
  [1,"String Shot","BUG","Status",null,95,40],
  [1,"Leech Life","BUG","Physical",80,100,10],
  [1,"Spider Web","BUG","Status",null,null,10],
  [1,"Fury Cutter","BUG","Physical",40,95,20],
  [4,"Electroweb","ELECTRIC","Special",55,95,15],
  [8,"Bug Bite","BUG","Physical",60,100,20],
  [12,"String Shot","BUG","Status",null,95,40],
  [12,"Fury Cutter","BUG","Physical",40,95,20],
  [16,"Thunder Wave","ELECTRIC","Status",null,90,20],
  [20,"Electro Ball","ELECTRIC","Special",null,100,10],
  [24,"Agility","PSYCHIC","Status",null,null,30],
  [28,"Sucker Punch","DARK","Physical",70,100,5],
  [32,"Slash","NORMAL","Physical",70,100,20],
  [34,"Signal Beam","BUG","Special",75,100,15],
  [37,"Discharge","ELECTRIC","Special",80,100,15],
  [40,"Screech","NORMAL","Status",null,85,40],
  [44,"Gastro Acid","POISON","Status",null,100,10],
  [48,"Bug Buzz","BUG","Special",90,100,10]
 ];
 const galvantulaSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/galvantula','https://mmobreeder.com/pokemon/galvantula']);
 const galvantula=[
  [1,"Absorb","GRASS","Special",20,100,25],
  [1,"String Shot","BUG","Status",null,95,40],
  [1,"Thunder Wave","ELECTRIC","Status",null,90,20],
  [1,"Leech Life","BUG","Physical",80,100,10],
  [1,"Spider Web","BUG","Status",null,null,10],
  [1,"Fury Cutter","BUG","Physical",40,95,20],
  [1,"Bug Bite","BUG","Physical",60,100,20],
  [1,"Electroweb","ELECTRIC","Special",55,95,15],
  [12,"String Shot","BUG","Status",null,95,40],
  [12,"Fury Cutter","BUG","Physical",40,95,20],
  [15,"Electroweb","ELECTRIC","Special",55,95,15],
  [16,"Thunder Wave","ELECTRIC","Status",null,90,20],
  [18,"Bug Bite","BUG","Physical",60,100,20],
  [20,"Electro Ball","ELECTRIC","Special",null,100,10],
  [24,"Agility","PSYCHIC","Status",null,null,30],
  [28,"Sucker Punch","DARK","Physical",70,100,5],
  [32,"Slash","NORMAL","Physical",70,100,20],
  [34,"Signal Beam","BUG","Special",75,100,15],
  [39,"Discharge","ELECTRIC","Special",80,100,15],
  [44,"Screech","NORMAL","Status",null,85,40],
  [50,"Gastro Acid","POISON","Status",null,100,10],
  [56,"Bug Buzz","BUG","Special",90,100,10],
  [65,"Spider Web","BUG","Status",null,null,10]
 ];
 const yamaskSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/yamask','https://mmobreeder.com/pokemon/yamask']);
 const yamask=[
  [1,"Protect","NORMAL","Status",null,null,10],
  [1,"Astonish","GHOST","Physical",30,100,15],
  [4,"Haze","ICE","Status",null,null,30],
  [8,"Night Shade","GHOST","Special",null,100,15],
  [8,"Confuse Ray","GHOST","Status",null,100,10],
  [12,"Disable","NORMAL","Status",null,100,20],
  [12,"Fake Tears","DARK","Status",null,100,20],
  [16,"Will-O-Wisp","FIRE","Status",null,85,15],
  [18,"Confusion","PSYCHIC","Special",50,100,25],
  [24,"Hex","GHOST","Special",65,100,10],
  [25,"Ominous Wind","GHOST","Special",60,100,5],
  [28,"Mean Look","NORMAL","Status",null,null,5],
  [30,"Psyshock","PSYCHIC","Special",80,100,10],
  [32,"Grudge","GHOST","Status",null,null,5],
  [36,"Curse","GHOST","Status",null,null,10],
  [40,"Shadow Ball","GHOST","Special",80,100,15],
  [44,"Dark Pulse","DARK","Special",80,100,15],
  [48,"Guard Split","PSYCHIC","Status",null,null,10],
  [48,"Power Split","PSYCHIC","Status",null,null,10],
  [52,"Destiny Bond","GHOST","Status",null,null,5]
 ];
 const cofagrigusSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/cofagrigus','https://mmobreeder.com/pokemon/cofagrigus']);
 const cofagrigus=[
  [1,"Disable","NORMAL","Status",null,100,20],
  [1,"Night Shade","GHOST","Special",null,100,15],
  [1,"Haze","ICE","Status",null,null,30],
  [1,"Protect","NORMAL","Status",null,null,10],
  [1,"Scary Face","NORMAL","Status",null,100,10],
  [1,"Astonish","GHOST","Physical",30,100,15],
  [1,"Shadow Claw","GHOST","Physical",70,100,15],
  [1,"Confusion","PSYCHIC","Special",50,100,25],
  [4,"Haze","ICE","Status",null,null,30],
  [8,"Confuse Ray","GHOST","Status",null,100,10],
  [12,"Disable","NORMAL","Status",null,100,20],
  [12,"Fake Tears","DARK","Status",null,100,20],
  [13,"Night Shade","GHOST","Special",null,100,15],
  [16,"Will-O-Wisp","FIRE","Status",null,85,15],
  [24,"Hex","GHOST","Special",65,100,10],
  [25,"Ominous Wind","GHOST","Special",60,100,5],
  [28,"Mean Look","NORMAL","Status",null,null,5],
  [30,"Psyshock","PSYCHIC","Special",80,100,10],
  [32,"Grudge","GHOST","Status",null,null,5],
  [34,"Scary Face","NORMAL","Status",null,100,10],
  [36,"Curse","GHOST","Status",null,null,10],
  [40,"Shadow Ball","GHOST","Special",80,100,15],
  [44,"Dark Pulse","DARK","Special",80,100,15],
  [56,"Guard Split","PSYCHIC","Status",null,null,10],
  [56,"Power Split","PSYCHIC","Status",null,null,10],
  [62,"Destiny Bond","GHOST","Status",null,null,5]
 ];
 const litwickSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/litwick','https://mmobreeder.com/pokemon/litwick']);
 const litwick=[
  [1,"Ember","FIRE","Special",40,100,25],
  [1,"Smog","POISON","Special",30,70,20],
  [1,"Astonish","GHOST","Physical",30,100,15],
  [1,"Smokescreen","NORMAL","Status",null,100,20],
  [4,"Ember","FIRE","Special",40,100,25],
  [5,"Smog","POISON","Special",30,70,20],
  [8,"Minimize","NORMAL","Status",null,null,10],
  [10,"Haze","ICE","Status",null,null,30],
  [12,"Confuse Ray","GHOST","Status",null,100,10],
  [16,"Hex","GHOST","Special",65,100,10],
  [16,"Acid Armor","POISON","Status",null,null,20],
  [20,"Will-O-Wisp","FIRE","Status",null,85,15],
  [20,"Flame Burst","FIRE","Special",70,100,15],
  [24,"Fire Spin","FIRE","Special",35,85,15],
  [28,"Night Shade","GHOST","Special",null,100,15],
  [28,"Flamethrower","FIRE","Special",90,100,15],
  [32,"Curse","GHOST","Status",null,null,10],
  [32,"Shadow Ball","GHOST","Special",80,100,15],
  [38,"Flame Wheel","FIRE","Physical",60,100,25],
  [40,"Inferno","FIRE","Special",100,50,5],
  [44,"Imprison","PSYCHIC","Status",null,null,10],
  [48,"Pain Split","NORMAL","Status",null,null,20],
  [48,"Heal Block","PSYCHIC","Status",null,100,15],
  [52,"Overheat","FIRE","Special",130,90,5],
  [56,"Memento","DARK","Status",null,100,10]
 ];
 const lampentSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/lampent','https://mmobreeder.com/pokemon/lampent']);
 const lampent=[
  [1,"Ember","FIRE","Special",40,100,25],
  [1,"Minimize","NORMAL","Status",null,null,10],
  [1,"Smog","POISON","Special",30,70,20],
  [1,"Astonish","GHOST","Physical",30,100,15],
  [1,"Smokescreen","NORMAL","Status",null,100,20],
  [3,"Minimize","NORMAL","Status",null,null,10],
  [5,"Smog","POISON","Special",30,70,20],
  [10,"Haze","ICE","Status",null,null,30],
  [12,"Confuse Ray","GHOST","Status",null,100,10],
  [16,"Hex","GHOST","Special",65,100,10],
  [16,"Acid Armor","POISON","Status",null,null,20],
  [20,"Will-O-Wisp","FIRE","Status",null,85,15],
  [20,"Flame Burst","FIRE","Special",70,100,15],
  [24,"Fire Spin","FIRE","Special",35,85,15],
  [28,"Night Shade","GHOST","Special",null,100,15],
  [28,"Flamethrower","FIRE","Special",90,100,15],
  [32,"Curse","GHOST","Status",null,null,10],
  [32,"Shadow Ball","GHOST","Special",80,100,15],
  [38,"Flame Wheel","FIRE","Physical",60,100,25],
  [40,"Inferno","FIRE","Special",100,50,5],
  [46,"Imprison","PSYCHIC","Status",null,null,10],
  [48,"Heal Block","PSYCHIC","Status",null,100,15],
  [52,"Pain Split","NORMAL","Status",null,null,20],
  [52,"Overheat","FIRE","Special",130,90,5],
  [64,"Memento","DARK","Status",null,100,10]
 ];
 const chandelureSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/chandelure','https://mmobreeder.com/pokemon/chandelure']);
 const chandelure=[
  [1,"Ember","FIRE","Special",40,100,25],
  [1,"Fire Spin","FIRE","Special",35,85,15],
  [1,"Night Shade","GHOST","Special",null,100,15],
  [1,"Minimize","NORMAL","Status",null,null,10],
  [1,"Confuse Ray","GHOST","Status",null,100,10],
  [1,"Smog","POISON","Special",30,70,20],
  [1,"Curse","GHOST","Status",null,null,10],
  [1,"Pain Split","NORMAL","Status",null,null,20],
  [1,"Shadow Ball","GHOST","Special",80,100,15],
  [1,"Will-O-Wisp","FIRE","Status",null,85,15],
  [1,"Memento","DARK","Status",null,100,10],
  [1,"Imprison","PSYCHIC","Status",null,null,10],
  [1,"Astonish","GHOST","Physical",30,100,15],
  [1,"Overheat","FIRE","Special",130,90,5],
  [1,"Flame Burst","FIRE","Special",70,100,15],
  [1,"Hex","GHOST","Special",65,100,10],
  [1,"Inferno","FIRE","Special",100,50,5],
  [1,"Smokescreen","NORMAL","Status",null,100,20],
  [10,"Haze","ICE","Status",null,null,30],
  [16,"Acid Armor","POISON","Status",null,null,20],
  [28,"Flamethrower","FIRE","Special",90,100,15],
  [38,"Flame Wheel","FIRE","Physical",60,100,25],
  [48,"Heal Block","PSYCHIC","Status",null,100,15]
 ];
 const axewSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/axew','https://mmobreeder.com/pokemon/axew']);
 const axew=[
  [1,"Scratch","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [3,"Bite","DARK","Physical",60,100,25],
  [4,"Leer","NORMAL","Status",null,100,30],
  [6,"False Swipe","NORMAL","Physical",40,100,40],
  [9,"Assurance","DARK","Physical",60,100,10],
  [10,"Dragon Rage","DRAGON","Special",null,100,10],
  [12,"Taunt","DARK","Status",null,100,20],
  [15,"Slash","NORMAL","Physical",70,100,20],
  [18,"Dragon Claw","DRAGON","Physical",80,100,15],
  [21,"Scary Face","NORMAL","Status",null,100,10],
  [24,"Crunch","DARK","Physical",80,100,15],
  [27,"Dragon Dance","DRAGON","Status",null,null,20],
  [30,"Dual Chop","DRAGON","Physical",40,90,15],
  [33,"Focus Energy","NORMAL","Status",null,null,30],
  [36,"Dragon Pulse","DRAGON","Special",85,100,10],
  [39,"Swords Dance","NORMAL","Status",null,null,20],
  [42,"Outrage","DRAGON","Physical",90,100,10],
  [45,"Guillotine","NORMAL","Physical",null,30,5],
  [48,"Giga Impact","NORMAL","Physical",150,90,5]
 ];
 const fraxureSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/fraxure','https://mmobreeder.com/pokemon/fraxure']);
 const fraxure=[
  [1,"Scratch","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Bite","DARK","Physical",60,100,25],
  [1,"Dragon Rage","DRAGON","Special",null,100,10],
  [1,"False Swipe","NORMAL","Physical",40,100,40],
  [1,"Assurance","DARK","Physical",60,100,10],
  [4,"Leer","NORMAL","Status",null,100,30],
  [9,"Assurance","DARK","Physical",60,100,10],
  [10,"Dragon Rage","DRAGON","Special",null,100,10],
  [12,"Taunt","DARK","Status",null,100,20],
  [15,"Slash","NORMAL","Physical",70,100,20],
  [18,"Dragon Claw","DRAGON","Physical",80,100,15],
  [21,"Scary Face","NORMAL","Status",null,100,10],
  [24,"False Swipe","NORMAL","Physical",40,100,40],
  [24,"Crunch","DARK","Physical",80,100,15],
  [27,"Dragon Dance","DRAGON","Status",null,null,20],
  [30,"Dual Chop","DRAGON","Physical",40,90,15],
  [33,"Focus Energy","NORMAL","Status",null,null,30],
  [36,"Dragon Pulse","DRAGON","Special",85,100,10],
  [41,"Swords Dance","NORMAL","Status",null,null,20],
  [46,"Outrage","DRAGON","Physical",90,100,10],
  [51,"Guillotine","NORMAL","Physical",null,30,5],
  [56,"Giga Impact","NORMAL","Physical",150,90,5]
 ];
 const haxorusSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/haxorus','https://mmobreeder.com/pokemon/haxorus']);
 const haxorus=[
  [1,"Scratch","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Bite","DARK","Physical",60,100,25],
  [1,"Dragon Rage","DRAGON","Special",null,100,10],
  [1,"Outrage","DRAGON","Physical",90,100,10],
  [1,"False Swipe","NORMAL","Physical",40,100,40],
  [1,"Assurance","DARK","Physical",60,100,10],
  [4,"Leer","NORMAL","Status",null,100,30],
  [9,"Assurance","DARK","Physical",60,100,10],
  [10,"Dragon Rage","DRAGON","Special",null,100,10],
  [12,"Taunt","DARK","Status",null,100,20],
  [15,"Slash","NORMAL","Physical",70,100,20],
  [18,"Dragon Claw","DRAGON","Physical",80,100,15],
  [21,"Scary Face","NORMAL","Status",null,100,10],
  [24,"False Swipe","NORMAL","Physical",40,100,40],
  [24,"Crunch","DARK","Physical",80,100,15],
  [27,"Dragon Dance","DRAGON","Status",null,null,20],
  [30,"Dual Chop","DRAGON","Physical",40,90,15],
  [33,"Focus Energy","NORMAL","Status",null,null,30],
  [36,"Dragon Pulse","DRAGON","Special",85,100,10],
  [41,"Swords Dance","NORMAL","Status",null,null,20],
  [46,"Outrage","DRAGON","Physical",90,100,10],
  [53,"Guillotine","NORMAL","Physical",null,30,5],
  [60,"Giga Impact","NORMAL","Physical",150,90,5]
 ];
 const tynamoSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/tynamo','https://mmobreeder.com/pokemon/tynamo']);
 const tynamo=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Thunder Wave","ELECTRIC","Status",null,90,20],
  [1,"Spark","ELECTRIC","Physical",65,100,20],
  [1,"Charge Beam","ELECTRIC","Special",50,90,10]
 ];
 const eelektrikSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/eelektrik','https://mmobreeder.com/pokemon/eelektrik']);
 const eelektrik=[
  [1,"Headbutt","NORMAL","Physical",70,100,15],
  [1,"Thunder Wave","ELECTRIC","Status",null,90,20],
  [1,"Spark","ELECTRIC","Physical",65,100,20],
  [1,"Charge Beam","ELECTRIC","Special",50,90,10],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [9,"Bind","NORMAL","Physical",15,85,20],
  [18,"Take Down","NORMAL","Physical",90,85,20],
  [19,"Acid","POISON","Special",40,100,30],
  [29,"Discharge","ELECTRIC","Special",80,100,15],
  [39,"Charge","ELECTRIC","Status",null,null,20],
  [44,"Thunderbolt","ELECTRIC","Special",90,100,15],
  [46,"Wild Charge","ELECTRIC","Physical",90,100,15],
  [48,"Zap Cannon","ELECTRIC","Special",120,50,5],
  [49,"Acid Spray","POISON","Special",40,100,20],
  [50,"Super Fang","NORMAL","Physical",null,90,10],
  [54,"Coil","POISON","Status",null,null,20],
  [64,"Gastro Acid","POISON","Status",null,100,10],
  [74,"Thrash","NORMAL","Physical",120,100,10]
 ];
 const eelektrossSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/eelektross','https://mmobreeder.com/pokemon/eelektross']);
 const eelektross=[
  [1,"Headbutt","NORMAL","Physical",70,100,15],
  [1,"Thrash","NORMAL","Physical",120,100,10],
  [1,"Acid","POISON","Special",40,100,30],
  [1,"Zap Cannon","ELECTRIC","Special",120,50,5],
  [1,"Crunch","DARK","Physical",80,100,15],
  [1,"Crush Claw","NORMAL","Physical",75,95,10],
  [1,"Gastro Acid","POISON","Status",null,100,10],
  [1,"Discharge","ELECTRIC","Special",80,100,15],
  [1,"Coil","POISON","Status",null,null,20],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Spark","ELECTRIC","Physical",65,100,20],
  [5,"Wild Charge","ELECTRIC","Physical",90,100,15],
  [18,"Take Down","NORMAL","Physical",90,85,20],
  [21,"Confuse Ray","GHOST","Status",null,100,10],
  [39,"Charge","ELECTRIC","Status",null,null,20],
  [44,"Thunderbolt","ELECTRIC","Special",90,100,15],
  [50,"Super Fang","NORMAL","Physical",null,90,10]
 ];
 const darumakaSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/darumaka','https://mmobreeder.com/pokemon/darumaka']);
 const darumaka=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Ember","FIRE","Special",40,100,25],
  [3,"Rollout","ROCK","Physical",30,90,20],
  [4,"Taunt","DARK","Status",null,100,20],
  [8,"Bite","DARK","Physical",60,100,25],
  [9,"Rage","NORMAL","Physical",20,100,20],
  [12,"Incinerate","FIRE","Special",60,100,15],
  [16,"Work Up","NORMAL","Status",null,null,30],
  [19,"Facade","NORMAL","Physical",70,100,20],
  [20,"Fire Fang","FIRE","Physical",65,95,15],
  [24,"Headbutt","NORMAL","Physical",70,100,15],
  [28,"Fire Punch","FIRE","Physical",75,100,15],
  [32,"Uproar","NORMAL","Special",90,100,10],
  [36,"Belly Drum","NORMAL","Status",null,null,10],
  [40,"Flare Blitz","FIRE","Physical",120,100,15],
  [42,"Overheat","FIRE","Special",130,90,5],
  [44,"Thrash","NORMAL","Physical",120,100,10],
  [48,"Superpower","FIGHTING","Physical",120,100,5]
 ];
 const darmanitanSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/darmanitan','https://mmobreeder.com/pokemon/darmanitan']);
 const darmanitan=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Bite","DARK","Physical",60,100,25],
  [1,"Ember","FIRE","Special",40,100,25],
  [1,"Rage","NORMAL","Physical",20,100,20],
  [1,"Rollout","ROCK","Physical",30,90,20],
  [1,"Taunt","DARK","Status",null,100,20],
  [1,"Hammer Arm","FIGHTING","Physical",100,90,10],
  [1,"Incinerate","FIRE","Special",60,100,15],
  [3,"Rollout","ROCK","Physical",30,90,20],
  [9,"Rage","NORMAL","Physical",20,100,20],
  [12,"Incinerate","FIRE","Special",60,100,15],
  [16,"Work Up","NORMAL","Status",null,null,30],
  [17,"Swagger","NORMAL","Status",null,85,15],
  [19,"Facade","NORMAL","Physical",70,100,20],
  [20,"Fire Fang","FIRE","Physical",65,95,15],
  [24,"Headbutt","NORMAL","Physical",70,100,15],
  [28,"Fire Punch","FIRE","Physical",75,100,15],
  [32,"Uproar","NORMAL","Special",90,100,10],
  [35,"Hammer Arm","FIGHTING","Physical",100,90,10],
  [38,"Belly Drum","NORMAL","Status",null,null,10],
  [39,"Taunt","DARK","Status",null,100,20],
  [44,"Flare Blitz","FIRE","Physical",120,100,15],
  [50,"Thrash","NORMAL","Physical",120,100,10],
  [54,"Overheat","FIRE","Special",130,90,5],
  [56,"Superpower","FIGHTING","Physical",120,100,5]
 ];
 const scraggySources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/scraggy','https://mmobreeder.com/pokemon/scraggy']);
 const scraggy=[
  [1,"Headbutt","NORMAL","Physical",70,100,15],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Low Kick","FIGHTING","Physical",null,100,20],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [4,"Payback","DARK","Physical",50,100,10],
  [8,"Headbutt","NORMAL","Physical",70,100,15],
  [9,"Feint Attack","DARK","Physical",60,null,20],
  [12,"Sand Attack","GROUND","Status",null,100,15],
  [16,"Low Kick","FIGHTING","Physical",null,100,20],
  [16,"Facade","NORMAL","Physical",70,100,20],
  [16,"Rock Tomb","ROCK","Physical",60,95,15],
  [20,"Protect","NORMAL","Status",null,null,10],
  [20,"Torment","DARK","Status",null,100,15],
  [24,"Beat Up","DARK","Physical",null,100,10],
  [27,"Chip Away","NORMAL","Physical",70,100,20],
  [28,"Scary Face","NORMAL","Status",null,100,10],
  [32,"Brick Break","FIGHTING","Physical",75,100,15],
  [35,"Detect","FIGHTING","Status",null,null,5],
  [36,"Swagger","NORMAL","Status",null,85,15],
  [40,"Crunch","DARK","Physical",80,100,15],
  [44,"High Jump Kick","FIGHTING","Physical",130,90,10],
  [44,"Iron Tail","STEEL","Physical",100,75,15],
  [45,"Rock Climb","NORMAL","Physical",90,85,20],
  [48,"Focus Punch","FIGHTING","Physical",150,100,20],
  [48,"Dynamic Punch","FIGHTING","Physical",100,50,5],
  [52,"Head Smash","ROCK","Physical",150,80,5]
 ];
 const scraftySources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/scrafty','https://mmobreeder.com/pokemon/scrafty']);
 const scrafty=[
  [1,"Sand Attack","GROUND","Status",null,100,15],
  [1,"Headbutt","NORMAL","Physical",70,100,15],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Low Kick","FIGHTING","Physical",null,100,20],
  [1,"Feint Attack","DARK","Physical",60,null,20],
  [1,"Payback","DARK","Physical",50,100,10],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [9,"Feint Attack","DARK","Physical",60,null,20],
  [12,"Sand Attack","GROUND","Status",null,100,15],
  [16,"Low Kick","FIGHTING","Physical",null,100,20],
  [16,"Facade","NORMAL","Physical",70,100,20],
  [16,"Rock Tomb","ROCK","Physical",60,95,15],
  [20,"Protect","NORMAL","Status",null,null,10],
  [20,"Payback","DARK","Physical",50,100,10],
  [20,"Torment","DARK","Status",null,100,15],
  [24,"Beat Up","DARK","Physical",null,100,10],
  [27,"Chip Away","NORMAL","Physical",70,100,20],
  [28,"Scary Face","NORMAL","Status",null,100,10],
  [32,"Brick Break","FIGHTING","Physical",75,100,15],
  [35,"Detect","FIGHTING","Status",null,null,5],
  [36,"Swagger","NORMAL","Status",null,85,15],
  [40,"Crunch","DARK","Physical",80,100,15],
  [44,"Iron Tail","STEEL","Physical",100,75,15],
  [48,"High Jump Kick","FIGHTING","Physical",130,90,10],
  [48,"Dynamic Punch","FIGHTING","Physical",100,50,5],
  [51,"Rock Climb","NORMAL","Physical",90,85,20],
  [52,"Head Smash","ROCK","Physical",150,80,5],
  [54,"Focus Punch","FIGHTING","Physical",150,100,20]
 ];
 const mienfooSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/mienfoo','https://mmobreeder.com/pokemon/mienfoo']);
 const mienfoo=[
  [1,"Pound","NORMAL","Physical",40,100,35],
  [1,"Detect","FIGHTING","Status",null,null,5],
  [5,"Meditate","PSYCHIC","Status",null,null,40],
  [5,"Fake Out","NORMAL","Physical",40,100,10],
  [9,"Detect","FIGHTING","Status",null,null,5],
  [10,"Reversal","FIGHTING","Physical",null,100,15],
  [15,"Fury Swipes","NORMAL","Physical",18,80,15],
  [17,"Double Slap","NORMAL","Physical",15,85,10],
  [20,"Quick Guard","FIGHTING","Status",null,null,15],
  [21,"Swift","NORMAL","Special",60,null,20],
  [25,"Force Palm","FIGHTING","Physical",60,100,10],
  [30,"U-turn","BUG","Physical",70,100,20],
  [35,"Drain Punch","FIGHTING","Physical",75,100,10],
  [37,"Jump Kick","FIGHTING","Physical",100,95,10],
  [40,"Hone Claws","DARK","Status",null,null,15],
  [45,"Aura Sphere","FIGHTING","Special",80,null,20],
  [51,"Bounce","FLYING","Physical",85,85,5],
  [55,"Calm Mind","PSYCHIC","Status",null,null,20],
  [60,"High Jump Kick","FIGHTING","Physical",130,90,10]
 ];
 const mienshaoSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/mienshao','https://mmobreeder.com/pokemon/mienshao']);
 const mienshao=[
  [1,"Pound","NORMAL","Physical",40,100,35],
  [1,"Meditate","PSYCHIC","Status",null,null,40],
  [1,"Reversal","FIGHTING","Physical",null,100,15],
  [1,"Detect","FIGHTING","Status",null,null,5],
  [1,"Fake Out","NORMAL","Physical",40,100,10],
  [1,"Aura Sphere","FIGHTING","Special",80,null,20],
  [1,"Quick Guard","FIGHTING","Status",null,null,15],
  [5,"Meditate","PSYCHIC","Status",null,null,40],
  [9,"Detect","FIGHTING","Status",null,null,5],
  [13,"Fake Out","NORMAL","Physical",40,100,10],
  [15,"Fury Swipes","NORMAL","Physical",18,80,15],
  [17,"Double Slap","NORMAL","Physical",15,85,10],
  [20,"Wide Guard","ROCK","Status",null,null,10],
  [21,"Swift","NORMAL","Special",60,null,20],
  [25,"Force Palm","FIGHTING","Physical",60,100,10],
  [30,"U-turn","BUG","Physical",70,100,20],
  [35,"Drain Punch","FIGHTING","Physical",75,100,10],
  [37,"Jump Kick","FIGHTING","Physical",100,95,10],
  [40,"Hone Claws","DARK","Status",null,null,15],
  [45,"Aura Sphere","FIGHTING","Special",80,null,20],
  [53,"Bounce","FLYING","Physical",85,85,5],
  [59,"Calm Mind","PSYCHIC","Status",null,null,20],
  [63,"Reversal","FIGHTING","Physical",null,100,15],
  [66,"High Jump Kick","FIGHTING","Physical",130,90,10]
 ];
 const pawniardSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/pawniard','https://mmobreeder.com/pokemon/pawniard']);
 const pawniard=[
  [1,"Scratch","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [5,"Fury Cutter","BUG","Physical",40,95,20],
  [6,"Leer","NORMAL","Status",null,100,30],
  [10,"Metal Claw","STEEL","Physical",50,95,35],
  [15,"Torment","DARK","Status",null,100,15],
  [17,"Feint Attack","DARK","Physical",60,null,20],
  [20,"Scary Face","NORMAL","Status",null,100,10],
  [25,"Assurance","DARK","Physical",60,100,10],
  [30,"Metal Sound","STEEL","Status",null,85,40],
  [35,"Slash","NORMAL","Physical",70,100,20],
  [40,"Night Slash","DARK","Physical",70,100,15],
  [41,"Embargo","DARK","Status",null,100,15],
  [45,"Iron Defense","STEEL","Status",null,null,15],
  [50,"Retaliate","NORMAL","Physical",70,100,5],
  [55,"Iron Head","STEEL","Physical",80,100,15],
  [60,"Swords Dance","NORMAL","Status",null,null,20],
  [65,"Guillotine","NORMAL","Physical",null,30,5]
 ];
 const bisharpSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/bisharp','https://mmobreeder.com/pokemon/bisharp']);
 const bisharp=[
  [1,"Scratch","NORMAL","Physical",40,100,35],
  [1,"Guillotine","NORMAL","Physical",null,30,5],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Fury Cutter","BUG","Physical",40,95,20],
  [1,"Metal Claw","STEEL","Physical",50,95,35],
  [1,"Torment","DARK","Status",null,100,15],
  [1,"Metal Burst","STEEL","Physical",null,100,10],
  [1,"Iron Head","STEEL","Physical",80,100,15],
  [6,"Leer","NORMAL","Status",null,100,30],
  [9,"Fury Cutter","BUG","Physical",40,95,20],
  [15,"Torment","DARK","Status",null,100,15],
  [17,"Feint Attack","DARK","Physical",60,null,20],
  [20,"Scary Face","NORMAL","Status",null,100,10],
  [25,"Metal Claw","STEEL","Physical",50,95,35],
  [25,"Assurance","DARK","Physical",60,100,10],
  [30,"Metal Sound","STEEL","Status",null,85,40],
  [35,"Slash","NORMAL","Physical",70,100,20],
  [40,"Night Slash","DARK","Physical",70,100,15],
  [41,"Embargo","DARK","Status",null,100,15],
  [45,"Iron Defense","STEEL","Status",null,null,15],
  [50,"Retaliate","NORMAL","Physical",70,100,5],
  [57,"Iron Head","STEEL","Physical",80,100,15],
  [64,"Swords Dance","NORMAL","Status",null,null,20],
  [71,"Guillotine","NORMAL","Physical",null,30,5]
 ];
 const ruffletSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/rufflet','https://mmobreeder.com/pokemon/rufflet']);
 const rufflet=[
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Peck","FLYING","Physical",35,100,35],
  [1,"Quick Attack","NORMAL","Physical",40,100,30],
  [5,"Fury Attack","NORMAL","Physical",15,85,20],
  [6,"Hone Claws","DARK","Status",null,null,15],
  [11,"Twister","DRAGON","Special",40,100,20],
  [12,"Wing Attack","FLYING","Physical",60,100,35],
  [18,"Tailwind","FLYING","Status",null,null,15],
  [24,"Scary Face","NORMAL","Status",null,100,10],
  [25,"Roost","FLYING","Status",null,null,5],
  [30,"Aerial Ace","FLYING","Physical",60,null,20],
  [34,"Double-Edge","NORMAL","Physical",120,100,15],
  [36,"Slash","NORMAL","Physical",70,100,20],
  [42,"Whirlwind","NORMAL","Status",null,null,20],
  [48,"Crush Claw","NORMAL","Physical",75,95,10],
  [50,"Sky Drop","FLYING","Physical",60,100,10],
  [55,"Air Slash","FLYING","Special",75,95,15],
  [60,"Defog","FLYING","Status",null,null,15],
  [66,"Thrash","NORMAL","Physical",120,100,10],
  [72,"Brave Bird","FLYING","Physical",120,100,15]
 ];
 const braviarySources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/braviary','https://mmobreeder.com/pokemon/braviary']);
 const braviary=[
  [1,"Wing Attack","FLYING","Physical",60,100,35],
  [1,"Whirlwind","NORMAL","Status",null,null,20],
  [1,"Fury Attack","NORMAL","Physical",15,85,20],
  [1,"Thrash","NORMAL","Physical",120,100,10],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Peck","FLYING","Physical",35,100,35],
  [1,"Sky Attack","FLYING","Physical",140,90,5],
  [1,"Superpower","FIGHTING","Physical",120,100,5],
  [1,"Brave Bird","FLYING","Physical",120,100,15],
  [1,"Hone Claws","DARK","Status",null,null,15],
  [5,"Fury Attack","NORMAL","Physical",15,85,20],
  [10,"Wing Attack","FLYING","Physical",60,100,35],
  [14,"Hone Claws","DARK","Status",null,null,15],
  [18,"Tailwind","FLYING","Status",null,null,15],
  [24,"Scary Face","NORMAL","Status",null,100,10],
  [30,"Aerial Ace","FLYING","Physical",60,null,20],
  [36,"Slash","NORMAL","Physical",70,100,20],
  [42,"Whirlwind","NORMAL","Status",null,null,20],
  [48,"Crush Claw","NORMAL","Physical",75,95,10],
  [50,"Sky Drop","FLYING","Physical",60,100,10],
  [51,"Superpower","FIGHTING","Physical",120,100,5],
  [57,"Air Slash","FLYING","Special",75,95,15],
  [64,"Defog","FLYING","Status",null,null,15],
  [72,"Thrash","NORMAL","Physical",120,100,10],
  [80,"Brave Bird","FLYING","Physical",120,100,15]
 ];
 const vullabySources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/vullaby','https://mmobreeder.com/pokemon/vullaby']);
 const vullaby=[
  [1,"Gust","FLYING","Special",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [5,"Fury Attack","NORMAL","Physical",15,85,20],
  [6,"Flatter","DARK","Status",null,100,15],
  [12,"Pluck","FLYING","Physical",60,100,20],
  [18,"Tailwind","FLYING","Status",null,null,15],
  [23,"Feint Attack","DARK","Physical",60,null,20],
  [24,"Knock Off","DARK","Physical",20,100,20],
  [28,"Punishment","DARK","Physical",null,100,5],
  [30,"Iron Defense","STEEL","Status",null,null,15],
  [36,"Whirlwind","NORMAL","Status",null,null,20],
  [42,"Air Slash","FLYING","Special",75,95,15],
  [48,"Dark Pulse","DARK","Special",80,100,15],
  [50,"Embargo","DARK","Status",null,100,15],
  [54,"Nasty Plot","DARK","Status",null,null,20],
  [60,"Defog","FLYING","Status",null,null,15],
  [64,"Mirror Move","FLYING","Status",null,null,20],
  [66,"Attract","NORMAL","Status",null,100,15],
  [72,"Brave Bird","FLYING","Physical",120,100,15]
 ];
 const mandibuzzSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/mandibuzz','https://mmobreeder.com/pokemon/mandibuzz']);
 const mandibuzz=[
  [1,"Gust","FLYING","Special",40,100,35],
  [1,"Whirlwind","NORMAL","Status",null,null,20],
  [1,"Fury Attack","NORMAL","Physical",15,85,20],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Toxic","POISON","Status",null,90,10],
  [1,"Mirror Move","FLYING","Status",null,null,20],
  [1,"Sky Attack","FLYING","Physical",140,90,5],
  [1,"Bone Rush","GROUND","Physical",25,90,10],
  [1,"Flatter","DARK","Status",null,100,15],
  [1,"Pluck","FLYING","Physical",60,100,20],
  [1,"Brave Bird","FLYING","Physical",120,100,15],
  [5,"Fury Attack","NORMAL","Physical",15,85,20],
  [10,"Pluck","FLYING","Physical",60,100,20],
  [18,"Tailwind","FLYING","Status",null,null,15],
  [19,"Flatter","DARK","Status",null,100,15],
  [23,"Feint Attack","DARK","Physical",60,null,20],
  [24,"Knock Off","DARK","Physical",20,100,20],
  [28,"Punishment","DARK","Physical",null,100,5],
  [30,"Iron Defense","STEEL","Status",null,null,15],
  [36,"Whirlwind","NORMAL","Status",null,null,20],
  [42,"Air Slash","FLYING","Special",75,95,15],
  [48,"Dark Pulse","DARK","Special",80,100,15],
  [50,"Embargo","DARK","Status",null,100,15],
  [51,"Bone Rush","GROUND","Physical",25,90,10],
  [57,"Nasty Plot","DARK","Status",null,null,20],
  [64,"Defog","FLYING","Status",null,null,15],
  [70,"Mirror Move","FLYING","Status",null,null,20],
  [72,"Attract","NORMAL","Status",null,100,15],
  [80,"Brave Bird","FLYING","Physical",120,100,15]
 ];
 const deinoSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/deino','https://mmobreeder.com/pokemon/deino']);
 const deino=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Dragon Rage","DRAGON","Special",null,100,10],
  [1,"Focus Energy","NORMAL","Status",null,null,30],
  [4,"Focus Energy","NORMAL","Status",null,null,30],
  [4,"Dragon Breath","DRAGON","Special",60,100,20],
  [8,"Bite","DARK","Physical",60,100,25],
  [12,"Roar","NORMAL","Status",null,null,20],
  [16,"Assurance","DARK","Physical",60,100,10],
  [20,"Headbutt","NORMAL","Physical",70,100,15],
  [24,"Work Up","NORMAL","Status",null,null,30],
  [28,"Slam","NORMAL","Physical",80,75,20],
  [32,"Crunch","DARK","Physical",80,100,15],
  [36,"Scary Face","NORMAL","Status",null,100,10],
  [40,"Dragon Pulse","DRAGON","Special",85,100,10],
  [44,"Body Slam","NORMAL","Physical",85,100,15],
  [48,"Hyper Voice","NORMAL","Special",90,100,10],
  [52,"Dragon Rush","DRAGON","Physical",100,75,10],
  [56,"Nasty Plot","DARK","Status",null,null,20],
  [60,"Outrage","DRAGON","Physical",90,100,10]
 ];
 const zweilousSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/zweilous','https://mmobreeder.com/pokemon/zweilous']);
 const zweilous=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Bite","DARK","Physical",60,100,25],
  [1,"Dragon Rage","DRAGON","Special",null,100,10],
  [1,"Focus Energy","NORMAL","Status",null,null,30],
  [1,"Dragon Breath","DRAGON","Special",60,100,20],
  [1,"Double Hit","NORMAL","Physical",35,90,10],
  [4,"Focus Energy","NORMAL","Status",null,null,30],
  [9,"Bite","DARK","Physical",60,100,25],
  [12,"Roar","NORMAL","Status",null,null,20],
  [16,"Assurance","DARK","Physical",60,100,10],
  [17,"Dragon Breath","DRAGON","Special",60,100,20],
  [20,"Headbutt","NORMAL","Physical",70,100,15],
  [24,"Work Up","NORMAL","Status",null,null,30],
  [28,"Slam","NORMAL","Physical",80,75,20],
  [32,"Crunch","DARK","Physical",80,100,15],
  [36,"Scary Face","NORMAL","Status",null,100,10],
  [40,"Dragon Pulse","DRAGON","Special",85,100,10],
  [44,"Body Slam","NORMAL","Physical",85,100,15],
  [48,"Hyper Voice","NORMAL","Special",90,100,10],
  [54,"Dragon Rush","DRAGON","Physical",100,75,10],
  [60,"Nasty Plot","DARK","Status",null,null,20],
  [66,"Outrage","DRAGON","Physical",90,100,10]
 ];
 const hydreigonSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/hydreigon','https://mmobreeder.com/pokemon/hydreigon']);
 const hydreigon=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Bite","DARK","Physical",60,100,25],
  [1,"Dragon Rage","DRAGON","Special",null,100,10],
  [1,"Focus Energy","NORMAL","Status",null,null,30],
  [1,"Tri Attack","NORMAL","Special",80,100,10],
  [1,"Outrage","DRAGON","Physical",90,100,10],
  [1,"Dragon Breath","DRAGON","Special",60,100,20],
  [1,"Hyper Voice","NORMAL","Special",90,100,10],
  [1,"Double Hit","NORMAL","Physical",35,90,10],
  [4,"Focus Energy","NORMAL","Status",null,null,30],
  [9,"Bite","DARK","Physical",60,100,25],
  [12,"Roar","NORMAL","Status",null,null,20],
  [16,"Assurance","DARK","Physical",60,100,10],
  [17,"Dragon Breath","DRAGON","Special",60,100,20],
  [20,"Headbutt","NORMAL","Physical",70,100,15],
  [24,"Work Up","NORMAL","Status",null,null,30],
  [28,"Slam","NORMAL","Physical",80,75,20],
  [32,"Crunch","DARK","Physical",80,100,15],
  [36,"Scary Face","NORMAL","Status",null,100,10],
  [40,"Dragon Pulse","DRAGON","Special",85,100,10],
  [44,"Body Slam","NORMAL","Physical",85,100,15],
  [48,"Hyper Voice","NORMAL","Special",90,100,10],
  [54,"Dragon Rush","DRAGON","Physical",100,75,10],
  [60,"Nasty Plot","DARK","Status",null,null,20],
  [68,"Outrage","DRAGON","Physical",90,100,10],
  [76,"Hyper Beam","NORMAL","Special",150,90,5]
 ];
 const sewaddleSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/sewaddle','https://mmobreeder.com/pokemon/sewaddle']);
 const sewaddle=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"String Shot","BUG","Status",null,95,40],
  [8,"Bug Bite","BUG","Physical",60,100,20],
  [15,"Razor Leaf","GRASS","Physical",55,95,25],
  [22,"Struggle Bug","BUG","Special",50,100,20],
  [29,"Endure","NORMAL","Status",null,null,10],
  [36,"Bug Buzz","BUG","Special",90,100,10],
  [43,"Flail","NORMAL","Physical",null,100,15]
 ];
 const swadloonSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/swadloon','https://mmobreeder.com/pokemon/swadloon']);
 const swadloon=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Razor Leaf","GRASS","Physical",55,95,25],
  [1,"String Shot","BUG","Status",null,95,40],
  [1,"Grass Whistle","GRASS","Status",null,55,15],
  [1,"Bug Bite","BUG","Physical",60,100,20],
  [20,"Protect","NORMAL","Status",null,null,10],
  [22,"Struggle Bug","BUG","Special",50,100,20],
  [29,"Endure","NORMAL","Status",null,null,10],
  [36,"Bug Buzz","BUG","Special",90,100,10],
  [43,"Flail","NORMAL","Physical",null,100,15]
 ];
 const leavannySources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/leavanny','https://mmobreeder.com/pokemon/leavanny']);
 const leavanny=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Razor Leaf","GRASS","Physical",55,95,25],
  [1,"String Shot","BUG","Status",null,95,40],
  [1,"False Swipe","NORMAL","Physical",40,100,40],
  [1,"Bug Bite","BUG","Physical",60,100,20],
  [8,"Bug Bite","BUG","Physical",60,100,20],
  [15,"Razor Leaf","GRASS","Physical",55,95,25],
  [22,"Struggle Bug","BUG","Special",50,100,20],
  [29,"Slash","NORMAL","Physical",70,100,20],
  [32,"Helping Hand","NORMAL","Status",null,null,20],
  [36,"Leaf Blade","GRASS","Physical",90,100,15],
  [39,"X-Scissor","BUG","Physical",80,100,15],
  [43,"Entrainment","NORMAL","Status",null,100,15],
  [46,"Swords Dance","NORMAL","Status",null,null,20],
  [50,"Leaf Storm","GRASS","Special",130,90,5]
 ];
 const venipedeSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/venipede','https://mmobreeder.com/pokemon/venipede']);
 const venipede=[
  [1,"Poison Sting","POISON","Physical",15,100,35],
  [1,"Defense Curl","NORMAL","Status",null,null,40],
  [1,"Rollout","ROCK","Physical",30,90,20],
  [1,"Leer","NORMAL","Status",null,100,30],
  [4,"Rollout","ROCK","Physical",30,90,20],
  [5,"Poison Sting","POISON","Physical",15,100,35],
  [8,"Protect","NORMAL","Status",null,null,10],
  [12,"Pursuit","DARK","Physical",40,100,20],
  [12,"Poison Tail","POISON","Physical",50,100,25],
  [16,"Screech","NORMAL","Status",null,85,40],
  [20,"Bug Bite","BUG","Physical",60,100,20],
  [20,"Pin Missile","BUG","Physical",25,95,20],
  [24,"Venoshock","POISON","Special",65,100,10],
  [24,"Take Down","NORMAL","Physical",90,85,20],
  [28,"Poison Jab","POISON","Physical",80,100,20],
  [32,"Agility","PSYCHIC","Status",null,null,30],
  [33,"Steamroller","BUG","Physical",65,100,20],
  [36,"Toxic","POISON","Status",null,90,10],
  [40,"Rock Climb","NORMAL","Physical",90,85,20],
  [44,"Double-Edge","NORMAL","Physical",120,100,15]
 ];
 const whirlipedeSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/whirlipede','https://mmobreeder.com/pokemon/whirlipede']);
 const whirlipede=[
  [1,"Poison Sting","POISON","Physical",15,100,35],
  [1,"Screech","NORMAL","Status",null,85,40],
  [1,"Defense Curl","NORMAL","Status",null,null,40],
  [1,"Protect","NORMAL","Status",null,null,10],
  [1,"Rollout","ROCK","Physical",30,90,20],
  [1,"Iron Defense","STEEL","Status",null,null,15],
  [1,"Leer","NORMAL","Status",null,100,30],
  [5,"Poison Sting","POISON","Physical",15,100,35],
  [8,"Protect","NORMAL","Status",null,null,10],
  [12,"Pursuit","DARK","Physical",40,100,20],
  [12,"Poison Tail","POISON","Physical",50,100,25],
  [16,"Screech","NORMAL","Status",null,85,40],
  [20,"Bug Bite","BUG","Physical",60,100,20],
  [20,"Pin Missile","BUG","Physical",25,95,20],
  [22,"Iron Defense","STEEL","Status",null,null,15],
  [24,"Take Down","NORMAL","Physical",90,85,20],
  [26,"Venoshock","POISON","Special",65,100,10],
  [28,"Poison Jab","POISON","Physical",80,100,20],
  [36,"Toxic","POISON","Status",null,90,10],
  [37,"Steamroller","BUG","Physical",65,100,20],
  [38,"Agility","PSYCHIC","Status",null,null,30],
  [46,"Rock Climb","NORMAL","Physical",90,85,20],
  [52,"Double-Edge","NORMAL","Physical",120,100,15]
 ];
 const scolipedeSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/scolipede','https://mmobreeder.com/pokemon/scolipede']);
 const scolipede=[
  [1,"Poison Sting","POISON","Physical",15,100,35],
  [1,"Screech","NORMAL","Status",null,85,40],
  [1,"Defense Curl","NORMAL","Status",null,null,40],
  [1,"Protect","NORMAL","Status",null,null,10],
  [1,"Rollout","ROCK","Physical",30,90,20],
  [1,"Megahorn","BUG","Physical",120,85,10],
  [1,"Baton Pass","NORMAL","Status",null,null,40],
  [1,"Iron Defense","STEEL","Status",null,null,15],
  [1,"Leer","NORMAL","Status",null,100,30],
  [5,"Poison Sting","POISON","Physical",15,100,35],
  [8,"Protect","NORMAL","Status",null,null,10],
  [12,"Pursuit","DARK","Physical",40,100,20],
  [12,"Poison Tail","POISON","Physical",50,100,25],
  [16,"Screech","NORMAL","Status",null,85,40],
  [20,"Bug Bite","BUG","Physical",60,100,20],
  [20,"Pin Missile","BUG","Physical",25,95,20],
  [24,"Take Down","NORMAL","Physical",90,85,20],
  [26,"Venoshock","POISON","Special",65,100,10],
  [28,"Poison Jab","POISON","Physical",80,100,20],
  [30,"Baton Pass","NORMAL","Status",null,null,40],
  [36,"Toxic","POISON","Status",null,90,10],
  [39,"Steamroller","BUG","Physical",65,100,20],
  [40,"Iron Tail","STEEL","Physical",100,75,15],
  [42,"Agility","PSYCHIC","Status",null,null,30],
  [44,"X-Scissor","BUG","Physical",80,100,15],
  [50,"Rock Climb","NORMAL","Physical",90,85,20],
  [52,"Double-Edge","NORMAL","Physical",120,100,15],
  [56,"Megahorn","BUG","Physical",120,85,10]
 ];
 const cottoneeSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/cottonee','https://mmobreeder.com/pokemon/cottonee']);
 const cottonee=[
  [1,"Absorb","GRASS","Special",20,100,25],
  [1,"Helping Hand","NORMAL","Status",null,null,20],
  [6,"Stun Spore","GRASS","Status",null,75,30],
  [12,"Mega Drain","GRASS","Special",40,100,15],
  [15,"Razor Leaf","GRASS","Physical",55,95,25],
  [18,"Growth","NORMAL","Status",null,null,20],
  [21,"Poison Powder","POISON","Status",null,75,35],
  [24,"Giga Drain","GRASS","Special",75,100,10],
  [27,"Charm","NORMAL","Status",null,100,20],
  [30,"Leech Seed","GRASS","Status",null,90,10],
  [31,"Helping Hand","NORMAL","Status",null,null,20],
  [33,"Cotton Spore","GRASS","Status",null,100,40],
  [36,"Energy Ball","GRASS","Special",90,100,10],
  [39,"Sunny Day","FIRE","Status",null,null,5],
  [42,"Endeavor","NORMAL","Physical",null,100,5],
  [45,"Cotton Guard","GRASS","Status",null,null,10],
  [48,"Solar Beam","GRASS","Special",120,100,10]
 ];
 const whimsicottSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/whimsicott','https://mmobreeder.com/pokemon/whimsicott']);
 const whimsicott=[
  [1,"Gust","FLYING","Special",40,100,35],
  [1,"Absorb","GRASS","Special",20,100,25],
  [1,"Mega Drain","GRASS","Special",40,100,15],
  [1,"Leech Seed","GRASS","Status",null,90,10],
  [1,"Growth","NORMAL","Status",null,null,20],
  [1,"Razor Leaf","GRASS","Physical",55,95,25],
  [1,"Solar Beam","GRASS","Special",120,100,10],
  [1,"Poison Powder","POISON","Status",null,75,35],
  [1,"Stun Spore","GRASS","Status",null,75,30],
  [1,"Cotton Spore","GRASS","Status",null,100,40],
  [1,"Giga Drain","GRASS","Special",75,100,10],
  [1,"Charm","NORMAL","Status",null,100,20],
  [1,"Sunny Day","FIRE","Status",null,null,5],
  [1,"Memento","DARK","Status",null,100,10],
  [1,"Helping Hand","NORMAL","Status",null,null,20],
  [1,"Endeavor","NORMAL","Physical",null,100,5],
  [1,"Tailwind","FLYING","Status",null,null,15],
  [1,"Energy Ball","GRASS","Special",90,100,10],
  [1,"Cotton Guard","GRASS","Status",null,null,10],
  [1,"Hurricane","FLYING","Special",110,70,10],
  [10,"Gust","FLYING","Special",40,100,35],
  [28,"Tailwind","FLYING","Status",null,null,15],
  [46,"Hurricane","FLYING","Special",110,70,10]
 ];
 const petililSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/petilil','https://mmobreeder.com/pokemon/petilil']);
 const petilil=[
  [1,"Absorb","GRASS","Special",20,100,25],
  [1,"Growth","NORMAL","Status",null,null,20],
  [3,"Helping Hand","NORMAL","Status",null,null,20],
  [4,"Growth","NORMAL","Status",null,null,20],
  [6,"Stun Spore","GRASS","Status",null,75,30],
  [9,"Mega Drain","GRASS","Special",40,100,15],
  [12,"Aromatherapy","GRASS","Status",null,null,5],
  [12,"Charm","NORMAL","Status",null,100,20],
  [15,"Magical Leaf","GRASS","Special",60,null,20],
  [15,"Poison Powder","POISON","Status",null,75,35],
  [18,"Sleep Powder","GRASS","Status",null,75,15],
  [21,"Giga Drain","GRASS","Special",75,100,10],
  [24,"Leech Seed","GRASS","Status",null,90,10],
  [27,"After You","NORMAL","Status",null,null,15],
  [30,"Energy Ball","GRASS","Special",90,100,10],
  [33,"Synthesis","GRASS","Status",null,null,5],
  [36,"Sunny Day","FIRE","Status",null,null,5],
  [37,"Recover","NORMAL","Status",null,null,5],
  [39,"Entrainment","NORMAL","Status",null,100,15],
  [42,"Leaf Storm","GRASS","Special",130,90,5]
 ];
 const lilligantSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/lilligant','https://mmobreeder.com/pokemon/lilligant']);
 const lilligant=[
  [1,"Absorb","GRASS","Special",20,100,25],
  [1,"Growth","NORMAL","Status",null,null,20],
  [1,"Leech Seed","GRASS","Status",null,90,10],
  [1,"Stun Spore","GRASS","Status",null,75,30],
  [1,"Sleep Powder","GRASS","Status",null,75,15],
  [1,"Giga Drain","GRASS","Special",75,100,10],
  [1,"Synthesis","GRASS","Status",null,null,5],
  [1,"Mega Drain","GRASS","Special",40,100,15],
  [1,"Sunny Day","FIRE","Status",null,null,5],
  [1,"Helping Hand","NORMAL","Status",null,null,20],
  [1,"Teeter Dance","NORMAL","Status",null,100,20],
  [1,"Aromatherapy","GRASS","Status",null,null,5],
  [1,"Magical Leaf","GRASS","Special",60,null,20],
  [1,"Energy Ball","GRASS","Special",90,100,10],
  [1,"Leaf Storm","GRASS","Special",130,90,5],
  [1,"Quiver Dance","BUG","Status",null,null,20],
  [1,"Entrainment","NORMAL","Status",null,100,15],
  [1,"After You","NORMAL","Status",null,null,15],
  [1,"Charm","NORMAL","Status",null,100,20],
  [5,"Magical Leaf","GRASS","Special",60,null,20],
  [10,"Teeter Dance","NORMAL","Status",null,100,20],
  [28,"Quiver Dance","BUG","Status",null,null,20],
  [46,"Petal Dance","GRASS","Special",120,100,10]
 ];
 const foongusSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/foongus','https://mmobreeder.com/pokemon/foongus']);
 const foongus=[
  [1,"Absorb","GRASS","Special",20,100,25],
  [1,"Astonish","GHOST","Physical",30,100,15],
  [1,"Growth","NORMAL","Status",null,null,20],
  [1,"Stun Spore","GRASS","Status",null,75,30],
  [4,"Growth","NORMAL","Status",null,null,20],
  [8,"Stun Spore","GRASS","Status",null,75,30],
  [8,"Astonish","GHOST","Physical",30,100,15],
  [10,"Rollout","ROCK","Physical",30,90,20],
  [12,"Mega Drain","GRASS","Special",40,100,15],
  [12,"Bide","NORMAL","Physical",null,null,10],
  [14,"Magical Leaf","GRASS","Special",60,null,20],
  [16,"Synthesis","GRASS","Status",null,null,5],
  [20,"Feint Attack","DARK","Physical",60,null,20],
  [20,"Clear Smog","POISON","Special",50,null,15],
  [22,"Toxic Spikes","POISON","Status",null,null,20],
  [24,"Sweet Scent","NORMAL","Status",null,100,20],
  [28,"Giga Drain","GRASS","Special",75,100,10],
  [32,"Ingrain","GRASS","Status",null,null,20],
  [36,"Toxic","POISON","Status",null,90,10],
  [40,"Rage Powder","BUG","Status",null,null,20],
  [44,"Solar Beam","GRASS","Special",120,100,10],
  [48,"Spore","GRASS","Status",null,100,15],
  [62,"Leaf Storm","GRASS","Special",130,90,5]
 ];
 const amoongussSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/amoonguss','https://mmobreeder.com/pokemon/amoonguss']);
 const amoonguss=[
  [1,"Absorb","GRASS","Special",20,100,25],
  [1,"Growth","NORMAL","Status",null,null,20],
  [1,"Stun Spore","GRASS","Status",null,75,30],
  [1,"Bide","NORMAL","Physical",null,null,10],
  [1,"Astonish","GHOST","Physical",30,100,15],
  [6,"Growth","NORMAL","Status",null,null,20],
  [8,"Astonish","GHOST","Physical",30,100,15],
  [10,"Rollout","ROCK","Physical",30,90,20],
  [12,"Mega Drain","GRASS","Special",40,100,15],
  [12,"Bide","NORMAL","Physical",null,null,10],
  [14,"Magical Leaf","GRASS","Special",60,null,20],
  [16,"Synthesis","GRASS","Status",null,null,5],
  [20,"Feint Attack","DARK","Physical",60,null,20],
  [20,"Clear Smog","POISON","Special",50,null,15],
  [22,"Toxic Spikes","POISON","Status",null,null,20],
  [24,"Sweet Scent","NORMAL","Status",null,100,20],
  [28,"Giga Drain","GRASS","Special",75,100,10],
  [32,"Ingrain","GRASS","Status",null,null,20],
  [36,"Toxic","POISON","Status",null,90,10],
  [42,"Rage Powder","BUG","Status",null,null,20],
  [48,"Solar Beam","GRASS","Special",120,100,10],
  [54,"Spore","GRASS","Status",null,100,15],
  [62,"Leaf Storm","GRASS","Special",130,90,5]
 ];
 const ferroseedSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/ferroseed','https://mmobreeder.com/pokemon/ferroseed']);
 const ferroseed=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Harden","NORMAL","Status",null,null,30],
  [5,"Metal Claw","STEEL","Physical",50,95,35],
  [6,"Rollout","ROCK","Physical",30,90,20],
  [10,"Pin Missile","BUG","Physical",25,95,20],
  [15,"Ingrain","GRASS","Status",null,null,20],
  [20,"Flash Cannon","STEEL","Special",80,100,10],
  [25,"Iron Head","STEEL","Physical",80,100,15],
  [30,"Self-Destruct","NORMAL","Physical",200,100,5],
  [30,"Mirror Shot","STEEL","Special",65,85,10],
  [35,"Iron Defense","STEEL","Status",null,null,15],
  [41,"Curse","GHOST","Status",null,null,10],
  [45,"Gyro Ball","STEEL","Physical",null,100,5],
  [47,"Payback","DARK","Physical",50,100,10],
  [50,"Explosion","NORMAL","Physical",250,100,5]
 ];
 const ferrothornSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/ferrothorn','https://mmobreeder.com/pokemon/ferrothorn']);
 const ferrothorn=[
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [1,"Pin Missile","BUG","Physical",25,95,20],
  [1,"Harden","NORMAL","Status",null,null,30],
  [1,"Curse","GHOST","Status",null,null,10],
  [1,"Rollout","ROCK","Physical",30,90,20],
  [1,"Metal Claw","STEEL","Physical",50,95,35],
  [1,"Rock Climb","NORMAL","Physical",90,85,20],
  [1,"Power Whip","GRASS","Physical",120,85,10],
  [6,"Rollout","ROCK","Physical",30,90,20],
  [14,"Metal Claw","STEEL","Physical",50,95,35],
  [15,"Ingrain","GRASS","Status",null,null,20],
  [18,"Pin Missile","BUG","Physical",25,95,20],
  [20,"Flash Cannon","STEEL","Special",80,100,10],
  [25,"Iron Head","STEEL","Physical",80,100,15],
  [30,"Self-Destruct","NORMAL","Physical",200,100,5],
  [30,"Mirror Shot","STEEL","Special",65,85,10],
  [35,"Iron Defense","STEEL","Status",null,null,15],
  [40,"Power Whip","GRASS","Physical",120,85,10],
  [43,"Curse","GHOST","Status",null,null,10],
  [49,"Gyro Ball","STEEL","Physical",null,100,5],
  [53,"Payback","DARK","Physical",50,100,10],
  [56,"Explosion","NORMAL","Physical",250,100,5]
 ];
 const minccinoSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/minccino','https://mmobreeder.com/pokemon/minccino']);
 const minccino=[
  [1,"Pound","NORMAL","Physical",40,100,35],
  [3,"Growl","NORMAL","Status",null,100,40],
  [4,"Helping Hand","NORMAL","Status",null,null,20],
  [8,"Echoed Voice","NORMAL","Special",40,100,15],
  [12,"Sing","NORMAL","Status",null,55,15],
  [13,"Double Slap","NORMAL","Physical",15,85,10],
  [16,"Charm","NORMAL","Status",null,100,20],
  [20,"Swift","NORMAL","Special",60,null,20],
  [24,"Encore","NORMAL","Status",null,100,5],
  [28,"After You","NORMAL","Status",null,null,15],
  [31,"Wake-Up Slap","FIGHTING","Physical",70,100,10],
  [32,"Tail Slap","NORMAL","Physical",25,85,10],
  [36,"Tickle","NORMAL","Status",null,100,20],
  [39,"Captivate","NORMAL","Status",null,100,20],
  [40,"Slam","NORMAL","Physical",80,75,20],
  [44,"Hyper Voice","NORMAL","Special",90,100,10],
  [48,"Last Resort","NORMAL","Physical",140,100,5]
 ];
 const cinccinoSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/cinccino','https://mmobreeder.com/pokemon/cinccino']);
 const cinccino=[
  [1,"Pound","NORMAL","Physical",40,100,35],
  [1,"Slam","NORMAL","Physical",80,75,20],
  [1,"Sing","NORMAL","Status",null,55,15],
  [1,"Swift","NORMAL","Special",60,null,20],
  [1,"Charm","NORMAL","Status",null,100,20],
  [1,"Encore","NORMAL","Status",null,100,5],
  [1,"Helping Hand","NORMAL","Status",null,null,20],
  [1,"Hyper Voice","NORMAL","Special",90,100,10],
  [1,"Tickle","NORMAL","Status",null,100,20],
  [1,"Bullet Seed","GRASS","Physical",25,100,30],
  [1,"Rock Blast","ROCK","Physical",25,90,10],
  [1,"Last Resort","NORMAL","Physical",140,100,5],
  [1,"After You","NORMAL","Status",null,null,15],
  [1,"Echoed Voice","NORMAL","Special",40,100,15]
 ];
 const pidoveSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/pidove','https://mmobreeder.com/pokemon/pidove']);
 const pidove=[
  [1,"Gust","FLYING","Special",40,100,35],
  [1,"Growl","NORMAL","Status",null,100,40],
  [4,"Leer","NORMAL","Status",null,100,30],
  [4,"Growl","NORMAL","Status",null,100,40],
  [8,"Quick Attack","NORMAL","Physical",40,100,30],
  [12,"Taunt","DARK","Status",null,100,20],
  [16,"Air Cutter","FLYING","Special",60,95,25],
  [20,"Swagger","NORMAL","Status",null,85,15],
  [24,"Feather Dance","FLYING","Status",null,100,15],
  [28,"Detect","FIGHTING","Status",null,null,5],
  [32,"Razor Wind","NORMAL","Special",80,100,10],
  [32,"Air Slash","FLYING","Special",75,95,15],
  [36,"Roost","FLYING","Status",null,null,5],
  [40,"Tailwind","FLYING","Status",null,null,15],
  [43,"Facade","NORMAL","Physical",70,100,20],
  [44,"Sky Attack","FLYING","Physical",140,90,5]
 ];
 const tranquillSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/tranquill','https://mmobreeder.com/pokemon/tranquill']);
 const tranquill=[
  [1,"Gust","FLYING","Special",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Growl","NORMAL","Status",null,100,40],
  [1,"Quick Attack","NORMAL","Physical",40,100,30],
  [4,"Growl","NORMAL","Status",null,100,40],
  [8,"Leer","NORMAL","Status",null,100,30],
  [11,"Quick Attack","NORMAL","Physical",40,100,30],
  [12,"Taunt","DARK","Status",null,100,20],
  [16,"Air Cutter","FLYING","Special",60,95,25],
  [20,"Swagger","NORMAL","Status",null,85,15],
  [26,"Feather Dance","FLYING","Status",null,100,15],
  [34,"Detect","FIGHTING","Status",null,null,5],
  [36,"Razor Wind","NORMAL","Special",80,100,10],
  [38,"Air Slash","FLYING","Special",75,95,15],
  [44,"Roost","FLYING","Status",null,null,5],
  [50,"Facade","NORMAL","Physical",70,100,20],
  [50,"Tailwind","FLYING","Status",null,null,15],
  [56,"Sky Attack","FLYING","Physical",140,90,5]
 ];
 const unfezantSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/unfezant','https://mmobreeder.com/pokemon/unfezant']);
 const unfezant=[
  [1,"Gust","FLYING","Special",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Growl","NORMAL","Status",null,100,40],
  [1,"Quick Attack","NORMAL","Physical",40,100,30],
  [4,"Growl","NORMAL","Status",null,100,40],
  [8,"Leer","NORMAL","Status",null,100,30],
  [11,"Quick Attack","NORMAL","Physical",40,100,30],
  [12,"Taunt","DARK","Status",null,100,20],
  [16,"Air Cutter","FLYING","Special",60,95,25],
  [20,"Swagger","NORMAL","Status",null,85,15],
  [26,"Feather Dance","FLYING","Status",null,100,15],
  [36,"Detect","FIGHTING","Status",null,null,5],
  [38,"Razor Wind","NORMAL","Special",80,100,10],
  [42,"Air Slash","FLYING","Special",75,95,15],
  [50,"Roost","FLYING","Status",null,null,5],
  [55,"Facade","NORMAL","Physical",70,100,20],
  [58,"Tailwind","FLYING","Status",null,null,15],
  [66,"Sky Attack","FLYING","Physical",140,90,5]
 ];
 const woobatSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/woobat','https://mmobreeder.com/pokemon/woobat']);
 const woobat=[
  [1,"Gust","FLYING","Special",40,100,35],
  [1,"Confusion","PSYCHIC","Special",50,100,25],
  [1,"Attract","NORMAL","Status",null,100,15],
  [4,"Odor Sleuth","NORMAL","Status",null,null,40],
  [5,"Confusion","PSYCHIC","Special",50,100,25],
  [8,"Gust","FLYING","Special",40,100,35],
  [10,"Endeavor","NORMAL","Physical",null,100,5],
  [15,"Air Cutter","FLYING","Special",60,95,25],
  [15,"Heart Stamp","PSYCHIC","Physical",60,100,25],
  [20,"Imprison","PSYCHIC","Status",null,null,10],
  [25,"Attract","NORMAL","Status",null,100,15],
  [25,"Assurance","DARK","Physical",60,100,10],
  [30,"Amnesia","PSYCHIC","Status",null,null,20],
  [35,"Air Slash","FLYING","Special",75,95,15],
  [40,"Psychic","PSYCHIC","Special",90,100,10],
  [45,"Calm Mind","PSYCHIC","Status",null,null,20],
  [50,"Future Sight","PSYCHIC","Special",120,100,10],
  [55,"Simple Beam","NORMAL","Status",null,100,15]
 ];
 const swoobatSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/swoobat','https://mmobreeder.com/pokemon/swoobat']);
 const swoobat=[
  [1,"Gust","FLYING","Special",40,100,35],
  [1,"Confusion","PSYCHIC","Special",50,100,25],
  [1,"Attract","NORMAL","Status",null,100,15],
  [1,"Endeavor","NORMAL","Physical",null,100,5],
  [1,"Odor Sleuth","NORMAL","Status",null,null,40],
  [1,"Assurance","DARK","Physical",60,100,10],
  [4,"Odor Sleuth","NORMAL","Status",null,null,40],
  [8,"Gust","FLYING","Special",40,100,35],
  [15,"Air Cutter","FLYING","Special",60,95,25],
  [15,"Heart Stamp","PSYCHIC","Physical",60,100,25],
  [20,"Imprison","PSYCHIC","Status",null,null,10],
  [25,"Attract","NORMAL","Status",null,100,15],
  [25,"Assurance","DARK","Physical",60,100,10],
  [30,"Amnesia","PSYCHIC","Status",null,null,20],
  [35,"Air Slash","FLYING","Special",75,95,15],
  [40,"Psychic","PSYCHIC","Special",90,100,10],
  [45,"Calm Mind","PSYCHIC","Status",null,null,20],
  [47,"Endeavor","NORMAL","Physical",null,100,5],
  [50,"Future Sight","PSYCHIC","Special",120,100,10],
  [55,"Simple Beam","NORMAL","Status",null,100,15]
 ];
 const tympoleSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/tympole','https://mmobreeder.com/pokemon/tympole']);
 const tympole=[
  [1,"Growl","NORMAL","Status",null,100,40],
  [1,"Bubble","WATER","Special",40,100,30],
  [1,"Echoed Voice","NORMAL","Special",40,100,15],
  [4,"Acid","POISON","Special",40,100,30],
  [8,"Supersonic","NORMAL","Status",null,55,20],
  [12,"Mud Shot","GROUND","Special",55,95,15],
  [16,"Round","NORMAL","Special",60,100,15],
  [20,"Bubble Beam","WATER","Special",65,100,20],
  [24,"Flail","NORMAL","Physical",null,100,15],
  [28,"Uproar","NORMAL","Special",90,100,10],
  [32,"Aqua Ring","WATER","Status",null,null,20],
  [36,"Hyper Voice","NORMAL","Special",90,100,10],
  [38,"Echoed Voice","NORMAL","Special",40,100,15],
  [40,"Muddy Water","WATER","Special",90,85,10],
  [44,"Rain Dance","WATER","Status",null,null,5],
  [48,"Hydro Pump","WATER","Special",110,80,5]
 ];
 const palpitoadSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/palpitoad','https://mmobreeder.com/pokemon/palpitoad']);
 const palpitoad=[
  [1,"Growl","NORMAL","Status",null,100,40],
  [1,"Supersonic","NORMAL","Status",null,55,20],
  [1,"Acid","POISON","Special",40,100,30],
  [1,"Bubble","WATER","Special",40,100,30],
  [1,"Round","NORMAL","Special",60,100,15],
  [1,"Echoed Voice","NORMAL","Special",40,100,15],
  [5,"Supersonic","NORMAL","Status",null,55,20],
  [12,"Mud Shot","GROUND","Special",55,95,15],
  [16,"Round","NORMAL","Special",60,100,15],
  [20,"Bubble Beam","WATER","Special",65,100,20],
  [24,"Flail","NORMAL","Physical",null,100,15],
  [30,"Uproar","NORMAL","Special",90,100,10],
  [37,"Aqua Ring","WATER","Status",null,null,20],
  [42,"Hyper Voice","NORMAL","Special",90,100,10],
  [42,"Echoed Voice","NORMAL","Special",40,100,15],
  [48,"Muddy Water","WATER","Special",90,85,10],
  [54,"Rain Dance","WATER","Status",null,null,5],
  [60,"Hydro Pump","WATER","Special",110,80,5]
 ];
 const seismitoadSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/seismitoad','https://mmobreeder.com/pokemon/seismitoad']);
 const seismitoad=[
  [1,"Growl","NORMAL","Status",null,100,40],
  [1,"Supersonic","NORMAL","Status",null,55,20],
  [1,"Acid","POISON","Special",40,100,30],
  [1,"Bubble","WATER","Special",40,100,30],
  [1,"Gastro Acid","POISON","Status",null,100,10],
  [1,"Drain Punch","FIGHTING","Physical",75,100,10],
  [1,"Round","NORMAL","Special",60,100,15],
  [1,"Echoed Voice","NORMAL","Special",40,100,15],
  [5,"Supersonic","NORMAL","Status",null,55,20],
  [12,"Mud Shot","GROUND","Special",55,95,15],
  [16,"Round","NORMAL","Special",60,100,15],
  [20,"Bubble Beam","WATER","Special",65,100,20],
  [24,"Flail","NORMAL","Physical",null,100,15],
  [30,"Uproar","NORMAL","Special",90,100,10],
  [36,"Acid","POISON","Special",40,100,30],
  [39,"Aqua Ring","WATER","Status",null,null,20],
  [44,"Drain Punch","FIGHTING","Physical",75,100,10],
  [46,"Hyper Voice","NORMAL","Special",90,100,10],
  [49,"Echoed Voice","NORMAL","Special",40,100,15],
  [54,"Muddy Water","WATER","Special",90,85,10],
  [62,"Rain Dance","WATER","Status",null,null,5],
  [70,"Hydro Pump","WATER","Special",110,80,5]
 ];
 const timburrSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/timburr','https://mmobreeder.com/pokemon/timburr']);
 const timburr=[
  [1,"Pound","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [4,"Low Kick","FIGHTING","Physical",null,100,20],
  [8,"Rock Throw","ROCK","Physical",50,90,15],
  [8,"Bide","NORMAL","Physical",null,null,10],
  [12,"Focus Energy","NORMAL","Status",null,null,30],
  [16,"Bulk Up","FIGHTING","Status",null,null,20],
  [20,"Rock Slide","ROCK","Physical",75,90,10],
  [20,"Wake-Up Slap","FIGHTING","Physical",70,100,10],
  [24,"Slam","NORMAL","Physical",80,75,20],
  [24,"Chip Away","NORMAL","Physical",70,100,20],
  [28,"Scary Face","NORMAL","Status",null,100,10],
  [32,"Dynamic Punch","FIGHTING","Physical",100,50,5],
  [36,"Hammer Arm","FIGHTING","Physical",100,90,10],
  [40,"Stone Edge","ROCK","Physical",100,80,5],
  [44,"Superpower","FIGHTING","Physical",120,100,5],
  [48,"Focus Punch","FIGHTING","Physical",150,100,20]
 ];
 const gurdurrSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/gurdurr','https://mmobreeder.com/pokemon/gurdurr']);
 const gurdurr=[
  [1,"Pound","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Low Kick","FIGHTING","Physical",null,100,20],
  [1,"Rock Throw","ROCK","Physical",50,90,15],
  [1,"Focus Energy","NORMAL","Status",null,null,30],
  [1,"Bide","NORMAL","Physical",null,null,10],
  [8,"Bide","NORMAL","Physical",null,null,10],
  [12,"Low Kick","FIGHTING","Physical",null,100,20],
  [12,"Focus Energy","NORMAL","Status",null,null,30],
  [16,"Rock Throw","ROCK","Physical",50,90,15],
  [16,"Bulk Up","FIGHTING","Status",null,null,20],
  [20,"Rock Slide","ROCK","Physical",75,90,10],
  [20,"Wake-Up Slap","FIGHTING","Physical",70,100,10],
  [24,"Slam","NORMAL","Physical",80,75,20],
  [24,"Chip Away","NORMAL","Physical",70,100,20],
  [30,"Scary Face","NORMAL","Status",null,100,10],
  [36,"Dynamic Punch","FIGHTING","Physical",100,50,5],
  [42,"Hammer Arm","FIGHTING","Physical",100,90,10],
  [48,"Stone Edge","ROCK","Physical",100,80,5],
  [54,"Superpower","FIGHTING","Physical",120,100,5],
  [60,"Focus Punch","FIGHTING","Physical",150,100,20]
 ];
 const conkeldurrSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/conkeldurr','https://mmobreeder.com/pokemon/conkeldurr']);
 const conkeldurr=[
  [1,"Pound","NORMAL","Physical",40,100,35],
  [1,"Leer","NORMAL","Status",null,100,30],
  [1,"Low Kick","FIGHTING","Physical",null,100,20],
  [1,"Rock Throw","ROCK","Physical",50,90,15],
  [1,"Focus Energy","NORMAL","Status",null,null,30],
  [1,"Bide","NORMAL","Physical",null,null,10],
  [8,"Bide","NORMAL","Physical",null,null,10],
  [12,"Low Kick","FIGHTING","Physical",null,100,20],
  [12,"Focus Energy","NORMAL","Status",null,null,30],
  [16,"Rock Throw","ROCK","Physical",50,90,15],
  [16,"Bulk Up","FIGHTING","Status",null,null,20],
  [20,"Rock Slide","ROCK","Physical",75,90,10],
  [20,"Wake-Up Slap","FIGHTING","Physical",70,100,10],
  [24,"Slam","NORMAL","Physical",80,75,20],
  [24,"Chip Away","NORMAL","Physical",70,100,20],
  [30,"Scary Face","NORMAL","Status",null,100,10],
  [36,"Dynamic Punch","FIGHTING","Physical",100,50,5],
  [42,"Hammer Arm","FIGHTING","Physical",100,90,10],
  [48,"Stone Edge","ROCK","Physical",100,80,5],
  [54,"Superpower","FIGHTING","Physical",120,100,5],
  [60,"Focus Punch","FIGHTING","Physical",150,100,20]
 ];
 const dwebbleSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/dwebble','https://mmobreeder.com/pokemon/dwebble']);
 const dwebble=[
  [1,"Sand Attack","GROUND","Status",null,100,15],
  [1,"Fury Cutter","BUG","Physical",40,95,20],
  [4,"Withdraw","WATER","Status",null,null,40],
  [8,"Smack Down","ROCK","Physical",50,100,15],
  [11,"Sand Attack","GROUND","Status",null,100,15],
  [12,"Bug Bite","BUG","Physical",60,100,20],
  [13,"Feint Attack","DARK","Physical",60,null,20],
  [16,"Flail","NORMAL","Physical",null,100,15],
  [20,"Slash","NORMAL","Physical",70,100,20],
  [24,"Rock Slide","ROCK","Physical",75,90,10],
  [28,"Stealth Rock","ROCK","Status",null,null,20],
  [32,"Rock Blast","ROCK","Physical",25,90,10],
  [36,"X-Scissor","BUG","Physical",80,100,15],
  [40,"Rock Polish","ROCK","Status",null,null,20],
  [44,"Shell Smash","NORMAL","Status",null,null,15],
  [48,"Rock Wrecker","ROCK","Physical",150,90,5]
 ];
 const crustleSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/crustle','https://mmobreeder.com/pokemon/crustle']);
 const crustle=[
  [1,"Sand Attack","GROUND","Status",null,100,15],
  [1,"Withdraw","WATER","Status",null,null,40],
  [1,"Fury Cutter","BUG","Physical",40,95,20],
  [1,"Rock Blast","ROCK","Physical",25,90,10],
  [1,"Smack Down","ROCK","Physical",50,100,15],
  [1,"Shell Smash","NORMAL","Status",null,null,15],
  [7,"Withdraw","WATER","Status",null,null,40],
  [11,"Sand Attack","GROUND","Status",null,100,15],
  [12,"Bug Bite","BUG","Physical",60,100,20],
  [13,"Feint Attack","DARK","Physical",60,null,20],
  [16,"Flail","NORMAL","Physical",null,100,15],
  [17,"Smack Down","ROCK","Physical",50,100,15],
  [20,"Slash","NORMAL","Physical",70,100,20],
  [24,"Rock Slide","ROCK","Physical",75,90,10],
  [28,"Stealth Rock","ROCK","Status",null,null,20],
  [32,"Rock Blast","ROCK","Physical",25,90,10],
  [38,"X-Scissor","BUG","Physical",80,100,15],
  [44,"Rock Polish","ROCK","Status",null,null,20],
  [50,"Shell Smash","NORMAL","Status",null,null,15],
  [56,"Rock Wrecker","ROCK","Physical",150,90,5]
 ];
 const ducklettSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/ducklett','https://mmobreeder.com/pokemon/ducklett']);
 const ducklett=[
  [1,"Water Gun","WATER","Special",40,100,25],
  [3,"Water Sport","WATER","Status",null,null,15],
  [6,"Defog","FLYING","Status",null,null,15],
  [9,"Wing Attack","FLYING","Physical",60,100,35],
  [13,"Water Pulse","WATER","Special",60,100,20],
  [15,"Aerial Ace","FLYING","Physical",60,null,20],
  [19,"Bubble Beam","WATER","Special",65,100,20],
  [21,"Feather Dance","FLYING","Status",null,100,15],
  [24,"Aqua Ring","WATER","Status",null,null,20],
  [27,"Air Slash","FLYING","Special",75,95,15],
  [30,"Roost","FLYING","Status",null,null,5],
  [34,"Rain Dance","WATER","Status",null,null,5],
  [37,"Tailwind","FLYING","Status",null,null,15],
  [41,"Brave Bird","FLYING","Physical",120,100,15],
  [46,"Hurricane","FLYING","Special",110,70,10]
 ];
 const swannaSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/swanna','https://mmobreeder.com/pokemon/swanna']);
 const swanna=[
  [1,"Wing Attack","FLYING","Physical",60,100,35],
  [1,"Water Gun","WATER","Special",40,100,25],
  [1,"Water Sport","WATER","Status",null,null,15],
  [1,"Defog","FLYING","Status",null,null,15],
  [3,"Water Sport","WATER","Status",null,null,15],
  [6,"Defog","FLYING","Status",null,null,15],
  [9,"Wing Attack","FLYING","Physical",60,100,35],
  [13,"Water Pulse","WATER","Special",60,100,20],
  [15,"Aerial Ace","FLYING","Physical",60,null,20],
  [19,"Bubble Beam","WATER","Special",65,100,20],
  [21,"Feather Dance","FLYING","Status",null,100,15],
  [24,"Aqua Ring","WATER","Status",null,null,20],
  [27,"Air Slash","FLYING","Special",75,95,15],
  [30,"Roost","FLYING","Status",null,null,5],
  [34,"Rain Dance","WATER","Status",null,null,5],
  [40,"Tailwind","FLYING","Status",null,null,15],
  [47,"Brave Bird","FLYING","Physical",120,100,15],
  [55,"Hurricane","FLYING","Special",110,70,10]
 ];
 const solosisSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/solosis','https://mmobreeder.com/pokemon/solosis']);
 const solosis=[
  [1,"Confusion","PSYCHIC","Special",50,100,25],
  [1,"Psywave","PSYCHIC","Special",null,100,15],
  [1,"Protect","NORMAL","Status",null,null,10],
  [4,"Recover","NORMAL","Status",null,null,5],
  [7,"Rollout","ROCK","Physical",30,90,20],
  [8,"Endeavor","NORMAL","Physical",null,100,5],
  [10,"Snatch","DARK","Status",null,null,10],
  [12,"Psybeam","PSYCHIC","Special",65,100,20],
  [14,"Hidden Power","NORMAL","Special",60,100,15],
  [16,"Charm","NORMAL","Status",null,100,20],
  [20,"Psyshock","PSYCHIC","Special",80,100,10],
  [24,"Light Screen","PSYCHIC","Status",null,null,30],
  [24,"Reflect","PSYCHIC","Status",null,null,20],
  [28,"Ally Switch","PSYCHIC","Status",null,null,15],
  [33,"Pain Split","NORMAL","Status",null,null,20],
  [36,"Psychic","PSYCHIC","Special",90,100,10],
  [40,"Skill Swap","PSYCHIC","Status",null,null,10],
  [44,"Future Sight","PSYCHIC","Special",120,100,10],
  [46,"Heal Block","PSYCHIC","Status",null,100,15],
  [48,"Wonder Room","PSYCHIC","Status",null,null,10]
 ];
 const duosionSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/duosion','https://mmobreeder.com/pokemon/duosion']);
 const duosion=[
  [1,"Confusion","PSYCHIC","Special",50,100,25],
  [1,"Recover","NORMAL","Status",null,null,5],
  [1,"Reflect","PSYCHIC","Status",null,null,20],
  [1,"Psywave","PSYCHIC","Special",null,100,15],
  [1,"Protect","NORMAL","Status",null,null,10],
  [1,"Rollout","ROCK","Physical",30,90,20],
  [1,"Endeavor","NORMAL","Physical",null,100,5],
  [1,"Snatch","DARK","Status",null,null,10],
  [7,"Rollout","ROCK","Physical",30,90,20],
  [10,"Snatch","DARK","Status",null,null,10],
  [12,"Psybeam","PSYCHIC","Special",65,100,20],
  [14,"Hidden Power","NORMAL","Special",60,100,15],
  [16,"Charm","NORMAL","Status",null,100,20],
  [20,"Psyshock","PSYCHIC","Special",80,100,10],
  [24,"Recover","NORMAL","Status",null,null,5],
  [24,"Light Screen","PSYCHIC","Status",null,null,30],
  [24,"Reflect","PSYCHIC","Status",null,null,20],
  [28,"Endeavor","NORMAL","Physical",null,100,5],
  [28,"Ally Switch","PSYCHIC","Status",null,null,15],
  [35,"Pain Split","NORMAL","Status",null,null,20],
  [40,"Psychic","PSYCHIC","Special",90,100,10],
  [46,"Skill Swap","PSYCHIC","Status",null,null,10],
  [50,"Heal Block","PSYCHIC","Status",null,100,15],
  [52,"Future Sight","PSYCHIC","Special",120,100,10],
  [58,"Wonder Room","PSYCHIC","Status",null,null,10]
 ];
 const reuniclusSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/reuniclus','https://mmobreeder.com/pokemon/reuniclus']);
 const reuniclus=[
  [1,"Confusion","PSYCHIC","Special",50,100,25],
  [1,"Recover","NORMAL","Status",null,null,5],
  [1,"Reflect","PSYCHIC","Status",null,null,20],
  [1,"Psywave","PSYCHIC","Special",null,100,15],
  [1,"Protect","NORMAL","Status",null,null,10],
  [1,"Rollout","ROCK","Physical",30,90,20],
  [1,"Endeavor","NORMAL","Physical",null,100,5],
  [1,"Snatch","DARK","Status",null,null,10],
  [1,"Hammer Arm","FIGHTING","Physical",100,90,10],
  [7,"Rollout","ROCK","Physical",30,90,20],
  [10,"Snatch","DARK","Status",null,null,10],
  [12,"Psybeam","PSYCHIC","Special",65,100,20],
  [14,"Hidden Power","NORMAL","Special",60,100,15],
  [16,"Charm","NORMAL","Status",null,100,20],
  [20,"Psyshock","PSYCHIC","Special",80,100,10],
  [24,"Recover","NORMAL","Status",null,null,5],
  [24,"Light Screen","PSYCHIC","Status",null,null,30],
  [24,"Reflect","PSYCHIC","Status",null,null,20],
  [28,"Endeavor","NORMAL","Physical",null,100,5],
  [28,"Ally Switch","PSYCHIC","Status",null,null,15],
  [35,"Pain Split","NORMAL","Status",null,null,20],
  [40,"Psychic","PSYCHIC","Special",90,100,10],
  [41,"Dizzy Punch","NORMAL","Physical",70,100,10],
  [48,"Skill Swap","PSYCHIC","Status",null,null,10],
  [54,"Heal Block","PSYCHIC","Status",null,100,15],
  [56,"Future Sight","PSYCHIC","Special",120,100,10],
  [64,"Wonder Room","PSYCHIC","Status",null,null,10]
 ];
 const gothitaSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/gothita','https://mmobreeder.com/pokemon/gothita']);
 const gothita=[
  [1,"Pound","NORMAL","Physical",40,100,35],
  [1,"Confusion","PSYCHIC","Special",50,100,25],
  [3,"Confusion","PSYCHIC","Special",50,100,25],
  [8,"Tickle","NORMAL","Status",null,100,20],
  [12,"Psybeam","PSYCHIC","Special",65,100,20],
  [14,"Double Slap","NORMAL","Physical",15,85,10],
  [16,"Charm","NORMAL","Status",null,100,20],
  [19,"Embargo","DARK","Status",null,100,15],
  [20,"Psyshock","PSYCHIC","Special",80,100,10],
  [24,"Hypnosis","PSYCHIC","Status",null,60,20],
  [24,"Feint Attack","DARK","Physical",60,null,20],
  [28,"Fake Tears","DARK","Status",null,100,20],
  [33,"Psych Up","NORMAL","Status",null,null,10],
  [33,"Heal Block","PSYCHIC","Status",null,100,15],
  [36,"Psychic","PSYCHIC","Special",90,100,10],
  [40,"Flatter","DARK","Status",null,100,15],
  [40,"Telekinesis","PSYCHIC","Status",null,null,15],
  [44,"Future Sight","PSYCHIC","Special",120,100,10],
  [48,"Magic Room","PSYCHIC","Status",null,null,10]
 ];
 const gothoritaSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/gothorita','https://mmobreeder.com/pokemon/gothorita']);
 const gothorita=[
  [1,"Pound","NORMAL","Physical",40,100,35],
  [1,"Confusion","PSYCHIC","Special",50,100,25],
  [1,"Tickle","NORMAL","Status",null,100,20],
  [3,"Confusion","PSYCHIC","Special",50,100,25],
  [7,"Tickle","NORMAL","Status",null,100,20],
  [12,"Psybeam","PSYCHIC","Special",65,100,20],
  [14,"Double Slap","NORMAL","Physical",15,85,10],
  [16,"Charm","NORMAL","Status",null,100,20],
  [19,"Embargo","DARK","Status",null,100,15],
  [20,"Psyshock","PSYCHIC","Special",80,100,10],
  [24,"Hypnosis","PSYCHIC","Status",null,60,20],
  [24,"Feint Attack","DARK","Physical",60,null,20],
  [28,"Fake Tears","DARK","Status",null,100,20],
  [34,"Heal Block","PSYCHIC","Status",null,100,15],
  [35,"Psych Up","NORMAL","Status",null,null,10],
  [40,"Psychic","PSYCHIC","Special",90,100,10],
  [43,"Telekinesis","PSYCHIC","Status",null,null,15],
  [46,"Flatter","DARK","Status",null,100,15],
  [52,"Future Sight","PSYCHIC","Special",120,100,10],
  [58,"Magic Room","PSYCHIC","Status",null,null,10]
 ];
 const gothitelleSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/gothitelle','https://mmobreeder.com/pokemon/gothitelle']);
 const gothitelle=[
  [1,"Pound","NORMAL","Physical",40,100,35],
  [1,"Confusion","PSYCHIC","Special",50,100,25],
  [1,"Tickle","NORMAL","Status",null,100,20],
  [3,"Confusion","PSYCHIC","Special",50,100,25],
  [7,"Tickle","NORMAL","Status",null,100,20],
  [12,"Psybeam","PSYCHIC","Special",65,100,20],
  [14,"Double Slap","NORMAL","Physical",15,85,10],
  [16,"Charm","NORMAL","Status",null,100,20],
  [19,"Embargo","DARK","Status",null,100,15],
  [20,"Psyshock","PSYCHIC","Special",80,100,10],
  [24,"Hypnosis","PSYCHIC","Status",null,60,20],
  [24,"Feint Attack","DARK","Physical",60,null,20],
  [28,"Fake Tears","DARK","Status",null,100,20],
  [34,"Heal Block","PSYCHIC","Status",null,100,15],
  [35,"Psych Up","NORMAL","Status",null,null,10],
  [40,"Psychic","PSYCHIC","Special",90,100,10],
  [45,"Telekinesis","PSYCHIC","Status",null,null,15],
  [48,"Flatter","DARK","Status",null,100,15],
  [56,"Future Sight","PSYCHIC","Special",120,100,10],
  [64,"Magic Room","PSYCHIC","Status",null,null,10]
 ];
 // The December 16 client fix names Hail as the actual move; Snowscape was a translated display error.
 const hailChangelog='https://forums.pokemmo.com/index.php?/topic/202235-changelog-december-16th-2026/';
 const vanilliteSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/vanillite','https://mmobreeder.com/pokemon/vanillite',hailChangelog]);
 const vanillite=[
  [1,"Harden","NORMAL","Status",null,null,30],
  [1,"Astonish","GHOST","Physical",30,100,15],
  [1,"Icicle Spear","ICE","Physical",25,100,30],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [4,"Harden","NORMAL","Status",null,null,30],
  [4,"Taunt","DARK","Status",null,100,20],
  [7,"Astonish","GHOST","Physical",30,100,15],
  [8,"Mist","ICE","Status",null,null,30],
  [12,"Icy Wind","ICE","Special",55,95,15],
  [16,"Avalanche","ICE","Physical",60,100,10],
  [20,"Hail","ICE","Status",null,null,10],
  [20,"Self-Destruct","NORMAL","Physical",200,100,5],
  [24,"Icicle Spear","ICE","Physical",25,100,30],
  [24,"Icicle Crash","ICE","Physical",85,90,10],
  [26,"Mirror Shot","STEEL","Special",65,85,10],
  [28,"Uproar","NORMAL","Special",90,100,10],
  [32,"Acid Armor","POISON","Status",null,null,20],
  [35,"Ice Beam","ICE","Special",90,100,10],
  [36,"Mirror Coat","PSYCHIC","Special",null,100,20],
  [44,"Blizzard","ICE","Special",110,70,5],
  [46,"Explosion","NORMAL","Physical",250,100,5],
  [48,"Sheer Cold","ICE","Special",null,30,5]
 ];
 const vanillishSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/vanillish','https://mmobreeder.com/pokemon/vanillish',hailChangelog]);
 const vanillish=[
  [1,"Mist","ICE","Status",null,null,30],
  [1,"Harden","NORMAL","Status",null,null,30],
  [1,"Uproar","NORMAL","Special",90,100,10],
  [1,"Taunt","DARK","Status",null,100,20],
  [1,"Astonish","GHOST","Physical",30,100,15],
  [1,"Icicle Spear","ICE","Physical",25,100,30],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [4,"Harden","NORMAL","Status",null,null,30],
  [4,"Taunt","DARK","Status",null,100,20],
  [7,"Astonish","GHOST","Physical",30,100,15],
  [8,"Mist","ICE","Status",null,null,30],
  [12,"Icy Wind","ICE","Special",55,95,15],
  [16,"Avalanche","ICE","Physical",60,100,10],
  [20,"Hail","ICE","Status",null,null,10],
  [20,"Self-Destruct","NORMAL","Physical",200,100,5],
  [24,"Icicle Spear","ICE","Physical",25,100,30],
  [24,"Icicle Crash","ICE","Physical",85,90,10],
  [26,"Mirror Shot","STEEL","Special",65,85,10],
  [28,"Uproar","NORMAL","Special",90,100,10],
  [32,"Acid Armor","POISON","Status",null,null,20],
  [35,"Ice Beam","ICE","Special",90,100,10],
  [38,"Mirror Coat","PSYCHIC","Special",null,100,20],
  [46,"Explosion","NORMAL","Physical",250,100,5],
  [50,"Blizzard","ICE","Special",110,70,5],
  [56,"Sheer Cold","ICE","Special",null,30,5]
 ];
 const vanilluxeSources=Object.freeze(['https://pikammo.fr/Pokemmo/en/pokedex/vanilluxe','https://mmobreeder.com/pokemon/vanilluxe',hailChangelog]);
 const vanilluxe=[
  [1,"Mist","ICE","Status",null,null,30],
  [1,"Harden","NORMAL","Status",null,null,30],
  [1,"Uproar","NORMAL","Special",90,100,10],
  [1,"Taunt","DARK","Status",null,100,20],
  [1,"Astonish","GHOST","Physical",30,100,15],
  [1,"Weather Ball","NORMAL","Special",50,100,10],
  [1,"Sheer Cold","ICE","Special",null,30,5],
  [1,"Icicle Spear","ICE","Physical",25,100,30],
  [1,"Icicle Crash","ICE","Physical",85,90,10],
  [1,"Tackle","NORMAL","Physical",40,100,35],
  [4,"Harden","NORMAL","Status",null,null,30],
  [4,"Taunt","DARK","Status",null,100,20],
  [7,"Astonish","GHOST","Physical",30,100,15],
  [8,"Mist","ICE","Status",null,null,30],
  [12,"Icy Wind","ICE","Special",55,95,15],
  [16,"Avalanche","ICE","Physical",60,100,10],
  [20,"Hail","ICE","Status",null,null,10],
  [20,"Self-Destruct","NORMAL","Physical",200,100,5],
  [24,"Icicle Spear","ICE","Physical",25,100,30],
  [26,"Mirror Shot","STEEL","Special",65,85,10],
  [28,"Uproar","NORMAL","Special",90,100,10],
  [32,"Acid Armor","POISON","Status",null,null,20],
  [35,"Ice Beam","ICE","Special",90,100,10],
  [38,"Mirror Coat","PSYCHIC","Special",null,100,20],
  [46,"Explosion","NORMAL","Physical",250,100,5],
  [52,"Blizzard","ICE","Special",110,70,5],
  [60,"Sheer Cold","ICE","Special",null,30,5]
 ];
 function reviewedLearnset(id){
  const pair=id===1?[reviewedMoveSources,bulbasaur]:id===2?[ivysaurSources,ivysaur]:id===3?[venusaurSources,venusaur]:id===4?[charmanderSources,charmander]:id===5?[charmeleonSources,charmeleon]:id===6?[charizardSources,charizard]:id===25?[pikachuSources,pikachu]:id===7?[squirtleSources,squirtle]:id===8?[wartortleSources,wartortle]:id===9?[blastoiseSources,blastoise]:id===285?[shroomishSources,shroomish]:id===286?[breloomSources,breloom]:id===495?[snivySources,snivy]:id===496?[servineSources,servine]:id===497?[serperiorSources,serperior]:id===498?[tepigSources,tepig]:id===499?[pigniteSources,pignite]:id===500?[emboarSources,emboar]:id===501?[oshawottSources,oshawott]:id===502?[dewottSources,dewott]:id===503?[samurottSources,samurott]:id===504?[patratSources,patrat]:id===505?[watchogSources,watchog]:id===506?[lillipupSources,lillipup]:id===507?[herdierSources,herdier]:id===508?[stoutlandSources,stoutland]:id===522?[blitzleSources,blitzle]:id===523?[zebstrikaSources,zebstrika]:id===524?[roggenrolaSources,roggenrola]:id===525?[boldoreSources,boldore]:id===526?[gigalithSources,gigalith]:id===529?[drilburSources,drilbur]:id===530?[excadrillSources,excadrill]:id===551?[sandileSources,sandile]:id===552?[krokorokSources,krokorok]:id===553?[krookodileSources,krookodile]:id===595?[joltikSources,joltik]:id===596?[galvantulaSources,galvantula]:id===562?[yamaskSources,yamask]:id===563?[cofagrigusSources,cofagrigus]:id===607?[litwickSources,litwick]:id===608?[lampentSources,lampent]:id===609?[chandelureSources,chandelure]:id===610?[axewSources,axew]:id===611?[fraxureSources,fraxure]:id===612?[haxorusSources,haxorus]:id===602?[tynamoSources,tynamo]:id===603?[eelektrikSources,eelektrik]:id===604?[eelektrossSources,eelektross]:id===554?[darumakaSources,darumaka]:id===555?[darmanitanSources,darmanitan]:id===559?[scraggySources,scraggy]:id===560?[scraftySources,scrafty]:id===619?[mienfooSources,mienfoo]:id===620?[mienshaoSources,mienshao]:id===624?[pawniardSources,pawniard]:id===625?[bisharpSources,bisharp]:id===627?[ruffletSources,rufflet]:id===628?[braviarySources,braviary]:id===629?[vullabySources,vullaby]:id===630?[mandibuzzSources,mandibuzz]:id===633?[deinoSources,deino]:id===634?[zweilousSources,zweilous]:id===635?[hydreigonSources,hydreigon]:id===540?[sewaddleSources,sewaddle]:id===541?[swadloonSources,swadloon]:id===542?[leavannySources,leavanny]:id===543?[venipedeSources,venipede]:id===544?[whirlipedeSources,whirlipede]:id===545?[scolipedeSources,scolipede]:id===546?[cottoneeSources,cottonee]:id===547?[whimsicottSources,whimsicott]:id===548?[petililSources,petilil]:id===549?[lilligantSources,lilligant]:id===590?[foongusSources,foongus]:id===591?[amoongussSources,amoonguss]:id===597?[ferroseedSources,ferroseed]:id===598?[ferrothornSources,ferrothorn]:id===572?[minccinoSources,minccino]:id===573?[cinccinoSources,cinccino]:id===519?[pidoveSources,pidove]:id===520?[tranquillSources,tranquill]:id===521?[unfezantSources,unfezant]:id===527?[woobatSources,woobat]:id===528?[swoobatSources,swoobat]:id===535?[tympoleSources,tympole]:id===536?[palpitoadSources,palpitoad]:id===537?[seismitoadSources,seismitoad]:id===532?[timburrSources,timburr]:id===533?[gurdurrSources,gurdurr]:id===534?[conkeldurrSources,conkeldurr]:id===557?[dwebbleSources,dwebble]:id===558?[crustleSources,crustle]:id===580?[ducklettSources,ducklett]:id===581?[swannaSources,swanna]:id===577?[solosisSources,solosis]:id===578?[duosionSources,duosion]:id===579?[reuniclusSources,reuniclus]:id===574?[gothitaSources,gothita]:id===575?[gothoritaSources,gothorita]:id===576?[gothitelleSources,gothitelle]:id===582?[vanilliteSources,vanillite]:id===583?[vanillishSources,vanillish]:id===584?[vanilluxeSources,vanilluxe]:null;
  if(!pair)return null;
  const [sourceURLs,list]=pair;
  return {sourceURLs,rows:list.map(([level,name,type,category,power,accuracy,pp])=>
   ({level,name,type,category,power,accuracy,pp,method:'level',known:true,publicReference:true}))};
 }
 function selectLearnset(id,imported,catalog){
  if(Array.isArray(imported))return {kind:'imported',sourceURLs:[],rows:imported.map(m=>moveDetails(m,catalog.get(m.id)))};
  const ref=reviewedLearnset(id);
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
