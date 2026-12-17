const test=require("node:test");
const assert=require("node:assert/strict");
const D=require("../v5-dex-detail.js");
test("Nine Hoenn cards preserve stage-specific machine and field moves",()=>{
  const moves=(id,imports=null)=>D.selectLearnset(id,imports,new Map(),{includeSelectedMethods:true}).rows;
  for(const id of [318,320,326,331,332,339,340,343,344]){
    const level=D.selectLearnset(id,null,new Map()).rows;
    assert.deepEqual(moves(id).filter(x=>x.method==="level"),level);
    assert.equal(moves(id).filter(x=>x.method==="MACHINE").length,6);
    assert.deepEqual(moves(id,[]),[]);
  }
  assert.ok(moves(318).some(x=>x.name==="Dive"&&x.method==="MACHINE"&&x.power===80&&x.accuracy===100&&x.pp===10));
  assert.ok(moves(340).some(x=>x.name==="Waterfall"&&x.method==="MACHINE"&&x.power===80&&x.accuracy===100&&x.pp===15));
  assert.ok(moves(344).some(x=>x.name==="Teleport"&&x.method==="MACHINE"));
  assert.ok(!moves(343).some(x=>x.name==="Teleport"&&x.method==="MACHINE"));
});
