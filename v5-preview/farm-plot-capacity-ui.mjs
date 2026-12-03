import { farmPlotCapacityReference } from './farm-plot-capacity-reference.mjs';
export function renderPlotCapacity(panel,reference,doc){
 const el=(tag,content)=>{const n=doc.createElement(tag);if(content!==undefined)n.textContent=content;return n;};
 panel.replaceChildren(el("h2","Regional plot capacity (reference)"),el("p",`${reference.workingReportedTotal} reported plots; alternative source: ${reference.alternativeReportedTotal}. Exact current total is unverified.`));
 const line=(label,value)=>{const row=el("div");row.className="row";row.append(el("span",label),el("strong",value));panel.append(row);};
 for(const r of reference.regions){
   line(r.region,r.working===null?"Not established":`${r.working} reported${r.working!==r.alternative?` · alternative ${r.alternative}`:""}`);
   for(const l of r.locations)line("↳ "+l.location,`${l.working} reported${l.working!==l.alternative?` · alternative ${l.alternative}`:""}`);
 }
 panel.append(el("p","Reference capacity is not available stock. Confirm unlocked, empty plots and actual locations before planning. No automatic registration."));
 const details=el("details");details.append(el("summary","Sources and discrepancies"));
 for(const note of reference.notes)details.append(el("p",note));
 for(const s of Object.values(reference.sources)){
   const p=el("p");if(s.url){const a=el("a",s.label);a.href=s.url;a.target="_blank";a.rel="noopener noreferrer";p.append(a);}else p.textContent=s.label+" · "+s.path;details.append(p);
 }
 panel.append(details);
}
if(typeof document!=='undefined'){const panel=document.getElementById('regional-capacity');if(panel)renderPlotCapacity(panel,farmPlotCapacityReference(),document);}
