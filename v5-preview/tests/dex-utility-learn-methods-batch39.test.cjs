const test=require("node:test");
const assert=require("node:assert/strict");
const D=require("../v5-dex-detail.js");
test("Eleven Kanto and Johto cards retain their stage-specific machine references",()=>{
  const moves=(id,imports=null)=>D.selectLearnset(id,imports,new Map(),{includeSelectedMethods:true}).rows;
  for(const id of [41,42,169,69,70,71,80,199,127,95,208]){
    const level=D.selectLearnset(id,null,new Map()).rows;
    assert.deepEqual(moves(id).filter(x=>x.method==="level"),level);
    assert.equal(moves(id).filter(x=>x.method==="MACHINE").length,6);
    assert.deepEqual(moves(id,[]),[]);
  }
  assert.ok(moves(41).some(x=>x.name==="Defog"&&x.method==="MACHINE"));
  assert.ok(moves(127).some(x=>x.name==="False Swipe"&&x.method==="MACHINE"&&x.power===40&&x.accuracy===100&&x.pp===40));
  assert.ok(moves(80).some(x=>x.name==="Waterfall"&&x.method==="MACHINE"&&x.power===80&&x.accuracy===100&&x.pp===15));
  assert.ok(moves(208).some(x=>x.name==="Cut"&&x.method==="MACHINE"));
});
