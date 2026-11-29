/* PokeMMO rematches — manual logs only, no game access. */
(function(root){
'use strict';
const HOUR=3600000;
const kind=id=>typeof id==='string'&&id.startsWith('gym:')&&id!=='gym:Unova:0'?'gym':typeof id==='string'&&id.startsWith('npc:')?'trainer':null;
function evaluate(activity, records, eligibleIds, completedRegions, now=Date.now()){
  const type=kind(activity.id);if(!type)throw Error('Not an individual rematch opponent');
  const s=Object.hasOwn(records,activity.id)?records[activity.id]:{},last=Number(s.last)||0;
  const wins=last>0&&last<=now?[...new Set(eligibleIds)].filter(id=>id!==activity.id&&kind(id)&&Object.hasOwn(records,id)&&Number(records[id].last)>last&&Number(records[id].last)<=now).length:0;
  const gate=last>0?Math.max(0,5-wins):null;
  const next=last>0&&last<=now?Math.max(last+(type==='gym'?18:6)*HOUR,Number(s.override)||0):0;
  const locked=type==='gym'&&completedRegions[activity.region]!==true;
  if(locked)return {label:'Elite Four not confirmed',cl:'neutral',next:0,gate,ready:false,locked:true};
  if(!last||last>now)return {label:'Not logged — check in game',cl:'neutral',next:0,gate:null,ready:false,locked:false};
  if(next>now)return {label:'Cooling down',cl:'waiting',next,gate,ready:false,locked:false};
  if(gate)return {label:'Other wins required',cl:'waiting',next:0,gate,ready:false,locked:false};
  return {label:'Eligible by recorded rules',cl:'ready',next:0,gate:0,ready:true,locked:false};
}
const api={kind,evaluate};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5Rematch=api;
})(globalThis);
