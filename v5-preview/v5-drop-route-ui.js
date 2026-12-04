(function ui(){
 const $=id=>document.getElementById(id),route=globalThis.V5DropRoute,bridge=globalThis.V5DropRouteBridge;
 const siteForm=$("siteForm"),timingForm=$("timingForm"),settings=$("settings");
 let graph,sites=[],timings=new Map(),centers=[],seq=0;
 const add=(p,t,s)=>{const n=document.createElement(t);n.textContent=s;p.append(n);return n;};
 const options=(select,rows)=>{select.replaceChildren();for(const [value,label] of rows){const o=add(select,"option",label);o.value=value;}};
 const label=id=>{const n=graph.nodes.find(x=>x.id===id);return n?n.area:"Unknown area";};
 const edgeLabel=e=>label(e.from)+" → "+label(e.to)+" ("+e.direction+")";
 const values=f=>Object.fromEntries(new FormData(f));
 const number=x=>x===""||x===undefined?null:Number(x);
 const fmt=x=>x===null?"Unknown":x.toLocaleString(undefined,{maximumFractionDigits:2});
 const error=e=>{$("message").textContent=e.message;};
 const invalidate=()=>{$("result").replaceChildren();$("diagnostics").replaceChildren();};
 const unlocked=()=>[...$("gates").querySelectorAll("input:checked")].map(n=>n.value);
 function line(p,title,detail,onRemove){const n=add(p,"div","");n.className="entry";add(n,"strong",title);add(n,"div",detail);if(onRemove){const b=add(n,"button","Remove");b.type="button";b.addEventListener("click",onRemove);}return n;}
 function lists(){
  for(const id of ["sites","timings","centers"])$(id).replaceChildren();
  for(const s of sites)line($("sites"),label(s.node)+" — "+s.label,s.attempts+" attempts · readiness "+fmt(s.readyAfter)+"s · cooldown "+fmt(s.cooldown)+"s",()=>{sites=sites.filter(x=>x.id!==s.id);lists();invalidate();});
  for(const [key,t] of timings){const e=graph.edges.find(e=>route.edgeKey(e)===key);line($("timings"),edgeLabel(e),t.seconds+" seconds · "+t.cost+" Pokéyen",()=>{timings.delete(key);lists();invalidate();});}
  for(const c of centers)line($("centers"),label(c.node),c.seconds+" seconds",()=>{centers=centers.filter(x=>x.node!==c.node);lists();invalidate();});
 }
 function setRegion(){
  graph=bridge.regional(V5Routes,$("region").value);sites=[];timings=new Map();centers=[];
  const rows=graph.sites.map(n=>[n.id,n.area]);for(const s of [$("start"),siteForm.elements.namedItem("node"),$("centerNode")])options(s,rows);
  options(timingForm.elements.namedItem("edge"),graph.edges.map(e=>[route.edgeKey(e),edgeLabel(e)]));
  $("gates").replaceChildren();for(const req of [...new Set(graph.edges.flatMap(e=>e.requires))].sort()){const l=add($("gates"),"label","");l.className="check";const c=add(l,"input","");c.type="checkbox";c.value=req;add(l,"span",req+" confirmed");}
  $("coverage").textContent=graph.sites.length+" reference areas; "+graph.edges.length+" listed directed connections. Coverage is not proof of accessibility.";
  lists();invalidate();$("message").textContent="";
 }
 options($("region"),["Kanto","Johto","Hoenn","Sinnoh","Unova"].map(x=>[x,x]));$("region").value="Unova";setRegion();
 $("region").addEventListener("change",()=>{if((sites.length||timings.size||centers.length)&&!confirm("Changing region clears this session's route inputs. Continue?")){$("region").value=graph.sites[0].region;return;}setRegion();});
 for(const id of ["start","item","gates","settings"])$(id).addEventListener("input",invalidate);
 siteForm.addEventListener("submit",e=>{e.preventDefault();try{const v=values(siteForm);if(sites.length>=6)throw Error("Choose at most six sites");if(!v.label.trim()||sites.some(s=>s.node===v.node&&s.label.toLowerCase()===v.label.trim().toLowerCase()))throw Error("Use distinct resource labels for each site");const row={id:"site-"+(++seq),node:v.node,label:v.label.trim()};for(const k of ["attempts","secondsPerAttempt","readyAfter","cooldown","probability","itemsPerSuccess","supplyCost","healUnits"])row[k]=number(v[k]);if(row.probability!==null)row.probability/=100;sites.push(row);lists();invalidate();$("message").textContent="Location added.";}catch(e){error(e);}});
 timingForm.addEventListener("submit",e=>{e.preventDefault();try{const v=values(timingForm),seconds=number(v.seconds),cost=number(v.cost);if(!graph.edges.some(x=>route.edgeKey(x)===v.edge)||seconds===null||seconds<=0||cost===null||cost<0)throw Error("Enter a valid direction, duration and cost");timings.set(v.edge,{key:v.edge,seconds,cost});lists();invalidate();$("message").textContent="Timing saved.";}catch(e){error(e);}});
 $("diagnose").addEventListener("click",()=>{try{$("diagnostics").replaceChildren();const rows=bridge.diagnostics(graph,$("start").value,[...new Set(sites.map(s=>s.node))],[...timings.values()],unlocked());if(!rows.length)add($("diagnostics"),"p","Add farming locations first.");for(const r of rows){const n=line($("diagnostics"),label(r.to),r.status==="timed"?"Timed path available from start":r.status==="missing-timing"?"Listed path missing timing":r.status==="gated"?"Listed path requires access confirmation":"No listed path found");if(r.missing.length)add(n,"p",r.missing.join(", "));for(const t of r.untimed){const b=add(n,"button","Time "+edgeLabel(t));b.addEventListener("click",()=>{timingForm.elements.namedItem("edge").value=t.key;timingForm.elements.namedItem("seconds").focus();});}}}catch(e){error(e);}});
 const mode=()=>{const v=settings.elements.namedItem("mode").value;$("itemHeal").hidden=v!=="items";$("centerHeal").hidden=v!=="center";};
 settings.elements.namedItem("mode").addEventListener("change",mode);mode();
 $("addCenter").addEventListener("click",()=>{try{const node=$("centerNode").value,seconds=number($("centerSeconds").value);if(seconds===null||!Number.isFinite(seconds)||seconds<0)throw Error("Enter measured healing seconds");centers=centers.filter(c=>c.node!==node);centers.push({node,seconds,reviewed:true});lists();invalidate();}catch(e){error(e);}});
 settings.addEventListener("submit",e=>{e.preventDefault();try{const v=values(settings);if(!$("item").value.trim())throw Error("Enter a target item");const input={graph,timings:[...timings.values()],unlocked:unlocked(),start:$("start").value,sites,cycles:number(v.cycles),healing:{mode:v.mode,capacity:number(v.capacity),initial:number(v.initial),seconds:number(v.seconds),cost:number(v.cost),centers},unitPrice:number(v.unitPrice),saleFeeRate:number(v.saleFeeRate)/100,returnToStart:v.returnToStart==="on"};const r=route.optimize(input);$("result").replaceChildren();$("message").textContent=r.feasible+" / "+r.tried+" orders feasible under supplied assumptions.";if(!r.best){for(const [reason,n] of Object.entries(r.failures))add($("result"),"p",reason+" ("+n+" orders)");return;}const b=r.best;add($("result"),"h3","Best evaluated order — "+$("item").value.trim());add($("result"),"p",r.objective+" · "+fmt(b.totalSeconds/60)+" min · "+fmt(b.itemsPerHour)+" items/hr · "+fmt(b.netPerHour)+" Pokéyen/hr · cost "+fmt(b.cost));add($("result"),"small",r.scope+". User-supplied measurements; no live tracking.");for(const s of b.steps){const detail=s.kind==="travel"?label(s.from)+" → "+label(s.to):s.site?sites.find(x=>x.id===s.site).label:label(s.node);line($("result"),s.kind+" — "+detail,fmt(s.start/60)+"–"+fmt(s.end/60)+" min");}}catch(e){$("result").replaceChildren();error(e);}});
})();
