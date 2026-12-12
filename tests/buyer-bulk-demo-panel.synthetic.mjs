import { mountBuyerBulkDemo } from '../v5-preview/buyer-bulk-demo-panel.mjs';
function buyerPanelTests(mount){
 class N{constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.attrs={};this.value="";this.checked=false}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,f){this.listeners[k]=f}}
 const doc={createElement:t=>new N(t)},panel=new N("section"),walk=n=>[n,...n.children.flatMap(walk)],all=()=>walk(panel),has=t=>all().some(n=>n.textContent===t);
 let prefs={hidden:[],favorites:[]};const api=mount(panel,{scope:"demo",now:"2026-12-02T12:00:00Z",document:doc,preferences:()=>prefs});let n=0;const check=(v,l)=>{if(!v)throw Error(l);n++};
 check(has("2 matching offer(s)"),"two matches");
 const texts=()=>all().filter(x=>x.textContent?.startsWith("fictional-lot")).map(x=>x.textContent);
 check(texts()[0].startsWith("fictional-lot-b"),"cheapest first");
 prefs={hidden:["fictional-b"],favorites:["fictional-a"]};api.refresh();check(has("1 matching offer(s)")&&texts()[0].endsWith("Favorite"),"private preference filters");
 const nums=all().filter(x=>x.type==="number");nums[1].value="100";nums[1].listeners.input();check(has("Search criteria changed. Search again."),"invalidate");
 all().find(x=>x.tag==="button").listeners.click();check(has("0 matching offer(s)"),"budget");
 const select=all().find(x=>x.tag==="select");select.value="item";nums[0].value="10";nums[1].value="2000";api.refresh();check(has("1 matching offer(s)")&&all().some(x=>x.textContent?.startsWith("fictional-berries · 10 units")),"item search");
 return n;
}
console.log('Buyer demo panel: '+buyerPanelTests(mountBuyerBulkDemo)+' checks passed');
