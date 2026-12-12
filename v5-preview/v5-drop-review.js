(function reviewUI(){
 const api=globalThis.V5DropEvidence,ledger=globalThis.V5DropLedger.createLedger(),$=id=>document.getElementById(id);
 const index=globalThis.V5DropIndex.create(globalThis.V5DropCatalog.build(V5Routes,api.searchLeads()));
 const form=$("record"),el=name=>form.elements.namedItem(name),regions=["Kanto","Johto","Hoenn","Sinnoh","Unova"];
 const methodLabels={held:"Held item",pickup:"Pokémon Pickup",trainerPickup:"Trainer Pickup",rockDirect:"Direct Rock Smash",rockHeld:"Rock encounter held item",headbutt:"Headbutt",phenomenon:"Phenomenon",raid:"Raid",event:"Event",repeatable:"Repeatable reward",other:"Other confirmed method"};
 function option(select,value,label=value){const o=document.createElement("option");o.value=value;o.textContent=label;select.append(o);}
 for(const region of regions){option($("qregion"),region);option(el("region"),region);}
 for(const method of Object.keys(api.methods))option(el("method"),method,methodLabels[method]);
 function heldFields(){const active=el("kind").value==="sample"&&["held","rockHeld"].includes(el("method").value);$("heldFields").hidden=!active;for(const name of ["heldOutcome","magnetState","denominatorBasis"]){el(name).disabled=!active;el(name).required=active;}const seen=active&&el("heldOutcome").value==="holder-observed";el("itemCount").disabled=el("kind").value!=="sample"||seen;if(seen)el("itemCount").value="";}
 function units(){el("unit").replaceChildren();for(const unit of api.methods[el("method").value])option(el("unit"),unit);for(const name of ["heldOutcome","magnetState","denominatorBasis"])el(name).value="unknown";heldFields();}
 function mode(){const sample=el("kind").value==="sample";$("sampleFields").hidden=!sample;$("sightingFields").hidden=sample;for(const input of $("sampleFields").querySelectorAll("input,select"))input.disabled=!sample;el("circumstance").disabled=sample;el("circumstance").required=!sample;for(const n of ["encounter","boost","patch","conditions","attempts","successes"])el(n).required=sample;heldFields();}
 function add(parent,tag,content){const n=document.createElement(tag);n.textContent=content;parent.append(n);return n;}
 function entry(parent,title,detail){const n=add(parent,"div","");n.className="entry";add(n,"strong",title);add(n,"div",detail);return n;}
 function pct(n){return (n*100).toFixed(2)+"%";}
 function render(){
   const filters={item:$("qitem").value,region:$("qregion").value,area:$("qarea").value,species:$("qspecies").value,method:$("qmethod").value};
   for(const id of ["leads","estimates","history"])$(id).replaceChildren();
   const leads=index.search(filters);
   for(const ref of api.formReferences(filters)){const n=entry($("leads"),ref.species+" — "+ref.item,"Official patch correction · "+ref.patch+" · reference only");add(n,"p",ref.note);const a=add(n,"a","Patch notes");a.href=ref.source;a.target="_blank";a.rel="noopener noreferrer";}
   add($("leads"),"p",leads.length+" listed item-source entries; not confirmed drop probabilities.");
   if(!leads.length)add($("leads"),"p","No matching reference. Availability remains unknown.");
   function filterBy(field,row){for(const k of ["item","region","area","species","method"])$("q"+k).value="";$("q"+field).value=row[field];if(field==="area")$("qregion").value=row.region;render();}
   for(const l of leads.slice(0,60)){
     const n=entry($("leads"),l.item+" — "+l.region+" / "+l.area,[l.method,l.species,l.status,l.cadence].filter(Boolean).join(" · "));
     if(l.reportedRate!==null)add(n,"small","Source-listed pool share "+l.reportedRate+"%; unconditional rate unknown.");
     if(l.note)add(n,"p",l.note);
     if(l.location)add(n,"div",l.location);
     const a=add(n,"a","Source");a.href=l.source;a.target="_blank";a.rel="noopener noreferrer";
     for(const field of ["item","species","area"]){if(!l[field])continue;const b=add(n,"button","More by "+field+" ("+index.related(l,field).length+")");b.type="button";b.addEventListener("click",()=>filterBy(field,l));}
     const q=index.routeQuery(l);if(q){const link=add(n,"a","Open farming planner");link.href="./drop-route-planner.html?"+q;}else add(n,"small",l.node?"Reference only — requires separate availability or exchange review.":"Unlinked area — reference only.");
   }
   if(leads.length>60)add($("leads"),"p","Showing first 60; narrow the filters for more.");
   const matchesContext=r=>(!filters.species||String(r.species||"").toLowerCase().includes(filters.species.toLowerCase()))&&(!filters.method||String(r.method||"").toLowerCase().includes(filters.method.toLowerCase())||String(methodLabels[r.method]||"").toLowerCase().includes(filters.method.toLowerCase()));
   const estimates=ledger.summarize(filters).filter(r=>matchesContext(r.context)),future=Number($("future").value),validFuture=$("future").value!==""&&Number.isSafeInteger(future)&&future>=0&&future<=1000000;
   if(!estimates.length)add($("estimates"),"p","No counted samples match. Rate unknown.");
   for(const r of estimates){const c=r.context,n=entry($("estimates"),c.item+" — "+c.region+" / "+c.area,pct(r.probability)+" observed ("+r.successes+"/"+r.attempts+" "+r.unit+" attempts); 95% interval "+r.interval95.map(pct).join("–"));add(n,"p",[methodLabels[c.method],c.species,c.encounter,c.boost,c.patch,c.conditions,c.heldOutcome,c.magnetState,c.denominatorBasis].filter(Boolean).join(" • "));if(r.itemCount!==null)add(n,"p","Acquired quantity: "+r.itemCount+" · average items per successful attempt: "+(r.itemsPerSuccess===null?"Unknown":r.itemsPerSuccess.toFixed(2)));if(!r.forecastEligible)add(n,"p","Historical observed fraction only; clarify held-item outcome, Magnet state and denominator before projecting.");if(validFuture&&r.forecastEligible){const forecast=api.forecast(r.probability,future);add(n,"div","At "+future+" attempts: "+pct(forecast.chanceAtLeastOne)+" estimated chance of at least one successful attempt.");}}
   const rows=ledger.query(filters).filter(matchesContext);
   if(!rows.length)add($("history"),"p","No matching observations.");
   for(const r of rows){const n=entry($("history"),r.item+" — "+r.region+" / "+r.area,r.date+" • "+(r.kind==="sighting"?"Unclassified sighting: "+r.circumstance:r.successes+"/"+r.attempts+" "+r.unit+" attempts"));const b=add(n,"button","Remove observation");b.type="button";b.addEventListener("click",()=>{ledger.remove(r.id);render();});}
 }
 let sequence=0;const now=new Date();el("date").value=[now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");
 form.addEventListener("submit",e=>{e.preventDefault();const input=Object.fromEntries(new FormData(form));input.id="session-"+(++sequence);try{if(input.kind==="sample")ledger.addSample({...input,attempts:Number(input.attempts),successes:Number(input.successes),itemCount:input.itemCount==null||input.itemCount===""?null:Number(input.itemCount)});else ledger.addSighting(input);$("message").textContent="Observation added to this session.";render();}catch(error){$("message").textContent=error.message;}});
 el("kind").addEventListener("change",mode);el("method").addEventListener("change",units);el("heldOutcome").addEventListener("change",heldFields);el("unit").addEventListener("change",()=>{el("denominatorBasis").value="unknown";});for(const id of ["qitem","qregion","qarea","qspecies","qmethod","future"])$(id).addEventListener("input",render);
 $("clear").addEventListener("click",()=>{if(globalThis.confirm("Clear all observations in this session?")){ledger.clear();$("message").textContent="Session cleared.";render();}});units();mode();render();
 function setupFarm(){
 const form=$("farmForm"),plans=[];let id=0;
 const format=n=>n===null?"Unknown":n.toLocaleString(undefined,{maximumFractionDigits:2});
 function renderPlans(){
   $("farmResults").replaceChildren();
   for(const result of globalThis.V5DropFarm.compare(plans)){
     const plan=plans.find(p=>p.id===result.id),n=entry($("farmResults"),plan.label,"Net/hour: "+format(result.netPerHour)+" Pokéyen");
     add(n,"div","Items/hour: "+format(result.itemsPerHour)+" • total minutes: "+format(result.totalSeconds/60)+" • expected net: "+format(result.net)+" • session cost: "+format(result.cost));
     add(n,"div","Assumed chance: "+(plan.probability===null?"Unknown":format(plan.probability*100)+"%")+" • attempts: "+plan.attempts);
     const button=add(n,"button","Remove plan");button.type="button";button.addEventListener("click",()=>{plans.splice(plans.findIndex(p=>p.id===result.id),1);renderPlans();});
   }
 }
 form.addEventListener("submit",e=>{e.preventDefault();try{
   if(plans.length>=30)throw Error("Remove a plan before adding another (30 maximum)");
   const raw=Object.fromEntries(new FormData(form)),plan={id:++id,label:raw.label.trim()};
   if(!plan.label)throw Error("Enter a plan name");
   for(const key of Object.keys(raw)){if(key==="label")continue;plan[key]=raw[key]===""?null:Number(raw[key]);}
   if(plan.probability!==null)plan.probability/=100;plan.saleFeeRate/=100;
   globalThis.V5DropFarm.scenario(plan);plans.push(plan);renderPlans();$("farmMessage").textContent="Plan added for this session.";
 }catch(error){$("farmMessage").textContent=error.message;}});
 };
 setupFarm();
})();
