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
 test("related index preserves aliases, source order, exact region and independent returned rows",()=>{
  const local=index.create([
   {...base,item:"Grn Apricorn",requires:["Cut"]},
   {...base,item:"Green Apricorn",requires:["Surf"],area:" ROUTE 6 "},
   {...base,item:"GREEN APRICORN",region:"Johto"},
   {...base,item:"Green Apricorn",region:"kanto"},
   {...base,item:"Magnet",species:""}
  ]);
  const query={...base,item:" green apricorn "};
  assert.deepEqual(local.related(query,"item").map(r=>r.referenceId),["1","2","3","4"]);
  assert.deepEqual(local.related(query,"area").map(r=>r.referenceId),["1","2","5"]);
  assert.deepEqual(local.related({...base,species:" MAGNEMITE "},"species").map(r=>r.referenceId),["1","2","3","4"]);
  const returned=local.related(query,"item");
  returned[0].item="Changed";returned[0].requires.push("Changed");returned.pop();
  assert.equal(local.related(query,"item")[0].item,"Grn Apricorn");
  assert.deepEqual(local.related(query,"item")[0].requires,["Cut"]);
  assert.equal(local.related(query,"item").length,4);
  assert.equal(local.related({...base,item:"not listed"},"item").length,0);
  assert.equal(local.related({...base,species:""},"species").length,0);
  assert.throws(()=>local.related(base,"method"),/Unsupported/);
  assert.deepEqual(local.search({species:" ＭＡＧＮＥＭＩＴＥ ",item:"green apricorn"}).map(r=>r.referenceId),["1","2","3","4"]);
 });
})(test,assert,require('../v5-drop-index.js'));
