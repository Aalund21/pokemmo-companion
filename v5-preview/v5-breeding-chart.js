// Same-page overview shared by the template and inventory plans. Does not change the plan.
const V5BreedingChart=(()=>{
 const ns='http://www.w3.org/2000/svg';
 let active;
 function open(trigger,{nodes,current,card}) {
  if(!nodes.length||nodes.length>255||typeof HTMLDialogElement==='undefined')return;
  const by=new Map(nodes.map((n,i)=>[n.id,{...n,i}]));
  const used=new Set(nodes.flatMap(n=>n.parents));
  let slots=0,deepest=0;
  const plotted=new Map(),edges=[];
  function plot(n,depth) {
   if(depth>12||plotted.has(n.id))return;
   deepest=Math.max(deepest,depth);
   const point={...n,depth};plotted.set(n.id,point);
   const parents=n.parents.map(id=>by.get(id)).filter(Boolean).map(p=>plot(p,depth+1)).filter(Boolean);
   point.x=parents.length?parents.reduce((sum,p)=>sum+p.x,0)/parents.length:slots++;
   for(const p of parents)edges.push([point,p]);
   return point;
  }
  for(const n of by.values())if(!used.has(n.id))plot(n,0);
  if(!plotted.size)return;
  active?.close();
  const controller=new AbortController(),{signal}=controller;
  const d=document.createElement('dialog');active=d;d.className='breed-chart-dialog';
  d.setAttribute('aria-labelledby','breed-chart-heading');
  d.innerHTML='<header><h2 id="breed-chart-heading">Entire breeding flowchart</h2><button type="button" autofocus>Close</button></header>'+
   '<p>Start at the bottom; follow the lines up to the final pairing. Hover, tap, or press and hold a step to magnify it.</p>'+
   '<div class="breed-chart-board" aria-label="Breeding step diagram"></div>'+
   '<label class="breed-chart-picker">Magnify step <select aria-label="Magnify step" data-v5-native-select></select></label>'+
   '<section class="breed-chart-detail" aria-label="Magnified step"></section>';
  const close=d.querySelector('header button'),board=d.querySelector('.breed-chart-board'),sel=d.querySelector('select'),detail=d.querySelector('.breed-chart-detail');
  const height=(deepest+1)*33+6,position=p=>[(p.x+.5)*1000/slots,p.depth*33+19];
  board.style.height=height+'px';
  board.style.setProperty('--breed-chart-node-width',Math.min(96,Math.floor(960/slots)/10)+'%');
  const art=document.createElementNS(ns,'svg');
  art.setAttribute('aria-hidden','true');art.setAttribute('viewBox','0 0 1000 '+height);art.setAttribute('preserveAspectRatio','none');board.append(art);
  for(const [to,from] of edges){
   const [x,y]=position(to),[a,b]=position(from);
   const edge=document.createElementNS(ns,'path');
   edge.setAttribute('d','M '+a+' '+(b-10)+' V '+(y+16.5)+' H '+x+' V '+(y+10));art.append(edge);
  }
  const buttons=[];
  let shown=-1,press=null;
  function show(i){
   const node=nodes[i];if(!node||!buttons[i]||shown===i)return;
   buttons[shown]?.setAttribute('aria-pressed','false');buttons[i].setAttribute('aria-pressed','true');
   shown=i;sel.value=String(i);detail.innerHTML='<h3>Step '+(i+1)+' / '+nodes.length+'</h3>'+card(i);detail.scrollTop=0;
  }
  function cancelPress(){if(press)clearTimeout(press.timer);press=null}
  for(const [i,n] of nodes.entries()){
   const p=plotted.get(n.id);if(!p)continue;
   const [x,y]=position(p),btn=document.createElement('button');
   btn.type='button';btn.textContent=String(i+1);btn.style.left=x/10+'%';btn.style.top=y+'px';
   btn.setAttribute('aria-label','Step '+(i+1)+(used.has(n.id)?'':', final pairing'));
   btn.setAttribute('aria-pressed','false');
   if(!used.has(n.id))btn.dataset.finalPairing='';
   btn.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')show(i)},{signal});
   btn.addEventListener('focus',()=>show(i),{signal});
   btn.addEventListener('click',()=>show(i),{signal});
   btn.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse'||!e.isPrimary)return;
    cancelPress();
    press={id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{press=null;show(i)},420)};
   },{signal});
   btn.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
   board.append(btn);buttons[i]=btn;sel.add(new Option('Step '+(i+1)+(used.has(n.id)?'':' · Final pairing'),String(i)));
  }
  d.addEventListener('pointermove',e=>{if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)cancelPress()},{signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])d.addEventListener(type,cancelPress,{signal});
  sel.addEventListener('change',()=>show(Number(sel.value)),{signal});
  detail.addEventListener('click',e=>{
   const jump=e.target.closest('[data-guided-breed-step]');if(!jump)return;
   const target=buttons[Number(jump.dataset.guidedBreedStep)];
   if(target){e.stopPropagation();target.focus({preventScroll:true});}
  },{signal});
  close.addEventListener('click',()=>d.close(),{signal});
  const observer=new MutationObserver(()=>{if(!trigger.isConnected)d.close()});
  d.addEventListener('close',()=>{
   cancelPress();controller.abort();observer.disconnect();d.remove();
   if(active===d){active=null;if(trigger.isConnected)trigger.focus({preventScroll:true});}
  },{once:true});
  show(buttons[current]?current:Number(sel.options[0].value));
  document.body.append(d);d.showModal();
  const content=document.getElementById('content');
  if(content)observer.observe(content,{childList:true,subtree:true});
 }
 return {open};
})();
