const assert=require('node:assert/strict'),test=require('node:test'),A=require('../v5-catalog.js');
const b={name:'Example',seeds:[0,0,1],min:5,max:7};
const sample={plots:12,prices:[300,700],sale:100,fee:5,toolCost:50,recovery:[1,.5,0,0,0,0,0,0,0,0]};
test('harvest compares net berry and seed sales after tool costs and fees',()=>{
 const q=A.patchHarvestDecision(b,sample);
 assert.deepEqual(q.yieldRange,[60,84]);assert.equal(q.expected,72);
 assert.equal(q.extractorTotal,3600);assert.equal(q.saleSeeds,40860);assert.equal(q.saleBerries,6840);
 assert.equal(q.saleGuide,'seeds');
});
test('replant uses required quantities and opportunity cost; no surplus credit',()=>{
 const q=A.patchHarvestDecision(b,sample);
 assert.deepEqual(q.need.slice(0,2),[24,12]);assert.equal(q.fullReserve,24);assert.equal(q.buy,15600);
 assert.equal(q.extract.berries,24);assert.equal(q.extract.total,3480);assert.equal(q.replantGuide,'extract');
 const exp=A.patchHarvestDecision(b,{...sample,toolCost:1000});
 assert.equal(exp.replantGuide,'buy');assert.equal(exp.saleGuide,'berries');
});
test('can suggest partial extraction and bought shortages if the same berry never yields one seed',()=>{
 const q=A.patchHarvestDecision(b,{...sample,recovery:[1,0,0,0,0,0,0,0,0,0]});
 assert.equal(q.fullReserve,null);assert.equal(q.extract.berries,24);assert.equal(q.extract.short[1],12);assert.equal(q.extract.topup,8400);
});
test('hold threshold never predicts future pricing; unknown inputs stay unknown',()=>{
 assert.equal(A.patchHarvestDecision(b,{...sample,minNet:600}).saleGuide,'hold');
 for(const input of [{toolCost:''},{fee:''},{recovery:null},{sale:''},{prices:[300,'']}]){
  assert.equal(A.patchHarvestDecision(b,{...sample,...input}).saleGuide,'unpriced');
 }
 assert.equal(A.patchHarvestDecision(b,{...sample,sale:0,toolCost:0,prices:[0,0],fee:0}).saleGuide,'hold');
});

test('rare required seeds drive a range without inventing 30% odds',()=>{
 const p=A.patchHarvestDecision(b,{...sample,recovery:[1,.3,0,0,0,0,0,0,0,0]});
 assert.deepEqual(p.reserveEstimate,{low:35,typical:40,high:48,seed:1,rate:.3,need:12});
 const sparse=A.patchHarvestDecision(b,{...sample,recovery:[1,.04,0,0,0,0,0,0,0,0]});
 assert.equal(sparse.reserveEstimate.high,null);
 assert.equal(sparse.fullReserve,null);
 const missing=A.patchHarvestDecision(b,{...sample,recovery:[1,0,0,0,0,0,0,0,0,0]});
 assert.equal(missing.reserveEstimate,null);
});
test('a higher drop rate can still be limiting when a recipe needs more of that seed',()=>{
 const p=A.patchHarvestDecision(b,{...sample,recovery:[.5,.4,0,0,0,0,0,0,0,0]});
 assert.equal(p.reserveEstimate.seed,0);
 assert.equal(p.reserveEstimate.typical,48);
});

test('cycle profit subtracts seed replacement cost once and preserves losses',()=>{
 const q=A.patchHarvestDecision(b,sample);
 assert.equal(q.profitBerries,-8760);assert.equal(q.profitSeeds,25260);
});
test('cycle profit is independently gated by known cost and proceeds',()=>{
 const q=A.patchHarvestDecision(b,{...sample,recovery:null});
 assert.equal(q.profitBerries,-8760);assert.equal(q.profitSeeds,null);
 const noCost=A.patchHarvestDecision(b,{...sample,prices:[300,'']});
 assert.equal(noCost.profitBerries,null);assert.equal(noCost.profitSeeds,null);
 const noTool=A.patchHarvestDecision(b,{...sample,toolCost:''});
 assert.equal(noTool.profitBerries,-8760);assert.equal(noTool.profitSeeds,null);
});

test('low and high harvest scenarios include replacement cost and variable extraction costs',()=>{
 const q=A.patchHarvestDecision(b,sample);
 assert.deepEqual(q.profitScenarios,[{quantity:60,berries:-9900,seeds:18450},{quantity:84,berries:-7620,seeds:32070}]);
});
test('harvest scenarios preserve unknown data and loss-making extraction',()=>{
 const q=A.patchHarvestDecision(b,{...sample,toolCost:1000});
 assert.ok(q.profitScenarios[1].seeds<q.profitScenarios[0].seeds);
 const noRecovery=A.patchHarvestDecision(b,{...sample,recovery:null});
 assert.deepEqual(noRecovery.profitScenarios.map(s=>s.seeds),[null,null]);
 assert.deepEqual(noRecovery.profitScenarios.map(s=>s.berries),[-9900,-7620]);
 const noPrice=A.patchHarvestDecision(b,{...sample,prices:[300,'']});
 assert.ok(noPrice.profitScenarios.every(s=>s.berries===null&&s.seeds===null));
});

test('recorded harvest sale comparison uses actual quantity, not the forecast',()=>{
 const q=A.recordedHarvestSales(65,sample);
 assert.equal(q.quantity,65);assert.equal(q.saleBerries,6175);assert.equal(q.extractorTotal,3250);
 assert.equal(q.saleSeeds,36555);assert.equal(q.saleGuide,'seeds');
 assert.equal(A.recordedHarvestSales(65,{...sample,minNet:600}).saleGuide,'hold');
});
test('recorded harvest handles zero, invalid and missing prices without invented proceeds',()=>{
 assert.deepEqual(A.recordedHarvestSales(0,{}),{quantity:0,saleBerries:0,saleSeeds:0,extractorTotal:0,saleGuide:'none'});
 assert.equal(A.recordedHarvestSales(65,{...sample,recovery:null}).saleSeeds,null);
 assert.equal(A.recordedHarvestSales(65,{...sample,fee:''}).saleGuide,'unpriced');
 for(const n of [-1,1.5,'65',10000001])assert.equal(A.recordedHarvestSales(n,sample),null);
});

test('actual replant quantity caps extraction and preserves independent forecast',()=>{
 const q=A.patchHarvestDecision(b,{...sample,availableHarvest:10});
 assert.equal(q.available,10);assert.equal(q.expected,72);assert.equal(q.saleBerries,6840);
 assert.equal(q.fullReserve,null);assert.equal(q.extract.berries,10);assert.deepEqual(q.extract.short.slice(0,2),[14,7]);assert.equal(q.replantGuide,'extract');
 const zero=A.patchHarvestDecision(b,{...sample,availableHarvest:0});assert.equal(zero.extract,null);assert.equal(zero.replantGuide,'buy');
 const larger=A.patchHarvestDecision(b,{...sample,recovery:[.25,.1,0,0,0,0,0,0,0,0],availableHarvest:150});
 assert.equal(larger.fullReserve,120);assert.ok(larger.extract.berries<=150);
 for(const n of [-1,1.5,'65',100001])assert.equal(A.patchHarvestDecision(b,{...sample,availableHarvest:n}),null);
});
