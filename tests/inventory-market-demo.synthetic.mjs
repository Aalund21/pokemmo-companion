import { demoInventory, mountDemoPreferences } from '../v5-preview/inventory-market-demo.mjs';
import { createWealthHistory } from '../v5-preview/inventory-wealth-history.mjs';
import { mountWealthDashboard } from '../v5-preview/inventory-wealth-dashboard.mjs';
import { mountPrivateLotDemo } from '../v5-preview/inventory-lot-demo-panel.mjs';
function marketDemoTests(make,mountPrefs){
 const data=make(),api=createWealthHistory(),series=api.series(data.history,data.scope);
 class N{constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.attrs={};this.value="";this.checked=false;}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}addEventListener(k,f){this.listeners[k]=f}setAttribute(k,v){this.attrs[k]=v}}
 const doc={createElement:t=>new N(t),createElementNS:(ns,t)=>new N(t)},panel=new N("section"),pref=mountPrefs(panel,data.scope,doc);
 const walk=n=>[n,...n.children.flatMap(walk)],find=t=>walk(panel).find(x=>x.textContent===t);
 let count=0;const check=(v,n)=>{if(!v)throw Error(n);count++};
 check(data.view.knownEstimatedValue==="68000","actual demo valuation");
 check(data.view.totalEstimatedValue===null&&data.view.unpriced===1,"unpriced retained");
 check(series.length===2&&series[1].totalEstimatedValue===null,"history gap");
 check(series[1].change.pricingCoverageChange==="-250000","coverage not market loss");
 check(data.inventory.find(x=>x.id==="ditto-c").protected===true,"protected stock");
 find("Favorite").listeners.click();check(pref.state().favorites.includes("fictional-a"),"favorite demo");
 find("Hide privately").listeners.click();check(pref.state().hidden.includes("fictional-a")&&!pref.state().favorites.includes("fictional-a"),"hide demo");
 find("Show again").listeners.click();check(pref.state().hidden.length===0,"unhide demo");
 const wealthPanel=new N("section"),lotPanel=new N("section");
 mountWealthDashboard(wealthPanel,{view:data.view,history:data.history,labels:data.labels,document:doc});
 check(walk(wealthPanel).some(x=>x.tag==="svg"),"actual history chart mounts");
 mountPrivateLotDemo(lotPanel,{...data,document:doc});
 check(walk(lotPanel).some(x=>x.textContent==="Review selection and reserve privately"),"actual lot panel mounts");
 return count;
}
console.log('Market demo: '+marketDemoTests(demoInventory,mountDemoPreferences)+' checks passed');
