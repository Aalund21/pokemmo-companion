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
const refresh=c=>{if(active(c)&&sub==='Map')rerender()};
async function load(c){try{const record=await access(c.owner,'read');if(!active(c))return;if(record){if(typeof record.raw!=='string'||record.raw.length>P.LIMIT||typeof record.revision!=='string'||await hash(new TextEncoder().encode(record.raw))!==record.revision)throw Error('Saved map package checksum mismatch');const data=await parse(record.raw);if(!active(c))return;c.data=data;c.revision=record.revision}c.status='ready'}catch(e){if(active(c)){c.error=e.message;c.status='error'}}finally{refresh(c)}}
window.v5PrivatePackArea=function(id){
 if(sub!=='Map'||V().ui.mapEmbeddedAreaV5?.id!==id)return '';
 const name=state.current;if(!cache||cache.owner!==name){const c=cache={owner:name,status:'loading',data:null,revision:null,error:''};queueMicrotask(()=>load(c));}
 const c=cache,u=V().ui.mapEmbeddedAreaV5;
 const visible=P.markup(c.data,id,{section:u.privatePackSection,outlines:u.privatePackOutlines});
 if(c.status==='loading')return '<p>Checking local map package…</p>';
 const controls='<details><summary>Private map package</summary><p>One local import covers all included areas. Images stay in this browser and trainer profile; nothing is uploaded.</p><label>Choose Companion map package <input type="file" accept=".json,application/json" data-private-pack-file></label>'+(c.data?'<p>'+c.data.panels.length+' local sections loaded.</p><button type="button" data-private-pack-remove>Remove local package</button>':'')+(c.error?'<p role="alert">'+esc(c.error)+'</p>':'')+'</details>';
 return visible+controls;
};
window.v5PrivatePackHasArea=id=>cache?.owner===state.current&&P.areaPanels(cache.data,id).length>0;
document.addEventListener('change',async e=>{
 const el=e.target;if(!(el instanceof HTMLElement)||sub!=='Map'||!V().ui.mapEmbeddedAreaV5)return;
 const u=V().ui.mapEmbeddedAreaV5,c=cache;if(!c||!active(c)||!el.closest('[data-map-embedded-area]'))return;
 if(el.matches('[data-private-pack-section]')){if(P.areaPanels(c.data,u.id).some(p=>p.id===el.value)){u.privatePackSection=el.value;rerender()}return}
 if(el.matches('[data-private-pack-outlines]')){u.privatePackOutlines=el.checked;const svg=el.closest('[data-private-map-pack-view]')?.querySelector('svg');if(svg)svg.style.display=el.checked?'':'none';return}
 if(!el.matches('[data-private-pack-file]')||busy||c.status==='loading')return;
 const file=el.files?.[0];if(!file)return;if(c.data&&!confirm('Replace this trainer’s existing private map package?')){el.value='';return}
 busy=true;try{if(file.size>P.LIMIT)throw Error('Choose a package up to 24 MiB');const raw=await file.text(),data=await parse(raw),revision=await hash(new TextEncoder().encode(raw));if(!active(c))return;await access(c.owner,'save',c.revision,{raw,revision});if(!active(c))return;c.data=data;c.revision=revision;c.error='';c.status='ready'}catch(err){if(active(c))c.error=err.message}finally{busy=false;refresh(c)}
});
document.addEventListener('click',async e=>{const el=e.target.closest?.('[data-private-pack-remove]');if(!el||busy||sub!=='Map'||!el.closest('[data-map-embedded-area]'))return;const c=cache;if(!c?.data||!active(c)||!confirm('Remove this trainer’s local map package?'))return;busy=true;try{await access(c.owner,'remove',c.revision);if(active(c)){c.data=null;c.revision=null;c.error='';c.status='ready'}}catch(err){if(active(c))c.error=err.message}finally{busy=false;refresh(c)}});
})();
