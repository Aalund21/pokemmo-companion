'use strict';
// Offline prerelease reference only. This module is not shipped by Docker
// or imported by live map, Guide, profile or encounter code.
const Regions=require('../../beta-region-identity.cjs');
const raw=require('./story-catalog.json');
const exact=(obj,keys,label)=>{
 if(!obj||typeof obj!=='object'||Array.isArray(obj))throw Error('Invalid '+label);
 for(const k of Object.keys(obj))if(!keys.includes(k))throw Error('Unexpected '+label+' field: '+k);
};
const must=(condition,message)=>{if(!condition)throw Error(message)};
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const areaPattern=/^unova2:([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const objectivePattern=/^(unova2:[a-z0-9]+(?:-[a-z0-9]+)*):objective:([a-z0-9]+(?:-[a-z0-9]+)*)$/;
const phrase=x=>typeof x==='string'&&x.trim().length>0&&x.length<=500;
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x);
const mainlineUrl=/^https:\/\/bulbapedia\.bulbagarden\.net\/wiki\/Walkthrough:Pok%C3%A9mon_Black_2_and_White_2\/Part_([1-9]|1[0-5])$/;
const ptsUrl=/^https:\/\/forums\.pokemmo\.com\//;
function validate(catalog){
 exact(catalog,['schemaVersion','region','releaseState','scope','sources','ptsMilestones','areas','links','steps'],'catalog');
 must(catalog.schemaVersion===1&&catalog.region==='unova2'&&catalog.releaseState==='prerelease'&&!Regions.liveRegionById(catalog.region),'Prelaunch only');
 must(phrase(catalog.scope),'Missing scope');
 const sources=catalog.sources;must(sources&&Object.getPrototypeOf(sources)===Object.prototype,'Invalid sources');
 for(const [id,source] of Object.entries(sources)){
  exact(source,['kind','url','indexedSource','reviewed','published'],'source');
  must(slug.test(id)&&date(source.reviewed),'Invalid source identity/date');
  if(source.kind==='mainline'){
   const m=mainlineUrl.exec(source.url);must(m&&id==='bw2-'+m[1]&&!source.indexedSource&&!source.published,'Invalid mainline source');
  }else must(source.kind==='pts'&&ptsUrl.test(source.url)&&date(source.published)&&(!source.indexedSource||ptsUrl.test(source.indexedSource)),'Invalid PTS source');
 }
 const sourceKind=(id,kind)=>Object.hasOwn(sources,id)&&sources[id].kind===kind;
 must(Array.isArray(catalog.ptsMilestones),'Invalid PTS milestones');
 const pts=new Set();
 for(const m of catalog.ptsMilestones){
  exact(m,['id','source','published','scope','evidence'],'milestone');
  must(slug.test(m.id)&&!pts.has(m.id)&&sourceKind(m.source,'pts')&&m.published===sources[m.source].published&&phrase(m.scope)&&m.evidence==='pts-feature-only','Invalid/duplicate PTS milestone');
  pts.add(m.id);
 }
 const candidate=(r)=>r.evidence==='mainline-candidate'&&sourceKind(r.source,'mainline');
 must(Array.isArray(catalog.areas)&&Array.isArray(catalog.links)&&Array.isArray(catalog.steps),'Invalid collections');
 const areas=new Map(),links=new Set(),steps=new Set(),badges=[];
 const kinds=new Set(['city','town','route','landmark','gym','interior','facility','bridge','cave','ship']);
 for(const a of catalog.areas){
  exact(a,['id','label','kind','source','evidence'],'area');
  const m=typeof a.id==='string'&&areaPattern.exec(a.id);
  must(m&&Regions.areaKey('unova2',m[1])===a.id&&!areas.has(a.id)&&phrase(a.label)&&kinds.has(a.kind)&&candidate(a),'Invalid/duplicate candidate area');
  areas.set(a.id,a);
 }
 const modes=new Set(['land','local','ferry','flight','rail','surf']);
 for(const l of catalog.links){
  exact(l,['from','to','mode','source','evidence','access'],'connection');
  const key=l.from+'>'+l.to;
  must(areas.has(l.from)&&areas.has(l.to)&&l.from!==l.to&&!links.has(key)&&modes.has(l.mode)&&candidate(l)&&l.access==='unverified-in-mmo','Invalid/duplicate connection');
  links.add(key);
 }
 const stepKinds=new Set(['interaction','battle','gym','travel','tournament-attempt','league-attempt','champion']);
 let prevPart=0,leagueIndex=-1,championIndex=-1;
 for(const [i,s] of catalog.steps.entries()){
  exact(s,['id','area','label','kind','source','evidence','badge','attemptGroup'],'story step');
  const match=typeof s.id==='string'&&objectivePattern.exec(s.id);
  must(match&&match[1]===s.area&&areas.has(s.area)&&!steps.has(s.id)&&phrase(s.label)&&stepKinds.has(s.kind)&&candidate(s),'Invalid/duplicate story step');
  must(Regions.objectiveKey('unova2',s.area.slice(7),match[2])===s.id,'Invalid objective key');
  const part=Number(s.source.slice(4));must(part>=prevPart,'Story chapter regression');prevPart=part;steps.add(s.id);
  if(s.kind==='gym'){
   must(Number.isInteger(s.badge)&&s.badge===badges.length+1&&areas.get(s.area).kind==='gym','Invalid gym order');
   badges.push(s.badge);
  }else must(!Object.hasOwn(s,'badge'),'Non-gym badge');
  if(s.kind==='league-attempt'||s.kind==='champion'){
   must(s.attemptGroup==='unova2:league-first-attempt'&&s.area==='unova2:pokemon-league','Invalid League attempt');
   if(s.kind==='league-attempt'){must(leagueIndex===-1,'Duplicate League');leagueIndex=i}
   else{must(championIndex===-1,'Duplicate champion');championIndex=i}
  }else must(!Object.hasOwn(s,'attemptGroup'),'Unexpected attempt group');
 }
 must(badges.length===8&&leagueIndex>=0&&championIndex===leagueIndex+1&&championIndex===catalog.steps.length-1,'Incomplete original storyline spine');
 return Object.freeze({areas:areas.size,links:links.size,steps:steps.size,badges:badges.length,ptsMilestones:pts.size,productionVerified:0});
}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o}
const counts=validate(raw);const catalog=freeze(raw);
module.exports=Object.freeze({catalog,counts,validate});
