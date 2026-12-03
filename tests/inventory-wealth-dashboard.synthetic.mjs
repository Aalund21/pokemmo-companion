import { mountWealthDashboard } from '../v5-preview/inventory-wealth-dashboard.mjs';
function dashboardTests(mount){
 class N{constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.attrs={};}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}addEventListener(k,f){this.listeners[k]=f}setAttribute(k,v){this.attrs[k]=v}}
 const doc={createElement:t=>new N(t)},panel=new N("main"),walk=n=>[n,...n.children.flatMap(walk)],all=()=>walk(panel),has=t=>all().some(n=>n.textContent===t);
 const e={id:"a",quantity:1,unitPrice:100,total:"100",basis:"asking-comparable",observedAt:"2026-12-02T12:00:00Z",status:"eligible"},u={id:"b",quantity:1,unitPrice:null,total:null,basis:null,observedAt:null,status:"protected"};
 const view={scope:"s",knownEstimatedValue:"100",totalEstimatedValue:null,priced:1,unpriced:1,unassigned:0,groups:[{id:"box",entries:[u,e],knownEstimatedValue:"100",totalEstimatedValue:null,unpriced:1},{id:"bag",entries:[],knownEstimatedValue:"0",totalEstimatedValue:"0",unpriced:0}]};
 mount(panel,{view,history:[],labels:{a:"Example Ditto",b:"Protected Ditto",box:"Breeding box"},document:doc});
 let count=0;const check=(x,n)=>{if(!x)throw Error(n);count++};
 check(has("Known estimated value: ₽100"),"total");check(has("Complete estimated value: Unpriced"),"unknown");check(has("Example Ditto"),"individual");check(has("Protected Ditto"),"protected");check(all().filter(n=>n.className==="row")[0].children[0].children[0].textContent==="Example Ditto","value order");check(has("No reviewed snapshots yet."),"history empty");
 let filters=all().filter(n=>n.tag==="select");filters[1].value="unpriced";filters[1].listeners.change();check(!has("Example Ditto")&&has("Protected Ditto"),"unpriced filter");
 filters=all().filter(n=>n.tag==="select");filters[1].value="eligible";filters[1].listeners.change();check(has("Example Ditto")&&!has("Protected Ditto"),"eligible filter");
 all().find(n=>n.tag==="button"&&n.textContent.startsWith("bag")).listeners.click();check(has("No matching entries."),"empty box");
 check(all().find(n=>n.tag==="button"&&n.textContent.startsWith("bag")).attrs["aria-pressed"]==="true","selected box");
 return count;
}
console.log('Wealth dashboard: '+dashboardTests(mountWealthDashboard)+' checks passed');
