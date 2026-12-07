/* Rotating encounters and conditional encounter probability; local observation only. */
(function(root,factory){const a=factory();if(typeof module==='object'&&module.exports)module.exports=a;else root.V5Rotations=a})(globalThis,function(){
'use strict';
const sites=[{id:'great-marsh',name:'Great Marsh',region:'Sinnoh',slots:2},{id:'johto-safari',name:'Safari Zone',region:'Johto',slots:null},{id:'trophy-garden',name:'Trophy Garden',region:'Sinnoh',slots:null},{id:'altering-cave',name:'Altering Cave',region:'Hoenn',slots:null}];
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
function status(r,now=Date.now()){return r.resetAt===null?'Reset unknown — may be stale':r.resetAt<=now?'Past entered reset — recheck':'Observed; entered reset pending'}
function latest(rows){const result=new Map();for(const r of rows){const key=JSON.stringify([r.site,r.area,r.slot,r.slot==='unknown'?r.label:'']);const prior=result.get(key);if(!prior||r.at>prior.at)result.set(key,r);else if(r.at===prior.at&&r.label!==prior.label)result.set(JSON.stringify([key,r.label]),r)}return [...result.values()].sort((a,b)=>b.at-a.at)}
// Exact exported area identity only; old shorthand labels need explicit review, not silent aliases.
const normArea=s=>String(s??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
function safariSite(area){
 if(!area||area.gate||/\bsafari zone gate\b/i.test(area.area))return null;
 if(area.region==='Johto'&&/\b(?:safari zone|johto safari)\b/i.test(area.area))return 'johto-safari';
 if(area.region==='Sinnoh'&&/\bgreat marsh\b/i.test(area.area))return 'great-marsh';
 return null;
}
function safariHistory(area,rows){
 const site=safariSite(area);if(!site)return [];
 return rows.filter(r=>r.site===site&&normArea(r.area)===normArea(area.area));
}
function safariObservations(area,rows){return latest(safariHistory(area,rows));}
// Historical labels are evidence leads, not a complete or currently active rotation pool.
function safariObservedPool(area,rows){
 const groups=new Map();
 for(const r of safariHistory(area,rows)){
  const key=normArea(r.label);if(!key)continue;
  let g=groups.get(key);
  if(!g){g={label:r.label,firstAt:r.at,lastAt:r.at,reports:0,slots:new Set(),times:new Set()};groups.set(key,g)}
  if(r.at>g.lastAt){g.lastAt=r.at;g.label=r.label}
  g.firstAt=Math.min(g.firstAt,r.at);g.reports++;g.slots.add(r.slot);g.times.add(r.at);
 }
 return [...groups.values()].sort((a,b)=>b.lastAt-a.lastAt||a.label.localeCompare(b.label)).map(g=>({label:g.label,firstAt:g.firstAt,lastAt:g.lastAt,reports:g.reports,observedTimes:g.times.size,slots:[...g.slots].sort()}));
}
const safariMechanics={
 'great-marsh':{description:'Post–Shiny Wars 2026 staff clarification: two rotating slots per area, each 10%; both may select the same species, giving 20% from those slots. This is conditional on actual slot identity and is not a prediction of the daily selection.',source:'https://forums.pokemmo.com/index.php?/topic/199878-what-chatgpt-said/&do=findComment&comment=2238032'},
 'johto-safari':{description:'The 2026 update revised randomization. Current slot weights, full species pools and reset schedule are not established here.',source:'https://forums.pokemmo.com/index.php?/topic/199536-changelog-shiny-wars-2026/'}
};
function reminders(rows,now=Date.now()){return latest(rows).filter(r=>r.resetAt!==null&&r.resetAt>=now).map(r=>({id:'rotation:'+JSON.stringify([r.site,r.area,r.slot,r.label,r.resetAt]),at:r.resetAt,name:'Recheck '+sites.find(x=>x.id===r.site).name+' · '+r.area+' · '+r.label,cat:'World reports'}))}
function chance(input){if(input.base===''||input.base==null)return null;const base=Number(input.base),bonus=Number(input.bonus),n=Number(input.encounters);if(!Number.isFinite(base)||base<0||base>100||!Number.isFinite(bonus)||bonus<0||bonus>1000||!Number.isSafeInteger(n)||n<1||n>1000000)throw Error('Invalid probability inputs');const p=Math.min(1,base/100*(1+bonus/100));return {perEncounter:p,atLeastOne:p===1?1:-Math.expm1(n*Math.log1p(-p)),mean:p===0?null:1/p,encounters:n}}
return {sites,observation,add,status,latest,safariSite,safariObservations,safariObservedPool,safariMechanics,reminders,chance};
});
