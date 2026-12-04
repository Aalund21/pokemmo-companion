const test=require('node:test');const api=require('../v5-planner.js');
const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error("Test failed "+JSON.stringify(a)+" != "+JSON.stringify(b))};
const ok=x=>{if(!x)throw Error("Test failed")};
const throws=f=>{let yes=false;try{f()}catch{yes=true}ok(yes)};
const fixture=()=>{const ref=[{id:1,name:"A",egg_groups:["field"],evolutions:[{id:2}]},{id:2,name:"B",egg_groups:["field"],evolutions:[]},{id:3,name:"C",egg_groups:["field"],evolutions:[]},{id:132,name:"Ditto",egg_groups:["ditto"],evolutions:[]},{id:4,name:"Locked",egg_groups:["cannot breed"],evolutions:[]}];const p=(id,species_id,gender,iv,nature_name="Hardy",extra={})=>({object_id:id,species_id,gender,iv,nature_name,form_id:0,location:"pc",...extra});return {ref,p}};
function runTests(api){
 const {ref,p}=fixture(),idx=api.familyIndex(ref),a=p("a",2,1,[31,31,0,0,0,0],"Jolly"),b=p("b",3,0,[31,0,0,0,0,31]),d=p("d",132,-1,[0,0,0,0,0,31]);
 eq(api.compatible(a,b,idx),1);eq(api.compatible(a,d,idx),1);eq(api.compatible(a,p("x",4,0,[0,0,0,0,0,0]),idx),null);eq(api.compatible(a,p("x",3,1,[0,0,0,0,0,0]),idx),null);
 let r=api.breeding([a,b],ref,2,[0,1,5],"",{brace:10,stone:5,gender:0});eq(r.completeCount,1);eq(r.rows[0].cost,20);eq(r.rows[0].guaranteed,[0,1,5]);let n=api.breeding([a,b],ref,2,[0,1,5],"Jolly",{brace:10,stone:5,gender:0});eq(n.completeCount,0);
 eq(api.breeding([a,{...b,location:"party"}],ref,2,[0],"",{brace:10,stone:5,gender:0}).pairs,0);eq(api.breeding([a,b],ref,2,[0],"",{brace:10,stone:5,gender:0},["b"]).pairs,0);
 const e=api.evPlan([37,53,41,43,18,85],[4,252,0,0,0,252],[1,2,1,1,1,2],2);eq([e[0].remove,e[0].berries,e[0].afterReduction,e[0].add,e[1].add,e[1].battles,e[1].lastBattleLimit],[33,4,0,4,199,50,3]);throws(()=>api.evPlan([0,0,0,0,0,0],[252,252,252,0,0,0],[1,1,1,1,1,1]));
 const s={stats:{attack:125,sp_attack:60,defense:79,sp_defense:100},types:["WATER"],moves:[{id:1,type:"level",level:21},{id:2,type:"tm"},{id:3,type:"level"}],abilities:[{name:"Intimidate"}]};const m=[{id:1,name:"Water hit",type:"WATER",skill_damage_type:"Physical",base_power:80,base_accuracy:100},{id:2,name:"Special hit",type:"FIRE",skill_damage_type:"Special",base_power:100,base_accuracy:100},{id:3,name:"Dark hit",type:"DARK",skill_damage_type:"Physical",base_power:70,base_accuracy:100},{id:4,name:"Unavailable",type:"FIRE",skill_damage_type:"Physical",base_power:150,base_accuracy:100}];let v=api.build(s,m,"Auto");eq(v.moves.map(x=>x.id),[1,3]);eq(v.ev,[4,252,0,0,0,252]);eq(api.build(s,m,"Special attacker").moves.map(x=>x.id),[2]);
 let f=api.farm({plots:10,recipe:[2,1],stock:[20,0],seedYield:[2,1],berryYield:5,price:100,seedPrices:[10,20],tool:5,fee:0,hours:24,harvestForSeed:10});eq(f.needs,[20,10]);eq(f.repeatBuy,[0,0]);ok(f.sustainable);eq(f.repeatCash,3950);eq(f.startCash,3750);
 eq(api.eventSeries({start:86400000,intervalDays:1,count:3},86400000,3*86400000),[86400000,172800000,259200000]);throws(()=>api.eventSeries({start:0,intervalDays:0,count:1},0,1));return 20;
}
test('planner regression assertions',()=>runTests(api));

