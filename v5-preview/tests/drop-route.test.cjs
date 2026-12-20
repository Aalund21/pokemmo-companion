const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,assert,api,graphApi){
 const rows=[{region:"Unova",name:"A",source:{url:"fixture"},connections:[{name:"B",direction:"east",requires:["Surf"]},{name:"C",direction:"north",requires:[]}]},{region:"Unova",name:"B",source:{url:"fixture"},connections:[{name:"A",direction:"west",requires:["Surf"]},{name:"C",direction:"north",requires:[]}]},{region:"Unova",name:"C",source:{url:"fixture"},connections:[{name:"A",direction:"south",requires:[]},{name:"B",direction:"south",requires:[]}]}];
 const graph=graphApi.graph(rows),A=graphApi.key("Unova","A"),B=graphApi.key("Unova","B"),C=graphApi.key("Unova","C");
 const timings=graph.edges.map(e=>({key:api.edgeKey(e),seconds:e.from===C||e.to===C?30:10,cost:0}));
 const site=(id,node)=>({id,node,attempts:1,secondsPerAttempt:10,supplyCost:2,healUnits:1,readyAfter:0,cooldown:100,probability:.5,itemsPerSuccess:1});
 const config={graph,timings,unlocked:["Surf"],start:A,sites:[site("a",A),site("b",B)],cycles:1,healing:{mode:"none",capacity:5,initial:5},unitPrice:100,saleFeeRate:0,returnToStart:false};
 test("uses graph gates and explicit timed directions",()=>{assert.equal(api.simulate(config,["a","b"]).totalSeconds,30);assert.equal(api.simulate({...config,unlocked:[]},["a","b"]).totalSeconds,80)});
 test("missing timed route cannot be inferred",()=>{assert.equal(api.simulate({...config,timings:[]},["a","b"]).status,"unresolved")});
 test("repeat resource cooldown starts after visit completion",()=>{const r=api.simulate({...config,cycles:2},["a","b"]);assert.equal(r.steps.filter(s=>s.kind==="wait").reduce((n,s)=>n+s.end-s.start,0),70);assert.equal(r.totalSeconds,140)});
 test("unknown respawn prevents second visit but not first",()=>{const sites=[{...config.sites[0],cooldown:null}];assert.equal(api.simulate({...config,sites},["a"]).status,"planned");assert.equal(api.simulate({...config,sites,cycles:2},["a"]).status,"unresolved")});
 test("center-only healing detours and never uses paid items",()=>{const r=api.simulate({...config,healing:{mode:"center",capacity:1,initial:1,centers:[{node:C,reviewed:true,seconds:5}]}},["a","b"]);assert.equal(r.totalSeconds,85);assert.equal(r.cost,4);assert.equal(r.steps.filter(s=>s.kind==="heal-center").length,1)});
 test("insufficient capacity or unreviewed center fails conservatively",()=>{assert.equal(api.simulate({...config,healing:{mode:"none",capacity:1,initial:1}},["a","b"]).status,"unresolved");assert.throws(()=>api.simulate({...config,healing:{mode:"center",capacity:1,initial:1,centers:[{node:C,reviewed:false,seconds:5}]}},["a","b"]))});
 test("paid healing includes cost and time",()=>{const r=api.simulate({...config,healing:{mode:"items",capacity:1,initial:1,seconds:2,cost:20}},["a","b"]);assert.equal(r.totalSeconds,32);assert.equal(r.cost,24);assert.equal(r.netProfit,76)});
 test("optimizer checks all selected orders and includes requested return",()=>{const r=api.optimize({...config,returnToStart:true});assert.equal(r.tried,2);assert.equal(r.feasible,2);assert.equal(r.best.totalSeconds,40);assert.equal(r.best.expectedItems,1)});
 test("optimizer keeps cooldown and healing budgets independent for each order",()=>{
  const input={...config,cycles:3,returnToStart:true,sites:[...config.sites,{...site("c",C),readyAfter:190,cooldown:120}],healing:{mode:"field",capacity:1,initial:0,centers:[{node:C,reviewed:true,seconds:5}],fieldStops:[{id:"paid",label:"Paid recovery",node:A,reviewed:true,seconds:2,cost:20}]}};
  const orders=["abc","acb","bac","bca","cab","cba"].map(s=>s.split(""));
  const plans=orders.map(order=>api.simulate(input,order));
  plans.sort((a,b)=>b.netPerHour-a.netPerHour||a.totalSeconds-b.totalSeconds);
  const r=api.optimize(input);
  assert.equal(r.tried,6);assert.equal(r.feasible,6);assert.deepEqual(r.failures,{});
  assert.deepEqual(r.best,plans[0]);assert.deepEqual(api.optimize(input),r);
 });
 test("direct simulation still rejects duplicate and unknown site orders",()=>{
  for(const order of [["a","a"],["a","missing"],["a"]])assert.throws(()=>api.simulate(config,order),/Order must include every selected site once/);
 });
 test("unknown rates never become profitable rankings",()=>{const r=api.optimize({...config,sites:[{...config.sites[0],probability:null},config.sites[1]]});assert.equal(r.objective,"shortest-time");assert.equal(r.best.netPerHour,null);assert.equal(r.best.order.join(","),"a,b")});
 test("unknown readiness and duplicate site identity rejected or blocked",()=>{assert.equal(api.optimize({...config,sites:[{...config.sites[0],readyAfter:null}]}).best,null);assert.throws(()=>api.optimize({...config,sites:[config.sites[0],config.sites[0]]}))});
 test("unreviewed manual edges cannot produce a plan",()=>{const g=graphApi.graph(rows,[{fromRegion:"Unova",from:"A",toRegion:"Unova",to:"B",requires:[],source:"manual",direction:"shortcut"}]);const t=g.edges.filter(e=>e.authority==="manual").map(e=>({key:api.edgeKey(e),seconds:1,cost:0}));assert.equal(api.simulate({...config,graph:g,timings:t},["a","b"]).status,"unresolved")});

 test("free reviewed recovery fits inside cooldown instead of buying faster healing",()=>{
  const sites=[config.sites[0],{...config.sites[1],readyAfter:100}],healing={mode:"field",capacity:1,initial:1,centers:[{node:C,reviewed:true,seconds:5}],fieldStops:[{id:"paid",label:"Paid recovery",node:A,reviewed:true,seconds:2,cost:20}]};
  const r=api.simulate({...config,sites,healing},["a","b"]);
  assert.equal(r.totalSeconds,110);assert.equal(r.cost,4);assert.equal(r.steps.filter(x=>x.kind==="heal-center").length,1);assert.equal(r.netProfit,96);
  const noWait=api.simulate({...config,healing},["a","b"]);assert.equal(noWait.totalSeconds,32);assert.equal(noWait.cost,24);assert.equal(noWait.steps.filter(x=>x.kind==="heal-field").length,1);
 });
 test("equal-cost healing detours prefer shorter duration and keep first exact tie",()=>{
  const sites=[config.sites[0],{...config.sites[1],readyAfter:100}];
  const field=id=>({id,label:id,node:A,reviewed:true,seconds:2,cost:0});
  const healing={mode:"field",capacity:1,initial:1,centers:[{node:C,reviewed:true,seconds:5}],fieldStops:[field("first"),field("second")]};
  const r=api.simulate({...config,sites,healing},["a","b"]);
  assert.equal(r.totalSeconds,110);
  assert.equal(r.steps.find(x=>x.kind==="heal-field").healerId,"first");
  const exact={...healing,centers:[{node:A,reviewed:true,seconds:2}]};
  assert.equal(api.simulate({...config,sites,healing:exact},["a","b"]).steps.find(x=>x.kind.startsWith("heal-")).kind,"heal-center");
 });
 test("locked or untimed recovery remains excluded even during long wait",()=>{
  const sites=[config.sites[0],{...config.sites[1],readyAfter:100}],healing={mode:"field",capacity:1,initial:1,centers:[{node:C,reviewed:true,seconds:5}],fieldStops:[{id:"paid",label:"Paid recovery",node:A,reviewed:true,seconds:2,cost:20}]};
  const r=api.simulate({...config,sites,healing,timings:timings.filter(t=>t.seconds===10)},["a","b"]);assert.equal(r.totalSeconds,110);assert.equal(r.cost,24);assert.equal(r.steps.filter(x=>x.kind==="heal-field").length,1);
 });
 test("timed but unresolved story or field requirements never establish access",()=>{
  const g={...graph,edges:graph.edges.map(e=>({...e,requirementsUnknown:true}))};
  assert.equal(api.simulate({...config,graph:g},["a","b"]).status,"unresolved");
 });
})(test,assert,require('../v5-drop-route.js'),require('../v5-path-graph.js'));
