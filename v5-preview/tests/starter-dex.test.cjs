const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),D=require('../v5-starter-dex.js');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'),start=html.indexOf('const names='),end=html.indexOf('const regions=',start);
const names=new Function(html.slice(start,end)+'return names')(),routes=new Function(fs.readFileSync(path.join(__dirname,'../v5-route-data.js'),'utf8')+';return V5Routes')();
test('all 649 national names are searchable without any import or progress',()=>{
 const I=D.build(names,[],routes);
 assert.equal(D.coverage(I).national,649);assert.equal(D.coverage(I).imported,0);
 assert.equal(D.search(I,{query:'#025'})[0].name,'Pikachu');assert.equal(D.search(I,{query:'649'})[0].name,'Genesect');
 assert.equal(D.search(I,{query:'farfetchd'})[0].id,83);assert.equal(D.search(I,{query:'Nidoran♀'})[0].id,29);
 assert.equal(D.search(I,{generation:'5'}).length,156);
 assert.equal(D.search(I,{query:'Pikachu'})[0].obtainable,null);
});
test('named source evidence only; no encounter invented from aggregate counts',()=>{
 const I=D.build(names,[],routes),q=D.search(I,{query:'Remoraid',method:'Surfing',region:'Hoenn'});
 assert.equal(q.length,1);assert.ok(q[0].hints.length>0);assert.ok(q[0].hints.every(x=>x.source&&x.condition.includes('Lure')));
 assert.equal(D.search(I,{query:'Pikachu',evidence:'local'}).length,0);
 assert.equal(D.coverage(I).namedEncounters,5);
});
test('imported internal identity resolves by unique name; separate region and method must match the same encounter',()=>{
 const p={id:12345,name:'Pikachu',obtainable:true,locations:[{region_name:'Kanto',location_name:'Forest',type:'Grass'},{region_name:'Hoenn',location_name:'Water',type:'Surfing'}]};
 const I=D.build(names,[p],[]);
 assert.equal(I.get(25).imported,p);assert.equal(I.get(25).obtainable,true);
 assert.equal(D.search(I,{region:'Kanto',method:'Surfing'}).length,0);
 assert.equal(D.search(I,{region:'Hoenn',method:'Surfing'}).length,1);
 assert.equal(D.build(names,[p,{...p,id:23456}],[]).get(25).imported,null);
 assert.equal(D.build(names,[p,{...p,name:'Raichu'}],[]).get(25).imported,null);
});
