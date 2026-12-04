const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,a,api){
 const area=(id,name,items=[],connections=[])=>({id,region:"Hoenn",name,source:{url:"https://example.test"},items,connections});
 const item=(id,name,requires,extra={})=>({id,name,requires,location:"Fixture",...extra});
 const routes=[area("hoenn:petalburg-woods","Petalburg Woods",[],[{name:"Route 104",direction:"exit",requires:[]}]),area("hoenn:route-104","Route 104",[item("tm","TM - False Swipe",["Cut"]),item("other","False Swipe-like",[])],[{name:"Town",direction:"north",requires:null}]),area("hoenn:town","Town",[item("sub","TM - Substitute",null)])];
 test("exact TM matching and separate encounter lead",()=>{const x=api.build(routes,"breloom");a.equal(x.length,3);a.equal(x.some(r=>r.target==="Shroomish"),true);a.equal(x.some(r=>r.target==="False Swipe-like"),false)});
 test("unknown acquisition gates remain unknown",()=>{a.equal(api.build(routes,"breloom").find(r=>r.target.includes("Substitute")).requirementsUnknown,true)});
 test("known path does not approve item acquisition",()=>{const x=api.paths(routes,"hoenn:petalburg-woods",api.build(routes,"breloom"));const r=x.find(r=>r.target.includes("False Swipe"));a.equal(r.pathStatus,"listed-path-review");a.equal(r.itemMissing.join(","),"Cut");a.equal(r.routeEligible,false)});
 test("null connection cannot become a safe path",()=>{const x=api.paths(routes,"hoenn:petalburg-woods",api.build(routes,"breloom"));a.equal(x.find(r=>r.target.includes("Substitute")).pathStatus,"no-known-gate-path")});
 test("explicit gate preserved when path gated",()=>{const changed=routes.map((r,i)=>i===0?{...r,connections:[{name:"Route 104",direction:"exit",requires:["Surf"]}]}:r);const x=api.paths(changed,"hoenn:petalburg-woods",api.build(changed,"breloom"));a.equal(x.find(r=>r.target.includes("False Swipe")).pathMissing.join(","),"Surf")});
 test("cross-region acquisition never invents transportation",()=>{const x=api.paths(routes,"hoenn:petalburg-woods",[{region:"Unova",area:"Route 9",requires:[]}]);a.equal(x[0].pathStatus,"other-region")});
 test("unknown preset rejected",()=>a.throws(()=>api.build(routes,"fake")));
})(test,assert,require('../v5-build-acquisition.js'));
