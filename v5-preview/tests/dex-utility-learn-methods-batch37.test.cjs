const test=require("node:test");
const assert=require("node:assert/strict");
const D=require("../v5-dex-detail.js");
test("Ten Hoenn cards retain stage-specific field and battle machine references",()=>{
  const moves=(id,imports=null)=>D.selectLearnset(id,imports,new Map(),{includeSelectedMethods:true}).rows;
  for(const [id,count] of [[287,6],[288,6],[289,6],[293,5],[294,5],[295,7],[309,6],[310,6],[316,6],[317,6]]){
    const level=D.selectLearnset(id,null,new Map()).rows;
    assert.deepEqual(moves(id).filter(x=>x.method==="level"),level);
    assert.equal(moves(id).filter(x=>x.method==="MACHINE").length,count);
    assert.equal(moves(id).length,level.length+count);
    assert.deepEqual(moves(id,[]),[]);
  }
  assert.ok(moves(287).some(x=>x.name==="False Swipe"&&x.method==="MACHINE"&&x.power===40&&x.accuracy===100&&x.pp===40));
  assert.ok(moves(295).some(x=>x.name==="Surf"&&x.method==="MACHINE"&&x.power===90&&x.accuracy===100&&x.pp===15));
  assert.ok(moves(310).some(x=>x.name==="Volt Switch"&&x.method==="MACHINE"&&x.power===70&&x.accuracy===100&&x.pp===20));
});
