import { createFilteredLots } from '../v5-preview/inventory-filtered-lots.mjs';
function filteredTests(factory){
 const t=factory(),a={speciesId:132,ivs:[31,0,0,0,0,31],evs:[0,0,0,0,0,0],shiny:false,nature:"jolly"},b={...a,ivs:[31,31,0,0,0,31]};
 const e=(id,attributes,total,status="eligible")=>({id,attributes,total,unitPrice:total===null?null:Number(total),quantity:1,status});
 const groups=[{id:"box1",kind:"pokemon-box",entries:[e("a",a,"100"),e("b",b,"300"),e("c",b,"500","protected")]},{id:"box2",kind:"pokemon-box",entries:[e("d",b,null)]},{id:"items",kind:"item-inventory",entries:[{id:"i",itemKey:"berry",quantity:10,total:"500",unitPrice:50,status:"eligible"}]}];
 const v={scope:"s",groups},p={scope:"s",snapshotId:"snap",groupIds:["box1","box2"],now:"2026-12-02T12:00:00Z",selectionReviewed:true};
 const q={kind:"pokemon",attributes:{speciesId:132,perfectCount:{min:3}}};
 const s=t.select(v,q,p),request={id:"lot",ids:["b","d"],ask:500,saleMode:"whole-lot",expiresAt:"2026-12-03T12:00:00Z"},throws=f=>{try{f();return false}catch{return true}};
 const tests=[
 ["cross box filter",()=>s.matches.map(x=>x.id).join(",")==="b,d"],
 ["protected excluded",()=>s.excluded[0].id==="c"],
 ["known estimate subtotal",()=>s.knownEstimatedValue==="300"&&s.totalEstimatedValue===null],
 ["unpriced filter",()=>t.select(v,{...q,pricing:"unpriced"},p).matches[0].id==="d"],
 ["priced filter",()=>t.select(v,{...q,pricing:"priced"},p).matches.length===1],
 ["price range",()=>t.select(v,{kind:"pokemon",minEstimatedUnit:200},p).matches[0].id==="b"],
 ["IV minimum",()=>t.select(v,{kind:"pokemon",attributes:{ivs:{attack:{min:31}}}},p).matches.length===2],
 ["shiny exact",()=>t.select(v,{kind:"pokemon",attributes:{shiny:true}},p).matches.length===0],
 ["item quantity",()=>t.select(v,{kind:"item",itemKey:"berry",minQuantity:10},{...p,groupIds:["items"]}).units==="10"],
 ["unknown filter",()=>throws(()=>t.select(v,{...q,extra:true},p))],
 ["listing ask not filter",()=>throws(()=>t.select(v,{kind:"pokemon",attributes:{price:{max:100}}},p))],
 ["scope gate",()=>throws(()=>t.select(v,q,{...p,scope:"other"}))],
 ["lot includes two boxes",()=>t.draft(v,s,request,p).privateGroupIds.length===2],
 ["private draft only",()=>t.draft(v,s,request,p).published===false],
 ["unselected rejected",()=>throws(()=>t.draft(v,s,{...request,ids:["a"]},p))],
 ["protected rejected",()=>throws(()=>t.draft(v,s,{...request,ids:["c"]},p))],
 ["changed price rejected",()=>throws(()=>t.draft({...v,groups:[{...groups[0],entries:[groups[0].entries[0],e("b",b,"400")]},groups[1]]},s,request,p))],
 ["changed snapshot rejected",()=>throws(()=>t.draft(v,s,request,{...p,snapshotId:"new"}))],
 ["selection confirmation",()=>throws(()=>t.draft(v,s,request,{...p,selectionReviewed:false}))],
 ["duplicate selection rejected",()=>throws(()=>t.draft(v,s,{...request,ids:["b","b"]},p))],
 ["same price changed basis",()=>throws(()=>t.draft({...v,groups:[{...groups[0],entries:groups[0].entries.map(e=>e.id==="b"?{...e,basis:"confirmed-comparable"}:e)},groups[1]]},s,request,p))],
 ["same price changed quote identity",()=>throws(()=>t.draft({...v,groups:[{...groups[0],entries:groups[0].entries.map(e=>e.id==="b"?{...e,quoteProvenance:"new-observation"}:e)},groups[1]]},s,request,p))],
 ["no actual box mutation",()=>v.groups[0].entries.length===3]
 ];for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Filtered lots: '+filteredTests(createFilteredLots)+' checks passed');
