/* Team type coverage and exhaustive species filters; no game data bundled. */
const V5TeamTools=(function teamTools(D){
'use strict';
const list=x=>Array.isArray(x)?x:[],norm=x=>String(x??'').trim().toLowerCase(),has=(a,x)=>list(a).includes(x);
function search(species,f={},owned=[]){
 const ids=new Set(owned.map(p=>p.species_id)),move=f.moveId===''||f.moveId==null?null:Number(f.moveId),stat=f.stat||'',min=f.min===''||f.min==null?0:Number(f.min);
 if(stat&&!['hp','attack','defense','sp_attack','sp_defense','speed','total'].includes(stat)||!Number.isFinite(min)||min<0)throw Error('Invalid stat filter');
 const q=norm(f.q),sortValues=f.sort==='stat'&&stat?new Map():null;
 return species.filter(p=>{
 if(q&&!norm(p.name).includes(q)&&String(p.id)!==q)return false;
 if(f.type&&!has(p.types,f.type)||f.type2&&!has(p.types,f.type2)||f.tier&&!has(p.tiers,f.tier)||f.egg&&!has(p.egg_groups,f.egg))return false;
 if(f.ability&&!list(p.abilities).some(a=>String(a.id)===String(f.ability)))return false;
 if(f.region&&!list(p.locations).some(l=>l.region_name===f.region))return false;
 if(move!==null&&!list(p.moves).some(m=>m.id===move&&(!f.method||m.type===f.method)))return false;
 if(f.owned==='yes'&&!ids.has(p.id)||f.owned==='no'&&ids.has(p.id))return false;
 if(f.obtainable==='yes'&&p.obtainable!==true||f.obtainable==='no'&&p.obtainable===true)return false;
 const v=stat==='total'?D.summary(p).total:stat?p.stats?.[stat]:null;
 if(stat&&(!Number.isFinite(v)||v<min))return false;
 if(f.defend){let m;try{m=D.match(f.defend,p.types)}catch{return false}if(f.response==='resist'&&m>=1||f.response==='weak'&&m<=1||f.response==='immune'&&m!==0)return false}
 if(sortValues)sortValues.set(p,v);
 return true;
 }).sort((a,b)=>(sortValues?sortValues.get(b)-sortValues.get(a):0)||a.id-b.id);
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
 // Type-chart results depend on types, not the individual species or move.
 // Cache within a recommendation only, retaining learnset order and move-power tie breaks.
 const defenseProfiles=new Map(),attackProfiles=new Map();
 const defenseProfile=types=>{
  const key=[...new Set(types)].sort().join('/');
  if(!defenseProfiles.has(key)){const patches=[],worsens=[];for(const {type} of gaps){const value=D.match(type,types);if(value<1)patches.push(type);else if(value>1)worsens.push(type)}defenseProfiles.set(key,{patches,worsens})}
  return defenseProfiles.get(key);
 };
 const attackProfile=type=>{
  if(!attackProfiles.has(type))attackProfiles.set(type,new Set(b.uncovered.filter(t=>D.match(type,[t])>1)));
  return attackProfiles.get(type);
 };
 for(const p of species){
  if(existing.has(p.id)||obtainable&&p.obtainable!==true||tier&&!(p.tiers||[]).includes(tier)||ownedIds&&!ownedIds.includes(p.id)||!Array.isArray(p.types)||!p.types.length||p.types.length>2||p.types.some(t=>!D.types.includes(t)))continue;
  const profile=defenseProfile(p.types),patches=profile.patches.slice(),worsens=profile.worsens.slice();
  const available=new Set((p.moves||[]).map(x=>x.id)),learned=[...available].map(id=>mv.get(id)).filter(m=>m&&['Physical','Special'].includes(m.skill_damage_type)&&m.base_power>0&&D.types.includes(m.type)).map(move=>({move,coverage:attackProfile(move.type)}));
  const uncovered=b.uncovered.slice(),chosen=[];
  while(chosen.length<4&&uncovered.length){let best=null;for(const {move,coverage} of learned){if(chosen.some(x=>x.id===move.id))continue;const covers=uncovered.filter(t=>coverage.has(t));if(covers.length&&(!best||covers.length>best.covers.length||covers.length===best.covers.length&&move.base_power>best.move.base_power))best={move,covers}}if(!best)break;chosen.push(best.move);for(const x of best.covers)uncovered.splice(uncovered.indexOf(x),1)}
  const covers=b.uncovered.filter(x=>!uncovered.includes(x));rows.push({id:p.id,name:p.name,types:p.types,patches,worsens,covers,moveIds:chosen.map(x=>x.id),moves:chosen.map(x=>x.name),score:patches.length*3+covers.length-worsens.length*2})
 }
 rows.sort((a,b)=>b.score-a.score||b.patches.length-a.patches.length||b.covers.length-a.covers.length||a.id-b.id);return {rows:rows.slice(0,20),considered:rows.length,gaps:gaps.map(x=>x.type)};
}
// Compare individual owned replacements using only the imported moves, not hypothetical learnsets.
function ownedPartySwaps(records,species,moves,{cap=null,consumedIds=[],reservedIds=[],protectedIds=[],slot=null}={}){
 if(!Array.isArray(records)||records.length>20000||!Array.isArray(species)||!Array.isArray(moves))throw Error('Invalid roster or reference');
 if(cap!==null&&(!Number.isInteger(cap)||cap<1||cap>100))throw Error('Confirm an obedience cap between 1 and 100');
 const by=new Map(species.map(p=>[p.id,p])),mv=new Map(moves.map(m=>[m.id,m])),used=new Set(consumedIds),reserved=new Set(reservedIds),protectedSet=new Set(protectedIds),seen=new Set(),party=[],storage=[],excluded={consumed:0,reserved:0,form:0,level:0,reference:0,cap:0,other:0};
 const validTypes=p=>Array.isArray(p?.types)&&p.types.length>0&&p.types.length<=2&&p.types.every(t=>D.types.includes(t));
 const model=p=>{
  const ref=by.get(p.species_id),known=Array.isArray(p.moves)?[...new Set(p.moves.map(x=>x.move_id))].slice(0,4):[],moveIds=known.filter(id=>mv.has(id)),attacks=moveIds.filter(id=>{const m=mv.get(id);return ['Physical','Special'].includes(m.skill_damage_type)&&m.base_power>0&&D.types.includes(m.type)}).map(id=>mv.get(id).type);
  return {id:p.object_id,speciesId:p.species_id,name:p.species_name,level:p.level,types:p.form_id===0&&validTypes(ref)?ref.types:[],attackTypes:[...new Set(attacks)],moveIds,unknownMoves:!Array.isArray(p.moves)||known.some(id=>!mv.has(id)),protected:protectedSet.has(p.object_id),reserved:reserved.has(p.object_id),aboveCap:cap!==null&&p.level>cap,location:p.location};
 };
 for(const p of records){if(typeof p.object_id!=='string'||!p.object_id||seen.has(p.object_id))continue;seen.add(p.object_id);
  const inParty=p.location==='party'||list(p.locations).includes('party');
  if(used.has(p.object_id)){excluded.consumed++;continue}
  if(inParty){party.push(model(p));continue}
  if(!['pc','accountPC'].includes(p.location)&&!list(p.locations).some(x=>['pc','accountPC'].includes(x))){excluded.other++;continue}
  if(reserved.has(p.object_id)){excluded.reserved++;continue}
  if(p.form_id!==0){excluded.form++;continue}
  if(!Number.isInteger(p.level)||p.level<1||p.level>100){excluded.level++;continue}
  if(!validTypes(by.get(p.species_id))){excluded.reference++;continue}
  if(cap!==null&&p.level>cap){excluded.cap++;continue}
  storage.push(model(p));
 }
 if(party.length>6)throw Error('Imported party has more than six unique Pokémon; refresh the snapshot');
 // Compute each distinct defensive and known-move type profile once per
 // review. OR-ing flags preserves the original any-member coverage rules.
 const weak=1,resist=2,neutralHit=4,superHit=8,defenseCache=new Map(),attackCache=new Map();
 const cached=(cache,types,build)=>{
  const key=JSON.stringify([...new Set(types)].sort());
  if(!cache.has(key))cache.set(key,D.types.map(t=>build(t,types)));
  return cache.get(key);
 };
 const addMember=(summary,p)=>{
  if(p.aboveCap)summary.above++;
  if(p.aboveCap||!Number.isInteger(p.level)||p.level<1||p.level>100)return;
  if(!p.types.length)summary.unknown++;
  const defense=cached(defenseCache,p.types,(t,types)=>{
   if(!types.length)return 0;
   const m=D.match(t,types);return m>1?weak:m<1?resist:0;
  });
  const attack=cached(attackCache,p.attackTypes,(t,types)=>{
   const best=Math.max(0,...types.map(a=>D.match(a,[t])));
   return best>1?neutralHit|superHit:best>=1?neutralHit:0;
  });
  for(let i=0;i<D.types.length;i++)summary.flags[i]|=defense[i]|attack[i];
 };
 const summarize=team=>{
  const result={flags:D.types.map(()=>0),unknown:0,above:0};
  for(const p of team)addMember(result,p);
  return result;
 };
 const evaluate=({flags,unknown,above})=>({
  gaps:D.types.filter((_,i)=>(flags[i]&weak)&&!(flags[i]&resist)),
  noNeutral:D.types.filter((_,i)=>!(flags[i]&neutralHit)),
  noSuper:D.types.filter((_,i)=>!(flags[i]&superHit)),unknown,above
 });
 const base=evaluate(summarize(party)),slots=party.map((p,i)=>({index:i,member:p}));if(party.length<6)slots.push({index:party.length,member:null});
 if(slot!==null&&(!Number.isInteger(slot)||!slots.some(x=>x.index===slot)))throw Error('Choose an existing party slot or empty slot');
 const selectedSlots=slots.filter(x=>slot===null||slot===x.index).map(x=>({...x,summary:summarize(party.filter((_,i)=>i!==x.index))}));
 const rows=[];for(const p of storage)for(const x of selectedSlots){
  const summary={...x.summary,flags:x.summary.flags.slice()};addMember(summary,p);
  const q=evaluate(summary),delta=(a,b)=>a.filter(t=>!b.includes(t)),patched=delta(base.gaps,q.gaps),newGaps=delta(q.gaps,base.gaps),offense=delta(base.noSuper,q.noSuper),lostOffense=delta(q.noSuper,base.noSuper),neutral=delta(base.noNeutral,q.noNeutral),lostNeutral=delta(q.noNeutral,base.noNeutral);
  rows.push({candidate:p,slot:x.index,outgoing:x.member,patched,newGaps,offense,lostOffense,neutral,lostNeutral,after:q,score:4*(base.above-q.above)+3*(patched.length-newGaps.length)+2*(neutral.length-lostNeutral.length)+offense.length-lostOffense.length});
 }
 rows.sort((a,b)=>b.score-a.score||b.candidate.level-a.candidate.level||a.candidate.id.localeCompare(b.candidate.id)||a.slot-b.slot);
 return {party,base,rows:rows.slice(0,100),considered:storage.length,comparisons:rows.length,excluded,cap,notice:'Type-only comparison using imported individual moves. Above-cap party members are excluded from coverage; unknown cap means eligibility is unverified. No live data, battle predictions, move purchases, EV training or party changes. Reserved breeding parents and consumed records are excluded; protected Pokémon may be used for battles.'};
}
// Individual counter review. Opponent stats are explicitly hypothetical, never inferred from a trainer listing.
function prepareOwnedCounterPool(trainer,starter,records,species,moves,P,{cap=null,consumedIds=[],reservedIds=[],scenario=false,partyOnly=false,candidateLimit=20}={},collectStats=true,reusePool=null){
 if(!Number.isInteger(candidateLimit)||candidateLimit<1||candidateLimit>480)throw Error('Invalid candidate limit');
 if(cap!==null&&(!Number.isInteger(cap)||cap<1||cap>100))throw Error('Confirm regional cap');
 if(!Array.isArray(records)||records.length>20000)throw Error('Invalid imported roster');
 const base=trainerPreparation(trainer,starter,[],species,moves);if(base.specialFormat)return {special:{rows:[],requiresStarter:false,rosterIssue:base.rosterIssue,specialFormat:true,cap,excluded:{consumed:0,reserved:0,cap:0,reference:0,invalid:0},considered:0,scenario:false,notice:base.rosterIssue}};
 const options={cap,consumedIds,reservedIds,partyOnly};
 const data=reusePool?reusePool(options):collectOwnedCounterPool(records,species,moves,P,options,collectStats);
 return {base,...data,cap,scenario,candidateLimit};
}
// Eligibility, known moves and owned stats depend on the roster, not the opponent.
function collectOwnedCounterPool(records,species,moves,P,{cap,consumedIds,reservedIds,partyOnly},collectStats){
const by=new Map(species.map(p=>[p.id,p])),mv=new Map(moves.map(m=>[m.id,m])),used=new Set(consumedIds),reserved=new Set(reservedIds),seen=new Set(),pool=[],excluded={consumed:0,reserved:0,cap:0,reference:0,invalid:0};
 for(const p of records){
  if(typeof p.object_id!=='string'||!p.object_id||seen.has(p.object_id))continue;seen.add(p.object_id);
  if(partyOnly&&p.location!=='party'&&!list(p.locations).includes('party'))continue;
  if(used.has(p.object_id)){excluded.consumed++;continue}
  if(reserved.has(p.object_id)){excluded.reserved++;continue}
  if(!Number.isInteger(p.level)||p.level<1||p.level>100){excluded.invalid++;continue}
  if(cap!==null&&p.level>cap){excluded.cap++;continue}
  const spec=by.get(p.species_id);if(p.form_id!==0||!spec?.types?.length||spec.types.length>2||spec.types.some(x=>!D.types.includes(x))){excluded.reference++;continue}
  const known=[...new Set(list(p.moves).map(x=>x.move_id))].slice(0,4).map(id=>mv.get(id)).filter(m=>m&&['Physical','Special'].includes(m.skill_damage_type)&&Number.isInteger(m.base_power)&&m.base_power>0&&m.base_power<=1000&&D.types.includes(m.type));
  let stats=null,projected=null;if(collectStats)try{stats=P.calculatedStats(spec,{level:p.level,iv:p.iv,ev:p.ev,nature:p.nature_name}).stats;if(cap!==null)projected=P.calculatedStats(spec,{level:cap,iv:p.iv,ev:p.ev,nature:p.nature_name}).stats}catch{}
  pool.push({p,spec,known,stats,projected,inParty:p.location==='party'||list(p.locations).includes('party')});
 }
 return {by,pool,excluded};
}
function rankOwnedCounterPool(prepared,P,pool=prepared.pool,candidateLimit=prepared.candidateLimit){
 if(prepared.special)return prepared.special;
 const {base,by,excluded,cap,scenario}=prepared;
 const rows=base.rows.map(o=>{
  if(o.status!=='Reference type matchup')return {...o,candidates:[],considered:0};
  let target=null;if(scenario&&Number.isInteger(o.level)&&o.level>=1&&o.level<=100)try{target=P.calculatedStats(by.get(o.speciesId),{level:o.level,iv:Array(6).fill(15),ev:Array(6).fill(0),nature:'Hardy'}).stats}catch{}
  const candidates=pool.map(({p,spec,known,stats,projected,inParty})=>{
   const hits=known.map(m=>{const physical=m.skill_damage_type==='Physical',type=D.match(m.type,o.types),stab=spec.types.includes(m.type)?1.5:1;const damage=(s,level)=>{if(!target||!s)return null;try{return P.damagePreview({level,power:m.base_power,attack:s[physical?1:3],defense:target[physical?2:4],hp:target[0],stab,type})}catch{return null}};
    return {id:m.id,name:m.name,type,stab,power:m.base_power,accuracy:m.base_accuracy??null,current:damage(stats,p.level),atCap:projected?damage(projected,cap):null};
   }).sort((a,b)=>b.type-a.type||(b.current?.minPercent??-1)-(a.current?.minPercent??-1)||b.power*b.stab-a.power*a.stab||a.id-b.id);
   const incoming=Math.max(...o.types.map(t=>D.match(t,spec.types))),best=hits[0]||null;
   return {id:p.object_id,name:p.species_name,level:p.level,inParty,types:spec.types,incoming,best,hits,stats,projected,levelsToCap:cap===null?null:cap-p.level,speedComparison:target&&stats?stats[5]-target[5]:null};
  }).sort((a,b)=>(b.best?.type??-1)-(a.best?.type??-1)||a.incoming-b.incoming||(b.best?.current?.minPercent??-1)-(a.best?.current?.minPercent??-1)||Number(b.inParty)-Number(a.inParty)||b.level-a.level||a.id.localeCompare(b.id));
  return {...o,target,candidates:candidates.slice(0,candidateLimit),considered:candidates.length};
 });
 return {rows,requiresStarter:base.requiresStarter,cap,excluded,considered:pool.length,scenario,notice:'Source-listed opponent species and level only. Type comparisons use already known moves and opposing species types, not actual opposing attacks. Optional damage scenario assumes opponent 15 IVs in every stat, zero EVs, neutral Hardy nature, no held items, abilities, weather, critical hits or other modifiers. Listed move power is treated as fixed; special move mechanics are not modeled. This is not a battle simulation or win prediction.'};
}
function ownedTrainerCounters(trainer,starter,records,species,moves,P,opts={}){
 return rankOwnedCounterPool(prepareOwnedCounterPool(trainer,starter,records,species,moves,P,opts),P);
}
// The type-only trainer team suggestion uses the same eligible pool for both
// passes. Detailed numerical stats are not consumed by the resulting team.
function suggestOwnedCounterTeam(trainer,starter,records,species,moves,P,{cap=null,consumedIds=[],reservedIds=[],partyOnly=false,size=6}={}){
 const prepared=prepareOwnedCounterPool(trainer,starter,records,species,moves,P,{cap,consumedIds,reservedIds,partyOnly},false);
 const initial=rankOwnedCounterPool(prepared,P),ids=new Set(initial.rows.flatMap(o=>o.candidates.map(c=>c.id)));
 const pool=prepared.pool?.filter(x=>ids.has(x.p.object_id));
 const ranked=rankOwnedCounterPool(prepared,P,pool,Math.min(480,Math.max(1,ids.size)));
 return suggestCounterTeam(ranked,{size,partyOnly});
}
// Build a bounded team recommendation from ranked individual counter lists.
function suggestCounterTeam(review,{size=6,partyOnly=false,resilience=false,fixedIds=null}={}){
 if(!Number.isInteger(size)||size<1||size>6||!Array.isArray(review?.rows)||review.rows.length>48)throw Error('Choose up to six team members and a supported opposing roster');
 const known=review.rows.map((o,i)=>({o,i})).filter(x=>x.o.status==='Reference type matchup'),pool=new Map();
 for(const {o,i} of known)for(const c of o.candidates||[]){if(partyOnly&&!c.inParty)continue;if(!pool.has(c.id))pool.set(c.id,{id:c.id,name:c.name,level:c.level,inParty:c.inParty,types:c.types,matches:new Map()});pool.get(c.id).matches.set(i,c)}
 const quality=c=>{const t=c?.best?.type??0;return t>1?3:t===1?2:t>0?1:0};
 // Score only the change contributed by a candidate. The state is local
 // to this recommendation and updated only when a member is selected.
 const coverage=new Map(known.map(({i})=>[i,{quality:0,safe:false,neutral:0}]));
 const gainFor=(p,update=false)=>{
  let gain=0;
  for(const [i,c] of p.matches){
   const state=coverage.get(i),q=quality(c),safe=q>=2&&c.incoming<=1;
   gain+=Math.max(0,q-state.quality)*10;
   if(safe&&!state.safe)gain+=3;
   if(resilience&&q>=2&&state.neutral===1)gain+=5;
   if(update){state.quality=Math.max(state.quality,q);state.safe=state.safe||safe;if(q>=2)state.neutral++;}
  }
  return gain;
 };
 const chosen=[];let current=0;
 if(fixedIds!==null){
  if(!Array.isArray(fixedIds)||!fixedIds.length||fixedIds.length>size||new Set(fixedIds).size!==fixedIds.length||fixedIds.some(id=>typeof id!=='string'||!id))throw Error('Invalid locked league roster');
  for(const id of fixedIds){const p=pool.get(id);if(!p)throw Error('Locked individual unavailable; review imported roster before continuing');chosen.push(p);current+=gainFor(p,true)}
 }
 while(fixedIds===null&&chosen.length<size){let best=null;for(const c of pool.values()){if(chosen.some(x=>x.id===c.id))continue;const gain=gainFor(c);if(gain<=0)continue;if(!best||gain>best.gain||gain===best.gain&&(Number(c.inParty)>Number(best.c.inParty)||c.inParty===best.c.inParty&&(c.level>best.c.level||c.level===best.c.level&&c.id.localeCompare(best.c.id)<0)))best={c,gain}}
  if(!best)break;chosen.push(best.c);current+=gainFor(best.c,true);
 }
 const rows=review.rows.map((o,i)=>{const options=chosen.flatMap(p=>{const c=p.matches.get(i);return c&&quality(c)>0?[{id:c.id,name:c.name,level:c.level,inParty:c.inParty,incoming:c.incoming,move:c.best,hits:c.hits||[]}]:[]}).sort((a,b)=>b.move.type-a.move.type||a.incoming-b.incoming||Number(b.inParty)-Number(a.inParty));
  return {index:i,name:o.name,level:o.level,status:o.status!=='Reference type matchup'?'Opponent unresolved':options.some(x=>x.move.type>1)?'Super-effective known move':options.some(x=>x.move.type===1)?'Neutral known move':options.length?'Resisted moves only':'No confirmed damaging move',options};
 });
 return {members:chosen.map(({matches,...p})=>({...p,moveIds:[...new Set([...matches.values()].flatMap(x=>x.hits.map(h=>h.id)))].slice(0,4)})),rows,score:current,superEffective:rows.filter(x=>x.status==='Super-effective known move').length,neutralOrBetter:rows.filter(x=>['Super-effective known move','Neutral known move'].includes(x.status)).length,unresolved:rows.filter(x=>x.status==='Opponent unresolved').length,considered:pool.size,partyOnly,cap:review.cap,notice:'Greedy coverage suggestion over a bounded candidate shortlist, not an exhaustive optimal team. Party-only mode filters before ranking. One individual can cover multiple opponents; no automatic leveling, moves, purchases or team changes. Unresolved and resisted-only opponents remain visible.'};
}
// Limited, conditional ability reference; never infer the active ability from species possibilities.
// Companion reference revision, not an official game build. Keep prior revisions immutable.
const battleRulesRevision='battle-reference-1';
const freezeRules=x=>{if(x&&typeof x==='object'){Object.values(x).forEach(freezeRules);Object.freeze(x)}return x};
const battleRuleRegistry=freezeRules({'battle-reference-1':{
 status:'provisional',source:'Existing companion assumptions; PokeMMO gameplay verification pending',
 stab:1.5,adaptability:2,technician:{limit:60,factor:1.5},hugePower:2,hustle:{attack:1.5,accuracy:0.8},guts:1.5,lowHP:{factor:1.5,denominator:3,types:{blaze:'FIRE',torrent:'WATER',overgrow:'GRASS',swarm:'BUG'}},solarPower:1.5,compoundEyes:1.3,burn:0.5,critical:1.5,screen:{singles:0.5,doubles:2/3},weather:{sun:{FIRE:1.5,WATER:0.5},rain:{FIRE:0.5,WATER:1.5}},items:{choiceBand:1.5,choiceSpecs:1.5,choiceScarf:1.5,lifeOrbDamage:1.3,lifeOrbRecoilDivisor:10,expertBelt:1.2,leftoversDivisor:16},
 defense:{
 'levitate':{GROUND:0},'flash fire':{FIRE:0},'water absorb':{WATER:0},'volt absorb':{ELECTRIC:0},'sap sipper':{GRASS:0},'thick fat':{FIRE:0.5,ICE:0.5},'heatproof':{FIRE:0.5},'motor drive':{ELECTRIC:0},'lightning rod':{ELECTRIC:0},'storm drain':{WATER:0}
},
 setup:{'swords dance':{attack:2},'dragon dance':{attack:1,speed:1},'calm mind':{spAttack:1,spDefense:1},'nasty plot':{spAttack:2},'iron defense':{defense:2},'agility':{speed:2},'rock polish':{speed:2},'shell smash':{attack:2,spAttack:2,speed:2,defense:-1,spDefense:-1},'bulk up':{attack:1,defense:1},'quiver dance':{spAttack:1,spDefense:1,speed:1},'howl':{attack:1},'work up':{attack:1,spAttack:1},'coil':{attack:1,defense:1,accuracy:1}},
 bypass:['mold breaker','teravolt','turboblaze']
}});
function battleRules(revision=battleRulesRevision){if(!Object.hasOwn(battleRuleRegistry,revision))throw Error('Unknown companion battle rules revision');return battleRuleRegistry[revision]}
const R=battleRules(),abilityTypeRules=R.defense;
const abilityReference='https://mmoshowdown.com/dex/abilities/';
const bypassAbilities=new Set(R.bypass);
function abilityDefense(types,ability){
 const key=norm(ability),rule=Object.hasOwn(abilityTypeRules,key)?abilityTypeRules[key]:null;
 return {ability:typeof ability==='string'&&ability.trim()?ability.trim():null,supported:!!rule,rows:D.types.map(type=>{const base=D.match(type,types),factor=rule?.[type]??1;return {type,base,conditional:base*factor,changed:base!==base*factor}}),source:abilityReference};
}
// Separate reference factors, not a final damage multiplier. Move-specific exceptions are not inferred.
function abilityOffense(types,ability,moves){
 const a=norm(ability),low=R.lowHP.types,rows=[];
 for(const m of moves){
  if(!m||!D.types.includes(m.type)||!['Physical','Special'].includes(m.skill_damage_type)||!Number.isInteger(m.base_power)||m.base_power<=0)continue;
  const physical=m.skill_damage_type==='Physical',effects=[];
  if(a==='adaptability'&&types.includes(m.type))effects.push({kind:'STAB',from:R.stab,to:R.adaptability,condition:'Same-type move; verify effective move type'});
  if(a==='technician'&&m.base_power<=R.technician.limit)effects.push({kind:'Base power',from:1,to:R.technician.factor,condition:'Actual effective base power at most '+R.technician.limit+'; variable-power exceptions require review'});
  if(physical&&['huge power','pure power','hustle'].includes(a))effects.push({kind:'Attack',from:1,to:a==='hustle'?R.hustle.attack:R.hugePower,condition:'Physical move; normal ability operation'});
  if(physical&&a==='hustle')effects.push({kind:'Accuracy',from:1,to:R.hustle.accuracy,condition:'Physical accuracy modifier, not guaranteed hit chance'});
  if(physical&&a==='guts')effects.push({kind:'Attack',from:1,to:R.guts,condition:'Major status required; burn attack penalty may be bypassed'});
  if(low[a]===m.type)effects.push({kind:'Offensive stat',from:1,to:R.lowHP.factor,condition:'HP at or below one third of maximum'});
  if(a==='solar power'&&!physical)effects.push({kind:'Special Attack',from:1,to:R.solarPower,condition:'Sun active; also causes HP loss'});
  if(a==='compound eyes')effects.push({kind:'Accuracy',from:1,to:R.compoundEyes,condition:'Normal ability operation; not guaranteed hit chance'});
  if(a==='scrappy'&&['NORMAL','FIGHTING'].includes(m.type))effects.push({kind:'Ghost typing',from:0,to:1,condition:'Ghost-type immunity component only; other type still applies'});
  if(effects.length)rows.push({id:m.id,name:m.name,type:m.type,effects});
 }
 return rows;
}
function leagueAbilityReview(team,records,species,moves,{startStage=0}={}){
 if(!Array.isArray(team?.members)||team.members.length>6||!Number.isInteger(startStage)||startStage<0||startStage>team.battles.length)throw Error('Invalid ability review');
 const by=new Map(records.map(p=>[p.object_id,p])),specs=new Map(species.map(p=>[p.id,p])),mv=new Map(moves.map(m=>[m.id,m])),names=new Map();
 for(const spec of species){const key=norm(spec.name);names.set(key,[...(names.get(key)||[]),spec])}
 const rows=team.members.map(p=>{
  const mon=by.get(p.id),spec=specs.get(mon?.species_id);if(!mon||!spec)throw Error('Individual reference missing');
  const actual=typeof mon.ability_name==='string'&&mon.ability_name.trim()?mon.ability_name.trim():null,possible=[...new Set(list(spec.abilities).map(a=>a.name).filter(x=>typeof x==='string'&&x.trim()))],listed=actual!==null&&possible.some(a=>norm(a)===norm(actual));
  const active=listed?actual:null,defense=abilityDefense(spec.types,active),known=[...new Set(list(mon.moves).map(x=>x.move_id))].slice(0,4).map(id=>mv.get(id)).filter(Boolean),offense=abilityOffense(spec.types,active,known),matchups=[];
  for(const b of team.battles.slice(startStage))for(const o of b.rows){
   const choice=o.options.find(x=>x.id===p.id),matches=names.get(norm(o.name))||[];if(matches.length!==1)continue;
   const opponent=matches[0],incoming=defense.rows.filter(x=>opponent.types?.includes(x.type)&&x.changed),risks=[],exceptions=[];
   for(const h of choice?(choice.hits?.length?choice.hits:[choice.move]):[]){
    const move=mv.get(h?.id);if(!move||h.type<=0)continue;
    const possibleImmunity=list(opponent.abilities).map(a=>a.name).filter(a=>typeof a==='string'&&abilityTypeRules[norm(a)]?.[move.type]===0);
    if(possibleImmunity.length)risks.push({move:move.name,type:move.type,abilities:[...new Set(possibleImmunity)],potentialBypass:bypassAbilities.has(norm(active))});
   }
   if(norm(active)==='scrappy'&&opponent.types?.includes('GHOST'))for(const m of known){
    if(!['NORMAL','FIGHTING'].includes(m.type)||!['Physical','Special'].includes(m.skill_damage_type)||!(m.base_power>0))continue;
    const rest=opponent.types.filter(t=>t!=='GHOST'),conditional=rest.length?D.match(m.type,rest):1;
    exceptions.push({move:m.name,base:0,conditional,reason:'Scrappy can bypass Ghost typing, not unrelated immunities'});
   }
   if(incoming.length||risks.length||exceptions.length)matchups.push({battle:b.name,opponent:o.name,incoming,risks,exceptions,primary:o.options[0]?.id===p.id});
  }
  return {id:p.id,name:p.name,actual,listed,possible,defense,offense,matchups};
 });
 return {rows,source:abilityReference,notice:'Conditional reference only. An imported ability must also match the species export to show its type-defense effect. Opponent abilities are species possibilities, not actual trainer abilities. Type-based damage and rankings remain unchanged. Offensive factors and ability bypass are reference scenarios only, not applied to damage, rankings or resource use. Ability suppression, grounding, variable-power moves, current battle conditions, and other exceptions require verification.'};
}
// Standard stage arithmetic; inputs represent net stages, not a sequence of automatically executed moves.
function battleStageMultiplier(stage,accuracy=false){
 if(!Number.isInteger(stage)||stage< -6||stage>6)throw Error('Stat stage must be an integer from -6 to +6');
 const base=accuracy?3:2;return stage>=0?(base+stage)/base:base/(base-stage);
}
// Limited setup presets, conditional on player verification that each listed move works as shown.
const setupPresets=R.setup;
function leagueSetupMoves(mon,moves){
 const ids=new Set(list(mon?.moves).map(m=>m.move_id));return moves.filter(m=>ids.has(m.id)&&m.skill_damage_type==='Status'&&Object.hasOwn(setupPresets,norm(m.name))).map(m=>({id:m.id,name:m.name,changes:{...setupPresets[norm(m.name)]},basePP:m.base_pp??null}));
}
function leagueSetupScenario(mon,spec,attackMove,opponent,level,moves,P,{sequence=[],currentHP,currentPP={},lossPerTurn,opponentSpeedStage=0,ownPriority=0,opponentPriority=0,trickRoom=false,heldItem='',confirmed=false}={}){
 if(confirmed!==true||!mon||mon.species_id!==spec?.id||mon.form_id!==0||!list(mon.moves).some(x=>x.move_id===attackMove?.id)||!['Physical','Special'].includes(attackMove.skill_damage_type)||!Array.isArray(sequence)||sequence.length>6||!Number.isInteger(lossPerTurn)||lossPerTurn<0||lossPerTurn>9999||![ownPriority,opponentPriority].every(x=>Number.isInteger(x)&&x>=-7&&x<=7)||typeof trickRoom!=='boolean')throw Error('Confirm setup effects, known attack, HP loss and priority assumptions');
 const own=P.calculatedStats(spec,{level:mon.level,iv:mon.iv,ev:mon.ev,nature:mon.nature_name}).stats,foe=P.calculatedStats(opponent,{level,iv:Array(6).fill(15),ev:Array(6).fill(0),nature:'Hardy'}).stats;
 if(!Number.isInteger(currentHP)||currentHP<0||currentHP>own[0])throw Error('Enter current HP within the calculated maximum');
 const valid=new Map(leagueSetupMoves(mon,moves).map(x=>[x.id,x])),steps=sequence.map(id=>{if(!valid.has(id))throw Error('Setup move not supported or not known by this individual');return valid.get(id)});
 const stages={attack:0,defense:0,spAttack:0,spDefense:0,speed:0,accuracy:0,evasion:0},pp=new Map(),warnings=[],turns=[],item=norm(heldItem);
 const required=new Map();for(const id of [...sequence,attackMove.id])required.set(id,(required.get(id)||0)+1);
 for(const [id] of required){const v=currentPP[id]??null;if(v!==null&&(!Number.isInteger(v)||v<0||v>64))throw Error('Invalid current PP');pp.set(id,v);if(v===null)warnings.push('Current PP unknown for '+(moves.find(m=>m.id===id)?.name||'move '+id))}
 if(steps.length&&['choice band','choice specs','choice scarf'].includes(item))return {complete:false,reason:'Choice item scenario prevents switching from a setup move to the planned attack without a reset or switch',turns,stages,hp:currentHP,maxHP:own[0],required:[...required].map(([id,qty])=>({id,qty,current:pp.get(id)})),warnings,readyConfirmed:false,speed:null};
 let hp=currentHP,reason=hp===0?'Starting Pokémon has zero HP':null;
 for(const m of steps){if(reason)break;const before=pp.get(m.id);if(before!==null&&before<1){reason='Insufficient confirmed PP for '+m.name;break}
  const hpBefore=hp;hp=Math.max(0,hp-lossPerTurn);if(before!==null)pp.set(m.id,before-1);
  if(hp===0){turns.push({name:m.name,hpBefore,hpAfter:hp,ppAfter:pp.get(m.id),stages:{...stages},survived:false});reason='Modeled HP depleted during setup; no later attack assumed';break}
  for(const [key,change] of Object.entries(m.changes))stages[key]=Math.max(-6,Math.min(6,stages[key]+change));
  turns.push({name:m.name,hpBefore,hpAfter:hp,ppAfter:pp.get(m.id),stages:{...stages},survived:true});
 }
 if(!reason&&pp.get(attackMove.id)===0)reason='Insufficient confirmed PP for planned attack';
 const speedBefore=own[5],speedAfter=Math.floor(speedBefore*battleStageMultiplier(stages.speed)),targetSpeed=Math.floor(foe[5]*battleStageMultiplier(opponentSpeedStage));
 const speedWithItem=item==='choice scarf'?Math.floor(speedAfter*R.items.choiceScarf):speedAfter,order=ownPriority!==opponentPriority?(ownPriority>opponentPriority?'attacker first':'opponent first'):speedWithItem===targetSpeed?'speed tie':(trickRoom?speedWithItem<targetSpeed:speedWithItem>targetSpeed)?'attacker first':'opponent first';
 warnings.push('Speed comparison excludes unentered speed items, abilities, paralysis, priority exceptions and switching; target stats are hypothetical');
 return {complete:!reason,reason,turns,stages,hp,maxHP:own[0],required:[...required].map(([id,qty])=>({id,qty,current:currentPP[id]??null})),warnings,readyConfirmed:!reason&&[...required.keys()].every(id=>currentPP[id]!=null),speed:{before:speedBefore,after:speedAfter,withItem:speedWithItem,target:targetSpeed,order},notice:'Conditional setup budget only: each selected setup turn is assumed to succeed and take the same entered HP loss. No turn-order, opponent actions, interruption, changes in incoming damage or recovery are simulated during setup. The follow-up attack is not executed.'};
}
// Approximate single-hit comparison, explicitly separate from the league resource scenario.
function leagueDamageScenario(mon,spec,move,opponent,level,P,{power,weather='none',status='clear',lowHP=false,heldItem='',opponentAbility='',useAbility=false,attackStage=0,defenseStage=0,accuracyStage=0,evasionStage=0,critical=false,screen='none',format='singles'}={}){
 if(!mon||mon.species_id!==spec?.id||mon.form_id!==0||!list(mon.moves).some(m=>m.move_id===move?.id)||!['Physical','Special'].includes(move.skill_damage_type)||!D.types.includes(move.type)||!Number.isInteger(power)||power<1||power>1000||!Number.isInteger(level)||level<1||level>100||!['none','sun','rain'].includes(weather)||!['clear','burn','poison','toxic','paralysis','sleep','freeze'].includes(status))throw Error('Confirm a known damaging move, effective power and valid scenario conditions');
 if(!['none','reflect','light screen','both'].includes(screen)||!['singles','doubles'].includes(format)||typeof critical!=='boolean')throw Error('Invalid critical-hit or screen assumptions');
 for(const stage of [attackStage,defenseStage,accuracyStage,evasionStage])battleStageMultiplier(stage);
 const physical=move.skill_damage_type==='Physical',own=P.calculatedStats(spec,{level:mon.level,iv:mon.iv,ev:mon.ev,nature:mon.nature_name}).stats,foe=P.calculatedStats(opponent,{level,iv:Array(6).fill(15),ev:Array(6).fill(0),nature:'Hardy'}).stats;
 const raw=typeof mon.ability_name==='string'&&list(spec.abilities).some(x=>norm(x.name)===norm(mon.ability_name))?norm(mon.ability_name):'',a=useAbility===true?raw:'',item=norm(heldItem),defAbility=norm(opponentAbility);
 if(defAbility&&!list(opponent.abilities).some(x=>norm(x.name)===defAbility))throw Error('Choose a species-listed hypothetical opposing ability');
 return damageFromStats(mon.level,spec.types,move,opponent,own,foe,P,{power,weather,status,lowHP,a,item,defAbility,useAbility,raw,attackStage,defenseStage,accuracyStage,evasionStage,critical,screen,format,revision:battleRulesRevision});
}
// Shared numerical engine; callers supply either hypothetical or independently known stats.
function damageFromStats(level,types,move,opponent,own,foe,P,{power,weather,status,lowHP,a,item,defAbility,useAbility,raw,attackStage,defenseStage,accuracyStage,evasionStage,critical,screen,format,revision,spreadFactor=null,partnerModifiers=[]}){
 const R=battleRules(revision),physical=move.skill_damage_type==='Physical',abilityTypeRules=R.defense,bypassAbilities=new Set(R.bypass);
 let attack=own[physical?1:3],defense=foe[physical?2:4],effectivePower=power,stab=types.includes(move.type)?R.stab:1,type=D.match(move.type,opponent.types),modifier=1,accuracy=Number.isFinite(move.base_accuracy)&&move.base_accuracy>0?move.base_accuracy:null;
 const factors=[],warnings=[],add=(name,value,where)=>factors.push({name,value,where});
 const attackBoost=(name,f)=>{attack=Math.max(1,Math.floor(attack*f));add(name,f,'offensive stat')},damageBoost=(name,f)=>{modifier*=f;add(name,f,'damage')};
 const baseline=P.damagePreview({level,power,attack,defense:foe[physical?2:4],hp:foe[0],stab,type});
 const appliedAttack=critical?Math.max(0,attackStage):attackStage,appliedDefense=critical?Math.min(0,defenseStage):defenseStage;
 if(appliedAttack!==attackStage)warnings.push('Critical scenario ignores negative attacking stat stages');
 if(appliedDefense!==defenseStage)warnings.push('Critical scenario ignores positive defending stat stages');
 if(appliedAttack!==0)attackBoost('Attacker stat stage '+appliedAttack,battleStageMultiplier(appliedAttack));
 if(appliedDefense!==0){const f=battleStageMultiplier(appliedDefense);defense=Math.max(1,Math.floor(defense*f));add('Opponent defense stage '+appliedDefense,f,'defensive stat')}
 const netAccuracy=Math.max(-6,Math.min(6,accuracyStage-evasionStage));
 if(netAccuracy!==0){const f=battleStageMultiplier(netAccuracy,true);if(accuracy!==null)accuracy*=f;add('Net accuracy stage '+netAccuracy,f,'accuracy')}
 const screened=screen==='both'||screen===(physical?'reflect':'light screen');
 if(critical){damageBoost('Critical hit',R.critical);if(screened)warnings.push('Critical scenario bypasses the relevant screen')}
 else if(screened)damageBoost(physical?'Reflect':'Light Screen',R.screen[format]);
 if(format==='doubles'){if(spreadFactor===null)warnings.push('Doubles assumes both defenders present for screen reduction; spread damage and targeting are not modeled');else{if(![.75,1].includes(spreadFactor))throw Error('Invalid reviewed spread scenario factor');damageBoost('Explicit spread scenario',spreadFactor);warnings.push('Spread factor is a manually selected reference assumption, not verified PokeMMO targeting or rounding.')}}
 if(defAbility==='unaware'||a==='unaware'||defAbility==='simple'||a==='simple'||defAbility==='battle armor'||defAbility==='shell armor'||a==='sniper')warnings.push('Stage/critical-related ability interactions are not modeled; review the assumption');
 if(useAbility&&!raw)warnings.push('Attacker ability missing or mismatched; no ability effect applied');
 if(a==='adaptability'&&stab===R.stab){stab=R.adaptability;add('Adaptability',R.adaptability,'STAB')}
 if(a==='technician'&&power<=R.technician.limit){effectivePower=Math.floor(power*R.technician.factor);add('Technician',R.technician.factor,'effective power')}
 if(physical&&['huge power','pure power','hustle'].includes(a))attackBoost(a,a==='hustle'?R.hustle.attack:R.hugePower);
 if(physical&&a==='hustle'){if(accuracy!==null)accuracy*=R.hustle.accuracy;add('Hustle',R.hustle.accuracy,'accuracy')}
 if(physical&&a==='guts'&&status!=='clear')attackBoost('Guts',R.guts);
 if(physical&&status==='burn'&&a!=='guts')damageBoost('Burn',R.burn);
 if(['sleep','freeze','paralysis'].includes(status))warnings.push('Ability to act is not modeled; damage is conditional on the move executing');
 if(lowHP===true&&R.lowHP.types[a]===move.type)attackBoost(a,R.lowHP.factor);
 if(a==='solar power'&&!physical&&weather==='sun'){attackBoost('Solar Power',R.solarPower);warnings.push('Solar Power HP loss not modeled')}
 if(a==='compound eyes'){if(accuracy!==null)accuracy*=R.compoundEyes;add('Compound Eyes',R.compoundEyes,'accuracy')}
 if(a==='scrappy'&&['NORMAL','FIGHTING'].includes(move.type)&&opponent.types.includes('GHOST')){const other=opponent.types.filter(x=>x!=='GHOST');type=other.length?D.match(move.type,other):1;add('Scrappy',type,'typing after Ghost exception')}
 if(defAbility&&!bypassAbilities.has(a)){const f=Object.hasOwn(abilityTypeRules,defAbility)?abilityTypeRules[defAbility][move.type]:undefined;if(f===0){type=0;add(defAbility,0,'immunity')}else if(f!==undefined)damageBoost(defAbility,f);else warnings.push('Selected opposing ability is outside this limited numeric model')}
 if(defAbility&&bypassAbilities.has(a))warnings.push('Ability bypass assumed for supported defensive effects only');
 if(!defAbility&&list(opponent.abilities).some(x=>Object.hasOwn(abilityTypeRules,norm(x.name))&&abilityTypeRules[norm(x.name)][move.type]!==undefined))warnings.push('Possible opposing ability changes damage; choose an explicit hypothetical ability to compare');
 if(weather==='sun'&&['FIRE','WATER'].includes(move.type))damageBoost('Sun',R.weather.sun[move.type]);
 if(weather==='rain'&&['FIRE','WATER'].includes(move.type))damageBoost('Rain',R.weather.rain[move.type]);
 if(item==='choice band'&&physical)attackBoost('Choice Band',R.items.choiceBand);
 if(item==='choice specs'&&!physical)attackBoost('Choice Specs',R.items.choiceSpecs);
 if(['choice band','choice specs','choice scarf'].includes(item))warnings.push('Choice move lock and speed not simulated');
 if(item==='life orb'){damageBoost('Life Orb',R.items.lifeOrbDamage);warnings.push('Life Orb recoil not simulated')}
 if(item==='expert belt'&&type>1)damageBoost('Expert Belt',R.items.expertBelt);
 if(item&&!['choice band','choice specs','choice scarf','life orb','expert belt'].includes(item))warnings.push('Held item outside this limited offensive model');
 for(const name of partnerModifiers){if(name==='helping hand')damageBoost('Helping Hand (reference)',1.5);else if(name==='friend guard')damageBoost('Friend Guard (reference)',.75);else throw Error('Unsupported partner modifier')}
 const estimate=P.damagePreview({level,power:effectivePower,attack,defense,hp:foe[0],stab,type,modifier});
 return {rulesRevision:revision,baseline,estimate,factors,warnings,accuracy:accuracy===null?null:Math.min(100,accuracy),opponentHP:foe[0],appliedStages:{attack:appliedAttack,defense:appliedDefense,accuracy:netAccuracy},notice:'Approximate single-hit reference only, conditional on a successful move. Opponent stats assume 15 IVs, zero EVs and Hardy nature. User-entered effective power assumes a fixed single hit; selected stages, screens and forced critical hits are reference scenarios, not actual setup actions or critical probabilities; no special moves, weather suppression, ability suppression, items on the opponent or exact game rounding. No KO guarantee or resource changes.'};
}
// Conditional doubles reference using independently captured numerical stats.
function doublesDamageReference(input,P){
 const {attacker:a,target:d,move:m,power,weather,status,ability,item,defAbility,defItem,attackStage,defenseStage,accuracyStage,evasionStage,critical,screen,spreadFactor,confirmed,revision,partnerModifiers=[]}=input||{},R=battleRules(revision);
 const validTypes=x=>Array.isArray(x)&&x.length>=1&&x.length<=2&&new Set(x).size===x.length&&x.every(t=>D.types.includes(t)),validStats=x=>Array.isArray(x)&&x.length===6&&x.every(n=>Number.isInteger(n)&&n>=1&&n<=9999);
 if(confirmed!==true||revision!==battleRulesRevision||!validTypes(a?.types)||!validTypes(d?.types)||!validStats(a?.stats)||!validStats(d?.stats)||!Number.isInteger(a.level)||a.level<1||a.level>100||!Number.isInteger(a.hp)||a.hp<1||a.hp>a.stats[0]||!['Physical','Special'].includes(m?.skill_damage_type)||!D.types.includes(m.type)||!Number.isInteger(power)||power<1||power>1000)throw Error('Confirm independently known stats, types, current HP, fixed hit and matching reference rules');
 if(!['none','sun','rain'].includes(weather)||!['clear','burn','poison','toxic','paralysis','sleep','freeze'].includes(status)||!['none','reflect','light screen','both'].includes(screen)||typeof critical!=='boolean'||![.75,1].includes(spreadFactor))throw Error('Unsupported or unknown weather, status, screen, critical or spread assumption');
 for(const stage of [attackStage,defenseStage,accuracyStage,evasionStage])battleStageMultiplier(stage);
 if(!Array.isArray(partnerModifiers)||new Set(partnerModifiers).size!==partnerModifiers.length||partnerModifiers.some(k=>!['helping hand','friend guard'].includes(k)))throw Error('Invalid reviewed partner modifiers');
 const active=norm(ability),def=norm(defAbility),held=norm(item);
 const supported=['none','adaptability','technician','huge power','pure power','hustle','guts','blaze','torrent','overgrow','swarm','solar power','compound eyes','scrappy',...R.bypass,...Object.keys(R.defense)];
 if(!supported.includes(active)||!['none',...Object.keys(R.defense)].includes(def)||!['none','choice band','choice specs','choice scarf','life orb','expert belt'].includes(held)||norm(defItem)!=='none')throw Error('Ability or item outside conditional doubles reference model');
 const q=damageFromStats(a.level,a.types,m,{types:d.types,abilities:[]},a.stats,d.stats,P,{power,weather,status,lowHP:a.hp*R.lowHP.denominator<=a.stats[0],a:active==='none'?'':active,item:held==='none'?'':held,defAbility:def==='none'?'':def,useAbility:active!=='none',raw:active,attackStage,defenseStage,accuracyStage,evasionStage,critical,screen,format:'doubles',revision,spreadFactor,partnerModifiers});
 return {...q,notice:'Conditional per-target doubles reference, using independently entered stats and explicit spread factor. Helping Hand and Friend Guard factors are provisional reference assumptions; other partner effects, target selection, exact rounding, hit chance, and damage attribution are not verified.'};
}
// Explicit per-hit powers or alternative single-hit powers; no inferred move mechanics or hit-count distribution.
function leagueMultiHitScenario(mon,spec,move,opponent,level,P,options={},profile={}){
 const {mode='multi',powers,minHits=1,targetHP=null,confirmed=false}=profile;
 if(confirmed!==true||!['multi','variable'].includes(mode)||!Array.isArray(powers)||powers.length<1||powers.length>5||powers.some(x=>!Number.isInteger(x)||x<1||x>666)||!Number.isInteger(minHits)||minHits<1||minHits>powers.length||mode==='variable'&&minHits!==1)throw Error('Confirm one to five valid pre-ability powers and hit-count assumptions (power 1–666)');
 const estimates=powers.map(power=>leagueDamageScenario(mon,spec,move,opponent,level,P,{...options,power}));
 const maximum=estimates[0].opponentHP,hp=targetHP===null?maximum:targetHP;
 if(!Number.isInteger(hp)||hp<1||hp>maximum)throw Error('Enter target current HP within the hypothetical maximum');
 const warnings=[...new Set(estimates.flatMap(q=>q.warnings))];
 if(mode==='multi')warnings.push('Hit count is conditional on the selected hits connecting; no hit-count distribution, independent accuracy checks, Skill Link, per-hit critical chance, abilities changing during hits, substitute, or triggered effects are simulated.');
 else warnings.push('Each power is a separate single-hit alternative, not a sequence. No power-selection probability or move-specific formula is inferred.');
 const summarize=rows=>{
  let min=0,max=0;const hits=rows.map((q,i)=>{
   const before={min:Math.max(0,hp-max),max:Math.max(0,hp-min)};
   min+=q.estimate.min;max+=q.estimate.max;
   return {index:i+1,power:q.power,min:q.estimate.min,max:q.estimate.max,remainingBefore:before,remainingAfter:{min:Math.max(0,hp-max),max:Math.max(0,hp-min)},mayAlreadyFaint:before.min===0,alwaysAlreadyFaint:before.max===0};
  });
  return {hits,rawMin:min,rawMax:max,damageMin:Math.min(hp,min),damageMax:Math.min(hp,max),remainingMin:Math.max(0,hp-max),remainingMax:Math.max(0,hp-min),outcome:min>=hp?'All modeled damage rolls reach target HP':max>=hp?'Some modeled damage rolls reach target HP':'Modeled damage cannot reach target HP'};
 };
 const numbered=estimates.map((q,i)=>({...q,power:powers[i]}));
 const scenarios=mode==='multi'?Array.from({length:powers.length-minHits+1},(_,i)=>({count:minHits+i,...summarize(numbered.slice(0,minHits+i))})):numbered.map(q=>({count:1,power:q.power,...summarize([q])}));
 return {rulesRevision:battleRulesRevision,mode,targetHP:hp,targetMaximum:maximum,assumedFull:targetHP===null,scenarios,perHit:estimates.map((q,i)=>({power:powers[i],min:q.estimate.min,max:q.estimate.max,factors:q.factors})),warnings,notice:'Conditional damage ranges only. Total damage is capped at remaining target HP; later hits after fainting are not applied. Raw totals are mathematical bounds under unchanged modifiers, not actual damage inflicted. No battle actions or PP consumption are performed; the move is one planned use, not one PP per hit.'};
}
// Observations of a rendered health bar are intervals, not numerical game HP.
function battleHPObservation({width,before,after,tolerance=2,beforeFull=false,afterFainted=false,isolated=false,maxHP=null,ownBefore=null,ownAfter=null}={}){
 const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 if(!int(width,1,4096)||!int(before,0,width)||!int(after,0,width)||!int(tolerance,1,width)||![beforeFull,afterFainted,isolated].every(x=>typeof x==='boolean')||maxHP!==null&&!int(maxHP,1,9999)||ownBefore!==null&&!int(ownBefore,0,9999)||ownAfter!==null&&!int(ownAfter,0,9999))throw Error('Enter valid bar measurements and uncertainty');
 if(beforeFull&&before!==width||afterFainted&&after!==0)throw Error('Full or fainted confirmation contradicts the measured bar');
 const interval=(n,exact)=>exact?{min:n/width,max:n/width}:{min:Math.max(0,n-tolerance)/width,max:Math.min(width,n+tolerance)/width};
 const b=interval(before,beforeFull),a=interval(after,afterFainted);
 const change={min:b.min-a.max,max:b.max-a.min},percent=x=>({min:Math.floor(x.min*1000+1e-9)/10,max:Math.ceil(x.max*1000-1e-9)/10});
 const damage=isolated&&change.max>=0?{min:Math.max(0,change.min),max:Math.max(0,change.max)}:null;
 const hpRange=f=>({min:Math.max(0,Math.floor(f.min*maxHP+1e-9)),max:Math.min(maxHP,Math.ceil(f.max*maxHP-1e-9))});
 const ownChange=ownBefore!==null&&ownAfter!==null?ownBefore-ownAfter:null;
 return {before:percent(b),after:percent(a),netLossPercent:percent(change),damagePercent:damage?percent(damage):null,damageHP:damage&&maxHP!==null?hpRange(damage):null,ownChange,isolated,notice:'Visual estimate only: uncertainty includes each bar endpoint. Percentages refer to maximum HP, not exact damage. An optional independently known maximum gives approximate HP bounds; never substitute a hypothetical maximum as observed HP. A net change is not attributable to a move unless the same opponent is isolated before and after, with no other damage, healing, switch or animation. Own numeric change is net HP loss, not necessarily a single attack.'};
}
// Immutable observation context: imported build, calculated stats, manually reviewed conditions, and unknown opponent data.
const battleEvidenceStages=['attack','defense','spAttack','spDefense','speed','accuracy','evasion'];
// Exact-stat comparison policy: story progression only; legacy/unknown never inferred.
function storyBattleScope(activity){
 return activity==='story'?{eligible:true,reason:null}:{eligible:false,reason:activity==='wild'?'Wild encounters are outside storyline damage analysis':activity==='pvp'?'PvP is outside storyline damage analysis':activity==='repeat'?'Repeat farming and rematches are outside storyline damage analysis':'Confirm this was a required or optional storyline progression battle'};
}
function battleEvidenceContext(mon,spec,move,opponent,level,P,raw={}){
 const number=(v,min,max)=>{if(v==null)return null;if(!Number.isInteger(v)||v<min||v>max)throw Error('Invalid battle evidence number');return v};
 const string=(v,max=120)=>{if(v==null||v==='')return null;if(typeof v!=='string'||v.length>max)throw Error('Invalid battle evidence text');return v.trim()||null};
 const vector=(v,min,max,n=6)=>{if(v==null)return null;if(!Array.isArray(v)||v.length!==n)throw Error('Invalid battle evidence vector');return v.map(x=>number(x,min,max))};
 const choice=(v,options)=>{if(v==null||v==='unknown')return null;if(!options.includes(v))throw Error('Invalid battle evidence choice');return v};
 const stages=v=>Object.fromEntries(battleEvidenceStages.map(k=>[k,number(v?.[k],-6,6)]));
 if(!mon||mon.species_id!==spec?.id||!list(mon.moves).some(x=>x.move_id===move?.id)||!opponent||!Number.isInteger(level)||level<1||level>100)throw Error('Review individual, move and opponent references');
 const iv=vector(mon.iv,0,31),ev=vector(mon.ev,0,252);let stats=null;
 try{stats=P.calculatedStats(spec,{level:mon.level,iv:mon.iv,ev:mon.ev,nature:mon.nature_name}).stats}catch{}
 const oppIV=vector(raw.opponentIV,0,31),oppEV=vector(raw.opponentEV,0,252),oppStats=vector(raw.opponentStats,1,9999);
 if(oppEV&&oppEV.reduce((n,x)=>n+(x??0),0)>510)throw Error('Opponent EV total exceeds 510');
 const statuses=['clear','burn','poison','toxic','paralysis','sleep','freeze'];
 const attacker={id:mon.object_id,species:spec.id,form:mon.form_id??null,level:mon.level,types:[...list(spec.types)],iv,ev,nature:string(mon.nature_name),calculatedStats:stats,importedAbility:string(mon.ability_name),importedItem:typeof mon.held_item_name==='string'?mon.held_item_name:null,importedAt:string(raw.importedAt),snapshotConfirmed:raw.snapshotConfirmed===true,ability:string(raw.attackerAbility),item:string(raw.attackerItem),status:choice(raw.attackerStatus,statuses),stages:stages(raw.attackerStages),hp:number(raw.attackerHP,1,9999),maxHP:number(raw.attackerMaxHP,1,9999)};
 const defender={species:opponent.id,types:[...list(opponent.types)],listedLevel:level,observedLevel:number(raw.opponentLevel,1,100),iv:oppIV,ev:oppEV,nature:string(raw.opponentNature),stats:oppStats,ability:string(raw.opponentAbility),item:string(raw.opponentItem),status:choice(raw.opponentStatus,statuses),stages:stages(raw.opponentStages),maxHP:number(raw.opponentMaxHP,1,9999),statSource:string(raw.opponentStatSource,160)};
 if(attacker.hp!==null&&attacker.maxHP!==null&&attacker.hp>attacker.maxHP)throw Error('Attacker HP exceeds maximum');
 if(defender.stats?.[0]!=null&&defender.maxHP!==null&&defender.stats[0]!==defender.maxHP)throw Error('Opponent maximum HP conflicts with entered stats');
 if((oppIV||oppEV||oppStats||defender.nature||defender.maxHP!==null)&&!defender.statSource)throw Error('Identify the independent source for opponent stats or maximum HP');
 const field={weather:choice(raw.weather,['none','sun','rain','sand','hail','other']),attackerScreen:choice(raw.attackerScreen,['none','reflect','light screen','both','other']),opponentScreen:choice(raw.opponentScreen,['none','reflect','light screen','both','other']),format:choice(raw.format,['singles','doubles']),trickRoom:choice(raw.trickRoom,['yes','no']),otherEffects:string(raw.otherEffects,500),otherEffectsReviewed:raw.otherEffectsReviewed===true};
 const action={id:move.id,name:move.name,type:move.type,category:move.skill_damage_type,listedPower:move.base_power??null,effectivePower:number(raw.effectivePower,1,1000),hits:number(raw.hits,1,10),critical:choice(raw.critical,['yes','no','mixed']),result:choice(raw.result,['hit','miss','immune','other'])};
 return {version:1,companionRulesRevision:battleRulesRevision,battleActivity:choice(raw.battleActivity,['story','wild','pvp','repeat']),attacker,defender,field,action,evidence:string(raw.evidence,200),gameVersion:string(raw.gameVersion),battle:string(raw.battle,200),note:string(raw.note,500)};
}
function battleEvidenceReview(context,measurement){
 const q=battleHPObservation(measurement),c=context;
 if(!c||c.version!==1)return {eligible:false,missing:['Context not recorded (legacy observation)'],observation:q,key:null};
 const missing=[],need=(v,k)=>{if(v===null||v===undefined||v===false)missing.push(k)};
 const a=c.attacker,d=c.defender,f=c.field,m=c.action;
 const scope=storyBattleScope(c.battleActivity);if(!scope.eligible)missing.push(scope.reason);
 need(a.snapshotConfirmed,'Attacker snapshot match');need(a.calculatedStats,'Attacker calculated stats');need(a.importedAt,'Attacker import timestamp');
 for(const [k,v] of Object.entries({ability:a.ability,item:a.item,status:a.status,hp:a.hp,maxHP:a.maxHP}))need(v,'Attacker '+k);
 for(const [k,v] of Object.entries(a.stages))need(v,'Attacker stage '+k);
 for(const [k,v] of Object.entries({level:d.observedLevel,ability:d.ability,item:d.item,status:d.status,maxHP:d.maxHP,stats:d.stats,statSource:d.statSource}))need(v,'Opponent '+k);
 if(d.stats?.some(x=>x===null))missing.push('Incomplete opponent stats');
 for(const [k,v] of Object.entries(d.stages))need(v,'Opponent stage '+k);
 for(const [k,v] of Object.entries(f))if(k!=='otherEffects')need(v,'Field '+k);
 for(const k of ['effectivePower','hits','critical','result'])need(m[k],'Move '+k);
 need(c.gameVersion,'Game version');need(c.battle,'Battle identity');need(c.evidence,'Evidence reference');
 if(!q.damagePercent||!measurement.isolated||m.result!=='hit'||!measurement.beforeFull||measurement.afterFainted)missing.push('Require isolated successful hit from full HP without fainting (avoid censored damage)');
 if(measurement.maxHP!==d.maxHP||measurement.ownBefore!==a.hp)missing.push('Measurement and context HP must agree');
 const eligible=missing.length===0;
 // Ignore individual identity, evidence locator and import date only after snapshot validity is confirmed; preserve all combat factors.
 const {id,importedAt,snapshotConfirmed,...build}=a;
 const key=eligible?JSON.stringify([c.gameVersion,c.companionRulesRevision??null,c.battleActivity,c.battle,build,d,f,m]):null;
 return {eligible,missing,observation:q,key};
}
// Historical observation replay uses only captured battle-state values. Never infer NPC stats.
function battleEvidenceReplay(context,measurement,P,{confirmed=false}={}){
 const review=battleEvidenceReview(context,measurement),reasons=[...review.missing];
 if(!review.eligible)return {eligible:false,reasons,observed:review.observation.damagePercent};
 const c=context,a=c.attacker,d=c.defender,f=c.field,m=c.action;
 if(c.companionRulesRevision!==battleRulesRevision)reasons.push('Exact historical calculator revision unavailable; do not substitute current rules');
 if(confirmed!==true)reasons.push('Confirm fixed-power single hit and no unmodeled damage-changing effects');
 if(m.hits!==1||!['yes','no'].includes(m.critical)||!['Physical','Special'].includes(m.category))reasons.push('Only single-hit physical or special damage with known critical state is supported');
 if(f.format!=='singles'||!['none','sun','rain'].includes(f.weather)||!['none','reflect','light screen','both'].includes(f.opponentScreen)||f.otherEffects&&norm(f.otherEffects)!=='none')reasons.push('Field effects outside supported replay');
 if(a.form!==0||!a.types?.length||!d.types?.length||![...a.types,...d.types,m.type].every(t=>D.types.includes(t)))reasons.push('Unsupported form or typing');
 if(!Array.isArray(a.calculatedStats)||a.calculatedStats.length!==6||!Array.isArray(d.stats)||d.stats.length!==6||![...a.calculatedStats,...d.stats].every(n=>Number.isInteger(n)&&n>0)||a.calculatedStats[0]!==a.maxHP||d.stats[0]!==d.maxHP)reasons.push('Captured numerical stats or HP do not match');
 const active=norm(a.ability),def=norm(d.ability),held=norm(a.item),opponentHeld=norm(d.item);
 const supported=['none','adaptability','technician','huge power','pure power','hustle','guts','blaze','torrent','overgrow','swarm','solar power','compound eyes','scrappy',...R.bypass,...Object.keys(R.defense)];
 if(!supported.includes(active)||!['none',...Object.keys(R.defense)].includes(def)||!['none','choice band','choice specs','choice scarf','life orb','expert belt'].includes(held)||opponentHeld!=='none')reasons.push('Ability or held item outside replay model');
 if(reasons.length)return {eligible:false,reasons,observed:review.observation.damagePercent};
 let q;try{q=damageFromStats(a.level,a.types,{type:m.type,skill_damage_type:m.category},{types:d.types,abilities:[]},a.calculatedStats,d.stats,P,{power:m.effectivePower,weather:f.weather,status:a.status,lowHP:a.hp*R.lowHP.denominator<=a.maxHP,a:active==='none'?'':active,item:held==='none'?'':held,defAbility:def==='none'?'':def,useAbility:active!=='none',raw:active,attackStage:a.stages[m.category==='Physical'?'attack':'spAttack'],defenseStage:d.stages[m.category==='Physical'?'defense':'spDefense'],accuracyStage:a.stages.accuracy,evasionStage:d.stages.evasion,critical:m.critical==='yes',screen:f.opponentScreen,format:f.format,revision:c.companionRulesRevision})}catch(err){return {eligible:false,reasons:[err.message],observed:review.observation.damagePercent}}
 const observed=review.observation.damagePercent,predicted={min:q.estimate.minPercent,max:q.estimate.maxPercent},overlap=predicted.min<=observed.max&&observed.min<=predicted.max,gap=overlap?0:predicted.min>observed.max?predicted.min-observed.max:observed.min-predicted.max;
 return {eligible:true,reasons:[],observed,predicted,overlap,gap,rulesRevision:q.rulesRevision,gameVersion:c.gameVersion,factors:q.factors,warnings:q.warnings,notice:'Conditional replay from captured attacker and independently known defender stats, using the matching bundled reference calculator. Interval overlap is not validation, and mismatch requires review, not automatic calibration. Exact game rounding, omitted effects and historical engine/type-chart changes remain limitations.'};
}
// Descriptive discrepancy audit: one reviewed observation per evidence locator and game version.
function battleReplayAudit(entries,P){
 if(!Array.isArray(entries)||entries.length>1000)throw Error('Invalid replay audit collection');
 const by=new Map(),excluded=[],duplicates=[],groups=new Map(),results=[];
 for(let i=0;i<entries.length;i++){
  const row=entries[i],c=row?.context;
  if(row?.confirmed!==true||!c?.gameVersion||!c?.evidence){excluded.push({index:i,reason:'No explicit replay confirmation, game version or evidence reference'});continue}
  const locator=JSON.stringify([c.gameVersion,c.evidence]),identity=JSON.stringify([c,row.values]);
  const prior=by.get(locator)||[];prior.push({index:i,row,identity});by.set(locator,prior);
 }
 for(const list of by.values()){
  if(new Set(list.map(x=>x.identity)).size!==1){for(const x of list)excluded.push({index:x.index,reason:'Conflicting captures share the same evidence reference; review before counting'});continue}
  for(const x of list.slice(1))duplicates.push(x.index);
  const {index,row}=list[0];let q;
  try{q=battleEvidenceReplay(row.context,row.values,P,{confirmed:true})}catch(err){excluded.push({index,reason:String(err.message||err)});continue}
  if(!q.eligible){excluded.push({index,reason:q.reasons.join('; ')});continue}
  const direction=q.overlap?'overlap':q.predicted.max<q.observed.min?'observed-above':'observed-below';
  const record={index,gameVersion:q.gameVersion,rulesRevision:q.rulesRevision,move:row.context.action.name,observed:q.observed,predicted:q.predicted,direction,gap:q.gap};
  results.push(record);
  const key=JSON.stringify([q.gameVersion,q.rulesRevision]),g=groups.get(key)||{gameVersion:q.gameVersion,rulesRevision:q.rulesRevision,count:0,overlap:0,above:0,below:0,largestGap:0};
  g.count++;if(direction==='overlap')g.overlap++;else if(direction==='observed-above')g.above++;else g.below++;
  g.largestGap=Math.max(g.largestGap,q.gap);groups.set(key,g);
 }
 return {groups:[...groups.values()],results,excluded,duplicates,notice:'Descriptive interval checks only, not an accuracy rate, independent statistical sample, or recalibration. Different game/rule versions remain separate. A discrepancy may reflect omitted mechanics, incorrect stats, measurement error or model error.'};
}
// Feature-level descriptive signals, with denominators from all eligible reviewed observations.
function battleDiscrepancyPatterns(entries,P){
 const audit=battleReplayAudit(entries,P),groups=new Map(),cohorts=new Map();
 const add=(map,key,meta,q)=>{const g=map.get(key)||{...meta,count:0,overlap:0,above:0,below:0,largestGap:0,indices:[]};g.count++;if(q.direction==='overlap')g.overlap++;else if(q.direction==='observed-above')g.above++;else g.below++;g.largestGap=Math.max(g.largestGap,q.gap);g.indices.push(q.index);map.set(key,g)};
 for(const q of audit.results){
  const c=entries[q.index].context,a=c.attacker,d=c.defender,f=c.field,m=c.action,physical=m.category==='Physical',atkStage=a.stages[physical?'attack':'spAttack'],defStage=d.stages[physical?'defense':'spDefense'];
  const version=[q.gameVersion,q.rulesRevision],features=[['move',m.id+': '+m.name],['category',m.category],['attacker ability',norm(a.ability)],['defender ability',norm(d.ability)],['attacker item',norm(a.item)],['weather',f.weather],['screen',f.opponentScreen],['critical',m.critical],['attacker status',a.status],['attack stage',String(atkStage)],['defense stage',String(defStage)],['attacker low HP',a.hp*R.lowHP.denominator<=a.maxHP?'yes':'no'],['move type',m.type]];
  for(const [feature,value] of features)add(groups,JSON.stringify([...version,feature,value]),{gameVersion:q.gameVersion,rulesRevision:q.rulesRevision,feature,value},q);
  const review=battleEvidenceReview(c,entries[q.index].values);
  add(cohorts,review.key,{gameVersion:q.gameVersion,rulesRevision:q.rulesRevision,move:m.name},q);
 }
 const rows=[...groups.values()].map(g=>({...g,signal:g.above>=2&&g.below===0?'repeated-above':g.below>=2&&g.above===0?'repeated-below':g.above+g.below>=2?'mixed':g.above+g.below===1?'single':'none'})).filter(g=>g.above+g.below>0).sort((a,b)=>(b.above+b.below)-(a.above+a.below)||b.largestGap-a.largestGap||a.feature.localeCompare(b.feature));
 return {audit,patterns:rows,cohorts:[...cohorts.values()],notice:'Descriptive feature associations only. One attack can appear in multiple feature groups. Two same-direction misses trigger a review hint, not statistical significance or proof of causation. Counts include overlapping observations in the same group. Compare controlled conditions before changing rules.'};
}
function battleControlPlan(context,feature){
 const c=context,a=c?.attacker,d=c?.defender,m=c?.action;
 if(!a||!d||!m)throw Error('Select a captured battle context');
 const variable={
 'move':'Use a known fixed-power move; when changing move, account for category, power, typing and move-specific effects.',
 'category':'Compare physical and special attacks only with their actual attack/defense stats and move factors; this is not a single-variable match.',
 'attacker ability':'Use the same species/build where feasible, changing only the ability; verify that ability is active.',
 'defender ability':'Use the same defender species/build where feasible, changing only the ability; verify immunity and suppression conditions.',
 'attacker item':'Compare no held item with the selected item; keep the same attacker, move and defender.',
 'weather':'Compare no weather with the selected weather, keeping the same move, stats, items and abilities.',
 'screen':'Compare no screen with the relevant active screen; verify timing and battle format.',
 'critical':'Record ordinary and critical hits separately; do not force an assumed critical result.',
 'attacker status':'Compare clear status with the selected status while controlling ability interactions and HP.',
 'attack stage':'Compare zero stage with the selected attack stage; confirm actual achieved boosts.',
 'defense stage':'Compare zero stage with the selected defense stage; confirm actual achieved boosts.',
 'attacker low HP':'Compare above and below the recorded low-HP threshold with the same ability and build.',
 'move type':'Compare move types while recording power, STAB, effectiveness and ability interactions; not a single-variable match.'
 }[feature];if(!variable)throw Error('Unsupported investigation feature');
 return {feature,gameVersion:c.gameVersion,rulesRevision:c.companionRulesRevision,move:m.name,steps:['Use a consenting manual battle partner; record both complete numerical stat sets and the game version.','Keep the same attacker and defender builds, levels, relevant stats, move, battle format and known field conditions wherever possible.',variable,'Reset defender to full HP before each isolated non-fainting hit. Record actual critical state, HP bar endpoints or independently displayed exact HP, and unique evidence timecodes.','Collect repeated observations in each condition, including overlapping results. Review unknowns, unsupported mechanics and measurement uncertainty before comparing.'],notice:'Manual test design suggestion only; feasibility depends on game rules and available Pokémon. No game actions, automated battles, sample-size guarantee or automatic formula updates.'};
}
function battleEvidenceGroups(rows){
 if(!Array.isArray(rows)||rows.length>1000)throw Error('Invalid evidence collection');
 const groups=new Map();let excluded=0;
 for(const row of rows){let r;try{r=battleEvidenceReview(row.context,row.values)}catch{excluded++;continue}if(!r.eligible){excluded++;continue}
  const g=groups.get(r.key)||{key:r.key,count:0,intervals:[],evidence:new Set()};
  if(g.evidence.has(row.context.evidence))continue;g.evidence.add(row.context.evidence);g.count++;g.intervals.push(r.observation.damagePercent);groups.set(r.key,g);
 }
 return {excluded,groups:[...groups.values()].map(g=>({count:g.count,observedMin:Math.min(...g.intervals.map(x=>x.min)),observedMax:Math.max(...g.intervals.map(x=>x.max)),key:g.key})),notice:'Comparable observation groups only, not calibrated predictions or guaranteed damage ranges. Duplicate evidence references are not counted twice in a group.'};
}
// Post-move accounting uses explicit effect definitions and only damage actually inflicted.
function leagueAfterAttack({maxHP,currentHP,targetHP,damageMin,damageMax,drain=0,recoil=0,fixedRecoil=0,heldItem='',itemAvailable=false,berryThreshold=50,berryRestore=25,passive=0,incoming=0,includeEndTurn=false,confirmed=false}={}){
 const integer=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 if(confirmed!==true||!integer(maxHP,1,9999)||!integer(currentHP,1,maxHP)||!integer(targetHP,1,9999)||!integer(damageMin,0,1000000)||!integer(damageMax,damageMin,1000000)||![drain,recoil,fixedRecoil,passive,berryThreshold,berryRestore].every(v=>integer(v,0,100))||!integer(incoming,0,9999)||!['','life orb','leftovers','healing berry'].includes(heldItem)||typeof includeEndTurn!=='boolean'||typeof itemAvailable!=='boolean')throw Error('Confirm valid post-move effects and HP assumptions');
 if(drain>0&&recoil>0)throw Error('Choose draining or damage-based recoil for one move');
 if(heldItem==='healing berry'&&(!berryThreshold||!berryRestore))throw Error('Confirm positive healing berry threshold and restoration');
 if(heldItem==='leftovers'&&passive>0)throw Error('Do not count Leftovers again as additional passive recovery');
 const low=Math.min(targetHP,damageMin),high=Math.min(targetHP,damageMax);
 // Enumerate each possible integer damage between bounds: threshold-triggered recovery is not monotonic.
 const outcomes=[],range=(rows,k)=>({min:Math.min(...rows.map(x=>x[k])),max:Math.max(...rows.map(x=>x[k]))});
 for(let damage=low;damage<=high;damage++){
  let hp=currentHP,used=false,events=[];
  const heal=(name,n)=>{if(hp<=0||n<=0)return;const before=hp;hp=Math.min(maxHP,hp+n);events.push({name,before,after:hp,amount:hp-before})};
  const hurt=(name,n)=>{if(hp<=0||n<=0)return;const before=hp;hp=Math.max(0,hp-n);events.push({name,before,after:hp,amount:before-hp})};
  const berry=()=>{if(heldItem==='healing berry'&&itemAvailable&&!used&&hp>0&&hp*100<=maxHP*berryThreshold){used=true;heal('Confirmed healing berry',Math.max(1,Math.floor(maxHP*berryRestore/100)))}};
  if(damage>0){
   if(drain)heal('Draining recovery',Math.max(1,Math.floor(damage*drain/100)));
   if(recoil)hurt('Damage-based recoil',Math.max(1,Math.floor(damage*recoil/100)));
   if(fixedRecoil)hurt('Confirmed max-HP recoil',Math.max(1,Math.floor(maxHP*fixedRecoil/100)));
   if(heldItem==='life orb'&&itemAvailable)hurt('Life Orb reference recoil',Math.max(1,Math.floor(maxHP/R.items.lifeOrbRecoilDivisor)));
  }
  berry();const afterMove=hp,opponentRemaining=targetHP-damage;
  if(includeEndTurn&&hp>0){
   if(opponentRemaining>0)hurt('Assumed opponent response',incoming);
   berry();
   if(heldItem==='leftovers'&&itemAvailable)heal('Leftovers reference recovery',Math.max(1,Math.floor(maxHP/R.items.leftoversDivisor)));
   if(passive)heal('Confirmed other passive recovery',Math.max(1,Math.floor(maxHP*passive/100)));
  }
  outcomes.push({damage,opponentRemaining,afterMove,hp,used,events});
 }
 const endpoint=outcomes[0],last=outcomes[outcomes.length-1],lowest=outcomes.reduce((a,b)=>b.hp<a.hp?b:a),highest=outcomes.reduce((a,b)=>b.hp>a.hp?b:a);
 return {rulesRevision:battleRulesRevision,damage:range(outcomes,'damage'),afterMove:range(outcomes,'afterMove'),remaining:range(outcomes,'hp'),opponentRemaining:range(outcomes,'opponentRemaining'),consumed:outcomes.every(x=>x.used)?'always':outcomes.some(x=>x.used)?'possible':'never',faint:outcomes.every(x=>x.hp===0)?'all':outcomes.some(x=>x.hp===0)?'some':'none',examples:[endpoint,last,lowest,highest].filter((x,i,a)=>a.indexOf(x)===i),notice:'Conditional successful move and explicit effect-order scenario: damage capped at remaining opponent HP; drain, recoil, then item recoil and berry check; optional surviving opponent response, berry check and end-turn recovery. Damage intervals include every integer between bounds, not a probability distribution. Rounding is approximate, and misses, immunity-triggered effects, exact berry timing, opposing recovery, indirect-damage protection and replacement opponents are not simulated. No actual HP or inventory is changed.'};
}
// Held gear is a review of the imported snapshot, not a combat simulation.
function leagueHeldReview(team,records,species,moves,items,goals,P,{selected={},stock=[],startStage=0}={}){
 if(!Array.isArray(team?.members)||team.members.length>6||!Number.isInteger(startStage)||startStage<0||startStage>team.battles.length)throw Error('Invalid held-item review');
 const by=new Map(records.map(p=>[p.object_id,p])),specs=new Map(species.map(p=>[p.id,p])),catalog=new Map(items.map(x=>[x.id,x])),moveBy=new Map(moves.map(m=>[m.id,m])),nameIndex=new Map();
 for(const item of items){const key=norm(item.name);nameIndex.set(key,[...(nameIndex.get(key)||[]),item])}
 const resolve=name=>{const rows=nameIndex.get(norm(name))||[];return rows.length===1?rows[0]:null};
 const rows=[],targets=new Map(),warnings=[];
 for(const p of team.members){
  const mon=by.get(p.id),spec=specs.get(mon?.species_id);if(!mon||!spec)throw Error('Locked individual reference missing');
  const known=list(mon.moves).map(x=>moveBy.get(x.move_id)).filter(Boolean),physical=known.filter(m=>m.skill_damage_type==='Physical'&&m.base_power>0).length,special=known.filter(m=>m.skill_damage_type==='Special'&&m.base_power>0).length;
  const roles=goals.filter(g=>g.objectId===p.id&&g.speciesId===mon.species_id),role=physical&&special?'mixed':physical?'physical':special?'special':'defensive';
  const gear=P.gearSuggestions(spec,{bulky:role==='defensive',mixed:role==='mixed',physical:role==='physical'},items,stock);
  const primary=team.battles.slice(startStage).flatMap(b=>b.rows).filter(o=>o.options[0]?.id===p.id),superEffective=primary.filter(o=>o.options[0].move.type>1).length;
  const current=typeof mon.held_item_name==='string'?mon.held_item_name.trim():null,currentRef=current?resolve(current):null;
  const candidates=new Map();
  for(const g of gear.rows)candidates.set(g.id,{...g,source:'Known move category'});
  for(const goal of roles){if(!goal.heldItem)continue;const item=resolve(goal.heldItem);if(item)candidates.set(item.id,{id:item.id,name:item.name,reason:'Saved individual build target; verify role and acquisition',source:'Saved build'});else warnings.push(p.name+': saved held-item target missing or ambiguous')}
  if(currentRef&&!candidates.has(currentRef.id))candidates.set(currentRef.id,{id:currentRef.id,name:currentRef.name,reason:'Already equipped in imported snapshot',source:'Current held item'});
  const selection=Object.hasOwn(selected,p.id)?selected[p.id]:null;
  if(selection!==null&&(!Number.isInteger(selection)||!candidates.has(selection)||!catalog.has(selection)))throw Error('Held item choice no longer available; review current recommendations');
  const chosen=selection===null?null:candidates.get(selection),equipped=chosen&&currentRef?.id===chosen.id,unknown=current===null||!!current&&!currentRef;
  if(chosen&&!equipped){const r=targets.get(chosen.id)||{id:chosen.id,name:chosen.name,needed:0,unknown:0,individuals:[]};r.individuals.push(p.id);if(unknown)r.unknown++;else r.needed++;targets.set(chosen.id,r)}
  rows.push({id:p.id,name:p.name,level:p.level,role,current,currentKnown:!unknown,ability:typeof mon.ability_name==='string'?mon.ability_name:null,primary:primary.length,superEffective,candidates:[...candidates.values()].sort((a,b)=>Number(b.id===currentRef?.id)-Number(a.id===currentRef?.id)||Number(b.source==='Saved build')-Number(a.source==='Saved build')||Number(b.name==='Expert Belt'&&superEffective>0)-Number(a.name==='Expert Belt'&&superEffective>0)||a.name.localeCompare(b.name)),selected:selection,equipped:!!equipped});
 }
 return {rows,targets:[...targets.values()],warnings,notice:'Held-item candidates use current damaging move categories and saved build targets. Effects are qualitative reference hints only. No automatic equipping, item consumption, battle damage, ability effects, or inventory transfers are modeled. Unknown held items are not counted as definite purchases; each selected individual requires its own item unless already equipped.'};
}
// First-clear league itinerary. Names refer to existing source records; missing stages stay explicit.
const leagueRuns={
 Kanto:{area:'kanto:indigo-plateau',battles:['Elite Four Lorelei','Elite Four Bruno','Elite Four Agatha','Elite Four Lance','Champion Gary']},
 Johto:{area:'johto:indigo-plateau',battles:['Elite Four Will','Elite Four Koga','Elite Four Bruno','Elite Four Karen','Champion Lance']},
 Hoenn:{area:'hoenn:pokemon-league',battles:['Elite Four Sidney','Elite Four Phoebe','Elite Four Glacia','Elite Four Drake','Champion Wallace']},
 Sinnoh:{area:'sinnoh:pokemon-league',battles:['Elite Four Aaron','Elite Four Bertha','Elite Four Flint','Elite Four Lucian','Champion Cynthia']},
 Unova:{area:'unova:pokemon-league',battles:['Elite Four Shauntal','Elite Four Grimsley','Elite Four Caitlin','Elite Four Marshal'],followup:['N','Team Plasma Leader Ghetsis']}
};
// Community wiki first-battle species and levels, reviewed 2026-12-02; no artwork or rematch inference.
const hoennLeagueReference=[
 ['Elite Four Sidney','Sidney',[['Mightyena',50],['Shiftry',50],['Cacturne',51],['Crawdaunt',51],['Absol',52]]],
 ['Elite Four Phoebe','Phoebe',[['Banette',51],['Dusknoir',52],['Sableye',50],['Banette',51],['Dusclops',50]]],
 ['Elite Four Glacia','Glacia',[['Glalie',50],['Walrein',52],['Froslass',51],['Froslass',51],['Glalie',50]]],
 ['Elite Four Drake','Drake',[['Flygon',50],['Salamence',52],['Flygon',51],['Kingdra',51],['Altaria',50]]],
 ['Champion Wallace','Wallace',[['Milotic',54],['Gyarados',53],['Wailord',53],['Tentacruel',52],['Whiscash',52],['Ludicolo',53]]]
].map(([name,page,team])=>({name,team:team.map(([species,level])=>({species,level})),source:'https://pokemmo.shoutwiki.com/wiki/'+page,teamStatus:'Community first-battle reference; confirm in game'}));
function leagueStages(routes,region){
 const run=leagueRuns[region];if(!run)throw Error('Choose league region');
 const get=(id,name)=>{
  const hoenn=id==='hoenn:pokemon-league',map=routes.find(x=>x.id===id),tracked=hoenn?routes.find(x=>x.id==='hoenn:ever-grande-city'):null;
  const source=[map,tracked].find(r=>r?.trainers?.some(x=>x.name===name));
  const trainer=source?.trainers.find(x=>x.name===name)||(hoenn?hoennLeagueReference.find(x=>x.name===name):null);
  // A section-only map can exist without replacing the saved opponent location.
  return {id:id+':'+name,name,area:source?.id||tracked?.id||map?.id||id,trainer:trainer||null};
 };
 return {region,stages:run.battles.map(n=>get(run.area,n)),followup:(run.followup||[]).map(n=>get('unova:n-s-castle',n)),order:region==='Unova'?'Listed door order for planning only; confirm actual chosen battle order':'Source-listed battle sequence; confirm in game',notice:'Initial story only. Rematch rosters and healing/restart rules must be reviewed separately. Unova castle follow-up is a separate segment with documented healing and PC access, not an assumed uninterrupted champion battle.'};
}
function leagueTeam(stages,starter,records,species,moves,P,opts={}){
 if(!Array.isArray(stages)||stages.length<1||stages.length>8)throw Error('Choose a bounded league segment');
 const fixed=opts.fixedIds??null;
 if(fixed!==null&&(!Array.isArray(fixed)||!fixed.length||fixed.length>6||new Set(fixed).size!==fixed.length||fixed.some(id=>typeof id!=='string'||!id)))throw Error('Invalid locked league roster');
 // Each pass prepares its roster once, lazily after trainer/option validation.
 // Stats are useful only for an explicit numerical scenario; never cache across runs.
 const reviewStages=(roster,candidateLimit)=>{
  let shared;
  const reusePool=options=>shared??=collectOwnedCounterPool(roster,species,moves,P,options,!!opts.scenario);
  return stages.map(x=>x.trainer?rankOwnedCounterPool(prepareOwnedCounterPool(x.trainer,starter&&x.trainer.teamVariants?.length?starter:'',roster,species,moves,P,{...opts,candidateLimit},!!opts.scenario,reusePool),P):null);
 };
 const first=fixed===null?reviewStages(records,10):[],ids=new Set(fixed??first.flatMap(q=>q?.rows.flatMap(o=>o.candidates.map(c=>c.id))||[])),shortlist=records.filter(p=>ids.has(p.object_id));
 const all=reviewStages(shortlist,Math.max(1,Math.min(480,ids.size)));
 const rows=all.flatMap((q,i)=>q?.rows.length?q.rows.map(o=>({...o,stage:i})): [{name:null,level:null,status:'Opponent roster missing',candidates:[],stage:i}]);
 const result=suggestCounterTeam({rows,cap:opts.cap??null},{size:opts.size??6,partyOnly:opts.partyOnly===true,resilience:true,fixedIds:fixed});
 const battles=stages.map((s,i)=>{const members=result.rows.filter((_,j)=>rows[j].stage===i),unresolved=members.filter(x=>x.status==='Opponent unresolved').length;return {id:s.id,name:s.name,rows:members,unresolved,neutral:members.filter(x=>['Super-effective known move','Neutral known move'].includes(x.status)).length,backupGaps:members.filter(x=>x.options.filter(y=>y.move.type>=1).length<2).length}});
 const load=result.members.map(p=>({id:p.id,name:p.name,primary:result.rows.filter(r=>r.options[0]?.id===p.id).length,backup:result.rows.filter(r=>r.options.slice(1).some(x=>x.id===p.id)).length}));
 return {...result,battles,load,notice:'One shared team for this whole segment; no swaps assumed. Ranked by type coverage only, not endurance or guaranteed victory. Primary matchup counts are workload indicators, not PP or HP predictions. Missing stages remain unresolved.'};
}
function leaguePPBudget(team,moves,{usesPerOpponent=2,recovery='unknown',overrides={},maximumPP={},startStage=0}={}){
 if(!Number.isInteger(usesPerOpponent)||usesPerOpponent<1||usesPerOpponent>20||!['unknown','full','items'].includes(recovery)||!Number.isInteger(startStage)||startStage<0||startStage>team.battles.length)throw Error('Invalid PP planning assumptions');
 const catalog=new Map(moves.map(x=>[x.id,x])),rows=new Map(),unassigned=[];
 for(const [i,battle] of team.battles.entries()){if(i<startStage)continue;for(const o of battle.rows){
  const counter=o.options.find(x=>x.move.type>=1);
  if(!counter){unassigned.push({battle:battle.name,opponent:o.name,status:o.status});continue}
  const key=JSON.stringify([counter.id,counter.move.id]),ref=catalog.get(counter.move.id),base=Number.isInteger(ref?.base_pp)&&ref.base_pp>0?ref.base_pp:null,override=overrides[key];
  if(override!=null&&(!Number.isInteger(override)||override<0||override>64))throw Error('Invalid manually confirmed PP');
  const max=maximumPP[key]??null;if(max!==null&&(!Number.isInteger(max)||max<1||max>64||base!==null&&max<base||override!=null&&override>max))throw Error('Invalid maximum PP');
  if(!rows.has(key))rows.set(key,{key,id:counter.id,name:counter.name,moveId:counter.move.id,move:counter.move.name,base,capacity:override??max??base,maximum:max??(base===null?null:Math.max(base,override??0)),manual:override!=null,perBattle:Array(team.battles.length).fill(0)});
  rows.get(key).perBattle[i]+=usesPerOpponent;
 }}
 const results=[...rows.values()].map(x=>{const total=x.perBattle.reduce((a,b)=>a+b,0),peak=Math.max(0,...x.perBattle),needed=recovery==='full'?peak:total,laterPeak=Math.max(0,...x.perBattle.slice(startStage+1)),short=recovery==='full'?(x.capacity===null&&x.perBattle[startStage]>0||x.maximum===null&&laterPeak>0?null:Math.max(0,(x.perBattle[startStage]??0)-(x.capacity??0),laterPeak-(x.maximum??0))):x.capacity===null?null:Math.max(0,needed-x.capacity);return {...x,total,peak,needed,short,status:short===null?'PP unknown':short>0?'Projected shortfall':'Within entered budget'}});
 return {rows:results,unassigned,recovery,usesPerOpponent,startStage,shortfalls:results.filter(x=>x.short>0).length,unknown:results.filter(x=>x.short===null).length,notice:'Planning scenario only: each assigned opponent costs the entered number of PP uses. Unknown recovery assumes no restoration. Full recovery compares current PP for the first planned battle and maximum or reference PP for later battles. Base PP is a reference, not current remaining PP. Misses, Pressure, opposing healing, PP Ups and status moves may change actual usage. Shortfall is in PP, not a count of Ethers; confirm item effects and current HP/PP manually.'};
}
// Explicit damage scenario, not a prediction of enemy actions or survival.
function leagueHPBudget(team,records,species,P,{damagePercent=25,recovery='unknown',startStage=0,currentHP={},healAmount=null,healStock=null,allowItemRecovery=false}={}){
 if(!Number.isInteger(damagePercent)||damagePercent<0||damagePercent>100||!['unknown','full','items'].includes(recovery)||!Number.isInteger(startStage)||startStage<0||startStage>team.battles.length)throw Error('Invalid HP planning assumptions');
 if(healAmount!==null&&(!Number.isInteger(healAmount)||healAmount<1||healAmount>9999)||healStock!==null&&(!Number.isInteger(healStock)||healStock<0||healStock>9999))throw Error('Invalid recovery item assumptions');
 const by=new Map(records.map(x=>[x.object_id,x])),ref=new Map(species.map(x=>[x.id,x])),rows=[],unassigned=[];
 const useItems=recovery==='items'&&allowItemRecovery===true&&healAmount!==null;
 for(const p of team.members){
  const mon=by.get(p.id);let maxHP=null;
  try{maxHP=P.calculatedStats(ref.get(mon.species_id),{level:mon.level,iv:mon.iv,ev:mon.ev,nature:mon.nature_name}).stats[0]}catch{}
  const override=currentHP[p.id];if(override!=null&&(!Number.isInteger(override)||override<0||maxHP!==null&&override>maxHP||override>9999))throw Error('Current HP exceeds calculated maximum');
  const initial=override??maxHP,counts=team.battles.map((b,i)=>i<startStage?0:b.rows.filter(o=>o.options.find(c=>c.move.type>=1)?.id===p.id).length);
  let hp=initial,items=0,failed=false;const stages=[];
  for(let i=startStage;i<team.battles.length;i++){
   const assigned=counts[i],before=hp,damage=maxHP===null?null:Math.ceil(maxHP*damagePercent/100)*assigned,after=hp===null||damage===null?null:Math.max(0,hp-damage);
   const atRisk=assigned>0&&before!==null&&damage!==null&&damage>=before;
   if(atRisk)failed=true;
   let heals=0,next=after;
   if(i+1<team.battles.length&&after!==null&&maxHP!==null){
    if(recovery==='full')next=maxHP;
    else if(useItems&&after>0){heals=Math.ceil((maxHP-after)/healAmount);next=Math.min(maxHP,after+heals*healAmount);items+=heals}
   }
   stages.push({battle:team.battles[i].name,assigned,before,damage,after,atRisk,heals,next});hp=next;
  }
  rows.push({id:p.id,name:p.name,maxHP,initial,manual:override!=null,stages,items,failed,unknown:maxHP===null,status:maxHP===null?'HP unknown':failed?'Scenario reaches zero HP':'No zero HP in entered scenario'});
 }
 for(let i=startStage;i<team.battles.length;i++)for(const o of team.battles[i].rows)if(!o.options.some(c=>c.move.type>=1))unassigned.push({battle:team.battles[i].name,opponent:o.name});
 const needed=useItems?rows.reduce((n,x)=>n+x.items,0):null;
 return {rows,unassigned,startStage,damagePercent,recovery,useItems,healAmount,healStock,needed,shortfall:needed===null||healStock===null?null:Math.max(0,needed-healStock),risk:rows.filter(x=>x.failed).length,unknown:rows.filter(x=>x.unknown).length,notice:'Illustrative scenario: each primary neutral-or-better matchup costs the entered percentage of maximum HP, rounded up per opponent. No opponent damage is simulated. Current HP defaults to calculated full HP, not a live reading. Full recovery restores after a battle only; item mode tops up surviving members between battles using a manually confirmed fixed healing amount, with unlimited modeled items and a separate stock comparison. A zero-HP event remains a warning even if later full recovery is assumed; revives, switching, status, passive healing and in-battle items are not modeled. No guarantees of sufficient items or survival.'};
}
// Explicit inventory rows; a configured mixed inventory replaces rather than adds to legacy stock.
function leaguePPInventory(rows,legacyAmount=null,legacyStock=null){
 if(rows===null)return legacyAmount===null||legacyStock===null?[]:[{name:'Single-move PP item',scope:'single',amount:legacyAmount,stock:legacyStock,remaining:legacyStock,used:0}];
 if(!Array.isArray(rows)||rows.length>8)throw Error('Enter at most eight PP item types');
 const seen=new Set();return rows.map(x=>{
  if(!x||typeof x.name!=='string'||!x.name.trim()||x.name.trim().length>80||!['single','all'].includes(x.scope)||!(x.amount===null||Number.isInteger(x.amount)&&x.amount>=1&&x.amount<=64)||!Number.isInteger(x.stock)||x.stock<0||x.stock>9999)throw Error('Invalid PP recovery item');
  const name=x.name.trim(),key=name.toLowerCase();if(seen.has(key))throw Error('Duplicate PP item type');seen.add(key);
  return {name,scope:x.scope,amount:x.amount,stock:x.stock,remaining:x.stock,used:0};
 });
}
function leagueRestorePP(state,demand,inventory,recovered){
 // Score each item/target by useful primary PP, then useful alternate PP, then low waste.
 // Apply one at a time, bounded by 24 moves × 64 PP; every application restores at least one useful PP.
 let used=0;
 while(used<1536){
  let best=null;
  for(const item of inventory){if(item.remaining<=0)continue;
   for(const p of state.values()){
    if(p.hp===null||p.hp<=0)continue;
    const known=[...p.pp].filter(([id,v])=>v!==null&&p.maxPP.get(id)!=null&&v<p.maxPP.get(id));
    const targets=item.scope==='all'?[known]:known.map(x=>[x]);
    for(const target of targets){
     const changes=[];let primary=0,alternate=0,waste=0;
     for(const [id,before] of target){
      const max=p.maxPP.get(id),after=item.amount===null?max:Math.min(max,before+item.amount),d=demand.get(JSON.stringify([p.id,id]));
      const useful=n=>Math.max(0,Math.min(after,n,max)-before),a=useful(d?.primary||0),b=Math.max(0,useful(d?.alternate||0)-a);
      primary+=a;alternate+=b;waste+=after-before-a-b;
      if(after>before)changes.push({moveId:id,move:d?.h.name||'Move '+id,before,after});
     }
     if(primary+alternate===0)continue;
     const score=[primary,alternate,-waste,Number(item.scope==='single')];
     if(!best||score.some((v,i)=>v!==best.score[i]&&v>best.score[i]&&score.slice(0,i).every((z,j)=>z===best.score[j])))best={item,p,changes,score};
    }
   }
  }
  if(!best)break;
  const {item,p,changes}=best;for(const x of changes)p.pp.set(x.moveId,x.after);
  item.remaining--;item.used++;used++;
  recovered.push({id:p.id,name:p.name,kind:'PP recovery',item:item.name,count:1,changes,...(changes.length===1?changes[0]:{})});
 }
 return used;
}
// Explicit mixed HP inventory. Healing cannot revive; revival cannot target a surviving individual.
const leagueStatuses=['unknown','clear','burn','poison','toxic','paralysis','sleep','freeze'];
const leagueCures=['none','all','burn','poison','paralysis','sleep','freeze'];
const statusBlocked=status=>status!=='unknown'&&status!=='clear';
const curesStatus=(cure,status)=>statusBlocked(status)&&(cure==='all'||cure===status||cure==='poison'&&status==='toxic');
function leagueHPInventory(rows){
 if(rows===null)return null;
 if(!Array.isArray(rows)||rows.length>12)throw Error('Enter at most twelve HP item types');
 const seen=new Set();return rows.map(x=>{
  if(!x||typeof x.name!=='string'||!x.name.trim()||x.name.trim().length>80||!['heal','revive','status'].includes(x.kind)||!['fixed','percent','full','none'].includes(x.effect)||!Number.isInteger(x.stock)||x.stock<0||x.stock>9999)throw Error('Invalid HP recovery item');
  const cure=x.cure??'none';
  if(!leagueCures.includes(cure)||x.kind==='status'&&(x.effect!=='none'||cure==='none')||x.kind!=='status'&&x.effect==='none'||x.kind==='revive'&&cure!=='none')throw Error('Invalid status recovery effect');
  if(['full','none'].includes(x.effect)?x.amount!==null:!Number.isInteger(x.amount)||x.amount<1||x.amount>(x.effect==='percent'?100:9999))throw Error('Invalid HP item effect');
  const name=x.name.trim(),key=name.toLowerCase();if(seen.has(key))throw Error('Duplicate HP item type');seen.add(key);
  return {name,kind:x.kind,effect:x.effect,amount:x.amount,cure,stock:x.stock,remaining:x.stock,used:0};
 });
}
function leagueRestoreHP(state,battle,inventory,damagePercent,recovered){
 const demand=new Map();
 for(const o of battle.rows){const ids=[...new Set(o.options.filter(x=>(x.hits?.length?x.hits:[x.move]).some(h=>h&&h.type>=1)).map(x=>x.id))];
  for(const [i,id] of ids.entries()){const d=demand.get(id)||{primary:0,alternate:0};d[i===0?'primary':'alternate']++;demand.set(id,d)}
 }
 let heals=0,revives=0,statusItems=0,statusCures=0;
 // Every application restores useful HP or clears a known condition. Bound work per transition.
 for(let step=0;step<600;step++){
  let best=null;
  for(const p of state.values()){
   const d=demand.get(p.id);if(!d||p.hp===null||p.max===null)continue;
   const damage=Math.ceil(p.max*damagePercent/100),need=Math.min(p.max,Math.max(1,damage*(d.primary||d.alternate)+1));
   for(const item of inventory){if(item.remaining<=0||(p.hp===0)!==(item.kind==='revive'))continue;
    const cured=curesStatus(item.cure,p.status);
    const amount=item.effect==='none'?0:item.effect==='full'?p.max:item.effect==='percent'?Math.max(1,Math.floor(p.max*item.amount/100)):item.amount;
    const after=Math.min(p.max,p.hp+amount),useful=Math.max(0,Math.min(need,after)-p.hp);
    if(!useful&&!cured||statusBlocked(p.status)&&!cured&&item.kind!=='revive')continue;
    const score=[Number(d.primary>0),Number(cured&&after>=need),Number(cured),Number(after>=need),useful,-(amount-useful),Number(item.kind==='revive')];
    if(!best||score.some((v,i)=>v>best.score[i]&&score.slice(0,i).every((z,j)=>z===best.score[j])))best={p,item,after,cured,score};
   }
  }
  if(!best)break;
  const {p,item,after,cured}=best,before=p.hp,statusBefore=p.status;p.hp=after;if(cured){p.status='clear';statusCures++}item.remaining--;item.used++;
  const kind=item.kind==='revive'?'Revival':item.kind==='status'?'Status recovery':'Healing';
  if(item.kind==='revive')revives++;else if(item.kind==='status')statusItems++;else heals++;
  const prior=recovered[recovered.length-1];
  if(!cured&&prior?.id===p.id&&prior.item===item.name&&prior.kind===kind&&prior.statusAfter===p.status){prior.count++;prior.after=after}
  else recovered.push({id:p.id,name:p.name,kind,item:item.name,count:1,before,after,statusBefore,statusAfter:p.status});
 }
 return {heals,revives,statusItems,statusCures};
}
// Reassign within the same reviewed team; no storage swaps, invented moves or automatic actions.
function leagueResourceRoute(team,records,species,moves,P,{startStage=0,uses=2,damagePercent=25,recovery='unknown',currentHP={},currentPP={},maximumPP={},healAmount=null,healStock=null,revivePercent=null,reviveStock=null,ppAmount=null,ppStock=null,ppInventory=null,hpInventory=null,currentStatus={},allowInitialRecovery=false,fullStatusRecovery=false}={}){
 if(!Number.isInteger(startStage)||startStage<0||startStage>team.battles.length||!Number.isInteger(uses)||uses<1||uses>20||!Number.isInteger(damagePercent)||damagePercent<0||damagePercent>100||!['unknown','full','items'].includes(recovery))throw Error('Invalid resource assumptions');
 const bounded=(n,min,max)=>n===null||Number.isInteger(n)&&n>=min&&n<=max;
 if(!bounded(healAmount,1,9999)||!bounded(healStock,0,9999)||!bounded(revivePercent,1,100)||!bounded(reviveStock,0,9999)||!bounded(ppAmount,1,64)||!bounded(ppStock,0,9999))throw Error('Invalid recovery stock or effect');
 const inventory=leaguePPInventory(ppInventory,ppAmount,ppStock),hpItems=leagueHPInventory(hpInventory);
 if(hpItems&&inventory.some(p=>hpItems.some(h=>h.name.toLowerCase()===p.name.toLowerCase())))throw Error('An item cannot be counted in both HP and PP inventories');
 const owned=new Map(records.map(p=>[p.object_id,p])),refs=new Map(species.map(p=>[p.id,p])),catalog=new Map(moves.map(m=>[m.id,m])),state=new Map();
 for(const m of team.members){
  if(state.has(m.id))throw Error('Duplicate team individual');
  const p=owned.get(m.id);let max=null;
  try{max=P.calculatedStats(refs.get(p.species_id),{level:p.level,iv:p.iv,ev:p.ev,nature:p.nature_name}).stats[0]}catch{}
  const hp=currentHP[m.id]??max;if(hp!==null&&(!Number.isInteger(hp)||hp<0||hp>(max??9999)))throw Error('Invalid current HP');
  const pp=new Map(),maxPP=new Map();
  for(const id of [...new Set((p?.moves||[]).map(x=>x.move_id))].filter(Number.isInteger).slice(0,4)){const base=catalog.get(id)?.base_pp,k=JSON.stringify([m.id,id]),reference=Number.isInteger(base)&&base>0&&base<=64?base:null,confirmed=maximumPP[k]??null,capacity=confirmed??reference,v=currentPP[k]??capacity;
   if(!bounded(confirmed,1,64)||confirmed!==null&&reference!==null&&confirmed<reference||!bounded(v,0,64)||confirmed!==null&&v!==null&&v>confirmed)throw Error('Invalid current or maximum PP');
   pp.set(id,v);maxPP.set(id,capacity===null?null:Math.max(capacity,v??0));
  }
  const status=currentStatus[m.id]??'unknown';if(!leagueStatuses.includes(status))throw Error('Invalid current status');
  state.set(m.id,{id:m.id,name:m.name,hp,max,pp,maxPP,status});
 }
 let heals=0,revives=0,ppItems=0,statusItems=0,statusCures=0;const stages=[],blocked=[],initialRecovery=[],unknownStatuses=[...state.values()].filter(p=>p.status==='unknown').map(p=>p.id);
 const restoreHP=(battle,recovered)=>{const h=leagueRestoreHP(state,battle,hpItems,damagePercent,recovered);heals+=h.heals;revives+=h.revives;statusItems+=h.statusItems;statusCures+=h.statusCures};
 if(allowInitialRecovery===true&&recovery==='items'&&hpItems!==null&&startStage<team.battles.length)restoreHP(team.battles[startStage],initialRecovery);
 for(let i=startStage;i<team.battles.length;i++){
  const b=team.battles[i],actions=[],recovered=[];
  for(const o of b.rows){
   const choices=o.options.flatMap(x=>{const p=state.get(x.id);if(!p)return [];
    const hits=(x.hits?.length?x.hits:[x.move]).filter(h=>h&&h.type>=1&&p.pp.has(h.id));return hits.map(h=>({x,p,h,damage:p.max===null?null:Math.ceil(p.max*damagePercent/100),remaining:p.pp.get(h.id)}))
   });
   const viable=choices.filter(c=>!statusBlocked(c.p.status)&&c.p.hp!==null&&c.damage!==null&&c.p.hp>c.damage&&c.remaining!==null&&c.remaining>=uses).sort((a,b)=>b.h.type-a.h.type||a.x.incoming-b.x.incoming||(b.p.hp-b.damage)/b.p.max-(a.p.hp-a.damage)/a.p.max||b.remaining-a.remaining||a.p.id.localeCompare(b.p.id)||a.h.id-b.h.id);
   const c=viable[0];if(!c){const reason=!choices.length?'No known neutral-or-better move on this team':choices.some(x=>x.p.hp===null||x.damage===null||x.remaining===null)?'HP or PP reference missing':choices.some(x=>statusBlocked(x.p.status))?'Known status condition or insufficient modeled HP/PP; review recovery':'No counter with sufficient modeled HP and PP';const row={battle:b.name,opponent:o.name,reason};blocked.push(row);actions.push({...row,blocked:true});break}
   const before=c.p.hp;c.p.hp-=c.damage;c.p.pp.set(c.h.id,c.remaining-uses);
   actions.push({opponent:o.name,id:c.p.id,name:c.p.name,move:c.h.name,moveId:c.h.id,type:c.h.type,before,after:c.p.hp,ppBefore:c.remaining,ppAfter:c.remaining-uses,alternate:c.p.id!==o.options[0]?.id||c.h.id!==o.options[0]?.move?.id,blocked:false});
  }
  if(i+1<team.battles.length&&!actions.some(x=>x.blocked)){
   for(const p of state.values()){
    if(recovery==='full'){p.hp=p.max;p.pp=new Map(p.maxPP);const statusBefore=p.status;if(fullStatusRecovery===true){if(statusBlocked(p.status))statusCures++;p.status='clear'}recovered.push({id:p.id,name:p.name,kind:'Full recovery',statusBefore,statusAfter:p.status});continue}
    if(recovery!=='items'||hpItems!==null||p.hp===null||p.max===null)continue;
    if(p.hp===0&&revivePercent!==null&&reviveStock!==null&&revives<reviveStock){p.hp=Math.max(1,Math.floor(p.max*revivePercent/100));revives++;recovered.push({id:p.id,name:p.name,kind:'Revival',count:1})}
    if(p.hp>0&&p.hp<p.max&&healAmount!==null&&healStock!==null){const n=Math.min(healStock-heals,Math.ceil((p.max-p.hp)/healAmount));if(n>0){p.hp=Math.min(p.max,p.hp+n*healAmount);heals+=n;recovered.push({id:p.id,name:p.name,kind:'Healing',count:n})}}
   }
   if(recovery==='items'&&hpItems!==null)restoreHP(team.battles[i+1],recovered);
   // Finite mixed inventory, only between completed battles. Demand is a conservative greedy heuristic.
   if(recovery==='items'&&inventory.some(x=>x.remaining>0)){
    const demand=new Map();for(const o of team.battles[i+1].rows){
     const hits=o.options.flatMap(x=>{const p=state.get(x.id);return p&&!statusBlocked(p.status)&&p.hp!==null&&p.max!==null&&p.hp>Math.ceil(p.max*damagePercent/100)?(x.hits?.length?x.hits:[x.move]).filter(h=>h&&h.type>=1&&p.pp.has(h.id)).map(h=>({p,h})):[]});
     const seen=new Set();for(const [j,{p,h}] of hits.entries()){const k=JSON.stringify([p.id,h.id]);if(seen.has(k))continue;seen.add(k);const row=demand.get(k)||{p,h,primary:0,alternate:0};if(j===0)row.primary+=uses;else row.alternate+=uses;demand.set(k,row)}
    }
    ppItems+=leagueRestorePP(state,demand,inventory,recovered);
   }
  }
  stages.push({id:b.id,name:b.name,actions,recovered,end:[...state.values()].map(p=>({id:p.id,name:p.name,hp:p.hp,pp:[...p.pp],status:p.status}))});
  // A blocked opponent prevents a completed battle. Do not grant hypothetical recovery or simulate later wins.
  if(actions.some(x=>x.blocked)){stages[stages.length-1].incomplete=true;break}
 }
 return {stages,blocked,initialRecovery,unknownStatuses,statusItems,statusCures,heals,revives,hpInventory:hpItems?.map(x=>({...x}))??null,ppItems,ppRemaining:ppInventory===null?(ppStock===null?null:ppStock-ppItems):inventory.reduce((n,x)=>n+x.remaining,0),ppInventory:inventory.map(x=>({...x})),complete:blocked.length===0&&stages.length===team.battles.length-startStage,alternates:stages.reduce((n,s)=>n+s.actions.filter(x=>x.alternate).length,0),notice:'Greedy scenario within the same team, using actual imported known moves and entered HP/PP or base references. Each matchup consumes fixed estimated HP and PP. Zero HP is never assigned; only explicitly entered stock and recovery effects are available between completed battles. Mixed HP healing, revival and PP items use confirmed effects and finite stock. HP recovery targets modeled next-stage demand; healing cannot revive. Mixed HP replaces legacy heal/revive counts. Recovery prioritizes useful next-stage PP, not guaranteed optimal allocation. Unknown capacities are not restored. Base PP is a reference unless maximum PP is entered. Known major status conditions conservatively block assignments until explicitly cured; unknown status is allowed only as a scenario assumption. No new status is inferred, no speed/damage/status mechanics or in-battle healing simulated. Explicit initial recovery applies mixed HP/status items only; no initial PP recovery. No actual damage or win prediction. A blocked opponent ends the scenario; no later battle is treated as won.'};
}
// Lock identities, not predicted health or stale exported moves. A restart requires a new explicit lock.
function leagueRosterLock(attempt,team,existing=null){
 if(!attempt||typeof attempt.signature!=='string'||!Number.isInteger(attempt.restarts)||attempt.restarts<0)throw Error('Invalid league attempt');
 const validate=ids=>Array.isArray(ids)&&ids.length>=1&&ids.length<=6&&ids.every(x=>typeof x==='string'&&x.length>0&&x.length<=200)&&new Set(ids).size===ids.length;
 if(existing!==null){
  if(existing.signature!==attempt.signature||existing.restarts!==attempt.restarts||!validate(existing.ids))throw Error('Stale or invalid roster lock; reset or review the attempt');
  return {signature:existing.signature,restarts:existing.restarts,ids:[...existing.ids],partyOnly:existing.partyOnly===true};
 }
 const ids=team?.members?.map(x=>x.id);
 if(!validate(ids)||attempt.complete)throw Error('Choose an eligible team for an unfinished attempt');
 return {signature:attempt.signature,restarts:attempt.restarts,ids,partyOnly:team.partyOnly===true};
}
// Manual observations, never a copy of simulated end-of-battle state.
function leagueCheckpoint(attempt,lock,context,values){
 const valid=leagueRosterLock(attempt,null,lock);
 if(!Array.isArray(attempt.won)||attempt.won.length>8||!Array.isArray(context?.members)||context.members.length!==valid.ids.length)throw Error('Invalid checkpoint context');
 const members=context.members.map((p,i)=>{
  if(p.id!==valid.ids[i]||!Number.isInteger(p.level)||p.level<1||p.level>100||!Array.isArray(p.moves)||p.moves.length>4||new Set(p.moves.map(m=>m.id)).size!==p.moves.length)throw Error('Locked roster or moves changed');
  if(p.maxHP!==null&&(!Number.isInteger(p.maxHP)||p.maxHP<1||p.maxHP>9999))throw Error('Invalid HP reference');
  return {id:p.id,level:p.level,species:p.species??null,form:p.form??null,maxHP:p.maxHP,moves:p.moves.map(m=>{if(!Number.isInteger(m.id)||m.base!==null&&(!Number.isInteger(m.base)||m.base<1||m.base>64))throw Error('Invalid move reference');return {id:m.id,base:m.base}})};
 });
 const ppDefs=context.mixedPP?leaguePPInventory((context.ppItems||[]).map(x=>({...x,stock:0}))):[],hpDefs=context.mixedHP?leagueHPInventory((context.hpItems||[]).map(x=>({...x,stock:0}))):[];
 if(ppDefs.some(p=>hpDefs.some(h=>h.name.toLowerCase()===p.name.toLowerCase())))throw Error('Duplicate recovery item across inventories');
 const identity=JSON.stringify({members,partyOnly:valid.partyOnly,mixedPP:context.mixedPP===true,mixedHP:context.mixedHP===true,pp:ppDefs,hp:hpDefs});
 const count=(x,max,min=0)=>{if(x==null)return null;if(!Number.isInteger(x)||x<min||x>max)throw Error('Invalid checkpoint resource count');return x};
 const hp={},pp={},maximumPP={},status={},supplies={},ppStock=[],hpStock=[];
 for(const p of members){
  hp[p.id]=count(values.hp?.[p.id],p.maxHP??9999);
  const v=values.status?.[p.id]??'unknown';if(!leagueStatuses.includes(v))throw Error('Invalid checkpoint status');status[p.id]=v;
  for(const m of p.moves){const key=JSON.stringify([p.id,m.id]),max=count(values.maximumPP?.[key],64,1);if(max!==null&&m.base!==null&&max<m.base)throw Error('Maximum PP below base');maximumPP[key]=max;pp[key]=count(values.pp?.[key],max??64)}
 }
 for(let i=0;i<4;i++)supplies['s'+i]=count(values.supplies?.['s'+i],9999);
 for(const x of ppDefs)ppStock.push({name:x.name,stock:count((values.ppStock||[]).find(y=>y.name===x.name)?.stock,9999)});
 for(const x of hpDefs)hpStock.push({name:x.name,stock:count((values.hpStock||[]).find(y=>y.name===x.name)?.stock,9999)});
 const recordedAt=values.recordedAt;if(typeof recordedAt!=='string'||!Number.isFinite(Date.parse(recordedAt)))throw Error('Invalid checkpoint observation date');
 return {version:1,signature:attempt.signature,restarts:attempt.restarts,won:[...attempt.won],identity,recordedAt,hp,pp,maximumPP,status,supplies,ppStock,hpStock};
}
function leagueCheckpointRestore(attempt,lock,context,snapshot){
 if(!snapshot||snapshot.version!==1||snapshot.signature!==attempt.signature||snapshot.restarts!==attempt.restarts||JSON.stringify(snapshot.won)!==JSON.stringify(attempt.won))throw Error('Checkpoint belongs to a different battle stage or attempt');
 const checked=leagueCheckpoint(attempt,lock,context,snapshot);
 if(checked.identity!==snapshot.identity)throw Error('Checkpoint roster, move references or item definitions changed');
 return checked;
}
function leagueCheckpointHistory(history,snapshot){
 if(!Array.isArray(history)||history.length>24||!snapshot||snapshot.version!==1)throw Error('Invalid checkpoint history');
 const same=x=>x?.signature===snapshot.signature&&x.restarts===snapshot.restarts&&JSON.stringify(x.won)===JSON.stringify(snapshot.won);
 return [...history.filter(x=>!same(x)),snapshot].slice(-24);
}
function leagueStarterScope(stages,starter=''){
 const variants=stages.filter(x=>x.trainer?.teamVariants?.length);
 if(!variants.length)return null;
 if(starter&&!variants.every(x=>x.trainer.teamVariants.some(v=>v.starter===starter)))throw Error('Starter not represented in all starter-dependent league stages');
 return starter||'unknown';
}
function leagueContextKey(region,segment,stages,starter=''){const scope=leagueStarterScope(stages,starter);return region+':'+segment+(scope===null?'':':starter='+scope)}

function leagueAttempt(stages,record=null,event=null,starter=''){
 const ids=stages.map(x=>x.id);if(!ids.length||new Set(ids).size!==ids.length)throw Error('Invalid league sequence');
 const scope=leagueStarterScope(stages,starter),signature=JSON.stringify(scope===null?ids:{ids,starter:scope}),r=record?.signature===signature&&Array.isArray(record.won)&&record.won.length<=ids.length&&record.won.every((x,i)=>x===ids[i])&&Number.isInteger(record.restarts)&&record.restarts>=0?record:{signature,won:[],restarts:0};
 if(!event)return {...r,complete:r.won.length===ids.length,next:ids[r.won.length]||null};
 if(event==='restart')return {signature,won:[],restarts:r.restarts+1,complete:false,next:ids[0]};
 if(event!==ids[r.won.length])throw Error('Record only the next battle in the chosen sequence');
 const won=[...r.won,event];return {...r,won,complete:won.length===ids.length,next:ids[won.length]||null};
}
// Existing single-roster estimates cannot describe sequential phases or simultaneous opponents.
function specialTrainerFormat(trainer){
 if(String(trainer?.battleStageId||'').startsWith('rematch:'))return null;
 if(trainer?.battlePhases!=null&&(!Array.isArray(trainer.battlePhases)||trainer.battlePhases.length))return 'Multi-phase battle — ordinary roster recommendations unavailable';
 if(trainer?.partnerTeam!=null&&(!Array.isArray(trainer.partnerTeam)||trainer.partnerTeam.length)||trainer?.battleGroup)return 'Grouped or partner battle — ordinary roster recommendations unavailable';
 return null;
}
function trainerPreparation(trainer,starter,slots,species,moves){
 const base=coverage(slots,species,moves),raw=trainer.teamVariants??[],variants=list(raw),source=list(trainer.team);
 const special=specialTrainerFormat(trainer);if(special)return {rows:[],requiresStarter:false,rosterIssue:special,specialFormat:true,known:0,unknown:0,teamSize:base.members.length};
 const record=x=>x&&typeof x==='object'&&!Array.isArray(x),named=x=>typeof x==='string'&&x.trim().length>0;
 const validTeam=x=>Array.isArray(x)&&x.length<=6&&Array.from(x).every(record);
 const validSummary=x=>Array.isArray(x)&&Array.from(x).every(n=>n==null||typeof n==='string');
 const malformed=!Array.isArray(raw)||Array.from(variants).some(v=>!record(v)||!named(v.starter));
 const matches=malformed?[]:variants.filter(v=>v.starter===starter),chosen=matches.length===1?matches[0]:null;
 if(variants.length&&starter&&!malformed&&!matches.length)throw Error('Unknown starter variant');
 let reason=trainer.stageUnresolved===true&&!String(trainer.battleStageId||'').startsWith('rematch:')?'Source battle stage unresolved':malformed?'Malformed starter variant reference':matches.length>1?'Ambiguous starter variant':null;
 let team=validTeam(source)?source:[];
 if(!reason&&!validTeam(trainer.team))reason='Malformed source roster';
 if(!reason&&variants.length&&!chosen)reason='Choose exact starter variant';
 if(!reason&&chosen){
  if(chosen.team!=null){
   if(!validTeam(chosen.team))reason='Malformed detailed starter roster';
   else if(chosen.species!=null&&(!validSummary(chosen.species)||chosen.species.length!==chosen.team.length||chosen.team.some((t,i)=>(t.species??null)!==(chosen.species[i]??null))))reason='Conflicting starter rosters';
   else team=chosen.team;
  }else if(!validSummary(chosen.species)||chosen.species.length!==source.length)reason='Starter summary does not match listed slots';
  else team=source.map((t,i)=>({species:chosen.species[i],level:t.level}));
 }
 // Never expose species, levels or type recommendations from an unresolved battle context.
 if(reason)team=Array.from({length:Math.max(1,Math.min(6,team.length))},()=>({species:null,level:null}));
 const rows=team.map(t=>{
  const name=typeof t.species==='string'&&t.species.trim()?t.species:null,matches=name?species.filter(p=>norm(p.name)===norm(name)):[];
  const p=matches.length===1?matches[0]:null,types=list(p?.types),valid=types.length>0&&types.length<=2&&types.every(x=>D.types.includes(x));
  const level=Number.isInteger(t.level)&&t.level>0&&t.level<=100?t.level:null;
  if(!valid)return {name:name||null,level,status:reason||(!name?'Opponent species unresolved':matches.length>1?'Ambiguous species name':!p?'Species missing from local export':'Type data unavailable'),members:[]};
  const members=base.members.map(m=>{
   const hit=m.attackTypes.length?Math.max(...m.attackTypes.map(x=>D.match(x,types))):null;
   const incoming=m.types.length?Math.max(...types.map(x=>D.match(x,m.types))):null;
   return {slot:m.slot,name:m.name,bestHit:hit,incoming};
  });
  return {name:p.name,speciesId:p.id,level,types,status:'Reference type matchup',members,superEffective:members.filter(x=>x.bestHit>1).map(x=>x.slot),neutralOrBetter:members.filter(x=>x.bestHit>=1).map(x=>x.slot)};
 });
 return {rows,requiresStarter:variants.length>0&&!chosen,rosterIssue:reason,known:rows.filter(r=>r.status==='Reference type matchup').length,unknown:rows.filter(r=>r.status!=='Reference type matchup').length,teamSize:base.members.length};
}
return {specialTrainerFormat,leagueStarterScope,leagueContextKey,storyBattleScope,doublesDamageReference,battleRulesRevision,battleRules,battleDiscrepancyPatterns,battleControlPlan,battleReplayAudit,battleEvidenceReplay,battleEvidenceContext,battleEvidenceReview,battleEvidenceGroups,battleHPObservation,leagueAfterAttack,leagueMultiHitScenario,leagueSetupMoves,leagueSetupScenario,battleStageMultiplier,leagueDamageScenario,abilityOffense,abilityDefense,leagueAbilityReview,leagueHeldReview,leagueCheckpoint,leagueCheckpointRestore,leagueCheckpointHistory,leagueStatuses,leagueCures,leagueHPInventory,leaguePPInventory,leagueRosterLock,leagueResourceRoute,leagueHPBudget,leaguePPBudget,leagueStages,leagueTeam,leagueAttempt,suggestCounterTeam,suggestOwnedCounterTeam,ownedTrainerCounters,ownedPartySwaps,search,coverage,opponentCoverage,teammateCandidates,trainerPreparation};
})(typeof module!=='undefined'&&module.exports?require('./v5-dex-detail.js'):V5DexDetail);
if(typeof module!=='undefined'&&module.exports)module.exports=V5TeamTools;
