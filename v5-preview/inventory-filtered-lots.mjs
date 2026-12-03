import { createInventoryWealth } from './inventory-wealth-reference.mjs';
import { createDirectTradeTools } from './direct-trade-reference.mjs';
import { makeSavedMarketSearches } from './saved-market-searches.mjs';
// Private filtered inventory lot selection across reviewed boxes. Reuses attribute matching with an internal synthetic listing solely for filter evaluation; estimated unit price is separate. No public listing or actual reservation. Current scope/snapshot, member eligibility and changed estimates must be verified by caller; atomic reservation required before publication.
export function createFilteredLots(){
 const wealth=createInventoryWealth(),trade=createDirectTradeTools(),saved=makeSavedMarketSearches();
 const key=x=>typeof x==="string"&&/^[A-Za-z0-9_.:-]{1,128}$/.test(x);
 const copy=x=>JSON.parse(JSON.stringify(x));
 function select(view,query,context){
   if(!view||view.scope!==context?.scope||!key(context.snapshotId)||!Array.isArray(context.groupIds)||!context.groupIds.length||new Set(context.groupIds).size!==context.groupIds.length||!context.groupIds.every(id=>view.groups.some(g=>g.id===id))||!query||!["pokemon","item"].includes(query.kind)||!["all","priced","unpriced"].includes(query.pricing??"all"))throw Error("Review current inventory selection");
   if(Object.keys(query).some(k=>!["kind","pricing","attributes","itemKey","minQuantity","minEstimatedUnit","maxEstimatedUnit"].includes(k)))throw Error("Unknown lot filter");
   const integer=n=>Number.isSafeInteger(n)&&n>=0;
   for(const k of ["minQuantity","minEstimatedUnit","maxEstimatedUnit"])if(query[k]!==undefined&&!integer(query[k]))throw Error("Invalid numeric filter");
   if(query.minEstimatedUnit!==undefined&&query.maxEstimatedUnit!==undefined&&query.minEstimatedUnit>query.maxEstimatedUnit)throw Error("Conflicting price range");
   if(query.kind==="pokemon"&&(query.itemKey!==undefined||query.attributes!==undefined&&(!saved.validateQuery(query.attributes)||Object.hasOwn(query.attributes,"price"))))throw Error("Use reviewed attribute filters; estimated price is separate");
   if(query.kind==="item"&&(query.attributes!==undefined||query.itemKey!==undefined&&!key(query.itemKey)))throw Error("Invalid item filter");
   const matches=[],excluded=[];
   for(const g of view.groups.filter(g=>context.groupIds.includes(g.id)&&g.kind===(query.kind==="pokemon"?"pokemon-box":"item-inventory"))){
     for(const e of g.entries){
       if(e.status==="unresolved-inventory"){excluded.push({id:e.id,groupId:g.id,reason:e.status});continue;}
       if(query.kind==="pokemon"&&query.attributes&&!trade.search([{id:e.id,status:"active",channel:"direct",currency:"pokeyen",ask:1,expiresAt:"2099-01-01T00:00:00Z",attributes:e.attributes}],query.attributes,context.now).length)continue;
       if(query.kind==="item"&&query.itemKey!==undefined&&e.itemKey!==query.itemKey)continue;
       if(query.pricing==="priced"&&e.total===null||query.pricing==="unpriced"&&e.total!==null||query.minQuantity!==undefined&&e.quantity<query.minQuantity)continue;
       if((query.minEstimatedUnit!==undefined||query.maxEstimatedUnit!==undefined)&&(e.unitPrice===null||e.unitPrice<(query.minEstimatedUnit??0)||e.unitPrice>(query.maxEstimatedUnit??Number.MAX_SAFE_INTEGER)))continue;
       if(e.status!=="eligible"){excluded.push({id:e.id,groupId:g.id,reason:e.status});continue;}
       matches.push({id:e.id,groupId:g.id,quantity:e.quantity,total:e.total,basis:e.basis??null,observedAt:e.observedAt??null,quoteProvenance:e.quoteProvenance??null,fingerprint:query.kind==="pokemon"?wealth.attrsKey(e.attributes):e.itemKey});
     }
   }
   const subtotal=matches.reduce((s,e)=>s+BigInt(e.total??0),0n);
   return {scope:view.scope,snapshotId:context.snapshotId,query:copy(query),groupIds:[...context.groupIds],matches,excluded,units:matches.reduce((s,e)=>s+BigInt(e.quantity),0n).toString(),knownEstimatedValue:subtotal.toString(),totalEstimatedValue:matches.some(e=>e.total===null)?null:subtotal.toString()};
 }
 function draft(view,selection,request,context){
   if(!selection||selection.scope!==context?.scope||selection.snapshotId!==context.snapshotId||context.selectionReviewed!==true||!Array.isArray(request?.ids)||!request.ids.length||new Set(request.ids).size!==request.ids.length)throw Error("Review current lot selection");
   const fresh=select(view,selection.query,{...context,groupIds:selection.groupIds});
   const old=new Map(selection.matches.map(e=>[e.id,e])),current=new Map(fresh.matches.map(e=>[e.id,e]));
   for(const id of request.ids){if(!old.has(id)||!current.has(id)||JSON.stringify(old.get(id))!==JSON.stringify(current.get(id)))throw Error("Selected asset or estimate changed; review again");}
   // Combine selected reviewed groups into a private virtual lot; never change actual box membership.
   const kind=selection.query.kind==="pokemon"?"pokemon-box":"item-inventory";
   const entries=view.groups.flatMap(g=>g.entries.filter(e=>request.ids.includes(e.id)));
   if(entries.length!==request.ids.length)throw Error("Duplicate or missing selected asset");
   const virtual={scope:view.scope,groups:[{id:"virtual-lot",kind,completeMembership:true,entries}]};
   const lot=wealth.bulkDraft(virtual,{...request,groupId:"virtual-lot",selection:"selected"},context);
   return {...lot,privateGroupId:null,privateGroupIds:[...new Set(request.ids.map(id=>current.get(id).groupId))],snapshotId:context.snapshotId,privateSelection:request.ids.map(id=>({...current.get(id)}))};
 }
 return {select,draft};
}
