/* Selective map preview. Data stays in the authenticated beta; no upload or game access. */
(function(root){
 'use strict';
 const prefix='/api/incremental-map/v1',codes=Object.freeze({Kanto:'BPRE',Hoenn:'BPEE',Johto:'IPKE',Sinnoh:'CPUE'});
 const dict=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),own=(x,k)=>dict(x)&&Object.hasOwn(x,k);
 const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id);
 const validRelease=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
 const imageUrl=v=>typeof v==='string'&&/^data:image\/(?:png|webp|jpeg);base64,[A-Za-z0-9+/]+={0,2}$/.test(v);
 class MapError extends Error{constructor(status,message){super(message);this.status=status}}
 async function readJson(response,max=8*1048576){
  if(!response.ok){await response.body?.cancel().catch(()=>{});throw new MapError(response.status,'Map request unavailable ('+response.status+')')}
  if(!/^application\/json(?:;|$)/i.test(response.headers.get('content-type')||'')||!response.body){await response.body?.cancel().catch(()=>{});throw Error('Unexpected map response')}
  const reader=response.body.getReader(),parts=[];let size=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>max)throw Error('Map response too large');parts.push(value)}
   const bytes=new Uint8Array(size);let i=0;for(const part of parts){bytes.set(part,i);i+=part.length}return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
  }finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
 }
 function createClient(fetcher){
  const request=async(path,signal)=>readJson(await fetcher(prefix+path,{credentials:'same-origin',redirect:'error',cache:'no-cache',signal}));
  return {
   async release(signal){const x=await request('/release',signal);if(x?.schema!==1||!validRelease(x.release)||!Array.isArray(x.regions)||!Object.values(codes).every(c=>x.regions.includes(c)))throw Error('Invalid map release');return x.release},
   async directory(region,release,signal){if(!Object.values(codes).includes(region)||!validRelease(release))throw Error('Invalid region or release');const x=await request('/regions/'+region+'?release='+release,signal);if(x?.schema!==1||x.region!==region||x.release!==release||!dict(x.payload?.names)||!dict(x.payload?.groups))throw Error('Map directory identity mismatch');return x.payload},
   async tiles(region,component,ids,release,signal){
    if(!Object.values(codes).includes(region)||!Number.isSafeInteger(component)||component<0||component>999||!validRelease(release)||!Array.isArray(ids)||ids.length<1||ids.length>12||new Set(ids).size!==ids.length||!ids.every(validRelease))throw Error('Invalid tile request');
    const x=await request('/regions/'+region+'/overview/'+component+'/tiles?release='+release+'&ids='+ids.join(','),signal),images=x?.payload?.images;
    if(x?.schema!==1||x.region!==region||x.release!==release||x.component!==component||x.payload.component!==component||!dict(images)||Object.keys(images).length!==ids.length||!ids.every(id=>own(images,id)&&imageUrl(images[id])))throw Error('Map tile identity mismatch');
    return images;
   },
   async section(region,id,release,signal){if(!Object.values(codes).includes(region)||!validId(id)||!validRelease(release))throw Error('Invalid section or release');const x=await request('/regions/'+region+'/sections/'+id+'?release='+release,signal),p=x?.payload;if(x?.schema!==1||x.region!==region||x.release!==release||x.sectionId!==id||p?.region!==region||p.sectionId!==id||!dict(p.section)||!Array.isArray(p.section.cells)||!dict(p.images))throw Error('Map section identity mismatch');return p}
  };
 }
 // A single bounded poll at a time. Keep the current view until a complete new
 // directory is verified; never combine tiles/sections from different releases.
 function watchRelease({client,region,release,onChange,visible=()=>true,pollMs=30000}){
  let current=release,closed=false,pending=null,controller=null,lastCheck=0;
  function refresh(){
   if(closed||!visible())return Promise.resolve(false);
   if(pending)return pending;
   // Deduplicate failed/stale requests as well as periodic polling.
   if(lastCheck&&Date.now()-lastCheck<1000)return Promise.resolve(false);
   lastCheck=Date.now();controller=new AbortController();
   const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(15000)]);
   pending=(async()=>{
    try{
     const next=await client.release(signal);if(closed||signal.aborted||next===current)return false;
     const directory=await client.directory(region,next,signal);if(closed||signal.aborted)return false;
     onChange(next,directory);current=next;return true;
    }catch{return false}
    finally{pending=null;controller=null}
   })();
   return pending;
  }
  const timer=pollMs>0?setInterval(()=>void refresh(),pollMs):null;
  return {refresh,dispose(){closed=true;if(timer!==null)clearInterval(timer);controller?.abort()}};
 }
 function mount(options){
  const {host,regionName,release,directory,client,onBack,onLegacy}=options,doc=host.ownerDocument;
  let active,watcher,closed=false;
  const onVisibility=()=>{if(!doc.hidden)void watcher.refresh()};
  function dispose(){if(closed)return;closed=true;doc.removeEventListener('visibilitychange',onVisibility);watcher?.dispose();active?.dispose()}
  function show(next,nextDirectory,initial){
   active?.dispose();
   active=mountSnapshot({...options,release:next,directory:nextDirectory,initial,onBack:()=>{dispose();onBack()},onLegacy:()=>{dispose();onLegacy()},onStale:()=>void watcher?.refresh()});
  }
  show(release,directory);
  watcher=watchRelease({client,region:codes[regionName],release,visible:()=>!doc.hidden,onChange(next,nextDirectory){if(!closed)show(next,nextDirectory,active.getState())}});
  doc.addEventListener('visibilitychange',onVisibility);
  return {dispose,open:(...args)=>active.open(...args),get hasOverview(){return active.hasOverview}};
 }
 function mountSnapshot({host,regionName,release,directory,client,onBack,onLegacy,onStatus=()=>{},onStale=()=>{},initial=null}){
  const region=codes[regionName];if(!region||!validRelease(release)||!dict(directory.names))throw Error('Invalid map preview');
  const doc=host.ownerDocument,ns='http://www.w3.org/2000/svg',panel=doc.createElement('section');panel.setAttribute('aria-label',regionName+' selective map preview');
  const el=(tag,label,parent=panel)=>{const e=doc.createElement(tag);if(label)e.textContent=label;parent.append(e);return e};
  const button=(label,fn,parent=panel)=>{const b=el('button',label,parent);b.type='button';b.onclick=fn;return b};
  let generation=0,controller=null,closed=false,selected=null,requested=null,history=[],zoom=1,overview=null;
  const overviewData=directory.overview?.schema===1&&[1,32].includes(directory.overview.unit)&&Array.isArray(directory.overview.components)&&directory.overview.components.length<=1000?directory.overview:null;
  function cancelOverview(){overview?.controller.abort();overview=null}
  const dispose=()=>{closed=true;generation++;controller?.abort();cancelOverview();resizeObserver?.disconnect()};
  const toolbar=el('div','');toolbar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center';
  button('↑ World map',()=>{dispose();onBack()},toolbar);button('Full map / offline preview',()=>{dispose();onLegacy()},toolbar);
  const back=button('← Previous section',()=>{const id=history.pop();if(id!==undefined)void open(id,false)},toolbar);back.disabled=true;
  const overviewButton=button('↑ Region overview',()=>renderOverview(Number(componentPicker.value)||0),toolbar);overviewButton.hidden=!overviewData;
  const title=el('h2',regionName+' · selective area preview'),note=el('p','Native ROM reference; PokeMMO movement and placements are not certified. Full regional terrain and route tracing remain in the full map preview.');
  const search=el('input','');search.type='search';search.placeholder='Find an area or floor';search.setAttribute('aria-label','Find area or floor');search.style.maxWidth='100%';
  const picker=el('select','');picker.setAttribute('aria-label','Choose section');picker.style.cssText='max-width:100%;margin:4px 0';
  const openButton=button('Open area',()=>void open(picker.value));const matches=el('p','');matches.setAttribute('aria-live','polite');
  const controls=el('div','');controls.style.cssText='display:flex;gap:5px;flex-wrap:wrap';
  const componentPicker=el('select','',controls);componentPicker.setAttribute('aria-label','Regional map component');componentPicker.style.maxWidth='100%';componentPicker.hidden=true;
  if(overviewData)for(const [i,c] of overviewData.components.entries()){const o=el('option',String(c.name||'Component '+(i+1)),componentPicker);o.value=String(i)}
  componentPicker.onchange=()=>renderOverview(Number(componentPicker.value));
  const view=el('div','');view.style.cssText='overflow:auto;max-height:65vh;min-height:220px;background:#162632;border:1px solid #657580;border-radius:8px;';view.tabIndex=0;view.setAttribute('aria-label','Area map viewport');
  const svg=doc.createElementNS(ns,'svg');svg.setAttribute('role','group');svg.setAttribute('aria-label','Area terrain and interaction markers');svg.style.cssText='display:block;image-rendering:pixelated;';view.append(svg);
  const info=el('div','');info.setAttribute('role','status');const links=el('div','');links.style.cssText='display:flex;gap:5px;flex-wrap:wrap';
  const status=el('p','');status.setAttribute('role','status');
  function setStatus(s){status.textContent=s;onStatus(s)}
  const fit=()=>{const w=Math.max(1,view.clientWidth-2);const base=overview?Math.min(w,Math.max(1,view.clientHeight-2)*overview.width/overview.height):w;svg.style.width=Math.max(1,Math.round(base*zoom))+'px';svg.style.height='auto';if(overview)void loadVisibleTiles(overview)};
  view.addEventListener('scroll',()=>{if(overview)void loadVisibleTiles(overview)},{passive:true});
  const resizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(()=>{if(!closed)fit()}):null;resizeObserver?.observe(view);
  button('−',()=>{zoom=Math.max(1,zoom/1.5);fit()},controls);button('+',()=>{zoom=Math.min(8,zoom*1.5);fit()},controls);button('Fit',()=>{zoom=1;fit();view.scrollLeft=view.scrollTop=0},controls);
  const names=Object.entries(directory.names).filter(([id,n])=>validId(id)&&typeof n==='string');
  const label=id=>own(directory.names,String(id))?directory.names[String(id)]:'Section '+id;
  function filter(){const q=search.value.trim().toLowerCase(),previous=picker.value;picker.replaceChildren();const rows=names.filter(([id,n])=>(n+' '+id).toLowerCase().includes(q)).sort((a,b)=>a[1].localeCompare(b[1],undefined,{numeric:true})||a[0].localeCompare(b[0]));for(const [id,n] of rows){const option=el('option',n+' ['+id+']',picker);option.value=id}if(rows.some(([id])=>id===previous))picker.value=previous;openButton.disabled=!rows.length;matches.textContent=rows.length+' matching sections'}
  search.oninput=filter;search.onkeydown=e=>{if(e.key==='Enter'&&!openButton.disabled)void open(picker.value)};
  const draw=(tag,attrs,parent=svg)=>{const e=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e};
  async function loadVisibleTiles(state){
   if(closed||overview!==state||state.running)return;
   state.running=true;
   try{
    while(overview===state&&!state.controller.signal.aborted){
     const rect=view.getBoundingClientRect(),visible=new Set();
     for(const tile of state.tiles){if(!tile.id||state.loaded.has(tile.id))continue;const b=tile.placeholder.getBoundingClientRect();if(b.right>=rect.left&&b.left<=rect.right&&b.bottom>=rect.top&&b.top<=rect.bottom)visible.add(tile.id)}
     const batch=[...visible].slice(0,12);if(!batch.length)break;
     const images=await client.tiles(region,state.component,batch,release,state.controller.signal);
     if(overview!==state||closed)return;
     for(const tile of state.tiles)if(own(images,tile.id)){tile.node.setAttribute('href',images[tile.id]);state.loaded.add(tile.id)}
    }
    if(overview===state)setStatus('Regional overview · '+state.loaded.size+' terrain images loaded');
   }catch(e){if(overview===state&&!closed){if(e.status===409){setStatus('Map update available. Checking for the new release…');onStale()}else setStatus('Some overview artwork unavailable. Tap Fit or zoom to retry.')}}
   finally{state.running=false}
  }
  function renderOverview(component=0){
   if(!overviewData||closed)return;
   const comp=overviewData.components[component],cells=comp?.cells;if(!Array.isArray(cells)||!cells.length||cells.length>4096)return;
   const good=cells.filter(c=>dict(c)&&validId(c.id)&&own(directory.names,c.id)&&Number.isFinite(c.x)&&Number.isFinite(c.z)&&(c.w===undefined||Number.isFinite(c.w)&&c.w>0)&&(c.h===undefined||Number.isFinite(c.h)&&c.h>0)&&(!c.image||validRelease(c.image)));
   if(good.length!==cells.length){setStatus('Invalid regional layout. Use full map preview.');return}
   const unit=overviewData.unit,x0=Math.min(...cells.map(c=>c.x)),z0=Math.min(...cells.map(c=>c.z)),width=(Math.max(...cells.map(c=>c.x+(c.w||1)))-x0)*unit,height=(Math.max(...cells.map(c=>c.z+(c.h||1)))-z0)*unit;
   if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||width>100000||height>100000){setStatus('Invalid regional bounds.');return}
   generation++;controller?.abort();cancelOverview();selected=null;requested=null;history=[];back.disabled=true;overviewButton.disabled=true;componentPicker.hidden=overviewData.components.length<=1;componentPicker.value=String(component);
   const state={component,width,height,controller:new AbortController(),loaded:new Set(),tiles:[],running:false};overview=state;
   view.style.height='min(60vh,600px)';svg.replaceChildren();links.replaceChildren();info.textContent='Tap terrain to open an area. Zoom or scroll to inspect it.';svg.setAttribute('viewBox','0 0 '+width+' '+height);
   for(const c of cells){
    const g=draw('g',{role:'button',tabindex:0,'aria-label':'Open '+label(c.id)});
    g.onclick=()=>void open(c.id);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();void open(c.id)}};
    const attrs={x:(c.x-x0)*unit,y:(c.z-z0)*unit,width:(c.w||1)*unit,height:(c.h||1)*unit};
    const placeholder=draw('rect',{...attrs,fill:'#354550',stroke:'#72838c','stroke-width':.25},g);
    if(c.image){const node=draw('image',{...attrs,preserveAspectRatio:'none','pointer-events':'none'},g);state.tiles.push({id:c.image,node,placeholder})}
    const t=draw('title',{},g);t.textContent=label(c.id);
   }
   title.textContent=regionName+' · regional overview';note.textContent='Original ROM terrain reference. '+(comp.review?'Component seams under review; geography not verified. ':'')+'Only visible artwork is requested; gameplay movement is not certified.';zoom=1;view.scrollLeft=view.scrollTop=0;fit();
  }
  function render(id,p){
   const s=p.section,unit=directory.unit===1?1:32,b=s.bounds;
   if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||b[2]<=b[0]||b[3]<=b[1])throw Error('Invalid area bounds');
   const [x,z,x1,z1]=b,w=(x1-x)*unit,h=(z1-z)*unit;if(w>100000||h>100000)throw Error('Area bounds too large');
   cancelOverview();overviewButton.disabled=false;componentPicker.hidden=true;view.style.height='';svg.replaceChildren();links.replaceChildren();info.textContent='Tap an object or connection to inspect it.';svg.setAttribute('viewBox','0 0 '+w+' '+h);
   for(const c of s.cells){if(!Number.isFinite(c.x)||!Number.isFinite(c.z))continue;const attrs={x:(c.x-x)*unit,y:(c.z-z)*unit,width:(c.w||1)*unit,height:(c.h||1)*unit};const image=p.images[c.image];if(imageUrl(image))draw('image',{...attrs,href:image,preserveAspectRatio:'none'});else draw('rect',{...attrs,fill:'#354550'})}
   const radius=Math.max(.45,Math.min(2,Math.min(w,h)/35));
   const targetExists=m=>validId(String(m.target))&&own(directory.names,String(m.target));
   function inspect(m){info.replaceChildren();el('strong',m.type==='warp'?'Connection to '+label(m.target):(m.nativeTrainerName||m.nativeItemName||m.role||'Native interaction'),info);el('p','Tile '+m.x+', '+m.z+(m.status?' · '+m.status:'')+' · original ROM reference only.',info);if(m.type==='warp'&&targetExists(m))button('Inspect destination',()=>void open(String(m.target)),info)}
   for(const m of Array.isArray(s.markers)?s.markers:[]){if(!Number.isFinite(m.x)||!Number.isFinite(m.z))continue;const px=m.x-x*unit+.5,py=m.z-z*unit+.5;if(px<0||py<0||px>w||py>h)continue;const g=draw('g',{role:'button',tabindex:0,'aria-label':m.type==='warp'?'Inspect connection to '+label(m.target):'Inspect '+(m.role||m.key||'object')});g.onclick=()=>inspect(m);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();inspect(m)}};
    const sp=m.type==='object'?(p.facingSprites?.[region]?.[m.graphics]?.[m.nativeInitialFacing]||p.sprites?.[region]?.[m.graphics]):null;
    if(sp&&imageUrl(sp.src)&&Number.isFinite(sp.w)&&Number.isFinite(sp.h)){draw('image',{x:px-sp.w/32,y:py+.5-sp.h/16,width:sp.w/16,height:sp.h/16,href:sp.src},g);draw('circle',{cx:px,cy:py,r:radius,fill:'transparent'},g)}else draw('circle',{cx:px,cy:py,r:radius,fill:m.type==='warp'?'#226d8b':'#e8bc57',stroke:'white','stroke-width':.15},g)
   }
   for(const m of Array.isArray(s.vertical)?s.vertical:[])if(targetExists(m))button((m.direction||'Connection')+' → '+label(m.target),()=>void open(String(m.target)),links);
   title.textContent=label(id)+' · '+id;note.textContent=(s.complete_terrain?'Native terrain reference.':'Some native terrain is incomplete.')+' Movement and access are not certified; full map mode retains advanced route tools.';zoom=1;fit();view.scrollLeft=view.scrollTop=0;
  }
  async function open(id,remember=true){
   if(closed||!own(directory.names,id)||!validId(id))return;
   requested=id;const serial=++generation;controller?.abort();controller=new AbortController();setStatus('Loading '+label(id)+'…');
   try{const p=await client.section(region,id,release,controller.signal);if(closed||serial!==generation)return;render(id,p);if(remember&&selected!==null&&selected!==id)history.push(selected);selected=id;back.disabled=!history.length;setStatus('Loaded '+label(id)+' · release '+release.slice(0,8))}
   catch(e){if(closed||serial!==generation)return;if(e.status===409){setStatus('Map update available. Checking for the new release…');onStale()}else setStatus('Area unavailable. Choose another area or full map preview.')}
  }
  host.replaceChildren(panel);if(initial)search.value=initial.search;filter();
  const keepArea=initial?.area&&own(directory.names,initial.area)&&validId(initial.area);
  if(keepArea){picker.value=initial.area;void open(initial.area)}
  else if(overviewData?.components.length)renderOverview(overviewData.components[initial?.component]?initial.component:0);
  else setStatus(regionName+' · '+names.length+' cataloged sections; choose an area.');
  return {dispose,open,hasOverview:!!overviewData?.components.length,getState:()=>({area:requested,component:overview?.component,search:search.value})};
 }
 const api={codes,createClient,mount,readJson,watchRelease};if(typeof module==='object'&&module.exports)module.exports=api;else root.V5IncrementalMapViewer=api;
})(typeof globalThis==='object'?globalThis:this);
