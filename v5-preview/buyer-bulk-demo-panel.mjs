import { searchBulkOffers } from './buyer-bulk-search.mjs';
// Fictional offers only. No actual directory access or purchase actions.
export function mountBuyerBulkDemo(panel,{scope,now,document:doc=panel.ownerDocument,preferences=()=>({hidden:[],favorites:[]})}){
 const el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n};
 const attrs={speciesId:132,ivs:[31,31,0,0,0,31],evs:[0,0,0,0,0,0],nature:"jolly"};
 const offers=[{id:"fictional-lot-a",traderId:"fictional-a",kind:"pokemon",saleMode:"partial",ask:120000,unitAsk:40000,minimumQuantity:2,members:[1,2,3].map(i=>({token:"a"+i,attributes:attrs,quantity:1,availableReviewed:true}))},{id:"fictional-lot-b",traderId:"fictional-b",kind:"pokemon",saleMode:"whole-lot",ask:70000,members:[1,2].map(i=>({token:"b"+i,attributes:attrs,quantity:1,availableReviewed:true}))},{id:"fictional-berries",traderId:"fictional-a",kind:"item",saleMode:"partial",ask:20000,unitAsk:200,minimumQuantity:10,members:[{token:"c1",itemKey:"example-berry",quantity:100,availableReviewed:true}]}].map(o=>({...o,identityReviewed:true,reviewedProjection:true,synthetic:true,status:"active",currency:"pokeyen",revision:0,expiresAt:"2026-12-03T12:00:00Z"}));
 panel.replaceChildren(el("h2","Find bulk offers"),el("p","Fictional offers only. Results are asking prices, not guaranteed availability or purchases."));
 const field=(label,node)=>{const l=el("label",label);l.append(node);panel.append(l);return node};
 const kind=el("select");for(const [value,label] of [["pokemon","Example Ditto"],["item","Example berries"]]){const o=el("option",label);o.value=value;kind.append(o)}kind.value="pokemon";field("Asset",kind);
 const number=(label,value,min,max)=>{const n=el("input");n.type="number";n.value=String(value);n.min=String(min);if(max!==undefined)n.max=String(max);return field(label,n)};
 const quantity=number("Requested quantity",2,1),budget=number("Total Pokéyen budget",100000,1),ivs=number("Minimum perfect IVs (Pokémon only)",3,0,6);
 const extra=el("input");extra.type="checkbox";field("Allow larger lots within budget",extra);
 const btn=el("button","Search fictional bulk offers");btn.type="button";panel.append(btn);
 const results=el("div");results.setAttribute("role","status");panel.append(results);
 function refresh(){
  results.replaceChildren();
  try{
   if(!quantity.value.trim()||!budget.value.trim()||kind.value==="pokemon"&&(!ivs.value.trim()||!Number.isInteger(Number(ivs.value))||Number(ivs.value)<0||Number(ivs.value)>6))throw Error("Enter a quantity, budget and valid IV count.");
   const q={kind:kind.value,quantity:Number(quantity.value),budget:Number(budget.value),allowExtra:extra.checked};
   if(q.kind==="pokemon")q.attributes={speciesId:132,perfectCount:{min:Number(ivs.value)}};else q.itemKey="example-berry";
   const p=preferences(),r=searchBulkOffers(offers,q,{scope,now,demoOnly:true,selfTraderId:"demo-self",hiddenTraderIds:p.hidden,favoriteTraderIds:p.favorites});
   results.append(el("p",`${r.matches.length} matching offer(s)`));
   for(const m of r.matches)results.append(el("p",`${m.offerId} · ${m.quantity} units · ₽${BigInt(m.totalAsk).toLocaleString()} total asking price · ${m.saleMode}${m.favorite?" · Favorite":""}`));
   if(!r.matches.length)results.append(el("p","No single offer meets the selected requirements."));
  }catch(err){results.append(el("p",err.message))}
 }
 btn.addEventListener("click",refresh);
 for(const n of [kind,quantity,budget,ivs,extra])n.addEventListener("input",()=>results.replaceChildren(el("p","Search criteria changed. Search again.")));
 refresh();return {refresh};
}