function buildTests(api){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const bad=f=>{let threw=false;try{f()}catch{threw=true}if(!threw)throw Error('Expected rejection')};
 const s={stats:{attack:100,sp_attack:90,defense:80,sp_defense:100},types:['WATER'],moves:[{id:1,type:'level',level:20},{id:1,type:'tm'},{id:2,type:'tm'},{id:3,type:'tutor'},{id:4,type:'level'}],abilities:[]};
 const m=[{id:1,name:'A',type:'WATER',skill_damage_type:'Physical',base_power:80,base_accuracy:100},{id:2,name:'B',type:'WATER',skill_damage_type:'Physical',base_power:60,base_accuracy:100},{id:3,name:'C',type:'WATER',skill_damage_type:'Special',base_power:70,base_accuracy:100},{id:4,name:'D',type:'WATER',skill_damage_type:'Status',base_power:0,base_accuracy:0},{id:5,name:'Illegal',type:'FIRE',skill_damage_type:'Physical',base_power:200,base_accuracy:100}];
 let b=api.build(s,m,'Physical attacker');eq(b.moves.map(x=>x.id),[1,2]);eq(b.moves[0].methods.length,2);eq(b.support.map(x=>x.id),[4]);eq(b.iv,[31,31,31,0,31,31]);
 b=api.build(s,m,'Mixed attacker');eq(b.moves.map(x=>x.id),[1,3,2]);eq(b.ev,[0,128,0,128,0,252]);eq(b.iv,[31,31,31,31,31,31]);
 b=api.build(s,m,'Physical wall');eq(b.ev,[252,0,252,0,0,4]);eq(b.nature,'Bold');eq(b.moves.map(x=>x.id),[3]);eq(api.build(s,m,'Special wall').ev,[252,0,0,0,252,4]);bad(()=>api.build(s,m,'Bad'));
 const p={object_id:'owned',species_id:10,form_id:0,iv:[31,0,31,31,31,31],ev:[10,0,20,0,0,0],nature_name:'Bold'};
 const c=api.compareOwnedBuild(p,10,b);eq(c.natureMatches,true);eq(c.ev[0].change,242);eq(c.ev[2].change,232);eq(c.iv.every(x=>x.matches),true);bad(()=>api.compareOwnedBuild(p,11,b));bad(()=>api.compareOwnedBuild({...p,form_id:1},10,b));bad(()=>api.compareOwnedBuild({...p,ev:[1]},10,b));
}
test('role builds, legal move methods and owned build comparisons',()=>buildTests(api));

function evTests(api){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const bad=f=>{let threw=false;try{f()}catch{threw=true}if(!threw)throw Error('Expected rejection')};
 eq(api.evBudget([4,252,0,0,0,252]),{total:508,effective:508,remaining:2,remainder:0,statUnits:127,maxUseful:508});
 eq(api.evBudget([6,252,0,0,0,252]).remainder,2);
 eq(api.evBudget([1,1,1,1,1,1]).effective,0);
 bad(()=>api.evBudget([252,252,10,0,0,0]));
 const option=(total,species='A')=>({total,species,region:'Test',place:'Route',method:'Grass',size:1});
 let o=[option(10),option(6),option(2),option(6),option(6,'B')];
 let r=api.exactEncounters(12,o);eq([r.exact,r.battles,r.remaining],[true,2,0]);eq(r.steps.reduce((s,x)=>s+x.count*x.yieldEV,0),12);
 r=api.exactEncounters(12,[option(10),option(6)]);eq(r.steps.map(x=>[x.yieldEV,x.count]),[[6,2]]);
 r=api.exactEncounters(13,[option(6),option(4)]);eq([r.exact,r.achieved,r.remaining,r.battles],[false,12,1,2]);
 r=api.exactEncounters(12,[option(3),option(3),option(3,'B')],2);eq([r.exact,r.battles,r.steps[0].optionCount],[true,2,2]);
 eq(api.exactEncounters(3,[option(2)],2).achieved,0);
 eq(api.exactEncounters(0,[]).exact,true);eq(api.exactEncounters(8,[]).remaining,8);
 bad(()=>api.exactEncounters(253,o));bad(()=>api.exactEncounters(10,o,3));
}
test('EV budget and exact encounter combinations',()=>evTests(api));

