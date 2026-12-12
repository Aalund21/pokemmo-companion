(function(){
 const api=globalThis.V5FossilRevivalEvidence,form=document.getElementById("fossilReference"),result=document.getElementById("fossilResult");
 const add=(p,tag,text)=>{const n=document.createElement(tag);n.textContent=text;p.append(n);return n;};
 for(const row of [...api.stations,api.unresolved]){const option=add(form.elements.namedItem("station"),"option",row.region+" — "+row.area+(row.location?" / "+row.location:" (station unconfirmed)"));option.value=row.routeId;}
 form.addEventListener("input",()=>result.replaceChildren());
 form.addEventListener("submit",e=>{e.preventDefault();result.replaceChildren();const d=new FormData(form),r=api.check(d.get("fossil"),d.get("station"),V5Routes);
 if(r.compatible===true){add(result,"strong","Source-listed compatible — check access");add(result,"p",r.station.region+" / "+r.station.area+" / "+r.station.location);add(result,"p","Revival fee, time and resulting level remain unverified. Confirm access and inventory in game.");const a=add(result,"a","Station reference");a.href=r.station.source;a.target="_blank";a.rel="noopener noreferrer";}
 else add(result,"p",r.status==="station-not-confirmed"?"No local revival station confirmed for this acquisition area.":r.status==="unknown-fossil"?"Choose a recognized fossil.":"Station identity or compatibility needs reference review.");
 add(result,"p","No travel route, revival completion or inventory change is recorded.");});
})();
