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
 const api={withDeadline,throwIfAborted};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.V5MapRequest=api;
})(globalThis);
