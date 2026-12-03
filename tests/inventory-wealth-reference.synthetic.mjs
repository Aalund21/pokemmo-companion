import { createInventoryWealth } from '../v5-preview/inventory-wealth-reference.mjs';
function wealthTests(factory){
 const t=factory(),scope="s",now="2026-12-02T12:00:00Z",expiry="2026-12-03T12:00:00Z";
 const a={speciesId:132,ivs:[31,0,0,31,0,31],evs:[0,0,0,0,0,0],nature:"jolly"};
 const p={id:"p1",scope,kind:"pokemon",identityReviewed:true,attributes:a,tradeable:true};
 const p2={...p,id:"p2"},i={id:"i1",scope,kind:"item",identityReviewed:true,itemKey:"berry",quantity:100,tradeable:true};
 const gs=[{id:"box",scope,kind:"pokemon-box",membershipReviewed:true,completeMembership:true,memberIds:["p1","p2"]},{id:"bag",scope,kind:"item-inventory",membershipReviewed:true,completeMembership:true,memberIds:["i1"]}];
 const policy={scope,now,maxQuoteAgeMs:86400000,inventoryReviewed:true,completeInventory:true,protectedIds:[],reservedIds:[]};
 const q=(assetId,fingerprint,unitPrice)=>({scope,assetId,fingerprint,unitPrice,reviewed:true,comparabilityReviewed:true,currency:"pokeyen",basis:"asking-comparable",observedAt:now});
 const qs=[q("p1",t.attrsKey(a),10000),q("p2",t.attrsKey(a),12000),q("i1","berry",200)];
 const r=(g=gs,o=[p,p2,i],quotes=qs,pol=policy)=>t.assess(g,o,quotes,pol);
 const d={id:"lot",groupId:"box",selection:"whole-group",saleMode:"whole-lot",ask:20000,expiresAt:expiry};
 const throws=f=>{try{f();return false}catch{return true}};
 const v=r(),tests=[
 ["individual values",()=>v.groups[0].entries[0].unitPrice===10000],
 ["box total",()=>v.groups[0].totalEstimatedValue==="22000"],
 ["item stack total",()=>v.groups[1].entries[0].total==="20000"],
 ["account total",()=>v.totalEstimatedValue==="42000"],
 ["unknown not zero",()=>r(gs,[p,p2,i],qs.slice(1)).totalEstimatedValue===null&&r(gs,[p,p2,i],qs.slice(1)).knownEstimatedValue==="32000"],
 ["stale quote",()=>r(gs,[p,p2,i],[{...qs[0],observedAt:"2026-11-29T12:00:00Z"},...qs.slice(1)]).unpriced===1],
 ["future quote",()=>r(gs,[p,p2,i],[{...qs[0],observedAt:expiry},...qs.slice(1)]).unpriced===1],
 ["changed stats invalidate",()=>r(gs,[{...p,attributes:{...a,nature:"adamant"}},p2,i]).unpriced===1],
 ["duplicate quotes not averaged",()=>r(gs,[p,p2,i],[...qs,qs[0]]).unpriced===1],
 ["incomplete box total unknown",()=>r([{...gs[0],completeMembership:false},gs[1]]).groups[0].totalEstimatedValue===null],
 ["unassigned assets",()=>r([gs[0]]).totalEstimatedValue===null&&r([gs[0]]).unassigned===1],
 ["duplicate box membership",()=>throws(()=>r([gs[0],{...gs[0],id:"other"}]))],
 ["foreign asset excluded",()=>r(gs,[{...p,scope:"other"},p2,i]).unpriced===1],
 ["invalid date",()=>r(gs,[p,p2,i],[{...qs[0],observedAt:"2026-11-31T12:00:00Z"},...qs.slice(1)]).unpriced===1],
 ["protected value still included",()=>r(gs,[p,p2,i],qs,{...policy,protectedIds:["p1"]}).totalEstimatedValue==="42000"],
 ["whole box draft",()=>t.bulkDraft(v,d,policy).units==="2"],
 ["draft not published",()=>!t.bulkDraft(v,d,policy).published],
 ["ask separate from value",()=>t.bulkDraft(v,d,policy).ask===20000&&t.bulkDraft(v,d,policy).totalEstimatedValue==="22000"],
 ["selected only",()=>t.bulkDraft(v,{...d,selection:"selected",ids:["p2"]},policy).units==="1"],
 ["partial same species",()=>t.bulkDraft(v,{...d,saleMode:"partial",unitAsk:10000,minimumQuantity:1},policy).unitAsk===10000],
 ["partial price consistency",()=>throws(()=>t.bulkDraft(v,{...d,saleMode:"partial",unitAsk:9000,minimumQuantity:1},policy))],
 ["protected excluded",()=>throws(()=>t.bulkDraft(r(gs,[p,p2,i],qs,{...policy,protectedIds:["p1"]}),d,policy))],
 ["reserved excluded",()=>throws(()=>t.bulkDraft(r(gs,[p,p2,i],qs,{...policy,reservedIds:["p1"]}),d,policy))],
 ["tradeability unknown",()=>throws(()=>t.bulkDraft(r(gs,[{...p,tradeable:null},p2,i]),d,policy))],
 ["item bulk stack",()=>t.bulkDraft(v,{...d,groupId:"bag",ask:20000,saleMode:"partial",unitAsk:200,minimumQuantity:10},policy).units==="100"],
 ["no realized wealth",()=>!v.realized]
 ];for(const [name,f] of tests)if(!f())throw Error(name);return tests.length;
}
console.log('Inventory wealth: '+wealthTests(createInventoryWealth)+' checks passed');
