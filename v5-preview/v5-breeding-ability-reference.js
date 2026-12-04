/* Breeding reference, not a pairing certification or inventory mutation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5BreedingAbilityReference=api})(globalThis,function(){
'use strict';
const norm=x=>String(x??'').trim().toLowerCase(),list=x=>Array.isArray(x)?x:[],id=x=>Number.isSafeInteger(x)&&x>=0;
const source={guide:'https://forums.pokemmo.com/index.php?/topic/161120-breeding-guide-for-hidden-ability-ha-shiny-ot/',official:'https://forums.pokemmo.com/index.php?/topic/150494-changelog-15102022-pokemmos-10th-anniversary-part-3/',patch:'https://pokemmo.shoutwiki.com/wiki/Ability_Patch'};
function abilities(p){
 const rows=new Map();
 for(const a of list(p?.abilities)){
  if(!a||typeof a.name!=='string'||!a.name.trim())continue;
  const k=norm(a.name),kind=a.is_hidden===true?'hidden':a.is_hidden===false?'ordinary':'slot-unresolved';
  if(!rows.has(k))rows.set(k,{name:a.name.trim(),kind});
  else if(rows.get(k).kind!==kind)rows.get(k).kind='slot-unresolved';
 }
 return [...rows.values()];
}
function groups(p){return [...new Set(list(p?.egg_groups).filter(x=>typeof x==='string'&&x.trim()).map(norm))]}
function genders(p){const r=p?.gender_ratio;return r===255?['Genderless']:r===0?['Male']:r===254?['Female']:Number.isInteger(r)&&r>0&&r<254?['Male','Female']:[]}
function reference(p,all){
 const known=Array.isArray(all)&&all.length<=20000?all:[],byId=new Map(),duplicates=new Set();
 for(const x of known)if(id(x?.id)){if(byId.has(x.id))duplicates.add(x.id);else byId.set(x.id,x)}
 const family=new Set(),queue=[];
 if(p&&byId.get(p.id)===p&&!duplicates.has(p.id)){family.add(p.id);queue.push(p.id)}
 const edges=new Map();
 for(const x of byId.values())if(!duplicates.has(x.id))for(const e of list(x.evolutions))if(id(e?.id)&&byId.has(e.id)&&!duplicates.has(e.id)){
  for(const [a,b] of [[x.id,e.id],[e.id,x.id]]){const s=edges.get(a)||new Set();s.add(b);edges.set(a,s)}
 }
 for(let i=0;i<queue.length;i++)for(const k of edges.get(queue[i])||[])if(!family.has(k)){family.add(k);queue.push(k)}
 const g=groups(p),ordinary=g.filter(x=>!['cannot breed','ditto','genderless'].includes(x)),sex=genders(p),blocked=g.includes('cannot breed')||g.includes('ditto'),candidates=[];
 if(p&&!blocked&&g.length&&sex.length&&family.size)for(const x of byId.values()){
  if(duplicates.has(x.id)||x.obtainable!==true)continue;
  const xg=groups(x),xs=genders(x),same=family.has(x.id),shared=ordinary.filter(k=>xg.includes(k)),ditto=xg.includes('ditto')&&xs.includes('Genderless');
  if(xg.includes('cannot breed'))continue;
  const opposite=sex.includes('Male')&&xs.includes('Female')||sex.includes('Female')&&xs.includes('Male');
  if(!ditto&&!(opposite&&shared.length)&&!(same&&sex.includes('Genderless')&&xs.includes('Genderless')))continue;
  candidates.push({id:x.id,name:x.name,groups:shared,genders:xs,sameLine:same,ditto,kind:ditto?'ditto':same?'same-line':'shared-egg-group'});
 }
 return {abilities:abilities(p),groups:g,genders:sex,family:[...family],candidates:candidates.sort((a,b)=>Number(b.sameLine)-Number(a.sameLine)||a.name.localeCompare(b.name)),status:!p?'missing-reference':blocked?'special-case':!g.length||!sex.length||!family.size?'unresolved':'reference-only',certified:false};
}
function goal(p,name){const matches=abilities(p).filter(a=>norm(a.name)===norm(name));return matches.length===1?{name:matches[0].name,kind:matches[0].kind,requiresHAReview:matches[0].kind!=='ordinary',certified:false}:null}
return {abilities,reference,goal,source};
});