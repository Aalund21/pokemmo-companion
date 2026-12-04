(function ui(){
 const $=id=>document.getElementById(id),api=globalThis.V5ResourceReadiness,form=$("resource"),scopeForm=$("scope");let ledger=null,seq=0;
 const add=(p,t,s)=>{const n=document.createElement(t);n.textContent=s;p.append(n);return n;};
 const options=(s,rows)=>{s.replaceChildren();for(const [value,label] of rows){const o=add(s,"option",label);o.value=value;}};
 const val=x=>x===""||x===undefined?null:Number(x);
 const notify=s=>{$("message").textContent=s;};
 const areaOptions=()=>options(form.elements.namedItem("areaId"),V5Routes.filter(a=>a.region===$("region").value).map(a=>[a.id,a.name]).sort((a,b)=>a[1].localeCompare(b[1])));
 options($("region"),["Kanto","Johto","Hoenn","Sinnoh","Unova"].map(r=>[r,r]));areaOptions();$("region").addEventListener("change",areaOptions);
 const model=()=>{const m=form.elements.namedItem("model").value;$("exact").hidden=m!=="exact-assumption";$("bounds").hidden=m!=="conditional-bounds";};form.elements.namedItem("model").addEventListener("change",model);
 const describe=s=>({"unobserved":"Not yet observed","clock-inconsistent":"Clock inconsistent","unknown":"Readiness unknown","last-seen-available":"Last seen available; recheck","estimated-ready":"Estimated ready; recheck","estimated-cooldown":"Estimated cooldown","estimated-window":"Estimated respawn window","model-conflict":"Observation contradicts cooldown model"})[s.status];
 function refresh(){
  if(!ledger)return;const p=$("resources"),filter=$("filter"),previous=filter.value,rows=ledger.query();p.replaceChildren();
  options(filter,[["","All tracked areas"],...[...new Map(rows.map(r=>[r.areaId,r.region+" / "+r.area]))]]);filter.value=[...filter.options].some(o=>o.value===previous)?previous:"";
  const now=Date.now();for(const r of ledger.query(filter.value)){const s=ledger.readiness(r.id,now),n=add(p,"div","");n.className="entry";add(n,"strong",r.area+" — "+r.floor+" — "+r.landmark);add(n,"div",r.kind+" · "+describe(s));if(s.readyAfter!==null)add(n,"small","Conditional planning wait: "+Math.ceil(s.readyAfter)+"s; not a live availability check.");if(r.last)add(n,"div","Last manual observation: "+r.last.state+" at "+new Date(r.last.at).toLocaleTimeString());
   for(const [state,label] of [["collected","Mark collected"],["available","Seen available"],["absent","Seen absent"]]){const b=add(n,"button",label);b.type="button";b.addEventListener("click",()=>{try{ledger.mark(r.id,state,Date.now());refresh();notify("Manual observation recorded.");}catch(e){notify(e.message);}});}
   const h=ledger.handoff(r.id,now);if(h){const b=add(n,"button","Show planner values");b.addEventListener("click",()=>{const out=add(n,"p","Copy into planner manually: one attempt, readiness "+Math.ceil(h.readyAfter)+"s; "+(h.cooldownBounds?"last absent "+h.cooldownBounds.lowerExclusive+"s / first ready "+h.cooldownBounds.upperInclusive+"s (fixed assumption)":h.cooldown===null?"cooldown unknown":"cooldown assumption "+h.cooldown+"s")+". Reconfirm before use.");b.disabled=true;});}
   const b=add(n,"button","Remove");b.addEventListener("click",()=>{if(confirm("Remove this resource and its observation?")){ledger.remove(r.id);refresh();}});
  }
 }
 scopeForm.addEventListener("submit",e=>{e.preventDefault();try{if(ledger?.query().length&&!confirm("Start a new session and discard existing resources?"))return;const v=Object.fromEntries(new FormData(scopeForm));ledger=api.create(v,V5Routes);seq=0;$("workspace").hidden=false;$("scopeStatus").textContent="Separate session active.";scopeForm.reset();refresh();notify("");}catch(e){notify(e.message);}});
 form.addEventListener("submit",e=>{e.preventDefault();try{const v=Object.fromEntries(new FormData(form)),c=v.model==="unknown"?null:v.model==="exact-assumption"?{kind:v.model,seconds:val(v.seconds)}:{kind:v.model,lowerExclusive:val(v.lowerExclusive),upperInclusive:val(v.upperInclusive)};ledger.add({...v,id:"resource-"+(++seq),cooldown:c});refresh();notify("Resource added.");}catch(e){notify(e.message);}});
 $("refresh").addEventListener("click",refresh);$("filter").addEventListener("change",refresh);
})();
