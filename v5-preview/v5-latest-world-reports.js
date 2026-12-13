/* Keep one normalized community reference per category. No raw provider payload is persisted. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5LatestWorldReports=api})(globalThis,function(){
'use strict';
const kinds=['alpha','swarm','pheno','rotation'],phenomenonTypes=['Dust','Grass','Shadow','Water'];
const trim=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
const publicSource='https://alpha.pokemmotools.org/';
const phenoMapId=s=>typeof s==='string'&&/^[A-Za-z0-9]{5,10}$/.test(s)?s:'';
function alphapediaLocationUrl(report){
 const r=report||{},area=trim(r.area,120),region=trim(r.region,30),species=trim(r.species,80);
 // Reuse verified public filters, not a Discord timestamp or an inferred exact spawn.
 if(r.kind==='alpha'||r.kind==='swarm'){
  if(!area||!species||!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(region))return '';
  const result=new URL(r.kind==='alpha'?'alpha-list':'swarm-list',publicSource);
  result.search=new URLSearchParams({pokemon:species,region,location:area}).toString();
  return result.href;
 }
 if(r.kind==='pheno'&&r.publicReport===true&&area&&phenomenonTypes.includes(r.phenomenonType)){
  const result=new URL('pheno-list',publicSource),map=phenoMapId(r.phenoMapId);
  result.search=new URLSearchParams({location:area,type:r.phenomenonType,...(map?{map}:{})}).toString();
  return result.href;
 }
 return '';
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
return {clean,choose,choosePhenomena,compare,alphapediaLocationUrl,phenoMapId,reportFacts,alphaWindow};
});
