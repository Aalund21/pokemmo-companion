/* Search only in-app references: never party, inventory, messages, or other player records. */
const V5ReferenceFinder=(()=>{
 'use strict';
 const norm=s=>String(s??'').replace(/♀/g,' female').replace(/♂/g,' male').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const types={area:'Area',trainer:'Trainer',species:'Pokémon',move:'Move',item:'Item'};
 function index({routes=[],species=[],moves=[],items=[]}={}){
  const rows=[];
  const add=(kind,id,name,context='',alt=[])=>{
   if(!name||id===null||id===undefined)return;
   const key=norm(name);if(!key)return;
   const text=norm([name,context,types[kind],...alt].join(' '));
   rows.push({kind,id,name,context,key,qualified:norm(context+' '+name),search:text,words:text.split(' ')});
  };
  for(const r of routes){
   add('area',r.id,r.name,r.region);
   for(const t of r.trainers||[])if(!t.identityUnknown)add('trainer',JSON.stringify([r.id,'trainers',t.id]),t.name,[r.region,r.name,t.floor].filter(Boolean).join(' · '),Array.isArray(t.aliases)?t.aliases:[]);
  }
  for(const [kind,list] of [['species',species],['move',moves],['item',items]])for(const x of (Array.isArray(list)?list:[]))if(Number.isSafeInteger(x.id)&&x.id>=0)add(kind,x.id,x.name,kind==='species'?'Dex #'+x.id:'',kind==='species'?['#'+x.id]:[]);
  return rows;
 }
 function search(rows,value,{kind='all',limit=14}={}){
  const q=norm(String(value??'').slice(0,120));if(!q)return [];
  if(!Number.isInteger(limit)||limit<1||limit>100)throw Error('Invalid result limit');
  const terms=q.split(' ').map(t=>/^\d+$/.test(t)?{word:String(Number(t))}:{text:t});
  const dexId=/^\d+$/.test(q)?Number(q):null;
  const compare=(a,b)=>a.rank-b.rank||a.row.name.localeCompare(b.row.name)||a.row.context.localeCompare(b.row.context)||a.row.kind.localeCompare(b.row.kind);
  const best=[];
  rows.forEach(row=>{
   if(kind!=='all'&&row.kind!==kind)return;
   const dexMatch=dexId!==null&&row.kind==='species'&&row.id===dexId;
   if(!dexMatch&&!terms.every(t=>t.word!==undefined?row.words.includes(t.word):row.search.includes(t.text)))return;
   const rank=row.key===q||row.qualified===q||dexMatch?0:row.key.startsWith(q)?1:row.key.includes(q)?2:3;
   const candidate={rank,row};
   if(best.length===limit&&compare(candidate,best[limit-1])>=0)return;
   // Insert after ties so the capped result keeps the original source order.
   let lo=0,hi=best.length;
   while(lo<hi){const mid=(lo+hi)>>>1;if(compare(candidate,best[mid])<0)hi=mid;else lo=mid+1;}
   best.splice(lo,0,candidate);
   if(best.length>limit)best.pop();
  });
  return best.map(x=>x.row);
 }
 return {index,search,types};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5ReferenceFinder;
else (()=>{
 const root=document.querySelector('main'),anchor=document.getElementById('vsub');if(!root||!anchor)return;
 const launcher=document.createElement('button');
 launcher.id='v5-open-reference-finder';launcher.type='button';launcher.textContent='Quick search';launcher.setAttribute('aria-haspopup','dialog');launcher.setAttribute('aria-keyshortcuts','Control+K Meta+K');
 anchor.before(launcher);
 const renderPage=render;
 render=function(){
  renderPage();
  const activeGuide=content.querySelector(".guide-play");
  if(activeGuide)activeGuide.after(launcher);
  else if(launcher.nextElementSibling!==anchor)anchor.before(launcher);
 };
 const style=document.createElement('style');
 style.textContent='#v5-reference-finder{max-width:min(38rem,calc(100% - 24px));width:100%;max-height:82dvh;overflow:auto;color:var(--text);background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:14px}#v5-reference-finder::backdrop{background:rgba(0,0,0,.65)}#v5-reference-finder input,#v5-reference-finder select,#v5-reference-finder li button{width:100%;min-height:44px}#v5-reference-finder ul{list-style:none;padding:0}#v5-reference-finder li button{text-align:left;margin:3px 0}#v5-open-reference-finder{min-height:44px;margin-top:8px}';
 document.head.append(style);
 const dialog=document.createElement('dialog');dialog.id='v5-reference-finder';dialog.setAttribute('aria-labelledby','v5-find-title');
 dialog.innerHTML='<div class="spread"><h2 id="v5-find-title">Quick reference search</h2><button type="button" data-v5-find-close>Close</button></div><label for="v5-find-query">Search references</label><input type="search" id="v5-find-query" maxlength="120" placeholder="Try Route 6 Kanto or Surf" autocomplete="off"><label for="v5-find-kind">Filter by type</label><select id="v5-find-kind"><option value="all">All references</option>'+Object.entries(V5ReferenceFinder.types).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><p role="status" data-v5-find-status></p><ul data-v5-find-results></ul>';
 document.body.append(dialog);
 const query=dialog.querySelector('#v5-find-query'),kind=dialog.querySelector('#v5-find-kind'),status=dialog.querySelector('[data-v5-find-status]'),list=dialog.querySelector('[data-v5-find-results]');
 let cache,results=[],opener;
 function refresh(){
  const routes=typeof V5Routes==='undefined'?[]:V5Routes, species=v5Data('species'),moves=v5Data('moves'),items=v5Data('items');
  if(!cache||cache.routes!==routes||cache.species!==species||cache.moves!==moves||cache.items!==items)cache={routes,species,moves,items,rows:V5ReferenceFinder.index({routes,species,moves,items})};
  results=V5ReferenceFinder.search(cache.rows,query.value,{kind:kind.value,limit:15});
  const capped=results.length===15;if(capped)results.pop();
  list.replaceChildren(...results.map((x,i)=>{
   const li=document.createElement('li'),b=document.createElement('button'),label=document.createElement('strong'),meta=document.createElement('small');
   b.type='button';b.dataset.v5FindResult=String(i);label.textContent=x.name;meta.textContent=V5ReferenceFinder.types[x.kind]+(x.context?' · '+x.context:'');b.append(label,document.createElement('br'),meta);li.append(b);return li;
  }));
  const partial=(!species?.length||!moves?.length||!items?.length)?' Results include only loaded references.':'';
  status.textContent=!query.value.trim()?'Search area names, trainers, Pokémon, moves, or items.'+partial:!results.length?'No matching references.'+partial:(capped?'Showing the first '+results.length:results.length)+' matching references.'+partial;
 }
 function open(){if(dialog.open)return;opener=document.activeElement;dialog.showModal();refresh();query.focus();}
 function activate(i){
  const x=results[i];if(!x)return;
  dialog.close();
  if(x.kind==='area')window.v5OpenAreaReference?.(x.id);
  else if(x.kind==='trainer')window.v5OpenAreaCheckpoint?.(x.id);
  else{
   const u=V().ui.referenceV5??={};
   Object.assign(u,{kind:x.kind==='item'?'items':x.kind==='move'?'moves':'species',selected:x.id,q:'',filter:'all',acqFilter:'all',acqQuery:'',spFilter:'all',spQuery:'',page:0});
   go('Adventure','Linked reference');
  }
 }
 launcher.addEventListener('click',open);
 query.addEventListener('input',refresh);
 kind.addEventListener('change',refresh);
 dialog.addEventListener('close',()=>{query.value='';kind.value='all';list.replaceChildren();results=[];cache=null;if(opener?.isConnected)opener.focus({preventScroll:true})});
 dialog.addEventListener('click',e=>{if(e.target.closest('[data-v5-find-close]'))dialog.close();const b=e.target.closest('[data-v5-find-result]');if(b)activate(Number(b.dataset.v5FindResult));});
 dialog.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();dialog.close();return}
  const options=[...list.querySelectorAll('button')],i=options.indexOf(document.activeElement);
  if(e.key==='Enter'&&document.activeElement===query&&options.length){e.preventDefault();activate(0)}
  else if(e.key==='ArrowDown'&&options.length&&(i>=0||document.activeElement===query)){e.preventDefault();options[Math.min(i+1,options.length-1)].focus()}
  else if(e.key==='ArrowUp'&&i>=0){e.preventDefault();(options[i-1]||query).focus()}
 });
 document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.isComposing&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]:not(#v5-reference-finder)')){e.preventDefault();open()}
 });
})();
