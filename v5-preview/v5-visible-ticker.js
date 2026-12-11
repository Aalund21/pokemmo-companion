/* One wall-clock foreground timer, no game, network or persistence dependencies. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else {
  const ticker=api.create({visible:!document.hidden,onError:e=>console.error('Foreground timer failed',e)});
  root.V5VisibleTicker={...api,add:ticker.add};
  document.addEventListener('visibilitychange',()=>ticker.setVisible(!document.hidden));
  window.addEventListener('pagehide',()=>ticker.setVisible(false));
  window.addEventListener('pageshow',()=>ticker.setVisible(!document.hidden));
 }
})(globalThis,function(){
 'use strict';
 function create({now=Date.now,set=setTimeout,clear=clearTimeout,visible=true,onError=()=>{}}={}){
  const tasks=new Set();let timer=null,lastTime=now();
  // Align common cadences even when modules register at different times.
  const nextAt=(time,period)=>(Math.floor(time/period)+1)*period;
  function plan(){
   if(timer!==null){clear(timer);timer=null}
   if(!visible||!tasks.size)return;
   let at=Infinity;for(const t of tasks)at=Math.min(at,t.at);
   timer=set(wake,Math.max(0,at-now()));
  }
  function dispatch(task,time){
   task.at=nextAt(time,task.period);
   try{const result=task.run(time);if(result&&typeof result.then==='function')result.catch(onError)}
   catch(e){onError(e)}
  }
  function wake(){
   timer=null;
   if(!visible)return;
   const time=now(),rewound=time<lastTime;lastTime=time;
   for(const t of tasks)if(visible&&(rewound||t.at<=time))dispatch(t,time);
   plan();
  }
  function add(period,run){
   if(!Number.isSafeInteger(period)||period<250||period>86400000||typeof run!=='function')throw Error('Invalid foreground timer');
   const task={period,run,at:nextAt(now(),period)};tasks.add(task);plan();
   return ()=>{tasks.delete(task);plan()};
  }
  function setVisible(next){
   next=Boolean(next);
   if(next===visible)return;
   visible=next;
   if(visible){const time=now();lastTime=time;for(const t of tasks)if(visible)dispatch(t,time)}
   plan();
  }
  return {add,setVisible};
 }
 function countdownEdges(){
  let prior=new WeakMap(),pending=false;
  function observe(nodes,now,onTick){
   if(!onTick){prior=new WeakMap();pending=false}
   for(const node of nodes){
    const target=Number(node.dataset.countdown);
    if(!Number.isFinite(target))continue;
    if(target>now){prior.set(node,target);continue}
    if(onTick&&prior.get(node)===target)pending=true;
    prior.delete(node);
   }
   return pending;
  }
  return {observe,clear:()=>{pending=false}};
 }
 return {create,countdownEdges};
});
