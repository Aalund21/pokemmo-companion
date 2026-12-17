const test=require("node:test");
const assert=require("node:assert/strict");
const D=require("../v5-dex-detail.js");

test("Nidorina, Nidorino and the stone evolutions show their own machine options",()=>{
  const get=(id,imported=null)=>D.selectLearnset(id,imported,new Map(),{includeSelectedMethods:true});
  for(const [id,count] of [[30,6],[31,10],[33,11],[34,9]]){
    const ref=get(id), machines=ref.rows.filter(x=>x.method==="MACHINE");
    assert.equal(ref.selectedMethods,true);
    assert.equal(machines.length,count);
    assert.equal(new Set(machines.map(x=>x.name)).size,count);
    assert.equal(ref.sourceURLs.filter(x=>/pikammo|mmobreeder/.test(x)).length,2);
    assert.deepEqual(ref.rows.filter(x=>x.method==="level"),D.selectLearnset(id,null,new Map()).rows);
    assert.deepEqual(get(id,[]).rows,[]);
    const surf=machines.find(x=>x.name==="Surf");
    if(id===31||id===34)assert.deepEqual([surf.power,surf.accuracy,surf.pp],[90,100,15]);
    else assert.equal(surf,undefined);
  }
});
