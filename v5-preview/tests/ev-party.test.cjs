const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const m=(id,cur=0,tar=252,gain=10)=>({id,label:id,current:[0,cur,0,0,0,0],target:[0,tar,0,0,0,0],yield:[0,gain,0,0,0,0],participation:"active",confirmed:true});
 const run=(members,extra={})=>api.stage({members,conditionsConfirmed:true,...extra});
 test("parallel recipients complete at different times",()=>{const r=run([m("a",242),m("b",0)]);a.equal(r.status,"recipient-completed");a.equal(r.battles,1);a.equal(r.members[1].after[1],10);a.equal(r.stopIds[0],"a")});
 test("same target and gains complete together",()=>{const r=run([m("a"),m("b")]);a.equal(r.status,"complete");a.equal(r.battles,26)});
 test("unsafe exact nonmax target stops all",()=>{const r=run([m("a",0,24),m("b")]);a.equal(r.status,"stop-before-overshoot");a.equal(r.battles,2);a.equal(r.members[1].after[1],20)});
 test("battler unwanted EVs stop before battle",()=>{const r=run([m("a"),m("b",0,0)]);a.equal(r.battles,0);a.equal(r.stopIds[0],"b")});
 test("unknown participation blocks stage",()=>a.equal(run([m("a"),{...m("b"),participation:"unknown"}]).status,"review"));
 test("no-gain member may be present with incomplete target",()=>{const r=run([m("a"),{...m("b"),participation:"no-gain",yield:null}]);a.equal(r.battles,26);a.equal(r.members[1].after[1],0)});
 test("independent measured gains",()=>{const r=run([m("a",0,20,5),m("b",0,80,20)]);a.equal(r.battles,4);a.equal(r.status,"complete")});
 test("duplicate member IDs fail",()=>a.throws(()=>run([m("a"),m("a")])));
 test("uncertain total cap never silently allocates",()=>{const a1={...m("a"),current:[252,250,6,0,0,0],target:[252,252,6,0,0,0],yield:[0,10,1,0,0,0]};a.equal(run([a1]).status,"stop-before-overshoot")});
 test("unwanted existing EVs block training",()=>a.equal(run([m("a",20,10)]).status,"reduce-excess-first"));
})(test,assert,require('../v5-ev-party.js'));
