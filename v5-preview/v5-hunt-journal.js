/* Manual, character-local hunt records. No game input or network integration. */
(function(root){
'use strict';
const methods=Object.freeze({
  single:{label:'Single encounter',size:1}, horde3:{label:'Horde (3 Pokémon)',size:3},
  horde5:{label:'Horde (5 Pokémon)',size:5}, fishing:{label:'Fishing',size:1},
  surf:{label:'Surf',size:1}, lure:{label:'Lure',size:1}, swarm:{label:'Swarm',size:1},
  alpha:{label:'Alpha',size:1}, egg:{label:'Egg hatch (no battle)',size:1}, other:{label:'Other',size:1}
});
const outcomes=Object.freeze({none:'No shiny outcome recorded',caught:'Caught',fled:'Fled / escaped',fainted:'Fainted',hatched:'Hatched (not caught)'});
const storageKey='mmo-companion-v5-hunt-journal:';
const initial=()=>({version:1,active:null,history:[]});
function requiredText(raw,label,max){
  const value=typeof raw==='string'?raw.trim():'';
  if(!value||value.length>max)throw Error(label+' must be 1–'+max+' characters.');
  return value;
}
function quantity(raw){
  const value=typeof raw==='number'?raw:/^[0-9]+$/.test(raw||'')?Number(raw):NaN;
  if(!Number.isSafeInteger(value)||value<1||value>100000)throw Error('Enter a whole number from 1 to 100,000.');
  return value;
}
function active(journal){
  if(!journal.active)throw Error('Start or resume a hunt first.');
  return journal.active;
}
function start(journal,fields,at){
  if(journal.active)throw Error('Finish or archive the active hunt first.');
  if(!Object.hasOwn(methods,fields.method))throw Error('Choose an encounter method.');
  return {...journal,active:{species:requiredText(fields.species,'Target Pokémon',80),
    area:requiredText(fields.area,'Area',120),method:fields.method,startedAt:at,entries:[]}};
}
function log(journal,fields,at){
  const hunt=active(journal);
  if(!Object.hasOwn(outcomes,fields.outcome))throw Error('Choose a shiny outcome.');
  const isEgg=hunt.method==='egg', count=quantity(fields.quantity);
  if(fields.outcome!=='none'&&(isEgg?fields.outcome!=='hatched':fields.outcome==='hatched'))throw Error('This outcome does not match the hunt method.');
  const entry={at,battles:isEgg?0:count,encounters:count*methods[hunt.method].size,outcome:fields.outcome};
  if(fields.targetCount!==undefined&&fields.targetCount!==null&&fields.targetCount!==''){
    const k=typeof fields.targetCount==='number'?fields.targetCount:/^[0-5]$/.test(fields.targetCount)?Number(fields.targetCount):NaN;
    if(!Number.isInteger(k)||k<0||k>methods[hunt.method].size)throw Error('Target count must fit one encounter.');
    entry.targetCount=k;
  }
  return {...journal,active:{...hunt,entries:[...hunt.entries,entry]}};
}
function undo(journal){
  const hunt=active(journal);
  if(!hunt.entries.length)throw Error('There is no entry to undo.');
  return {...journal,active:{...hunt,entries:hunt.entries.slice(0,-1)}};
}
// Optional manual timer. Never infer elapsed activity from hunt creation or historical entries.
function clockState(hunt){return hunt.clock||{elapsedMs:0,runningSince:null};}
function validClock(c){return c&&Number.isSafeInteger(c.elapsedMs)&&c.elapsedMs>=0&&(c.runningSince===null||Number.isSafeInteger(c.runningSince)&&c.runningSince>=0);}
function checkedTime(at){if(!Number.isSafeInteger(at)||at<0)throw Error('Invalid clock time.');return at;}
function activeTime(hunt,at){
 const c=clockState(hunt);checkedTime(at);
 const elapsed=c.elapsedMs+(c.runningSince===null?0:Math.max(0,at-c.runningSince));
 if(!Number.isSafeInteger(elapsed))throw Error('Invalid accumulated time.');
 return elapsed;
}
function startClock(journal,at){
 const hunt=active(journal),c=clockState(hunt);checkedTime(at);
 if(c.runningSince!==null)throw Error('Hunting timer is already running.');
 return {...journal,active:{...hunt,clock:{elapsedMs:c.elapsedMs,runningSince:at}}};
}
function pausedHunt(hunt,at){
 const c=clockState(hunt);if(c.runningSince===null)return hunt;
 return {...hunt,clock:{elapsedMs:activeTime(hunt,at),runningSince:null}};
}
function pauseClock(journal,at){
 const hunt=active(journal);checkedTime(at);
 if(clockState(hunt).runningSince===null)throw Error('Hunting timer is not running.');
 return {...journal,active:pausedHunt(hunt,at)};
}
function finish(journal,status,at){
  const hunt=active(journal);
  if(status!=='completed'&&status!=='archived')throw Error('Choose whether to finish or archive the hunt.');
  return {...journal,active:null,history:[{...pausedHunt(hunt,at),status,endedAt:at},...journal.history]};
}
function resume(journal,index){
  if(journal.active)throw Error('Finish or archive the active hunt first.');
  if(!Number.isSafeInteger(index)||!journal.history[index])throw Error('That hunt is no longer in history.');
  const {status,endedAt,...hunt}=journal.history[index];
  return {...journal,active:hunt,history:journal.history.filter((_,i)=>i!==index)};
}
function remove(journal,index){
  if(!Number.isSafeInteger(index)||!journal.history[index])throw Error('That hunt is no longer in history.');
  return {...journal,history:journal.history.filter((_,i)=>i!==index)};
}
function entryTotals(hunt,{battles=true,targets=true}={}){
 const n=battles?{battles:0,encounters:0,caught:0,fled:0,fainted:0,hatched:0}:null;
 const t=targets?{counts:Array(6).fill(0),unknown:0,known:0,targets:0}:null;
 for(const row of hunt.entries){
  if(n){
   n.battles+=row.battles;
   n.encounters+=row.encounters;
   if(row.outcome!=='none')n[row.outcome]++;
  }
  if(t){
   const attempts=hunt.method==='egg'?row.encounters:row.battles;
   // Unknown historical and quick-count entries are not evidence of zero targets.
   if(!Object.hasOwn(row,'targetCount'))t.unknown+=attempts;
   else{t.counts[row.targetCount]+=attempts;t.known+=attempts;t.targets+=attempts*row.targetCount;}
  }
 }
 return {battles:n,targets:t};
}
function totals(hunt){return entryTotals(hunt,{targets:false}).battles;}
function targetTotals(hunt){return entryTotals(hunt,{battles:false}).targets;}
function quickTargetCounts(method){
 if(!Object.hasOwn(methods,method))throw Error('Choose an encounter method.');
 return [1,3,5].filter(k=>k<=methods[method].size);
}
// A complete paused sample still needs user confirmation of timing coverage and eligibility.
function comparisonSample(hunt){
 const t=targetTotals(hunt),c=clockState(hunt);
 if(!['single','horde3','horde5'].includes(hunt.method))return {ok:false,why:'This journal method is not supported for comparison.'};
 if(c.runningSince!==null)return {ok:false,why:'Pause the hunting timer first.'};
 if(!t.known||t.unknown)return {ok:false,why:'Every recorded encounter needs a known target count.'};
 const seconds=c.elapsedMs/1000,average=seconds/t.known;
 if(t.known>10000000||!Number.isFinite(average)||average<0.1||average>86400)return {ok:false,why:'A valid measured duration for these encounters is required.'};
 return {ok:true,counts:t.counts,attempts:t.known,elapsedSeconds:seconds,method:hunt.method==='single'?'single':'other'};
}
const matchText=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
// Free-text journal names must resolve uniquely; never guess a form or partial name.
function exactSpecies(name,records){
 const key=matchText(name);if(!key)return null;
 const hits=Array.from(records).filter(x=>x&&matchText(x.name)===key);
 return hits.length===1?hits[0]:null;
}
function comparisonCandidates(journal,species,groups){
 const hunts=[...(journal.active?[{key:'active',hunt:journal.active}]:[]),...journal.history.map((hunt,i)=>({key:String(i),hunt}))];
 return hunts.flatMap(({key,hunt})=>{
  if(matchText(hunt.species)!==matchText(species))return [];
  const matches=groups.filter(g=>[g.region+' · '+g.area,g.region+', '+g.area].some(s=>matchText(s)===matchText(hunt.area)));
  if(matches.length!==1)return [];
  return [{key,areaKey:matches[0].key,area:hunt.area,startedAt:hunt.startedAt,active:key==='active',...comparisonSample(hunt)}];
 });
}
// Read-only lifetime projection of this character's retained manual journal.
function profileSummary(journal,now){
 checkedTime(now);
 const hunts=[...journal.history,...(journal.active?[journal.active]:[])];
 const empty=()=>({hunts:0,battles:0,encounters:0,targets:0,known:0,unknown:0,caught:0,fled:0,fainted:0,hatched:0,timedHunts:0,measuredMs:0});
 const total=empty(),byMethod=new Map(),bySpecies=new Map();
 const battleFields=['battles','encounters','caught','fled','fainted','hatched'],targetFields=['targets','known','unknown'];
 for(const h of hunts){
  // Calculate once; each rollup gets the same totals and measured time.
  const {battles,targets}=entryTotals(h),measured=h.clock?activeTime(h,now):null;
  if(!byMethod.has(h.method))byMethod.set(h.method,empty());
  const key=matchText(h.species);
  if(!bySpecies.has(key))bySpecies.set(key,{species:h.species,...empty()});
  for(const bucket of [total,byMethod.get(h.method),bySpecies.get(key)]){
   bucket.hunts++;
   for(const k of battleFields)bucket[k]+=battles[k];
   for(const k of targetFields)bucket[k]+=targets[k];
   if(measured!==null){bucket.timedHunts++;bucket.measuredMs+=measured;}
  }
 }
 return {...total,active:journal.active?1:0,finished:journal.history.filter(h=>h.status==='completed').length,archived:journal.history.filter(h=>h.status==='archived').length,
  byMethod:[...byMethod].map(([method,summary])=>({method,...summary})).sort((a,b)=>b.encounters-a.encounters||a.method.localeCompare(b.method)),
  bySpecies:[...bySpecies.values()].sort((a,b)=>b.encounters-a.encounters||a.species.localeCompare(b.species))};
}
function validHunt(h){
  return h&&typeof h.species==='string'&&typeof h.area==='string'&&Object.hasOwn(methods,h.method)
    &&Number.isFinite(h.startedAt)&&(!Object.hasOwn(h,'clock')||validClock(h.clock))&&Array.isArray(h.entries)&&h.entries.every(row=>{
      if(!row||!Number.isFinite(row.at)||!Number.isSafeInteger(row.battles)||!Number.isSafeInteger(row.encounters)
        ||row.encounters<1||!Object.hasOwn(outcomes,row.outcome))return false;
      if(Object.hasOwn(row,'targetCount')&&(!Number.isInteger(row.targetCount)||row.targetCount<0||row.targetCount>methods[h.method].size))return false;
      if(h.method==='egg')return row.battles===0&&row.encounters<=100000&&['none','hatched'].includes(row.outcome);
      return row.battles>=1&&row.battles<=100000&&row.encounters===row.battles*methods[h.method].size&&row.outcome!=='hatched';
    });
}
function load(storage,profile){
  const raw=storage.getItem(storageKey+profile);
  if(raw===null)return initial();
  const j=JSON.parse(raw);
  if(!j||j.version!==1||!(j.active===null||validHunt(j.active))||!Array.isArray(j.history)
    ||!j.history.every(h=>validHunt(h)&&clockState(h).runningSince===null&&Number.isFinite(h.endedAt)&&['completed','archived'].includes(h.status)))throw Error('Saved journal is unreadable.');
  return j;
}
function save(storage,profile,journal){storage.setItem(storageKey+profile,JSON.stringify(journal));}
const api={methods,outcomes,initial,start,log,undo,finish,resume,remove,totals,entryTotals,quickTargetCounts,targetTotals,clockState,activeTime,startClock,pauseClock,comparisonSample,comparisonCandidates,exactSpecies,profileSummary,load,save};
if(typeof module==='object'&&module.exports)module.exports=api;else root.V5HuntJournal=api;
})(globalThis);
