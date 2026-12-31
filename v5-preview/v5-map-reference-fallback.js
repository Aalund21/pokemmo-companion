/* No-import fallback: bundled source-listed areas and directional sketches.
 * Never represents native terrain, a floor match, or verified walking paths. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;else root.V5MapReferenceFallback=api;
})(globalThis,function(){
 'use strict';
 const starters=Object.freeze({Kanto:'Pallet Town',Johto:'New Bark Town',Hoenn:'Littleroot Town',Sinnoh:'Twinleaf Town'});
 const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const normalize=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').trim().toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 function directory(routes,region){
  if(!Object.hasOwn(starters,region)||!Array.isArray(routes))return [];
  return routes.filter(r=>r?.region===region&&typeof r.id==='string'&&typeof r.name==='string').sort((a,b)=>a.name.localeCompare(b.name,'en',{numeric:true})||a.id.localeCompare(b.id));
 }
 function exactArea(rows,name){
  const key=normalize(name);if(!key)return null;
  const found=rows.filter(r=>normalize(r.name)===key);return found.length===1?found[0]:null;
 }
 function connections(rows,area){
  return (Array.isArray(area?.connections)?area.connections:[]).flatMap(c=>{
   if(c?.referenceOnly===true){
    // The standalone offline map has no route-graph runtime. Validate the exact
    // canonical reference locally, never treating it as an exit or access gate.
    const target=exactArea(rows,c.name);
    if(!target||target.referenceOnly||target.name!==c.name||target.id===area.id||target.id!==c.referenceTargetId||target.region!==area.region||(c.region&&c.region!==area.region)||rows.filter(r=>r.id===target.id).length!==1)return [];
    return [{id:target.id,name:target.name,direction:'Area context only',requires:null}];
   }
   const to=exactArea(rows,c?.name);if(!to||to.id===area.id)return [];
   return [{id:to.id,name:to.name,direction:typeof c.direction==='string'?c.direction:'',requires:Array.isArray(c.requires)?c.requires.filter(v=>typeof v==='string'):null}];
  });
 }
 function mount({host,region,routes,sketch,requested,onBack,onRetry,onOptions}){
  const rows=directory(routes,region);
  if(!rows.length||!sketch||typeof sketch.create!=='function')throw Error('Bundled regional references unavailable');
  const renderer=sketch.create(escape),doc=host.ownerDocument;
  const el=(tag,text,parent)=>{const n=doc.createElement(tag);if(text)n.textContent=text;parent.append(n);return n};
  const panel=doc.createElement('section');panel.dataset.referenceFallback=region;
  const controls=el('div','',panel);controls.className='file';
  function button(label,fn,parent=controls){const b=el('button',label,parent);b.type='button';b.onclick=fn;return b}
  button('↑ World map',onBack);button('Retry native map',()=>onRetry(area?.name||requested||null));
  const title=el('h2',region+' · Reference map',panel);
  const notice=el('p','Native map unavailable. These bundled references are not terrain, exact floors, or verified walking paths.',panel);notice.className='muted';
  const picker=el('select','',panel);picker.setAttribute('aria-label','Choose reference area');picker.style.cssText='max-width:100%;width:100%;padding:8px;font:inherit';
  const blank=el('option','Choose an area',picker);blank.value='';blank.disabled=true;
  for(const r of rows){const o=el('option',r.name,picker);o.value=r.id}
  const body=el('div','',panel),links=el('details','',panel);links.hidden=true;
  el('summary','Source-listed connections',links);const linkBody=el('div','',links);linkBody.className='file';
  button('Offline map options',onOptions,panel);
  let area=null,selected=null,landmarks=true,viewport=null;
  function draw(){
   body.replaceChildren();linkBody.replaceChildren();links.hidden=true;
   if(!area){
    title.textContent=region+' · Reference map';
    el('p',requested?'No exact bundled area matches '+requested+'. Choose an area above.':'Choose an area above.',body);return;
   }
   title.textContent=area.name+' · Reference map';
   const views=renderer.starterViews(area.id,area);
   if(views.length)body.innerHTML=renderer.starterRender(area.id,{selected,landmarks,starterViewport:viewport},area);
   else el('p','No bundled sketch for this area. Native terrain and locations remain unavailable.',body);
   const edges=connections(rows,area);links.hidden=!edges.length;
   if(edges.length){
    el('p','Area references only. Current access and traversal are unverified.',linkBody);
    for(const edge of edges){
     const label=edge.name+(edge.direction?' · '+edge.direction:'')+(edge.requires?.length?' · '+edge.requires.join(', '):'');
     button(label,()=>choose(edge.id),linkBody);
    }
   }
  }
  function choose(id){
   const next=rows.find(r=>r.id===id);if(!next)return;
   area=next;picker.value=id;selected=null;landmarks=true;viewport=null;links.open=false;draw();
  }
  picker.onchange=()=>choose(picker.value);
  body.addEventListener('click',e=>{
   const target=e.target.closest('[data-builtin-room],[data-starter-map-select],[data-builtin-layer],[data-starter-viewport]');
   if(!target||!area)return;
   const views=renderer.starterViews(area.id,area);
   const match=views.find(v=>v.id===(target.dataset.builtinRoom||target.dataset.starterMapSelect));
   if(match){selected=match.id;draw();return}
   if(target.dataset.builtinLayer==='landmarks'){landmarks=!landmarks;draw();return}
   const action=target.dataset.starterViewport;
   if(action==='center')viewport=renderer.starterViewportCenter(viewport,views.find(v=>v.id===selected)||views[0]);
   else if(['out','in','reset','left','right','up','down'].includes(action))viewport=renderer.starterViewport(viewport,action);
   else return;
   draw();
  });
  host.replaceChildren(panel);
  const initial=exactArea(rows,requested||starters[region]);
  if(initial)choose(initial.id);else{picker.value='';draw()}
  return {panel};
 }
 return {directory,exactArea,connections,mount};
});
