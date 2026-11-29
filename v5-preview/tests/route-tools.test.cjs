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
