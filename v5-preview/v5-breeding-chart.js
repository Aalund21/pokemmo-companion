// Same-page overview shared by the template and inventory plans. Does not change the plan.
const V5BreedingChart=(()=>{
 const ns='http://www.w3.org/2000/svg';
 const layers=['#137858','#345a94','#74429a','#855713','#9a3d60','#256775'];
 let active;
 // All label text is escaped by the caller. Art slots intentionally load no assets.
 function preview({parents,offspring,note,status=''}) {
  const tile=(p,role,attr)=>'<section class="breed-chart-tile" '+attr+'><div class="breed-chart-id">'+
   '<span class="breed-chart-art" data-breed-image-slot aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 16l4-5 4 4 3-3 5 6H4z"/><circle cx="16.5" cy="7.5" r="2.2"/></svg></span>'+
   '<div><h4>'+role+' <small>'+p.name+'</small></h4><small>'+p.description+'</small></div></div>'+
   p.stats+'<div class="breed-chart-meta">'+(p.meta||'')+'</div></section>';
  return '<div class="breed-chart-pairs">'+tile(parents[0],'Parent A','data-breed-parent="A"')+
   tile(parents[1],'Parent B','data-breed-parent="B"')+'</div>'+
   '<div class="breed-chart-arrow" aria-hidden="true">↓</div>'+
   tile(offspring,'Expected offspring','data-breed-offspring')+
   '<p class="breed-chart-note">'+(status?'<b>'+status+'</b> · ':'')+note+'</p>';
 }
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
   '<p>Colors group pairing layers. Tap, hold, or hover a step; the final pair is at the top.</p>'+
   '<div class="breed-chart-layout"><div class="breed-chart-board" role="group" aria-label="Breeding steps"></div>'+
   '<section class="breed-chart-detail" aria-label="Magnified step"><div class="breed-chart-stepbar">'+
   '<h3></h3><div><button type="button" data-breed-chart-shift="-1" aria-label="Previous step">‹</button> '+
   '<button type="button" data-breed-chart-shift="1" aria-label="Next step">›</button></div></div><div data-breed-chart-preview></div></section></div>';
  const close=d.querySelector('header button'),board=d.querySelector('.breed-chart-board'),detail=d.querySelector('.breed-chart-detail');
  const heading=detail.querySelector('h3'),previewSlot=detail.querySelector('[data-breed-chart-preview]'),shifts=[...detail.querySelectorAll('[data-breed-chart-shift]')];
  const count=deepest+1,height=count*28+4,position=p=>[(p.x+.5)*1000/slots,p.depth*28+16];
  board.style.setProperty('--breed-chart-height',height+'px');
  board.style.setProperty('--breed-chart-row',(100/count)+'%');
  board.style.setProperty('--breed-chart-label',Math.min(100,66/slots)+'cqw');
  board.style.setProperty('--breed-chart-node-width',Math.min(96,Math.floor(960/slots)/10)+'%');
  const art=document.createElementNS(ns,'svg');
  art.setAttribute('aria-hidden','true');art.setAttribute('viewBox','0 0 1000 '+height);art.setAttribute('preserveAspectRatio','none');board.append(art);
  for(const [to,from] of edges){
   const [x,y]=position(to),[a,b]=position(from);
   const edge=document.createElementNS(ns,'path');
   edge.setAttribute('d','M '+a+' '+(b-9)+' V '+(y+14)+' H '+x+' V '+(y+9));art.append(edge);
  }
  const buttons=[];
  let shown=-1,press=null;
  function show(i){
   const node=nodes[i];if(!node||!buttons[i]||shown===i)return;
   if(buttons[shown]){buttons[shown].setAttribute('aria-pressed','false');buttons[shown].tabIndex=-1;}
   buttons[i].setAttribute('aria-pressed','true');buttons[i].tabIndex=0;
   shown=i;heading.textContent='Step '+(i+1)+' / '+nodes.length;
   for(const shift of shifts)shift.setAttribute('aria-disabled',(!buttons[i+Number(shift.dataset.breedChartShift)]).toString());
   previewSlot.innerHTML=card(i);
  }
  function cancelPress(){if(press)clearTimeout(press.timer);press=null}
  for(const [i,n] of nodes.entries()){
   const p=plotted.get(n.id);if(!p)continue;
   const [x,y]=position(p),btn=document.createElement('button');
   btn.type='button';btn.textContent=String(i+1);btn.style.left=x/10+'%';btn.style.top=(100*y/height)+'%';
   btn.style.setProperty('--breed-chart-layer',layers[p.depth%layers.length]);
   btn.dataset.breedChartLayer=p.depth;btn.tabIndex=-1;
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
   board.append(btn);buttons[i]=btn;
  }
  d.addEventListener('pointermove',e=>{if(press?.id===e.pointerId&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)cancelPress()},{signal});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])d.addEventListener(type,cancelPress,{signal});
  board.addEventListener('keydown',e=>{
   const next={ArrowRight:shown+1,ArrowDown:shown+1,ArrowLeft:shown-1,ArrowUp:shown-1,Home:0,End:buttons.length-1}[e.key];
   if(next===undefined)return;e.preventDefault();buttons[next]?.focus({preventScroll:true});
  },{signal});
  detail.addEventListener('click',e=>{
   const shift=e.target.closest('[data-breed-chart-shift]');
   if(shift){show(shown+Number(shift.dataset.breedChartShift));return}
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
  show(buttons[current]?current:buttons.findIndex(Boolean));
  document.body.append(d);d.showModal();
  const content=document.getElementById('content');
  if(content)observer.observe(content,{childList:true,subtree:true});
 }
 return {open,preview};
})();
