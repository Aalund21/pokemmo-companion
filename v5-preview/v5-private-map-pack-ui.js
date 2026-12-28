/* Profile-scoped local review pack. Independent from the atlas and its routing graph. */
(function(){
'use strict';
const P=V5PrivateMapPack;let cache=null,busy=false;
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hash=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const decode=(bytes,mime)=>new Promise((resolve,reject)=>{const u=URL.createObjectURL(new Blob([bytes],{type:mime})),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);resolve([im.naturalWidth,im.naturalHeight])};im.onerror=()=>{URL.revokeObjectURL(u);reject(Error('Cannot decode private image'))};im.src=u;});
const parse=raw=>P.validate(JSON.parse(raw),new Set(V5Routes.map(r=>r.id)),hash,decode);
function open(){return new Promise((resolve,reject)=>{const q=indexedDB.open('v5-local-map-appearance-pack',1);q.onupgradeneeded=()=>q.result.createObjectStore('profiles');q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('Private map storage blocked'));q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();resolve(q.result)}})}
async function access(name,mode,expected,next){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('profiles',mode==='read'?'readonly':'readwrite'),s=tx.objectStore('profiles'),q=s.get(name);let result,error;q.onsuccess=()=>{try{const old=q.result||null;if(mode==='read'){result=old;return}if((old?.revision||null)!==expected)throw Error('Package changed in another tab; reopen the Map tab');if(mode==='remove')s.delete(name);else s.put(next,name);}catch(e){error=e;tx.abort()}};tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(error||tx.error||Error('Local package transaction aborted'));tx.onerror=()=>reject(tx.error||Error('Local package storage failed'));})}finally{db.close()}}
const active=c=>cache===c&&state.current===c.owner;
const refresh=c=>{if(active(c)&&sub==='Map research')rerender()};
async function load(c){try{const record=await access(c.owner,'read');if(!active(c))return;if(record){if(typeof record.raw!=='string'||record.raw.length>P.LIMIT||typeof record.revision!=='string'||await hash(new TextEncoder().encode(record.raw))!==record.revision)throw Error('Saved map package checksum mismatch');const data=await parse(record.raw);if(!active(c))return;c.data=data;c.revision=record.revision}c.status='ready'}catch(e){if(active(c)){c.error=e.message;c.status='error'}}finally{refresh(c)}}
window.v5PrivatePackArea=function(id){
 if(sub!=='Map research'||V().ui.mapEmbeddedAreaV5?.id!==id)return '';
 const name=state.current;if(!cache||cache.owner!==name){const c=cache={owner:name,status:'loading',data:null,revision:null,error:''};queueMicrotask(()=>load(c));}
 const c=cache,u=V().ui.mapEmbeddedAreaV5;
 const visible=P.markup(c.data,id,{section:u.privatePackSection,outlines:u.privatePackOutlines});
 if(c.status==='loading')return '<p>Checking local map package…</p>';
 const controls='<details><summary>Private map package</summary><p>One local import covers all included areas. Images and optional ROM candidate trial data stay in this browser and trainer profile; nothing is uploaded.</p><label>Choose Companion map package <input type="file" accept=".json,application/json" data-private-pack-file></label>'+(c.data?'<p>'+c.data.panels.length+' local sections loaded.</p><button type="button" data-private-pack-remove>Remove local package</button>':'')+(c.error?'<p role="alert">'+esc(c.error)+'</p>':'')+'</details>';
 return visible+controls;
};
window.v5PrivatePackHasArea=id=>cache?.owner===state.current&&P.areaPanels(cache.data,id).length>0;
// All trial state remains in the current DOM panel; never written to V5Routes
// or the player's story progress. Replacing the panel resets the trial.
const trials=new WeakMap();
function nativeContext(el){
 const section=el.closest?.('[data-private-map-pack-view]'),c=cache,u=V().ui.mapEmbeddedAreaV5;
 if(!section||!c||!active(c)||sub!=='Map research'||!u||!section.closest('[data-map-embedded-area]'))return null;
 const p=P.areaPanels(c.data,u.id).find(q=>q.id===section.dataset.privatePanelId);
 if(!p?.nativeTrial)return null;
 const overlay=section.querySelector('[data-private-native-overlay]'),status=section.querySelector('[data-private-native-status]'),stage=section.querySelector('[data-private-native-stage]');
 if(!overlay||!status||!stage)return null;
 let t=trials.get(section);if(!t){t={start:null,goal:null,mode:null,path:null,zoom:false};trials.set(section,t)}
 return {section,p,t,overlay,status,stage};
}
function paintNative(ctx,message){
 const {p,t,overlay,status}=ctx,byId=new Map(p.nativeTrial.cells.map(q=>[q.id,q]));
 const svg=(tag,attrs)=>{const el=document.createElementNS('http://www.w3.org/2000/svg',tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el};
 overlay.replaceChildren();
 if(t.path&&t.path.length>1)overlay.append(svg('polyline',{points:t.path.map(id=>byId.get(id).point.join(',')).join(' '),fill:'none',stroke:'#ffe169','stroke-width':3,'stroke-linecap':'round','stroke-linejoin':'round','vector-effect':'non-scaling-stroke'}));
 const radius=Math.max(4,Math.min(12,p.width/150));
 for(const [id,color] of [[t.start,'#22c55e'],[t.goal,'#fb7185']])if(id!==null){
  const q=byId.get(id);overlay.append(svg('circle',{cx:q.point[0],cy:q.point[1],r:radius,fill:color,stroke:'#fff','stroke-width':1.5,'vector-effect':'non-scaling-stroke'}));
 }
 overlay.style.pointerEvents=t.mode?'auto':'none';overlay.style.cursor=t.mode?'crosshair':'';
 for(const button of ctx.section.querySelectorAll('[data-private-native-select]'))button.setAttribute('aria-pressed',String(button.dataset.privateNativeSelect===t.mode));
 const name=id=>{const q=byId.get(id);return q?'('+q.col+', '+q.row+')':'not selected'};
 status.textContent=message||'Start '+name(t.start)+' · Destination '+name(t.goal)+(t.path?' · '+(t.path.length-1)+' candidate steps':t.start!==null&&t.goal!==null?' · No connected candidate route':'');
}
document.addEventListener('click',e=>{
 const el=e.target.closest?.('[data-private-native-select],[data-private-native-clear],[data-private-native-zoom],[data-private-native-overlay]');if(!el)return;
 const ctx=nativeContext(el);if(!ctx)return;
 const {p,t,overlay,stage}=ctx;
 if(el.matches('[data-private-native-zoom]')){t.zoom=!t.zoom;stage.style.width=t.zoom?'200%':'100%';el.textContent=t.zoom?'Fit map':'2× zoom';return}
 if(el.matches('[data-private-native-clear]')){Object.assign(t,{start:null,goal:null,path:null,mode:null});paintNative(ctx,'Choose a start tile, then a destination.');return}
 if(el.matches('[data-private-native-select]')){t.mode=el.dataset.privateNativeSelect;paintNative(ctx,'Tap a candidate '+(t.mode==='start'?'start':'destination')+' tile on the map.');return}
 if(!t.mode)return;
 const rect=overlay.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const x=(e.clientX-rect.left)*p.width/rect.width,y=(e.clientY-rect.top)*p.height/rect.height;
 let best=null,distance=Infinity;for(const q of p.nativeTrial.cells){const d=Math.hypot(q.point[0]-x,q.point[1]-y);if(d<distance){best=q;distance=d}}
 const threshold=Math.max(12,Math.min(60,p.width/p.nativeTrial.cols*1.4));
 if(!best||distance>threshold){paintNative(ctx,'No nearby candidate tile; choose a visible path or zoom in.');return}
 t[t.mode]=best.id;t.mode=null;t.path=t.start===null||t.goal===null?null:P.candidatePath(p.nativeTrial,t.start,t.goal);paintNative(ctx);
});
document.addEventListener('change',async e=>{
 const el=e.target;if(!(el instanceof HTMLElement)||sub!=='Map research'||!V().ui.mapEmbeddedAreaV5)return;
 const u=V().ui.mapEmbeddedAreaV5,c=cache;if(!c||!active(c)||!el.closest('[data-map-embedded-area]'))return;
 if(el.matches('[data-private-pack-section]')){if(P.areaPanels(c.data,u.id).some(p=>p.id===el.value)){u.privatePackSection=el.value;rerender()}return}
 if(el.matches('[data-private-pack-outlines]')){u.privatePackOutlines=el.checked;const svg=el.closest('[data-private-map-pack-view]')?.querySelector('svg');if(svg)svg.style.display=el.checked?'':'none';return}
 if(!el.matches('[data-private-pack-file]')||busy||c.status==='loading')return;
 const file=el.files?.[0];if(!file)return;if(c.data&&!confirm('Replace this trainer’s existing private map package?')){el.value='';return}
 busy=true;try{if(file.size>P.LIMIT)throw Error('Choose a package up to 24 MiB');const raw=await file.text(),data=await parse(raw),revision=await hash(new TextEncoder().encode(raw));if(!active(c))return;await access(c.owner,'save',c.revision,{raw,revision});if(!active(c))return;c.data=data;c.revision=revision;c.error='';c.status='ready'}catch(err){if(active(c))c.error=err.message}finally{busy=false;refresh(c)}
});
document.addEventListener('click',async e=>{const el=e.target.closest?.('[data-private-pack-remove]');if(!el||busy||sub!=='Map research'||!el.closest('[data-map-embedded-area]'))return;const c=cache;if(!c?.data||!active(c)||!confirm('Remove this trainer’s local map package?'))return;busy=true;try{await access(c.owner,'remove',c.revision);if(active(c)){c.data=null;c.revision=null;c.error='';c.status='ready'}}catch(err){if(active(c))c.error=err.message}finally{busy=false;refresh(c)}});
})();
