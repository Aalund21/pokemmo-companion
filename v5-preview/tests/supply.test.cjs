const test=require('node:test'),A=require('../v5-supply.js');const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error('Mismatch '+JSON.stringify(a)+' != '+JSON.stringify(b))},bad=f=>{let yes=false;try{f()}catch{yes=true}if(!yes)throw Error('Expected rejection')};const items=[{id:1,name:'Repel'},{id:2,name:'Everstone'},{id:3,name:'Power Weight'}];
test('shared inventory deducted once across planner snapshots',()=>{const a=A.snapshot('a','First',[{name:'Repel',qty:4},{id:1,qty:1}],items,1),b=A.snapshot('b','Second',[{id:1,qty:3},{id:2,qty:1}],items,2),stock=[A.setStock({id:1,qty:5,price:100},items,1)],r=A.shopping(stock,[a,b],items);eq(r.rows.find(x=>x.id===1).buy,3);eq(r.knownCost,300);eq(r.unpriced,1);eq(r.total,null);eq(stock[0].qty,5);bad(()=>A.shopping(stock,[a,a],items));bad(()=>A.resolve([{name:'Missing',qty:1}],items));bad(()=>A.resolve([{name:'Repel',qty:1}],[...items,{id:4,name:'Repel'}]));});
test('breeding tree counts actual items, not leaves or fees',()=>{const leaf={kind:'owned'},tree={kind:'breed',items:[0,-2],parents:[leaf,{kind:'breed',items:[0,-1],parents:[leaf,{kind:'market'}]}]};eq(A.resolve(A.breedingNeeds(tree),items),[{id:3,qty:2},{id:2,qty:1}]);eq(A.shopping([A.setStock({id:3,qty:2,price:''},items,1)],[A.snapshot('b','Breed',[{id:3,qty:2}],items,1)],items).total,0)});

test('available shared inventory reserves other requests but excludes prior crafting request',()=>{const stock=[{id:1,qty:10,price:20},{id:2,qty:3,price:null}],requests=[{source:'crafting',needs:[{id:1,qty:8}]},{source:'hunting',needs:[{id:1,qty:4},{id:2,qty:5}]}];eq(A.availableStock(stock,requests,'crafting'),{stock:{1:6,2:0},prices:{1:20}});eq(stock[0].qty,10)});

test('linked breeding requirements track unfinished steps and remain separate per project',()=>{
 const A=require('../v5-supply.js'),assert=require('node:assert/strict'),items=[{id:1,name:'Power Weight'},{id:2,name:'Power Bracer'},{id:3,name:'Everstone'}],leaf={kind:'owned'},tree={kind:'breed',items:[0,-2],parents:[{kind:'breed',items:[0,1],parents:[leaf,leaf]},leaf]},p={id:'p',targetName:'Target',steps:2,tree},q={...p,id:'q'},at=1000;
 let rows=A.syncBreedingRequest([],p,items,{enable:true,at});
 assert.deepEqual(rows[0].needs,[{id:1,qty:2},{id:3,qty:1},{id:2,qty:1}]);
 rows=A.syncBreedingRequest(rows,q,items,{enable:true,at});
 const partial={...p,completedSteps:[{stepId:'root.0'}]};
 const updated=A.syncBreedingRequest(rows,partial,items,{at:2000});
 assert.deepEqual(updated.find(x=>x.source===A.projectSource(p)).needs,[{id:1,qty:1},{id:3,qty:1}]);
 assert.equal(updated.find(x=>x.source===A.projectSource(q)).needs.find(x=>x.id===1).qty,2);
 assert.equal(rows.find(x=>x.source===A.projectSource(p)).needs.find(x=>x.id===1).qty,2);
 const done=A.syncBreedingRequest(updated,{...p,completedSteps:[{stepId:'root.0'},{stepId:'root'}]},items);
 assert.deepEqual(done.find(x=>x.source===A.projectSource(p)).needs,[]);
 assert.equal(A.shopping([{id:1,qty:1,price:10}],done,items).rows.find(x=>x.id===1).buy,1);
 assert.deepEqual(A.syncBreedingRequest([],partial,items),[]);
 assert.throws(()=>A.remainingBreedingNeeds({...p,completedSteps:[{stepId:'bad'}]}),/progress/);
 assert.equal(A.syncBreedingRequest(done,p,items).find(x=>x.source===A.projectSource(p)).needs.find(x=>x.id===1).qty,2);
});