function extractionTests(A){
 const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))};
 const bad=f=>{let t=false;try{f()}catch{t=true}if(!t)throw Error('Expected rejection')};
 const base={plots:10,recipe:[2,1],stock:[20,10],seedYield:[2,1],berryYield:5,price:100,seedPrices:[100,100],tool:5,fee:0,hours:24};
 let r=A.extractionOptions(base);eq(r.harvest,50);eq(r.optimal.extract,10);eq(r.optimal.sell,40);eq(r.optimal.repeatCash,3950);eq(r.sellAll.repeatCash,2000);eq(r.improvement,1950);eq(r.selfSufficient.extract,10);eq(r.sustainabilityCost,0);
 r=A.extractionOptions({...base,seedPrices:[10,10]});eq(r.optimal.extract,0);eq(r.selfSufficient.extract,10);eq(r.sustainabilityCost,750);
 r=A.extractionOptions({...base,seedYield:[2,0]});eq(r.selfSufficient,null);eq(r.optimal.repeatBuy,[0,10]);
 r=A.extractionOptions({...base,plots:1,recipe:[2,1],seedYield:[.5,.25],berryYield:4.9,price:0,tool:0});eq(r.harvest,4);eq(r.selfSufficient.extract,4);eq(r.optimal.produced,[2,1]);
 r=A.extractionOptions({...base,price:0,tool:0,seedPrices:[0,0]});eq(r.optimal.extract,0);
 bad(()=>A.extractionOptions({...base,plots:100000,berryYield:2}));bad(()=>A.extractionOptions({...base,seedYield:[-1,1]}));
}
test('exact berry extraction and self-sufficient alternatives',()=>extractionTests(api));

test('time-aware EV training prefers faster exact locations over fewer battles',()=>{const o=(place,size,total,species='A')=>({region:'Unova',place,size,total,species});const rows=[o('Slow',5,10),o('Fast',1,2),o('Fast',3,6),o('Partial',5,15)];const r=api.timedEncounters(12,rows,{singleSeconds:3,horde3Seconds:5,horde5Seconds:60,travelMinutes:1});eq(r.best.place,'Fast');eq(r.best.achieved,12);eq(r.best.battles,2);eq(r.best.totalSeconds,70);eq(api.timedEncounters(12,rows,{region:'Kanto'}).best,null);const x=api.timedEncounters(13,[o('A',1,2)],{mult:2});eq(x.best.achieved,12);eq(x.best.remaining,1);});

test('level, nature, EV and IV stat math and simplified damage range',()=>{const spec={id:1,stats:Object.fromEntries(api.S.map(k=>[k,100]))},v=api.calculatedStats(spec,{level:50,iv:Array(6).fill(31),ev:[252,252,0,0,0,0],nature:'Adamant'});eq(v.stats,[207,167,120,108,120,120]);eq(api.calculatedStats({...spec,id:292},{level:50,iv:Array(6).fill(31),ev:Array(6).fill(0),nature:'Jolly'}).stats[0],1);eq(api.natureFactors('Jolly'),[100,100,100,90,100,110]);const r=api.damagePreview({level:50,power:100,attack:150,defense:100,hp:180,stab:1.5,type:2});eq([r.base,r.min,r.max,r.rolls.length],[68,171,204,16]);eq(api.damagePreview({level:50,power:100,attack:150,defense:100,hp:180,type:0}).max,0);throws(()=>api.calculatedStats(spec,{level:50,iv:Array(6).fill(31),ev:Array(6).fill(252),nature:'Hardy'}));});

test('combined EV itinerary shares travel cost across stats, avoids incompatible seasons and exposes gaps',()=>{const o=(place,total,size=1,season='')=>({region:'Unova',place,total,size,season,species:'A'}),r=[{stat:'attack',needed:12,options:[o('Shared',2),o('A',3)]},{stat:'speed',needed:12,options:[o('Shared',2),o('B',3)]}];let z=api.trainingItinerary(r,{singleSeconds:5,travelMinutes:5});eq(z.areas.map(a=>a.place),['Shared']);eq([z.achieved,z.battles,z.travelSeconds,z.complete],[24,12,300,true]);z=api.trainingItinerary([...r,{stat:'hp',needed:4,options:[o('Winter',2,1,'Winter')]}],{travelMinutes:5});eq(z.remaining,4);eq(z.unavailable[0].stat,'hp');eq(api.trainingItinerary([...r,{stat:'hp',needed:4,options:[o('Winter',2,1,'Winter')]}],{season:'Winter'}).complete,true)});

