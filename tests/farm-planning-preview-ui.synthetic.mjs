import { mountFarmPreview, parseRows } from '../v5-preview/farm-planning-preview-ui.mjs';
import { runFarmPreview } from '../v5-preview/farm-planning-preview.mjs';
import scheduler from '../v5-preview/v5-berry-schedule.js';
function previewUiTests(mount,parse,scheduler,run){
 class Node {
   constructor(tag){this.tag=tag;this.children=[];this.dataset={};this.listeners={};this.value="";this.textContent="";this.checked=false;}
   append(...nodes){for(const n of nodes){n.parentElement=this;this.children.push(n);}}
   replaceChildren(...nodes){this.children=[];this.append(...nodes);}
   addEventListener(k,f){this.listeners[k]=f;}
   remove(){this.parentElement.children=this.parentElement.children.filter(x=>x!==this);}
   querySelector(selector){const name=/^\[name="(.+)"\]$/.exec(selector)?.[1];return walk(this).find(n=>n.name===name);}
 }
 const walk=n=>[n,...n.children.flatMap(walk)];
 const ids=Object.fromEntries(["planner","crops","results","add","week"].map(k=>[k,new Node(k)])),form=ids.planner;
 const addField=(name,value,type="text")=>{const x=new Node("input");x.name=name;x.value=value;x.type=type;form.append(x);return x;};
 form.elements={start:addField("start","")};addField("hours","48");addField("cashBudget","5000");addField("objective","expected");addField("stock","seed-a,12");
 const consent=addField("planningOnly","","checkbox");consent.checked=true;
 form.append(ids.week,ids.crops,ids.add);
 const doc={getElementById:k=>ids[k],createElement:t=>new Node(t)};
 // FormData stub implements the subset used by the preview, with checkbox semantics.
 const previous=globalThis.FormData;
 const fakeFormData=class{constructor(root){this.nodes=walk(root).filter(n=>n.name&&(n.type!=="checkbox"||n.checked));}get(k){return this.nodes.find(n=>n.name===k)?.value??null;}has(k){return this.nodes.some(n=>n.name===k);}};
 const check=(v,n)=>{if(!v)throw Error(n);};
 mount(doc,scheduler,run,fakeFormData);
 check(ids.crops.children.length===1,"initial candidate");
 check(ids.week.children.length===7,"seven weekdays");
 check(ids.week.children[0].children[0].required!==true,"blank weekdays permitted");
 ids.add.listeners.click();check(ids.crops.children.length===2,"add candidate");
 ids.crops.children[1].children.at(-1).listeners.click();check(ids.crops.children.length===1,"remove candidate");
 check(parse("seed-a,12\nseed-b, 6",2).length===2,"parse stock");
 check(parse("",2).length===0,"empty stock");
 let threw=false;try{parse("seed,12,extra",2)}catch{threw=true}check(threw,"malformed row");
 form.elements.start.value="2026-12-02T12:00";form.listeners.submit({preventDefault(){}});
 check(walk(ids.results).some(n=>n.textContent==="Selected candidates"),"submit renders plan");
 form.listeners.input();check(walk(ids.results).some(n=>n.textContent==="Inputs changed. Run comparison again."),"input invalidates stale result");
 consent.checked=false;form.listeners.submit({preventDefault(){}});
 check(walk(ids.results).some(n=>n.className==="error"),"missing consent error");
 return 11;
}
console.log('Farm preview UI: '+previewUiTests(mountFarmPreview,parseRows,scheduler,runFarmPreview)+' checks passed');