test('selected evolution items join outstanding breeding supplies until final evolution is recorded',()=>{
 const A=require('../v5-supply.js'),assert=require('node:assert/strict'),leaf={kind:'owned'},p={id:'p',targetName:'Target',steps:1,tree:{kind:'breed',items:[0,-1],parents:[leaf,leaf]},evolutionPath:{steps:[{record:{type:'ITEM',val:9}},{record:{type:'LEVEL',val:20}},{record:{type:'TRADE_WITH_ITEM',val:10}}]}},items=[{id:1,name:'Power Weight'},{id:9,name:'Stone'},{id:10,name:'Trade item'}];
 assert.deepEqual(A.remainingEvolutionNeeds(p),[{id:9,qty:1},{id:10,qty:1}]);
 const rows=A.syncBreedingRequest([],p,items,{enable:true});assert.deepEqual(rows[0].needs,[{id:1,qty:1},{id:9,qty:1},{id:10,qty:1}]);
 const finished={...p,completedSteps:[{stepId:'root'}],evolutionCompletion:{cash:100}};
 assert.deepEqual(A.syncBreedingRequest(rows,finished,items)[0].needs,[]);
 assert.throws(()=>A.remainingEvolutionNeeds({...p,evolutionPath:{steps:[{record:{type:'ITEM',val:null}}]}}),/unresolved/);
});

test('linked EV requests recalculate reductions from latest import and exclude missing or consumed individuals',()=>{
 const A=require('../v5-supply.js'),P=require('../v5-planner.js'),assert=require('node:assert/strict'),items=['Pomeg','Kelpsy','Qualot','Hondew','Grepa','Tamato'].map((x,i)=>({id:i+1,name:x+' Berry'})),mon={object_id:'a',species_id:1,form_id:0,species_name:'Test',ev:[30,0,0,0,0,0]},at='2026-11-01T00:00:00Z',g=P.saveEVGoal(mon,[0,252,0,0,0,252],{id:'g',importedAt:at}),r=A.snapshot(A.evGoalSource(g),'Training',A.evGoalNeeds(P.reviewEVGoal(g,[mon],at)),items);
 assert.equal(r.needs[0].qty,3);
 const fresh={...mon,ev:[10,100,0,0,0,0]},later='2026-11-02T00:00:00Z',review=x=>P.reviewEVGoal(x,[fresh],later);
 let x=A.liveEVRequests([r],[g],review,items);assert.equal(x.requests[0].needs[0].qty,1);assert.equal(r.needs[0].qty,3);
 assert.equal(A.shopping([{id:1,qty:1,price:100}],x.requests,items).rows[0].buy,0);
 x=A.liveEVRequests([r],[g],review,items,new Set(['a']));assert.equal(x.requests.length,0);assert.equal(x.warnings.length,1);
 x=A.liveEVRequests([r],[g],g=>P.reviewEVGoal(g,[],later),items);assert.equal(x.requests.length,0);assert.equal(x.warnings.length,1);
 const alt={...g,id:'alt'},other={...r,source:A.evGoalSource(alt)};x=A.liveEVRequests([r,other],[g,alt],review,items);assert.equal(x.requests.length,1);assert.equal(x.warnings.length,1);
});

