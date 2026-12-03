import { createFilteredLots } from './inventory-filtered-lots.mjs';
import { createBulkLotLedger } from './inventory-bulk-ledger.mjs';
// Synthetic-only local demonstration, in-memory reservations, no actual sale or account data. Not production storage or public directory.
export function mountPrivateLotDemo(panel,{view,inventory,labels={},scope,now,expiresAt,document:doc=panel.ownerDocument}){
 const filters=createFilteredLots(),ledger=createBulkLotLedger();let state=ledger.initial(scope),serial=0;
 const el=(tag,text)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;return n};
 const field=(parent,label,node)=>{const l=el("label",label);l.append(node);parent.append(l);return node};
 const money=x=>x===null?"Unpriced":"₽"+BigInt(x).toLocaleString();
 const section=el("section"),status=el("p");status.setAttribute("role","status");
 panel.replaceChildren(el("h2","Create a private bulk lot"),el("p","Synthetic inventory only. No game actions or public listings."));
 const group=el("select");for(const g of view.groups){const o=el("option",labels[g.id]??g.id);o.value=g.id;group.append(o)}group.value=view.groups[0]?.id??"";field(panel,"Box or inventory",group);
 const perfect=el("input");perfect.type="number";perfect.min="0";perfect.max="6";perfect.value="0";field(panel,"Minimum perfect IVs (Pokémon only)",perfect);
 const priced=el("select");for(const [id,label] of [["all","All prices"],["priced","Priced only"],["unpriced","Unpriced only"]]){const o=el("option",label);o.value=id;priced.append(o)}priced.value="all";field(panel,"Valuation filter",priced);
 const partial=el("input");partial.type="checkbox";field(panel,"Allow partial purchases",partial);
 const price=el("input");price.type="number";price.min="1";price.value="100";field(panel,"Asking price (whole lot, or per unit if partial)",price);
 const min=el("input");min.type="number";min.min="1";min.value="1";field(panel,"Minimum purchase quantity (partial only)",min);
 const results=el("div"),lots=el("div");panel.append(results,section,status,lots);
 let selection=null,checked=new Set();
 const held=()=>new Set(state.lots.filter(l=>["reserved","pending-sale","paused-review"].includes(l.status)).flatMap(l=>l.remaining.map(x=>x.id)));
 const currentView=()=>{const h=held();return {...view,groups:view.groups.map(g=>({...g,entries:g.entries.map(e=>h.has(e.id)?{...e,status:"reserved"}:e)}))};};
 const context=()=>({scope,now,snapshotId:"synthetic-snapshot",groupIds:[group.value],selectionReviewed:true,actorAuthorized:true,snapshotReviewed:true,inventory,otherReservedIds:[],consumedIds:[]});
 function drawLots(){
   lots.replaceChildren(el("h3","Private reserved lots"));
   if(!state.lots.length)lots.append(el("p","No reserved lots."));
   for(const l of state.lots){
     const row=el("div"),n=l.remaining.reduce((s,x)=>s+BigInt(x.quantity),0n);
     row.append(el("p",`${l.id} · ${l.status} · ${n} units · ${money(String(l.ask))} asking price`));
     if(l.status==="reserved"){const b=el("button","Release reservation");b.type="button";b.addEventListener("click",()=>{const r=ledger.transition(state,{type:"withdraw",lotId:l.id,expectedRevision:state.revision},context());if(r.ok){state=r.state;status.textContent="Reservation released.";refresh()}else status.textContent=r.reason;});row.append(b);}
     lots.append(row);
   }
 }
 function refresh(){
   checked.clear();selection=null;results.replaceChildren();section.replaceChildren();
   const g=view.groups.find(g=>g.id===group.value);if(!g){results.append(el("p","No group selected."));drawLots();return;}
   const query={kind:g.kind==="pokemon-box"?"pokemon":"item",pricing:priced.value};
   if(query.kind==="pokemon"){const n=Number(perfect.value);if(!Number.isInteger(n)||n<0||n>6||perfect.value===""){results.append(el("p","Enter 0–6 perfect IVs."));drawLots();return;}if(n)query.attributes={perfectCount:{min:n}};}
   try{selection=filters.select(currentView(),query,context());}catch(err){results.append(el("p",err.message));drawLots();return;}
   results.append(el("p",`${selection.matches.length} eligible entries · ${money(selection.knownEstimatedValue)} known estimated value · ${selection.excluded.length} excluded`));
   for(const m of selection.matches){const c=el("input");c.type="checkbox";field(results,`${labels[m.id]??m.id} · ${m.quantity} units · ${money(m.total)}`,c);c.addEventListener("change",()=>{if(c.checked)checked.add(m.id);else checked.delete(m.id);});}
   const reserve=el("button","Review selection and reserve privately");reserve.type="button";
   reserve.addEventListener("click",()=>{
     try{
       const ids=[...checked],n=selection.matches.filter(x=>checked.has(x.id)).reduce((s,x)=>s+BigInt(x.quantity),0n),amount=Number(price.value);
       if(!ids.length||!Number.isSafeInteger(amount)||amount<=0)throw Error("Choose entries and a positive whole-number price.");
       const ask=partial.checked?BigInt(amount)*n:BigInt(amount);if(ask>BigInt(Number.MAX_SAFE_INTEGER))throw Error("Asking price too large.");
       const request={id:"demo-lot-"+(++serial),ids,ask:Number(ask),saleMode:partial.checked?"partial":"whole-lot",unitAsk:partial.checked?amount:undefined,minimumQuantity:partial.checked?Number(min.value):undefined,expiresAt};
       const d=filters.draft(currentView(),selection,request,context()),r=ledger.transition(state,{type:"reserve",draft:d,expectedRevision:state.revision},context());
       if(!r.ok)throw Error(r.reason);state=r.state;status.textContent="Private reservation created. Nothing published or sold.";refresh();
     }catch(err){status.textContent="Not reserved: "+err.message;}
   });
   section.append(reserve);drawLots();
 }
 for(const n of [group,perfect,priced])n.addEventListener("change",()=>{status.textContent="";refresh()});
 refresh();return {state:()=>JSON.parse(JSON.stringify(state))};
}
