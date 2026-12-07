/* Consolidated Hunting landing. Sources and journal stay in their original stores. */
(function(){
'use strict';
const empty=Object.freeze([]),regions=['Kanto','Johto','Hoenn','Sinnoh','Unova'];
let cached=null,search=null;
const prefs=()=>search?.owner===state.current?search:(search={owner:state.current,query:'',region:'',page:0,exact:null,reported:null});
function catalog(){
 const species=v5Data('species')||empty,routes=typeof V5Routes==='undefined'?empty:V5Routes;
 if(typeof V5StarterDex==='undefined'||typeof V5Reference==='undefined')return null;
 if(!cached||cached.species!==species||cached.routes!==routes)cached={species,routes,index:V5StarterDex.build(names,species,routes)};
 return cached.index;
}
const htmlButton=(action,value,label)=>'<button type="button" data-hunting-task-action="'+action+'" data-hunting-task-value="'+esc(JSON.stringify(value))+'">'+esc(label)+'</button>';
function sources(row,region){
 const groups=V5Reference.huntLocations(row.imported).groups.filter(g=>!region||g.region===region);
 const importedKeys=new Set(groups.map(g=>g.key));
 const hints=row.hints.filter(h=>(!region||h.region===region)&&!importedKeys.has(JSON.stringify([h.region,h.area])));
 return {groups,hints};
}
const sourceLink=u=>typeof u==='string'&&/^https:\/\//i.test(u)?' '+L(u,'Source'):'';
function plan(row,region,area){
 if(typeof window.v5OpenHuntJournalLocation!=='function')return;
 window.v5OpenHuntJournalLocation(row.name,region,area,'Hunting');
 requestAnimationFrame(()=>requestAnimationFrame(()=>{
  if(sub==='Hunting')document.getElementById('hunting-task-journal')?.scrollIntoView({block:'start'});
 }));
}
function resultCard(row,where){
 const {groups,hints}=sources(row,where),gl=groups.slice(0,4),hl=hints.slice(0,4);
 const total=groups.length+hints.length;
 const actions='<div class="flex vactions">'+htmlButton('species',row.id,'Pokémon reference')+
  (row.imported?htmlButton('official',row.id,'Full encounter details'):'')+'</div>';
 const official=gl.map(g=>'<div class="vrow"><div><b>'+esc(g.region+' · '+g.area)+'</b><small>Imported PokeMMO reference · '+g.records.length+' encounter '+(g.records.length===1?'record':'records')+'</small>'+g.records.slice(0,3).map(l=>'<small>'+esc(V5Reference.huntEncounterText(l))+'</small>').join('')+(g.records.length>3?'<small>Open Full encounter details for all records.</small>':'')+'</div>'+
   htmlButton('map',[row.id,g.key],'Find on map')+htmlButton('journal',[row.id,g.key],'Plan in journal')+'</div>').join('');
 const community=hl.map(h=>'<div class="vrow"><div><b>'+esc([h.region,h.area,h.sector].filter(Boolean).join(' · '))+'</b><small>Community reference · '+esc([h.method,h.level===null?'':'Lv '+h.level,h.condition].filter(Boolean).join(' · '))+sourceLink(h.source)+'</small></div>'+
   (h.routeId?htmlButton('area',[row.id,h.routeId],'Area reference'):'')+htmlButton('public-journal',[row.id,h.routeId,h.sector],'Plan in journal')+'</div>').join('');
 return card(esc(row.name)+' · #'+String(row.id).padStart(3,'0'),actions+
  (total?official+community:'<p>No named location is covered by the available references'+(where?' for this region':'')+'. That does not establish that it is unavailable.</p>')+
  (groups.length>gl.length||hints.length>hl.length?'<p>Showing up to four locations per source. Open the full Pokémon reference for more.</p>':''));
}
function lookup(index,u){
 return V5StarterDex.search(index,{query:u.query}).filter(row=>{
  if(u.exact!==null&&row.id!==u.exact)return false;
  const {groups,hints}=sources(row,u.region);
  return groups.length||hints.length||(!u.region&&u.query);
 });
}
function panel(){
 const journal=renderers['Hunt journal'];
 const controls='<div class="flex vactions"><a href="#hunting-task-journal">Jump to Hunt Journal</a>'+
  btn('go','Hunter profile','Settings|Character profile')+btn('go','Hunting tools','Workshop|Hunting resources')+'</div>';
 const heading=section('Hunting','Find a spot, then plan and track your hunt.')+controls,u=prefs(),I=catalog();
 let content;
 if(!I)content=card('Find hunting spots','<p>Reference search is unavailable. The journal and tools are still available.</p>');
 else{
  const found=lookup(I,u),page=V5Catalog.page(found,u.page,12);
  content=card('Find hunting spots',
    '<p>Search Pokémon and named locations from your loaded export or the partial community reference. A listing is not confirmation of shiny eligibility, availability, or map access.</p>'+
    '<form data-hunting-task-search>'+grid(field('species','Pokémon name or National number',u.query,'search','maxlength="80"')+select('region','Region',[['','All regions'],...regions.map(r=>[r,r])],u.region))+
    '<button type="submit" class="primary">Find spots</button></form>'+
    (!cached.species.length?'<p><small>No official species export is loaded. Only sourced community location hints appear here.</small></p>'+btn('go','Profile setup','Settings|Profile setup'):'')+
    '<p role="status">'+page.total+' '+(page.total===1?'Pokémon matches':'Pokémon match')+(u.query?'':' with named locations')+'.</p>')+
    (page.total?page.rows.map(row=>resultCard(row,u.region)).join(''):card('No matching references','<p>No matching species or named location in that region is covered. Try all regions, check the name, or load a current reference.</p>'))+
    (page.pages>1?'<div class="flex vactions">'+(page.index?htmlButton('page',page.index-1,'Previous matches'):'')+esc('Page '+(page.index+1)+' of '+page.pages)+(page.index+1<page.pages?htmlButton('page',page.index+1,'Next matches'):'')+'</div>':'');
 }
 const reported=u.reported;
 const alertSpot=reported?card('Reported alert spot','<p><b>'+esc(reported.region+' · '+reported.name)+'</b></p><p>From a community alert. This is not a verified spawn, expiry, or ordinary wild encounter.</p>'+htmlButton('reported-area',reported.id,'Open reported area')):'';
 return heading+alertSpot+content+'<div id="hunting-task-journal">'+(typeof journal==='function'?journal():'')+'</div>';
}
window.v5OpenHuntingTask=function(speciesName,reportedAreaId){
 const I=catalog(),q=typeof speciesName==='string'?speciesName.trim().slice(0,80):'';
 if(!I||!q)return false;
 const matches=[...I.values()].filter(row=>V5StarterDex.norm(row.name)===V5StarterDex.norm(q));
 if(matches.length!==1)return false;
 const row=matches[0],reported=typeof V5Routes!=='undefined'?V5Routes.find(a=>a.id===reportedAreaId):null;
 Object.assign(prefs(),{query:row.name,region:reported?.region||'',exact:row.id,page:0,reported:reported||null});
 go('Adventure','Hunting');return true;
};
document.addEventListener('submit',event=>{
 const form=event.target;
 if(!form.matches('[data-hunting-task-search]'))return;
 event.preventDefault();
 const raw=new FormData(form),region=raw.get('region');
 Object.assign(prefs(),{query:String(raw.get('species')||'').trim().slice(0,80),region:regions.includes(region)?region:'',page:0,exact:null,reported:null});rerender();
});
document.addEventListener('click',event=>{
 const b=event.target.closest('[data-hunting-task-action]');if(!b)return;
 let value;try{value=JSON.parse(b.dataset.huntingTaskValue)}catch{return;}
 const action=b.dataset.huntingTaskAction,u=prefs(),I=catalog();if(!I)return;
 if(action==='reported-area'){if(u.reported?.id===value)window.v5OpenAreaReference?.(value);return;}
 if(action==='page'){if(Number.isInteger(value)){u.page=value;rerender();}return;}
 const row=I.get(Array.isArray(value)?value[0]:value);if(!row)return;
 if(action==='species'){window.v5OpenRequestedSpecies?.(row.name,true);return;}
 if(action==='official'){if(row.imported)window.v5OpenJournalHuntingLocations?.(row.imported.name);return;}
 const {groups,hints}=sources(row,u.region);
 const g=groups.find(g=>g.key===value[1]);
 if(action==='journal'&&g){plan(row,g.region,g.area);return;}
 if(action==='map'&&g&&Number.isInteger(row.imported?.id)){
  const id=row.imported.id,ui=V().ui;
  ui.atlasHuntV5={query:String(id),speciesId:id,region:g.region,area:g.area,method:'',horde:'all',season:''};
  ui['detail:v5atlas-hunt']=true;
  (ui.atlasV5??={layers:{},zoom:100,mode:'none'}).mobileFocus=false;
  go('Adventure','Map atlas');return;
 }
 const hint=hints.find(h=>h.routeId===value[1]&&(action==='area'||h.sector===value[2]));
 if(action==='area'&&hint)window.v5OpenAreaReference?.(hint.routeId);
 if(action==='public-journal'&&hint)plan(row,hint.region,hint.area);
});
window.V5HuntingTaskUI={panel};
})();
