(function ui(){
 const $=id=>document.getElementById(id),api=globalThis.V5BuildPlanning,requirements=[],lines=[];
 const add=(p,t,s)=>{const n=document.createElement(t);n.textContent=s;p.append(n);return n;};
 const values=f=>Object.fromEntries(new FormData(f)),number=x=>x===""||x===undefined?null:Number(x),fmt=x=>x===null?"Unknown":x.toLocaleString(undefined,{maximumFractionDigits:2});
 const show=(id,items)=>{const p=$(id);p.replaceChildren();for(const s of items)add(p,"p",s);};
 function draw(id,rows,label,result){const p=$(id);p.replaceChildren();rows.forEach((r,i)=>{const row=add(p,"div",label(r));row.className="entry";const b=add(row,"button","Remove");b.type="button";b.addEventListener("click",()=>{rows.splice(i,1);draw(id,rows,label,result);if(id==="requirements")$("patchReviewed").checked=false;else if(id==="costs")invalidateCost();});});$(result).replaceChildren();}
 function reqs(){draw("requirements",requirements,r=>r.kind+" · "+r.name+" · "+r.outcome+(r.learned?" · learned":"")+(r.reviewed?" · reviewed":""),"evolutionResult");}
 function invalidateCost(){ $("payback").elements.namedItem("comparable").checked=false;$("costResult").replaceChildren();}
 function costs(){invalidateCost();draw("costs",lines,r=>r.label+" · "+r.state+" · "+r.quantity+" × "+fmt(r.unitCost)+" "+r.currency,"costResult");}
 function hazards(){
  const p=$("knownHazards");p.replaceChildren();
  for(const r of api.knownHazards($("from").value,$("to").value)){
   const d=add(p,"div","");d.className="entry";
   const heading=add(d,"strong","If your build requires "+r.requiredName+": MUST CANCEL "+(r.kind==="move-before-evolution"?"until learned":"to retain this ability"));heading.className="warn";
   add(d,"p",r.note);
   const a=add(d,"a","Reference");a.href=r.source;a.target="_blank";a.rel="noopener noreferrer";
  }
 }
 for(const id of ["from","to"])$(id).addEventListener("input",()=>{requirements.length=0;$("requirement").reset();reqs();hazards();$("patchReviewed").checked=false;});
 $("requirement").addEventListener("input",()=>{$("patchReviewed").checked=false;$("evolutionResult").replaceChildren();});
 $("requirement").addEventListener("change",()=>{$("patchReviewed").checked=false;$("evolutionResult").replaceChildren();});
 $("clearRequirement").addEventListener("click",()=>{$("requirement").reset();$("patchReviewed").checked=false;$("evolutionResult").replaceChildren();});
 $("patchReviewed").addEventListener("change",()=>{$("evolutionResult").replaceChildren();});
 $("requirement").addEventListener("submit",e=>{e.preventDefault();try{const v=values(e.currentTarget);if(v.kind==="ability"&&(v.outcome==="learn-before"||v.learned==="on"))throw Error("Abilities cannot be learned as moves; choose a valid ability outcome.");if(!v.name.trim()||requirements.length>=12||requirements.some(r=>r.kind===v.kind&&r.name.trim().toLowerCase()===v.name.trim().toLowerCase()))throw Error("Enter a distinct requirement (maximum 12)");requirements.push({...v,learned:v.learned==="on",reviewed:v.reviewed==="on"});$("patchReviewed").checked=false;reqs();e.currentTarget.reset();}catch(err){show("evolutionResult",[err.message]);}});
 $("assess").addEventListener("click",()=>{try{if(api.hasPendingRequirement(values($("requirement"))))throw Error("Add or clear the unfinished requirement before checking evolution.");const r=api.evolution({from:$("from").value,to:$("to").value,requirements,patchReviewed:$("patchReviewed").checked});const p=$("evolutionResult");p.replaceChildren();const title=add(p,"strong",r.status==="must-cancel"?"MUST CANCEL EVOLUTION":r.status==="hold-for-review"?"HOLD EVOLUTION FOR REVIEW":"Manually cleared for listed requirements");if(r.status!=="manually-cleared")title.className="warn";for(const row of r.checks){const d=add(p,"div",row.name+" — "+row.reason);if(row.source){const a=add(d,"a"," Reference");a.href=row.source;a.target="_blank";a.rel="noopener noreferrer";}}}catch(err){show("evolutionResult",[err.message]);}});
 $("costLine").addEventListener("input",invalidateCost);
 $("clearCost").addEventListener("click",()=>{$("costLine").reset();invalidateCost();});
 $("payback").addEventListener("input",e=>{if(e.target.name!=="comparable")invalidateCost();});
 $("costLine").addEventListener("submit",e=>{e.preventDefault();try{const v=values(e.currentTarget),row={...v,quantity:number(v.quantity),unitCost:number(v.unitCost)};api.costs({lines:[...lines,row],baselineNetPerHour:null,upgradedNetPerHour:null,preparationHours:null});lines.push(row);costs();e.currentTarget.reset();}catch(err){show("costResult",[err.message]);}});
 $("payback").addEventListener("input",()=>{$("costResult").replaceChildren();});
 $("payback").addEventListener("submit",e=>{e.preventDefault();try{if(api.hasPendingCost(values($("costLine"))))throw Error("Add or clear the unfinished cost before calculating.");const v=values(e.currentTarget),r=api.costs({lines,baselineNetPerHour:number(v.baselineNetPerHour),upgradedNetPerHour:number(v.upgradedNetPerHour),preparationHours:number(v.preparationHours),comparable:v.comparable==="on"});show("costResult",["Remaining Pokéyen: "+fmt(r.remainingCash)+" (known subtotal "+fmt(r.knownCash)+")","Remaining BP: "+fmt(r.remainingBP)+" (known subtotal "+fmt(r.knownBP)+")","Additional net/hour: "+fmt(r.incrementalNetPerHour),"Cash-only payback hours: "+fmt(r.cashPaybackHours),"Payback farming hours including lost baseline income during preparation: "+fmt(r.totalPaybackHours),r.bpExcludedFromPayback?"BP requirements are excluded from cash payback.":"No remaining BP costs entered.",r.scope]);}catch(err){show("costResult",[err.message]);}});
})();
