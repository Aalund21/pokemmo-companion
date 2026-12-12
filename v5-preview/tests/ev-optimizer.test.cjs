const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const m=(id,atk=0,spd=0)=>({id,label:id,current:[0,0,0,0,0,0],target:[0,atk,0,0,0,spd]});
 const o=(id,gains,seconds=1,setup=0,reviewed=true)=>({id,label:id,gains:gains.map(([id,atk,spd])=>({id,yield:[0,atk,0,0,0,spd],confirmed:true})),seconds,setup,reviewed});
 const run=(members,options,extra={})=>api.optimize({members,options,...extra});
 test("mixed stages reach exact nonmax target",()=>{const r=run([m("a",24)],[o("horde",[["a",10,0]],1),o("single",[["a",2,0]],1)]);a.equal(r.status,"optimal-modeled");a.equal(r.battles,4);a.equal(r.seconds,4)});
 test("fastest time rather than fewest battles",()=>{const r=run([m("a",10)],[o("slow",[["a",10,0]],50),o("fast",[["a",2,0]],1)]);a.equal(r.seconds,5);a.equal(r.battles,5)});
 test("switch cost counted and grouped stages",()=>{const r=run([m("a",4,4)],[o("atk",[["a",2,0]],1,3),o("spd",[["a",0,2]],1,3)]);a.equal(r.seconds,10);a.equal(r.stages.length,2)});
 test("recipient swaps can protect finished Pokémon",()=>{const r=run([m("a",2),m("b",4)],[o("both",[["a",2,0],["b",2,0]]),o("b-only",[["a",0,0],["b",2,0]])]);a.equal(r.status,"optimal-modeled");a.equal(r.battles,2)});
 test("unreviewed configuration never chosen",()=>{const r=run([m("a",4)],[o("unreviewed",[["a",4,0]],1,0,false)]);a.equal(r.status,"review")});
 test("no exact plan retains safe partial",()=>{const r=run([m("a",5)],[o("horde",[["a",2,0]])]);a.equal(r.status,"no-exact-plan");a.equal(r.remaining,1);a.equal(r.battles,2)});
 test("max stat cap handled",()=>{const r=run([m("a",252)],[o("horde",[["a",10,0]])]);a.equal(r.battles,26)});
 test("unknown clipping never allowed",()=>{const r=run([m("a",2)],[o("bad",[["a",2,1]])]);a.equal(r.status,"no-exact-plan");a.equal(r.battles,0)});
 test("bounded search explicitly nonoptimal",()=>{const r=run([m("a",10)],[o("small",[["a",1,0]])],{stateLimit:2});a.equal(r.status,"search-limit")});
 test("missing recipient gain rejected",()=>a.throws(()=>run([m("a",2),m("b",2)],[o("bad",[["a",2,0]])])));
})(test,assert,require('../v5-ev-optimizer.js'));
