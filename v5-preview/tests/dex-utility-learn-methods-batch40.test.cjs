const test=require("node:test");
const assert=require("node:assert/strict");
const D=require("../v5-dex-detail.js");
test("Kanto, Johto and Sinnoh field and battle moves stay stage-specific",()=>{
  const moves=(id,imports=null)=>D.selectLearnset(id,imports,new Map(),{includeSelectedMethods:true}).rows;
  for(const id of [24,56,57,177,178,190,424,185,438,187,193,469,430,200,429]){
    const level=D.selectLearnset(id,null,new Map()).rows;
    assert.deepEqual(moves(id).filter(x=>x.method==="level"),level);
    assert.equal(moves(id).filter(x=>x.method==="MACHINE").length,6);
    assert.deepEqual(moves(id,[]),[]);
  }
  assert.ok(moves(424).some(x=>x.name==="Fake Out"&&x.method==="MACHINE"&&x.power===40&&x.accuracy===100&&x.pp===10));
  assert.ok(moves(430).some(x=>x.name==="Hurricane"&&x.method==="MACHINE"&&x.power===110&&x.accuracy===70&&x.pp===10));
  assert.ok(moves(178).some(x=>x.name==="Fly"&&x.method==="MACHINE")&&!moves(177).some(x=>x.name==="Fly"));
});
