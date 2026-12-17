const test=require('node:test');const A=require('../v5-dex-detail.js');
function tests(A){const ok=x=>{if(!x)throw Error('Assertion failed')};let d=A.defense(['POISON','FLYING']);let g=m=>d.find(x=>x.mult===m).types;ok(g(2).join(',')==='ROCK,ELECTRIC,PSYCHIC,ICE');ok(g(.25).join(',')==='FIGHTING,BUG,GRASS');ok(g(.5).join(',')==='POISON');ok(g(0).join(',')==='GROUND');ok(g(4).length===0);ok(A.match('DARK',['STEEL'])===.5&&A.match('GHOST',['STEEL'])===.5);ok(A.match('ICE',['GROUND','FLYING'])===4);ok(A.match('ELECTRIC',['GROUND','WATER'])===0);let p={id:1,evolutions:[{id:2,type:'LEVEL',val:10},{id:3,type:'ITEM',val:2}]},q={id:2,evolutions:[]},r={id:3,evolutions:[]};let i={sp:new Map([[1,p],[2,q],[3,r]]),incoming:new Map([[2,[{species:p,record:p.evolutions[0]}]],[3,[{species:p,record:p.evolutions[1]}]]])};let f=A.family(2,i);ok(f.nodes.length===3&&f.edges.length===2);let s=A.summary({stats:{hp:75,attack:80,defense:70,sp_attack:65,sp_defense:75,speed:90},yields:{ev_speed:2},gender_ratio:127});ok(s.total===455&&s.stats[5].ev===2&&s.genderRaw===127);ok(A.summary({}).total===null);ok(A.genderLabel(127)==='50% male / 50% female');ok(A.genderLabel(255)==='Genderless');ok(A.genderLabel(123)===null);let m=A.moveDetails({id:1,name:'Example',type:'level',level:1},{type:'NORMAL',base_power:0,base_pp:20,base_accuracy:100});ok(m.power===0&&m.pp===20&&m.accuracy===100&&m.level===1);ok(A.moveDetails({id:99,type:'EGG'},undefined).power===null);return 16}
test('type multipliers, Golbat example, family branches and stat summaries',()=>tests(A));

test('public learnset never overwrites or blends an imported species list',()=>{
 const a=require('node:assert/strict'),catalog=new Map([[33,{name:'Tackle',type:'NORMAL',skill_damage_type:'PHYSICAL',base_power:41,base_pp:34,base_accuracy:97}]]);
 const fallback=A.selectLearnset(1,null,catalog);
 a.equal(fallback.kind,'public');a.equal(fallback.rows.length,20);a.equal(fallback.sourceURLs.length,2);
 a.equal(fallback.rows.find(m=>m.name==='Tackle').power,40);
 a.deepEqual(A.selectLearnset(1,[],catalog),{kind:'imported',sourceURLs:[],rows:[]});
 a.deepEqual(A.selectLearnset(650,null,catalog),{kind:'unavailable',sourceURLs:[],rows:[]});
 const imported=A.selectLearnset(1,[{id:33,name:'Tackle',type:'level',level:8},{id:999,name:'Unknown',type:'EGG'}],catalog);
 a.equal(imported.kind,'imported');a.equal(imported.rows.length,2);a.equal(imported.rows[0].power,41);a.equal(imported.rows[0].category,'Physical');a.equal(imported.rows[0].level,8);a.equal(imported.rows[1].power,null);a.equal(imported.rows[1].category,null);
 a.equal(A.moveDetails({id:5},{skill_damage_type:'constructor'}).category,null);
 a.equal(A.moveDetails({id:5},{skill_damage_type:'SPECIAL'}).category,'Special');
 a.equal(A.moveDetails({id:5},{skill_damage_type:'Status',base_power:0}).power,0);
});

test('public ability names cover the 649 base species without promising releases or inferring undisclosed slots',()=>{
 const a=require('node:assert/strict'),R=require('../v5-dex-public-abilities.js');
 const rows=Array.from({length:649},(_,i)=>R.get(i+1));
 a.ok(rows.every(r=>r?.rows.length>0));
 a.equal(rows.flatMap(r=>r.rows).length,1631);
 a.equal(rows.filter(r=>r.rows.some(x=>x.slot==='hidden')).length,575);
 a.equal(rows.flatMap(r=>r.rows).filter(x=>x.slot==='unknown').length,0);
 a.deepEqual(R.get(286).rows.map(x=>[x.name,x.slot,x.slotSource]),[
  ['Effect Spore','ordinary','community'],['Poison Heal','ordinary','community'],['Technician','hidden','community']
 ]);
 a.ok(!R.get(255).rows.some(x=>x.name==='Speed Boost'));
 a.ok(R.get(130).rows.some(x=>x.name==='Moxie'&&x.slot==='hidden'&&x.slotSource==='national'));
 a.equal(R.get(650),null);
});

test('the reviewed Breloom level-up reference is explicit and does not invent TM or egg entries',()=>{
 const a=require('node:assert/strict'),fallback=A.selectLearnset(286,undefined,new Map());
 a.equal(fallback.rows.length,24);
 a.deepEqual(fallback.rows.filter(x=>x.name==='Mach Punch').map(x=>x.level),[1,23]);
 a.deepEqual([fallback.rows[15].power,fallback.rows[15].accuracy,fallback.rows[15].pp],[60,100,10]);
 a.ok(fallback.rows.every(x=>x.method==='level'));
 a.equal(A.selectLearnset(286,[],new Map()).rows.length,0);
});

test('reviewed grass family level-up references preserve methods, repeated levels and imports',()=>{
 const a=require('node:assert/strict'),catalog=new Map();
 for(const [id,count] of [[2,23],[3,24],[285,13]]){const r=A.selectLearnset(id,null,catalog);a.equal(r.kind,'public');a.equal(r.rows.length,count);a.equal(r.sourceURLs.length,2);a.equal(new Set(r.rows.map(m=>m.level+'|'+m.name)).size,count);a.ok(r.rows.every(m=>m.method==='level'&&m.pp>0));a.deepEqual(A.selectLearnset(id,[],catalog),{kind:'imported',sourceURLs:[],rows:[]});}
 const sh=A.reviewedLearnset(285).rows.find(m=>m.name==='Spore');a.deepEqual([sh.level,sh.type,sh.category,sh.power,sh.accuracy,sh.pp],[40,'GRASS','Status',null,100,15]);
 a.deepEqual(A.reviewedLearnset(3).rows.filter(m=>m.name==='Petal Dance').map(m=>m.level),[1,32]);
 a.ok(!A.reviewedLearnset(3).rows.some(m=>m.name==='Power Whip'));
});

test('reviewed Oshawott family keeps each species level and imported overrides distinct',()=>{
 const a=require('node:assert/strict'),catalog=new Map();
 for(const [id,count,aquaTail] of [[501,18,35],[502,21,42],[503,22,46]]){
  const r=A.selectLearnset(id,null,catalog);
  a.equal(r.kind,'public');a.equal(r.rows.length,count);a.equal(r.sourceURLs.length,2);
  a.ok(r.rows.every(x=>x.method==='level'&&x.pp>0));
  a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);
  const m=r.rows.find(x=>x.name==='Aqua Tail');
  a.deepEqual([m.level,m.type,m.category,m.power,m.accuracy,m.pp],[aquaTail,'WATER','Physical',90,90,10]);
  a.deepEqual(A.selectLearnset(id,[],catalog),{kind:'imported',sourceURLs:[],rows:[]});
 }
 const rows=A.reviewedLearnset(503).rows;
 a.deepEqual(rows.filter(x=>x.name==='Slash').map(x=>x.level),[36]);
 a.deepEqual(rows.filter(x=>x.name==='Water Gun').map(x=>x.level),[1,7]);
 a.equal(rows.find(x=>x.name==='Aerial Ace').accuracy,null);
});

test('Charmander family level-up reference preserves each evolution and source priority',()=>{
 const a=require('node:assert/strict'),catalog=new Map();
 for(const [id,count,flamethrower] of [[4,20,24],[5,22,30],[6,34,30]]){
  const ref=A.selectLearnset(id,undefined,catalog);
  a.equal(ref.kind,'public');a.equal(ref.rows.length,count);a.equal(ref.sourceURLs.length,2);
  a.equal(new Set(ref.rows.map(m=>m.level+'|'+m.name)).size,count);
  a.ok(ref.rows.every(m=>m.method==='level'&&m.pp>0&&m.accuracy>0&&m.publicReference));
  a.deepEqual(ref.rows.map(m=>m.level),ref.rows.map(m=>m.level).sort((x,y)=>x-y));
  a.equal(ref.rows.find(m=>m.name==='Flamethrower').level,flamethrower);
  a.deepEqual(A.selectLearnset(id,[],catalog),{kind:'imported',sourceURLs:[],rows:[]});
 }
 a.deepEqual(A.reviewedLearnset(6).rows.filter(m=>m.name==='Wing Attack').map(m=>m.level),[1,36]);
 const move=A.reviewedLearnset(4).rows.find(m=>m.name==='Dragon Rage');
 a.deepEqual([move.power,move.accuracy,move.pp],[null,100,10]);
});

