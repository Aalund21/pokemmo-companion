/* Bounded read-only map request lifetimes, including older mobile browsers. */
(function(root){
 'use strict';
 function aborted(signal){
  const reason=signal?.reason;
  if(reason!==undefined)return reason;
  const e=Error('Map request cancelled');e.name='AbortError';return e;
 }
 function throwIfAborted(signal){if(signal?.aborted)throw aborted(signal)}
 function withDeadline(parent,ms,work){
  if(!Number.isSafeInteger(ms)||ms<1||ms>120000||typeof work!=='function')return Promise.reject(Error('Invalid map request deadline'));
  if(parent?.aborted)return Promise.reject(aborted(parent));
  const child=new AbortController();let timer,done=false;
  const cleanup=()=>{if(done)return;done=true;clearTimeout(timer);parent?.removeEventListener('abort',onParent);child.signal.removeEventListener('abort',onChild)};
  let rejectAbort;
  const cancelled=new Promise((_,reject)=>{rejectAbort=reject});
  const onChild=()=>rejectAbort(aborted(child.signal));
  const onParent=()=>child.abort(aborted(parent));
  child.signal.addEventListener('abort',onChild,{once:true});
  parent?.addEventListener('abort',onParent,{once:true});
  timer=setTimeout(()=>{const e=Error('Map request timed out');e.name='TimeoutError';child.abort(e)},ms);
  let result;
  try{throwIfAborted(parent);result=work(child.signal)}catch(e){result=Promise.reject(e)}
  // Race even a poorly behaved fetch adapter which ignores cancellation.
  // Late rejections are consumed by Promise.race; successful reads clean up
  // immediately rather than retaining one timeout/listener for every tile.
  return Promise.race([result,cancelled]).then(value=>{throwIfAborted(child.signal);return value}).finally(cleanup);
 }
 // A persistent same-origin map iframe is hidden when the player changes
 // tabs. Browsers do not report that through document.visibilityState.
 function mapFrame(doc){try{return doc?.defaultView?.frameElement||null}catch{return null}}
 function mapVisible(doc){return !doc?.hidden&&mapFrame(doc)?.hidden!==true}
 function observeMapVisibility(doc,callback){
  if(!doc)return ()=>{};
  doc.addEventListener('visibilitychange',callback);
  const frame=mapFrame(doc),Observer=doc.defaultView?.MutationObserver;
  const observer=frame&&Observer?new Observer(callback):null;
  observer?.observe(frame,{attributes:true,attributeFilter:['hidden']});
  return ()=>{doc.removeEventListener('visibilitychange',callback);observer?.disconnect()};
 }
 // Both native map formats share one bounded release-check lifecycle.
 // The adapters retain their own exact payload validation and rendering.
 function watchMapRelease({release,readRelease,readPayload,onChange,acceptPayload=()=>true,visible=()=>true,doc=null,pollMs=30000,deadlineMs=15000,now=Date.now}){
  let current=release,closed=false,pending=null,controller=null,last=-Infinity;
  const available=()=>!closed&&mapVisible(doc)&&visible();
  function refresh(){
   if(!available())return Promise.resolve(false);
   if(pending)return pending;
   if(now()-last<1000)return Promise.resolve(false);
   last=now();controller=new AbortController();
   pending=withDeadline(controller.signal,deadlineMs,async signal=>{
    const next=await readRelease(signal);if(signal.aborted||!available()||next===current)return false;
    const payload=await readPayload(next,signal);if(signal.aborted||!available()||!acceptPayload(payload,next))return false;
    await onChange(next,payload,signal);if(signal.aborted||!available())return false;
    current=next;return true;
   }).catch(()=>false).finally(()=>{pending=null;controller=null});
   return pending;
  }
  function visibility(){
   if(!available()){
    if(!closed){last=-Infinity;controller?.abort()}
    return;
   }
   // A hide/show can happen before an aborted request finishes its cleanup.
   // Wait only for that bounded cleanup, then immediately check the release.
   if(pending&&controller?.signal.aborted){void pending.then(()=>refresh());return}
   void refresh();
  }
  const timer=pollMs>0?setInterval(()=>void refresh(),pollMs):null;
  const stopVisibility=observeMapVisibility(doc,visibility);
  return {refresh,dispose(){if(closed)return;closed=true;if(timer!==null)clearInterval(timer);stopVisibility();controller?.abort()}};
 }
 const api={withDeadline,throwIfAborted,mapVisible,observeMapVisibility,watchMapRelease};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.V5MapRequest=api;
})(globalThis);
