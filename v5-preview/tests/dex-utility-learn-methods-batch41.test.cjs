const test=require("node:test");
const assert=require("node:assert/strict");
const D=require("../v5-dex-detail.js");
test("Kanto utility cards retain stage-specific machine facts and import precedence",()=>{
  const moves=(id,imports=null)=>D.selectLearnset(id,imports,new Map(),{includeSelectedMethods:true}).rows;
  for(const [id,count] of [[15,6],[19,6],[20,6],[21,6],[22,6],[27,6],[28,6],[48,5],[49,6],[64,6],[66,6],[67,6],[73,6],[74,6],[75,6],[76,6]]){
    assert.deepEqual(moves(id).filter(x=>x.method==="level"),D.selectLearnset(id,null,new Map()).rows);
    assert.equal(moves(id).filter(x=>x.method==="MACHINE").length,count);
    assert.deepEqual(moves(id,[]),[]);
  }
  assert.ok(moves(27).some(x=>x.name==="False Swipe"&&x.method==="MACHINE"&&x.power===40&&x.accuracy===100&&x.pp===40));
  assert.ok(moves(73).some(x=>x.name==="Surf"&&x.method==="MACHINE"&&x.power===90&&x.accuracy===100&&x.pp===15));
  assert.ok(moves(64).some(x=>x.name==="Teleport"&&x.method==="MACHINE"));
});
