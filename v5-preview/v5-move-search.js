/* Same-record learnset matching from the local official reference. No data bundled. */
const V5MoveSearch=(function(){
'use strict';
const key=s=>String(s??'').trim().replace(/\s+/g,' ').toLocaleLowerCase('en');
const labels={TM:'TM',HM:'HM','TM??':'TM (exact machine not identified)',TUTOR:'Tutor',EGG:'Egg move',PREVO:'Earlier evolution (listed)',EVOLVE:'On evolution',SPECIAL:'Special method (details not listed)','EGG & ITEM':'Egg move and item'};
function lookup(index){
 const byName=new Map();
 for(const move of index.mv.values()){
  const k=key(move.name);
  if(!k)continue;
  if(!byName.has(k))byName.set(k,[]);
  byName.get(k).push(move.id);
 }
 return byName;
}
function resolve(index,values,byName=lookup(index)){
 if(!Array.isArray(values)||values.length>4)return {ids:[],error:'Choose up to four moves.'};
 const ids=[];
 for(const value of values){
  const q=key(value);
  if(!q)continue;
  const idsAtName=byName.get(q)||[];
  const explicit=/(?:^|\s)#?(\d+)$/.exec(q);
  const id=idsAtName.length===1?idsAtName[0]:explicit?Number(explicit[1]):undefined;
  const record=index.mv.get(id);
  if(idsAtName.length>1)return {ids:[],error:'“'+String(value).trim()+'” matches multiple moves; use a move ID.'};
  if(!record||(explicit&&!(idsAtName.length===1||q===String(id)||q==='#'+id||q===key(record.name)+' #'+id)))return {ids:[],error:'“'+String(value).trim()+'” is not in the loaded move catalog.'};
  if(!ids.includes(id))ids.push(id);
 }
 return {ids,error:''};
}
function methodLabels(records){
 const levels=new Set(),methods=new Set();
 for(const record of records){
  const code=String(record.type??'').trim().toUpperCase();
  if(code==='LEVEL'){
   if(Number.isInteger(record.level)&&record.level>=0)levels.add(record.level);
   else methods.add('Level-up (level not listed)');
  }else methods.add(Object.hasOwn(labels,code)?labels[code]:'Method not identified'+(code?' ('+code+')':''));
 }
 return [...[...levels].sort((a,b)=>a-b).map(n=>'Level '+n),...methods];
}
function matches(index,ids){
 if(!Array.isArray(ids)||!ids.length||ids.length>4||new Set(ids).size!==ids.length||ids.some(id=>!index.mv.has(id)))return [];
 const byMove=ids.map(id=>{
  const hits=new Map();
  for(const {species,record} of index.learners.get(id)||[]){
   if(!hits.has(species.id))hits.set(species.id,[]);
   hits.get(species.id).push(record);
  }
  return hits;
 });
 return [...byMove[0].keys()].filter(id=>byMove.every(hits=>hits.has(id))).map(id=>({
  species:index.sp.get(id),moves:ids.map((moveId,i)=>({move:index.mv.get(moveId),methods:methodLabels(byMove[i].get(id))}))
 })).sort((a,b)=>a.species.name.localeCompare(b.species.name)||a.species.id-b.species.id);
}
function panel(index,open){
 const u=V().ui.moveCombinationSearchV5||{},values=u.values||[],byName=lookup(index);
 const canSearch=index.sp.size>0&&index.mv.size>0;
 const notice='<p>Find Pokémon whose loaded learnset lists every entered move. This does not confirm that breeding paths, forms, prerequisites, or move combinations are simultaneously legal in game.</p>';
 if(!canSearch)return details('Move combination search',notice+'<p>Load both Pokémon and move reference records under Game exports to search.</p>','v5-move-combination');
 const options=[...index.mv.values()].filter(m=>key(m.name)).sort((a,b)=>a.name.localeCompare(b.name)||a.id-b.id).map(m=>'<option value="'+esc(byName.get(key(m.name)).length===1?m.name:m.name+' #'+m.id)+'"></option>').join('');
 const form='<form data-v5-move-combination>'+grid(Array.from({length:4},(_,i)=>field('move'+i,'Move '+(i+1)+(i?' (optional)':''),values[i]||'','text','list="v5-combination-moves" maxlength="80" autocomplete="off"')).join(''))+'<datalist id="v5-combination-moves">'+options+'</datalist><button class="primary" type="submit">Find Pokémon</button></form>';
 const {ids,error}=resolve(index,values,byName);
 let outcome='<p>Choose one to four move names or IDs. Repeated moves count once.</p>';
 if(error)outcome='<p role="alert">'+esc(error)+'</p>';
 else if(ids.length){
  const page=V5Catalog.page(matches(index,ids),u.page||0,25);
  outcome='<p role="status">'+page.total+' matching Pokémon'+(page.total?' · Page '+(page.index+1)+' of '+page.pages:'')+'</p>';
  if(!page.total)outcome+='<p>No single Pokémon record lists all these moves in the loaded export. Absence from the export is not proof the combination is impossible.</p>';
  outcome+=page.rows.map(({species,moves})=>card(esc(species.name)+' · #'+species.id,open('species',species.id,'Pokémon details')+'<ul>'+moves.map(({move,methods})=>'<li><b>'+esc(move.name)+'</b>: '+esc(methods.join(' / '))+'</li>').join('')+'</ul>')).join('');
  if(page.pages>1)outcome+='<button type="button" data-v5-move-search-page="'+(page.index-1)+'" '+(page.index===0?'disabled':'')+'>Previous matches</button> <button type="button" data-v5-move-search-page="'+(page.index+1)+'" '+(page.index+1===page.pages?'disabled':'')+'>Next matches</button>';
 }
 return details('Move combination search',notice+form+outcome,'v5-move-combination');
}
if(typeof document!=='undefined'){
 document.addEventListener('submit',e=>{
  if(!e.target.hasAttribute('data-v5-move-combination'))return;
  e.preventDefault();
  const data=new FormData(e.target);
  V().ui.moveCombinationSearchV5={values:Array.from({length:4},(_,i)=>String(data.get('move'+i)||'').trim().slice(0,80)),page:0};
  rerender();
 });
 document.addEventListener('click',e=>{
  const button=e.target.closest('[data-v5-move-search-page]');
  if(!button||button.disabled||!V().ui.moveCombinationSearchV5)return;
  V().ui.moveCombinationSearchV5.page=Number(button.dataset.v5MoveSearchPage)||0;
  rerender();
 });
}
return {resolve,matches,panel};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5MoveSearch;
