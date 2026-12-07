/* Exact type filters for locally loaded PokeMMO species. */
const V5DexTypeFilter=(function(){
 'use strict';
 const types=['Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground','Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel'];
 const norm=x=>typeof x==='string'?x.trim().toLowerCase():'';
 const known=new Map(types.map(t=>[norm(t),t]));
 function selected(...input){return [...new Set(input.map(x=>known.get(norm(x))).filter(Boolean))];}
 function match(entry,first='',second=''){
  const want=selected(first,second);
  if(!want.length)return true;
  return Array.isArray(entry?.types)&&want.every(t=>entry.types.some(x=>norm(x)===norm(t)));
 }
 function nameKey(x){return norm(x).normalize('NFKD').replace(/\p{M}/gu,'').replace(/♀/g,'f').replace(/♂/g,'m').replace(/[^a-z0-9]/g,'');}
 function legacyIndex(records){
  const byId=new Map();
  if(Array.isArray(records))for(const record of records)
   if(Number.isInteger(record?.id)&&typeof record.name==='string'&&Array.isArray(record.types)&&record.types.some(t=>known.has(norm(t))))
    byId.set(record.id,record);
  return byId;
 }
 function legacyMatch(byId,row,first,second){
  if(!selected(first,second).length)return true;
  const record=byId.get(row.id);
  // Do not silently assign another form's types to a tracker entry.
  return !!record&&nameKey(row.n)===nameKey(record.name)&&match(record,first,second);
 }
 function emptyMessage(first,second,exists){
  const wanted=selected(first,second);
  if(!wanted.length)return 'No Pokémon match your filters.';
  if(exists)return 'Pokémon with '+wanted.join(' / ')+' typing exist here, but none match your other filters.';
  return wanted.length===2?'No '+wanted.join(' / ')+' type combination is listed in this Pokédex.':'No '+wanted[0]+'-type Pokémon are listed in this Pokédex.';
 }
 function fields(first,second,{legacy=false,enabled=true}={}){
  const picker=(field,label,value,id)=>'<label>'+label+'<select name="'+field+'"'+(id?' id="'+id+'"':'')+(enabled?'':' disabled')+'><option value="">Any type</option>'+types.map(t=>'<option value="'+t+'"'+(t===selected(value)[0]?' selected':'')+'>'+t+'</option>').join('')+'</select></label>';
  return '<div class="vgrid">'+picker('typeFirst','Type 1',first,legacy?'dex-type-first':'')+picker('typeSecond','Type 2 (optional)',second,legacy?'dex-type-second':'')+'</div><small>'+(enabled?'One type includes single- and dual-type Pokémon. Two different types must both match, in either order.':'Import PokeMMO Pokédex data to search by type.')+'</small>';
 }
 return {types,selected,match,legacyIndex,legacyMatch,fields,emptyMessage};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5DexTypeFilter;
