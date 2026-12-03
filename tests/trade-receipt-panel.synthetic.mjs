import { renderTradeReceipt } from '../v5-preview/trade-receipt-panel.mjs';
function receiptPanelTests(render){
 class N{constructor(tag){this.tag=tag;this.children=[]}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}}
 const doc={createElement:t=>new N(t)},panel=new N("section"),walk=n=>[n,...n.children.flatMap(walk)],has=t=>walk(panel).some(x=>x.textContent===t);
 const base={status:"fully-matched",inventoryMatchedMembers:60,expectedMembers:60,expectedPayment:300000,reviewedActualPayment:300000,warnings:[],unresolved:[]};
 let count=0;const check=(x,n)=>{if(!x)throw Error(n);count++;};
 render(panel,base,doc);check(has("All reviewed trade details match"),"success");check(has("60 of 60 Pokémon matched in reviewed local inventory"),"count");check(has("Reviewed actual payment: ₽300,000"),"payment");
 render(panel,{...base,status:"partial",reviewedActualPayment:null,unresolved:[{reason:"payment-unverified",token:"secret"}]},doc);
 check(has("Trade only partially verified")&&has("Reviewed actual payment: Not verified"),"partial");
 check(!JSON.stringify(panel).includes("secret"),"no token projection");
 render(panel,{...base,status:"discrepancy",warnings:[{reason:"payment-mismatch"}]},doc);check(has("Trade discrepancy — review required")&&has("Recorded payment differs from the agreement."),"warning");
 check(has("Public ratings and feedback are disabled pending staff guidance."),"permission");
 check(walk(panel).find(x=>x.tag==="a").href==="https://support.pokemmo.com/","support link");
 return count;
}
console.log('Trade receipt panel: '+receiptPanelTests(renderTradeReceipt)+' checks passed');
