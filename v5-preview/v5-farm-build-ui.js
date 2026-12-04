(function ui(){
 const $=id=>document.getElementById(id),api=globalThis.V5FarmBuild,roles=globalThis.V5FarmRoles,select=$("buildPreset");
 const add=(p,t,s)=>{const n=document.createElement(t);n.textContent=s;p.append(n);return n;};
 for(const r of roles.list()){const o=add(select,"option",(r.pokemon||r.role)+" — "+r.role);o.value=r.id;}
 let checks={};
 function assess(){const p=$("buildSummary");p.replaceChildren();try{const r=api.assess(select.value,{scope:$("buildScope").value,patch:$("buildPatch").value,checks});add(p,"strong",r.confirmed+"/"+r.fields.length+" confirmed · "+r.missing+" missing · "+r.unknown+" unknown");add(p,"p",r.status==="manually-ready"?"Checklist complete for this manually reviewed configuration; not automatic route approval.":"Review remaining requirements before using this team.");}catch(e){add(p,"p",e.message);}}
 function reset(){checks={};const p=$("buildChecks"),notes=$("buildNotes");p.replaceChildren();notes.replaceChildren();const r=api.requirements(select.value);for(const f of r.fields){const l=add(p,"label",f.label),s=add(l,"select","");for(const [v,txt] of [["unknown","Not checked"],["confirmed","Confirmed"],["missing","Missing"]]){const o=add(s,"option",txt);o.value=v;}s.addEventListener("change",()=>{checks[f.id]=s.value;assess();});}for(const r of r.notes){const d=add(notes,"div","");d.className="entry";add(d,"strong",r.title);add(d,"p",r.note);const a=add(d,"a","Reference");a.href=r.source;a.target="_blank";a.rel="noopener noreferrer";}if(!r.notes.length)add(notes,"p","No specific acquisition notes reviewed for this utility preset. Check the current Pokédex and move access.");assess();}
 for(const id of ["buildScope","buildPatch"])$(id).addEventListener("input",reset);select.addEventListener("change",reset);reset();
})();
