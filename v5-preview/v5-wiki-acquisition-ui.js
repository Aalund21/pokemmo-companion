(function(){
 'use strict';
 const A=V5WikiAcquisition,tab='Find items & moves',labels={
  buy:'Buy',find:'Find',hidden:'Find (hidden)',gift:'Gift',reward:'Reward',learn:'Learn',held:'Wild held item'
 };
 let catalog;
 const index=()=>catalog??=A.build(V5Routes);
 const prefs=()=>A.navigation(V().ui.wikiAcquisitionV5,index());
 const set=s=>{V().ui.wikiAcquisitionV5=s;save()};
 const link=(id,label)=>'<button type="button" data-wiki-acquisition-open="'+esc(id)+'" style="text-decoration:underline;overflow-wrap:anywhere;text-align:left;white-space:normal">'+esc(label)+'</button>';
 const lines=values=>'<small>'+esc(values.filter(Boolean).join(' · '))+'</small>';
 const title=label=>'<p data-wiki-acquisition-title tabindex="-1" style="font-weight:700">'+esc(label)+'</p>';
 function row(e,showArea){
  const jump=showArea?link(e.area.id,e.area.region+' · '+e.area.name):link(e.nodeId,e.label);
  return '<div class="vrow" style="display:block;overflow-wrap:anywhere"><p><b>'+esc(labels[e.method]||'Reference')+'</b> '+jump+'</p>'+
   lines([e.floor,e.place,e.access,e.requires?.length?'Requires '+e.requires.join(', '):''])+
   (e.note?'<p>'+esc(e.note)+'</p>':'')+'<p>'+L(e.source,'Source')+(e.extra?' · '+L(e.extra,'Encounter source'):'')+'</p></div>';
 }
 function panel(){
  const s=prefs(),idx=index(),d=idx.detail(s.stack.at(-1)),head=section('Find items & moves','Companion wiki · source-listed acquisition, not a guarantee your character can reach it.');
  if(d){
   const prior=d.kind==='area'?idx.detail(s.stack.at(-2)):null;
   const linked=new Set(prior?[prior.id,...prior.related.map(x=>x.id)]:[]);
   const edges=linked.size?d.edges.slice().sort((a,b)=>Number(linked.has(b.nodeId))-Number(linked.has(a.nodeId))):d.edges;
   const n=42,body=edges.slice(0,n).map(e=>row(e,d.kind!=='area')).join('')||'<p>No reviewed acquisition records yet.</p>';
   return head+card(d.name,'<button type="button" data-wiki-acquisition-back>Back to '+(s.stack.length>1?'previous entry':'search results')+'</button>'+
    title(d.name+(d.kind==='area'?' · '+d.region:' · '+d.kind))+
    (d.related.length?'<p>Related: '+d.related.map(x=>link(x.id,x.name)).join(' ')+'</p>':'')+
    (d.kind==='area'?'<p>Acquisition sources at this location. These do not mark items collected or confirm a route.</p><button type="button" data-wiki-acquisition-route="'+esc(d.routeId)+'">Open in Route library</button>':'')+
    body+(d.edges.length>n?'<p>'+n+' of '+d.edges.length+' entries shown. Search for an exact item or move to narrow the list.</p>':''));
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
  if(!e.target.dataset.wikiAcquisitionSearch)return;e.preventDefault();
  const f=formData(e.target);set(A.navigation({query:f.query,kind:f.kind},index()));rerender();focus();
 });
 document.addEventListener('click',e=>{
  const b=e.target.closest('[data-wiki-acquisition-open],[data-wiki-acquisition-back],[data-wiki-acquisition-route]');if(!b)return;
  const s=prefs(),id=b.dataset.wikiAcquisitionOpen;
  if(id){
   if(!index().has(id))return;
   s.stack.push(id);set(A.navigation(s,index()));rerender();focus();return;
  }
  if(b.hasAttribute('data-wiki-acquisition-back')){
   const prior=s.stack.pop();set(s);rerender();focus(prior);return;
  }
  const route=index().detail(s.stack.at(-1));
  if(route?.kind!=='area'||route.routeId!==b.dataset.wikiAcquisitionRoute)return;
  V().ui.routeLibraryV5={...(V().ui.routeLibraryV5||{}),region:route.region,q:'',id:route.routeId};
  save();go('Adventure','Route library');
 });
 moduleTabs.Adventure.push(tab);renderers[tab]=panel;
})();
