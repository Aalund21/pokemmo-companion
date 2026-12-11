import { searchBulkOffers } from '../v5-preview/buyer-bulk-search.mjs';
function buyerBulkTests(search){
 const now="2026-12-02T12:00:00Z",expiresAt="2026-12-03T12:00:00Z",a={speciesId:132,ivs:[31,31,0,0,0,31],evs:[0,0,0,0,0,0],nature:"jolly"},b={...a,ivs:[31,0,0,0,0,0]};
 const pokemon=(token,attributes=a)=>({token,attributes,quantity:1,availableReviewed:true});
 const base={id:"a",traderId:"seller",identityReviewed:true,reviewedProjection:true,synthetic:true,status:"active",currency:"pokeyen",kind:"pokemon",revision:0,expiresAt,saleMode:"partial",ask:300,unitAsk:100,minimumQuantity:1,members:[pokemon("p1"),pokemon("p2"),pokemon("p3",b)]};
 const p={scope:"demo",now,demoOnly:true,selfTraderId:"me",hiddenTraderIds:[],favoriteTraderIds:[]};
 const q={kind:"pokemon",quantity:2,budget:250,attributes:{speciesId:132,perfectCount:{min:3}}};
 const r=(offers=[base],query=q,policy=p)=>search(offers,query,policy);
 const throws=f=>{try{f();return false}catch{return true}};
 const tests=[
 ["exact quantity and price",()=>r().matches[0].quantity==="2"&&r().matches[0].totalAsk==="200"],
 ["only qualifying members",()=>r().matches[0].selected.map(x=>x.token).join(",")==="p1,p2"],
 ["budget",()=>r([base],{...q,budget:199}).matches.length===0],
 ["unit cap",()=>r([base],{...q,maxUnitPrice:99}).matches.length===0],
 ["whole mixed lot excluded",()=>r([{...base,saleMode:"whole-lot"}],{...q,allowExtra:true,budget:400}).matches.length===0],
 ["whole lot extra opt-in",()=>{const o={...base,saleMode:"whole-lot",members:[pokemon("p1"),pokemon("p2"),pokemon("p3")]};return !r([o],{...q,budget:400}).matches.length&&r([o],{...q,budget:400,allowExtra:true}).matches[0].quantity==="3"}],
 ["minimum partial",()=>!r([{...base,minimumQuantity:2}],{...q,quantity:1}).matches.length],
 ["extra minimum opt-in",()=>r([{...base,minimumQuantity:2}],{...q,quantity:1,allowExtra:true}).matches[0].quantity==="2"],
 ["not enough matching",()=>!r([base],{...q,quantity:3,budget:400}).matches.length],
 ["hidden seller",()=>!r([base],q,{...p,hiddenTraderIds:["seller"]}).matches.length],
 ["favorite annotation",()=>r([base],q,{...p,favoriteTraderIds:["seller"]}).matches[0].favorite],
 ["self excluded",()=>!r([base],q,{...p,selfTraderId:"seller"}).matches.length],
 ["duplicate lot",()=>!r([base,base]).matches.length],
 ["duplicate member",()=>!r([{...base,members:[pokemon("p1"),pokemon("p1"),pokemon("p3")]}]).matches.length],
 ["expired",()=>!r([base],q,{...p,now:expiresAt}).matches.length],
 ["review missing",()=>!r([{...base,reviewedProjection:false}]).matches.length],
 ["invalid price arithmetic",()=>!r([{...base,ask:301}]).matches.length],
 ["public disabled",()=>r([{...base,synthetic:false}],q,{...p,demoOnly:false}).status==="disabled"],
 ["demo does not consume actual offers",()=>!r([{...base,synthetic:false}]).matches.length],
 ["item stack",()=>{const o={...base,kind:"item",ask:500,unitAsk:5,minimumQuantity:10,members:[{token:"stack",itemKey:"berry",quantity:100,availableReviewed:true}]};const z=r([o],{kind:"item",itemKey:"berry",quantity:20,budget:100});return z.matches[0].selected[0].quantity===20}],
 ["not automatic",()=>!r().automaticPurchase&&!r().combinedOffers],
 ["unknown query",()=>throws(()=>r([base],{...q,extra:1}))],
 ["sort total cost",()=>r([base,{...base,id:"cheaper",ask:240,unitAsk:80}]).matches[0].offerId==="cheaper"]
 ];for(const [n,f] of tests)if(!f())throw Error(n);return tests.length;
}
console.log('Buyer bulk search: '+buyerBulkTests(searchBulkOffers)+' checks passed');
