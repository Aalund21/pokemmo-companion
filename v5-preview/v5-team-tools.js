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
function opponentCoverage(slots,species,moves,filters={}){
 const base=coverage(slots,species,moves),groups=new Map(),sp=new Map(species.map(p=>[p.id,p]));
 for(const p of species){if(filters.obtainable&&p.obtainable!==true||filters.tier&&!(p.tiers||[]).includes(filters.tier)||!Array.isArray(p.types)||!p.types.length||p.types.length>2||p.types.some(t=>!D.types.includes(t)))continue;const types=[...new Set(p.types)].sort(),key=types.join('/'),g=groups.get(key)||{types,count:0,examples:[]};g.count++;if(g.examples.length<5)g.examples.push(p.name);groups.set(key,g)}
 const rows=[...groups.values()].map(g=>{const hits=base.members.map(m=>({slot:m.slot,best:Math.max(0,...m.attackTypes.map(a=>D.match(a,g.types)))}));return {...g,hits,superEffective:hits.filter(x=>x.best>1).map(x=>x.slot),neutralOrBetter:hits.filter(x=>x.best>=1).map(x=>x.slot)}}).sort((a,b)=>a.neutralOrBetter.length-b.neutralOrBetter.length||a.superEffective.length-b.superEffective.length||b.count-a.count||a.types.join('/').localeCompare(b.types.join('/')));
 return {rows,totalSpecies:rows.reduce((n,r)=>n+r.count,0),noNeutral:rows.filter(r=>!r.neutralOrBetter.length).reduce((n,r)=>n+r.count,0),noSuper:rows.filter(r=>!r.superEffective.length).reduce((n,r)=>n+r.count,0)};
}
function teammateCandidates(slots,species,moves,{tier='',obtainable=true,ownedIds=null}={}){
 const b=coverage(slots,species,moves),gaps=b.defense.filter(x=>x.weak>0&&!x.resist&&!x.immune),existing=new Set(slots.filter(Boolean).map(x=>x.speciesId)),mv=new Map(moves.map(m=>[m.id,m])),rows=[];
 for(const p of species){if(existing.has(p.id)||obtainable&&p.obtainable!==true||tier&&!(p.tiers||[]).includes(tier)||ownedIds&&!ownedIds.includes(p.id)||!Array.isArray(p.types)||!p.types.length||p.types.length>2||p.types.some(t=>!D.types.includes(t)))continue;const patches=gaps.filter(x=>D.match(x.type,p.types)<1).map(x=>x.type),worsens=gaps.filter(x=>D.match(x.type,p.types)>1).map(x=>x.type);
 const available=new Set((p.moves||[]).map(x=>x.id)),learned=[...available].map(id=>mv.get(id)).filter(m=>m&&['Physical','Special'].includes(m.skill_damage_type)&&m.base_power>0&&D.types.includes(m.type)),uncovered=b.uncovered.slice(),chosen=[];while(chosen.length<4&&uncovered.length){let best=null;for(const m of learned){if(chosen.some(x=>x.id===m.id))continue;const covers=uncovered.filter(t=>D.match(m.type,[t])>1);if(covers.length&&(!best||covers.length>best.covers.length||covers.length===best.covers.length&&m.base_power>best.move.base_power))best={move:m,covers}}if(!best)break;chosen.push(best.move);for(const x of best.covers)uncovered.splice(uncovered.indexOf(x),1)}
 const covers=b.uncovered.filter(x=>!uncovered.includes(x));rows.push({id:p.id,name:p.name,types:p.types,patches,worsens,covers,moveIds:chosen.map(x=>x.id),moves:chosen.map(x=>x.name),score:patches.length*3+covers.length-worsens.length*2})}
 rows.sort((a,b)=>b.score-a.score||b.patches.length-a.patches.length||b.covers.length-a.covers.length||a.id-b.id);return {rows:rows.slice(0,20),considered:rows.length,gaps:gaps.map(x=>x.type)};
}
function trainerPreparation(trainer,starter,slots,species,moves){
 const base=coverage(slots,species,moves),variants=list(trainer.teamVariants),chosen=variants.find(v=>v.starter===starter);
 if(variants.length&&starter&&!chosen)throw Error('Unknown starter variant');
 const team=list(trainer.team),names=chosen?list(chosen.species):[],rows=team.map((t,i)=>{
  const name=variants.length?(chosen?names[i]:null):t.species, matches=name?species.filter(p=>norm(p.name)===norm(name)):[];
  const p=matches.length===1?matches[0]:null,types=list(p?.types),valid=types.length>0&&types.length<=2&&types.every(x=>D.types.includes(x));
  const level=Number.isInteger(t.level)&&t.level>0?t.level:null;
  if(!valid)return {name:name||null,level,status:!name?'Opponent species unresolved':matches.length>1?'Ambiguous species name':!p?'Species missing from local export':'Type data unavailable',members:[]};
  const members=base.members.map(m=>{
   const hit=m.attackTypes.length?Math.max(...m.attackTypes.map(x=>D.match(x,types))):null;
   const incoming=m.types.length?Math.max(...types.map(x=>D.match(x,m.types))):null;
   return {slot:m.slot,name:m.name,bestHit:hit,incoming};
  });
  return {name:p.name,speciesId:p.id,level,types,status:'Reference type matchup',members,superEffective:members.filter(x=>x.bestHit>1).map(x=>x.slot),neutralOrBetter:members.filter(x=>x.bestHit>=1).map(x=>x.slot)};
 });
 return {rows,requiresStarter:variants.length>0&&!chosen,known:rows.filter(r=>r.status==='Reference type matchup').length,unknown:rows.filter(r=>r.status!=='Reference type matchup').length,teamSize:base.members.length};
}
return {search,coverage,opponentCoverage,teammateCandidates,trainerPreparation};
})(typeof module!=='undefined'&&module.exports?require('./v5-dex-detail.js'):V5DexDetail);
if(typeof module!=='undefined'&&module.exports)module.exports=V5TeamTools;
