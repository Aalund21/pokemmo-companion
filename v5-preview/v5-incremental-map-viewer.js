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
   async section(region,id,release,signal){if(!Object.values(codes).includes(region)||!validId(id)||!validRelease(release))throw Error('Invalid section or release');const x=await request('/regions/'+region+'/sections/'+id+'?release='+release,signal),p=x?.payload;if(x?.schema!==1||x.region!==region||x.release!==release||x.sectionId!==id||p?.region!==region||p.sectionId!==id||!dict(p.section)||!Array.isArray(p.section.cells)||!dict(p.images))throw Error('Map section identity mismatch');return p}
  };
 }
 function mount({host,regionName,release,directory,client,onBack,onLegacy,onStatus=()=>{}}){
  const region=codes[regionName];if(!region||!validRelease(release)||!dict(directory.names))throw Error('Invalid map preview');
  const doc=host.ownerDocument,ns='http://www.w3.org/2000/svg',panel=doc.createElement('section');panel.setAttribute('aria-label',regionName+' selective map preview');
  const el=(tag,label,parent=panel)=>{const e=doc.createElement(tag);if(label)e.textContent=label;parent.append(e);return e};
  const button=(label,fn,parent=panel)=>{const b=el('button',label,parent);b.type='button';b.onclick=fn;return b};
  let generation=0,controller=null,closed=false,selected=null,history=[],zoom=1;
  const dispose=()=>{closed=true;generation++;controller?.abort()};
  const toolbar=el('div','');toolbar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;align-items:center';
  button('↑ World map',()=>{dispose();onBack()},toolbar);button('Full map / offline preview',()=>{dispose();onLegacy()},toolbar);
  const back=button('← Previous section',()=>{const id=history.pop();if(id!==undefined)void open(id,false)},toolbar);back.disabled=true;
  const title=el('h2',regionName+' · selective area preview'),note=el('p','Native ROM reference; PokeMMO movement and placements are not certified. Full regional terrain and route tracing remain in the full map preview.');
  const search=el('input','');search.type='search';search.placeholder='Find an area or floor';search.setAttribute('aria-label','Find area or floor');search.style.maxWidth='100%';
  const picker=el('select','');picker.setAttribute('aria-label','Choose section');picker.style.cssText='max-width:100%;margin:4px 0';
  const openButton=button('Open area',()=>void open(picker.value));const matches=el('p','');matches.setAttribute('aria-live','polite');
  const controls=el('div','');controls.style.cssText='display:flex;gap:5px;flex-wrap:wrap';
  const view=el('div','');view.style.cssText='overflow:auto;max-height:65vh;min-height:220px;background:#162632;border:1px solid #657580;border-radius:8px;';view.tabIndex=0;view.setAttribute('aria-label','Area map viewport');
  const svg=doc.createElementNS(ns,'svg');svg.setAttribute('role','group');svg.setAttribute('aria-label','Area terrain and interaction markers');svg.style.cssText='display:block;image-rendering:pixelated;';view.append(svg);
  const info=el('div','');info.setAttribute('role','status');const links=el('div','');links.style.cssText='display:flex;gap:5px;flex-wrap:wrap';
  const status=el('p','');status.setAttribute('role','status');
  function setStatus(s){status.textContent=s;onStatus(s)}
  const fit=()=>{const w=Math.max(1,view.clientWidth-2);svg.style.width=Math.round(w*zoom)+'px';svg.style.height='auto'};
  button('−',()=>{zoom=Math.max(1,zoom/1.5);fit()},controls);button('+',()=>{zoom=Math.min(8,zoom*1.5);fit()},controls);button('Fit',()=>{zoom=1;fit();view.scrollLeft=view.scrollTop=0},controls);
  const names=Object.entries(directory.names).filter(([id,n])=>validId(id)&&typeof n==='string');
  const label=id=>own(directory.names,String(id))?directory.names[String(id)]:'Section '+id;
  function filter(){const q=search.value.trim().toLowerCase(),previous=picker.value;picker.replaceChildren();const rows=names.filter(([id,n])=>(n+' '+id).toLowerCase().includes(q)).sort((a,b)=>a[1].localeCompare(b[1],undefined,{numeric:true})||a[0].localeCompare(b[0]));for(const [id,n] of rows){const option=el('option',n+' ['+id+']',picker);option.value=id}if(rows.some(([id])=>id===previous))picker.value=previous;openButton.disabled=!rows.length;matches.textContent=rows.length+' matching sections'}
  search.oninput=filter;search.onkeydown=e=>{if(e.key==='Enter'&&!openButton.disabled)void open(picker.value)};
  const draw=(tag,attrs,parent=svg)=>{const e=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));parent.append(e);return e};
  function render(id,p){
   const s=p.section,unit=directory.unit===1?1:32,b=s.bounds;
   if(!Array.isArray(b)||b.length!==4||!b.every(Number.isFinite)||b[2]<=b[0]||b[3]<=b[1])throw Error('Invalid area bounds');
   const [x,z,x1,z1]=b,w=(x1-x)*unit,h=(z1-z)*unit;if(w>100000||h>100000)throw Error('Area bounds too large');
   svg.replaceChildren();links.replaceChildren();info.textContent='Tap an object or connection to inspect it.';svg.setAttribute('viewBox','0 0 '+w+' '+h);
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
   const serial=++generation;controller?.abort();controller=new AbortController();setStatus('Loading '+label(id)+'…');
   try{const p=await client.section(region,id,release,controller.signal);if(closed||serial!==generation)return;render(id,p);if(remember&&selected!==null&&selected!==id)history.push(selected);selected=id;back.disabled=!history.length;setStatus('Loaded '+label(id)+' · release '+release.slice(0,8))}
   catch(e){if(closed||serial!==generation)return;setStatus(e.status===409?'Map release changed. Return to world map and reopen.':'Area unavailable. Choose another area or full map preview.')}
  }
  host.replaceChildren(panel);filter();setStatus(regionName+' · '+names.length+' cataloged sections; choose an area.');return {dispose,open};
 }
 const api={codes,createClient,mount,readJson};if(typeof module==='object'&&module.exports)module.exports=api;else root.V5IncrementalMapViewer=api;
})(typeof globalThis==='object'?globalThis:this);
