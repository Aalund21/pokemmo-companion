/* Rotating encounters and conditional encounter probability; local observation only. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5Rotations=a})(globalThis,function(){
'use strict';
const sites=Object.freeze([
 {id:'great-marsh',name:'Great Marsh',region:'Sinnoh',routeId:'sinnoh:great-marsh',slots:2},
 {id:'johto-safari',name:'Safari Zone',region:'Johto',routeId:'johto:safari-zone',slots:null},
 {id:'trophy-garden',name:'Trophy Garden',region:'Sinnoh',routeId:'sinnoh:trophy-garden',slots:null},
 {id:'kanto-altering-cave',name:'Altering Cave',region:'Kanto',routeId:'kanto:altering-cave',slots:null},
 {id:'hoenn-altering-cave',name:'Altering Cave',region:'Hoenn',routeId:'hoenn:altering-cave-hoenn',slots:null}
].map(Object.freeze));
const legacy=Object.freeze({id:'altering-cave',name:'Altering Cave (region not recorded)',region:null,historicalOnly:true});
const unknown=Object.freeze({name:'Unrecognized location',region:null,historicalOnly:true});
const siteInfo=id=>sites.find(x=>x.id===id)||(id===legacy.id?legacy:unknown);
const patchReference=Object.freeze({source:'https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/',skyPillarFloors:Object.freeze(['2F','4F'])});
function str(x,max){const s=String(x??'').trim();if(!s||s.length>max)throw Error('Enter a valid area or species');return s}
function time(x,now){const t=typeof x==='number'?x:Date.parse(x);if(!Number.isFinite(t)||t<=0||t>now)throw Error('Enter actual observation time');return t}
function optionalFuture(x,at){if(x===undefined||x===null||x==='')return null;const t=typeof x==='number'?x:Date.parse(x);if(!Number.isFinite(t)||t<=at)throw Error('Reset must be after observation');return t}
function observation(input,now=Date.now()){
 const site=sites.find(x=>x.id===input.site);if(!site||input.confirmed!==true)throw Error('Confirm the observation');
 const area=str(input.area,120),label=str(input.label,120),at=time(input.at,now),slot=String(input.slot||'unknown');
 if(!['unknown','1','2'].includes(slot)||site.slots!==2&&slot!=='unknown')throw Error('Select a supported slot or unknown');
 const resetAt=optionalFuture(input.resetAt,at);return {site:site.id,area,label,slot,at,resetAt,source:'reviewed player observation'};
}
function add(rows,input,now=Date.now()){const r=observation(input,now),same=rows.find(x=>x.site===r.site&&x.area===r.area&&x.slot===r.slot&&x.at===r.at&&x.label===r.label);if(same){if(same.resetAt!==r.resetAt)throw Error('Conflicting reset for existing observation');return rows}if(rows.length>=2000)throw Error('Observation limit reached');return [...rows,r]}
function status(r,now=Date.now()){if(siteInfo(r.site).historicalOnly)return r.site===legacy.id?'Region not recorded — historical only':'Location unrecognized — historical only';return r.resetAt===null?'Reset unknown — may be stale':r.resetAt<=now?'Past entered reset — recheck':'Observed; entered reset pending'}
function latest(rows){const result=new Map();for(const r of rows){const key=JSON.stringify([r.site,r.area,r.slot,r.slot==='unknown'?r.label:'']);const prior=result.get(key);if(!prior||r.at>prior.at)result.set(key,r);else if(r.at===prior.at&&r.label!==prior.label)result.set(JSON.stringify([key,r.label]),r)}return [...result.values()].sort((a,b)=>b.at-a.at)}
function reminders(rows,now=Date.now()){return latest(rows).filter(r=>!siteInfo(r.site).historicalOnly&&Number.isFinite(r.resetAt)&&r.resetAt>=now).map(r=>{const s=siteInfo(r.site);return {id:'rotation:'+JSON.stringify([r.site,r.area,r.slot,r.label,r.resetAt]),at:r.resetAt,name:'Recheck '+s.name+' ('+s.region+') · '+r.area+' · '+r.label,cat:'World reports'}})}
function chance(input){if(input.base===''||input.base==null)return null;const base=Number(input.base),bonus=Number(input.bonus),n=Number(input.encounters);if(!Number.isFinite(base)||base<0||base>100||!Number.isFinite(bonus)||bonus<0||bonus>1000||!Number.isSafeInteger(n)||n<1||n>1000000)throw Error('Invalid probability inputs');const p=Math.min(1,base/100*(1+bonus/100));return {perEncounter:p,atLeastOne:p===1?1:-Math.expm1(n*Math.log1p(-p)),mean:p===0?null:1/p,encounters:n}}
return {sites,siteInfo,patchReference,observation,add,status,latest,reminders,chance};
});
