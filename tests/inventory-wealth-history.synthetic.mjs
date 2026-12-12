import { createWealthHistory } from '../v5-preview/inventory-wealth-history.mjs';
import { createInventoryWealth } from '../v5-preview/inventory-wealth-reference.mjs';
function historyTests(factory){
 const t=factory(),w=createInventoryWealth(),scope="s",a0="2026-12-01T12:00:00Z",a1="2026-12-02T12:00:00Z";
 const attrs={speciesId:132,ivs:[31,0,0,0,0,31],evs:[0,0,0,0,0,0],nature:"jolly"};
 const p={id:"p",scope,kind:"pokemon",identityReviewed:true,attributes:attrs,tradeable:true},item={id:"i",scope,kind:"item",identityReviewed:true,itemKey:"berry",quantity:10,tradeable:true};
 const g=(id,kind,memberIds)=>({id,scope,kind,memberIds,membershipReviewed:true,completeMembership:true});
 const groups=[g("a","pokemon-box",["p"]),g("bag","item-inventory",["i"])];
 const make=(id,at,owned=[p,item],gs=groups,price=100,pp=1000,complete=true,basis="asking-comparable")=>{
   const quotes=owned.filter(x=>x.id!=="unpriced").map(x=>({scope,assetId:x.id,fingerprint:x.kind==="item"?x.itemKey:w.attrsKey(x.attributes),unitPrice:x.kind==="item"?price:pp,reviewed:true,comparabilityReviewed:true,currency:"pokeyen",basis,observedAt:at}));
   return t.snapshot(w.assess(gs,owned,quotes,{scope,now:at,maxQuoteAgeMs:1000,inventoryReviewed:true,completeInventory:complete,protectedIds:[],reservedIds:[]}),{scope,id,at,reviewed:true,completeMembershipReviewed:complete});
 };
 const before=make("s0",a0),after=make("s1",a1,[p,{...item,quantity:12}],groups,120,1100);
 const c=t.compare(before,after,scope),throws=f=>{try{f();return false}catch{return true}};
 const tests=[
 ["starting total",()=>before.totalEstimatedValue==="2000"],
 ["closing total",()=>after.totalEstimatedValue==="2540"],
 ["market vs quantity",()=>c.marketRepricing==="300"&&c.quantityChange==="240"&&c.knownValueChange==="540"],
 ["not realized profit",()=>c.realizedProfit===null],
 ["move within account no change",()=>{const s=make("s1",a1,[p,item],[g("b","pokemon-box",["p"]),groups[1]]);const z=t.compare(before,s,scope);return z.moves.length===1&&z.knownValueChange==="0"}],
 ["added asset",()=>{const s=make("s1",a1,[p,item,{...p,id:"p2"}],[g("a","pokemon-box",["p","p2"]),groups[1]]);return t.compare(before,s,scope).inventoryAdded==="1000"}],
 ["removed asset",()=>{const s=make("s1",a1,[item],[g("a","pokemon-box",[]),groups[1]]);return t.compare(before,s,scope).inventoryRemoved==="-1000"}],
 ["incomplete membership not removed",()=>{const s=make("s1",a1,[item],[g("a","pokemon-box",[]),groups[1]],100,1000,false);const z=t.compare(before,s,scope);return z.inventoryRemoved==="0"&&z.pricingCoverageChange==="-1000"}],
 ["basis change not market",()=>{const s=make("s1",a1,[p,item],groups,120,1100,true,"confirmed-comparable");const z=t.compare(before,s,scope);return z.incomparableQuoteChange==="300"&&z.marketRepricing==="0"}],
 ["changed nature not market",()=>{const s=make("s1",a1,[{...p,attributes:{...attrs,nature:"adamant"}},item],groups,100,1200);return t.compare(before,s,scope).attributesChanged==="200"}],
 ["missing quote coverage",()=>{const s=make("s1",a1,[p,item,{...p,id:"unpriced"}],[g("a","pokemon-box",["p","unpriced"]),groups[1]]);return s.totalEstimatedValue===null&&t.compare(before,s,scope).fullyPriced===false}],
 ["price loss not market loss",()=>{const s={...after,entries:after.entries.map(e=>e.id==="p"?{...e,unitPrice:null,basis:null,observedAt:null}:e),knownEstimatedValue:"1440",totalEstimatedValue:null};return t.compare(before,s,scope).pricingCoverageChange==="-1000"}],
 ["append chronological",()=>t.append([before],after,scope).length===2],
 ["duplicate refused",()=>throws(()=>t.append([before],before,scope))],
 ["reverse time refused",()=>throws(()=>t.compare(after,before,scope))],
 ["scope isolation",()=>throws(()=>t.append([before],{...after,scope:"other"},scope))],
 ["tampered subtotal refused",()=>throws(()=>t.compare(before,{...after,knownEstimatedValue:"42"},scope))],
 ["chart gap for unknown totals",()=>{const s={...after,totalEstimatedValue:null};return t.series([before,s],scope)[1].totalEstimatedValue===null}],
 ["series point coverage",()=>t.series([before,after],scope)[1].priced===2],
 ["no mutable history alias",()=>{const r=t.append([before],after,scope);r[0].entries[0].unitPrice=1;return before.entries[0].unitPrice===1000}],
 ["strict calendar",()=>throws(()=>t.append([],{...after,at:"2026-11-31T12:00:00Z"},scope))]
 ];for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Wealth history: '+historyTests(createWealthHistory)+' checks passed');
