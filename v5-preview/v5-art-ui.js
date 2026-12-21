const V5ArtUI=(function(){
'use strict';
const A=V5Art,DB='mmo-private-assets-v5-preview',prefs=()=>V().ui.artV5??={},links=()=>V().artLinksV5??={},urls=new Map();let seq=0;
function db(){return new Promise((res,rej)=>{let r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('files');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
async function read(fn){let d=await db();try{return await new Promise((res,rej)=>{const t=d.transaction('files'),r=fn(t.objectStore('files'));r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}finally{d.close()}}
const pendingArtwork=new Map(),previewFingerprints=new WeakMap();
function readArtwork(path,owner=state.current){
 const key=JSON.stringify([owner,path]),existing=pendingArtwork.get(key);
 if(existing)return existing;
 const request=read(s=>s.get(path));
 if(pendingArtwork.size>=64)return request;
 pendingArtwork.set(key,request);
 const clear=()=>{if(pendingArtwork.get(key)===request)pendingArtwork.delete(key)};
 request.then(clear,clear);return request;
}
let playing=null;
function stopAnimation(){if(!playing)return;const old=playing;playing=null;clearInterval(old.timer);old.stop()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAnimation()});
function animationControl(host,src,plan,owner,limit=144,staticFrame=null){
 const button=document.createElement('button'),canvas=document.createElement('canvas'),size=A.fitFrame(plan.width,plan.height,limit);
 button.type='button';button.textContent='Play animation';button.setAttribute('aria-pressed','false');
 canvas.width=size.width;canvas.height=size.height;canvas.style.cssText='max-width:100%;height:auto;image-rendering:pixelated';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Reviewed sprite animation');canvas.hidden=true;
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;host.append(canvas,button);
 const active=()=>host.isConnected&&state.current===owner&&!document.hidden;
 const draw=i=>{const c=plan.frames[i];ctx.clearRect(0,0,size.width,size.height);ctx.drawImage(src,c.x,c.y,c.w,c.h,0,0,size.width,size.height)};
 const stop=()=>{canvas.hidden=true;if(staticFrame)staticFrame.hidden=false;button.textContent='Play animation';button.setAttribute('aria-pressed','false')};
 button.onclick=()=>{if(playing?.host===host){stopAnimation();return}stopAnimation();if(!active())return;
  let i=0;if(staticFrame)staticFrame.hidden=true;canvas.hidden=false;draw(i);button.textContent='Stop animation';button.setAttribute('aria-pressed','true');
  const timer=setInterval(()=>{if(!active()){stopAnimation();return}i=(i+1)%plan.frames.length;draw(i)},plan.intervalMs);
  playing={host,timer,stop,owner};
 };
}
const deferredArtwork=new Map();let artworkObserver=null;
function dropDeferredArtwork(el){deferredArtwork.delete(el);artworkObserver?.unobserve(el)}
function deferArtwork(el,owner,load){
 if(typeof IntersectionObserver!=='function'){if(el.isConnected&&state.current===owner)load();return}
 if(!artworkObserver)artworkObserver=new IntersectionObserver(entries=>{for(const entry of entries){
  if(!entry.isIntersecting)continue;const task=deferredArtwork.get(entry.target);dropDeferredArtwork(entry.target);
  if(task&&entry.target.isConnected&&state.current===task.owner)task.load();
 }},{rootMargin:'160px'});
 deferredArtwork.set(el,{owner,load});artworkObserver.observe(el);
}
function releaseDeferredArtwork(){
 for(const [el,task] of deferredArtwork)if(!el.isConnected||state.current!==task.owner)dropDeferredArtwork(el);
}
const mapObservers=new Map();
const release=()=>{releaseDeferredArtwork();for(const [host,observer] of mapObservers)if(!host.isConnected){observer.disconnect();mapObservers.delete(host)}if(playing&&(!playing.host.isConnected||state.current!==playing.owner))stopAnimation();for(const [el,url] of urls)if(!el.isConnected){URL.revokeObjectURL(url);urls.delete(el)}};
async function show(el,path,owner=state.current,small=false,allowAnimation=false){
 if(!path||state.current!==owner)return;
 try{
  const layout=layouts()[path],active=()=>el.isConnected&&state.current===owner;
  if(layout?.displayFrame!=null){
   await withSprite(path,(src,pixels)=>{
    const crop=A.displayFrame(path,src.width,src.height,pixels,layout,layout.displayFrame),size=A.fitFrame(crop.w,crop.h,small?42:144);
    if(!active())return;
    const canvas=document.createElement('canvas');canvas.width=size.width;canvas.height=size.height;canvas.style.cssText='max-width:100%;height:auto;image-rendering:pixelated';canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Reviewed local sprite frame');
    const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(src,crop.x,crop.y,crop.w,crop.h,0,0,size.width,size.height);
    if(urls.has(el)){URL.revokeObjectURL(urls.get(el));urls.delete(el)}
    el.replaceChildren(canvas);
    if(allowAnimation&&!small&&layout.animation){try{animationControl(el,src,A.animationPlan(path,src.width,src.height,pixels,layout,layout.animation),owner,144,canvas)}catch(e){const warning=document.createElement('small');warning.textContent='Animation needs review: '+e.message;el.append(warning)}}
   });return;
  }
  const r=await readArtwork(path,owner);if(!active())return;
  if(!r||r.kind!=='image'||!r.blob){el.textContent='Local artwork not imported';return}
  const url=URL.createObjectURL(r.blob),im=document.createElement('img');im.alt='Private local artwork';im.style.cssText='max-width:100%;max-height:'+(small?42:144)+'px;image-rendering:pixelated;object-fit:contain';
  im.onerror=()=>{if(urls.get(el)!==url)return;if(active())el.textContent='Image could not be decoded';URL.revokeObjectURL(urls.get(el));urls.delete(el)};
  if(urls.has(el))URL.revokeObjectURL(urls.get(el));el.replaceChildren(im);urls.set(el,url);im.src=url;
 }catch(e){if(el.isConnected&&state.current===owner)el.textContent='Local image unavailable: '+e.message}
}
function target(path,small=false){let id='v5-art-'+(++seq),owner=state.current;queueMicrotask(()=>{let el=document.getElementById(id);if(el&&state.current===owner){if(small)deferArtwork(el,owner,()=>show(el,path,owner,true,false));else show(el,path,owner,false,true)}});const tag=small?'span':'div';return '<'+tag+' id="'+id+'"'+(small?' style="display:inline-block;vertical-align:middle;max-width:42px;max-height:42px;overflow:hidden"':'')+'>'+(path?'Loading local artwork…':'No artwork ID in export')+'</'+tag+'>'}
let pendingIconIndex=null;
function localIconIndex(){
 if(!pendingIconIndex){const request=read(s=>s.getAllKeys()).then(keys=>A.index(keys));pendingIconIndex=request;const clear=()=>{if(pendingIconIndex===request)pendingIconIndex=null};request.then(clear,clear)}
 return pendingIconIndex;
}
function trackerIcon(id,name){
 const key='v5-tracker-icon-'+(++seq),owner=state.current;
 queueMicrotask(()=>{
  const el=document.getElementById(key);
  if(!el)return;
  deferArtwork(el,owner,async()=>{
   try{
    const ref=A.speciesReference(name,v5Data('species')||[]);
    const found=ref?A.speciesIconPreview(ref.id,await localIconIndex()):null;
    if(!el.isConnected||state.current!==owner)return;
    if(found?.status==='candidate'){
     const target=document.createElement('span');
     el.append(target);await show(target,found.path,owner,true,false);
     if(!el.isConnected||state.current!==owner)return;
     if(target.querySelector('img,canvas')){el.replaceChildren(target);return}
     target.remove();
    }
   }catch{}
   if(!el.isConnected||state.current!==owner||V().ui.externalArtworkV5===false)return;
   const ref=V5ArtworkSources.officialReference(name,names);
   if(ref?.id!==id)return;
   const im=document.createElement('img');im.alt='';im.decoding='async';im.referrerPolicy='no-referrer';
   im.onload=()=>{if(el.isConnected&&state.current===owner)el.replaceChildren(im)};im.src=ref.url;
  });
 });
 return '<span id="'+key+'" class="tracker-dex-icon" aria-hidden="true">'+V5ReferenceIcons.icon('species')+'</span>';
}
function candidateIcon(speciesId,small=false){
 const id='v5-art-candidate-'+(++seq),owner=state.current;
 queueMicrotask(async()=>{const el=document.getElementById(id);if(!el||state.current!==owner)return;
 try{const result=A.speciesIconPreview(speciesId,await localIconIndex());if(!el.isConnected||state.current!==owner)return;
 if(result.status==='none'){el.textContent='No local species icon';return}
 if(result.status==='ambiguous'){el.textContent=result.count+' local icon candidates · review artwork';return}
 const img=document.createElement('span'),label=document.createElement('small');label.textContent='Species icon candidate · form / appearance unverified';img.style.cssText='display:inline-block;vertical-align:middle;max-width:42px;max-height:42px;overflow:hidden';el.replaceChildren(img,label);await show(img,result.path,owner,true);
 }catch(e){if(el.isConnected&&state.current===owner)el.textContent='Local icon lookup unavailable'}});
 const tag=small?'span':'div';return '<'+tag+' id="'+id+'"><small>Checking local species icons…</small></'+tag+'>';
}
function publicItemArt(name,size=42){return V().ui.externalArtworkV5!==false&&typeof V5ItemArtNames!=='undefined'?V5ArtworkSources.itemMarkup(V5ArtworkSources.itemReference(name,V5ItemArtNames),size):''}
document.addEventListener('error',e=>{const im=e.target;if(im?.tagName!=='IMG')return;const egg=im.closest('[data-dex-egg-art]');if(egg){egg.remove();return}const host=im.closest('[data-item-art],[data-official-art]');if(!host)return;const msg=document.createElement('small');msg.textContent='Artwork unavailable';im.replaceWith(msg)},true);
function item(x){return '<div style="display:flex;align-items:center;gap:12px">'+ (publicItemArt(x.name,88)||target(A.itemPath(x)))+'<small>Exact exported icon ID '+esc(x.icon_id??'unknown')+' · local export reference</small></div>'}
async function artworkFingerprint(src,pixels){
  if(src.width*src.height>4000000||!globalThis.crypto?.subtle)throw Error('Secure local preview validation unavailable');
  const digest=await crypto.subtle.digest('SHA-256',pixels);
  return src.width+'x'+src.height+':'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 }
function pokemon(x){let forms=x.forms||[];if(!forms.length)return '<p>No form metadata in export.</p>';let u=prefs(),f=forms.find(z=>z.form_id===u.form)||forms[0],variant=u.variant==='shiny'?'shiny':'normal',k=A.key(x.id,f.form_id,variant),mapped=A.reviewedSpeciesPath(x,f.form_id,variant,links()),id='v5-art-candidates-'+(++seq),owner=state.current;
queueMicrotask(async()=>{const el=document.getElementById(id);if(!el)return;try{
 const keys=await read(s=>s.getAllKeys()),idx=A.index(keys);if(!el.isConnected||state.current!==owner)return;
 const make=(tag,txt)=>{const node=document.createElement(tag);if(txt!=null)node.textContent=txt;return node},kind=make('select'),query=make('input'),status=make('p'),list=make('div'),prev=make('button','Previous'),next=make('button','Next');
 kind.setAttribute('aria-label','Sprite file category');query.setAttribute('aria-label','Filter candidate filenames');query.placeholder='Filter filenames';query.maxLength=200;for(const v of ['all','icon','battle']){const op=make('option',v);op.value=v;kind.append(op)}prev.type=next.type='button';status.setAttribute('role','status');el.replaceChildren(kind,query,status,list,prev,next);let page=0;
 function render(){if(!el.isConnected||state.current!==owner)return;const result=A.indexedCandidatePage(idx,x.id,{kind:kind.value,query:query.value,page});page=result.page;status.textContent=result.total+' filename candidates · page '+(page+1)+' / '+result.pages;prev.disabled=page===0;next.disabled=page>=result.pages-1;list.replaceChildren();for(const path of result.paths){const row=make('div'),preview=make('div','Loading local artwork…'),label=make('small',path),button=make('button','Assign this artwork');row.style.cssText='display:inline-block;vertical-align:top;width:46%;padding:6px';label.style.overflowWrap='anywhere';button.type='button';button.disabled=true;button.dataset.artLink=path;button.dataset.artSpecies=String(x.id);button.dataset.artForm=String(f.form_id);button.dataset.artVariant=variant;row.append(preview,label,button);list.append(row);
 deferArtwork(preview,owner,async()=>{try{await withSprite(path,async(src,pixels)=>{if(!row.isConnected||state.current!==owner)return;const bounds=A.opaqueBounds(pixels,src.width,src.height,{x:0,y:0,w:src.width,h:src.height});if(!bounds)throw Error('No visible sprite pixels');const size=A.fitFrame(src.width,src.height,144),canvas=make('canvas');canvas.width=size.width;canvas.height=size.height;canvas.style.cssText='max-width:100%;height:auto;image-rendering:pixelated';const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(src,0,0,size.width,size.height);const stamp=await artworkFingerprint(src,pixels);if(!row.isConnected||state.current!==owner)return;previewFingerprints.set(button,stamp);preview.replaceChildren(canvas);button.disabled=false})}catch(e){if(row.isConnected)preview.textContent=e.message}});
 }if(!result.total)list.textContent='No matching local files. Try another filter or import sprite resources.'}
 kind.onchange=query.oninput=()=>{page=0;render()};prev.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()};render();
 }catch(e){if(el.isConnected)el.textContent=e.message}});

return details('Private normal / shiny artwork','<p>Filename candidates only. Suffixes may represent gender, direction or other variants, not necessarily form IDs. Confirm the displayed artwork before associating it.</p><form data-art-form="1">'+grid(select('form','Exported form',forms.map(z=>[String(z.form_id),z.name+' · form '+z.form_id]),String(f.form_id))+select('variant','Appearance',['normal','shiny'],variant))+'<button type="submit">Choose form / appearance</button></form>'+(mapped?'<p>Manually assigned: '+esc(mapped)+'</p>'+target(mapped)+'<button type="button" data-art-unlink="'+esc(k)+'">Remove association</button>':'<p>No confirmed association.</p>')+'<div id="'+id+'"></div>','v5art'+x.id)}
document.addEventListener('submit',e=>{if(!e.target.dataset.artForm)return;e.preventDefault();let f=formData(e.target);Object.assign(prefs(),{form:Number(f.form),variant:f.variant});rerender()});
document.addEventListener('click',async e=>{let b=e.target.closest('[data-art-link],[data-art-unlink]');if(!b)return;if(b.dataset.artUnlink){delete links()[b.dataset.artUnlink];save();rerender();return}let owner=state.current;try{if(b.disabled||!previewFingerprints.has(b))return;const species=v5Data('species')||[],id=Number(b.dataset.artSpecies),form=Number(b.dataset.artForm),variant=b.dataset.artVariant,path=b.dataset.artLink,stamp=previewFingerprints.get(b);if(!A.reviewTarget(species,id,form,variant))throw Error('Species or form is ambiguous');const keys=await read(s=>s.getAllKeys()),fresh=await withSprite(path,artworkFingerprint);if(state.current!==owner||!b.isConnected)return;if(fresh!==stamp)throw Error('Imported artwork changed; reopen the preview');let x=species.find(p=>p.id===id),m=A.mapping(x,form,variant,path,keys);if(!confirm('Associate this artwork with the selected form and appearance?'))return;links()[A.key(x.id,form,variant)]=m;save();rerender()}catch(err){alert(err.message)}});
function formCoveragePanel(host,report){
 const make=(tag,value)=>{const el=document.createElement(tag);if(value!=null)el.textContent=value;return el};
 const labels={'reviewed':'Reviewed, file present','missing-file':'Reviewed, file missing','invalid-link':'Invalid or stale saved link','needs-review':'Filename candidates only','no-candidates':'No local candidates'};
 const intro=make('p','Normal and shiny are separate review slots, not a claim of shiny availability. A present file is not proof of successful image decoding.');
 const summary=make('p',Object.entries(report.counts).map(([key,n])=>labels[key]+': '+n).join(' · '));
 const unknown=make('p',report.missingMetadata.length+' species without exported form metadata');
 const filter=make('select'),variant=make('select'),search=make('input'),list=make('div'),status=make('p'),prev=make('button','Previous'),next=make('button','Next');
 filter.setAttribute('aria-label','Artwork review status');variant.setAttribute('aria-label','Artwork appearance');search.setAttribute('aria-label','Filter species name or ID');search.placeholder='Species name or ID';search.maxLength=80;status.setAttribute('role','status');
 for(const [key,label] of [['unreviewed','All incomplete slots'],['all','All slots'],...Object.entries(labels)]){const op=make('option',label);op.value=key;filter.append(op)}
 for(const v of ['all','normal','shiny']){const op=make('option',v==='all'?'Both appearances':v);op.value=v;variant.append(op)}
 prev.type=next.type='button';host.append(intro,summary,unknown,filter,variant,search,status,list,prev,next);
 let page=0;
 function render(){
  const q=search.value.trim().toLowerCase(),rows=report.rows.filter(x=>(filter.value==='all'||(filter.value==='unreviewed'?x.status!=='reviewed':x.status===filter.value))&&(variant.value==='all'||variant.value===x.variant)&&(!q||String(x.id)===q||String(x.name||'').toLowerCase().includes(q)));
  const pages=Math.max(1,Math.ceil(rows.length/25));page=Math.max(0,Math.min(page,pages-1));status.textContent=rows.length+' slots · page '+(page+1)+' / '+pages;prev.disabled=page===0;next.disabled=page>=pages-1;
  list.replaceChildren(...rows.slice(page*25,page*25+25).map(x=>{
   const row=make('div'),label=make('p',x.name+' #'+x.id+' · form '+x.form+' · '+x.variant+' · '+labels[x.status]+' · '+x.iconCandidates+' icon / '+x.battleCandidates+' battle filename candidates'),button=make('button','Review artwork');
   button.type='button';button.onclick=()=>{if(!host.isConnected)return;const target=A.reviewTarget(v5Data('species')||[],x.id,x.form,x.variant);if(!target){status.textContent='Export changed; reopen the coverage review.';return}
    Object.assign(prefs(),{form:target.form,variant:target.variant});V().ui.referenceV5={kind:'species',q:String(target.id),page:0,filter:'all',selected:target.id};V().ui['detail:v5art'+target.id]=true;save();go('Adventure','Linked reference');
   };row.append(label,button);return row;
  }));
 }
 filter.onchange=variant.onchange=search.oninput=()=>{page=0;render()};prev.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()};render();
}
function bulkArtworkPanel(host,report,paths){
 const idx=A.index(paths),owner=state.current,make=(tag,txt)=>{const el=document.createElement(tag);if(txt!=null)el.textContent=txt;return el};
 const intro=make('p','Review up to eight unassigned slots per page. Choose the exact local file, inspect the actual preview, then confirm each selection. Existing associations are never overwritten; no filename suffix is treated as a form or shiny code.');
 const rows=report.rows.filter(x=>x.status==='needs-review'&&!Object.hasOwn(links(),A.key(x.id,x.form,x.variant))),search=make('input'),variant=make('select'),list=make('div'),status=make('p'),prev=make('button','Previous'),next=make('button','Next'),commit=make('button','Save reviewed selections');
 search.placeholder='Species name or ID';search.setAttribute('aria-label','Filter bulk artwork species');search.maxLength=80;variant.setAttribute('aria-label','Bulk review appearance');for(const v of ['all','normal','shiny']){const o=make('option',v);o.value=v;variant.append(o)}
 prev.type=next.type=commit.type='button';status.setAttribute('role','status');host.append(intro,search,variant,status,list,prev,next,commit);
 let page=0,revision=0,entries=[],busy=false;
 const active=()=>host.isConnected&&state.current===owner;

 function render(){
  if(busy||!active())return;const generation=++revision,q=search.value.trim().toLowerCase(),filtered=rows.filter(x=>(variant.value==='all'||x.variant===variant.value)&&(!q||String(x.id)===q||String(x.name).toLowerCase().includes(q))),pages=Math.max(1,Math.ceil(filtered.length/8));
  page=Math.max(0,Math.min(page,pages-1));entries=[];list.replaceChildren();status.textContent=filtered.length+' unassigned slots · page '+(page+1)+' / '+pages;prev.disabled=page===0;next.disabled=page>=pages-1;commit.disabled=!filtered.length;
  for(const x of filtered.slice(page*8,page*8+8)){
   const row=make('div'),title=make('b',x.name+' #'+x.id+' · form '+x.form+' · '+x.variant),kind=make('select'),query=make('input'),picker=make('select'),back=make('button','Previous files'),forward=make('button','Next files'),info=make('small'),preview=make('div'),label=make('label'),check=make('input');
   row.style.cssText='border-bottom:1px solid #8885;padding:10px 0';kind.setAttribute('aria-label','Artwork category for '+title.textContent);for(const v of ['all','icon','battle']){const op=make('option',v);op.value=v;kind.append(op)}query.placeholder='Filter filename';query.maxLength=200;query.setAttribute('aria-label','Filter candidate files');picker.setAttribute('aria-label','Choose exact artwork for '+title.textContent);check.type='checkbox';check.disabled=true;label.append(check,document.createTextNode(' I reviewed this exact form and appearance'));back.type=forward.type='button';
   const entry={x,picker,check,stamp:null,path:null,serial:0};entries.push(entry);let filePage=0;
   function files(){
    entry.serial++;entry.path=null;entry.stamp=null;check.checked=false;check.disabled=true;preview.replaceChildren();const result=A.indexedCandidatePage(idx,x.id,{kind:kind.value,query:query.value,page:filePage});filePage=result.page;picker.replaceChildren();const blank=make('option','Choose a file');blank.value='';picker.append(blank);
    for(const path of result.paths){const op=make('option',path);op.value=path;picker.append(op)}info.textContent=result.total+' candidates · file page '+(result.page+1)+' / '+result.pages;back.disabled=result.page===0;forward.disabled=result.page>=result.pages-1;
   }
   picker.onchange=async()=>{const serial=++entry.serial,path=picker.value;entry.stamp=null;entry.path=null;check.checked=false;check.disabled=true;preview.textContent=path?'Decoding local file…':'';if(!path)return;
    const current=()=>active()&&generation===revision&&serial===entry.serial&&picker.value===path;
    try{await withSprite(path,async(src,pixels)=>{if(src.width*src.height>4000000)throw Error('Sprite exceeds preview size limit');const crop=A.opaqueBounds(pixels,src.width,src.height,{x:0,y:0,w:src.width,h:src.height});if(!crop)throw Error('No visible sprite pixels');const stamp=await artworkFingerprint(src,pixels);if(!current())return;const size=A.fitFrame(src.width,src.height,144),canvas=make('canvas');canvas.width=size.width;canvas.height=size.height;canvas.style.cssText='image-rendering:pixelated;max-width:100%;height:auto';const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(src,0,0,size.width,size.height);preview.replaceChildren(canvas);entry.path=path;entry.stamp=stamp;check.disabled=false})}catch(e){if(current())preview.textContent=e.message}
   };
   kind.onchange=query.oninput=()=>{filePage=0;files()};back.onclick=()=>{filePage--;files()};forward.onclick=()=>{filePage++;files()};row.append(title,kind,query,picker,info,back,forward,preview,label);list.append(row);files();
  }
 }
 search.oninput=variant.onchange=()=>{page=0;render()};prev.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()};
 commit.onclick=async()=>{if(busy||!active())return;const chosen=entries.filter(e=>e.check.checked).map(e=>({id:e.x.id,form:e.x.form,variant:e.x.variant,path:e.path,confirmed:true,previewed:!!e.stamp,stamp:e.stamp}));if(!chosen.length)return alert('Confirm at least one previewed selection.');if(!confirm('Save '+chosen.length+' reviewed artwork associations?'))return;
  busy=true;commit.disabled=true;for(const el of host.querySelectorAll('input,select,button'))el.disabled=true;
  try{const fresh=await read(s=>s.getAllKeys());for(const c of chosen){const stamp=await withSprite(c.path,artworkFingerprint);if(stamp!==c.stamp)throw Error('An imported file changed; review the preview again.')}
   if(!active())return;const next=A.batchMappings(v5Data('species')||[],fresh,links(),chosen);V().artLinksV5=next;save();rerender();
  }catch(e){if(active()){alert(e.message);busy=false;for(const el of [search,variant])el.disabled=false;render()}}
 };render();
}
function duplicateAuditPanel(host){
 const owner=state.current,make=(tag,txt)=>{const el=document.createElement(tag);if(txt!=null)el.textContent=txt;return el},kind=make('select'),query=make('input'),pageInput=make('input'),pagesInput=make('input'),start=make('button','Scan selected pages'),cancel=make('button','Cancel scan'),status=make('p'),list=make('div');
 for(const k of ['all','monstericons','battlesprites','itemicons','trainersprites','overworldsprites']){const op=make('option',k);op.value=k;kind.append(op)}
 kind.setAttribute('aria-label','Sprite category');query.placeholder='Filename filter';query.maxLength=200;query.setAttribute('aria-label','Filename filter');pageInput.type='number';pageInput.min='1';pageInput.step='1';pageInput.value='1';pageInput.setAttribute('aria-label','Scan page number');pagesInput.type='number';pagesInput.min='1';pagesInput.max='10';pagesInput.step='1';pagesInput.value='5';pagesInput.setAttribute('aria-label','Number of consecutive pages');start.type=cancel.type='button';cancel.disabled=true;status.setAttribute('role','status');
 host.append(make('p','Compare exact decoded pixel content across 1–10 consecutive pages (up to 1,000 files). Transparent background RGB is ignored; dimensions are retained. Shared artwork is often intentional. No files are deleted, merged or assigned.'),kind,query,pageInput,make('label','Number of consecutive pages'),pagesInput,start,cancel,status,list);
 let generation=0;
 const active=g=>host.isConnected&&state.current===owner&&g===generation;
 const stop=()=>{generation++;start.disabled=false;cancel.disabled=true;kind.disabled=query.disabled=pageInput.disabled=pagesInput.disabled=false};
 cancel.onclick=()=>{stop();status.textContent='Scan canceled; no complete result.';list.replaceChildren()};
 start.onclick=async()=>{const g=++generation;start.disabled=true;cancel.disabled=false;kind.disabled=query.disabled=pageInput.disabled=pagesInput.disabled=true;list.replaceChildren();try{
  if(!globalThis.crypto?.subtle)throw Error('Secure browser context required for local pixel hashing');
  const keys=await read(s=>s.getAllKeys()),scope=A.duplicateScanBatch(keys,{kind:kind.value,query:query.value,page:Number(pageInput.value)-1,pages:Number(pagesInput.value)}),records=[],errors=[];
  if(!active(g))return;pageInput.value=String(scope.page+1);
  for(const [i,path] of scope.paths.entries()){
   if(!active(g))return;status.textContent='Scanning '+(i+1)+' / '+scope.paths.length+' · page '+(scope.page+1)+' / '+scope.pages;
   try{const digest=await withSprite(path,async(src,pixels)=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',A.canonicalPixels(pixels,src.width,src.height))),v=>v.toString(16).padStart(2,'0')).join(''));records.push({path,digest})}catch(e){errors.push({path,message:e.message})}
  }
  if(!active(g))return;const groups=A.duplicateGroups(records);status.textContent=records.length+' decoded · '+errors.length+' skipped · '+groups.length+' identical pixel groups across pages '+(scope.page+1)+'–'+(scope.endPage+1)+' / '+scope.pages+' ('+scope.total+' matching files).';
  for(const group of groups){const d=make('details'),summary=make('summary',group.length+' identical images'),preview=make('div');d.append(summary,preview);for(const path of group){const label=make('p',path);label.style.overflowWrap='anywhere';d.append(label)}d.ontoggle=()=>{if(d.open&&!preview.hasChildNodes())show(preview,group[0],owner,true,false)};list.append(d)}
  if(errors.length){const d=make('details');d.append(make('summary','Skipped files'));for(const e of errors)d.append(make('p',e.path+' · '+e.message));list.append(d)}
 }catch(e){if(active(g))status.textContent=e.message}finally{if(active(g))stop()}};
}
function normalizedFrame(src,bounds){
 const size=A.fitFrame(bounds.w,bounds.h,24),cv=document.createElement('canvas');cv.width=cv.height=24;const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=false;ctx.drawImage(src,bounds.x,bounds.y,bounds.w,bounds.h,Math.floor((24-size.width)/2),Math.floor((24-size.height)/2),size.width,size.height);return ctx.getImageData(0,0,24,24).data;
}
function frameSnapshot(pixels){
 const cv=document.createElement('canvas');cv.width=cv.height=24;cv.style.cssText='width:72px;height:72px;image-rendering:pixelated';const ctx=cv.getContext('2d'),im=ctx.createImageData(24,24);im.data.set(pixels);ctx.putImageData(im,0,0);return cv;
}
function similarityAuditPanel(host){
 const owner=state.current,make=(tag,txt)=>{const el=document.createElement(tag);if(txt!=null)el.textContent=txt;return el},seed=make('input'),seedFrame=make('input'),split=make('input'),splitLabel=make('label'),category=make('select'),filter=make('input'),page=make('input'),run=make('button','Compare local sprites'),cancel=make('button','Cancel'),status=make('p'),output=make('div');
 seed.placeholder='Exact imported seed sprite path';seed.maxLength=200;seed.setAttribute('aria-label','Seed sprite path');filter.placeholder='Narrow filename filter';filter.maxLength=200;filter.setAttribute('aria-label','Candidate filename filter');
 seedFrame.type='number';seedFrame.min='1';seedFrame.max='64';seedFrame.step='1';seedFrame.placeholder='Whole image';seedFrame.setAttribute('aria-label','Seed frame number, optional');split.type='checkbox';split.checked=true;splitLabel.append(split,document.createTextNode(' Compare individually reviewed sheet frames'));
 for(const k of ['monstericons','battlesprites','itemicons','trainersprites','overworldsprites']){const op=make('option',k);op.value=k;category.append(op)}
 category.setAttribute('aria-label','Candidate category');page.type='number';page.min='1';page.step='1';page.value='1';page.setAttribute('aria-label','Candidate page');run.type=cancel.type='button';cancel.disabled=true;status.setAttribute('role','status');
 host.append(make('p','Compare a whole image or one numbered frame from a reviewed sheet. Up to 100 files and 200 nonempty candidate frames. Unreviewed files are compared whole; stale layouts are skipped. Comparisons preserve aspect ratio and check horizontal mirrors. Results are visual clues only.'),seed,make('label','Optional seed frame (1–64)'),seedFrame,splitLabel,category,filter,page,run,cancel,status,output);
 let generation=0;const active=g=>host.isConnected&&state.current===owner&&generation===g,controls=[seed,seedFrame,split,category,filter,page];
 function unlock(){run.disabled=false;cancel.disabled=true;for(const e of controls)e.disabled=false}
 cancel.onclick=()=>{generation++;unlock();status.textContent='Comparison canceled.';output.replaceChildren()};
 const normalized=(path,splitFrames)=>withSprite(path,(src,pixels)=>A.comparisonFrames(path,src.width,src.height,pixels,layouts()[path],splitFrames).map(f=>({path,frameIndex:f.frameIndex,pixels:normalizedFrame(src,f.crop)})));
 const label=r=>r.path+(r.frameIndex===null?' · whole image':' · frame '+(r.frameIndex+1));
 run.onclick=async()=>{const g=++generation;run.disabled=true;cancel.disabled=false;for(const e of controls)e.disabled=true;output.replaceChildren();try{
  const keys=await read(s=>s.getAllKeys()),path=seed.value.trim();if(!keys.includes(path)||!/^sprites\//i.test(path)||!/\.png$/i.test(path))throw Error('Choose an exact imported sprite path');
  const index=seedFrame.value===''?null:Number(seedFrame.value)-1;if(index!==null&&(!Number.isSafeInteger(index)||index<0||index>=64))throw Error('Choose a frame from 1–64');
  const seeds=await normalized(path,index!==null),base=seeds.find(f=>f.frameIndex===index);if(!base)throw Error('Seed frame unavailable; review the grid and choose a nonempty frame');
  const scope=A.duplicateScanScope(keys,{kind:category.value,query:filter.value,page:Number(page.value)-1}),candidates=[];let skipped=0,files=0,capped=false;
  if(!active(g))return;page.value=String(scope.page+1);
  for(const [i,p] of scope.paths.entries()){if(!active(g))return;status.textContent='Comparing file '+(i+1)+' / '+scope.paths.length+' · '+candidates.length+' frames';try{const frames=await normalized(p,split.checked);files++;for(const f of frames){if(f.path===base.path&&f.frameIndex===base.frameIndex)continue;if(candidates.length===200){capped=true;break}candidates.push(f)}}catch{skipped++}if(capped)break}
  if(!active(g))return;const result=A.similarFrames(base,candidates);status.textContent=result.length+' suggestions · '+candidates.length+' frames · '+files+' files decoded · '+skipped+' skipped · page '+(scope.page+1)+' / '+scope.pages+(capped?' · frame cap reached; narrow filter':'');
  const baseRow=make('div');baseRow.append(make('b','Selected reference: '+label(base)),frameSnapshot(base.pixels));output.append(baseRow);
  for(const r of result){const row=make('div'),f=candidates.find(x=>x.path===r.path&&x.frameIndex===r.frameIndex),desc=make('p',label(r)+' · visual distance '+r.distance.toFixed(3)+' · '+r.orientation);desc.style.overflowWrap='anywhere';row.append(frameSnapshot(f.pixels),desc);output.append(row)}
 }catch(e){if(active(g))status.textContent=e.message}finally{if(active(g))unlock()}};
}
function revalidatePanel(host,report){
 const owner=state.current,make=(tag,txt)=>{const el=document.createElement(tag);if(txt!=null)el.textContent=txt;return el};
 const rows=report.needsReview.flatMap(x=>x.refs.filter(r=>r.needsReview).map(r=>({...r,path:x.path,present:x.present})));
 host.append(make('p',rows.length+' stale reviews in this profile. Open each original review; no automatic approval.'));
 let page=0;const list=make('div'),status=make('p'),prev=make('button','Previous'),next=make('button','Next');prev.type=next.type='button';host.append(status,list,prev,next);
 function render(){list.replaceChildren();const pages=Math.max(1,Math.ceil(rows.length/25));page=Math.max(0,Math.min(page,pages-1));status.textContent='Page '+(page+1)+' / '+pages;prev.disabled=page===0;next.disabled=page>=pages-1;
 for(const r of rows.slice(page*25,page*25+25)){const row=make('div'),label=make('p',r.kind+' · '+r.key+' · '+r.path+(r.present?'':' · file unavailable')),button=make('button','Open original review');button.type='button';label.style.overflowWrap='anywhere';row.append(label,button);list.append(row);
 button.onclick=()=>{if(!host.isConnected||state.current!==owner)return;
  if(r.kind==='species'){const [id,form,variant]=r.key.split(':'),t=A.reviewTarget(v5Data('species')||[],Number(id),Number(form),variant);if(!t)return alert('Species or form unavailable in current export.');Object.assign(prefs(),{form:t.form,variant:t.variant});V().ui.referenceV5={kind:'species',q:String(t.id),page:0,filter:'all',selected:t.id};V().ui['detail:v5art'+t.id]=true;save();go('Adventure','Linked reference')}
  else if(r.kind==='sheet'){const l=layouts()[r.key];if(!l||l.path!==r.path)return alert('Saved layout changed.');V().ui.spriteSheetV5={path:l.path,columns:l.columns,rows:l.rows};save();rerender();queueMicrotask(()=>document.querySelector('[data-sheet-review]')?.scrollIntoView({block:'center'}))}
  else if(r.kind==='npc'){let ids;try{ids=JSON.parse(r.key)}catch{return alert('Invalid trainer reference.')}const hit=A.trainerReference(typeof V5Routes==='undefined'?[]:V5Routes,ids[0],ids[1]);if(!hit)return alert('Canonical trainer unavailable.');if(typeof window.v5OpenAreaCheckpoint==='function')window.v5OpenAreaCheckpoint(JSON.stringify([ids[0],'trainers',ids[1]]));else alert('Open the corresponding trainer in Route library.')}
 };
 }}
 prev.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()};render();
}
function resourceAuditPanel(report){
 const list=(title,rows,render)=>'<details><summary>'+esc(title)+' ('+rows.length+')</summary>'+rows.slice(0,100).map(render).join('')+(rows.length>100?'<p>First 100 shown; full metadata in coverage export.</p>':'')+'</details>';
 const missing=(title,rows)=>list(title,rows,x=>'<p>'+esc(x.name+' #'+x.id)+'</p>');
 const associations=(title,rows)=>list(title,rows,x=>'<p style="overflow-wrap:anywhere">'+esc(x.path+' · '+x.refs.map(r=>r.kind+' '+r.key+(r.needsReview?' (revalidate)':'')).join(' / '))+'</p>');
 return '<h3>Imported sprite categories</h3>'+Object.entries(report.categories).map(([k,n])=>'<p>'+esc(k)+' · '+n+' files</p>').join('')+missing('Species without icon filenames',report.missingIcons)+missing('Species without battle sprite filenames',report.missingBattleSprites)+missing('Items without exact icon paths',report.missingItemIcons)+associations('Shared artwork paths (not necessarily errors)',report.sharedPaths)+associations('Associated files unavailable',report.unavailable)+associations('Changed or deleted resource — revalidate',report.needsReview);
}
function artworkSourcePanel(){return card('Bundled and private artwork sources','<p><label class="check"><input type="checkbox" data-external-artwork '+(V().ui.externalArtworkV5!==false?'checked':'')+'> Show external official artwork automatically</label></p><p><small>Images load directly from PokéAPI’s GitHub host; the host can see your network address. Disable to use private/local artwork and original symbols only. '+esc(V5ArtworkSources.credit)+'</small></p>'+V5ArtworkSources.catalog().map(s=>'<div class="vrow"><div><b>'+esc(s.name)+'</b><small>'+esc(({bundled:'Bundled','bundled-partial':'Partial built-in coverage','private-only':'Private local only','rights-review':'Distribution rights unresolved','reference-only':'External reference only'})[s.status])+'</small><p>'+esc(s.scope)+'</p>'+(s.url?L(s.url,'Source policy or reference'):'')+'</div></div>').join('')+'<p><small>Interface icons are not Pokémon sprites. No external sprite downloads are performed automatically.</small></p>')}
document.addEventListener('change',e=>{if(!e.target.matches('[data-external-artwork]'))return;V().ui.externalArtworkV5=e.target.checked;save();rerender()});
// Defer expensive controls until the corresponding section opens; retain eager summary/export.
function lazyAuditPanel(host,owner,build){
 const detail=host?.closest('details');if(!detail)return;
 let built=false;
 const open=()=>{
  if(built||!detail.open||!host.isConnected||state.current!==owner)return;
  built=true;detail.removeEventListener('toggle',open);
  try{build(host)}catch(e){host.textContent=e.message}
 };
 detail.addEventListener('toggle',open);open();
}
function auditPanel(){const id='v5-art-audit-'+(++seq),owner=state.current;queueMicrotask(async()=>{const el=document.getElementById(id);if(!el)return;try{const keys=await read(s=>s.getAllKeys());if(!el.isConnected||state.current!==owner)return;const r=A.coverage(v5Data('species')||[],v5Data('items')||[],keys),sp=r.species.filter(x=>x.candidates),it=r.items.filter(x=>x.available);const forms=A.formCoverage(v5Data('species')||[],keys,links()),resources=A.resourceAudit(v5Data('species')||[],v5Data('items')||[],keys,links(),npcLinks(),layouts());el.innerHTML='<p>Species with filename candidates: '+sp.length+' / '+r.species.length+' · Items with exact icon paths: '+it.length+' / '+r.items.length+'</p><p>Filename candidates are not confirmed forms, genders or shiny variants. Unmatched IDs are retained.</p><details><summary>Unmatched species (first 100)</summary>'+r.species.filter(x=>!x.candidates).slice(0,100).map(x=>'<p>'+esc(x.name+' #'+x.id)+'</p>').join('')+'</details><details><summary>Unmatched items (first 100)</summary>'+r.items.filter(x=>!x.available).slice(0,100).map(x=>'<p>'+esc(x.name+' #'+x.id)+'</p>').join('')+'</details>'+resourceAuditPanel(resources)+'<details><summary>Revalidate changed artwork</summary><div data-art-revalidate></div></details><details><summary>Scan duplicate image content</summary><div data-art-duplicates></div></details><details><summary>Find visually similar sprite files</summary><div data-art-similar></div></details><h3>Form and appearance review queue</h3><div data-art-form-coverage></div><details><summary>Bulk review unassigned artwork</summary><div data-art-bulk></div></details><button type="button" id="v5-art-audit-export">Export coverage JSON</button>';lazyAuditPanel(el.querySelector('[data-art-revalidate]'),owner,host=>revalidatePanel(host,resources));lazyAuditPanel(el.querySelector('[data-art-duplicates]'),owner,duplicateAuditPanel);lazyAuditPanel(el.querySelector('[data-art-similar]'),owner,similarityAuditPanel);formCoveragePanel(el.querySelector('[data-art-form-coverage]'),forms);lazyAuditPanel(el.querySelector('[data-art-bulk]'),owner,host=>bulkArtworkPanel(host,forms,keys));el.querySelector('#v5-art-audit-export').onclick=()=>downloadText('pokemmo-artwork-coverage.json',JSON.stringify({...r,formCoverage:forms,resources},null,2),'application/json')}catch(e){if(el.isConnected)el.textContent=e.message}});return section('Artwork coverage','Artwork source and coverage review; no images exported by the audit.')+artworkSourcePanel()+card('Coverage against official exports','<div id="'+id+'">Checking local files…</div>')}
moduleTabs.Settings.push('Artwork coverage');renderers['Artwork coverage']=auditPanel;new MutationObserver(release).observe(document.body,{childList:true,subtree:true});function rosterSprite(x,slot={}){if(!x)return '';const r=A.rosterArtwork(x,slot,links());if(r.status==='secret')return '<small>Secret Shiny artwork not verified</small>';if(r.status==='unknown-form')return '<small>Form artwork not confirmed</small>'+candidateIcon(x.id);return r.path?target(r.path)+(r.status==='reference'?'<small>Normal reference artwork · battle appearance not recorded</small>':''):'<small>Sprite not linked</small>'+candidateIcon(x.id)}
const npcLinks=()=>V().drafts.npcSpriteLinksV5??={};
const npcKey=(r,t)=>JSON.stringify([r.id,t.id]);
function compact(path){return path?target(path,true):''}
const artworkCatalogFor=A.artworkCatalogCache();
function artworkCatalog(){return artworkCatalogFor(state.current,v5Data('species'),v5Data('items'))}
function itemById(id){const x=artworkCatalog().itemById(id);return (x?publicItemArt(x.name):'')||compact(A.itemPath(x))}
function referenceSpecies(id,form=0){const x=artworkCatalog().speciesById(id);const path=x?A.reviewedSpeciesPath(x,form,'normal',links()):null;return path?compact(path)+'<small>Normal reference</small>':''}
function singleFormReference(id){const x=artworkCatalog().speciesById(id);if(!x)return '';const forms=Array.isArray(x.forms)?x.forms:[];return forms.length===1?referenceSpecies(id,forms[0].form_id):''}
function namedSpecies(name){const p=artworkCatalog().namedSpecies(name);return (p?singleFormReference(p.id):'')||(typeof name==='string'&&name.trim()?V5ReferenceIcons.icon('species'):'')}
// Optional icon only for an exact imported species name; do not classify arbitrary report text.
function knownSpeciesReference(name){const index=artworkCatalog(),match=index.quote(name),p=match?.kind==='species'?index.speciesById(match.id):null;return p?namedSpecies(p.name):''}
function heldSprite(record){return compact(artworkCatalog().held(record))}
function marketReference(name){const sp=v5Data('species'),items=v5Data('items');if(!Array.isArray(sp)||!Array.isArray(items))return '';const match=artworkCatalog().quote(name);if(!match)return '';return match.kind==='item'?compact(match.path)+'<small>Item reference</small>':namedSpecies(name)}
function ownedSprite(record,appearance=A.observedAppearance(record)){const x=artworkCatalog().speciesById(record?.species_id);const path=x?A.ownedArtwork(x,{...record,appearance},links()):null;return compact(path)}
function areaItem(item){const x=artworkCatalog().itemMatch(item),path=x&&A.itemPath(x),external=item.identityUnknown?'':publicItemArt(item.name);if(external)return external;return path?compact(path):V5ReferenceIcons.collectible(item)}
function areaSpecies(id){const x=artworkCatalog().speciesById(id);if(!x)return '';const f=x.forms?.length===1?x.forms[0].form_id:null;const path=A.reviewedSpeciesPath(x,f,'normal',links());return path?compact(path)+'<small>Normal reference</small>':candidateIcon(x.id,true)}
const mapFacings=()=>V().drafts.mapArtworkFacingsV5??={};
function markerFacingControl(map,index,links){
 const match=A.markerArtwork(map,index,links,v5Data('items')||[],npcLinks()),key=A.markerFacingKey(map,index);
 if(!key||match?.kind!=='trainer')return '';
 const layout=layouts()[match.path],directions=['north','east','south','west'].filter(d=>Number.isSafeInteger(layout?.directions?.[d]));
 if(!directions.length)return '';
 const owner=state.current,id='v5-art-facing-'+(++seq);
 queueMicrotask(()=>{const host=document.getElementById(id);if(!host||state.current!==owner)return;
  const label=document.createElement('label'),picker=document.createElement('select');label.textContent='Artwork facing (visual only) ';
  for(const d of ['',...directions]){const opt=document.createElement('option');opt.value=d;opt.textContent=d||'Representative frame';picker.append(opt)}
  const saved=mapFacings()[key];if(saved?.path===match.path&&directions.includes(saved.direction))picker.value=saved.direction;
  picker.onchange=()=>{if(!host.isConnected||state.current!==owner)return;const prefs=mapFacings();if(!picker.value)delete prefs[key];else{if(!directions.includes(picker.value))return;if(!Object.hasOwn(prefs,key)&&Object.keys(prefs).length>=1000){alert('Artwork facing limit reached; remove an old selection first.');return}prefs[key]={path:match.path,direction:picker.value}}save();rerender()};
  label.append(picker);host.append(label);
 });
 return '<div id="'+id+'"></div>';
}
function mapOverlay(map,links,indices){
 const plan=A.mapArtworkPlan(map,links,v5Data('items')||[],npcLinks(),indices),owner=state.current,id='v5-art-map-'+(++seq);
 queueMicrotask(async()=>{
  const host=document.getElementById(id);if(!host)return;
  const active=()=>host.isConnected&&state.current===owner,prepared=[];
  const arrange=()=>{if(!active())return;const placement=A.mapArtworkPlacement(prepared,host.clientWidth,host.clientHeight);
   const shown=new Set(placement.rows.map(r=>r.index));for(const p of prepared)p.canvas.hidden=!shown.has(p.index);
   for(const row of placement.rows){const canvas=row.canvas;canvas.style.left=row.left+'px';canvas.style.top=row.top+'px';canvas.style.width=row.width+'px';canvas.style.height=row.height+'px'}
  };
  for(const row of plan.rows){
   if(!active())break;
   try{
    const layout=layouts()[row.path];
    if(row.kind==='trainer'&&layout?.displayFrame==null)continue;
    await withSprite(row.path,(src,pixels)=>{
     if(!active())return;
     const facing=mapFacings()[A.markerFacingKey(map,row.index)],direction=facing?.path===row.path?facing.direction:null;
     let frame=layout?.displayFrame;if(direction&&['north','east','south','west'].includes(direction)&&Number.isSafeInteger(layout?.directions?.[direction])){try{A.displayFrame(row.path,src.width,src.height,pixels,layout,layout.directions[direction]);frame=layout.directions[direction]}catch{}}
     const crop=frame!=null?A.displayFrame(row.path,src.width,src.height,pixels,layout,frame):A.opaqueBounds(pixels,src.width,src.height,{x:0,y:0,w:src.width,h:src.height});
     if(!crop)return;
     const size=A.fitFrame(crop.w,crop.h,32),canvas=document.createElement('canvas');
     canvas.width=size.width;canvas.height=size.height;canvas.hidden=true;canvas.style.cssText='position:absolute;max-width:none;image-rendering:pixelated;pointer-events:none;filter:drop-shadow(0 1px 2px #000)';
     const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(src,crop.x,crop.y,crop.w,crop.h,0,0,size.width,size.height);host.append(canvas);prepared.push({...row,w:crop.w,h:crop.h,canvas});
    });
   }catch{}
  }
  if(!active())return;arrange();
  if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(arrange);observer.observe(host);mapObservers.set(host,observer)}
 });
 return {html:'<div id="'+id+'" aria-hidden="true" style="position:absolute;inset:0;pointer-events:none;overflow:hidden"></div>',omitted:plan.omitted};
}
function mapMarkerArtwork(map,index,links){const match=A.markerArtwork(map,index,links,v5Data('items')||[],npcLinks());return match?compact(match.path):''}
function linkedTrainer(areaId,trainerId){const hit=A.trainerReference(typeof V5Routes==='undefined'?[]:V5Routes,areaId,trainerId);return hit?linkedNpc(hit.route,hit.trainer):''}
function linkedNpc(r,t){const path=A.reviewedNpcPath(r,t,npcLinks());return path?compact(path):V5ReferenceIcons.icon('trainer')}
function openNpcPicker(button){
 const form=button.closest('form'),panel=form?.querySelector('[data-npc-art-picker]'),owner=state.current;
 if(!panel)return;
 if(!panel.hidden){panel.hidden=true;panel.replaceChildren();button.textContent='Browse local sprites';button.setAttribute('aria-expanded','false');return}
 panel.hidden=false;button.textContent='Close sprite browser';button.setAttribute('aria-expanded','true');
 const make=(tag,text)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;return el};
 const kind=make('select'),filter=make('input'),status=make('p'),results=make('div'),prev=make('button','Previous'),next=make('button','Next');
 kind.setAttribute('aria-label','Sprite category');filter.setAttribute('aria-label','Filter sprite filenames');filter.placeholder='Filter by filename or ID';filter.maxLength=200;
 for(const [value,label] of [['all','All NPC sprites'],['trainer','Trainer portraits'],['overworld','Overworld sprites']]){const option=make('option',label);option.value=value;kind.append(option)}
 prev.type=next.type='button';prev.disabled=next.disabled=true;status.setAttribute('role','status');
 results.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px';
 panel.append(kind,filter,status,results,prev,next);
 let paths=[],page=0,loaded=false;
 const active=()=>panel.isConnected&&!panel.hidden&&state.current===owner&&panel.contains(status);
 function render(){if(!active()||!loaded)return;
 const result=A.npcSpriteSearch(paths,{kind:kind.value,query:filter.value,page});page=result.page;
 status.textContent=result.total?result.total+' local matches · page '+(page+1)+' / '+result.pages:'No matching local sprites';
 prev.disabled=page===0;next.disabled=page+1>=result.pages;results.replaceChildren();
 for(const path of result.paths){const tile=make('div'),preview=make('div','Loading local artwork…'),label=make('small',path),choose=make('button','Use this path');label.style.overflowWrap='anywhere';choose.type='button';tile.append(preview,label,choose);results.append(tile);show(preview,path,owner);
 choose.onclick=()=>{if(!active())return;const field=form.querySelector('[name="path"]'),confirmed=form.querySelector('[name="confirmed"]');if(!field||!confirmed)return;field.value=path;confirmed.checked=false;status.textContent='Selected '+path+' — review evidence and confirm before saving.';field.focus()};}
 }
 kind.onchange=filter.oninput=()=>{page=0;render()};prev.onclick=()=>{page--;render()};next.onclick=()=>{page++;render()};
 status.textContent='Loading private sprite filenames…';
 read(s=>s.getAllKeys()).then(keys=>{if(!active())return;paths=keys;loaded=true;render()},()=>{if(active())status.textContent='Private sprite library unavailable'});
}
document.addEventListener('click',e=>{const b=e.target.closest('[data-npc-art-browse]');if(b)openNpcPicker(b)});
// Reuse the owner’s explicitly reviewed overworld association, not a
// name-matched portrait or a public download.
if(typeof window!=='undefined')window.v5GuideNpcAppearance=function(route,trainer){
 const path=A.reviewedNpcPath(route,trainer,npcLinks());
 return path&&A.npcSpritePaths([path],'overworld').length?compact(path):'';
};

function npcAppearance(r,t){const k=npcKey(r,t),m=npcLinks()[k],path=A.reviewedNpcPath(r,t,npcLinks());return details('Local trainer appearance','<p>Appearance only. Shared sprites do not identify an individual NPC or establish location, roster or battle stage.</p>'+(m?(path?compact(path)+'<p>'+esc(path+' · '+m.evidence)+'</p>':'<p>Saved association is invalid or stale; review again.</p>')+'<button type="button" data-npc-art-remove="'+esc(k)+'">Remove appearance link</button>':'')+'<form data-npc-art="1"><input type="hidden" name="key" value="'+esc(k)+'">'+field('path','Exact imported trainer / overworld sprite path',m?.path||'','text','required maxlength="200"')+'<button type="button" data-npc-art-browse aria-expanded="false">Browse local sprites</button><div data-npc-art-picker hidden></div>'+field('evidence','Observed appearance evidence',m?.evidence||'','text','required maxlength="300"')+'<label class="check"><input name="confirmed" type="checkbox" required> I reviewed the actual sprite and NPC appearance.</label><button type="submit">Save appearance association</button></form>'+btn('go','Browse imported sprite files','Settings|Private assets'),'v5-npc-art-'+k)}
document.addEventListener('input',e=>{
 const field=e.target,form=field.closest?.('form[data-npc-art]');
 if(form&&(field.name==='path'||field.name==='evidence'))form.elements.namedItem('confirmed').checked=false;
});
document.addEventListener('submit',async e=>{if(!e.target.dataset.npcArt)return;e.preventDefault();const owner=state.current,f=formData(e.target);try{const [rid,tid]=JSON.parse(f.key),r=V5Routes.find(x=>x.id===rid),t=r?.trainers.find(x=>x.id===tid),paths=await read(s=>s.getAllKeys());if(owner!==state.current||!e.target.isConnected)return;const live=formData(e.target);if(live.key!==f.key||live.path!==f.path||live.evidence!==f.evidence||live.confirmed!==true)return;const m=A.npcSpriteLink(r,t,f.path,paths,f.evidence,f.confirmed===true);npcLinks()[npcKey(r,t)]=m;save();rerender()}catch(err){alert(err.message)}});
document.addEventListener('click',e=>{const b=e.target.closest('[data-npc-art-remove]');if(!b)return;delete npcLinks()[b.dataset.npcArtRemove];save();rerender()});

async function recordingCandidates(kind,route,query,trainerId='',starter=''){
 const owner=state.current,paths=await read(s=>s.getAllKeys());if(owner!==state.current)throw Error('Profile changed');
 const species=v5Data('species')||[],items=v5Data('items')||[],assignment=V5Locations.encounterAssignments(V5Routes,species,V().drafts.areaEncounterLinksV5||[]),local=V5Locations.areaCollection(route,species,p().dex||{},V().routeChecksV5||{},V5RouteTools,assignment).pokemon;
 return A.recordingCandidates({kind,route,species,items,localPokemon:local,npcLinks:npcLinks(),artLinks:links(),paths,query,trainerId,starter});
}
const layouts=()=>V().drafts.spriteSheetLayoutsV5??={};
async function withSprite(path,fn){
 const r=await readArtwork(path);if(!r||r.kind!=='image'||!r.blob)throw Error('Sprite unavailable locally');const url=URL.createObjectURL(r.blob);
 try{const img=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('Sprite decoding failed'));i.src=url});if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>4000000)throw Error('Sprite exceeds supported pixel dimensions');const src=document.createElement('canvas');src.width=img.naturalWidth;src.height=img.naturalHeight;const ctx=src.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);return fn(src,ctx.getImageData(0,0,src.width,src.height).data)}finally{URL.revokeObjectURL(url)}
}
async function recordingFrames(path,size){
 const layout=layouts()[path];return withSprite(path,(src,pixels)=>{
 const cells=layout?A.reviewedSheetCells(path,src.width,src.height,layout):A.sheetCells(src.width,src.height,1,1),out=document.createElement('canvas');out.width=out.height=size;const d=out.getContext('2d',{willReadFrequently:true});d.imageSmoothingEnabled=false;const frames=[];
 for(const cell of cells){const b=A.opaqueBounds(pixels,src.width,src.height,cell);if(!b)continue;d.clearRect(0,0,size,size);d.drawImage(src,b.x,b.y,b.w,b.h,0,0,size,size);frames.push({frameIndex:cell.index,pixels:d.getImageData(0,0,size,size).data,layout:layout?'Reviewed grid':'Whole PNG (grid unreviewed)'})}
 if(!frames.length)throw Error('No opaque sprite frames');return frames
 });
}
async function recordingSprite(path,size){return (await recordingFrames(path,size))[0].pixels}
function sheetPanel(){
 const f=V().ui.spriteSheetV5??={},id='v5-sheet-preview-'+(++seq),saved=layouts()[f.path],owner=state.current;
 if(f.path)queueMicrotask(async()=>{
  const el=document.getElementById(id);if(!el)return;
  try{await withSprite(f.path,(src,pixels)=>{
   if(!el.isConnected||state.current!==owner)return;
   const columns=f.columns??1,rows=f.rows??1,cells=A.sheetCells(src.width,src.height,columns,rows);
   const proposed={path:f.path,width:src.width,height:src.height,columns,rows,confirmed:true};
   el.textContent=src.width+' × '+src.height+' · '+cells.length+' proposed cells';
   const scale=Math.min(6,450/Math.max(src.width,src.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(src.width*scale));canvas.height=Math.max(1,Math.round(src.height*scale));canvas.style.maxWidth='100%';
   const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(src,0,0,canvas.width,canvas.height);ctx.strokeStyle='#ffcc33';for(const cell of cells)ctx.strokeRect(cell.x*canvas.width/src.width,cell.y*canvas.height/src.height,cell.w*canvas.width/src.width,cell.h*canvas.height/src.height);el.append(canvas);
   const nonempty=cells.filter(x=>A.opaqueBounds(pixels,src.width,src.height,x));el.append(document.createTextNode(' · '+nonempty.length+' nonempty cells'));
   const select=document.createElement('select');select.setAttribute('aria-label','Choose display frame');
   const empty=document.createElement('option');empty.value='';empty.textContent='Keep whole sheet for display';select.append(empty);
   for(const c of nonempty){const option=document.createElement('option');option.value=String(c.index);option.textContent='Frame '+(c.index+1)+' · row '+(Math.floor(c.index/columns)+1)+', column '+(c.index%columns+1);select.append(option)}
   if(saved?.path===f.path&&saved.width===src.width&&saved.height===src.height&&saved.columns===columns&&saved.rows===rows&&nonempty.some(c=>c.index===saved.displayFrame))select.value=String(saved.displayFrame);
   const preview=document.createElement('div'),saveButton=document.createElement('button');saveButton.type='button';saveButton.textContent='Confirm displayed grid and frame';el.append(select,preview,saveButton);
   function draw(){preview.replaceChildren();if(select.value===''){preview.textContent='Whole sheet display';return}
    const b=A.displayFrame(f.path,src.width,src.height,pixels,proposed,Number(select.value)),size=A.fitFrame(b.w,b.h,144),frame=document.createElement('canvas');frame.width=size.width;frame.height=size.height;frame.style.cssText='max-width:100%;height:auto;image-rendering:pixelated';frame.setAttribute('role','img');frame.setAttribute('aria-label','Selected sprite frame');const d=frame.getContext('2d');d.imageSmoothingEnabled=false;d.drawImage(src,b.x,b.y,b.w,b.h,0,0,size.width,size.height);preview.append(frame);
   }
   select.onchange=draw;draw();
   const directionGroup=document.createElement('details'),directionTitle=document.createElement('summary'),directionFields={},directionPreview=document.createElement('div');
   directionTitle.textContent='Review optional facing frames';directionGroup.append(directionTitle,document.createTextNode('Choose the actual orientation from the sheet. No direction is inferred from frame order. Leave unknown directions blank.'));
   for(const direction of ['north','east','south','west']){
    const label=document.createElement('label'),picker=document.createElement('select');label.textContent=direction+' ';picker.setAttribute('aria-label',direction+' facing frame');
    const unset=document.createElement('option');unset.value='';unset.textContent='Not reviewed';picker.append(unset);
    for(const cell of nonempty){const option=document.createElement('option');option.value=String(cell.index);option.textContent='Frame '+(cell.index+1);picker.append(option)}
    if(saved?.path===f.path&&saved.width===src.width&&saved.height===src.height&&saved.columns===columns&&saved.rows===rows&&nonempty.some(cell=>cell.index===saved.directions?.[direction]))picker.value=String(saved.directions[direction]);
    label.append(picker);directionGroup.append(label);directionFields[direction]=picker;
   }
   directionGroup.append(directionPreview);el.insertBefore(directionGroup,saveButton);
   const selectedDirections=()=>Object.fromEntries(Object.entries(directionFields).filter(([,picker])=>picker.value!=='').map(([direction,picker])=>[direction,Number(picker.value)]));
   const renderDirections=()=>{directionPreview.replaceChildren();for(const [direction,index] of Object.entries(A.directionalFrames(f.path,src.width,src.height,pixels,proposed,selectedDirections()))){
    const crop=A.displayFrame(f.path,src.width,src.height,pixels,proposed,index),size=A.fitFrame(crop.w,crop.h,64),label=document.createElement('div'),frame=document.createElement('canvas');label.textContent=direction+' · frame '+(index+1)+' ';frame.width=size.width;frame.height=size.height;frame.style.cssText='image-rendering:pixelated;vertical-align:middle';const ctx=frame.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(src,crop.x,crop.y,crop.w,crop.h,0,0,size.width,size.height);label.append(frame);directionPreview.append(label);
   }};
   for(const picker of Object.values(directionFields))picker.onchange=renderDirections;renderDirections();
   const suggest=document.createElement('button'),suggestions=document.createElement('div');suggest.type='button';suggest.textContent='Compare selected frame with other cells';directionGroup.append(suggest,suggestions);
   suggest.onclick=()=>{suggestions.replaceChildren();try{if(select.value==='')throw Error('Select a representative frame first');const frames=A.comparisonFrames(f.path,src.width,src.height,pixels,proposed,true).map(x=>({path:f.path,frameIndex:x.frameIndex,pixels:normalizedFrame(src,x.crop)})),seed=frames.find(x=>x.frameIndex===Number(select.value));if(!seed)throw Error('Choose a nonempty frame');
    const rows=A.similarFrames(seed,frames),note=document.createElement('p');note.textContent='Similar cells only; no compass direction is inferred. '+rows.length+' close candidates.';suggestions.append(note);
    for(const r of rows){const row=document.createElement('div'),label=document.createElement('span'),frame=frames.find(x=>x.frameIndex===r.frameIndex);label.textContent='Frame '+(r.frameIndex+1)+' · '+r.orientation+' · distance '+r.distance.toFixed(3);row.append(frameSnapshot(frame.pixels),label);suggestions.append(row)}
   }catch(e){suggestions.textContent=e.message}};
   select.addEventListener('change',()=>suggestions.replaceChildren());


   const animLabel=document.createElement('label'),animInput=document.createElement('input'),durationLabel=document.createElement('label'),duration=document.createElement('input'),animPreview=document.createElement('div'),previewButton=document.createElement('button');
   animLabel.textContent='Optional animation: ordered frame numbers (e.g. 1, 3, 2)';animInput.type='text';animInput.maxLength=160;animInput.placeholder='Leave blank for static artwork';animLabel.append(animInput);
   durationLabel.textContent='Milliseconds per frame';duration.type='number';duration.min='100';duration.max='1000';duration.step='1';duration.value='250';durationLabel.append(duration);
   if(saved?.path===f.path&&saved.width===src.width&&saved.height===src.height&&saved.columns===columns&&saved.rows===rows&&saved.animation){animInput.value=Array.isArray(saved.animation.frames)?saved.animation.frames.map(i=>i+1).join(', '):'';duration.value=String(saved.animation.intervalMs??250)}
   previewButton.type='button';previewButton.textContent='Preview animation sequence';el.insertBefore(animLabel,saveButton);el.insertBefore(durationLabel,saveButton);el.insertBefore(previewButton,saveButton);el.insertBefore(animPreview,saveButton);
   const inputAnimation=()=>animInput.value.trim()?A.animationInput(animInput.value,Number(duration.value)):null;
   const clearPreview=()=>{if(playing?.host===animPreview)stopAnimation();animPreview.replaceChildren()};
   animInput.oninput=duration.oninput=clearPreview;
   previewButton.onclick=()=>{clearPreview();try{const animation=inputAnimation();if(!animation)throw Error('Enter a sequence first');if(select.value==='')throw Error('Choose a static display frame first');animationControl(animPreview,src,A.animationPlan(f.path,src.width,src.height,pixels,proposed,animation),owner)}catch(err){animPreview.textContent=err.message}};

   saveButton.onclick=async()=>{const selected=select.value===''?null:Number(select.value);saveButton.disabled=true;try{const animation=inputAnimation(),directions=selectedDirections();if(animation&&selected===null)throw Error('Choose a static display frame before saving animation');
    const paths=await read(s=>s.getAllKeys()),m=await withSprite(f.path,(fresh,px)=>{if(fresh.width!==src.width||fresh.height!==src.height)throw Error('Image dimensions changed; preview again');const m=A.sheetLayout(f.path,paths,fresh.width,fresh.height,columns,rows,true);if(selected!==null)A.displayFrame(f.path,fresh.width,fresh.height,px,m,selected);if(animation)A.animationPlan(f.path,fresh.width,fresh.height,px,m,animation);return {...m,displayFrame:selected,animation,directions:A.directionalFrames(f.path,fresh.width,fresh.height,px,m,directions)}});
    if(!el.isConnected||state.current!==owner)return;if(!confirm('Confirm this reviewed grid, display frame and any selected animation or facing frames?'))return;layouts()[m.path]=m;save();rerender();
   }catch(err){if(el.isConnected&&state.current===owner)alert(err.message)}finally{saveButton.disabled=false}};
  })}catch(err){if(el.isConnected&&state.current===owner)el.textContent=err.message}
 });
 return card('Review sprite-sheet layout','<p>Preview equal-sized cells before confirming. Select a nonempty representative frame for cards, or keep the whole image. Optional animation uses only your explicitly ordered frames and timing. Playback is manual, never automatic.</p><form data-sheet-review="1">'+grid(field('path','Exact imported sprite path',f.path||'','text','required maxlength="200"')+field('columns','Columns',f.columns??1,'number','min="1" max="64" required')+field('rows','Rows',f.rows??1,'number','min="1" max="64" required'))+'<button type="submit">Preview grid</button></form><div id="'+id+'"></div>'+(saved?'<p>Saved: '+esc(saved.columns+' × '+saved.rows+(saved.displayFrame!=null?' · display frame '+(saved.displayFrame+1):' · whole sheet'))+'</p><button type="button" id="v5-sheet-remove">Remove saved grid</button>':'')+'<p>'+Object.keys(layouts()).length+' reviewed sheet layouts stored locally.</p>');
}
document.addEventListener('submit',e=>{if(!e.target.dataset.sheetReview)return;e.preventDefault();const f=formData(e.target);V().ui.spriteSheetV5={path:String(f.path).trim(),columns:Number(f.columns),rows:Number(f.rows)};save();rerender()});
document.addEventListener('click',e=>{const b=e.target.closest('#v5-sheet-remove');if(!b)return;const f=V().ui.spriteSheetV5||{};delete layouts()[f.path];save();rerender()});
const oldArtwork=renderers['Artwork coverage'];renderers['Artwork coverage']=()=>oldArtwork()+sheetPanel();

return {item,pokemon,trackerIcon,rosterSprite,areaItem,areaSpecies,itemById,referenceSpecies,namedSpecies,knownSpeciesReference,singleFormReference,ownedSprite,heldSprite,marketReference,npcAppearance,linkedNpc,linkedTrainer,mapMarkerArtwork,mapOverlay,markerFacingControl,recordingCandidates,recordingSprite,recordingFrames};
})();
