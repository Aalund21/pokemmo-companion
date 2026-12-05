/* Map coverage derived from the existing route catalog; no duplicate records. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5MapReferenceCoverage=api})(globalThis,function(){
'use strict';
const esc=v=>String(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const validUrl=x=>typeof x==='string'&&/^https:\/\/[^\s/]+(?:\/[^\s]*)?$/.test(x)&&!/[<>"]/.test(x);
function describe(r,built=false){
 const links=[];
 if(validUrl(r.map?.url))links.push({url:r.map.url,label:r.map.url===r.source?.url?'Existing area/map reference':'Existing map reference',kind:r.map.url===r.source?.url?'area-page':'map-link'});
 if(validUrl(r.source?.url)&&!links.some(x=>x.url===r.source.url))links.push({url:r.source.url,label:'Area information source',kind:'area-page'});
 if(validUrl(r.source?.revision)&&!links.some(x=>x.url===r.source.revision))links.push({url:r.source.revision,label:'Recorded source revision',kind:'revision'});
 return {id:r.id,region:r.region,name:r.name,links,hasMapLink:validUrl(r.map?.url),built:built===true,gameplay:!!r.gameplayEvidence,sourcePanelCount:Array.isArray(r.visualMapEvidence?.panelDetails)?r.visualMapEvidence.panelDetails.length:0,visualEvidence:!!r.visualMapEvidence,hasCoordinateRecord:r.map?.coordinates!=null,geometryStatus:r.map?.status||'not-recorded',reviewedRouting:false};
}
function inventory(routes,isBuilt=()=>false){
 const ids=new Set(),rows=[],regions=Object.create(null);
 for(const r of routes){
  if(!r?.id||!r.region||ids.has(r.id))throw Error('Invalid or duplicate route ID');
  ids.add(r.id);const row=describe(r,isBuilt(r));rows.push(row);
  const g=regions[r.region]??={areas:0,mapLinks:0,built:0,gameplay:0,coordinateRecords:0,visualEvidence:0,sourcePanels:0};
  g.areas++;g.mapLinks+=Number(row.hasMapLink);g.built+=Number(row.built);g.gameplay+=Number(row.gameplay);g.coordinateRecords+=Number(row.hasCoordinateRecord);g.visualEvidence+=Number(row.visualEvidence);g.sourcePanels+=row.sourcePanelCount;
 }
 return {rows,regions};
}
function render(r,inv){
 const row=inv.rows.find(x=>x.id===r.id);if(!row)return '';
 const g=inv.regions[row.region],pending=inv.rows.filter(x=>x.region===row.region&&!x.built&&x.hasMapLink).sort((a,b)=>Number(b.visualEvidence)-Number(a.visualEvidence));
 const links=row.links.map(x=>'<a href="'+esc(x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.label)+'</a>').join(' · ');
 return '<details data-map-reference-coverage><summary>Existing reference coverage · '+esc(row.region)+'</summary><p>'+g.mapLinks+' / '+g.areas+' existing area map links · '+g.built+' built-in evidence views · '+g.coordinateRecords+' catalog coordinate records · '+g.visualEvidence+' areas with existing visual evidence ('+g.sourcePanels+' recorded panels).</p><p><b>'+esc(row.name)+'</b> · '+(row.built?'Built-in evidence view available':row.hasMapLink?'Existing source link; detailed image not yet assessed':'No map link recorded')+'</p><p>'+links+'</p><p>Reuse the existing area ID, NPCs, items and connections. A source link does not certify image coverage or collision. Local imported atlas geometry is not counted here.</p>'+(pending.length?'<details><summary>Reuse existing visual evidence first ('+pending.length+')</summary><ul>'+pending.map(x=>'<li>'+esc(x.name)+(x.visualEvidence?' · Previously reviewed visual evidence ('+x.sourcePanelCount+' panels)':' · Source link only')+' · <a href="'+esc(x.links[0].url)+'" target="_blank" rel="noopener noreferrer">Existing reference</a></li>').join('')+'</ul></details>':'')+'</details>';
}
return {describe,inventory,render};
});