test('gear candidates use exact official items, role, evolution and stock; retain every listed ability',()=>{const spec={abilities:[{id:1,name:'Guts'},{id:2,name:'Unknown ability'}],evolutions:[]},items=[{id:1,name:'Choice Band'},{id:2,name:'Choice Specs'},{id:3,name:'Leftovers'},{id:4,name:'Eviolite'},{id:5,name:'Life Orb'}],r=api.gearSuggestions(spec,{physical:true},items,[{id:1,qty:2,price:100}]);eq(r.rows.map(x=>x.id),[1,5]);eq(r.rows[0].owned,2);eq(r.abilities.length,2);eq(api.gearSuggestions(spec,{bulky:true},items).rows.map(x=>x.id),[3]);eq(api.gearSuggestions({...spec,evolutions:[{id:7}]},{bulky:true},items).rows.map(x=>x.id),[3,4]);});

test('saved EV goals retain individual identity, exact targets and dated observations',()=>{
 const A=require('../v5-planner.js'),assert=require('node:assert/strict'),mon={object_id:'90071992547409939',species_id:1,species_name:'Base',form_id:0,ev:[10,100,0,0,0,50]},at='2026-11-01T00:00:00Z',later='2026-11-02T00:00:00Z',target=[4,252,0,0,0,252],g=A.saveEVGoal(mon,target,{id:'g',importedAt:at});
 let r=A.reviewEVGoal(g,[mon],at);assert.equal(r.remainingDistance,360);assert.equal(r.rows[0].berries,1);assert.equal(r.complete,false);
 const evolved={...mon,species_id:2,ev:[4,252,0,0,0,250]};r=A.reviewEVGoal(g,[evolved],later);assert.equal(r.remainingDistance,2);assert.equal(r.netProgress,358);assert.equal(r.speciesChanged,true);
 assert.equal(A.reviewEVGoal(g,[{...evolved,object_id:'other'}],later).status,'Pokémon missing from snapshot');
 assert.equal(A.reviewEVGoal(g,null,later).status,'Inventory not imported');
 assert.equal(A.reviewEVGoal(g,[mon],'2026-10-31T00:00:00Z').status,'Snapshot predates goal baseline');
 const next=A.captureEVGoal(g,[evolved],later);assert.equal(next.observations.length,1);assert.equal(g.observations.length,0);
 assert.throws(()=>A.captureEVGoal(next,[evolved],later),/newer/);
 assert.equal(A.reviewEVGoal(g,[{...evolved,ev:target}],later).complete,true);
 assert.equal(A.reviewEVGoal(g,[{...evolved,ev:[6,252,0,0,0,252]}],later).complete,false);
 assert.throws(()=>A.saveEVGoal(mon,[252,252,252,0,0,0],{id:'bad',importedAt:at}),/budget/);
});

test('saved individual builds compare selected exact stats, moves, ability and held item without treating unknown as met',()=>{
 const A=require('../v5-planner.js'),assert=require('node:assert/strict'),spec={id:1,name:'Test',moves:[{id:7}],abilities:[{name:'Test ability'}]},b={role:'Physical attacker',nature:'Jolly',iv:[31,31,31,0,31,31],ev:[4,252,0,0,0,252]},mon={object_id:'a',species_id:1,form_id:0,iv:b.iv.slice(),ev:b.ev.slice(),nature_name:'Jolly',moves:[{move_id:7}],ability_name:'Test ability',held_item_name:'Test item'},at='2026-11-01T00:00:00Z',g=A.saveBuildGoal(mon,spec,b,{id:'g',importedAt:at,moveIds:[7],ability:'Test ability',heldItem:'Test item',items:[{id:1,name:'Test item'}]});
 assert.equal(A.reviewBuildGoal(g,[mon],at).complete,true);
 assert.equal(A.reviewBuildGoal(g,[{...mon,moves:[]}],at).complete,false);
 assert.equal(A.reviewBuildGoal(g,[{...mon,held_item_name:undefined}],at).checks.find(x=>x.key==='held item').met,null);
 assert.equal(A.reviewBuildGoal(g,[{...mon,species_id:2}],at).status,'Species or form changed — review build target');
 assert.equal(A.reviewBuildGoal(g,[{...mon,object_id:'b'}],at).complete,false);
 assert.throws(()=>A.saveBuildGoal(mon,spec,b,{id:'bad',importedAt:at,moveIds:[99]}),/learnset/);
 assert.throws(()=>A.saveBuildGoal(mon,spec,b,{id:'bad',importedAt:at,ability:'Unknown'}),/reference/);
});

