import { createInventoryWealth } from './inventory-wealth-reference.mjs';
import { createDirectTradeTools } from './direct-trade-reference.mjs';
import { makeSavedMarketSearches } from './saved-market-searches.mjs';
// Offline single-offer bulk search. Reviewed public member tokens and canonical trader identity must be authenticated and sanitized upstream. Fictional demo separated from actual offers; staff and read permission required for actual directory. No buying, reservation, communication or combining offers. Quantity is exact unless extra units explicitly allowed; all whole-lot members must match. Price is asking, not a completed sale.
export function searchBulkOffers(offers,query,policy){
 const trade=createDirectTradeTools(),saved=makeSavedMarketSearches();
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 const int=(x,min=1)=>Number.isSafeInteger(x)&&x>=min;
 const time=s=>{if(typeof s!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(s))return NaN;const n=Date.parse(s);return Number.isFinite(n)&&new Date(n).toISOString()===(s.includes(".")?s:s.replace("Z",".000Z"))?n:NaN};
 if(!key(policy?.scope)||!Number.isFinite(time(policy.now))||!Array.isArray(offers)||offers.length>10000||!Array.isArray(policy.hiddenTraderIds)||!Array.isArray(policy.favoriteTraderIds)||!policy.hiddenTraderIds.every(key)||!policy.favoriteTraderIds.every(key)||!query||!["pokemon","item"].includes(query.kind)||!int(query.quantity)||!int(query.budget)||Object.keys(query).some(k=>!["kind","quantity","budget","attributes","itemKey","maxUnitPrice","allowExtra"].includes(k))||query.allowExtra!==undefined&&typeof query.allowExtra!=="boolean"||query.maxUnitPrice!==undefined&&!int(query.maxUnitPrice))throw Error("Invalid scoped bulk search");
 if(query.kind==="pokemon"&&(query.itemKey!==undefined||query.attributes!==undefined&&(!saved.validateQuery(query.attributes)||Object.hasOwn(query.attributes,"price")))||query.kind==="item"&&(!key(query.itemKey)||query.attributes!==undefined))throw Error("Invalid item or Pokémon attribute filter");
 const demo=policy.demoOnly===true;
 if(!demo&&(policy.staffAuthorized!==true||policy.directoryReadAuthorized!==true))return {status:"disabled",matches:[],automaticPurchase:false};
 const count=new Map();for(const o of offers)if(key(o?.id))count.set(o.id,(count.get(o.id)??0)+1);
 const matches=[],ignored=[];
 for(const o of offers){
   if(!o||!key(o.id)||count.get(o.id)!==1||o.reviewedProjection!==true||o.synthetic!==demo||o.status!=="active"||o.currency!=="pokeyen"||o.kind!==query.kind||!key(o.traderId)||o.identityReviewed!==true||o.traderId===policy.selfTraderId||policy.hiddenTraderIds.includes(o.traderId)||!int(o.revision,0)||!Number.isFinite(time(o.expiresAt))||time(o.expiresAt)<=time(policy.now)||!["whole-lot","partial"].includes(o.saleMode)||!int(o.ask)||!Array.isArray(o.members)||!o.members.length||o.members.length>1000){continue;}
   const ids=new Set();let valid=true,units=0n;
   for(const m of o.members){
     if(!m||!key(m.token)||ids.has(m.token)||!int(m.quantity)||m.availableReviewed!==true||query.kind==="pokemon"&&(m.quantity!==1||createInventoryWealth().attrsKey(m.attributes)===null)||query.kind==="item"&&!key(m.itemKey)){valid=false;break;}
     ids.add(m.token);units+=BigInt(m.quantity);
   }
   if(!valid||units>BigInt(Number.MAX_SAFE_INTEGER)||o.saleMode==="partial"&&(!int(o.unitAsk)||!int(o.minimumQuantity)||BigInt(o.minimumQuantity)>units||BigInt(o.unitAsk)*units!==BigInt(o.ask))){ignored.push({id:o.id,reason:"invalid-offer"});continue;}
   // Select only reviewed available members. Whole lots cannot silently include nonmatching Pokémon.
   const eligible=o.members.filter(m=>query.kind==="item"?m.itemKey===query.itemKey:!query.attributes||trade.search([{id:m.token,status:"active",channel:"direct",currency:"pokeyen",ask:1,expiresAt:o.expiresAt,attributes:m.attributes}],query.attributes,policy.now).length>0);
   const matching=eligible.reduce((n,m)=>n+BigInt(m.quantity),0n),wanted=BigInt(query.quantity);
   if(matching<wanted)continue;
   let buy,price,selected=[];
   if(o.saleMode==="whole-lot"){
     if(matching!==units||units!==wanted&&query.allowExtra!==true)continue;
     buy=units;price=BigInt(o.ask);selected=eligible.map(m=>({token:m.token,quantity:m.quantity}));
   }else{
     buy=wanted;
     const min=BigInt(o.minimumQuantity);
     if(buy<min&&buy!==units){if(query.allowExtra!==true)continue;buy=min;}
     if(buy>matching)continue;
     price=buy*BigInt(o.unitAsk);
     let remaining=buy;
     for(const m of eligible){const take=remaining<BigInt(m.quantity)?remaining:BigInt(m.quantity);if(take>0n)selected.push({token:m.token,quantity:Number(take)});remaining-=take;if(!remaining)break;}
   }
   if(price>BigInt(query.budget)||query.maxUnitPrice!==undefined&&price>BigInt(query.maxUnitPrice)*buy)continue;
   matches.push({offerId:o.id,revision:o.revision,traderId:o.traderId,quantity:buy.toString(),matchingQuantity:matching.toString(),totalAsk:price.toString(),saleMode:o.saleMode,selected,favorite:policy.favoriteTraderIds.includes(o.traderId),expiresAt:o.expiresAt});
 }
 matches.sort((a,b)=>BigInt(a.totalAsk)<BigInt(b.totalAsk)?-1:BigInt(a.totalAsk)>BigInt(b.totalAsk)?1:a.offerId.localeCompare(b.offerId));
 return {status:demo?"synthetic-preview":"reviewed-search",matches,ignored,automaticPurchase:false,combinedOffers:false};
}
