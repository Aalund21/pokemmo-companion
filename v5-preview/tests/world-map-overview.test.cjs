const a=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path'),W=require('../v5-world-map-overview.js');
const routes=JSON.parse(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8').trim().replace(/^const V5Routes\s*=\s*/,'').replace(/;$/,''));
test('world overview covers all exact region records without conflating same-named routes',()=>{
 const by=W.coverage(routes);
 a.deepEqual(by.map(r=>r.region),['Kanto','Johto','Hoenn','Sinnoh','Unova']);
 a.equal(by.reduce((n,r)=>n+r.areas,0),routes.length);
 a.ok(by.every(x=>x.areas>0));
 for(const region of ['Kanto','Unova'])a.deepEqual(W.matches(routes,region,'ROUTE   4').map(x=>x.id),[region.toLowerCase()+':route-4']);
 a.deepEqual(W.matches(routes,'Unova','poke dream').map(x=>x.id),[]);
 a.deepEqual(W.matches(routes,'Unknown',''),[]);
});
test('world overview zoom is bounded and reversible',()=>{
 a.equal(W.zoom(100,-1),100);
 a.equal(W.zoom(100,1),125);
 a.equal(W.zoom(125,-1),100);
 a.equal(W.zoom(250,1),250);
 a.equal(W.zoom(999,0),100);
});
