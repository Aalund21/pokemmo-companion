const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,assert,api){
 const spore={member:"Breloom",move:"Spore",maxPP:15,currentPP:8,ppPerAttempt:1},swipe={member:"Breloom",move:"False Swipe",maxPP:40,currentPP:20,ppPerAttempt:2};
 test("limiting move determines complete attempts",()=>{const r=api.budget({moves:[spore,swipe]});assert.equal(r.capacity,15);assert.equal(r.initial,8);assert.equal(r.limitingMoves[0].move,"Spore");});
 test("remaining PP and full PP can have different bottlenecks",()=>{const r=api.budget({moves:[spore,{...swipe,currentPP:3}]});assert.equal(r.capacity,15);assert.equal(r.initial,1);});
 test("unknown use blocks projected capacity",()=>{const r=api.budget({moves:[spore,{...swipe,ppPerAttempt:null}]});assert.equal(r.capacity,null);assert.equal(api.routeUnits(r,3),null)});
 test("zero PP cost does not create infinite capacity",()=>{assert.equal(api.budget({moves:[{...spore,ppPerAttempt:0}]}).capacity,null)});
 test("duplicate or invalid pools rejected",()=>{assert.throws(()=>api.budget({moves:[spore,{...spore,move:"spore"}]}));assert.throws(()=>api.budget({moves:[{...spore,currentPP:16}]}))});
 test("same move on different party members remains separate",()=>{const r=api.budget({moves:[spore,{...spore,member:"Breloom 2",maxPP:5,currentPP:2}]});assert.equal(r.capacity,5);assert.equal(r.initial,2)});
 test("route handoff warns when visit exceeds full PP capacity",()=>{const r=api.routeUnits(api.budget({moves:[spore,swipe]}),16);assert.equal(r.splitRequired,true);assert.equal(r.healUnits,16)});
})(test,assert,require('../v5-farm-pp.js'));