test('custom build moves include all learnset methods, missing metadata and exact machine candidates',()=>{
 const A=require('../v5-planner.js'),assert=require('node:assert/strict'),spec={id:1,moves:[{id:7,type:'level',level:20},{id:7,type:'TM??'},{id:8,type:'EGG'},{id:9,type:'PREVO'}]},moves=[{id:7,name:'Test hit',skill_damage_type:'Physical'},{id:8,name:'Test support',skill_damage_type:'Status'}],items=[{id:1,name:'TM - Test hit'},{id:2,name:'HM - Test hit'},{id:3,name:'TM - Test hit extra'}],g={speciesId:1,objectId:'a',moveIds:[7,8,9,10]},mon={object_id:'a',species_id:1,form_id:0,moves:[{move_id:8}]};
 const options=A.buildMoveOptions(spec,moves);assert.equal(options.length,3);assert.equal(options.find(x=>x.id===7).methods.length,2);assert.equal(options.find(x=>x.id===9).referenceMissing,true);
 const r=A.missingBuildMoves(g,spec,mon,moves,items);assert.deepEqual(r.rows.map(x=>x.id),[7,9,10]);assert.deepEqual(r.rows[0].machines.map(x=>x.id),[1,2]);assert.equal(r.rows[2].status,'No longer in current learnset');
 assert.equal(A.missingBuildMoves(g,spec,{...mon,moves:[{}]},moves,items).status,'Current moves not fully known');
 assert.equal(A.missingBuildMoves(g,spec,{...mon,object_id:'b'},moves,items).rows.length,0);
});

test('custom build targets validate all six stats, nature and total EV budget',()=>{
 const assert=require('node:assert/strict'),base={role:'Physical attacker',nature:'Jolly',iv:[31,31,31,0,31,31],ev:[4,252,0,0,0,252]},x=api.customBuild(base,{nature:'Adamant',iv:['31','31','31','0','31','0'],ev:['252','252','4','0','0','0']});
 assert.equal(x.nature,'Adamant');assert.deepEqual(x.iv,[31,31,31,0,31,0]);assert.deepEqual(x.ev,[252,252,4,0,0,0]);assert.equal(base.nature,'Jolly');assert.deepEqual(base.ev,[4,252,0,0,0,252]);
 assert.throws(()=>api.customBuild(base,{ev:[252,252,252,0,0,0]}),/budget/);
 assert.throws(()=>api.customBuild(base,{iv:[31,31,31,31,31,32]}));assert.throws(()=>api.customBuild(base,{nature:'Unknown'}),/nature/);assert.throws(()=>api.customBuild(base,{ev:[4,252,0,0,0,'']}));
});

