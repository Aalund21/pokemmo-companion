import { mountBuyerBulkDemo } from './buyer-bulk-demo-panel.mjs';
import { createInventoryWealth } from './inventory-wealth-reference.mjs';
import { createWealthHistory } from './inventory-wealth-history.mjs';
import { mountWealthDashboard } from './inventory-wealth-dashboard.mjs';
import { mountPrivateLotDemo } from './inventory-lot-demo-panel.mjs';
import { createPrivateTraderPreferences } from './private-trader-preferences.mjs';
export function demoInventory(){
 const scope="fictional-demo-only",now="2026-12-02T12:00:00Z",prior="2026-12-01T12:00:00Z",expiresAt="2026-12-03T12:00:00Z";
 const wealth=createInventoryWealth(),history=createWealthHistory();
 const attrs=(ivs,nature)=>({speciesId:132,ivs,evs:[0,0,0,0,0,0],nature,shiny:false});
 const owned=[{id:"ditto-a",kind:"pokemon",attributes:attrs([31,0,0,0,0,31],"jolly")},{id:"ditto-b",kind:"pokemon",attributes:attrs([31,31,0,0,0,31],"adamant")},{id:"ditto-c",kind:"pokemon",attributes:attrs([31,31,31,31,31,0],"timid")},{id:"berry-stack",kind:"item",itemKey:"example-berry",quantity:80}].map(x=>({...x,scope,identityReviewed:true,tradeable:true}));
 const fingerprint=x=>x.kind==="pokemon"?wealth.attrsKey(x.attributes):x.itemKey;
 const groups=[{id:"breeders",kind:"pokemon-box",memberIds:["ditto-a","ditto-b"]},{id:"protected-box",kind:"pokemon-box",memberIds:["ditto-c"]},{id:"bag",kind:"item-inventory",memberIds:["berry-stack"]}].map(x=>({...x,scope,membershipReviewed:true,completeMembership:true}));
 const labels={"breeders":"Breeding box","protected-box":"Protected collection","bag":"Item inventory","ditto-a":"Example Ditto · 2 perfect IVs","ditto-b":"Example Ditto · 3 perfect IVs","ditto-c":"Example Ditto · 5 perfect IVs","berry-stack":"Example berry stack"};
 const protectedIds=["ditto-c"];
 const assess=(at,prices)=>wealth.assess(groups,owned,owned.flatMap((a,i)=>prices[i]===null?[]:[{scope,assetId:a.id,fingerprint:fingerprint(a),unitPrice:prices[i],basis:"manual-estimate",currency:"pokeyen",reviewed:true,comparabilityReviewed:true,observedAt:at}]),{scope,now:at,maxQuoteAgeMs:86400000,inventoryReviewed:true,completeInventory:true,protectedIds,reservedIds:[]});
 const old=assess(prior,[10000,35000,250000,180]),view=assess(now,[12000,40000,null,200]);
 const snapshot=(v,id,at)=>history.snapshot(v,{scope,id,at,reviewed:true,completeMembershipReviewed:true});
 const snapshots=history.append([snapshot(old,"demo-previous",prior)],snapshot(view,"demo-current",now),scope);
 const inventory=owned.map(a=>({id:a.id,scope,quantity:a.quantity??1,fingerprint:fingerprint(a),reviewed:true,tradeable:true,protected:protectedIds.includes(a.id)}));
 return {scope,now,expiresAt,view,history:snapshots,inventory,labels};
}
export function mountDemoPreferences(panel,scope,doc,onChange=()=>{}){
 const api=createPrivateTraderPreferences();let state=api.initial(scope);
 const traders=[{traderId:"fictional-a",alias:"Example seller A",identityReviewed:true},{traderId:"fictional-b",alias:"Example buyer B",identityReviewed:true}];
 const context={scope,localOwnerReviewed:true,traderIdentityReviewed:true,selfId:"demo-self"};
 const el=(tag,text)=>{const n=doc.createElement(tag);n.textContent=text;return n};
 function render(){
   panel.replaceChildren(el("h2","Private trader preferences"),el("p","Fictional examples only. Hiding is a personal display preference, not a claim of wrongdoing. Nothing is shared."));
   for(const trader of traders){
     const hidden=state.hidden.includes(trader.traderId),favorite=state.favorites.includes(trader.traderId),row=doc.createElement("div");
     row.append(el("p",trader.alias+" · "+(hidden?"Hidden privately":favorite?"Favorite":"Visible")));
     const action=hidden?"unhide":favorite?"unfavorite":"favorite";
     for(const [type,label] of [[action,hidden?"Show again":favorite?"Remove favorite":"Favorite"],...(!hidden?[["hide","Hide privately"]]:[])]){
       const b=el("button",label);b.type="button";b.addEventListener("click",()=>{const r=api.update(state,{type,traderId:trader.traderId,expectedRevision:state.revision},context);if(r.ok){state=r.state;render();onChange()}});row.append(b);
     }
     panel.append(row);
   }
 }
 render();return {state:()=>JSON.parse(JSON.stringify(state))};
}
if(typeof document!=="undefined"){
 const data=demoInventory();
 mountWealthDashboard(document.getElementById("wealth"),{view:data.view,history:data.history,labels:data.labels,document});
 mountPrivateLotDemo(document.getElementById("lots"),{...data,document});
 let buyer;const prefs=mountDemoPreferences(document.getElementById("preferences"),data.scope,document,()=>buyer?.refresh());
 buyer=mountBuyerBulkDemo(document.getElementById("buyer"),{scope:data.scope,now:data.now,document,preferences:prefs.state});
}
