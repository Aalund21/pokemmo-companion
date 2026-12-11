import { renderWealthPlot } from './inventory-wealth-plot.mjs';
import { createWealthHistory } from './inventory-wealth-history.mjs';
// Read-only local dashboard; scoped reviewed view, snapshot history and display labels supplied by caller. No network, persistence or public listing. History includes an accessible chart and table; missing complete estimates are not inferred.
export function mountWealthDashboard(panel,{view,history,labels={},document:doc=panel.ownerDocument}){
 if(!panel||!doc||!view||!Array.isArray(view.groups))throw Error("Missing wealth view");
 const api=createWealthHistory(),series=api.series(history??[],view.scope);
 const el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n;};
 const money=x=>x===null||x===undefined?"Unpriced":"₽"+BigInt(x).toLocaleString();
 const name=id=>typeof labels[id]==="string"&&labels[id].trim()?labels[id]:id;
 let groupId=view.groups[0]?.id??null,sort="value",filter="all";
 const select=(options,value,change)=>{const node=el("select");for(const [id,title] of options){const o=el("option",title);o.value=id;node.append(o);}node.value=value;node.addEventListener("change",()=>change(node.value));return node;};
 const field=(title,node)=>{const l=el("label",title);l.append(node);return l;};
 function render(){
   panel.replaceChildren(el("h2","Inventory wealth"));
   panel.append(el("p","Known estimated value: "+money(view.knownEstimatedValue)),el("p","Complete estimated value: "+money(view.totalEstimatedValue)),el("p",`${view.priced} priced · ${view.unpriced} unpriced · ${view.unassigned} unassigned`),el("p","Estimates are not completed sales or guaranteed proceeds."));
   const summary=el("section");summary.append(el("h3","Boxes and inventories"));
   for(const g of view.groups){const b=el("button",`${name(g.id)} · ${money(g.knownEstimatedValue)} known · ${g.unpriced} unpriced`);b.type="button";b.setAttribute("aria-pressed",String(groupId===g.id));b.addEventListener("click",()=>{groupId=g.id;render()});summary.append(b);}
   panel.append(summary);
   const g=view.groups.find(g=>g.id===groupId);
   if(g){
     const section=el("section");section.append(el("h3",name(g.id)),el("p",`${g.entries.length} entries · ${money(g.totalEstimatedValue)} complete estimate`));
     section.append(field("Sort by",select([["value","Estimated value"],["name","Name"],["quantity","Quantity"]],sort,v=>{sort=v;render()})),field("Show",select([["all","All entries"],["unpriced","Unpriced"],["eligible","Eligible for sale"]],filter,v=>{filter=v;render()})));
     const entries=g.entries.filter(e=>filter==="all"||filter==="unpriced"&&e.total===null||filter==="eligible"&&e.status==="eligible");
     entries.sort((a,b)=>{if(sort==="name")return name(a.id).localeCompare(name(b.id));if(sort==="quantity")return (b.quantity??0)-(a.quantity??0);if(a.total===null)return b.total===null?0:1;if(b.total===null)return -1;const d=BigInt(b.total)-BigInt(a.total);return d===0n?0:d>0n?1:-1;});
     for(const e of entries){
       const row=el("div");row.className="row";
       const desc=el("div");desc.append(el("strong",name(e.id)),el("p",`${e.quantity??"Unknown"} unit(s) · ${money(e.unitPrice)} per unit`),el("p",`${e.basis??"No reliable comparable"} · ${e.observedAt??"No current quote"}`),el("p",e.status));
       row.append(desc,el("strong",money(e.total)));section.append(row);
     }
     if(!entries.length)section.append(el("p","No matching entries."));
     panel.append(section);
   }
   const hist=el("section");hist.append(el("h3","Wealth history"));
   if(!series.length)hist.append(el("p","No reviewed snapshots yet."));
   else{
     if(typeof doc.createElementNS==='function'){hist.append(renderWealthPlot(doc,series),el('p','Dashed: known subtotal. Solid: complete estimate. Gaps indicate incomplete pricing.'));}
     const table=el("table"),head=el("tr");for(const text of ["Snapshot (UTC)","Known estimate","Complete estimate","Priced"])head.append(el("th",text));table.append(head);
     for(const point of series){const row=el("tr");for(const text of [point.at,money(point.knownEstimatedValue),money(point.totalEstimatedValue),`${point.priced}/${point.priced+point.unpriced}`])row.append(el("td",text));table.append(row);}
     hist.append(table);
     const change=series.at(-1).change;
     if(change){hist.append(el("h3","Last snapshot change"));for(const [label,k] of [["Known estimated value change","knownValueChange"],["Comparable market repricing","marketRepricing"],["Quantity changes","quantityChange"],["New inventory","inventoryAdded"],["Removed inventory","inventoryRemoved"],["Pricing coverage","pricingCoverageChange"],["Changed Pokémon attributes","attributesChanged"],["Different pricing basis","incomparableQuoteChange"]])hist.append(el("p",`${label}: ${money(change[k])}`));hist.append(el("p",`${change.moves.length} assets moved between groups. No realized profit inferred.`));}
   }
   panel.append(hist);
 }
 render();
 return {refresh:render};
}
