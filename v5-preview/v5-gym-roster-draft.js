/* Character-local roster notes: no roster prediction, I/O or state mutation. */
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5GymRosterDraft=api;
})(globalThis,function(){
 'use strict';
 const MAX_NAMES=6,MAX_LENGTH=60;
 // Match the deployed exact-form matcher; punctuation folding can collapse distinct evidence.
 const key=value=>typeof value==='string'?value.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase():'';
 const identity=value=>{const n=key(value);return ['rotom (frost)','rotom-frost','rotom frost'].includes(n)?'frost rotom':n};
 function clean(raw){
  if(typeof raw!=='string')return null;
  const name=raw.trim();
  return name.length<=MAX_LENGTH&&/[\p{L}\p{N}]/u.test(name)&&!/[\x00-\x1f\x7f]/.test(name)?name:null;
 }
 function recover(raw){
  const names=[],seen=new Set();let ignored=0;
  if(!Array.isArray(raw))return {names,ignored:raw==null?0:1};
  for(const value of raw){
   const n=clean(value),k=identity(n);
   if(n===null||seen.has(k)||names.length===MAX_NAMES){ignored++;continue}
   names.push(n);seen.add(k);
  }
  return {names,ignored};
 }
 function add(raw,value){
  const n=clean(value);
  if(n===null)return {ok:false,reason:'Enter an observed Pokémon name.'};
  const {names}=recover(raw),k=identity(n);
  if(names.some(x=>identity(x)===k))return {ok:true,names,added:false};
  if(names.length===MAX_NAMES)return {ok:false,reason:'Remove an observation or reset before adding another.'};
  return {ok:true,names:[...names,n],added:true};
 }
 function remove(raw,i){
  const {names}=recover(raw);
  if(!Number.isInteger(i)||i<0||i>=names.length)return {ok:false};
  return {ok:true,names:names.filter((_,at)=>at!==i)};
 }
 return {recover,add,remove};
});
