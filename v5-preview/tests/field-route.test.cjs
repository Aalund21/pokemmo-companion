const test=require('node:test'),assert=require('node:assert/strict');
const adapter=require('../v5-field-route.js'),route=require('../v5-drop-route.js'),graph=require('../v5-path-graph.js');
let healer;try{healer=require('../v5-field-healers.js')}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
if(!healer)test('field healer integration requires PR #54',{skip:true},()=>{});else (function tests(test,assert,adapter,route,graph,healer){
 const rows=[{id:"unova:desert-resort",region:"Unova",name:"Desert Resort",source:{url:"fixture"},connections:[{name:"Route 4",direction:"south",requires:[]}]},{id:"unova:route-4",region:"Unova",name:"Route 4",source:{url:"fixture"},connections:[{name:"Desert Resort",direction:"north",requires:[]}]},{id:"unova:nacrene-city",region:"Unova",name:"Nacrene City",source:{url:"fixture"},connections:[]}];
 const g=graph.graph(rows),a=graph.key("Unova","Desert Resort"),b=graph.key("Unova","Route 4"),c=graph.key("Unova","Nacrene City");
 const site=(id,node)=>({id,node,attempts:1,secondsPerAttempt:10,supplyCost:0,healUnits:1,readyAfter:0,cooldown:0,probability:.5,itemsPerSuccess:1});
 const input={graph:g,timings:g.edges.map(e=>({key:route.edgeKey(e),seconds:10,cost:0})),unlocked:[],start:a,sites:[site("a",a),site("b",b)],cycles:1,healing:{mode:"field",capacity:1,initial:1,centers:[{node:c,seconds:5,reviewed:true}]},unitPrice:100,saleFeeRate:0};
 const check={healerId:"doctor-jerry",areaId:"unova:desert-resort",scope:"fixture-a",patch:"fixture",currentAccess:true,trainerVictory:true,geometryReviewed:true,mapRevision:"r1",currentMapRevision:"r1",repeatable:true,requiresBattleNow:false,restores:{pp:true},fullRestoreOfResource:true,seconds:5,cost:2};
 const deps={healers:healer,routes:rows,graphApi:graph,scope:"fixture-a",patch:"fixture",resource:"pp",reviews:[check]};
 const status=(p,id)=>p.diagnostics.find(d=>d.id===id).status;
 test("unverified public reference is not a usable stop",()=>{const p=adapter.prepare(input,{...deps,reviews:[]});assert.equal(p.input.healing.fieldStops.length,0);assert.equal(status(p,"doctor-jerry"),"review")});
 test("reviewed field healer detour includes time and cost",()=>{const p=adapter.prepare(input,deps),r=route.simulate(p.input,["a","b"]);assert.equal(status(p,"doctor-jerry"),"eligible");assert.equal(r.totalSeconds,35);assert.equal(r.cost,2);assert.equal(r.steps.find(s=>s.kind==="heal-field").healerId,"doctor-jerry")});
 test("center-only mode ignores field entries",()=>{const p=adapter.prepare(input,deps);const r=route.simulate({...p.input,healing:{...p.input.healing,mode:"center"}},["a","b"]);assert.equal(r.status,"unresolved")});
 test("battle pending, patch or character mismatch block field usage",()=>{for(const delta of [{requiresBattleNow:true},{patch:"old"},{scope:"other"},{trainerVictory:false}])assert.equal(adapter.prepare(input,{...deps,reviews:[{...check,...delta}]}).input.healing.fieldStops.length,0)});
 test("PP not inferred from HP, partial restores and unknown costs excluded",()=>{for(const delta of [{restores:{hp:true}},{fullRestoreOfResource:false},{cost:null}])assert.equal(adapter.prepare(input,{...deps,reviews:[{...check,...delta}]}).input.healing.fieldStops.length,0)});
 test("field-only eligible stop works without a center",()=>{const r=adapter.optimize({...input,healing:{...input.healing,centers:[]}},deps,route);assert.equal(r.result.best.status,"planned")});
 test("no verified stops returns explicit unresolved state",()=>{const r=adapter.optimize({...input,healing:{...input.healing,centers:[]}}, {...deps,reviews:[]},route);assert.equal(r.result,null)});
 test("temporary story healer never passes as repeatable",()=>{assert.equal(status(adapter.prepare(input,deps),"castle-anthea"),"story-only")});
})(test,assert,adapter,route,graph,healer);
