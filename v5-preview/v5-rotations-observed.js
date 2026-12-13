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
function latest(rows){
 const groups=new Map();
 for(const r of rows){
  if(!r||!normLabel(r.area)||!normLabel(r.label)||!Number.isSafeInteger(r.at)||r.at<=0)continue;
  const area=normLabel(r.area),label=normLabel(r.label),key=JSON.stringify([r.site,area,r.slot,r.slot==='unknown'?label:'']);
  let g=groups.get(key);
  if(!g||r.at>g.at){g={at:r.at,labels:new Map()};groups.set(key,g)}
  else if(r.at<g.at)continue;
  if(!g.labels.has(label))g.labels.set(label,r);
 }
 return [...groups.values()].flatMap(g=>[...g.labels.values()]).sort((a,b)=>b.at-a.at);
}
function reminders(rows,now=Date.now()){return latest(rows.filter(r=>r&&Number.isSafeInteger(r.at)&&r.at<=now)).filter(r=>!siteInfo(r.site).historicalOnly&&Number.isSafeInteger(r.resetAt)&&r.resetAt>r.at&&r.resetAt>=now).map(r=>{const s=siteInfo(r.site);return {id:'rotation:'+JSON.stringify([r.site,r.area,r.slot,r.label,r.resetAt]),at:r.resetAt,name:'Recheck '+s.name+' ('+s.region+') · '+r.area+' · '+r.label,cat:'World reports'}})}
function chance(input){if(input.base===''||input.base==null)return null;const base=Number(input.base),bonus=Number(input.bonus),n=Number(input.encounters);if(!Number.isFinite(base)||base<0||base>100||!Number.isFinite(bonus)||bonus<0||bonus>1000||!Number.isSafeInteger(n)||n<1||n>1000000)throw Error('Invalid probability inputs');const p=Math.min(1,base/100*(1+bonus/100));return {perEncounter:p,atLeastOne:p===1?1:-Math.expm1(n*Math.log1p(-p)),mean:p===0?null:1/p,encounters:n}}
// Historical labels only: no active-spawn, complete-pool or encounter-weight inference.
const safariMechanics=Object.freeze({
 'great-marsh':Object.freeze({description:'After the 2026 Shiny Wars update, each Great Marsh area has two rotating slots at 10% apiece. If both contain the same species, those slots contribute 20% combined. This does not identify the current species.',source:'https://forums.pokemmo.com/index.php?/topic/199878-what-chatgpt-said/&do=findComment&comment=2238032'}),
 'johto-safari':Object.freeze({description:'The 2026 update revised randomization. Exact slot weights, complete species pools and reset timing remain unverified here.',source:patchReference.source})
});
const normLabel=x=>typeof x==='string'?x.trim().replace(/\s+/g,' ').toLowerCase():'';
function safariHistory(rows){
 const areas=new Map();
 for(const r of Array.isArray(rows)?rows:[]){
  if(!r||!Object.hasOwn(safariMechanics,r.site)||!normLabel(r.area)||!normLabel(r.label)||!Number.isFinite(r.at)||r.at<=0)continue;
  const areaKey=JSON.stringify([r.site,normLabel(r.area)]),labelKey=normLabel(r.label);
  let area=areas.get(areaKey);if(!area){area={site:r.site,area:r.area,lastAt:r.at,candidates:new Map()};areas.set(areaKey,area)}
  if(r.at>area.lastAt){area.area=r.area;area.lastAt=r.at}
  let g=area.candidates.get(labelKey);if(!g){g={label:r.label,firstAt:r.at,lastAt:r.at,reports:0,times:new Set(),slots:new Set(),identities:new Set()};area.candidates.set(labelKey,g)}
  const slot=['1','2'].includes(r.slot)&&r.site==='great-marsh'?r.slot:'unknown',identity=JSON.stringify([r.at,slot]);
  if(g.identities.has(identity))continue;
  g.identities.add(identity);g.reports++;g.times.add(r.at);g.slots.add(slot);
  if(r.at>g.lastAt){g.lastAt=r.at;g.label=r.label}g.firstAt=Math.min(g.firstAt,r.at);
 }
 return [...areas.values()].sort((a,b)=>b.lastAt-a.lastAt||a.site.localeCompare(b.site)||a.area.localeCompare(b.area)).map(a=>({site:a.site,area:a.area,lastAt:a.lastAt,candidates:[...a.candidates.values()].sort((x,y)=>y.lastAt-x.lastAt||x.label.localeCompare(y.label)).map(g=>({label:g.label,firstAt:g.firstAt,lastAt:g.lastAt,reports:g.reports,observedTimes:g.times.size,slots:[...g.slots].sort()}))}));
}

// Keep exact full area identity; equal-time conflicting labels remain visible.
// Unknown slots cannot displace a verified slot or establish active presence.
function safariAreaObservations(site,area,rows){
 if(!Object.hasOwn(safariMechanics,site)||!normLabel(area))return [];
 const groups=new Map();
 for(const r of Array.isArray(rows)?rows:[]){
  if(!r||r.site!==site||normLabel(r.area)!==normLabel(area)||!normLabel(r.label)||!Number.isFinite(r.at)||r.at<=0)continue;
  const slot=site==='great-marsh'&&['1','2'].includes(r.slot)?r.slot:'unknown',label=normLabel(r.label),key=JSON.stringify([slot,slot==='unknown'?label:'']);
  let g=groups.get(key);if(!g||r.at>g.at){g={at:r.at,rows:new Map()};groups.set(key,g)}else if(r.at<g.at)continue;
  if(!g.rows.has(label))g.rows.set(label,{...r,slot});
 }
 return [...groups.values()].flatMap(g=>[...g.rows.values()].map(r=>({...r,conflictingLabels:g.rows.size>1}))).sort((a,b)=>b.at-a.at||a.slot.localeCompare(b.slot)||a.label.localeCompare(b.label));
}

return {safariAreaObservations,safariHistory,safariMechanics,sites,siteInfo,patchReference,observation,add,status,latest,reminders,chance};
});
