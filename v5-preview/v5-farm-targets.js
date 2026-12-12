/* Item-first hunting candidates from imported references, not inferred drop rates. */
const V5FarmTargets=(function(){
'use strict';
const norm=x=>String(x??'').trim().toLowerCase();
function itemSearch(idx,query){const q=norm(query);if(!q)return [];return [...idx.it.values()].filter(x=>norm(x.name).includes(q)||String(x.id)===q).sort((a,b)=>Number(norm(b.name)===q)-Number(norm(a.name)===q)||a.name.localeCompare(b.name))}
function find(idx,itemId,{region='',method='',query='',routes=[],notes=[]}={},R){
 const item=idx.it.get(itemId);if(!item)throw Error('Select an imported item');
 const holders=new Map(),rows=[],unlocated=[];
 for(const h of idx.holders.get(itemId)||[])holders.set(h.species.id,h.species);
 const matches=l=>(!region||l.region===region)&&(!method||l.method===method)&&(!query||norm([l.species,l.region,l.location,l.method].join(' ')).includes(norm(query)));
 for(const p of holders.values()){
  const seen=new Set();let named=0;
  for(const l of p.locations||[]){
   const location=l.location_name_full||l.location_name;if(!location)continue;named++;
   const row={speciesId:p.id,species:p.name,obtainable:p.obtainable??null,region:l.region_name||'',location,method:l.type??null,levelMin:l.min_level??null,levelMax:l.max_level??null,season:l.season??null,rarity:[l.rarity_morning??null,l.rarity_day??null,l.rarity_night??null],hordes:[...(l.is_horde_3x===true?[3]:[]),...(l.is_horde_5x===true?[5]:[])],conditions:Object.entries(l).filter(([k,v])=>/weather|lure|swarm|phenomen|time|require|condition/i.test(k)&&v!=null&&v!=='').map(([key,value])=>({key,value})),source:'Imported Pokédex — possible holder and listed encounter, not a verified drop'};
   const key=JSON.stringify(row);if(!seen.has(key)&&matches(row)){seen.add(key);rows.push(row)}
  }
  if(!named)unlocated.push({id:p.id,name:p.name,obtainable:p.obtainable??null});
 }
 const routeRows=R.acquisition(routes,item.name).filter(x=>!region||x.route.region===region).map(({route:r,item:y})=>({routeId:r.id,region:r.region,area:r.name,name:y.name,kind:y.kind,repeat:y.repeat??null,location:y.location??null,floor:y.floor??null,requires:y.requires??null,source:r.source?.url??null}));
 return {item,holders:[...holders.values()].map(p=>({id:p.id,name:p.name,obtainable:p.obtainable??null})),rows:rows.sort((a,b)=>a.region.localeCompare(b.region)||a.location.localeCompare(b.location)||a.species.localeCompare(b.species)),unlocated,routeRows,notes:notes.filter(n=>n.itemId===itemId&&(!region||n.region===region)),notice:'Holder listings do not establish held-item frequency, collection success, availability for a specific form or location, or Pickup and Rock Smash loot tables. One-time pickups are not repeatable farming.'};
}
/* Use only completed recorded sessions. A multi-zone session cannot supply per-zone hours. */
function observedYield(idx,itemId,sessions,{method='',minAttempts=30,travelMinutes=0}={}){
 const item=idx.it.get(itemId);if(!item)throw Error('Select an imported item');
 if(!Number.isSafeInteger(minAttempts)||minAttempts<1||minAttempts>10000||!Number.isFinite(travelMinutes)||travelMinutes<0||travelMinutes>1440)throw Error('Invalid comparison assumptions');
 const name=norm(item.name),ambiguous=[...idx.it.values()].filter(x=>norm(x.name)===name).length!==1;
 if(ambiguous)return {rows:[],zones:[],notice:'Item name is ambiguous; historical name-only loot cannot be assigned to an exact item ID.'};
 const groups=new Map(),zoneGroups=new Map(),labels=new Map();
 for(const s of sessions||[]){
  const kind=s.method||'rock-smash';
  if(method&&kind!==method||!Number.isFinite(s.startedAt)||!Number.isFinite(s.endedAt)||s.endedAt<=s.startedAt||!Array.isArray(s.zones)||!s.zones.length||!Array.isArray(s.events))continue;
  const zones=[...new Set(s.zones)].sort();for(const id of zones){const label=Object.hasOwn(s.zoneLabels||{},id)?s.zoneLabels[id]:null;if(typeof label==='string'&&label.trim()){const old=labels.get(id)||new Set();old.add(label);labels.set(id,old)}}const key=JSON.stringify([kind,s.circuitId||null,zones]);
  const g=groups.get(key)||{method:kind,circuitId:s.circuitId||null,zones,sessions:0,seconds:0,attempts:0,knownOutcomes:0,encounters:0,itemAttempts:0,units:0,netSales:0,totalNet:0};
  g.sessions++;g.seconds+=(s.endedAt-s.startedAt)/1000;
  for(const e of s.events){
   if(!zones.includes(e.zone))continue;
   const zkey=JSON.stringify([kind,e.zone]),z=zoneGroups.get(zkey)||{method:kind,zone:e.zone,attempts:0,itemAttempts:0,units:0,encounters:0,knownOutcomes:0};
   const hit=norm(e.item)===name&&Number.isSafeInteger(e.quantity)&&e.quantity>0;
   for(const x of [g,z]){x.attempts++;if(e.outcome==='none'||e.outcome==='encounter')x.knownOutcomes++;if(e.outcome==='encounter')x.encounters++;if(hit){x.itemAttempts++;x.units+=e.quantity}}
   zoneGroups.set(zkey,z);
  }
  g.netSales+=(s.sales||[]).filter(x=>norm(x.item)===name).reduce((n,x)=>n+x.amount,0);
  g.totalNet+=(s.sales||[]).reduce((n,x)=>n+x.amount,0)-(s.expenses||[]).reduce((n,x)=>n+x.amount,0);
  groups.set(key,g);
 }
 const labelFor=id=>{const names=labels.get(id);return names?.size===1?[...names][0]:null};
 const rates=g=>({...g,...(g.zone?{zoneLabel:labelFor(g.zone)}:{zoneLabels:Object.fromEntries(g.zones.map(id=>[id,labelFor(id)]))}),unitsPer100:g.attempts?100*g.units/g.attempts:null,observedEncounterRate:g.knownOutcomes?g.encounters/g.knownOutcomes:null,limitedSample:g.attempts<minAttempts});
 const rows=[...groups.values()].map(g=>({...rates(g),unitsPerHour:g.units*3600/g.seconds,adjustedUnitsPerHour:g.units*3600/(g.seconds+travelMinutes*60*g.sessions),netSalesPerHour:g.netSales*3600/g.seconds,totalNetPerHour:g.totalNet*3600/g.seconds})).sort((a,b)=>Number(a.limitedSample)-Number(b.limitedSample)||b.adjustedUnitsPerHour-a.adjustedUnitsPerHour||b.attempts-a.attempts);
 const zones=[...zoneGroups.values()].map(rates).sort((a,b)=>Number(a.limitedSample)-Number(b.limitedSample)||(b.unitsPer100??-1)-(a.unitsPer100??-1));
 return {rows,zones,notice:'Personal recorded yield only, not a drop probability. Includes every recorded attempt; missing loot may reflect incomplete recording. Multi-zone elapsed time belongs to the whole circuit. Optional travel allowance is hypothetical extra time per session; net item sale proceeds exclude unattributed shared costs.'};
}
return {itemSearch,find,observedYield};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5FarmTargets;
