import { mountPrivateLotDemo } from '../v5-preview/inventory-lot-demo-panel.mjs';
import { createInventoryWealth } from '../v5-preview/inventory-wealth-reference.mjs';
function lotDemoTests(mount){
 class N{constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.attrs={};this.value="";this.checked=false;}append(...a){this.children.push(...a)}replaceChildren(...a){this.children=a}addEventListener(k,f){this.listeners[k]=f}setAttribute(k,v){this.attrs[k]=v}}
 const doc={createElement:t=>new N(t)},panel=new N("main"),all=n=>[n,...n.children.flatMap(all)],find=t=>all(panel).find(n=>n.textContent===t);
 const scope="demo",now="2026-12-02T12:00:00Z",expiresAt="2026-12-03T12:00:00Z",a={speciesId:132,ivs:[31,0,0,0,0,31],evs:[0,0,0,0,0,0]},w=createInventoryWealth(),fingerprint=w.attrsKey(a);
 const entry=(id,status="eligible")=>({id,attributes:a,quantity:1,total:"100",unitPrice:100,status});
 const view={scope,groups:[{id:"box",kind:"pokemon-box",entries:[entry("p"),entry("protected","protected")]}]};
 const inventory=[{id:"p",scope,quantity:1,fingerprint,reviewed:true,tradeable:true},{id:"protected",scope,quantity:1,fingerprint,reviewed:true,tradeable:true,protected:true}];
 const api=mount(panel,{view,inventory,scope,now,expiresAt,document:doc});
 let n=0;const check=(v,l)=>{if(!v)throw Error(l);n++;};
 check(!!find("1 eligible entries · ₽100 known estimated value · 1 excluded"),"eligible only");
 find("Review selection and reserve privately").listeners.click();check(api.state().lots.length===0,"empty rejected");
 let checks=all(panel).filter(x=>x.tag==="input"&&x.type==="checkbox");checks[1].checked=true;checks[1].listeners.change();find("Review selection and reserve privately").listeners.click();
 check(api.state().lots[0].status==="reserved","real draft reserve");check(!!find("0 eligible entries · ₽0 known estimated value · 2 excluded"),"reserved removed");check(api.state().sales.length===0,"not sold");check(!!find("Private reservation created. Nothing published or sold."),"confirmation");
 find("Release reservation").listeners.click();check(api.state().lots[0].status==="withdrawn","release");check(!!find("1 eligible entries · ₽100 known estimated value · 1 excluded"),"available again");
 const iv=all(panel).find(x=>x.tag==="input"&&x.max==="6");iv.value="3";iv.listeners.change();check(!!find("0 eligible entries · ₽0 known estimated value · 0 excluded"),"IV filter");
 iv.value="7";iv.listeners.change();check(!!find("Enter 0–6 perfect IVs."),"invalid filter");
 return n;
}
console.log('Private lot demo: '+lotDemoTests(mountPrivateLotDemo)+' checks passed');
