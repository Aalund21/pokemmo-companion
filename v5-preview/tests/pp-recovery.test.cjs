const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,assert,api){
 const input={moves:[{member:"Breloom",move:"Spore",maxPP:15,currentPP:0,ppPerAttempt:1},{member:"Breloom",move:"False Swipe",maxPP:40,currentPP:0,ppPerAttempt:2}],attempts:5,secondsPerAttempt:10,supplyCostPerAttempt:0,revenuePerAttempt:100};
 const item={mode:"item",item:"leppa",stock:10,seconds:2,cost:50,effectConfirmed:true};
 test("Leppa restores only targeted move, with actual item costs",()=>{const r=api.simulate(input,item);assert.equal(r.completedAttempts,5);assert.equal(r.recoveryUses,2);assert.equal(r.cost,100);assert.equal(r.totalSeconds,54)});
 test("Elixir recovers multiple moves on same member",()=>{const r=api.simulate(input,{...item,item:"elixir"});assert.equal(r.recoveryUses,1);assert.equal(r.remaining[0].pp,5)});
 test("all-move item does not restore other party members",()=>{const r=api.simulate({...input,moves:input.moves.map((m,i)=>({...m,member:"slot "+i}))},{...item,item:"elixir"});assert.equal(r.recoveryUses,2)});
 test("PP restoration caps at max and records waste",()=>{const r=api.simulate({...input,moves:[{...input.moves[0],maxPP:3}],attempts:1},item);assert.equal(r.wastedPP,7);assert.equal(r.remaining[0].pp,2)});
 test("limited stock prevents impossible continuation",()=>{const r=api.simulate(input,{...item,stock:1});assert.equal(r.status,"partial");assert.equal(r.completedAttempts,0);assert.equal(r.remainingStock,0)});
 test("center detour is one measured full restoration",()=>{const r=api.simulate(input,{mode:"center",reviewed:true,seconds:60,cost:0});assert.equal(r.recoveryUses,1);assert.equal(r.totalSeconds,110);assert.equal(r.net,500)});
 test("no healing and unknown usage remain explicit",()=>{assert.equal(api.simulate(input,{mode:"none"}).reason,"PP exhausted");assert.equal(api.simulate({...input,moves:[{...input.moves[0],ppPerAttempt:null}]},item).status,"unresolved")});
 test("unknown revenue never becomes invented profit",()=>{assert.equal(api.simulate({...input,revenuePerAttempt:null},item).netPerHour,null);assert.throws(()=>api.simulate(input,{...item,effectConfirmed:false}))});
 test("comparison ranks complete policies ahead of partial",()=>{const r=api.compare(input,[{...item,stock:0,label:"No stock"},{...item,label:"Leppa"}]);assert.equal(r[0].label,"Leppa")});
})(test,assert,require('../v5-pp-recovery.js'));
