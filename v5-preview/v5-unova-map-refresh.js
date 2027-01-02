/* Read-only Unova release client. Never mix numeric image IDs across archive releases. */
(function(root){
 'use strict';
 const {withDeadline,throwIfAborted}=typeof module==='object'&&module.exports?require('./v5-map-request.js'):root.V5MapRequest;
 const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x),prefix='/api/unova-map/';
 function imageUrl(catalog,id){
  if(!Number.isSafeInteger(id)||id<0||id>=3000)throw Error('Invalid map image');
  if(catalog.release===undefined)return prefix+'v122/image/'+id;
  if(!digest(catalog.release))throw Error('Invalid Unova release');
  return prefix+'current/image/'+id+'?release='+catalog.release;
 }
 function validate(catalog,active){
  if(!catalog||catalog.version!=='v122'||!Array.isArray(catalog.areas)||catalog.areas.length>500||!Array.isArray(catalog.regional))throw Error('Invalid Unova catalog');
  if(active?!digest(catalog.release):catalog.release!==undefined)throw Error('Invalid Unova release identity');
  if(catalog.areas.some(a=>!a||typeof a.name!=='string'||!Array.isArray(a.views)||a.views.some(v=>!v||typeof v.label!=='string'||!Number.isSafeInteger(v.zone)||!Array.isArray(v.cells)||v.markers!==undefined&&!Array.isArray(v.markers))))throw Error('Invalid Unova area');
  if(catalog.regional.some(m=>!m||typeof m.matrix!=='string'||!Array.isArray(m.cells)||!Array.isArray(m.labels)||m.access!==undefined&&!Array.isArray(m.access)))throw Error('Invalid Unova regional layout');
  return catalog;
 }
 function createClient(fetcher,readJson){
  const request=(path,signal)=>fetcher(prefix+path,{credentials:'same-origin',redirect:'error',cache:'no-cache',signal});
  const read=async(path,signal,active)=>{
   const res=await request(path,signal);
   if(!res.ok){await res.body?.cancel().catch(()=>{});const e=Error('Hosted map unavailable ('+res.status+').');e.status=res.status;throw e}
   const catalog=validate(await readJson(res),active);throwIfAborted(signal);return catalog;
  };
  return {
   async initial(signal){
    try{return await read('current/catalog',signal,true)}
    catch(e){if(signal?.aborted||![404,503].includes(e.status))throw e;return read('v122/catalog',signal,false)}
   },
   async catalog(signal){return read('current/catalog',signal,true)},
   async release(signal){const res=await request('current/release',signal);if(!res.ok){await res.body?.cancel().catch(()=>{});throw Error('Unova release unavailable')};const x=await readJson(res);if(!digest(x?.release))throw Error('Invalid Unova release');return x.release}
  };
 }
 function watch({client,release,onChange,visible=()=>true,doc=null,pollMs=30000,now=Date.now}){
  // An undefined release is the validated, pinned v122 fallback. Poll for
  // an available current catalog without mixing its image IDs with v122.
  if(release!==undefined&&!digest(release))throw Error('Invalid Unova release');
  let current=release,closed=false,pending=null,controller=null,last=-Infinity;
  function refresh(){
   if(closed||!visible())return Promise.resolve(false);
   if(pending)return pending;
   if(now()-last<1000)return Promise.resolve(false);
   last=now();controller=new AbortController();
   pending=withDeadline(controller.signal,20000,async signal=>{
    const next=await client.release(signal);if(closed||signal.aborted||!visible()||next===current)return false;
    const catalog=await client.catalog(signal);if(closed||signal.aborted||!visible()||catalog.release!==next)return false;
    onChange(catalog);current=next;return true;
   }).catch(()=>false).finally(()=>{pending=null;controller=null});
   return pending;
  }
  const timer=pollMs>0?setInterval(()=>void refresh(),pollMs):null;
  const visibility=()=>{if(!doc?.hidden)void refresh()};doc?.addEventListener('visibilitychange',visibility);
  return {refresh,dispose(){closed=true;if(timer!==null)clearInterval(timer);doc?.removeEventListener('visibilitychange',visibility);controller?.abort()}};
 }
 const api={createClient,imageUrl,validate,watch};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.V5UnovaMapRefresh=api;
})(globalThis);
