const test=require('node:test'),assert=require('node:assert/strict');
(function suite(test,assert,api){
 const a={id:"johto:dark-cave",region:"Johto",name:"Dark Cave",source:{url:"fixture"},randomRewardPools:[{id:"rock",kind:"Rock Smash",requires:["Rock Smash"],items:[{name:"Revive",rate:20},{name:"Heart Scale",rate:10}]}],items:[{id:"fixed",name:"Potion",kind:"item"},{id:"repeat-ball",name:"Repeat Ball",kind:"gift"},{id:"tree",name:"Grn Apricorn",repeat:"Daily",quantity:1}]};
 const b={id:"unova:driftveil-drawbridge",region:"Unova",name:"Driftveil Drawbridge",source:{url:"fixture"},items:[{id:"shadow-health",name:"Health Wing",repeat:"Random shadow"},{id:"shadow-muscle",name:"Muscle Wing",repeat:"Random shadow"},{id:"exchange",name:"Pearl",repeat:"Exchange"}]};
 const rows=api.build([a,b],[{region:"Johto",area:"Dark Cave",item:"Revive",method:"pickup",source:"lead"},{region:"Johto",area:"Unknown",item:"X",method:"pickup",source:"lead"}]);
 test("one-time pickups and Repeat Ball are not farming resources",()=>{assert.equal(rows.length,8);assert.equal(api.search(rows,{item:"Potion"}).length,0);assert.equal(api.search(rows,{item:"Repeat Ball"}).length,0)});
 test("source-listed pool rates never become unconditional drop chance",()=>{const r=api.search(rows,{method:"Rock Smash",item:"Revive"})[0];assert.equal(r.reportedRate,20);assert.equal(r.probability,null);assert.equal(r.cooldown,null);assert.equal(api.draft(r,"Revive").probability,null)});
 test("shared reward pool uses one resource identity",()=>{const r=api.search(rows,{area:"Drawbridge",method:"shadow"});assert.equal(r.length,2);assert.equal(r[0].resourceId,r[1].resourceId);assert.throws(()=>api.draft(r[1],r[1].item,[{resourceId:r[0].resourceId}]))});
 test("source leads preserve methods and exact region and area match",()=>{assert.equal(api.search(rows,{item:"Revive"}).length,2);assert.equal(api.search(rows,{item:"X"})[0].status,"unlinked-lead")});
 test("exchange remains visible but cannot become a farming visit",()=>{const r=api.search(rows,{method:"Exchange"})[0];assert.equal(r.status,"exchange-only");assert.throws(()=>api.draft(r,"Pearl"))});
 test("search handles apricorn aliases and draft requires exact target",()=>{const r=api.search(rows,{item:"Green Apricorn"})[0];assert.equal(r.item,"Grn Apricorn");assert.equal(api.draft(r,"Green Apricorn").readyAfter,null);assert.throws(()=>api.draft(r,"Apricorn"))});
 test("search returns detached requirements",()=>{const r=api.search(rows,{method:"Rock Smash"})[0];r.requires.push("bad");assert.equal(api.search(rows,{method:"Rock Smash"})[0].requires.length,1)});
 test("temporary and mission-only references cannot become repeatable route drafts",()=>{for(const method of ["event","raid","phenomenon","mission reward"]){const r={...rows[0],method};assert.equal(api.canDraft(r),false);assert.throws(()=>api.draft(r,r.item));}assert.equal(api.canDraft({...rows[0],cadence:"Event only"}),false);});
})(test,assert,require('../v5-drop-catalog.js'));

test('23 known Johto trees show generation-independent PokeMMO harvest rules without starting a timer',()=>{
 const routes=require('node:vm').runInNewContext(require('node:fs').readFileSync(require('node:path').join(__dirname,'../v5-route-data.js'),'utf8')+'\nV5Routes;');
 const catalog=require('../v5-drop-catalog.js'), rows=catalog.build(routes), trees=rows.filter(r=>r.harvestRule);
 assert.equal(trees.length,23);
 for(const r of trees){
  assert.equal(r.region,'Johto');assert.equal(r.cadence,'1 in-game day between harvests');
  assert.match(r.harvestRule.eligibility,/Visit a healing center/);
  assert.match(r.harvestRule.source,/comment=2239504\b/);
  assert.equal(r.cooldown,null);assert.equal(r.readyAfter,null);
  const draft=catalog.draft(r,r.item);
  assert.equal(draft.harvestRule,r.harvestRule); assert.equal(draft.cooldown,null); assert.equal(draft.readyAfter,null);
 }
 for(const [area,count] of [['johto:route-42',3],['johto:route-43',1]]){
  const sites=trees.filter(r=>r.areaId===area);assert.equal(sites.length,count);
  for(const r of sites)assert.deepEqual(Array.from(r.requires).sort(),['Cut','Surf']);
 }
 assert.ok(trees.some(r=>r.areaId==='johto:route-30'&&r.item==='Pnk Apricorn'));
 assert.ok(trees.some(r=>r.areaId==='johto:violet-city'&&r.item==='Ylw Apricorn'));
 assert.ok(!trees.some(r=>r.areaId==='johto:route-26'||/box/i.test(r.item)));
});

test('combined species search keeps order, exact region, alias matching and detached requirements',()=>{
 const catalog=require('../v5-drop-catalog.js');
 const match={region:"Johto",item:"Grn Apricorn",method:"Rock Smash",area:"Dark Cave",species:"Geodude",requires:["Rock Smash"]};
 const source=[{...match,species:"Corsola"},match,{...match,species:"Alolan Geodude"},{...match,species:undefined},{...match,region:"Kanto"}];
 const filters={region:"Johto",item:" Ｇｒｅｅｎ Apricorn ",area:" dark   cave ",method:"Smash"};
 const results=catalog.search(source,{...filters,species:"GEoD"});
 assert.deepEqual(results.map(r=>r.species),["Geodude","Alolan Geodude"]);
 results[0].requires.push("Surf");
 assert.deepEqual(match.requires,["Rock Smash"]);
 assert.equal(catalog.search(source,{...filters,species:""}).length,4);
 assert.equal(catalog.search(source,{...filters,species:" geodude "}).length,0);
});
