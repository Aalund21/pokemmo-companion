/* Search only in-app references: never party, inventory, messages, or other player records. */
const V5ReferenceFinder=(()=>{
 'use strict';
 const norm=s=>String(s??'').replace(/♀/g,' female').replace(/♂/g,' male').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const types={area:'Area',interior:'Interior map reference',trainer:'Trainer',npc:'NPC interaction',service:'Area service reference',trade:'Trade reference',collectible:'Item location',species:'Pokémon',move:'Move',item:'Item reference'};
 const {kinds,validArea,idCounts,areaEntries,resolveAreaRecord}=typeof module!=='undefined'&&module.exports?require('./v5-canonical-area-records.js'):V5CanonicalAreaRecords;
 const N=typeof module==='object'&&module.exports?require('./v5-npc-reference-records.js'):V5NpcReferenceRecords;
 const A=typeof module==='object'&&module.exports?require('./v5-route-tools.js'):V5RouteTools;
 const D=typeof module==='object'&&module.exports?require('./v5-starter-dex.js'):V5StarterDex;
 const I=typeof module==='object'&&module.exports?require('./v5-map-interior-references.js'):globalThis.V5MapInteriorReferences;
 function interiorEdges(routes){
  if(!Array.isArray(routes))return [];
  const valid=routes.filter(r=>validArea(r)),counts=idCounts(routes),g=A.connections(valid.map(r=>({...r,connections:Array.isArray(r.connections)?r.connections.filter(c=>c&&typeof c.name==='string'&&(!c.region||typeof c.region==='string')):[]})));
  return g.edges.filter(e=>counts.get(e.from)===1&&g.byId.get(e.from)?.region===e.region&&!g.byId.get(e.from)?.referenceOnly);
 }
 function resolveInteriorMap(routes,id,name,protocol){
  const hit=I?.roomMapLink(interiorEdges(routes),id,protocol);
  return hit&&hit.name===name?hit:null;
 }

 function index({routes=[],species=[],moves=[],items=[],nationalNames,wikiIndex}={}){
  const rows=[];
  const add=(kind,id,name,context='',alt=[],qualifiedContext=context,namespace)=>{
   if(!name||id===null||id===undefined)return;
   const key=norm(name);if(!key)return;
   const text=norm([name,context,types[kind],...alt].join(' '));
   rows.push({kind,id,name,context,key,qualified:norm(qualifiedContext+' '+name),search:text,words:text.split(' '),...(namespace?{namespace}:{})});
  };
  const counts=idCounts(routes);
  for(const r of routes){
   if(!validArea(r)||counts.get(r.id)!==1)continue;
   add('area',r.id,r.name,r.region);
   for(const {kind,record:t} of areaEntries(r)){
    const qualifiedContext=[r.region,r.name,t.floor].filter(Boolean).join(' · '),context=[qualifiedContext,t.location].filter(Boolean).join(' · ');
    const alt=kind==='trainers'?(Array.isArray(t.aliases)?t.aliases:[]):kind==='npcs'?[t.kind,t.role]:[t.kind];
    add(kinds[kind],JSON.stringify([r.id,kind,t.id]),t.name,context,alt,qualifiedContext);
   }
   for(const {kind,record:t,key} of N.entries(routes,r,A)){
    const qualifiedContext=[r.region,r.name].join(' · '),context=[qualifiedContext,t.location].filter(Boolean).join(' · ');
    if(kind==='service')add(kind,key,t.name,context,[t.detail],qualifiedContext);
    else{
     const label=t.status==='source-listed'?t.input+' → '+t.output:t.status==='conflict'?'Conflicting trade references':'Incomplete trade reference';
     const actor=t.actorId&&(r.npcs||[]).find(n=>n.id===t.actorId);
     add(kind,key,label,[context,t.status==='source-listed'?'Source-listed; verify terms':t.status==='conflict'?'Conflicting terms':'Incomplete terms'].join(' · '),[t.input,t.output,t.gender,t.held,t.location,actor?.name,actor?.role],qualifiedContext);
    }
   }

  }
  for(const room of I?.roomReferences(interiorEdges(routes))||[]){
   const parent=routes.find(r=>r?.id===room.from);
   add('interior',room.id,room.name,[room.region,room.group,'Original map · access unverified'].join(' · '),[room.building,parent?.name],room.region);
  }
  if(nationalNames!==undefined){
   const d=D.nationalReferenceDirectory(nationalNames,species);
   for(const x of d.national)add('species',x.id,x.name,'National #'+x.id+(x.imported?' · Imported details available':' · National reference'),['Pokédex','Dex #'+x.id,D.norm(x.name)],'National #'+x.id,'national');
   for(const x of d.importedOnly)add('species',x.id,x.name,'Imported reference · Internal #'+x.id,[D.norm(x.name)],'Internal #'+x.id,'imported');
  }else for(const x of Array.isArray(species)?species:[])if(Number.isSafeInteger(x.id)&&x.id>=0)add('species',x.id,x.name,'Dex #'+x.id,['#'+x.id]);
  for(const x of wikiIndex?.referenceRows()||[])add(x.kind,x.id,x.name,'Acquisition sources',[],'','wiki');
  for(const [kind,list] of [['move',moves],['item',items]])for(const x of Array.isArray(list)?list:[])if(Number.isSafeInteger(x.id)&&x.id>=0)add(kind,x.id,x.name,wikiIndex?'Imported details':'',[],'',wikiIndex?'imported':undefined);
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
   if(!dexMatch&&!terms.every(t=>t.word!==undefined?row.words.includes(t.word):((['service','trade'].includes(row.kind)||row.kind==='species'&&row.namespace)&&['male','female'].includes(t.text)?row.words.includes(t.text):row.search.includes(t.text))))return;
   const rank=dexMatch?(row.namespace==='national'?-2:row.namespace==='imported'?0:-1):row.key===q||row.qualified===q?0:row.key.startsWith(q)?1:row.key.includes(q)?2:3;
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
 return {index,search,types,resolveAreaRecord,resolveInteriorMap};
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
 style.textContent='#v5-reference-finder{max-width:min(38rem,calc(100% - 24px));width:100%;max-height:82dvh;overflow:auto;color:var(--text);background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:14px}#v5-reference-finder::backdrop{background:rgba(0,0,0,.65)}#v5-reference-finder input,#v5-reference-finder select,#v5-reference-finder li button{width:100%;min-height:44px}#v5-reference-finder ul{list-style:none;padding:0}#v5-reference-finder li button{text-align:left;margin:3px 0;overflow-wrap:anywhere}#v5-open-reference-finder{min-height:44px;margin-top:8px}';
 document.head.append(style);
 const dialog=document.createElement('dialog');dialog.id='v5-reference-finder';dialog.setAttribute('aria-labelledby','v5-find-title');
 dialog.innerHTML='<div class="spread"><h2 id="v5-find-title">Quick reference search</h2><button type="button" data-v5-find-close>Close</button></div><label for="v5-find-query">Search references</label><input type="search" id="v5-find-query" maxlength="120" placeholder="Try Route 6 Kanto or Surf" autocomplete="off"><label for="v5-find-kind">Filter by type</label><select id="v5-find-kind"><option value="all">All references</option>'+Object.entries(V5ReferenceFinder.types).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select><p role="status" data-v5-find-status></p><ul data-v5-find-results></ul>';
 document.body.append(dialog);
 const query=dialog.querySelector('#v5-find-query'),kind=dialog.querySelector('#v5-find-kind'),status=dialog.querySelector('[data-v5-find-status]'),list=dialog.querySelector('[data-v5-find-results]');
 let cache,results=[],opener,finderOwner;
 function refresh(){
  if(finderOwner!==state.current){dialog.close();return;}
  const routes=typeof V5Routes==='undefined'?[]:V5Routes, species=v5Data('species'),moves=v5Data('moves'),items=v5Data('items');
  if(!cache||cache.routes!==routes||cache.species!==species||cache.moves!==moves||cache.items!==items)cache={routes,species,moves,items,rows:V5ReferenceFinder.index({routes,species,moves,items,nationalNames:names,wikiIndex:window.v5WikiAcquisitionIndex?.()})};
  results=V5ReferenceFinder.search(cache.rows,query.value,{kind:kind.value,limit:15});
  const capped=results.length===15;if(capped)results.pop();
  list.replaceChildren(...results.map((x,i)=>{
   const li=document.createElement('li'),b=document.createElement('button'),label=document.createElement('strong'),meta=document.createElement('small');
   b.type='button';b.dataset.v5FindResult=String(i);label.textContent=x.name;meta.textContent=V5ReferenceFinder.types[x.kind]+(x.context?' · '+x.context:'');b.append(label,document.createElement('br'),meta);li.append(b);return li;
  }));
  const partial=(!species?.length||!moves?.length||!items?.length)?' National Pokémon and source-listed item and move acquisitions are included. Imported details use only loaded references.':'';
  status.textContent=!query.value.trim()?'Search areas, interior maps, trainers, NPCs, services, trades, item locations, Pokémon, moves or items.'+partial:!results.length?'No matching references.'+partial:(capped?'Showing the first '+results.length:results.length)+' matching references.'+partial;
 }
 function open(){if(dialog.open)return;finderOwner=state.current;opener=document.activeElement;dialog.showModal();refresh();query.focus();}
 function activate(i){
  const x=results[i];if(!x)return;
  if(finderOwner!==state.current){dialog.close();return;}
  opener=null;dialog.close();
  if(x.kind==='interior'){
   const link=V5ReferenceFinder.resolveInteriorMap(typeof V5Routes==='undefined'?[]:V5Routes,x.id,x.name,globalThis.location?.protocol);
   if(link)globalThis.location.assign(link.href);
  }
  else if(x.kind==='area')window.v5OpenCompactArea?.(x.id);
  else if(['trainer','npc','collectible'].includes(x.kind))window.v5OpenCompactAreaObjective?.(x.id);
  else if(['service','trade'].includes(x.kind))window.v5OpenCompactNpcReference?.(x.id);
  else if(x.namespace==='wiki')window.v5OpenWikiAcquisitionReference?.(x.id,x.kind,x.name);
  else if(x.kind==='species'&&x.namespace==='national')window.v5OpenNationalSpecies?.(x.id,x.name);
  else{
   if(x.kind==='species'&&x.namespace==='imported'){
    const current=V5StarterDex.nationalReferenceDirectory(names,v5Data('species')).importedOnly.filter(p=>p.id===x.id&&p.name===x.name);
    if(current.length!==1)return;
   }
   const u=V().ui.referenceV5??={};
   Object.assign(u,{kind:x.kind==='item'?'items':x.kind==='move'?'moves':'species',selected:x.id,q:'',filter:'all',acqFilter:'all',acqQuery:'',spFilter:'all',spQuery:'',page:0});
   go('Adventure','Linked reference');
  }
 }
 launcher.addEventListener('click',open);
 query.addEventListener('input',refresh);
 kind.addEventListener('change',refresh);
 dialog.addEventListener('close',()=>{query.value='';kind.value='all';list.replaceChildren();results=[];cache=null;finderOwner=null;if(opener?.isConnected)opener.focus({preventScroll:true})});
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
