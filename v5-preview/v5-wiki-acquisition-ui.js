(function(){
 'use strict';
 const A=V5WikiAcquisition,tab='Find items & moves',labels={
  buy:'Buy',find:'Find',hidden:'Find (hidden)',gift:'Gift',reward:'Reward',learn:'Learn',held:'Wild held item'
 };
 let catalog,renderedOwner;
 const index=()=>catalog??=A.build(V5Routes);
 window.v5WikiNameSuggestions=kind=>index().suggestionNames(kind);
 window.v5WikiAcquisitionIndex=index;
 window.v5OpenWikiAcquisitionReference=(id,kind,name)=>{
  const idx=index(),ref=idx.resolveReference(id,kind,name);
  if(!ref)return false;
  const owner=state.current;
  set(A.navigation({query:name,kind,stack:[id],pages:[0]},idx));
  go('Adventure',tab);
  requestAnimationFrame(()=>{
   if(state.current===owner&&active()&&prefs().stack.at(-1)===id)focus();
  });
  return true;
 };
 const prefs=()=>A.navigation(V().ui.wikiAcquisitionV5,index());
 const set=s=>{V().ui.wikiAcquisitionV5=s;save()};
 const active=()=>sub===tab&&state.current===renderedOwner;
 const link=(id,label)=>'<button type="button" data-wiki-acquisition-open="'+esc(id)+'" style="text-decoration:underline;overflow-wrap:anywhere;text-align:left;white-space:normal">'+esc(label)+'</button>';
 const nav=globalThis.V5WikiNavigation;
 const destination=(id,floor)=>nav.destination(V5Routes,id,floor);
 function navButtons(d){if(!d)return '';const id=esc(d.id),floor=esc(d.floor);return '<p><button type="button" data-wiki-nav="'+id+'" data-wiki-floor="'+floor+'">Navigate to this location</button> <button type="button" data-wiki-map="'+id+'" data-wiki-floor="'+floor+'">Open destination map</button>'+(globalThis.V5FlyNavigation&&typeof V5PathGraph!=='undefined'?' <button type="button" data-fly-route-target="'+esc(V5PathGraph.key(d.region,d.name))+'">Compare walking &amp; Fly (area only)</button>'+(d.floor?' <small>Floor '+esc(d.floor)+' stays in the destination map reference.</small>':''):'')+'</p>';}
 function approach(d){if(!d)return '';return (d.approaches.length?'<p>Region / approach: '+esc(d.region+' · '+d.approaches.map(x=>x.name).join(' / '))+'</p>':'')+(d.incoming.length?'<p>Recorded entrances: '+esc(d.incoming.map(x=>x.name+' ('+x.direction+(x.unreviewed?', access unreviewed':'')+')').join(' / '))+'</p>':'')+(d.feederApproaches.length?'<p>Approaches to the connecting route: '+esc(d.feederApproaches.map(x=>x.from+' → '+x.via+' ('+x.direction+(x.unreviewed?', access unreviewed':'')+')').join(' / '))+'</p>':'')+(d.fly?'<p>Fly option (conditional): '+esc(d.fly.steps.join(' '))+' '+L(d.fly.source,'Travel reference')+' · '+esc(d.fly.unlockNote)+' '+L(d.fly.unlockSource,'Fly acquisition reference')+' · Confirm regional Fly access and an unlocked destination in Map atlas.</p>':'');}
 const lines=values=>'<small>'+esc(values.filter(Boolean).join(' · '))+'</small>';
 const title=label=>'<p data-wiki-acquisition-title tabindex="-1" style="font-weight:700">'+esc(label)+'</p>';
 function row(e,showArea,ordinal){
  const jump=showArea?link(e.area.id,e.area.region+' · '+e.area.name):link(e.nodeId,e.label);
  const exact=e.recordKey?'<p><button type="button" data-wiki-acquisition-record="'+esc(e.recordKey)+'">Open item card</button></p>':'';
  const d=exact?null:destination(e.area.routeId,e.floor);
  return '<div class="vrow" data-wiki-acquisition-row="'+ordinal+'" style="display:block;overflow-wrap:anywhere"><p><b>'+esc(labels[e.method]||'Reference')+'</b> '+jump+'</p>'+
   lines([e.floor,e.place,e.requirement||e.access,e.repeat?'Listed repeat: '+e.repeat:'',e.choiceGroup?'Alternative reward choice':''])+
   (e.note?'<p>'+esc(e.note)+'</p>':'')+
   (e.availabilityDisputed?'<p><b>Availability disputed</b></p>':'')+
   (e.availabilityNote?'<p>'+esc(e.availabilityNote)+'</p>':'')+
   exact+approach(d)+navButtons(d)+'<p>'+L(e.source,'Source')+(e.extra?' · '+L(e.extra,'Encounter source'):'')+
   (e.availabilitySource?' · '+L(e.availabilitySource,'Availability review'):'')+
   (e.availabilityCorroboration?' · '+L(e.availabilityCorroboration,'Additional evidence'):'')+'</p></div>';
 }
 function pager(p,position){
  if(!p.lastPage)return '';
  const control=(page,label,disabled)=>'<button type="button" data-wiki-acquisition-page="'+page+'" data-wiki-acquisition-article="'+esc(p.entry.id)+'" data-wiki-acquisition-from="'+p.page+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
  return '<div data-wiki-acquisition-pager="'+position+'" role="group" aria-label="Acquisition entries" style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin:8px 0">'+
   control(p.page-1,'Previous',p.page===0)+'<small'+(position==='top'?' role="status"':'')+'>'+ (p.start+1)+'–'+p.end+' of '+p.total+'</small>'+control(p.page+1,'Next',p.page===p.lastPage)+'</div>';
 }
 function panel(){
  renderedOwner=state.current;
  const s=prefs(),idx=index(),p=A.articlePage(idx,s),d=p?.entry,head=section('Find items & moves','Companion wiki · source-listed acquisition, not a guarantee your character can reach it.');
  if(d){
   const body=p.rows.map((e,i)=>row(e,d.kind!=='area',p.start+i)).join('')||'<p>No reviewed acquisition records yet.</p>';
   return head+card(d.name,'<button type="button" data-wiki-acquisition-back>Back to '+(s.stack.length>1?'previous entry':'search results')+'</button>'+
    title(d.name+(d.kind==='area'?' · '+d.region:' · '+d.kind))+
    (d.related.length?'<p>Related: '+d.related.map(x=>link(x.id,x.name)).join(' ')+'</p>':'')+
    (d.kind==='area'?'<p>Acquisition sources at this location. These do not mark items collected or confirm a route.</p><button type="button" data-wiki-acquisition-route="'+esc(d.routeId)+'">Open area reference</button>':'')+
    (d.kind==='area'?approach(destination(d.routeId,''))+navButtons(destination(d.routeId,'')):'')+pager(p,'top')+body+pager(p,'bottom'));
  }
  const q=idx.search(s.query,s.kind);
  return head+card('Search acquisition references',title('Item, move or area')+
   '<form data-wiki-acquisition-search="1">'+grid(field('query','Name',s.query,'text','maxlength="140"')+
    select('kind','Reference type',[['all','All'],['item','Item'],['move','Move'],['area','Area']],s.kind))+
    '<button type="submit">Search</button></form>'+
   '<p>'+esc(!s.query&&s.kind==='all'?'Popular starting points':q.total+' matches')+
    (q.total>q.rows.length?' · first '+q.rows.length+' shown; refine the search':'')+'</p>'+
   (q.rows.map(x=>'<p>'+link(x.id,x.name)+' '+lines([x.kind,x.region])+'</p>').join('')||'<p>No local matches. This does not mean the item or move is unavailable.</p>'));
 }
 function focus(id){
  let target;
  if(id)target=Array.from(document.querySelectorAll('[data-wiki-acquisition-open]')).find(b=>b.dataset.wikiAcquisitionOpen===id);
  (target||document.querySelector('[data-wiki-acquisition-title]'))?.focus();
 }
 document.addEventListener('submit',e=>{
  if(!e.target.dataset.wikiAcquisitionSearch)return;e.preventDefault();if(!active())return;
  const f=formData(e.target);set(A.navigation({query:f.query,kind:f.kind},index()));rerender();focus();
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-wiki-acquisition-open],[data-wiki-acquisition-back],[data-wiki-acquisition-route],[data-wiki-acquisition-record],[data-wiki-acquisition-page],[data-wiki-nav],[data-wiki-map]');if(!b||!active())return;
  const s=prefs(),idx=index(),id=b.dataset.wikiAcquisitionOpen,key=b.dataset.wikiAcquisitionRecord;
  const p=A.articlePage(idx,s);
  if(b.hasAttribute('data-wiki-acquisition-page')){
   const raw=b.dataset.wikiAcquisitionPage,page=Number(raw);
   if(!p||b.disabled||b.dataset.wikiAcquisitionArticle!==p.entry.id||b.dataset.wikiAcquisitionFrom!==String(p.page)||String(page)!==raw||!Number.isSafeInteger(page)||page<0||page>p.lastPage||Math.abs(page-p.page)!==1)return;
   s.pages[s.pages.length-1]=page;set(s);rerender();focus();return;
  }
  if(key){
   // Only a record listed on this article page can be opened. The compact card
   // activation independently resolves the current canonical record again.
   if(p?.rows.some(e=>e.recordKey===key))window.v5OpenCompactAreaObjective?.(key);
   return;
  }
  if(b.dataset.wikiNav||b.dataset.wikiMap){const d=destination(b.dataset.wikiNav||b.dataset.wikiMap,b.dataset.wikiFloor);if(!d)return;
   if(b.dataset.wikiNav){const f=V().drafts.pathGraphV5??={manual:[],unlocked:[],includeManual:true};f.from='';f.to=V5PathGraph.key(d.region,d.name);f.wikiDestination={id:d.id,floor:d.floor};f.unlocked=[];f.zones=[];save();go('Adventure','Map connections');}
   else{const a=V().ui.atlasV5??={layers:{},zoom:100,mode:'marker'};a.wikiDestination={id:d.id,floor:d.floor};a.wikiPending=true;save();go('Adventure','Map atlas');}return;}

  if(id){
   const allowed=p?p.entry.related.some(x=>x.id===id)||p.rows.some(e=>(p.entry.kind==='area'?e.nodeId:e.area.id)===id):idx.search(s.query,s.kind).rows.some(x=>x.id===id);
   if(!allowed)return;
   s.stack.push(id);s.pages.push(0);set(A.navigation(s,idx));rerender();focus();return;
  }
  if(b.hasAttribute('data-wiki-acquisition-back')){
   const prior=s.stack.pop();s.pages.pop();set(s);rerender();focus(prior);return;
  }
  const route=p?.entry;
  if(route?.kind!=='area'||route.routeId!==b.dataset.wikiAcquisitionRoute)return;
  if(window.v5OpenCompactArea?.(route.routeId))return;
  window.v5OpenAreaWorkspace?.(route.routeId);
 });
 moduleTabs.Adventure.push(tab);renderers[tab]=panel;
})();
