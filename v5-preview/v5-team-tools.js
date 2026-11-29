/* Team type coverage and exhaustive species filters; no game data bundled. */
const V5TeamTools=(function teamTools(D){
'use strict';
const list=x=>Array.isArray(x)?x:[],norm=x=>String(x??'').trim().toLowerCase(),has=(a,x)=>list(a).includes(x);
function search(species,f={},owned=[]){
 const ids=new Set(owned.map(p=>p.species_id)),move=f.moveId===''||f.moveId==null?null:Number(f.moveId),stat=f.stat||'',min=f.min===''||f.min==null?0:Number(f.min);
 if(stat&&!['hp','attack','defense','sp_attack','sp_defense','speed','total'].includes(stat)||!Number.isFinite(min)||min<0)throw Error('Invalid stat filter');
 return species.filter(p=>{
 const q=norm(f.q),s=D.summary(p),v=stat==='total'?s.total:p.stats?.[stat];
 if(q&&!norm(p.name).includes(q)&&String(p.id)!==q)return false;
 if(f.type&&!has(p.types,f.type)||f.type2&&!has(p.types,f.type2)||f.tier&&!has(p.tiers,f.tier)||f.egg&&!has(p.egg_groups,f.egg))return false;
 if(f.ability&&!list(p.abilities).some(a=>String(a.id)===String(f.ability)))return false;
 if(f.region&&!list(p.locations).some(l=>l.region_name===f.region))return false;
 if(move!==null&&!list(p.moves).some(m=>m.id===move&&(!f.method||m.type===f.method)))return false;
 if(f.owned==='yes'&&!ids.has(p.id)||f.owned==='no'&&ids.has(p.id))return false;
 if(f.obtainable==='yes'&&p.obtainable!==true||f.obtainable==='no'&&p.obtainable===true)return false;
 if(stat&&(!Number.isFinite(v)||v<min))return false;
 if(f.defend){let m;try{m=D.match(f.defend,p.types)}catch{return false}if(f.response==='resist'&&m>=1||f.response==='weak'&&m<=1||f.response==='immune'&&m!==0)return false}
 return true;
 }).sort((a,b)=>{if(f.sort==='stat'&&stat){let val=p=>stat==='total'?D.summary(p).total:p.stats?.[stat];return (val(b)??-1)-(val(a)??-1)||a.id-b.id}return a.id-b.id});
}
function coverage(slots,species,moves){
 if(!Array.isArray(slots)||slots.length>6)throw Error('Choose up to six team members');
 const sp=new Map(species.map(p=>[p.id,p])),mv=new Map(moves.map(m=>[m.id,m]));
 const members=slots.map((s,i)=>{if(!s||s.speciesId==null)return null;let p=sp.get(s.speciesId),warnings=[],attackTypes=new Set(),chosen=[];
 if(!p)return {slot:i+1,name:'Species #'+s.speciesId,types:[],attackTypes:[],warnings:['Species record missing'],chosen};
 let types=[...new Set(list(p.types))];if(!types.length||types.some(t=>!D.types.includes(t))){warnings.push('Type information unavailable');types=[]}
 let selected=list(s.moveIds);if(selected.length>4)throw Error('Choose no more than four moves per member');
 if(new Set(selected).size!==selected.length)warnings.push('Duplicate move selection');
 for(const id of new Set(selected)){let m=mv.get(id),legal=list(p.moves).some(x=>x.id===id);
 if(!m){warnings.push('Missing move #'+id);continue}
 if(!legal)warnings.push(m.name+' not listed in this learnset');
 const damaging=['Physical','Special'].includes(m.skill_damage_type)&&m.base_power>0&&D.types.includes(m.type);
 chosen.push({id,name:m.name,legal,damaging});if(legal&&damaging)attackTypes.add(m.type);
 }
 return {slot:i+1,name:p.name,types,attackTypes:[...attackTypes],chosen,warnings,obtainable:p.obtainable===true};
 }).filter(Boolean);
 const defense=D.types.map(t=>{let values=members.map(p=>p.types.length?D.match(t,p.types):null);return {type:t,values,weak:values.filter(v=>v>1).length,resist:values.filter(v=>v>0&&v<1).length,immune:values.filter(v=>v===0).length,neutral:values.filter(v=>v===1).length,unknown:values.filter(v=>v===null).length}});
 const attack=D.types.map(t=>({type:t,superEffective:members.filter(p=>p.attackTypes.some(a=>D.match(a,[t])>1)).map(p=>p.slot),neutralOrBetter:members.filter(p=>p.attackTypes.some(a=>D.match(a,[t])>=1)).map(p=>p.slot)}));
 return {members,defense,attack,gaps:defense.filter(x=>x.weak>0&&!x.resist&&!x.immune).map(x=>x.type),uncovered:attack.filter(x=>!x.superEffective.length).map(x=>x.type)};
}
return {search,coverage};
})(typeof module!=='undefined'&&module.exports?require('./v5-dex-detail.js'):V5DexDetail);
if(typeof module!=='undefined'&&module.exports)module.exports=V5TeamTools;
