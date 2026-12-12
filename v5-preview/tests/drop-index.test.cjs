const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,assert,index){
 const base={region:"Kanto",area:"Route 6",item:"Magnet",species:"Magnemite",method:"held",node:"a",status:"community-lead",requires:null};
 const rows=[base,{...base,region:"Johto",area:"Route 39",node:"b"},{...base,item:"Metal Coat"},{...base,area:"Kindle Road",node:null,item:"Amulet Coin",species:"Meowth",status:"unlinked-lead"},{...base,item:"Pearl",status:"exchange-only",species:""},{...base,region:"Unova",area:"Route 6",species:"",node:"c",method:"pickup"}];
 const x=index.create(rows);
 test("species and item reference search combines filters",()=>{assert.equal(x.search({species:"magnemite",item:"Magnet"}).length,2);assert.equal(x.search({species:"Meowth",region:"Johto"}).length,0);});
 test("exact relationships separate same-named routes across regions",()=>{assert.equal(x.related(base,"area").length,3);assert.equal(x.related(base,"species").length,3);assert.equal(x.related(base,"item").length,3);});
 test("unknown species never pools unrelated reference rows",()=>assert.equal(x.related(rows[4],"species").length,0));
 test("only linked non-exchange sources open the planner",()=>{assert.equal(x.routeQuery(rows[3]),null);assert.equal(x.routeQuery(rows[4]),null);assert.ok(x.routeQuery(base).includes("area=Route%206"));});
 test("unmapped leads grouped by region and area",()=>{const g=Object.values(x.gaps());assert.equal(g.length,1);assert.equal(g[0].area,"Kindle Road");assert.equal(g[0].entries,1);});
 test("temporary activity reference has no ordinary route shortcut",()=>{for(const method of ["event","raid","phenomenon","mission"])assert.equal(x.routeQuery({...base,method}),null);});
})(test,assert,require('../v5-drop-index.js'));
