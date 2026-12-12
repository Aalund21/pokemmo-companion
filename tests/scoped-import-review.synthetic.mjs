import { mountScopedImportReview } from '../v5-preview/scoped-import-review.mjs';
import { createScopedImportQueue } from '../v5-preview/scoped-import-queue.mjs';
import core from '../v5-preview/v5-core.js';
async function reviewPanelTests(mount,core){
 class N{constructor(tag){this.tag=tag;this.children=[];this.listeners={};this.attrs={};this.value="";this.checked=false}append(...x){this.children.push(...x)}replaceChildren(...x){this.children=x}setAttribute(k,v){this.attrs[k]=v}addEventListener(k,f){this.listeners[k]=f}}
 const doc={createElement:t=>new N(t)},panel=new N("section"),walk=n=>[n,...n.children.flatMap(walk)],find=t=>walk(panel).find(n=>n.textContent===t);
 const queue=createScopedImportQueue(),ctx={owner:"local",now:2000,localOwnerReviewed:true,profiles:[{accountId:"a",characterId:"c",ownerReviewed:true,accountLabel:"Account A",characterLabel:"Character C"},{accountId:"b",characterId:"c",ownerReviewed:true,accountLabel:"Account B",characterLabel:"Character C"}],sources:[{id:"folder",folderApproved:true,exportReadApproved:true}],importAuthorized:true,payloadDigestBindingReviewed:true,atomicStoreAuthorized:true};
 const normalized=core.owned({pc:[{object_id:"p",species_id:132,species_name:"Ditto",ivs:"31/0/0/0/0/31",evs:"0/0/0/0/0/0"}],party:[],accountPC:[]}),digest="a".repeat(64);
 let state=queue.transition(queue.initial("local"),{type:"stage-owned",id:"q",expectedRevision:0,candidate:{sourceId:"folder",fileId:"f",digest,exportedAt:1000,completeReadReviewed:true,exportTimestampReviewed:true,readMode:"manual"},normalized},ctx).state;
 let fail=false,called=0;
 const storage={read:async()=>JSON.parse(JSON.stringify(state)),transition:async(c,a)=>{called++;if(fail)throw Error("quota");const r=queue.transition(state,a,c);if(r.ok)state=r.state;return r}};
 const api=mount(panel,{storage,context:ctx,clock:()=>2000,document:doc});await api.refresh();let count=0;const check=(v,n)=>{if(!v)throw Error(n);count++};
 check(!!find("Pending exports (1)"),"pending visible");
 check(!find("Import confirmed export"),"no commit before confirm");
 await find("Confirm owner").listeners.click();check(called===0,"explicit owner selection");
 const picker=walk(panel).find(n=>n.tag==="select");picker.value="1";picker.listeners.change();
 await find("Confirm owner").listeners.click();check(called===0,"explicit confirmation required");
 const box=walk(panel).find(n=>n.type==="checkbox");box.checked=true;box.listeners.change();await find("Confirm owner").listeners.click();
 check(state.pending[0].approval.accountId==="b"&&!!find("Confirmed owner: Account B / Character C"),"correct account shown");
 fail=true;await find("Import confirmed export").listeners.click();check(state.payloads.length===0&&!!find("Import operation failed: quota"),"failed save does not import");
 fail=false;await find("Import confirmed export").listeners.click();check(state.payloads.length===2&&state.payloads.every(p=>JSON.parse(p.destination)[0]==="b"),"correct account imported");
 check(!!find("Pending exports (0)"),"queue cleared");
 const profile=walk(panel).find(n=>n.tag==="select");profile.value="0";profile.listeners.change();check(walk(panel).some(n=>n.textContent?.startsWith("Personal PC and party: Not imported")),"other account empty");
 const nextProfile=walk(panel).find(n=>n.tag==="select");nextProfile.value="1";nextProfile.listeners.change();check(walk(panel).some(n=>n.textContent?.startsWith("Personal PC and party: 1")),"scoped view");
 check(!!find("No Pokédex or story progress inferred from ownership."),"no inferred progress");
 return count;
}
console.log('Scoped import review: '+await reviewPanelTests(mountScopedImportReview,core)+' checks passed');
