/* Local-only image/appearance pack; never exposed to atlas routing or game client. */
(function(root){
'use strict';
const LIMIT=24*1024*1024,fail=s=>{throw Error(s)},str=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n,int=(x,min,max)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function validate(raw,routeIds,digest,decode){
 if(raw?.schemaVersion!==1||raw.status!=='private-appearance-only'||!Array.isArray(raw.panels)||!int(raw.panels.length,1,120)||!(routeIds instanceof Set))fail('Invalid private map package');
 const ids=new Set(),hashes=new Set(),panels=[];let bytesTotal=0,pointTotal=0;
 for(const p of raw.panels){
  if(!p||!str(p.id,100)||ids.has(p.id)||!routeIds.has(p.areaId)||!str(p.section,200)||!int(p.width,1,4096)||!int(p.height,1,4096)||p.width*p.height>8000000||!['image/png','image/jpeg'].includes(p.mime)||typeof p.sha256!=='string'||!(/^[a-f0-9]{64}$/).test(p.sha256)||hashes.has(p.sha256)||p.routingEnabled!==false||p.collisionReviewed!==false||p.distributionApproved!==false||!str(p.imageBase64,8*1024*1024))fail('Invalid or duplicate private map section');
  const bytes=Uint8Array.from(atob(p.imageBase64),c=>c.charCodeAt(0));bytesTotal+=bytes.length;
  if(!bytes.length||bytesTotal>LIMIT||p.mime==='image/png'&&[137,80,78,71,13,10,26,10].some((x,i)=>bytes[i]!==x)||p.mime==='image/jpeg'&&(bytes[0]!==255||bytes[1]!==216))fail('Invalid source image bytes');
  if(await digest(bytes)!==p.sha256)fail('Source image checksum mismatch');
  const size=await decode(bytes,p.mime);if(size[0]!==p.width||size[1]!==p.height)fail('Source image dimensions differ');
  if(!Array.isArray(p.polygons)||p.polygons.length>500)fail('Invalid appearance outlines');
  const polyIds=new Set(),polygons=p.polygons.map(q=>{
   if(!q||!str(q.id,100)||polyIds.has(q.id)||!str(q.kind,100)||!str(q.label,200)||!Array.isArray(q.points)||!int(q.points.length,3,200)||!q.points.every(v=>Array.isArray(v)&&v.length===2&&Number.isFinite(v[0])&&Number.isFinite(v[1])&&v[0]>=0&&v[0]<=p.width&&v[1]>=0&&v[1]<=p.height)||new Set(q.points.map(v=>v.join(','))).size<3)fail('Invalid outline bounds or identity');
   pointTotal+=q.points.length;if(pointTotal>100000)fail('Appearance capacity exceeded');polyIds.add(q.id);return {id:q.id,kind:q.kind,label:q.label,points:q.points.map(v=>v.slice())};
  });
  ids.add(p.id);hashes.add(p.sha256);panels.push({id:p.id,areaId:p.areaId,section:p.section,width:p.width,height:p.height,mime:p.mime,sha256:p.sha256,imageBase64:p.imageBase64,polygons,routingEnabled:false});
 }
 return {panels,routingEnabled:false};
}
const areaPanels=(data,id)=>(data?.panels||[]).filter(p=>p.areaId===id);
function markup(data,id,prefs={}){
 const rows=areaPanels(data,id);if(!rows.length)return '';
 const p=rows.find(x=>x.id===prefs.section)||rows[0],show=prefs.outlines===true;
 const color=k=>/water|ice/.test(k)?'#38bdf8':/ground|grass|dry|path|paved|soil/.test(k)?'#34d399':/transition|stair|switch|bridge/.test(k)?'#fbbf24':'#fb7185';
 const svg=p.polygons.map(q=>'<polygon points="'+q.points.map(v=>v.join(',')).join(' ')+'" fill="'+color(q.kind)+'" fill-opacity=".18" stroke="'+color(q.kind)+'" stroke-width="1.2" vector-effect="non-scaling-stroke"><title>'+esc(q.label)+'</title></polygon>').join('');
 return '<section data-private-map-pack-view><h3>Private map reconstruction</h3><label>Floor or section <select data-private-pack-section>'+rows.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===p.id?' selected':'')+'>'+esc(x.section)+'</option>').join('')+'</select></label><label class="check"><input type="checkbox" data-private-pack-outlines '+(show?'checked':'')+'>Show appearance outlines</label><div style="position:relative;width:100%;line-height:0"><img alt="'+esc(p.section)+'" src="data:'+p.mime+';base64,'+p.imageBase64+'" style="display:block;width:100%;height:auto;image-rendering:pixelated"><svg aria-hidden="true" viewBox="0 0 '+p.width+' '+p.height+'" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;'+(show?'':'display:none')+'">'+svg+'</svg></div><p><small>'+p.width+' × '+p.height+' native pixels · '+p.polygons.length+' appearance outlines · checksum checked. Partial reference imagery; no verified movement, collision or complete floor implied.</small></p></section>';
}
const api={LIMIT,validate,areaPanels,markup};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5PrivateMapPack=api;
})(globalThis);
