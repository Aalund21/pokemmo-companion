const test=require('node:test');const A=require('../v5-route-tools.js');
function tests(A){let r={id:'z',region:'R',name:'N',source:{url:'x',licenseUrl:'y'},items:[{id:'a',name:'Poké Ball',quantity:1},{id:'b',name:'Potion',quantity:null}],trainers:[{id:'t',name:'Test',listedReward:0}]};let ok=x=>{if(!x)throw Error('Assertion failed')};ok(A.validate([r]).length===1);ok(A.acquisition([r],'Poke Ball').length===1);ok(A.acquisition([r],'Poké').length===0);ok(A.summary([r],{[JSON.stringify(['z','items','a'])]:true}).itemsDone===1);ok(A.summary([r],{}).trainersDone===0);let bad=false;try{A.validate([r,r])}catch{bad=true}ok(bad);return 6}
test('route identity, acquisition matching and independent progress',()=>tests(A));

test('bundled route records retain unique IDs and new story rewards separately from rematches',()=>{
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
 const routes=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 A.validate(routes);
 const acc=routes.find(r=>r.id==='unova:accumula-town'),city=routes.find(r=>r.id==='unova:striaton-city');
 assert.equal(acc.items.length,1);assert.equal(acc.trainers[0].listedReward,380);assert.equal(acc.trainers[0].rematchListed,false);
 assert.equal(city.items.length,12);assert.equal(city.items.find(x=>x.name==='Oran Berry').quantity,3);assert.equal(city.items.find(x=>x.name==='Zinc').requires[0],'Surf');assert.equal(city.trainers[0].teamVariants.length,3);assert.equal(city.trainers[0].rematchListed,false);
 assert.equal(city.map.coordinates,null);assert.equal(A.summary(routes,{}).trainersDone,0);
});

test('source-listed regional chains preserve direction, missing destinations and field requirements',()=>{
 const assert=require('node:assert/strict'),route=(id,name,connections,region='Unova')=>({id,name,region,connections,source:{url:'https://example.com'}}),r=[route('a','A',[{name:'B',direction:'north',requires:['Surf']},{name:'Gap',direction:'west',requires:[]}]),route('b','B',[{name:'C',direction:'east',requires:[]}]),route('c','C',[]),route('other','Gap',[],'Kanto')];
 const g=A.connections(r);assert.equal(g.edges.length,3);assert.equal(g.missing.length,1);assert.equal(g.missing[0].name,'Gap');
 const chain=A.referencePath(r,'a','c');assert.equal(chain.steps.length,2);assert.deepEqual(chain.required,['Surf']);assert.equal(chain.steps[0].direction,'north');assert.equal(A.referencePath(r,'c','a').status,'No sourced chain');assert.equal(A.referencePath(r,'a','c',{available:[]}).status,'No sourced chain');assert.equal(A.referencePath(r,'a','c',{available:['Surf']}).status,'Source-listed chain');assert.equal(A.referencePath(r,'a','a').steps.length,0);
 const ambiguous=[...r,route('b2','B',[])];assert.equal(A.connections(ambiguous).edges[0].status,'Ambiguous destination');assert.equal(A.referencePath(ambiguous,'a','c').status,'No sourced chain');
});