test('reviewed Pikachu and Squirtle family list real level-up facts independently',()=>{
 const a=require('node:assert/strict'),catalog=new Map();
 for(const [id,count,move,level,power,accuracy,pp] of [[25,25,'Thunderbolt',21,90,100,15],[7,21,'Hydro Pump',33,110,80,5],[8,24,'Hydro Pump',45,110,80,5],[9,26,'Hydro Pump',49,110,80,5]]){
  const ref=A.selectLearnset(id,undefined,catalog);
  a.equal(ref.kind,'public');a.equal(ref.rows.length,count);a.equal(ref.sourceURLs.length,2);
  a.equal(new Set(ref.rows.map(m=>m.level+'|'+m.name)).size,count);
  a.deepEqual(ref.rows.map(m=>m.level),ref.rows.map(m=>m.level).sort((x,y)=>x-y));
  const entry=ref.rows.find(m=>m.name===move);a.deepEqual([entry.level,entry.power,entry.accuracy,entry.pp],[level,power,accuracy,pp]);
  a.deepEqual(A.selectLearnset(id,[],catalog),{kind:'imported',sourceURLs:[],rows:[]});
 }
});

test('all three Unova starter families retain species-specific level-up data',()=>{
 const a=require('node:assert/strict'),catalog=new Map();
 for(const [id,count,move,level,power,accuracy,pp] of [[495,16,'Leaf Storm',40,130,90,5],[496,19,'Leaf Storm',48,130,90,5],[497,19,'Leaf Storm',56,130,90,5],[498,21,'Flare Blitz',43,120,100,15],[499,25,'Flare Blitz',50,120,100,15],[500,26,'Flare Blitz',50,120,100,15]]){
  const ref=A.selectLearnset(id,undefined,catalog);
  a.equal(ref.kind,'public');a.equal(ref.rows.length,count);a.equal(ref.sourceURLs.length,2);
  a.equal(new Set(ref.rows.map(m=>m.level+'|'+m.name)).size,count);
  a.deepEqual(ref.rows.map(m=>m.level),ref.rows.map(m=>m.level).sort((x,y)=>x-y));
  const entry=ref.rows.find(m=>m.name===move);
  a.deepEqual([entry.level,entry.power,entry.accuracy,entry.pp],[level,power,accuracy,pp]);
  a.deepEqual(A.selectLearnset(id,[],catalog),{kind:'imported',sourceURLs:[],rows:[]});
 }
});

test('reviewed early Unova encounters preserve distinct levels, metadata and import precedence',()=>{
 const a=require('node:assert/strict'),catalog=new Map();
 for(const [id,count,[level,move,type,category,power,accuracy,pp]] of [[504,17,[41,"Slam","NORMAL","Physical",80,75,20]],[505,25,[50,"Double-Edge","NORMAL","Physical",120,100,15]],[506,13,[48,"Giga Impact","NORMAL","Physical",150,90,5]],[507,16,[66,"Giga Impact","NORMAL","Physical",150,90,5]],[508,19,[78,"Giga Impact","NORMAL","Physical",150,90,5]],[522,13,[40,"Thrash","NORMAL","Physical",120,100,10]],[523,16,[53,"Thrash","NORMAL","Physical",120,100,10]]]){
  const ref=A.selectLearnset(id,undefined,catalog);
  a.equal(ref.kind,'public');a.equal(ref.rows.length,count);a.equal(ref.sourceURLs.length,2);
  a.equal(new Set(ref.rows.map(m=>m.level+'|'+m.name)).size,count);
  a.deepEqual(ref.rows.map(m=>m.level),ref.rows.map(m=>m.level).sort((x,y)=>x-y));
  const m=ref.rows.find(m=>m.name===move&&m.level===level);
  a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,category,power,accuracy,pp]);
  a.deepEqual(A.selectLearnset(id,[],catalog),{kind:'imported',sourceURLs:[],rows:[]});
 }
});

test('reviewed Unova cave and desert families preserve levels, move data and import precedence',()=>{
 const a=require('node:assert/strict'),catalog=new Map();
 for(const [id,count,[level,move,type,category,power,accuracy,pp]] of [[524,14,[44,"Explosion","NORMAL","Physical",250,100,5]],[525,18,[54,"Explosion","NORMAL","Physical",250,100,5]],[526,19,[54,"Explosion","NORMAL","Physical",250,100,5]],[529,24,[48,"Fissure","GROUND","Physical",null,30,5]],[530,29,[58,"Fissure","GROUND","Physical",null,30,5]],[551,22,[50,"Double-Edge","NORMAL","Physical",120,100,15]],[552,24,[50,"Double-Edge","NORMAL","Physical",120,100,15]],[553,25,[58,"Outrage","DRAGON","Physical",90,100,10]],[595,19,[48,"Bug Buzz","BUG","Special",90,100,10]],[596,23,[65,"Spider Web","BUG","Status",null,null,10]]]){
  const ref=A.selectLearnset(id,undefined,catalog);
  a.equal(ref.kind,'public');a.equal(ref.rows.length,count);a.equal(ref.sourceURLs.length,2);
  a.equal(new Set(ref.rows.map(m=>m.level+'|'+m.name)).size,count);
  a.deepEqual(ref.rows.map(m=>m.level),ref.rows.map(m=>m.level).sort((x,y)=>x-y));
  const m=ref.rows.find(m=>m.name===move&&m.level===level);
  a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,category,power,accuracy,pp]);
  a.deepEqual(A.selectLearnset(id,[],catalog),{kind:'imported',sourceURLs:[],rows:[]});
 }
});

test('reviewed Unova Ghost, Electric and Dragon families preserve their own level-up rows',()=>{
 const a=require('node:assert/strict'),catalog=new Map();
 for(const [id,count,[level,move,type,category,power,accuracy,pp]] of [[562,20,[52,"Destiny Bond","GHOST","Status",null,null,5]],[563,26,[62,"Destiny Bond","GHOST","Status",null,null,5]],[607,25,[56,"Memento","DARK","Status",null,100,10]],[608,25,[64,"Memento","DARK","Status",null,100,10]],[609,23,[48,"Heal Block","PSYCHIC","Status",null,100,15]],[610,20,[48,"Giga Impact","NORMAL","Physical",150,90,5]],[611,23,[56,"Giga Impact","NORMAL","Physical",150,90,5]],[612,24,[60,"Giga Impact","NORMAL","Physical",150,90,5]],[602,4,[1,"Charge Beam","ELECTRIC","Special",50,90,10]],[603,18,[74,"Thrash","NORMAL","Physical",120,100,10]],[604,17,[50,"Super Fang","NORMAL","Physical",null,90,10]]]){
  const ref=A.selectLearnset(id,undefined,catalog);
  a.equal(ref.kind,'public');a.equal(ref.rows.length,count);a.equal(ref.sourceURLs.length,2);
  a.equal(new Set(ref.rows.map(m=>m.level+'|'+m.name)).size,count);
  a.deepEqual(ref.rows.map(m=>m.level),ref.rows.map(m=>m.level).sort((x,y)=>x-y));
  const m=ref.rows.find(m=>m.name===move&&m.level===level);
  a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,category,power,accuracy,pp]);
  a.deepEqual(A.selectLearnset(id,[],catalog),{kind:'imported',sourceURLs:[],rows:[]});
 }
});

test('mid and late Unova evolution lines keep distinct move levels and import authority',()=>{
 const a=require('node:assert/strict'),catalog=new Map();
 for(const [id,count,[level,move,type,category,power,accuracy,pp]] of [[554,18,[48,"Superpower","FIGHTING","Physical",120,100,5]],[555,25,[56,"Superpower","FIGHTING","Physical",120,100,5]],[559,26,[52,"Head Smash","ROCK","Physical",150,80,5]],[560,28,[54,"Focus Punch","FIGHTING","Physical",150,100,20]],[619,19,[60,"High Jump Kick","FIGHTING","Physical",130,90,10]],[620,24,[66,"High Jump Kick","FIGHTING","Physical",130,90,10]],[624,18,[65,"Guillotine","NORMAL","Physical",null,30,5]],[625,24,[71,"Guillotine","NORMAL","Physical",null,30,5]],[627,20,[72,"Brave Bird","FLYING","Physical",120,100,15]],[628,25,[80,"Brave Bird","FLYING","Physical",120,100,15]],[629,19,[72,"Brave Bird","FLYING","Physical",120,100,15]],[630,29,[80,"Brave Bird","FLYING","Physical",120,100,15]],[633,19,[60,"Outrage","DRAGON","Physical",90,100,10]],[634,22,[66,"Outrage","DRAGON","Physical",90,100,10]],[635,26,[76,"Hyper Beam","NORMAL","Special",150,90,5]]]){
  const ref=A.selectLearnset(id,undefined,catalog);
  a.equal(ref.kind,'public');a.equal(ref.rows.length,count);a.equal(ref.sourceURLs.length,2);
  a.equal(new Set(ref.rows.map(m=>m.level+'|'+m.name)).size,count);
  a.deepEqual(ref.rows.map(m=>m.level),ref.rows.map(m=>m.level).sort((x,y)=>x-y));
  const m=ref.rows.find(m=>m.name===move&&m.level===level);
  a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,category,power,accuracy,pp]);
  a.deepEqual(A.selectLearnset(id,[],catalog),{kind:'imported',sourceURLs:[],rows:[]});
 }
 const scraggy=A.reviewedLearnset(559).rows;
 a.ok(scraggy.some(m=>m.name==='Feint Attack'&&m.level===9&&m.accuracy===null));
 a.ok(scraggy.some(m=>m.name==='High Jump Kick'&&m.level===44&&m.accuracy===90));
});

