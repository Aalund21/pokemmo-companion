const test=require('node:test'),assert=require('node:assert/strict');
(function tests(test,assert,api,graphApi,routeApi){
 const rows=[{region:"Unova",name:"A",source:{url:"fixture"},connections:[{name:"B",direction:"east",requires:["Surf"]}]},{region:"Unova",name:"B",source:{url:"fixture"},connections:[{name:"C",direction:"east",requires:[]}]},{region:"Kanto",name:"A",source:{url:"fixture"},connections:[]}];
 const g=api.regional(rows,"Unova"),a=graphApi.key("Unova","A"),b=graphApi.key("Unova","B"),c=graphApi.key("Unova","C");
 test("only canonical areas selectable; external connection nodes retained for transit",()=>{assert.equal(g.sites.length,2);assert.equal(g.nodes.length,3);assert.equal(g.sites.some(n=>n.id===c),false);assert.equal(g.sites.some(n=>n.region==="Kanto"),false)});
 test("gate diagnostics remain separate from missing travel timings",()=>{assert.equal(api.diagnostics(g,a,[b],[],[])[0].status,"gated");const r=api.diagnostics(g,a,[b],[],["Surf"])[0];assert.equal(r.status,"missing-timing");assert.equal(r.untimed.length,1)});
 test("direction-specific timing and no inferred reverse",()=>{const timings=[{key:routeApi.edgeKey(g.edges[0]),seconds:5,cost:0}];assert.equal(api.diagnostics(g,a,[b],timings,["Surf"])[0].status,"timed");assert.equal(api.diagnostics(g,b,[a],timings,["Surf"])[0].status,"unknown")});
 test("same-area plan needs no travel evidence",()=>assert.equal(api.diagnostics(g,a,[a],[],[])[0].status,"timed"));
})(test,assert,require('../v5-drop-route-bridge.js'),require('../v5-path-graph.js'),require('../v5-drop-route.js'));
