// Same-page overview shared by the template and inventory plans. Does not change the plan.
const V5BreedingChart=(()=>{
 const ns='http://www.w3.org/2000/svg';
 const labels=['HP','Atk','Def','SpA','SpD','Spe'];
 const statColors=['#147d52','#aa3939','#a85b22','#7951a0','#947016','#23649c'];
 // Brighter plot colors keep 31-IV dots distinct without reducing held-chip text contrast.
 const pipColors=['#39ee98','#ff646f','#ff9a49','#cb94ff','#ffdf50','#59bbff'];
 function heldSignal(name,stat){
  if(typeof name!=='string'||!name.trim()||/^(?:none|no item|final result)$/i.test(name.trim()))return null;
  if(Number.isInteger(stat)&&stat>=0&&stat<labels.length)return {name,code:labels[stat],ink:statColors[stat]};
  if(name==='Everstone')return {name,code:'E',ink:'#087c91'};
  return {name,code:name==='Light Ball'?'LB':/incense/i.test(name)?'Inc':'•',ink:'#465365'};
 }
 let active;
 // The caller provides escaped text and artwork through the existing artwork pipeline.
 function preview({parents,offspring,note,status=''}) {
  const tile=(p,role,attr,result=false)=>'<section class="breed-chart-tile" '+attr+'><div class="breed-chart-id">'+
   (p.art||'')+
   '<div><h4>'+role+' <small>'+p.name+'</small></h4></div>'+(result?(p.step||''):'')+'</div><small class="breed-chart-description">'+p.description+'</small>'+
   p.stats+'<div class="breed-chart-meta">'+(p.meta||'')+'</div></section>';
  return '<div class="breed-chart-pairs">'+tile(parents[0],'Parent A','data-breed-parent="A"')+
   tile(parents[1],'Parent B','data-breed-parent="B"')+'</div>'+
   '<div class="breed-chart-arrow" aria-hidden="true">↓</div>'+
   tile(offspring,'Expected offspring','data-breed-offspring',true)+
   '<p class="breed-chart-note">'+(status?'<b>'+status+'</b> · ':'')+note+'</p>';
 }
 // Aggregate consumed items and starting leaves only; a Pokémon produced
 // inside the tree is never a second shopping requirement.
 function shoppingSummary(itemUses,startingParents){
  const aggregate=(rows,key)=>{
   const buckets=new Map();
   for(const row of rows){
    const id=key(row),entry=buckets.get(id)||{...row,qty:0};
    entry.qty++;buckets.set(id,entry);
   }
   return [...buckets.values()].map(row=>({...row,subtotal:row.unitPrice==null?null:row.unitPrice*row.qty}));
  };
  const items=aggregate(itemUses,r=>JSON.stringify([r.name,r.unitPrice]))
   .sort((a,b)=>b.qty-a.qty||a.name.localeCompare(b.name));
  const parents=aggregate(startingParents,r=>JSON.stringify([r.family,r.groups,r.gender,r.ivs,r.nature,r.unitPrice]))
   .sort((a,b)=>Number(!!b.family)-Number(!!a.family)||b.qty-a.qty||a.gender.localeCompare(b.gender));
  const cost=rows=>rows.every(r=>r.subtotal!==null)?rows.reduce((sum,r)=>sum+r.subtotal,0):null;
  return {items,parents,itemCount:itemUses.length,parentCount:startingParents.length,itemCost:cost(items),parentCost:cost(parents)};
 }
 function renderShopping(panel,kind,shop){
  const currency=n=>n==null?'Not priced':'¥'+n.toLocaleString();
  const isItem=kind==='items',rows=isItem?shop.items:shop.parents;
  const add=(tag,value,parent=panel)=>{
   const el=document.createElement(tag);el.textContent=value;parent.append(el);return el;
  };
  panel.replaceChildren();
  add('p',isItem
   ?shop.itemCount+' items required · '+(shop.itemCost==null?'Total incomplete · '+currency(rows.reduce((n,r)=>n+(r.subtotal??0),0))+' priced':'Est. '+currency(shop.itemCost))
   :shop.parentCount+' Pokémon to buy or farm · '+(shop.parentCost==null?'Budget incomplete':'Est. '+currency(shop.parentCost)+' if buying'));
  add('small',isItem
   ?'Whole plan, before subtracting items you own. Prices come from Edit target & costs, not live listings. Daycare fees are separate.'
   :'Starting parents only. Any listed egg group works; named families are required.');
  const list=add('ul','');list.className='breed-shopping-rows';
  for(const row of rows){
   const li=add('li','',list),info=add('div','',li);
   if(isItem){
    const name=add('strong',row.name,info);
    const ink=heldSignal(row.name,row.stat)?.ink;
    if(ink){name.className='breed-flow-held';name.style.setProperty('--breed-ink',ink)}
    add('small',row.unitPrice==null?'Set a unit price in Edit target & costs':currency(row.unitPrice)+' each · '+currency(row.subtotal)+' subtotal',info);
   }else{
    const name=add('strong','',info);
    if(['Female','Male'].includes(row.gender)&&typeof v5GenderIcon==='function'){
     name.innerHTML=v5GenderIcon(row.gender.toLowerCase())+' ';
     add('span',row.gender+' ',name).className='breed-parent-gender';
    }else name.append(document.createTextNode(row.gender+' '));
    name.append(document.createTextNode(row.family||'Compatible breeder'));
    add('small',row.groups.length?row.groups.join(' or '):'Egg group not verified',info);
    const traits=add('div','',info);traits.className='breed-parent-traits';
    for(const stat of row.ivs){
     const iv=add('span','31 '+labels[stat]+' IV',traits);
     iv.dataset.breedParentIv=stat;iv.style.setProperty('--breed-iv-ink',pipColors[stat]);
    }
    if(!row.ivs.length)add('span','Any IV',traits);
    if(row.nature)add('span',row.nature,traits);
    if(row.unitPrice!=null)add('small',currency(row.unitPrice)+' each · '+currency(row.subtotal),info);
   }
   add('b','×'+row.qty,li);
  }
  if(!rows.length)add('p',isItem?'No held items needed.':'No outside parents needed.');
 }
 function open(trigger,{nodes,current,card,shopping}) {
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
  d.innerHTML='<header><h2 id="breed-chart-heading">Entire breeding flowchart</h2><button type="button" data-breed-chart-close autofocus>Close</button></header>'+
   (shopping?'<div class="breed-shopping-actions" role="group" aria-label="Plan shopping"><button type="button" data-breed-shopping="items" aria-label="Item shopping list" aria-pressed="false">Items <b>'+shopping.itemCount+'</b></button><button type="button" data-breed-shopping="parents" aria-label="Starting parent shopping list" aria-pressed="false">Parents <b>'+shopping.parentCount+'</b></button></div>':'')+
   '<p data-breed-chart-hint>Tap a step. Bright dots mark 31 IVs; the chip below shows the offspring’s next held item.</p>'+
   '<div class="breed-chart-layout"><div class="breed-chart-board" role="group" aria-label="Breeding steps"></div>'+
   '<section class="breed-chart-detail" aria-label="Selected step"><div class="breed-chart-stepbar">'+
   '<h3></h3><div><button type="button" data-breed-chart-shift="-1" aria-label="Previous step">‹</button> '+
   '<button type="button" data-breed-chart-shift="1" aria-label="Next step">›</button></div></div><div data-breed-chart-preview></div></section></div>';
  if(shopping){
   const header=d.querySelector('header'),close=header.querySelector('button'),actions=d.querySelector('.breed-shopping-actions');
   header.insertBefore(actions,close);
   const title=header.querySelector('h2'),hint=d.querySelector('[data-breed-chart-hint]'),layout=d.querySelector('.breed-chart-layout');
   const panel=document.createElement('section');panel.className='breed-shopping-panel';panel.tabIndex=0;panel.hidden=true;
   panel.setAttribute('aria-label','Shopping requirements');d.append(panel);
   const back=document.createElement('button');back.type='button';back.className='breed-shopping-back';back.textContent='Back to chart';back.hidden=true;
   panel.before(back);
   const controls=[...actions.querySelectorAll('button')];let mode='';
   function showList(next,restore){
    mode=next;d.dataset.breedShoppingMode=mode;panel.dataset.breedShoppingPanel=mode;hint.hidden=layout.hidden=!!mode;panel.hidden=back.hidden=!mode;
    for(const b of controls)b.setAttribute('aria-pressed',String(b.dataset.breedShopping===mode));
    title.textContent=mode==='items'?'Item shopping list':mode==='parents'?'Starting parent shopping list':'Entire breeding flowchart';
    if(mode){renderShopping(panel,mode,shopping);panel.scrollTop=0;}
    if(restore)restore.focus({preventScroll:true});
   }
   for(const control of controls)control.addEventListener('click',()=>showList(mode===control.dataset.breedShopping?'':control.dataset.breedShopping),{signal});
   back.addEventListener('click',()=>showList('',controls.find(b=>b.dataset.breedShopping===mode)),{signal});
  }
  const board=d.querySelector('.breed-chart-board'),detail=d.querySelector('.breed-chart-detail');
  const heading=detail.querySelector('h3'),previewSlot=detail.querySelector('[data-breed-chart-preview]'),shifts=[...detail.querySelectorAll('[data-breed-chart-shift]')];
  const count=deepest+1,height=count*34+4,position=p=>[(p.x+.5)*1000/slots,p.depth*34+19];
  board.style.setProperty('--breed-chart-height',height+'px');
  board.style.setProperty('--breed-chart-row',(100/count)+'%');
  board.style.setProperty('--breed-chart-label',Math.min(100,66/slots)+'cqw');
  board.style.setProperty('--breed-chart-node-width',Math.min(96,Math.floor(960/slots)/10)+'%');
  const art=document.createElementNS(ns,'svg');
  art.setAttribute('aria-hidden','true');art.setAttribute('viewBox','0 0 1000 '+height);art.setAttribute('preserveAspectRatio','none');board.append(art);
  for(const [to,from] of edges){
   const [x,y]=position(to),[a,b]=position(from);
   const edge=document.createElementNS(ns,'path');
   edge.setAttribute('d','M '+a+' '+(b-12)+' V '+(y+17)+' H '+x+' V '+(y+12));art.append(edge);
  }
  const buttons=[];
  let shown=-1,tabStop=-1;
  function focusStop(i){
   if(!buttons[i]||i===tabStop)return;
   if(buttons[tabStop])buttons[tabStop].tabIndex=-1;
   buttons[i].tabIndex=0;tabStop=i;
  }
  function show(i){
   const node=nodes[i];if(!node||!buttons[i])return;
   focusStop(i);
   if(shown===i)return;
   if(buttons[shown])buttons[shown].setAttribute('aria-pressed','false');
   buttons[i].setAttribute('aria-pressed','true');
   shown=i;heading.textContent='Step '+(i+1)+' / '+nodes.length;
   for(const shift of shifts)shift.setAttribute('aria-disabled',(!buttons[i+Number(shift.dataset.breedChartShift)]).toString());
   previewSlot.innerHTML=card(i);
  }
  for(const [i,n] of nodes.entries()){
   const p=plotted.get(n.id);if(!p)continue;
   const [x,y]=position(p),btn=document.createElement('button');
   btn.type='button';btn.style.left=x/10+'%';btn.style.top=(100*y/height)+'%';
   btn.dataset.breedChartStep=i;btn.tabIndex=-1;
   const description=stepTile(btn,n,i);
   btn.setAttribute('aria-label','Step '+(i+1)+(used.has(n.id)?'':', final pairing'));
   btn.setAttribute('aria-description',description);
   btn.setAttribute('aria-pressed','false');
   btn.addEventListener('focus',()=>focusStop(i),{signal});
   btn.addEventListener('click',()=>show(i),{signal});
   board.append(btn);buttons[i]=btn;
  }
  board.addEventListener('keydown',e=>{
   const i=Number(e.target.dataset.breedChartStep);
   if(!Number.isInteger(i))return;
   const next={ArrowRight:i+1,ArrowDown:i+1,ArrowLeft:i-1,ArrowUp:i-1,Home:0,End:buttons.length-1}[e.key];
   if(next===undefined)return;e.preventDefault();buttons[next]?.focus({preventScroll:true});
  },{signal});
  detail.addEventListener('click',e=>{
   const shift=e.target.closest('[data-breed-chart-shift]');
   if(shift){show(shown+Number(shift.dataset.breedChartShift));return}
   const jump=e.target.closest('[data-guided-breed-step]');if(!jump)return;
   const target=buttons[Number(jump.dataset.guidedBreedStep)];
   if(target){e.stopPropagation();show(Number(jump.dataset.guidedBreedStep));target.focus({preventScroll:true});}
  },{signal});
  show(buttons[current]?current:buttons.findIndex(Boolean));
  mount(trigger,d,controller);
 }
 function stepTile(target,n,i){
  const perfect=new Set(Array.isArray(n.perfect)?n.perfect:[]),full=labels.filter((_,j)=>perfect.has(j));
  const number=document.createElement('span');number.className='breed-chart-number';number.textContent=String(i+1);
  const pips=document.createElement('span');pips.className='breed-chart-iv-pips';pips.setAttribute('aria-hidden','true');
  for(const [j,label] of labels.entries()){
   const pip=document.createElement('i');pip.dataset.breedChartIv=label;
   if(perfect.has(j)){pip.dataset.perfect='';pip.style.setProperty('--breed-chart-pip',pipColors[j]);pip.style.setProperty('--breed-chart-pip-light',statColors[j]);}
   pips.append(pip);
  }
  const held=document.createElement('span');held.className='breed-chart-next-item';held.setAttribute('aria-hidden','true');
  if(n.held){
   held.dataset.breedChartHeld=n.held.name;
   held.style.setProperty('--breed-chart-ink',n.held.ink);held.textContent=n.held.code;
  }
  target.append(number,pips,held);
  return (full.length?'31 IVs: '+full.join(', '):'No guaranteed 31 IV shown')+(n.held?'. Holds '+n.held.name+' in its next pairing.':'. No next held item.');
 }
 function referenceTile(node,i,relation=''){
  if(!node||!Number.isInteger(i)||i<0)return '';
  const el=document.createElement('span');el.className='breed-picker-tile breed-card-step';
  el.dataset.breedReferenceStep=String(i+1);el.setAttribute('role','img');
  const description=stepTile(el,node,i);
  el.setAttribute('aria-label',(relation?relation+' ':'')+'Step '+(i+1)+'. '+description);
  return el.outerHTML;
 }
 function mount(trigger,d,controller){
  const {signal}=controller;
  d.querySelector('[data-breed-chart-close]').addEventListener('click',()=>d.close(),{signal});
  const outside=e=>{
   if(e.target!==d)return false;
   const r=d.getBoundingClientRect();
   return e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom;
  };
  let outsidePress=false;
  d.addEventListener('pointerdown',e=>{outsidePress=outside(e)},{signal});
  d.addEventListener('pointercancel',()=>{outsidePress=false},{signal});
  d.addEventListener('click',e=>{if(outsidePress&&outside(e))d.close();outsidePress=false},{signal});
  const observer=new MutationObserver(()=>{if(!trigger.isConnected)d.close()});
  d.addEventListener('close',()=>{
   controller.abort();observer.disconnect();d.remove();
   if(active===d){active=null;if(trigger.isConnected)trigger.focus({preventScroll:true});}
  },{once:true});
  document.body.append(d);d.showModal();
  const content=document.getElementById('content');
  if(content)observer.observe(content,{childList:true,subtree:true});
 }
 function picker(trigger,{nodes,current,choose}){
  if(!nodes.length||nodes.length>255||typeof HTMLDialogElement==='undefined')return;
  active?.close();
  const controller=new AbortController(),{signal}=controller;
  const d=document.createElement('dialog');active=d;d.className='breed-chart-dialog breed-picker-dialog';
  d.setAttribute('aria-labelledby','breed-picker-heading');
  d.innerHTML='<header><h2 id="breed-picker-heading">Jump to breeding step</h2><button type="button" data-breed-chart-close autofocus>Close</button></header><div class="breed-picker-list"></div>';
  const list=d.querySelector('.breed-picker-list'),buttons=nodes.map((node,i)=>{
   const row=document.createElement('button'),text=document.createElement('span'),tile=document.createElement('span');
   row.type='button';row.dataset.breedPickStep=i;
   text.textContent='Step '+(i+1);tile.className='breed-picker-tile';tile.setAttribute('aria-hidden','true');
   row.setAttribute('aria-description',stepTile(tile,node,i));
   if(i===current)row.setAttribute('aria-current','step');
   row.append(text,tile);list.append(row);
   row.addEventListener('click',()=>{d.close();choose(i)},{signal});return row;
  });
  list.addEventListener('keydown',e=>{
   const i=Number(e.target.dataset.breedPickStep);
   const next={ArrowDown:i+1,ArrowUp:i-1,Home:0,End:buttons.length-1}[e.key];
   if(next!==undefined&&Number.isInteger(i)){e.preventDefault();buttons[next]?.focus();}
  },{signal});
  mount(trigger,d,controller);
  const selected=buttons[current];
  selected?.scrollIntoView({block:'nearest'});selected?.focus({preventScroll:true});
 }

 return {open,picker,preview,heldSignal,referenceTile,shoppingSummary};
})();