test('Unova bug, plant and Minccino families retain their level-up facts',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,category,power,accuracy,pp]] of [[540,8,[43,"Flail","NORMAL","Physical",null,100,15]],[541,10,[43,"Flail","NORMAL","Physical",null,100,15]],[542,15,[50,"Leaf Storm","GRASS","Special",130,90,5]],[543,20,[44,"Double-Edge","NORMAL","Physical",120,100,15]],[544,23,[52,"Double-Edge","NORMAL","Physical",120,100,15]],[545,28,[56,"Megahorn","BUG","Physical",120,85,10]],[546,17,[48,"Solar Beam","GRASS","Special",120,100,10]],[547,23,[46,"Hurricane","FLYING","Special",110,70,10]],[548,20,[42,"Leaf Storm","GRASS","Special",130,90,5]],[549,23,[46,"Petal Dance","GRASS","Special",120,100,10]],[590,23,[62,"Leaf Storm","GRASS","Special",130,90,5]],[591,23,[62,"Leaf Storm","GRASS","Special",130,90,5]],[597,15,[50,"Explosion","NORMAL","Physical",250,100,5]],[598,22,[56,"Explosion","NORMAL","Physical",250,100,5]],[572,17,[48,"Last Resort","NORMAL","Physical",140,100,5]],[573,14,[1,"Echoed Voice","NORMAL","Special",40,100,15]]]){
 const ref=A.selectLearnset(id,undefined,new Map());
 a.equal(ref.kind,'public');a.equal(ref.rows.length,count);a.equal(ref.sourceURLs.length,2);
 a.equal(new Set(ref.rows.map(m=>m.level+'|'+m.name)).size,count);
 a.deepEqual(ref.rows.map(m=>m.level),ref.rows.map(m=>m.level).sort((x,y)=>x-y));
 const m=ref.rows.find(m=>m.name===move&&m.level===level);
 a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,category,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
});

test('Unova early-area birds, bats, builders and psychic families preserve level-up data',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,category,power,accuracy,pp]] of [[519,16,[44,"Sky Attack","FLYING","Physical",140,90,5]],[520,18,[56,"Sky Attack","FLYING","Physical",140,90,5]],[521,18,[66,"Sky Attack","FLYING","Physical",140,90,5]],[527,18,[55,"Simple Beam","NORMAL","Status",null,100,15]],[528,20,[55,"Simple Beam","NORMAL","Status",null,100,15]],[535,16,[48,"Hydro Pump","WATER","Special",110,80,5]],[536,18,[60,"Hydro Pump","WATER","Special",110,80,5]],[537,22,[70,"Hydro Pump","WATER","Special",110,80,5]],[532,17,[48,"Focus Punch","FIGHTING","Physical",150,100,20]],[533,21,[60,"Focus Punch","FIGHTING","Physical",150,100,20]],[534,21,[60,"Focus Punch","FIGHTING","Physical",150,100,20]],[557,16,[48,"Rock Wrecker","ROCK","Physical",150,90,5]],[558,20,[56,"Rock Wrecker","ROCK","Physical",150,90,5]],[580,15,[46,"Hurricane","FLYING","Special",110,70,10]],[581,18,[55,"Hurricane","FLYING","Special",110,70,10]],[577,20,[48,"Wonder Room","PSYCHIC","Status",null,null,10]],[578,25,[58,"Wonder Room","PSYCHIC","Status",null,null,10]],[579,27,[64,"Wonder Room","PSYCHIC","Status",null,null,10]],[574,19,[48,"Magic Room","PSYCHIC","Status",null,null,10]],[575,20,[58,"Magic Room","PSYCHIC","Status",null,null,10]],[576,20,[64,"Magic Room","PSYCHIC","Status",null,null,10]]]){
 const ref=A.selectLearnset(id,undefined,new Map());
 a.equal(ref.kind,'public');a.equal(ref.rows.length,count);a.equal(ref.sourceURLs.length,2);
 a.equal(new Set(ref.rows.map(m=>m.level+'|'+m.name)).size,count);
 a.deepEqual(ref.rows.map(m=>m.level),ref.rows.map(m=>m.level).sort((x,y)=>x-y));
 const m=ref.rows.find(m=>m.name===move&&m.level===level);
 a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,category,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
});

test('Vanillite family lists Hail, not the translated Snowscape display error',()=>{
 const a=require('node:assert/strict');
 for(const [id,count] of [[582,22],[583,25],[584,27]]){
 const r=A.selectLearnset(id,undefined,new Map());
 a.equal(r.rows.length,count);
 a.equal(r.rows.filter(x=>x.name==='Snowscape').length,0);
 const hail=r.rows.filter(x=>x.name==='Hail'&&x.level===20);
 a.equal(hail.length,1);
 const {type,category,power,accuracy,pp}=hail[0];
 a.deepEqual([type,category,power,accuracy,pp],['ICE','Status',null,null,10]);
 a.ok(r.sourceURLs.some(s=>s.includes('202235-changelog-december-16th-2026')));
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
});

test('remaining Unova single-stage, monkey and trade-evolution references keep their level-up facts',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,category,power,accuracy,pp]] of [[511,23,[43,"Focus Blast","FIGHTING","Special",120,70,5]],[512,15,[43,"Focus Blast","FIGHTING","Special",120,70,5]],[513,22,[43,"Focus Blast","FIGHTING","Special",120,70,5]],[514,15,[43,"Focus Blast","FIGHTING","Special",120,70,5]],[515,22,[43,"Focus Blast","FIGHTING","Special",120,70,5]],[516,15,[43,"Focus Blast","FIGHTING","Special",120,70,5]],[517,23,[52,"Wonder Room","PSYCHIC","Status",null,null,10]],[518,17,[21,"Charm","NORMAL","Status",null,100,20]],[538,24,[58,"Dynamic Punch","FIGHTING","Physical",100,50,5]],[539,21,[58,"Dynamic Punch","FIGHTING","Physical",100,50,5]],[531,24,[60,"Last Resort","NORMAL","Physical",140,100,5]],[550,19,[56,"Head Smash","ROCK","Physical",150,80,5]],[556,22,[60,"Cotton Guard","GRASS","Status",null,null,10]],[561,19,[60,"Skill Swap","PSYCHIC","Status",null,null,10]],[568,23,[42,"Explosion","NORMAL","Physical",250,100,5]],[569,28,[48,"Explosion","NORMAL","Physical",250,100,5]],[587,20,[55,"Agility","PSYCHIC","Status",null,null,30]],[588,17,[48,"Double-Edge","NORMAL","Physical",120,100,15]],[589,26,[52,"Metal Burst","STEEL","Physical",null,100,10]],[616,17,[48,"Final Gambit","FIGHTING","Special",null,100,5]],[617,28,[52,"Toxic","POISON","Status",null,90,10]],[594,22,[55,"Hydro Pump","WATER","Special",110,80,5]],[618,26,[55,"Fissure","GROUND","Physical",null,30,5]],[626,15,[55,"Giga Impact","NORMAL","Physical",150,90,5]],[631,21,[60,"Flare Blitz","FIRE","Physical",120,100,15]]]){
 const ref=A.selectLearnset(id,undefined,new Map());
 a.equal(ref.kind,'public');a.equal(ref.rows.length,count);a.equal(ref.sourceURLs.length,2);
 a.equal(new Set(ref.rows.map(m=>m.level+'|'+m.name)).size,count);
 a.deepEqual(ref.rows.map(m=>m.level),ref.rows.map(m=>m.level).sort((x,y)=>x-y));
 const m=ref.rows.find(m=>m.name===move&&m.level===level);
 a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,category,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
});