test('league shopping targets deduct shared stock once and expire on wins, restarts or roster changes',()=>{
 const assert=require('node:assert/strict'),items=[{id:1,name:'Potion'},{id:2,name:'Ether'}],stock=[{id:1,qty:5,price:100}],source=A.leagueSupplySource('Kanto:league'),other=A.snapshot('other','Other plan',[{id:1,qty:3}],items,1);
 const rows=[{name:'Potion',target:6,stock:4,modeled:2},{name:'Ether',target:2,stock:null,modeled:null}],preview=A.leagueSupplyPreview(rows,items,stock,[other],source);
 assert.equal(preview.rows[0].free,2);assert.equal(preview.rows[0].buy,4);assert.equal(preview.rows[1].buy,null);assert.equal(preview.warnings.length,1);assert.deepEqual(preview.needs,[{id:1,qty:6},{id:2,qty:2}]);
 const attempt={signature:'["a","b"]',restarts:0,won:[],complete:false},lock={signature:attempt.signature,restarts:0,ids:['one']},r=A.leagueSupplySnapshot('Kanto:league',attempt,lock,preview,items,1),draft={locks:{'Kanto:league':lock},attempts:{}};
 assert.equal(A.liveLeagueRequests([other,r],draft).requests.length,2);
 assert.equal(A.shopping(stock,[other,r],items).rows.find(x=>x.id===1).buy,4);
 assert.equal(A.leagueSupplyPreview(rows,items,stock,[other,r],source).rows[0].free,2);
 const won={...draft,attempts:{'Kanto:league':{...attempt,won:['a']}}};assert.equal(A.liveLeagueRequests([r],won).requests.length,0);assert.equal(A.liveLeagueRequests([r],won).warnings.length,1);
 assert.equal(A.liveLeagueRequests([r],{...draft,locks:{'Kanto:league':{...lock,ids:['two']}}}).requests.length,0);
 assert.equal(A.liveLeagueRequests([r],{...draft,locks:{}}).requests.length,0);
 const unresolved=A.leagueSupplyPreview([{name:'Potion',target:2}], [...items,{id:3,name:'Potion'}],[],[],source);assert.equal(unresolved.unresolved,1);assert.throws(()=>A.leagueSupplySnapshot('Kanto:league',attempt,lock,unresolved,items,1));
 assert.throws(()=>A.leagueSupplyPreview([{name:'Ether',target:-1}],items,[],[],source));assert.throws(()=>A.leagueSupplyPreview([{name:'Potion',target:1},{name:'potion',target:1}],items,[],[],source));
 assert.throws(()=>A.leagueSupplySnapshot('Kanto:league',{...attempt,complete:true},lock,preview,items,1));
});

test('observed purchase quotes fill only missing prices, without fabricating known stock',()=>{
 const q={1:{price:125,source:'private historical completed GTL transactions',samples:2,latestAt:1000},2:{price:300,source:'private historical completed GTL transactions',samples:1,latestAt:1000}};
 const requests=[A.snapshot('a','Needs',[{id:1,qty:3},{id:2,qty:2},{id:3,qty:1}],items,1)],stock=[{id:2,qty:1,price:0}];
 const x=A.shopping(stock,requests,items,q);
 eq(x.rows.find(r=>r.id===1).stockKnown,false);eq(x.rows.find(r=>r.id===1).cost,375);eq(x.rows.find(r=>r.id===1).priceSource.samples,2);
 eq(x.rows.find(r=>r.id===2).cost,0);eq(x.rows.find(r=>r.id===2).priceSource.source,'manual quote');
 eq(x.total,null);eq(x.knownCost,375);eq(stock.length,1);
});

test('new and outstanding breeding lists share special-item rules even on completed steps',()=>{
 const assert=require('node:assert/strict'),leaf={kind:'owned'};
 const first={kind:'breed',items:[-3,5],incenseItem:'Sea Incense',parents:[leaf,leaf]};
 const tree={kind:'breed',items:[-4,-2],lightBallMoveId:344,parents:[first,leaf]};
 const p={steps:2,tree},need=(...names)=>names.map(name=>({name,qty:1}));
 assert.deepEqual(A.breedingNeeds(tree),need('Light Ball','Everstone','Sea Incense','Power Anklet'));
 assert.deepEqual(A.remainingBreedingNeeds(p),A.breedingNeeds(tree));
 assert.deepEqual(A.remainingBreedingNeeds({...p,completedSteps:[{stepId:'root.0'}]}),need('Light Ball','Everstone'));
 assert.throws(()=>A.remainingBreedingNeeds({...p,tree:{...tree,lightBallMoveId:0},completedSteps:[{stepId:'root.0'},{stepId:'root'}]}),/Invalid Light Ball/);
 const badIncense={...tree,parents:[{...first,incenseItem:'Unknown'},leaf]};
 assert.throws(()=>A.breedingNeeds(badIncense),/Invalid incense/);
 assert.throws(()=>A.remainingBreedingNeeds({...p,tree:badIncense,completedSteps:[{stepId:'root.0'}]}),/Invalid incense/);
 assert.throws(()=>A.remainingBreedingNeeds({...p,completedSteps:[{stepId:'root.0'},{stepId:'root.0'}]}),/Invalid breeding project progress/);
});
