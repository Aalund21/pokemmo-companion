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
 // A persistent map iframe can be hidden directly, by its parent card,
 // or by a closed sighting disclosure. None of those necessarily changes
 // the child document's visibilityState. Never treat a closed disclosure
 // as a live map; the first summary itself remains visible.
 function mapFrame(doc){try{return doc?.defaultView?.frameElement||null}catch{return null}}
 function mapVisible(doc){
  if(doc?.hidden)return false;
  const frame=mapFrame(doc);if(!frame)return true;
  if(frame.isConnected===false)return false;
  for(let node=frame;node;node=node.parentElement){
   if(node.hidden===true)return false;
   if(node.tagName==='DETAILS'&&!node.open){
    const summary=Array.from(node.children||[]).find(el=>el.tagName==='SUMMARY');
    if(!summary?.contains(frame))return false;
   }
  }
  if(frame.getClientRects&&frame.getClientRects().length===0)return false;
  const style=frame.ownerDocument?.defaultView?.getComputedStyle?.(frame);
  return style?.visibility!=='hidden'&&style?.visibility!=='collapse';
 }
 function observeMapVisibility(doc,callback){
  if(!doc)return ()=>{};
  const frame=mapFrame(doc),owner=frame?.ownerDocument?.defaultView,Observer=owner?.MutationObserver||doc.defaultView?.MutationObserver;
  let last=mapVisible(doc);
  // Ancestor classes and style often change for unrelated card updates.
  // Only a real visibility transition may wake or cancel map work.
  const notify=()=>{const next=mapVisible(doc);if(next!==last){last=next;callback()}};
  doc.addEventListener('visibilitychange',notify);
  const observer=frame&&Observer?new Observer(notify):null;
  for(let node=frame;node;node=node.parentElement)observer?.observe(node,{attributes:true,attributeFilter:['hidden','open','class','style']});
  owner?.addEventListener('resize',notify);
  return ()=>{doc.removeEventListener('visibilitychange',notify);observer?.disconnect();owner?.removeEventListener('resize',notify)};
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
