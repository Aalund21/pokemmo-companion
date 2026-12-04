const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const step=(patch={})=>({id:"tm",label:"TM",access:"accessible",cash:1000,bp:0,hours:1,...patch});
 const opt=(id,patch={})=>({id,label:id,compatibility:"reviewed",evolution:"cleared",steps:[step()],...patch});
 const run=(options,patch={})=>api.compare({cash:5000,bp:300,hours:4,options,...patch});
 test("owned items have no remaining acquisition burden",()=>{const r=run([opt("a",{steps:[step({access:"owned",cash:null,bp:null,hours:null})]})]).results[0];a.equal(r.remainingCash,0);a.equal(r.status,"within-entered-budgets")});
 test("locked access is not solved by low price",()=>{const r=run([opt("a",{steps:[step({access:"locked",gate:"Later area",cash:0})]})]).results[0];a.equal(r.status,"blocked");a.equal(r.blocked.includes("TM: Later area"),true)});
 test("unknown access or price cannot be ready",()=>{a.equal(run([opt("a",{steps:[step({access:"unknown",cash:null})]})]).results[0].status,"review")});
 test("evolution and compatibility independently block",()=>{a.equal(run([opt("a",{evolution:"must-cancel"})]).results[0].status,"blocked");a.equal(run([opt("a",{compatibility:"incompatible"})]).results[0].status,"blocked")});
 test("known subtotal over budget blocks even with missing costs",()=>{const r=run([opt("a",{steps:[step({cash:6000}),step({id:"other",cash:null})]})]).results[0];a.equal(r.status,"blocked");a.equal(r.remainingCash,null);a.equal(r.knownCash,6000)});
 test("independent currencies prevent misleading cheapest rank",()=>{const r=run([opt("cash",{steps:[step({cash:2000,bp:0})]}),opt("bp",{steps:[step({cash:0,bp:200})]}),opt("dominated",{steps:[step({cash:3000,bp:250,hours:2})]})]);a.equal(r.frontier.join(","),"cash,bp")});
 test("missing positive budget stays unknown; zero cost needs no budget",()=>{a.equal(run([opt("a")],{cash:null}).results[0].status,"review");a.equal(run([opt("a",{steps:[step({cash:0})]})],{cash:null}).results[0].status,"within-entered-budgets")});
 test("duplicate steps and options rejected",()=>{a.throws(()=>run([opt("a"),opt("a")]));a.throws(()=>run([opt("a",{steps:[step(),step()]})]))});
 test("incomplete evolution review stays unapproved",()=>a.equal(run([opt("a",{evolution:"unknown"})]).results[0].status,"review"));
 test("zero entered cost, gate and access edits are pending",()=>{a.equal(api.pending("step",{access:"unknown",cash:"",label:""}),false);for(const v of [{cash:"0"},{bp:"0"},{hours:"0"},{access:"owned"},{gate:"Cut"},{label:"TM"}])a.equal(api.pending("step",v),true);});
 test("unfinished alternative includes compatibility or evolution selection",()=>{a.equal(api.pending("option",{compatibility:"unknown",evolution:"unknown"}),false);for(const v of [{label:"Build"},{compatibility:"reviewed"},{evolution:"not-needed"}])a.equal(api.pending("option",v),true);a.throws(()=>api.requireClear("step",{cash:"0"}));a.throws(()=>api.requireClear("option",{evolution:"cleared"}));});
})(test,assert,require('../v5-build-alternatives.js'));