test('Unova fossil, wild and cave families keep corroborated level-ups; Cubchoo and Beartic list Hail',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[509,24,[39,"Snatch","DARK","Status",null,null,10]],[510,26,[47,"Snatch","DARK","Status",null,null,10]],[564,19,[45,"Shell Smash","NORMAL","Status",null,null,15]],[565,22,[51,"Shell Smash","NORMAL","Status",null,null,15]],[566,20,[45,"Endeavor","NORMAL","Physical",null,100,5]],[567,20,[51,"Endeavor","NORMAL","Physical",null,100,5]],[585,17,[42,"Solar Beam","GRASS","Special",120,100,10]],[586,21,[52,"Solar Beam","GRASS","Special",120,100,10]],[592,20,[55,"Wring Out","NORMAL","Special",null,100,5]],[593,24,[61,"Wring Out","NORMAL","Special",null,100,5]],[605,20,[60,"Psychic","PSYCHIC","Special",90,100,10]],[606,25,[68,"Psychic","PSYCHIC","Special",90,100,10]],[613,17,[42,"Sheer Cold","ICE","Special",null,30,5]],[614,29,[51,"Superpower","FIGHTING","Physical",120,100,5]],[615,23,[60,"Explosion","NORMAL","Physical",250,100,5]],[621,18,[55,"Superpower","FIGHTING","Physical",120,100,5]],[622,23,[61,"Focus Punch","FIGHTING","Physical",150,100,20]],[623,22,[69,"Focus Punch","FIGHTING","Physical",150,100,20]],[636,16,[90,"Thrash","NORMAL","Physical",120,100,10]],[637,38,[100,"Fiery Dance","FIRE","Special",80,100,10]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.equal(r.sourceURLs.length,id===613||id===614?3:2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 if(id===613||id===614){a.equal(r.rows.some(x=>x.name==='Snowscape'),false);a.equal(r.rows.some(x=>x.name==='Hail'&&x.level===30&&x.pp===10),true);}
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
});

test('Zorua and Unova legendary base references preserve levels without changing imported slots',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[494,22,[91,"Final Gambit","FIGHTING","Special",null,100,5]],[570,18,[48,"Foul Play","DARK","Physical",95,100,15]],[571,26,[58,"Foul Play","DARK","Physical",95,100,15]],[638,26,[70,"Close Combat","FIGHTING","Physical",120,100,5]],[639,26,[78,"Head Smash","ROCK","Physical",150,80,5]],[640,28,[70,"Close Combat","FIGHTING","Physical",120,100,5]],[642,29,[70,"Thrash","NORMAL","Physical",120,100,10]],[643,17,[88,"Blue Flare","FIRE","Special",130,85,5]],[644,17,[88,"Bolt Strike","ELECTRIC","Physical",130,85,5]],[645,32,[75,"Fissure","GROUND","Physical",null,30,5]],[646,17,[88,"Sheer Cold","ICE","Special",null,30,5]],[647,25,[70,"Close Combat","FIGHTING","Physical",120,100,5]],[648,21,[85,"Perish Song","NORMAL","Status",null,null,5]],[649,27,[91,"Self-Destruct","NORMAL","Physical",200,100,5]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.equal(r.sourceURLs.length,2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
});

test('early Kanto learnsets preserve reviewed levels, metadata and import precedence',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[10,3,[9,"Bug Bite","BUG","Physical",60,100,20]],[11,2,[7,"Harden","NORMAL","Status",null,null,30]],[12,22,[40,"Rage Powder","BUG","Status",null,null,20]],[13,3,[9,"Bug Bite","BUG","Physical",60,100,20]],[14,4,[7,"Harden","NORMAL","Status",null,null,30]],[15,25,[41,"Endeavor","NORMAL","Physical",null,100,5]],[16,18,[50,"Brave Bird","FLYING","Physical",120,100,15]],[17,21,[52,"Aerial Ace","FLYING","Physical",60,null,20]],[18,24,[56,"Aerial Ace","FLYING","Physical",60,null,20]],[19,14,[34,"Endeavor","NORMAL","Physical",null,100,5]],[20,21,[44,"Endeavor","NORMAL","Physical",null,100,5]],[21,14,[32,"Drill Peck","FLYING","Physical",80,100,20]],[22,22,[45,"Drill Run","GROUND","Physical",80,95,10]],[23,23,[49,"Gunk Shot","POISON","Physical",120,80,5]],[24,31,[56,"Coil","POISON","Status",null,null,20]],[30,19,[71,"Earth Power","GROUND","Special",90,100,10]],[31,23,[55,"Superpower","FIGHTING","Physical",120,100,5]],[33,18,[71,"Earth Power","GROUND","Special",90,100,10]],[34,23,[55,"Megahorn","BUG","Physical",120,85,10]],[41,23,[40,"Venoshock","POISON","Special",65,100,10]],[42,29,[48,"Venoshock","POISON","Special",65,100,10]],[50,17,[36,"Earth Power","GROUND","Special",90,100,10]],[51,25,[45,"Fissure","GROUND","Physical",null,30,5]],[52,25,[49,"Night Slash","DARK","Physical",70,100,15]],[53,33,[61,"Night Slash","DARK","Physical",70,100,15]],[63,1,[1,"Teleport","PSYCHIC","Status",null,null,20]],[64,27,[50,"Calm Mind","PSYCHIC","Status",null,null,20]],[65,29,[50,"Calm Mind","PSYCHIC","Status",null,null,20]],[74,26,[42,"Stone Edge","ROCK","Physical",100,80,5]],[75,30,[54,"Stone Edge","ROCK","Physical",100,80,5]],[76,34,[60,"Heavy Slam","STEEL","Physical",null,100,10]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.equal(r.sourceURLs.length,2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
});

test('Kanto utility learnsets preserve levels, metadata and import precedence',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[27,20,[42,"Sandstorm","ROCK","Status",null,null,10]],[28,23,[56,"Sandstorm","ROCK","Status",null,null,10]],[35,34,[48,"Healing Wish","PSYCHIC","Status",null,null,10]],[36,28,[52,"Air Slash","FLYING","Special",75,95,15]],[37,26,[52,"Grudge","GHOST","Status",null,null,5]],[38,28,[47,"Fire Blast","FIRE","Special",110,85,5]],[39,33,[50,"Perish Song","NORMAL","Status",null,null,5]],[40,30,[50,"Perish Song","NORMAL","Status",null,null,5]],[43,16,[46,"Solar Beam","GRASS","Special",120,100,10]],[44,19,[52,"Solar Beam","GRASS","Special",120,100,10]],[45,17,[69,"Solar Beam","GRASS","Special",120,100,10]],[46,18,[49,"Rage Powder","BUG","Status",null,null,20]],[47,24,[59,"Rage Powder","BUG","Status",null,null,20]],[48,17,[41,"Poison Fang","POISON","Physical",50,100,15]],[49,28,[55,"Quiver Dance","BUG","Status",null,null,20]],[54,21,[39,"Wonder Room","PSYCHIC","Status",null,null,10]],[55,27,[45,"Wonder Room","PSYCHIC","Status",null,null,10]],[56,34,[54,"Dynamic Punch","FIGHTING","Physical",100,50,5]],[57,39,[57,"Final Gambit","FIGHTING","Special",null,100,5]],[60,21,[54,"Double-Edge","NORMAL","Physical",120,100,15]],[61,23,[66,"Double-Edge","NORMAL","Physical",120,100,15]],[62,23,[57,"Superpower","FIGHTING","Physical",120,100,5]],[66,31,[48,"Cross Chop","FIGHTING","Physical",100,80,5]],[67,35,[60,"Cross Chop","FIGHTING","Physical",100,80,5]],[68,41,[60,"Cross Chop","FIGHTING","Physical",100,80,5]],[69,21,[50,"Wring Out","NORMAL","Special",null,100,5]],[70,23,[58,"Wring Out","NORMAL","Special",null,100,5]],[71,27,[44,"Leaf Blade","GRASS","Physical",90,100,15]],[72,22,[49,"Wring Out","NORMAL","Special",null,100,5]],[73,31,[58,"Hydro Pump","WATER","Special",110,80,5]],[77,21,[51,"Flare Blitz","FIRE","Physical",120,100,15]],[78,27,[63,"Flare Blitz","FIRE","Physical",120,100,15]],[79,21,[45,"Heal Pulse","PSYCHIC","Status",null,null,10]],[80,27,[51,"Heal Pulse","PSYCHIC","Status",null,null,10]],[81,24,[52,"Zap Cannon","ELECTRIC","Special",120,50,5]],[82,28,[64,"Zap Cannon","ELECTRIC","Special",120,50,5]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.equal(r.sourceURLs.length,2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
});

test('Unova final five use Vice Grip and base Incarnate Tornadus moves',()=>{
 const a=require('node:assert/strict');
 for(const [id,count] of [[599,16],[600,19],[601,19],[632,20],[641,26]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
 if(id!==641){const vice=r.rows.filter(x=>x.name==='Vice Grip');a.deepEqual(vice.map(x=>[x.level,x.power,x.accuracy,x.pp]),id===632?[[1,55,100,30],[4,55,100,30]]:[[1,55,100,30]]);a.equal(r.rows.some(x=>x.name==='Vise Grip'),false);}
 else {a.deepEqual(r.rows.filter(x=>x.name==='Hurricane').map(x=>x.level),[1,65]);a.equal(r.sourceURLs.some(s=>s.includes('tornadus-incarnate')),true);}
}
a.equal(Array.from({length:156},(_,i)=>A.reviewedLearnset(i+494)).filter(Boolean).length,156);
});

test('Kanto midgame learnsets preserve levels and resolve the specific Hail display alias',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[58,23,[52,"Reversal","FIGHTING","Physical",null,100,15]],[59,21,[34,"Extreme Speed","NORMAL","Physical",80,100,5]],[84,19,[43,"Thrash","NORMAL","Physical",120,100,10]],[85,24,[50,"Thrash","NORMAL","Physical",120,100,10]],[86,21,[53,"Hail","ICE","Status",null,null,10]],[87,30,[65,"Hail","ICE","Status",null,null,10]],[88,18,[48,"Memento","DARK","Status",null,100,10]],[89,22,[57,"Memento","DARK","Status",null,100,10]],[90,17,[45,"Hydro Pump","WATER","Special",110,80,5]],[91,26,[50,"Icicle Crash","ICE","Physical",85,90,10]],[92,28,[50,"Perish Song","NORMAL","Status",null,null,5]],[93,34,[61,"Nightmare","GHOST","Status",null,100,15]],[94,37,[61,"Nightmare","GHOST","Status",null,100,15]],[95,28,[62,"Head Smash","ROCK","Physical",150,80,5]],[96,20,[49,"Future Sight","PSYCHIC","Special",120,100,10]],[97,27,[56,"Future Sight","PSYCHIC","Special",120,100,10]],[98,19,[41,"Guillotine","NORMAL","Physical",null,30,5]],[99,26,[56,"Guillotine","NORMAL","Physical",null,30,5]],[100,18,[46,"Gyro Ball","STEEL","Physical",null,100,5]],[101,21,[54,"Gyro Ball","STEEL","Physical",null,100,5]],[102,22,[50,"Bestow","NORMAL","Status",null,null,15]],[103,26,[47,"Leaf Storm","GRASS","Special",130,90,5]],[104,21,[55,"Perish Song","NORMAL","Status",null,null,5]],[105,27,[55,"Perish Song","NORMAL","Status",null,null,5]],[106,35,[44,"High Jump Kick","FIGHTING","Physical",130,90,10]],[107,37,[44,"Focus Punch","FIGHTING","Physical",150,100,20]],[108,26,[60,"Belly Drum","NORMAL","Status",null,null,10]],[109,15,[52,"Destiny Bond","GHOST","Status",null,null,5]],[110,23,[62,"Destiny Bond","GHOST","Status",null,null,5]],[111,25,[55,"Horn Drill","NORMAL","Physical",null,30,5]],[112,34,[67,"Horn Drill","NORMAL","Physical",null,30,5]],[113,28,[52,"Healing Wish","PSYCHIC","Status",null,null,10]],[114,27,[52,"Ingrain","GRASS","Status",null,null,20]],[115,25,[54,"Dynamic Punch","FIGHTING","Physical",100,50,5]],[116,18,[55,"Rain Dance","WATER","Status",null,null,5]],[117,23,[65,"Rain Dance","WATER","Status",null,null,5]],[118,15,[40,"Megahorn","BUG","Physical",120,85,10]],[119,22,[50,"Megahorn","BUG","Physical",120,85,10]],[120,22,[52,"Cosmic Power","PSYCHIC","Status",null,null,20]],[121,21,[20,"Bubble Beam","WATER","Special",65,100,20]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.ok(r.sourceURLs.length>=2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
 if(id===86||id===87){a.equal(r.rows.some(x=>x.name==='Snowscape'),false);a.ok(r.rows.some(x=>x.name==='Hail'&&x.level===(id===86?53:65)&&x.pp===10));}
}
});

test('Kanto final base references cover all IDs and preserve Ditto Transform',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[26,30,[40,"Thunder","ELECTRIC","Special",110,70,10]],[29,19,[55,"Earth Power","GROUND","Special",90,100,10]],[32,18,[55,"Earth Power","GROUND","Special",90,100,10]],[83,32,[55,"Brave Bird","FLYING","Physical",120,100,15]],[122,41,[52,"Teeter Dance","NORMAL","Status",null,100,20]],[123,22,[45,"Night Slash","DARK","Physical",70,100,15]],[124,27,[52,"Perish Song","NORMAL","Status",null,null,5]],[125,19,[64,"Giga Impact","NORMAL","Physical",150,90,5]],[126,22,[64,"Hyper Beam","NORMAL","Special",150,90,5]],[127,26,[50,"Close Combat","FIGHTING","Physical",120,100,5]],[128,21,[60,"Giga Impact","NORMAL","Physical",150,90,5]],[129,3,[25,"Flail","NORMAL","Physical",null,100,15]],[130,34,[51,"Hyper Beam","NORMAL","Special",150,90,5]],[131,19,[65,"Sheer Cold","ICE","Special",null,30,5]],[132,1,[1,"Transform","NORMAL","Status",null,null,10]],[133,22,[55,"Last Resort","NORMAL","Physical",140,100,5]],[134,33,[55,"Last Resort","NORMAL","Physical",140,100,5]],[135,29,[55,"Last Resort","NORMAL","Physical",140,100,5]],[136,34,[55,"Last Resort","NORMAL","Physical",140,100,5]],[137,27,[55,"Zap Cannon","ELECTRIC","Special",120,50,5]],[138,21,[50,"Surf","WATER","Special",90,100,15]],[139,31,[60,"Shell Smash","NORMAL","Status",null,null,15]],[140,22,[60,"Stone Edge","ROCK","Physical",100,80,5]],[141,31,[72,"Night Slash","DARK","Physical",70,100,15]],[142,27,[60,"Giga Impact","NORMAL","Physical",150,90,5]],[143,41,[65,"Superpower","FIGHTING","Physical",120,100,5]],[144,23,[72,"Sky Attack","FLYING","Physical",140,90,5]],[145,20,[72,"Sky Attack","FLYING","Physical",140,90,5]],[146,23,[70,"Sky Attack","FLYING","Physical",140,90,5]],[147,18,[50,"Extreme Speed","NORMAL","Physical",80,100,5]],[148,21,[60,"Hyper Beam","NORMAL","Special",150,90,5]],[149,29,[81,"Hurricane","FLYING","Special",110,70,10]],[150,27,[99,"Calm Mind","PSYCHIC","Status",null,null,20]],[151,20,[90,"Aura Sphere","FIGHTING","Special",80,null,20]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.ok(r.sourceURLs.length>=2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
a.equal(Array.from({length:151},(_,i)=>A.reviewedLearnset(i+1)).filter(Boolean).length,151);
a.deepEqual(A.reviewedLearnset(132).rows.map(m=>[m.level,m.name]),[[1,'Transform']]);

});

test('Early Johto base references preserve reviewed levels and source precedence',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[152,19,[56,"Leaf Storm","GRASS","Special",130,90,5]],[153,21,[56,"Leaf Storm","GRASS","Special",130,90,5]],[154,23,[60,"Giga Drain","GRASS","Special",75,100,10]],[155,17,[64,"Eruption","FIRE","Special",150,100,5]],[156,18,[75,"Eruption","FIRE","Special",150,100,5]],[157,21,[82,"Eruption","FIRE","Special",150,100,5]],[158,22,[56,"Outrage","DRAGON","Physical",90,100,10]],[159,23,[56,"Outrage","DRAGON","Physical",90,100,10]],[160,27,[65,"Superpower","FIGHTING","Physical",120,100,5]],[161,18,[47,"Hyper Voice","NORMAL","Special",90,100,10]],[162,20,[56,"Hyper Voice","NORMAL","Special",90,100,10]],[163,20,[43,"Synchronoise","PSYCHIC","Special",120,100,10]],[164,23,[53,"Dream Eater","PSYCHIC","Special",100,100,15]],[165,16,[40,"Double-Edge","NORMAL","Physical",120,100,15]],[166,18,[47,"Double-Edge","NORMAL","Physical",120,100,15]],[167,20,[44,"Megahorn","BUG","Physical",120,85,10]],[168,24,[50,"Cross Poison","POISON","Physical",70,100,20]],[169,30,[53,"Brave Bird","FLYING","Physical",120,100,15]],[170,16,[44,"Hydro Pump","WATER","Special",110,80,5]],[171,24,[54,"Hydro Pump","WATER","Special",110,80,5]],[172,18,[40,"Thunder","ELECTRIC","Special",110,70,10]],[173,18,[47,"Double-Edge","NORMAL","Physical",120,100,15]],[174,18,[40,"Wish","NORMAL","Status",null,null,10]],[175,20,[52,"Wish","NORMAL","Status",null,null,10]],[176,24,[52,"Wish","NORMAL","Status",null,null,10]],[177,16,[50,"Me First","NORMAL","Status",null,null,20]],[178,22,[57,"Me First","NORMAL","Status",null,null,20]],[179,17,[45,"Thunder","ELECTRIC","Special",110,70,10]],[180,19,[47,"Charge Beam","ELECTRIC","Special",50,90,10]],[181,25,[65,"Dragon Pulse","DRAGON","Special",85,100,10]],[182,21,[69,"Leaf Storm","GRASS","Special",130,90,5]],[183,22,[36,"Superpower","FIGHTING","Physical",120,100,5]],[184,23,[50,"Superpower","FIGHTING","Physical",120,100,5]],[185,29,[57,"Wood Hammer","GRASS","Physical",120,100,15]],[186,19,[48,"Hyper Voice","NORMAL","Special",90,100,10]],[187,21,[40,"Worry Seed","GRASS","Status",null,100,10]],[188,22,[48,"Worry Seed","GRASS","Status",null,100,10]],[189,22,[55,"Memento","DARK","Status",null,100,10]],[190,18,[43,"Double-Edge","NORMAL","Physical",120,100,15]],[191,18,[39,"Seed Bomb","GRASS","Physical",80,100,15]],[192,19,[43,"Leaf Storm","GRASS","Special",130,90,5]],[193,25,[57,"Bug Buzz","BUG","Special",90,100,10]],[194,15,[40,"Earthquake","GROUND","Physical",100,100,10]],[195,18,[52,"Earthquake","GROUND","Physical",100,100,10]],[196,25,[55,"Last Resort","NORMAL","Physical",140,100,5]],[197,28,[55,"Last Resort","NORMAL","Physical",140,100,5]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.ok(r.sourceURLs.length>=2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}

});

test('All Johto base species have distinct reviewed level-up references',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[198,25,[60,"Quash","DARK","Status",null,100,15]],[199,30,[49,"Trump Card","NORMAL","Special",null,null,5]],[200,19,[50,"Power Gem","ROCK","Special",80,100,20]],[201,1,[1,"Hidden Power","NORMAL","Special",60,100,15]],[202,8,[1,"Mirror Coat","PSYCHIC","Special",null,100,20]],[203,18,[50,"Psychic","PSYCHIC","Special",90,100,10]],[204,17,[45,"Double-Edge","NORMAL","Physical",120,100,15]],[205,28,[64,"Heavy Slam","STEEL","Physical",null,100,10]],[206,23,[52,"Endeavor","NORMAL","Physical",null,100,5]],[207,22,[55,"Guillotine","NORMAL","Physical",null,30,5]],[208,36,[62,"Head Smash","ROCK","Physical",150,80,5]],[209,18,[49,"Crunch","DARK","Physical",80,100,15]],[210,20,[67,"Outrage","DRAGON","Physical",90,100,10]],[211,29,[57,"Hydro Pump","WATER","Special",110,80,5]],[212,32,[61,"Feint","NORMAL","Physical",30,100,10]],[213,20,[65,"Shell Smash","NORMAL","Status",null,null,15]],[214,28,[50,"Close Combat","FIGHTING","Physical",120,100,5]],[215,22,[60,"Slash","NORMAL","Physical",70,100,20]],[216,19,[57,"Fling","DARK","Physical",null,100,10]],[217,19,[64,"Hammer Arm","FIGHTING","Physical",100,90,10]],[218,16,[50,"Earth Power","GROUND","Special",90,100,10]],[219,21,[58,"Earth Power","GROUND","Special",90,100,10]],[220,20,[52,"Double-Edge","NORMAL","Physical",120,100,15]],[221,29,[65,"Thrash","NORMAL","Physical",120,100,10]],[222,19,[55,"Mirror Coat","PSYCHIC","Special",null,100,20]],[223,17,[44,"Hyper Beam","NORMAL","Special",150,90,5]],[224,29,[54,"Hyper Beam","NORMAL","Special",150,90,5]],[225,10,[40,"Blizzard","ICE","Special",110,70,5]],[226,27,[48,"Hydro Pump","WATER","Special",110,80,5]],[227,23,[52,"Brave Bird","FLYING","Physical",120,100,15]],[228,23,[56,"Inferno","FIRE","Special",100,50,5]],[229,31,[62,"Inferno","FIRE","Special",100,50,5]],[230,22,[65,"Rain Dance","WATER","Status",null,null,5]],[231,14,[42,"Double-Edge","NORMAL","Physical",120,100,15]],[232,20,[50,"Giga Impact","NORMAL","Physical",150,90,5]],[233,29,[60,"Hyper Beam","NORMAL","Special",150,90,5]],[234,20,[55,"Double-Edge","NORMAL","Physical",120,100,15]],[235,10,[91,"Sketch","NORMAL","Status",null,null,1]],[236,5,[1,"Helping Hand","NORMAL","Status",null,null,20]],[237,31,[44,"Endeavor","NORMAL","Physical",null,100,5]],[238,18,[48,"Blizzard","ICE","Special",110,70,5]],[239,18,[48,"Thunder","ELECTRIC","Special",110,70,10]],[240,20,[48,"Fire Blast","FIRE","Special",110,85,5]],[241,16,[50,"Wake-Up Slap","FIGHTING","Physical",70,100,10]],[242,28,[52,"Healing Wish","PSYCHIC","Status",null,null,10]],[243,23,[78,"Zap Cannon","ELECTRIC","Special",120,50,5]],[244,27,[78,"Eruption","FIRE","Special",150,100,5]],[245,27,[78,"Blizzard","ICE","Special",110,70,5]],[246,20,[42,"Hyper Beam","NORMAL","Special",150,90,5]],[247,24,[48,"Hyper Beam","NORMAL","Special",150,90,5]],[248,28,[56,"Giga Impact","NORMAL","Physical",150,90,5]],[249,21,[90,"Sky Attack","FLYING","Physical",140,90,5]],[250,20,[99,"Overheat","FIRE","Special",130,90,5]],[251,16,[100,"Perish Song","NORMAL","Status",null,null,5]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.ok(r.sourceURLs.length>=2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
a.equal(Array.from({length:100},(_,i)=>A.reviewedLearnset(152+i)).filter(Boolean).length,100);

});

test('The early Hoenn block retains distinct base levels including existing Shroomish and Breloom',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[252,22,[50,"Synthesis","GRASS","Status",null,null,5]],[253,32,[55,"Leaf Storm","GRASS","Special",130,90,5]],[254,35,[55,"Leaf Storm","GRASS","Special",130,90,5]],[255,20,[41,"Mirror Move","FLYING","Status",null,null,20]],[256,26,[55,"Flare Blitz","FIRE","Physical",120,100,15]],[257,31,[57,"Sky Uppercut","FIGHTING","Physical",85,90,15]],[258,24,[46,"Muddy Water","WATER","Special",90,85,10]],[259,31,[55,"Hydro Pump","WATER","Special",110,80,5]],[260,33,[63,"Hammer Arm","FIGHTING","Physical",100,90,10]],[261,19,[45,"Thief","DARK","Physical",60,100,25]],[262,28,[52,"Sucker Punch","DARK","Physical",70,100,5]],[263,16,[36,"Double-Edge","NORMAL","Physical",120,100,15]],[264,23,[48,"Double-Edge","NORMAL","Physical",120,100,15]],[265,6,[15,"Bug Bite","BUG","Physical",60,100,20]],[266,4,[7,"Harden","NORMAL","Status",null,null,30]],[267,20,[40,"Quiver Dance","BUG","Status",null,null,20]],[268,4,[7,"Harden","NORMAL","Status",null,null,30]],[269,18,[40,"Quiver Dance","BUG","Status",null,null,20]],[270,17,[43,"Energy Ball","GRASS","Special",90,100,10]],[271,26,[64,"Hydro Pump","WATER","Special",110,80,5]],[272,18,[1,"Zen Headbutt","PSYCHIC","Physical",80,90,15]],[273,16,[33,"Explosion","NORMAL","Physical",250,100,5]],[274,28,[57,"Leaf Blade","GRASS","Physical",90,100,15]],[275,28,[44,"Leaf Storm","GRASS","Special",130,90,5]],[276,13,[45,"Reversal","FIGHTING","Physical",null,100,15]],[277,18,[57,"Reversal","FIGHTING","Physical",null,100,15]],[278,14,[45,"Hurricane","FLYING","Special",110,70,10]],[279,28,[62,"Hydro Pump","WATER","Special",110,80,5]],[280,18,[42,"Stored Power","PSYCHIC","Special",20,100,10]],[281,20,[53,"Future Sight","PSYCHIC","Special",120,100,10]],[282,26,[58,"Future Sight","PSYCHIC","Special",120,100,10]],[283,12,[35,"Baton Pass","NORMAL","Status",null,null,40]],[284,25,[52,"Quiver Dance","BUG","Status",null,null,20]],[287,12,[33,"Flail","NORMAL","Physical",null,100,15]],[288,15,[43,"Reversal","FIGHTING","Physical",null,100,15]],[289,25,[63,"Hammer Arm","FIGHTING","Physical",100,90,10]],[290,14,[40,"Dig","GROUND","Physical",80,100,10]],[291,28,[64,"X-Scissor","BUG","Physical",80,100,15]],[292,21,[57,"Spite","GHOST","Status",null,100,10]],[293,14,[45,"Hyper Voice","NORMAL","Special",90,100,10]],[294,18,[57,"Hyper Voice","NORMAL","Special",90,100,10]],[295,23,[81,"Hyper Beam","NORMAL","Special",150,90,5]],[296,20,[46,"Heavy Slam","STEEL","Physical",null,100,10]],[297,23,[54,"Heavy Slam","STEEL","Physical",null,100,10]],[298,11,[15,"Bounce","FLYING","Physical",85,85,5]],[299,17,[43,"Lock-On","NORMAL","Status",null,null,5]],[300,21,[43,"Captivate","NORMAL","Status",null,100,20]],[301,5,[1,"Fake Out","NORMAL","Physical",40,100,10]],[302,26,[50,"Recover","NORMAL","Status",null,null,5]],[303,22,[55,"Dynamic Punch","FIGHTING","Physical",100,50,5]],[304,20,[66,"Head Smash","ROCK","Physical",150,80,5]],[305,24,[76,"Metal Burst","STEEL","Physical",null,100,10]],[306,24,[88,"Metal Burst","STEEL","Physical",null,100,10]],[307,28,[52,"Dynamic Punch","FIGHTING","Physical",100,50,5]],[308,32,[53,"Counter","FIGHTING","Physical",null,100,20]],[309,20,[44,"Thunder","ELECTRIC","Special",110,70,10]],[310,22,[50,"Thunder","ELECTRIC","Special",110,70,10]],[311,22,[49,"Entrainment","NORMAL","Status",null,100,15]],[312,21,[49,"Entrainment","NORMAL","Status",null,100,15]],[313,15,[43,"Double-Edge","NORMAL","Physical",120,100,15]],[314,13,[47,"Covet","NORMAL","Physical",60,100,25]],[315,30,[60,"Petal Dance","GRASS","Special",120,100,10]],[316,26,[60,"Explosion","NORMAL","Physical",250,100,5]],[317,32,[60,"Explosion","NORMAL","Physical",250,100,5]],[318,18,[54,"Double-Edge","NORMAL","Physical",120,100,15]],[319,28,[62,"Night Slash","DARK","Physical",70,100,15]],[320,17,[48,"Water Spout","WATER","Special",150,100,5]],[321,23,[54,"Water Spout","WATER","Special",150,100,5]],[322,19,[55,"Heat Crash","FIRE","Physical",null,100,10]],[323,27,[59,"Fissure","GROUND","Physical",null,30,5]],[324,21,[64,"Eruption","FIRE","Special",150,100,5]],[325,21,[55,"Future Sight","PSYCHIC","Special",120,100,10]],[326,28,[55,"Future Sight","PSYCHIC","Special",120,100,10]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.ok(r.sourceURLs.length>=2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
a.equal(Array.from({length:75},(_,i)=>A.reviewedLearnset(252+i)).filter(Boolean).length,75);

});

test('All Hoenn base species have distinct reviewed level-up references',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[327,14,[55,"Thrash","NORMAL","Physical",120,100,10]],[328,19,[48,"Fissure","GROUND","Physical",null,30,5]],[329,29,[56,"Dragon Rush","DRAGON","Physical",100,75,10]],[330,33,[60,"Dragon Rush","DRAGON","Physical",100,75,10]],[331,20,[54,"Destiny Bond","GHOST","Status",null,null,5]],[332,24,[59,"Destiny Bond","GHOST","Status",null,null,5]],[333,20,[55,"Dragon Rush","DRAGON","Physical",100,75,10]],[334,28,[56,"Sky Attack","FLYING","Physical",140,90,5]],[335,23,[50,"Close Combat","FIGHTING","Physical",120,100,5]],[336,23,[52,"Gunk Shot","POISON","Physical",120,80,5]],[337,20,[50,"Explosion","NORMAL","Physical",250,100,5]],[338,20,[50,"Explosion","NORMAL","Physical",250,100,5]],[339,18,[48,"Fissure","GROUND","Physical",null,30,5]],[340,25,[56,"Fissure","GROUND","Physical",null,30,5]],[341,18,[52,"Guillotine","NORMAL","Physical",null,30,5]],[342,23,[64,"Guillotine","NORMAL","Physical",null,30,5]],[343,20,[42,"Explosion","NORMAL","Physical",250,100,5]],[344,23,[48,"Explosion","NORMAL","Physical",250,100,5]],[345,17,[52,"Wring Out","NORMAL","Special",null,100,5]],[346,22,[61,"Wring Out","NORMAL","Special",null,100,5]],[347,16,[44,"X-Scissor","BUG","Physical",80,100,15]],[348,19,[48,"X-Scissor","BUG","Physical",80,100,15]],[349,3,[25,"Flail","NORMAL","Physical",null,100,15]],[350,25,[52,"Hydro Pump","WATER","Special",110,80,5]],[351,13,[45,"Hurricane","FLYING","Special",110,70,10]],[352,29,[54,"Power Whip","GRASS","Physical",120,85,10]],[353,25,[48,"Gunk Shot","POISON","Physical",120,80,5]],[354,26,[52,"Grudge","GHOST","Status",null,null,5]],[355,21,[44,"Future Sight","PSYCHIC","Special",120,100,10]],[356,31,[48,"Future Sight","PSYCHIC","Special",120,100,10]],[357,20,[61,"Leaf Storm","GRASS","Special",130,90,5]],[358,31,[57,"Healing Wish","PSYCHIC","Status",null,null,10]],[359,28,[54,"Perish Song","NORMAL","Status",null,null,5]],[360,12,[15,"Mirror Coat","PSYCHIC","Special",null,100,20]],[361,21,[50,"Blizzard","ICE","Special",110,70,5]],[362,26,[61,"Sheer Cold","ICE","Special",null,30,5]],[363,22,[52,"Sheer Cold","ICE","Special",null,30,5]],[364,22,[64,"Sheer Cold","ICE","Special",null,30,5]],[365,23,[72,"Sheer Cold","ICE","Special",null,30,5]],[366,5,[50,"Shell Smash","NORMAL","Status",null,null,15]],[367,16,[50,"Hydro Pump","WATER","Special",110,80,5]],[368,16,[50,"Hydro Pump","WATER","Special",110,80,5]],[369,19,[55,"Head Smash","ROCK","Physical",150,80,5]],[370,18,[49,"Safeguard","NORMAL","Status",null,null,25]],[371,17,[55,"Double-Edge","NORMAL","Physical",120,100,15]],[372,20,[55,"Double-Edge","NORMAL","Physical",120,100,15]],[373,26,[60,"Air Slash","FLYING","Special",75,95,15]],[374,2,[1,"Take Down","NORMAL","Physical",90,85,20]],[375,24,[66,"Agility","PSYCHIC","Status",null,null,30]],[376,23,[72,"Agility","PSYCHIC","Status",null,null,30]],[377,20,[78,"Explosion","NORMAL","Physical",250,100,5]],[378,20,[78,"Explosion","NORMAL","Physical",250,100,5]],[379,22,[78,"Explosion","NORMAL","Physical",250,100,5]],[380,31,[75,"Psycho Shift","PSYCHIC","Status",null,100,10]],[381,35,[75,"Psycho Shift","PSYCHIC","Status",null,100,10]],[382,21,[90,"Water Spout","WATER","Special",150,100,5]],[383,23,[90,"Eruption","FIRE","Special",150,100,5]],[384,19,[90,"Hyper Beam","NORMAL","Special",150,90,5]],[385,17,[98,"Doom Desire","STEEL","Special",140,100,5]],[386,19,[73,"Hyper Beam","NORMAL","Special",150,90,5]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.ok(r.sourceURLs.length>=2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
a.equal(Array.from({length:135},(_,i)=>A.reviewedLearnset(252+i)).filter(Boolean).length,135);

});

test('Early Sinnoh references preserve reviewed levels and source precedence',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[387,17,[45,"Leaf Storm","GRASS","Special",130,90,5]],[388,19,[52,"Leaf Storm","GRASS","Special",130,90,5]],[389,24,[57,"Leaf Storm","GRASS","Special",130,90,5]],[390,16,[47,"Flamethrower","FIRE","Special",90,100,15]],[391,21,[56,"Flare Blitz","FIRE","Physical",120,100,15]],[392,26,[58,"Calm Mind","PSYCHIC","Status",null,null,20]],[393,21,[43,"Double-Edge","NORMAL","Physical",120,100,15]],[394,25,[50,"Hydro Pump","WATER","Special",110,80,5]],[395,24,[59,"Hydro Pump","WATER","Special",110,80,5]],[396,19,[47,"Giga Impact","NORMAL","Physical",150,90,5]],[397,20,[48,"Final Gambit","FIGHTING","Special",null,100,5]],[398,23,[57,"Final Gambit","FIGHTING","Special",null,100,5]],[399,20,[49,"Curse","GHOST","Status",null,null,10]],[400,24,[58,"Curse","GHOST","Status",null,null,10]],[401,8,[16,"Bug Bite","BUG","Physical",60,100,20]],[402,21,[50,"Perish Song","NORMAL","Status",null,null,5]],[403,18,[48,"Wild Charge","ELECTRIC","Physical",90,100,15]],[404,20,[68,"Wild Charge","ELECTRIC","Physical",90,100,15]],[405,20,[80,"Wild Charge","ELECTRIC","Physical",90,100,15]],[406,17,[52,"Petal Dance","GRASS","Special",120,100,10]],[407,28,[55,"Leaf Storm","GRASS","Special",130,90,5]],[408,22,[46,"Head Smash","ROCK","Physical",150,80,5]],[409,26,[58,"Head Smash","ROCK","Physical",150,80,5]],[410,16,[47,"Double-Edge","NORMAL","Physical",120,100,15]],[411,20,[58,"Heavy Slam","STEEL","Physical",null,100,10]],[412,6,[20,"String Shot","BUG","Status",null,95,40]],[413,23,[50,"Bug Buzz","BUG","Special",90,100,10]],[414,21,[50,"Bug Buzz","BUG","Special",90,100,10]],[415,7,[29,"Bug Buzz","BUG","Special",90,100,10]],[416,28,[52,"Recover","NORMAL","Status",null,null,5]],[417,20,[49,"Thunder","ELECTRIC","Special",110,70,10]],[418,21,[45,"Hydro Pump","WATER","Special",110,80,5]],[419,26,[57,"Hydro Pump","WATER","Special",110,80,5]],[420,18,[47,"Petal Dance","GRASS","Special",120,100,10]],[421,21,[62,"Petal Dance","GRASS","Special",120,100,10]],[422,15,[45,"Memento","DARK","Status",null,100,10]],[423,20,[54,"Recover","NORMAL","Status",null,null,5]],[424,21,[43,"Double-Edge","NORMAL","Physical",120,100,15]],[425,23,[44,"Explosion","NORMAL","Physical",250,100,5]],[426,25,[54,"Explosion","NORMAL","Physical",250,100,5]],[427,27,[52,"Dynamic Punch","FIGHTING","Physical",100,50,5]],[428,35,[56,"High Jump Kick","FIGHTING","Physical",130,90,10]],[429,14,[43,"Shadow Ball","GHOST","Special",80,100,15]],[430,19,[65,"Quash","DARK","Status",null,100,15]],[431,20,[48,"Hone Claws","DARK","Status",null,null,15]],[432,24,[60,"Hone Claws","DARK","Status",null,null,15]],[433,22,[43,"Double-Edge","NORMAL","Physical",120,100,15]],[434,21,[43,"Double-Edge","NORMAL","Physical",120,100,15]],[435,26,[48,"Explosion","NORMAL","Physical",250,100,5]],[436,19,[45,"Heal Block","PSYCHIC","Status",null,100,15]],[437,29,[56,"Rain Dance","WATER","Status",null,null,5]],[438,19,[47,"Head Smash","ROCK","Physical",150,80,5]],[439,34,[52,"Teeter Dance","NORMAL","Status",null,100,20]],[440,14,[43,"Double-Edge","NORMAL","Physical",120,100,15]],[441,25,[57,"Hyper Voice","NORMAL","Special",90,100,10]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.ok(r.sourceURLs.length>=2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}

});

test('All 649 base IDs have reviewed level-up references and unknown IDs still fall back',()=>{
 const a=require('node:assert/strict');
 for(const [id,count,[level,move,type,cat,power,accuracy,pp]] of [[442,21,[60,"Dream Eater","PSYCHIC","Special",100,100,15]],[443,18,[60,"Dragon Rush","DRAGON","Physical",100,75,10]],[444,22,[60,"Dragon Rush","DRAGON","Physical",100,75,10]],[445,25,[62,"Sandstorm","ROCK","Status",null,null,10]],[446,32,[57,"Giga Impact","NORMAL","Physical",150,90,5]],[447,29,[56,"Reversal","FIGHTING","Physical",null,100,15]],[448,42,[54,"Close Combat","FIGHTING","Physical",120,100,5]],[449,18,[52,"Slack Off","NORMAL","Status",null,null,5]],[450,23,[62,"Slack Off","NORMAL","Status",null,null,5]],[451,20,[48,"Crunch","DARK","Physical",80,100,15]],[452,25,[54,"Crunch","DARK","Physical",80,100,15]],[453,23,[47,"Close Combat","FIGHTING","Physical",120,100,5]],[454,23,[48,"Sludge Bomb","POISON","Special",90,100,10]],[455,21,[50,"Power Whip","GRASS","Physical",120,85,10]],[456,20,[54,"Soak","WATER","Status",null,100,20]],[457,24,[66,"Soak","WATER","Status",null,100,20]],[458,20,[48,"Hydro Pump","WATER","Special",110,80,5]],[459,17,[53,"Leaf Storm","GRASS","Special",130,90,5]],[460,21,[56,"Sheer Cold","ICE","Special",null,30,5]],[461,30,[66,"Dark Pulse","DARK","Special",80,100,15]],[462,29,[64,"Zap Cannon","ELECTRIC","Special",120,50,5]],[463,28,[61,"Gyro Ball","STEEL","Physical",null,100,5]],[464,31,[75,"Rock Wrecker","ROCK","Physical",150,90,5]],[465,29,[56,"Block","NORMAL","Status",null,null,5]],[466,22,[64,"Giga Impact","NORMAL","Physical",150,90,5]],[467,23,[64,"Hyper Beam","NORMAL","Special",150,90,5]],[468,24,[34,"Extrasensory","PSYCHIC","Special",80,100,20]],[469,29,[57,"Bug Buzz","BUG","Special",90,100,10]],[470,26,[55,"Last Resort","NORMAL","Physical",140,100,5]],[471,26,[55,"Last Resort","NORMAL","Physical",140,100,5]],[472,32,[55,"Guillotine","NORMAL","Physical",null,30,5]],[473,33,[65,"Thrash","NORMAL","Physical",120,100,10]],[474,32,[60,"Hyper Beam","NORMAL","Special",150,90,5]],[475,35,[58,"Close Combat","FIGHTING","Physical",120,100,5]],[476,26,[43,"Lock-On","NORMAL","Status",null,null,5]],[477,31,[54,"Destiny Bond","GHOST","Status",null,null,5]],[478,32,[61,"Destiny Bond","GHOST","Status",null,null,5]],[479,28,[55,"Uproar","NORMAL","Special",90,100,10]],[480,22,[77,"Memento","DARK","Status",null,100,10]],[481,23,[77,"Healing Wish","PSYCHIC","Status",null,null,10]],[482,20,[77,"Explosion","NORMAL","Physical",250,100,5]],[483,18,[88,"Roar of Time","DRAGON","Special",150,90,5]],[484,18,[88,"Hydro Pump","WATER","Special",110,80,5]],[485,27,[72,"Magma Storm","FIRE","Special",100,75,5]],[486,31,[78,"Crush Grip","NORMAL","Physical",null,100,5]],[487,21,[84,"Destiny Bond","GHOST","Status",null,null,5]],[488,21,[72,"Lunar Dance","PSYCHIC","Status",null,null,10]],[489,15,[69,"Rain Dance","WATER","Status",null,null,5]],[490,18,[76,"Heart Swap","PSYCHIC","Status",null,null,10]],[491,26,[93,"Dark Pulse","DARK","Special",80,100,15]],[492,20,[100,"Seed Flare","GRASS","Special",120,85,5]],[493,20,[100,"Judgment","NORMAL","Special",100,100,10]]]){
 const r=A.selectLearnset(id,undefined,new Map());a.equal(r.rows.length,count);a.equal(r.kind,'public');a.ok(r.sourceURLs.length>=2);
 a.equal(new Set(r.rows.map(x=>x.level+'|'+x.name)).size,count);a.deepEqual(r.rows.map(x=>x.level),r.rows.map(x=>x.level).sort((x,y)=>x-y));
 const m=r.rows.find(x=>x.name===move&&x.level===level);a.deepEqual([m.type,m.category,m.power,m.accuracy,m.pp],[type,cat,power,accuracy,pp]);
 a.deepEqual(A.selectLearnset(id,[],new Map()),{kind:'imported',sourceURLs:[],rows:[]});
}
a.equal(Array.from({length:649},(_,i)=>A.reviewedLearnset(i+1)).filter(Boolean).length,649);
a.deepEqual(A.selectLearnset(650,undefined,new Map()),{kind:'unavailable',sourceURLs:[],rows:[]});

});
