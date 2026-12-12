const test=require('node:test'),assert=require('node:assert/strict');
((test,assert,api,c)=>{
 test("Kanto pickup and held-item leads remain distinct",()=>{const r=api.searchLeads({region:"Kanto",item:"Hard Stone"});assert.ok(r.length>0);assert.ok(r.every(x=>x.probability===null));const held=api.searchLeads({species:"Meowth",item:"Amulet Coin"});assert.ok(held.length>=2);assert.ok(held.every(x=>x.unit==="pokemon"));});
 test("unlinked areas stay visible but cannot be routed",()=>{const rows=c.build([],api.searchLeads({area:"Kindle Road"}));assert.ok(rows.length>0);assert.equal(rows[0].node,null);assert.throws(()=>c.draft(rows[0],rows[0].item));});
 test("different holders do not collapse into the same farming source",()=>{const rows=c.build([{id:"sinnoh:route-214",region:"Sinnoh",name:"Route 214",source:{url:"fixture"},items:[]}],api.searchLeads({region:"Sinnoh",area:"Route 214",item:"Everstone"}));assert.equal(rows.length,3);assert.equal(new Set(rows.map(r=>r.resourceId)).size,3);assert.ok(rows.every(r=>r.probability===null));});
})(test,assert,require('../v5-drop-evidence.js'),require('../v5-drop-catalog.js'));
