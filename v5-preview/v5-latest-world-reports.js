/* Keep one normalized community reference per category. No raw provider payload is persisted. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5LatestWorldReports=api})(globalThis,function(){
'use strict';
const kinds=['alpha','swarm','pheno','rotation'],phenomenonTypes=['Dust','Grass','Shadow','Water'];
const trim=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
function clean(r,now){
 if(!r||!kinds.includes(r.kind)||typeof r.id!=='string'||!/^\d{17,20}$/.test(r.id)||
    !Number.isFinite(r.observedAt)||r.observedAt<=0||r.observedAt>now)return null;
 const {id,kind,observedAt}=r,expiresAt=Number.isFinite(r.expiresAt)&&r.expiresAt>observedAt?r.expiresAt:null;
 if(kind==='rotation'){
  const sections=(Array.isArray(r.sections)?r.sections:[]).slice(0,12).flatMap(s=>{
   const name=trim(s?.name,100),value=trim(s?.value,800);
   return name&&(value||s?.undiscovered===true)?[{name,value,undiscovered:s.undiscovered===true}]:[];
  });
  return sections.length?{id,kind,observedAt,expiresAt,sections}:null;
 }
 const title=trim(r.title||r.species,100),region=trim(r.region,30),area=trim(r.area,120);
 if(!title||!region||!area)return null;
 return {id,kind,observedAt,expiresAt,title,region,area,species:trim(r.species,80),approach:trim(r.approach,180),hm:trim(r.hm,160),...(kind==='pheno'&&phenomenonTypes.includes(r.phenomenonType)?{phenomenonType:r.phenomenonType,publicReport:r.publicReport===true}:{})};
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
return {clean,choose,choosePhenomena,compare};
});
