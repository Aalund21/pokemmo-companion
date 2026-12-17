const test=require("node:test");
const assert=require("node:assert/strict");
const D=require("../v5-dex-detail.js");
test("Hoenn and Sinnoh field utility references are stage-specific and preserve imports",()=>{
  const moves=(id,imports=null)=>D.selectLearnset(id,imports,new Map(),{includeSelectedMethods:true}).rows;
  for(const [id,count] of [[270,6],[271,6],[272,8],[273,6],[274,6],[275,6],[422,6],[423,8],[453,5]]){
    const level=D.selectLearnset(id,null,new Map()).rows;
    assert.deepEqual(moves(id).filter(x=>x.method==="level"),level);
    assert.equal(moves(id).filter(x=>x.method==="MACHINE").length,count);
    assert.equal(moves(id).length,level.length+count);
    assert.deepEqual(moves(id,[]),[]);
  }
  assert.ok(moves(273).some(x=>x.name==="False Swipe"&&x.method==="MACHINE"&&x.power===40&&x.accuracy===100&&x.pp===40));
  assert.ok(moves(275).some(x=>x.name==="Hurricane"&&x.method==="MACHINE"&&x.power===110&&x.accuracy===70&&x.pp===10));
  assert.ok(moves(423).some(x=>x.name==="Waterfall"&&x.method==="MACHINE")&&!moves(270).some(x=>x.name==="Waterfall"));
});
