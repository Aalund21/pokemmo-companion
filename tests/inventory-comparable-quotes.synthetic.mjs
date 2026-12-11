import { selectInventoryQuotes } from '../v5-preview/inventory-comparable-quotes.mjs';
import { createInventoryWealth } from '../v5-preview/inventory-wealth-reference.mjs';
function quoteTests(select){
 const scope="s",now="2026-12-02T12:00:00Z",older="2026-12-02T10:00:00Z";
 const attrs={speciesId:132,ivs:[31,0,0,0,0,31],evs:[0,0,0,0,0,0],nature:"jolly"};
 const owned=[{id:"ditto",scope,kind:"pokemon",attributes:attrs,identityReviewed:true,attributesCompleteReviewed:true},{id:"berry",scope,kind:"item",itemKey:"leppa",identityReviewed:true,quantity:10}];
 const p={scope,now,maxQuoteAgeMs:86400000,minSamples:2,basis:"asking-comparable",approvedSources:[{id:"local",lineage:"local",authorized:true,reviewed:true,allowedBases:["asking-comparable","confirmed-comparable"]},{id:"copy",lineage:"local",authorized:true,reviewed:true,allowedBases:["asking-comparable"]}]};
 const q=(id,unitPrice,extra={})=>({scope,sourceId:"local",canonicalObservationId:id,kind:"pokemon",attributes:attrs,attributesCompleteReviewed:true,reviewed:true,comparabilityReviewed:true,basis:"asking-comparable",currency:"pokeyen",unitPrice,observedAt:older,askReviewed:true,...extra});
 const rows=[q("a",100),q("b",300),q("c",500,{kind:"item",itemKey:"leppa"}),q("d",700,{kind:"item",itemKey:"leppa"})];
 const r=(o=owned,obs=rows,policy=p)=>select(o,obs,policy),throws=f=>{try{f();return false}catch{return true}};
 const tests=[
 ["pokemon median",()=>r().quotes[0].unitPrice===200],
 ["item median",()=>r().quotes[1].unitPrice===600],
 ["sample range",()=>r().quotes[0].sampleCount===2&&r().quotes[0].minimum===100&&r().quotes[0].maximum===300],
 ["oldest freshness",()=>r().quotes[0].observedAt==="2026-12-02T10:00:00.000Z"],
 ["copied observation dedup",()=>r(owned,[...rows,{...rows[0],sourceId:"copy"}]).quotes[0].sampleCount===2],
 ["conflicting copy blocks cohort",()=>r(owned,[...rows,{...rows[0],sourceId:"copy",unitPrice:999}]).unpriced[0].reason==="conflicting-observations"],
 ["lineage not independent",()=>r().quotes[0].lineageCount===1],
 ["stats mismatch",()=>r([{...owned[0],attributes:{...attrs,nature:"adamant"}}]).unpriced[0].reason==="insufficient-comparables"],
 ["missing complete attribute review",()=>r([{...owned[0],attributesCompleteReviewed:false}]).unpriced[0].reason==="unreviewed-asset"],
 ["stale sample",()=>r(owned,[{...rows[0],observedAt:"2026-11-01T00:00:00Z"},...rows.slice(1)]).unpriced[0].reason==="insufficient-comparables"],
 ["future sample",()=>r(owned,[{...rows[0],observedAt:"2026-12-03T00:00:00Z"},...rows.slice(1)]).unpriced[0].reason==="insufficient-comparables"],
 ["unauthorized source",()=>r(owned,[{...rows[0],sourceId:"unknown"},...rows.slice(1)]).unpriced[0].reason==="insufficient-comparables"],
 ["scope isolation",()=>r(owned,[{...rows[0],scope:"other"},...rows.slice(1)]).unpriced[0].reason==="insufficient-comparables"],
 ["asking and sold not mixed",()=>r(owned,[{...rows[0],basis:"confirmed-comparable",completedSaleReviewed:true},...rows.slice(1)]).unpriced[0].reason==="insufficient-comparables"],
 ["confirmed sales only",()=>r(owned,rows.map(x=>({...x,basis:"confirmed-comparable",completedSaleReviewed:true})),{...p,basis:"confirmed-comparable"}).quotes.length===2],
 ["unreviewed sale blocked",()=>r(owned,rows.map(x=>({...x,basis:"confirmed-comparable"})),{...p,basis:"confirmed-comparable"}).quotes.length===0],
 ["bad calendar date",()=>r(owned,[{...rows[0],observedAt:"2026-11-31T12:00:00Z"},...rows.slice(1)]).unpriced[0].reason==="insufficient-comparables"],
 ["duplicate owned identity",()=>r([...owned,owned[0]]).unpriced[0].reason==="unreviewed-asset"],
 ["no access or sale",()=>!r().automaticMarketAccess&&!r().realized],
 ["invalid sample minimum",()=>throws(()=>r(owned,rows,{...p,minSamples:1}))],
 ["integrates valuation",()=>{const v=createInventoryWealth().assess([{id:"box",scope,kind:"pokemon-box",memberIds:["ditto"],membershipReviewed:true,completeMembership:true},{id:"bag",scope,kind:"item-inventory",memberIds:["berry"],membershipReviewed:true,completeMembership:true}],owned,r().quotes,{...p,inventoryReviewed:true,completeInventory:true,protectedIds:[],reservedIds:[]});return v.totalEstimatedValue==="6200";}]
 ];for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Comparable quotes: '+quoteTests(selectInventoryQuotes)+' checks passed');
