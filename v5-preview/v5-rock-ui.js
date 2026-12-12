(function ui(){
 const api=globalThis.V5RockEvidence,$=id=>document.getElementById(id),sample=$("sample"),rows=[];let seq=0;
 const add=(p,t,s)=>{const n=document.createElement(t);n.textContent=s;p.append(n);return n;};
 const entry=(p,title,body)=>{const n=add(p,"div","");n.className="entry";add(n,"strong",title);add(n,"div",body);return n;};
 const report=e=>{$("message").textContent=e.message;};
 for(const region of ["Kanto","Johto","Hoenn","Sinnoh","Unova"])for(const select of [$("region"),sample.elements.namedItem("region")]){const o=add(select,"option",region);o.value=region;}
 function renderFossils(){
 const f=globalThis.V5Fossils,p=$("fossils");p.replaceChildren();
 const link=(n,url)=>{const a=add(n,"a","Source");a.href=url;a.target="_blank";a.rel="noopener noreferrer";};
 for(const x of f.search($("fossilQuery").value)){const n=entry(p,x.item+" → "+x.species,"Origin: "+x.origin+"; farming rates unknown.");link(n,x.source);for(const a of f.acquisition(x.item)){const child=add(n,"div",[a.region,a.area,a.method,a.status].filter(Boolean).join(" · "));link(child,a.source);}}
 }
 $("fossilQuery").addEventListener("input",renderFossils);renderFossils();
 const f=globalThis.V5Fossils;add($("revivals"),"p",f.rule.note);
 for(const r of f.revival(V5Routes)){const n=entry($("revivals"),r.region+" — "+r.area,r.location+" · "+r.status+" · fee, duration and access unknown");const a=add(n,"a","Source");a.href=r.source;a.target="_blank";a.rel="noopener noreferrer";}
 function locations(){
  const p=$("locations");p.replaceChildren();
  for(const r of api.list(V5Routes,$("region").value)){const n=entry(p,r.region+" — "+r.area,(r.canonical?"Area record exists":"Unlinked area")+" · "+(r.reportedRouteCount===null?"Rock count unknown":r.reportedRouteCount+" rocks reported along guide segment")+" · cooldown unknown");const a=add(n,"a","Community source");a.href=r.source;a.target="_blank";a.rel="noopener noreferrer";}
 }
 function context(r){return JSON.stringify([r.region,r.area,r.rockId,r.patch,r.conditions]);}
 function render(){
  const p=$("samples"),s=$("summary");p.replaceChildren();s.replaceChildren();const groups=new Map();
  for(const r of rows){const k=context(r);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);const n=entry(p,r.area+" — "+r.rockId,"More than "+r.lowerExclusive+"s; at most "+r.upperInclusive+"s");const b=add(n,"button","Remove");b.type="button";b.addEventListener("click",()=>{rows.splice(rows.indexOf(r),1);render();});}
  for(const g of groups.values()){try{const r=api.summarize(g),x=g[0];entry(s,x.region+" / "+x.area+" / "+x.rockId,r.interval?"If cooldown is fixed: >"+r.interval.lowerExclusive+"s and ≤"+r.interval.upperInclusive+"s; "+r.samples+" observations. Exact cooldown unknown.":"Inconsistent intervals: investigate variability or recording conditions.");}catch(e){entry(s,"Unresolved observation group",e.message);}}
 }
 $("region").addEventListener("change",locations);locations();
 sample.addEventListener("submit",e=>{e.preventDefault();try{const v=Object.fromEntries(new FormData(sample));v.id="manual-"+(++seq);for(const k of ["brokenAt","lastAbsentAt","firstReadyAt"])v[k]=Number(v[k]);const r=api.sample(v);const group=rows.filter(x=>context(x)===context(r));api.summarize([...group,r]);rows.push(r);render();$("message").textContent="Observation added.";}catch(e){report(e);}});
 $("counts").addEventListener("submit",e=>{e.preventDefault();const p=$("outcomes");p.replaceChildren();try{const v=Object.fromEntries(new FormData($("counts")));for(const k of Object.keys(v))v[k]=Number(v[k]);const r=api.counts(v);for(const [key,label] of [["encounterPerRock","Encounter per rock"],["heldPerEncounter","Target held item per encounter"],["heldPerRock","Target held item per rock"],["directPerRock","Target direct reward per rock"]])entry(p,label,r[key]===null?"Unknown":(r[key]*100).toFixed(2)+"% observed");$("message").textContent="Calculated from supplied counts.";}catch(e){report(e);}});
})();
