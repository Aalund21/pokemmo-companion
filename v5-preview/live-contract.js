/* Bounded live-only wire protocol; shared client/server validation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.LiveReaderContract=api})(globalThis,function(){
'use strict';
const ROOT='/api/reader/live/v1/',MAX_AGE=10000,FUTURE=2000,MIN_INTERVAL=1000;
const SCENES=new Set(['unknown','exploration','battle','dialogue','details']);
const TYPES=new Set(['area','battle','item-reward','capture','progression','environment','party']);
const keys=(x,names)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).length===names.length&&names.every(k=>Object.hasOwn(x,k));
const statNames={hp:'hp',attack:'atk',defense:'def',specialAttack:'spa',specialDefense:'spd',speed:'spe'};
const statKeys=Object.values(statNames),validLevel=n=>Number.isInteger(n)&&n>=1&&n<=100;
const age=(timestamp,now)=>{
 if(typeof timestamp!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(timestamp))return false;
 const t=Date.parse(timestamp);return Number.isFinite(t)&&new Date(t).toISOString()===timestamp&&now-t<=MAX_AGE&&t-now<=FUTURE;
};
function create(catalog){
 const areas=new Set(catalog.areas.map(a=>a.id)),species=new Set(catalog.species),items=new Set(catalog.items),people=new Set(catalog.people);
 const bounded=(x,allowed,max)=>Array.isArray(x)&&x.length<=max&&x.every(v=>typeof v==='string'&&allowed.has(v))&&new Set(x).size===x.length;
 const pick=(x,allowed,max)=>[...new Set(Array.isArray(x)?x.filter(v=>typeof v==='string'&&allowed.has(v)):[])].slice(0,max);
 const statSet=(x,max,total)=>keys(x,statKeys)&&statKeys.every(k=>Number.isInteger(x[k])&&x[k]>=0&&x[k]<=max)&&statKeys.reduce((t,k)=>t+x[k],0)<=total;
 function valid(packet,now=Date.now()){
  if(!keys(packet,['schemaVersion','source','sequence','capturedAt','areaId','areaEvidence','scene','species','items','people','events','levels','caughtSpecies','stats'])||packet.schemaVersion!==3||packet.source!=='desktop-selected-window-ocr'||!Number.isSafeInteger(packet.sequence)||packet.sequence<1||!age(packet.capturedAt,now))return false;
  if(!((packet.areaId===null&&packet.areaEvidence===null)||(areas.has(packet.areaId)&&['explicit-location-label','standalone-area-name'].includes(packet.areaEvidence)))||!SCENES.has(packet.scene)||!bounded(packet.species,species,8)||!bounded(packet.items,items,12)||!bounded(packet.people,people,8)||!bounded(packet.events,TYPES,7))return false;
  if(!Array.isArray(packet.levels)||packet.levels.length>8||!packet.levels.every(x=>keys(x,['species','level'])&&packet.species.includes(x.species)&&validLevel(x.level))||new Set(packet.levels.map(x=>x.species)).size!==packet.levels.length)return false;
  if(packet.caughtSpecies!==null&&(!packet.species.includes(packet.caughtSpecies)||!packet.events.includes('capture')))return false;
  const s=packet.stats;
  if(s!==null&&(!keys(s,['species','level','iv','ev'])||!packet.species.includes(s.species)||!validLevel(s.level)||packet.scene!=='details'||!packet.levels.some(l=>l.species===s.species&&l.level===s.level)||(s.iv===null&&s.ev===null)||(s.iv!==null&&!statSet(s.iv,31,186))||(s.ev!==null&&!statSet(s.ev,252,510))))return false;
  // Unknown/empty snapshots intentionally clear a stale display; cannot be
  // smuggled as an automatic guide completion, coordinates, or raw strings.
  return packet.scene!=='unknown'||(packet.areaId===null&&packet.species.length===0&&packet.items.length===0&&packet.people.length===0&&packet.events.length===0&&packet.levels.length===0&&packet.caughtSpecies===null&&packet.stats===null);
 }
 function fromResult(r,{sequence,capturedAt},now=Date.now()){
  if(!r||r.blocked||!age(capturedAt,now))return null;
  const areaId=areas.has(r.area?.id)?r.area.id:null,areaEvidence=areaId?(r.areaStatus==='Explicit location-label candidate'?'explicit-location-label':'standalone-area-name'):null;
  const caughtSpecies=r.capture?.evidence==='explicit-catch-message'&&r.capture.confidence>=75&&species.has(r.capture.species)?r.capture.species:null;
  let stats=null;
  if(Array.isArray(r.stats)&&r.stats.length>=1&&r.stats.length<=2){
   const first=r.stats[0],candidate=first&&{species:first.species,level:first.level,iv:null,ev:null};
   if(candidate&&r.stats.every(s=>{
    if(!s||s.species!==candidate.species||s.level!==candidate.level||s.evidence!=='explicit-summary-six-stat-values'||!Number.isFinite(s.confidence)||s.confidence<75||s.confidence>100||!species.has(s.species)||!validLevel(s.level)||!['iv','ev'].includes(s.kind)||candidate[s.kind]!==null)return false;
    const value=s.values,mapped=keys(value,Object.keys(statNames))?Object.fromEntries(Object.entries(statNames).map(([k,v])=>[v,value[k]])):null;
    if(!statSet(mapped,s.kind==='iv'?31:252,s.kind==='iv'?186:510))return false;
    candidate[s.kind]=mapped;return true;
   }))stats=candidate;
  }
  const visibleSpecies=pick([...(stats?[stats.species]:[]),...(caughtSpecies?[caughtSpecies]:[]),...(Array.isArray(r.species)?r.species:[])],species,8);
  const bySpecies=new Map();
  for(const line of Array.isArray(r.levelCandidates)?r.levelCandidates:[]){
   if(typeof line!=='string')continue;
   const m=/^(.+) Lv\. (\d{1,3})$/.exec(line);if(!m||!visibleSpecies.includes(m[1])||!validLevel(+m[2]))continue;
   const prev=bySpecies.get(m[1]);bySpecies.set(m[1],prev===undefined||prev===+m[2]?+m[2]:null);
  }
  if(stats){const prev=bySpecies.get(stats.species);if(prev!==undefined&&prev!==stats.level)stats=null;else bySpecies.set(stats.species,stats.level)}
  const levels=[...bySpecies].filter(([,v])=>validLevel(v)).map(([species,level])=>({species,level}));
  const eventMap={'Battle':'battle','Item / reward':'item-reward','Dialogue / progression':'progression','Encounter / environment':'environment','Party / stats':'party'};
  const events=pick([...(areaId?['area']:[]),...(caughtSpecies?['capture']:[]),...(Array.isArray(r.observations)?r.observations.map(o=>eventMap[o.kind]):[])],TYPES,7);
  const itemList=pick(r.items,items,12),personList=pick(r.people,people,8);
  const has=!!(areaId||visibleSpecies.length||itemList.length||personList.length||events.length);
  const scene=!has?'unknown':stats?'details':events.includes('battle')?'battle':events.includes('progression')?'dialogue':'exploration';
  const packet={schemaVersion:3,source:'desktop-selected-window-ocr',sequence,capturedAt,areaId,areaEvidence,scene,species:visibleSpecies,items:itemList,people:personList,events,levels,caughtSpecies,stats};
  return valid(packet,now)?packet:null;
 }
 return {valid,fromResult};
}
return {ROOT,MAX_AGE,FUTURE,MIN_INTERVAL,age,create};
});