test('build item requests require explicit exact TM selection and remove learned moves and equipped items',()=>{
 const A=require('../v5-planner.js'),S=require('../v5-supply.js'),assert=require('node:assert/strict'),spec={id:1,moves:[{id:7,type:'TM??'},{id:8,type:'level',level:5}]},moves=[{id:7,name:'Hit'},{id:8,name:'Other'}],items=[{id:9,name:'TM - Hit'},{id:10,name:'HM - Hit'},{id:11,name:'Choice item'}],g={id:'g',objectId:'a',speciesId:1,moveIds:[7,8],heldItem:'Choice item'},mon={object_id:'a',species_id:1,form_id:0,moves:[],held_item_name:''};
 assert.deepEqual(A.buildItemNeeds(g,mon,spec,moves,items).needs,[{id:11,qty:1}]);
 assert.throws(()=>A.selectBuildMachine(g,7,10,spec,moves,items),/TM candidate/);assert.throws(()=>A.selectBuildMachine(g,8,9,spec,moves,items),/TM candidate/);
 const next=A.selectBuildMachine(g,7,9,spec,moves,items),r=A.buildItemNeeds(next,mon,spec,moves,items);assert.deepEqual(r.needs,[{id:11,qty:1},{id:9,qty:1}]);assert.equal(r.warnings.length,1);
 const equipped={...mon,moves:[{move_id:7},{move_id:8}],held_item_name:'Choice item'};assert.deepEqual(A.buildItemNeeds(next,equipped,spec,moves,items).needs,[]);
 const req=S.snapshot(S.buildGoalSource(next),'Build',r.needs,items),review=x=>A.buildItemNeeds(x,equipped,spec,moves,items);assert.deepEqual(S.liveBuildRequests([req],[next],review,items).requests[0].needs,[]);assert.equal(S.liveBuildRequests([req],[next],review,items,new Set(['a'])).requests.length,0);
});

test('party readiness uses manual regional cap, excludes PC-only and flags consumed or above-cap members',()=>{
 const spec={id:1,name:'A',stats:{hp:80,attack:100,defense:80,sp_attack:50,sp_defense:80,speed:80},types:['WATER'],moves:[{id:1,type:'level',level:5}],abilities:[]};
 const move={id:1,name:'Hit',type:'WATER',skill_damage_type:'Physical',base_power:80,base_accuracy:100};
 const mon=(id,extra={})=>({object_id:id,species_id:1,species_name:'A',form_id:0,level:20,location:'party',iv:[10,10,10,10,10,10],ev:[0,0,0,0,0,0],nature_name:'Hardy',moves:[{move_id:1}],...extra});
 const roster=[mon('a'),mon('b',{level:50}),mon('c'),mon('d',{location:'pc'}),mon('e',{location:'pc',locations:['pc','party']})];
 const q=api.partyReadiness(roster,[spec],[move],{cap:30,region:'Unova',consumedIds:['c'],protectedIds:['a']});
 eq(q.rows.length,4);eq(q.within,2);eq(q.above,1);eq(q.rows[0].protected,true);eq(q.rows[0].knownMoves[0].name,'Hit');ok(q.rows[0].targetEV);eq(q.rows[2].status,'Recorded as consumed — refresh snapshot');eq(api.partyReadiness([mon('a')],[spec],[move]).rows[0].status,'Confirm current obedience cap');
});

test('one-step breeding excludes incomplete or impossible parents and rejects duplicate IDs',()=>{
 const assert=require('node:assert/strict'),{p}=fixture();
 const ref=[{id:1,name:'Synthetic female-only target',egg_groups:['field'],gender_ratio:254,evolutions:[]},{id:3,name:'Synthetic mixed donor',egg_groups:['field'],gender_ratio:127,evolutions:[]},{id:132,name:'Ditto',egg_groups:['ditto'],gender_ratio:255,evolutions:[]}];
 const mother=p('mother',1,1,[31,0,0,0,0,0]),donor=p('donor',3,0,[0,31,0,0,0,0]),ditto=p('ditto',132,-1,[0,31,0,0,0,0]),costs={brace:10,stone:5,gender:0};
 const plan=records=>api.breeding(records,ref,1,[0,1],'',costs);
 assert.equal(plan([mother,donor]).completeCount,1);
 assert.equal(plan([mother,ditto]).completeCount,1);
 assert.equal(plan([mother,{...ditto,gender:0}]).pairs,0);
 assert.equal(plan([{...mother,gender:0},ditto]).pairs,0);
 assert.equal(plan([mother,{...donor,form_id:undefined}]).pairs,0);
 assert.equal(plan([mother,{...donor,iv:[0,31,0,0,0,32]}]).pairs,0);
 assert.equal(plan([mother,{...donor,iv:[0,'31',0,0,0,0]}]).pairs,0);
 assert.equal(plan([mother,{...donor,object_id:''}]).pairs,0);
 assert.throws(()=>plan([mother,donor,{...donor,location:'party'}]),/Deduplicate/);
 assert.equal(plan([mother,donor,{...ditto,shiny:true}]).protectedCount,1);
});
