const {test}=require('node:test'),a=require('node:assert/strict');
const {get,source}=require('../v5-dex-national-summary.js');
test('National reference carries all six positive default-form stats without altering the total',()=>{
 for(let i=1;i<=649;i++){
  const r=get(i);
  a.equal(r.stats.length,6);
  a.ok(r.stats.every(v=>Number.isInteger(v)&&v>0));
  a.equal(r.stats.reduce((n,v)=>n+v,0),r.total);
  a.equal(r.source,source);
 }
 a.deepEqual(get(1).stats,[45,49,49,65,65,45]);
 a.deepEqual(get(15).stats,[65,90,40,45,80,75]);
 a.deepEqual(get(649).stats,[71,120,95,120,95,99]);
 for(const id of [0,650,1.5,'1'])a.equal(get(id),null);
 get(1).stats[0]=1;
 a.equal(get(1).stats[0],45);
});
test('National training references include six EVs and reciprocal direct Gen I–V evolution links',()=>{
 const {trainingReference:r}=require('../v5-dex-national-summary.js');
 a.deepEqual(r(1),{evs:[0,0,0,1,0,0],previous:null,next:[2]});
 a.deepEqual(r(2),{evs:[0,0,0,1,1,0],previous:1,next:[3]});
 a.deepEqual(r(133).next,[134,135,136,196,197,470,471]);
 a.deepEqual(r(290).next,[291,292]);
 for(let id=1;id<=649;id++){
  const row=r(id);
  a.equal(row.evs.length,6);
  a.ok(row.evs.every(v=>Number.isInteger(v)&&v>=0&&v<=3));
  for(const next of row.next)a.equal(r(next).previous,id);
  if(row.previous)a.ok(r(row.previous).next.includes(id));
 }
 a.equal(r(650),null); r(1).next.push(649);a.deepEqual(r(1).next,[2]);
});
test('Base-stat rank compares all default forms by the six-stat sum and keeps ties',()=>{
 const {baseStatRank}=require('../v5-dex-national-summary.js');
 const totals=Array.from({length:649},(_,i)=>get(i+1).total);
 for(let id=1;id<=649;id++){
  const total=totals[id-1];
  a.deepEqual(baseStatRank(id),{total,count:649,rank:1+totals.filter(v=>v>total).length});
 }
 a.deepEqual(baseStatRank(493),{rank:1,total:720,count:649});
 a.deepEqual(baseStatRank(1),{rank:492,total:318,count:649});
 for(const id of [0,650,1.5,'1'])a.equal(baseStatRank(id),null);
});
test('Evolution family includes earlier stages and sibling branches without guessing missing IDs',()=>{
 const {evolutionFamily}=require('../v5-starter-dex.js');
 const lookup=new Map([
  [1,{imported:false,outgoing:[{id:2},{id:3}]}],
  [2,{imported:true,outgoing:[{id:4},{id:null}]}],
  [3,{imported:false,outgoing:[{id:5}]}],
  [4,{imported:true,outgoing:[]}],
  [5,{imported:true,outgoing:[]}],
  [6,{imported:false,outgoing:[]}]
 ]);
 const model=evolutionFamily(lookup,5);
 a.deepEqual(model.roots,[{id:1,children:[{id:2,children:[{id:4,children:[]}]},{id:3,children:[{id:5,children:[]}]}]}]);
 a.equal(model.reference,true);
 a.equal(model.partial,true);
 a.equal(evolutionFamily(lookup,6),null);
 lookup.get(5).outgoing=[{id:1}];
 a.equal(evolutionFamily(lookup,5),null);
});
test('National evolution levels only resolve to a direct unconditional default-form method',()=>{
 const {evolutionLevel}=require('../v5-dex-national-summary.js');
 a.equal(evolutionLevel(4,5),16);
 a.equal(evolutionLevel(4,6),null,'never assign a later stage to the wrong parent');
 a.equal(evolutionLevel(236,237),null,'Tyrogue stat conditions are not a simple level');
 a.equal(evolutionLevel(133,470),null,'rock evolution stays source-specific');
 a.equal(evolutionLevel(64,65),null,'trade is not guessed');
});
test('Evolution step methods prioritize exact imported identities; only explicit backups display',()=>{
 const {evolutionLevel}=require('../v5-dex-national-summary.js');
 const {evolutionRequirements}=require('../v5-starter-dex.js');
 const {evolutionText,index}=require('../v5-reference.js');
 const names=new Map([[900,{name:'Charmeleon'}],[802,{name:'Charizard'}],[803,null],[134,{name:'Vaporeon'}]]);
 const text=e=>evolutionText(e,index([],[],[])),req=(from,to)=>evolutionRequirements(from,to,names,evolutionLevel,text);
 const char={id:4,name:'Charmander'},meleon={id:5,name:'Charmeleon'};
 a.equal(req(char,meleon).kind,'pokemmo-reference');
 a.deepEqual(req({...char,imported:{evolutions:[{id:900,type:'LEVEL',val:19},{id:802,type:'LEVEL',val:37}]}},meleon).methods,['Level 19']);
 a.deepEqual(req({...char,imported:{evolutions:[{id:803,name:meleon.name,type:'LEVEL',val:19}]}},meleon),{methods:[],kind:'unknown'});
 a.equal(req({id:72},{id:73}).kind,'national-reference');
 const trade=req({id:64},{id:65});
 a.equal(trade.kind,'pokemmo-reference');
 a.deepEqual(trade.methods,['Trade with another player.']);
 a.match(trade.source,/pokemmo-trade-evolutions$/);
 a.equal(req({id:64},{id:68}).kind,'unknown','never use another species’ trade requirement');
 a.deepEqual(req({id:133},{id:134}).methods,['Use a Water Stone']);
 const location=req({id:133,imported:{evolutions:[{name:'Glaceon',type:'LEVEL_LOCATION_3',val:0}]}},{id:471,name:'Glaceon'});
 a.deepEqual(location.methods,['Level up near an Ice Rock']);
 a.equal(location.kind,'imported');
});
