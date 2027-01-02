/* Keep one normalized community reference per category. No raw provider payload is persisted. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5LatestWorldReports=api})(globalThis,function(){
'use strict';
const kinds=['alpha','swarm','pheno','rotation'],phenomenonTypes=['Dust','Grass','Shadow','Water'];
const trim=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
const publicSource='https://alpha.pokemmotools.org/';
const phenoMapId=s=>typeof s==='string'&&/^[A-Za-z0-9]{5,10}$/.test(s)?s:'';
function unknownLocation(area){return typeof area==='string'&&/^\(?unknown\)?$/i.test(area.trim())}
function alphapediaLocationUrl(report){
 const r=report||{},area=trim(r.area,120),region=trim(r.region,30),species=trim(r.species,80);
 if(r.privateObservation===true)return '';
 // Reuse verified public filters, not a Discord timestamp or an inferred exact spawn.
 if(r.kind==='alpha'||r.kind==='swarm'){
  if(!area||!species||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(region))return '';
  const result=new URL(r.kind==='alpha'?'alpha-list':'swarm-list',publicSource);
  result.search=new URLSearchParams({pokemon:species,region,...(unknownLocation(area)?{}:{location:area})}).toString();
  return result.href;
 }
 if(r.kind==='pheno'&&r.publicReport===true&&area&&phenomenonTypes.includes(r.phenomenonType)){
  const result=new URL('pheno-list',publicSource),map=phenoMapId(r.phenoMapId);
  result.search=new URLSearchParams({location:area,type:r.phenomenonType,...(map?{map}:{})}).toString();
  return result.href;
 }
 return '';
}
// Source-observed Alphapedia labels and exact existing canonical route IDs.
// No fuzzy matching, no widening to another region. Named submaps and
// compound places resolve only to their reviewed area-level approach.
const reportAreaAliases=Object.freeze({
 'kanto':Object.freeze({
  'pokemon mansion':['kanto:pokemon-mansion','Pokémon Mansion'],
  'pokemon tower':['kanto:pokemon-tower','Pokémon Tower'],
  'six island, outcast island':['kanto:outcast-island','Outcast Island'],
  'tanoby chambers':['kanto:tanoby-ruins','Tanoby Ruins']
 }),
 'johto':Object.freeze({'lighthouse':['johto:glitter-lighthouse','Glitter Lighthouse']}),
 'sinnoh':Object.freeze({
  'pokemon mansion':['sinnoh:pokemon-mansion','Pokémon Mansion'],
  "turnback cave, giratina's room":['sinnoh:turnback-cave','Turnback Cave']
 }),
 'unova':Object.freeze({
  'pinwheel forrest':['unova:pinwheel-forest','Pinwheel Forest'],
  'guidance chamber':['unova:mistralton-cave','Mistralton Cave','Guidance Chamber']
 })
});
const norm=s=>typeof s==='string'?s.normalize('NFKC').replace(/[‘’]/g,"'").trim().replace(/\s+/g,' ').toLowerCase():'';
// Ignore only documented access qualifiers, not floors, side rooms or vague names.
function accessBase(area){
 const name=norm(area);
 return name.replace(/\s+\((?:bike|bicycle|surf|rock smash|strength|cut|waterfall|rock climb|dive|flash) required\)$/,'');
}
function areaAlias(report){
 const region=norm(report?.region),name=accessBase(report?.area);
 const aliases=Object.hasOwn(reportAreaAliases,region)?reportAreaAliases[region]:null;
 return ['alpha','swarm'].includes(report?.kind)&&aliases&&Object.hasOwn(aliases,name)?aliases[name]:null;
}
function exactArea(report,routes){
 const region=norm(report?.region),name=norm(report?.area);
 if(!region||!name||unknownLocation(name)||!Array.isArray(routes))return null;
 const alias=areaAlias(report),base=accessBase(name);
 const matches=routes.filter(a=>norm(a.region)===region&&(norm(a.name)===name||norm(a.name)===base||alias&&norm(a.name)===norm(alias[1])));
 if(matches.length!==1)return null;
 const area=matches[0];
 // A malformed/duplicate canonical ID or newly ambiguous alias cannot
 // silently choose the wrong route. Exact direct labels stay unchanged.
 if(base!==name&&(typeof area.id!=='string'||routes.filter(a=>a.id===area.id).length!==1))return null;
 if(alias&&(area.id!==alias[0]||area.name!==alias[1]||routes.filter(a=>a.id===alias[0]).length!==1))return null;
 return area;
}
function areaMapUrl(area){
 if(!area||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(area.region)||typeof area.name!=='string'||!area.name.trim())return '';
 return './unova-local-review.html?'+new URLSearchParams({region:area.region,area:area.name});
}
// A source-listed neighboring area can open its map even when the crossing
// has no reviewed access route. Do not infer a connection or floor from it.
function connectionMapUrl(region,connection,routes){
 if(!connection||connection.referenceOnly===true||!norm(connection.name)||!Array.isArray(routes))return '';
 const matches=routes.filter(a=>a.region===region&&norm(a.name)===norm(connection.name));
 const area=matches[0];
 return matches.length===1&&area.referenceOnly!==true&&typeof area.id==='string'&&area.id&&routes.filter(a=>a.id===area.id).length===1?areaMapUrl(area):'';
}
function sightingMapUrl(area){
 const url=areaMapUrl(area);
 return url?url+'&map=1&report=1':'';
}
function sightingDestination(report,routes){
 const pheno=report?.kind==='pheno',local=report?.privateObservation===true;
 if(local&&(!trim(report.species,80)||!Number.isSafeInteger(report.observedAt)||report.observedAt<=0))return null;
 // Phenomena have their own source type and only reviewed Unova area-level
 // destinations. Never use an Alpha/Swarm alias or a provider map ID as a tile.
 if(pheno?report.region!=='Unova'||!local&&!phenomenonTypes.includes(report.phenomenonType):!['alpha','swarm'].includes(report?.kind))return null;
 const area=exactArea(report,routes);
 if(!area||typeof area.id!=='string'||!area.id||routes.filter(a=>a.id===area.id).length!==1||area.referenceOnly===true||!areaMapUrl(area))return null;
 const reportedArea=exactArea({...report,area:report.reportedArea},routes)===area?trim(report.reportedArea,120):trim(report.area,120);
 const alias=areaAlias({...report,area:reportedArea});
 return {id:area.id,region:area.region,area:area.name,reportedArea,...(alias?.[2]?{mapArea:alias[2]}:{}),kind:report.kind,species:trim(report.species,80),approach:trim(report.approach,180),hm:trim(report.hm,160),
  ...(pheno?{...(phenomenonTypes.includes(report.phenomenonType)?{phenomenonType:report.phenomenonType}:{}),...(!local&&report.publicReport===true?{publicReport:true,...(phenoMapId(report.phenoMapId)?{phenoMapId:report.phenoMapId}:{})}:{})}:{}),
  ...(local?{privateObservation:true,...(Number.isInteger(report.channel)&&report.channel>=1&&report.channel<=999?{channel:report.channel}:{}),...(Number.isSafeInteger(report.endedAt)&&report.endedAt>=report.observedAt?{endedAt:report.endedAt}:{})}:{}),
  observedAt:Number.isSafeInteger(report.observedAt)?report.observedAt:null,
  expiresAt:Number.isSafeInteger(report.expiresAt)&&(!local||report.expiresAt>=report.observedAt)?report.expiresAt:null};
}
// Private, manually confirmed sightings use the same area navigation, but
// never construct a provider URL from the player's label or channel.
function localSightingDestination(report,routes){
 const kind={Alpha:'alpha',Swarm:'swarm',Phenomenon:'pheno'}[report?.kind];
 if(!kind||!trim(report.label,80)||!Number.isSafeInteger(report.observedAt)||report.observedAt<=0)return null;
 return sightingDestination({kind,privateObservation:true,species:report.label,region:report.region,area:report.area,channel:report.channel,observedAt:report.observedAt,expiresAt:report.expiresAt,endedAt:report.endedAt,phenomenonType:report.phenomenonType},routes);
}
function historyUrl(kind){
 return ['alpha','swarm'].includes(kind)?new URL(kind==='alpha'?'history':'swarm-history',publicSource).href:'';
}
function reportFacts(r){
 const facts=[];
 if(typeof r?.ability==='string'&&r.ability)facts.push(['Ability',r.ability]);
 if(typeof r?.eggGroup==='string'&&r.eggGroup)facts.push(['Egg group',r.eggGroup]);
 if(Number.isFinite(r?.maleRatio)&&r.maleRatio>=0&&r.maleRatio<=100)facts.push(['Male ratio',r.maleRatio+'%']);
 if(/^\d{1,2}$/.test(String(r?.shinyTier??'')))facts.push(['Shiny tier',String(r.shinyTier)]);
 return facts;
}
function alphaWindow(r){
 const from=r?.nextAlphaWindow?.from,to=r?.nextAlphaWindow?.to;
 return r?.kind==='alpha'&&Number.isSafeInteger(from)&&Number.isSafeInteger(to)&&from>=r.observedAt&&to>from&&to<=r.observedAt+48*3600000?{from,to}:null;
}

function clean(r,now){
 if(!r||!kinds.includes(r.kind)||typeof r.id!=='string'||!/^\d{17,20}$/.test(r.id)||
    !Number.isSafeInteger(now)||!Number.isSafeInteger(r.observedAt)||r.observedAt<=0||r.observedAt>now)return null;
 const {id,kind,observedAt}=r,expiresAt=Number.isSafeInteger(r.expiresAt)&&r.expiresAt>=observedAt&&r.expiresAt<=observedAt+48*3600000?r.expiresAt:null;
 if(kind==='rotation'){
  const sections=(Array.isArray(r.sections)?r.sections:[]).slice(0,12).flatMap(s=>{
   const name=trim(s?.name,100),value=trim(s?.value,800);
   return name&&(value||s?.undiscovered===true)?[{name,value,undiscovered:s.undiscovered===true}]:[];
  });
  return sections.length?{id,kind,observedAt,expiresAt,sections}:null;
 }
 const title=trim(r.title||r.species,100),region=trim(r.region,30),area=trim(r.area,120);
 if(!title||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(region)||!area)return null;
 const out={id,kind,observedAt,expiresAt,title,region,area,species:trim(r.species,80),approach:trim(r.approach,180),hm:trim(r.hm,160)};
 if(kind==='alpha'||kind==='swarm'){
  const ability=trim(r.ability,100),eggGroup=trim(r.eggGroup,100),next=alphaWindow(r);
  const moves=(Array.isArray(r.moves)?r.moves:[]).slice(0,8).map(m=>trim(m,100)).filter(Boolean);
  if(ability)out.ability=ability;
  if(eggGroup)out.eggGroup=eggGroup;
  if(Number.isFinite(r.maleRatio)&&r.maleRatio>=0&&r.maleRatio<=100)out.maleRatio=r.maleRatio;
  if(/^\d{1,2}$/.test(String(r.shinyTier??'')))out.shinyTier=String(r.shinyTier);
  if(moves.length)out.moves=moves;
  if(next)out.nextAlphaWindow=next;
  if(r.hasRouteIllustration===true)out.hasRouteIllustration=true;
  if(r.hasReportMedia===true)out.hasReportMedia=true;
 }
 if(kind==='pheno'&&phenomenonTypes.includes(r.phenomenonType)){
  out.phenomenonType=r.phenomenonType;out.publicReport=r.publicReport===true;
  if(out.publicReport&&phenoMapId(r.phenoMapId))out.phenoMapId=r.phenoMapId;
 }
 return out;
}
function compare(a,b){
 const date=a.observedAt-b.observedAt;
 if(date)return date;
 return a.id.length-b.id.length||a.id.localeCompare(b.id);
}
function choose(rows,prior,now){
 const state=Object.create(null);
 for(const row of [...Object.values(prior||{}),...(Array.isArray(rows)?rows:[])]){
  const r=clean(row,now);if(r&&(!state[r.kind]||compare(r,state[r.kind])>=0))state[r.kind]=r;
 }
 return state;
}
function choosePhenomena(rows,prior,now){
 const state=Object.create(null);
 for(const row of [...Object.values(prior||{}),...(Array.isArray(rows)?rows:[])]){
  const r=clean(row,now),type=r?.phenomenonType;
  if(type&&(!state[type]||compare(r,state[type])>=0))state[type]=r;
 }
 return state;
}
return {clean,choose,choosePhenomena,compare,alphapediaLocationUrl,phenoMapId,reportFacts,alphaWindow,exactArea,areaMapUrl,connectionMapUrl,sightingMapUrl,sightingDestination,localSightingDestination,historyUrl,unknownLocation};
});
