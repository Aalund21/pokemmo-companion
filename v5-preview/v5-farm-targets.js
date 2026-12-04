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
return {itemSearch,find};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5FarmTargets;
