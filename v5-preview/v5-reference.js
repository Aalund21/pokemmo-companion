/* Cross-linked official reference indexes, no game data bundled. */
const V5Reference=(function reference(){
'use strict';
const list=x=>Array.isArray(x)?x:[],norm=x=>String(x??'').trim().toLowerCase().replace(/\s+/g,' '),id=x=>Number.isInteger(x)&&x>=0;
function index(species,items,moves){
 const sp=new Map(),it=new Map(),mv=new Map(),holders=new Map(),learners=new Map(),incoming=new Map(),evolutionItems=new Map(),abilityUsers=new Map(),places=new Map(),machines=new Map(),forms=[],unresolvedMoves=new Set();
 const put=(m,k,v)=>{if(!m.has(k))m.set(k,[]);m.get(k).push(v)};
 for(const [data,m] of [[species,sp],[items,it],[moves,mv]])for(const x of list(data)){if(!id(x.id)||m.has(x.id))throw Error('Invalid or duplicate reference ID');m.set(x.id,x)}
 for(const x of it.values()){const match=/^(TM|HM)\s*-\s*(.+)$/i.exec(x.name);if(match)put(machines,norm(match[2]),{item:x,kind:match[1].toUpperCase()})}
 for(const p of sp.values()){
  for(const f of list(p.forms))forms.push({speciesId:p.id,...f});
  const seenAbilities=new Set();for(const a of list(p.abilities)){if(!id(a.id)||seenAbilities.has(a.id))continue;seenAbilities.add(a.id);put(abilityUsers,a.id,{species:p,ability:a})}
  for(const x of list(p.held_items))if(id(x.id))put(holders,x.id,{species:p,record:x});
  for(const e of list(p.evolutions)){if(id(e.id))put(incoming,e.id,{species:p,record:e});if(id(e.val)&&/ITEM/.test(e.type)&&e.item_name)put(evolutionItems,e.val,{species:p,record:e})}
  for(const x of list(p.moves)){if(!id(x.id))continue;if(!mv.has(x.id))unresolvedMoves.add(x.id);put(learners,x.id,{species:p,record:x})}
  for(const l of list(p.locations)){const place=l.location_name_full||l.location_name;if(!place)continue;const key=JSON.stringify([l.region_name??'',place]);put(places,key,{species:p,record:l})}
 }
 return {sp,it,mv,holders,learners,incoming,evolutionItems,abilityUsers,places,machines,forms,unresolvedMoves};
}
function evolutionText(e,idx){const code=e.type||'UNKNOWN',v=e.val;switch(code){
 case 'LEVEL':return 'Level '+v;
 case 'LEVEL_MALE':return 'Level '+v+' · male';
 case 'LEVEL_FEMALE':return 'Level '+v+' · female';
 case 'ITEM':case 'ITEM_MALE':case 'ITEM_FEMALE':return 'Use '+(e.item_name||idx.it.get(v)?.name||'item #'+v)+(code==='ITEM_MALE'?' · male':code==='ITEM_FEMALE'?' · female':'');
 case 'TRADE':return 'Trade (verify current in-game method)';
 case 'TRADE_WITH_ITEM':return 'Trade with '+(e.item_name||idx.it.get(v)?.name||'item #'+v);
 case 'LEVEL_WITH_SKILL':return 'Level up knowing '+(idx.mv.get(v)?.name||'move #'+v);
 case 'LEVEL_WITH_MONSTER':return 'Level up with species '+(idx.sp.get(v)?.name||'#'+v)+' (check conditions in game)';
 case 'HAPPINESS':case 'HAPPINESS_DAY':case 'HAPPINESS_NIGHT':return 'Friendship'+(code==='HAPPINESS_DAY'?' · day':code==='HAPPINESS_NIGHT'?' · night':'')+' (threshold not in export)';
 default:return code+' · export value '+String(v??'unknown')+(e.item_name?' · '+e.item_name:'')+' (verify detailed requirements)';
 }}
function itemLinks(idx,itemId){const item=idx.it.get(itemId);if(!item)return null;const match=/^(TM|HM)\s*-\s*(.+)$/i.exec(item.name);const candidates=match?[...idx.mv.values()].filter(m=>norm(m.name)===norm(match[2])):[];return {item,held:idx.holders.get(itemId)||[],evolutions:idx.evolutionItems.get(itemId)||[],machine:candidates.length===1?{kind:match[1],move:candidates[0],learners:(idx.learners.get(candidates[0].id)||[]).filter(x=>x.record.type==='TM??')}:null,machineUnresolved:!!match&&candidates.length!==1};}
// A holder's encounter areas are candidate farming locations, not proof of a held item at each encounter.
function holderLocations(idx,itemId){
 const link=itemLinks(idx,itemId);if(!link)return [];
 const unique=new Map();for(const h of link.held)if(!unique.has(h.species.id))unique.set(h.species.id,h.species);
 return [...unique.values()].map(species=>{
  const areas=new Map();
  for(const l of list(species.locations)){
   const region=String(l.region_name??'').trim(),area=String(l.location_name_full||l.location_name||'').trim();if(!region||!area)continue;
   const key=JSON.stringify([region,area]);if(!areas.has(key))areas.set(key,{region,area,methods:new Set(),seasons:new Set()});
   const a=areas.get(key);if(typeof l.type==='string'&&l.type.trim())a.methods.add(l.type.trim());if(typeof l.season==='string'&&l.season.trim())a.seasons.add(l.season.trim());
  }
  return {speciesId:species.id,name:species.name,obtainable:species.obtainable===true,areas:[...areas.values()].map(a=>({region:a.region,area:a.area,methods:[...a.methods].sort(),seasons:[...a.seasons].sort()})).sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area))};
 }).sort((a,b)=>a.name.localeCompare(b.name)||a.speciesId-b.speciesId);
}
function collectionCount(idx,tracked,kind){const map=kind==='items'?idx.it:idx.sp;let marked=0,available=0,availableMarked=0;for(const [k,p] of map){let r=tracked[String(k)];if(r?.collected===true)marked++;if(kind==='species'&&p.obtainable===true){available++;if(r?.collected===true)availableMarked++}}return {total:map.size,marked,available,availableMarked};}
function record(input,idx){if(!['items','species'].includes(input.kind)||!id(input.id)||!(input.kind==='items'?idx.it:idx.sp).has(input.id))throw Error('Unknown catalog record');const quantity=Number(input.quantity);if(!Number.isSafeInteger(quantity)||quantity<0||quantity>1e9)throw Error('Quantity must be a nonnegative whole number');return {collected:input.collected===true,quantity,note:String(input.note??'').slice(0,500)}}
const acquisitionMethods=Object.freeze(["Shop","Wild held item","Thief / Covet","Pickup ability","Direct wild reward","Rock Smash reward","Repeatable NPC reward","Ground item","Hidden item","NPC gift","Reward","Crafting","Other"]);
// Community leads only: separate from the imported catalog and local observations.
const communityFarmData={"shards":[["Blue Shard","Clamperl"],["Green Shard","Relicanth"],["Yellow Shard","Chinchou"],["Red Shard","Corsola"],["Heart Scale","Luvdisc"]],"regions":[["Kanto",["Old Amber","Dome Fossil","Helix Fossil"],["Kindle Road","Mt. Ember"]],["Johto",["Old Amber","Dome Fossil","Helix Fossil"],["Violet City","Ruins of Alph","Dark Cave","Cliff Cave"]],["Hoenn",["Claw Fossil","Root Fossil"],["Granite Cave","Route 115","Route 114","Route 111","Seafloor Cavern"]],["Sinnoh",["Armor Fossil","Skull Fossil"],["Turnback Cave"]],["Unova",["Cover Fossil","Plume Fossil"],["Undella Bay","Route 13","Giant Chasm","Route 15","Route 4","Pinwheel Forest","Dreamyard"]]]};
const pickupAreaLeads=[["Kanto","Route 10",["Magnet","Metal Coat"]],["Kanto","Route 12",["Sun Stone","Sharp Beak"]],["Kanto","Route 13",["Sun Stone","Metal Powder","Sharp Beak"]],["Kanto","Route 15",["Sun Stone","Metal Powder","Sharp Beak"]],["Kanto","Route 21",["Sun Stone","Miracle Seed"]],["Kanto","Berry Forest",["Dawn Stone","Leaf Stone","Leftovers","Miracle Seed","Sun Stone"]],["Kanto","Icefall Cave",["Big Pearl","King's Rock","Mystic Water","NeverMeltIce","Pearl","Stardust","Star Piece","Water Stone"]],["Kanto","Mt. Moon",["Everstone","Moon Stone","Hard Stone","Big Mushroom","TinyMushroom"]],["Kanto","Power Plant",["Light Ball","Magnet","Metal Coat","Thunder Stone"]],["Hoenn","Fiery Path",["Fire Stone"]],["Hoenn","Granite Cave",["Metal Coat","Energy Root"]],["Hoenn","Route 129",["Star Piece"]],["Hoenn","Hoenn Victory Road",["Metal Coat","Black Belt","Energy Root"]],["Unova","Celestial Tower",["Nugget"]],["Unova","Dragonspiral Tower",["Nugget","Dragon Scale","Dragon Fang","Rare Bone","Black Belt"]],["Unova","Giant Chasm (Forest)",["Everstone","TinyMushroom"]],["Unova","Undella Bay",["Yellow Shard","Red Shard","Dragon Scale","Big Pearl","Mystic Water","Stardust","Star Piece"]],["Unova","Undella Town",["Yellow Shard","Red Shard","Dragon Scale","Big Pearl","Mystic Water","Stardust","Star Piece"]],["Sinnoh","Route 201",["Chople Berry","Potion"]],["Sinnoh","Route 202",["Yache Berry","Repel","Poké Ball"]],["Johto","Route 29",["Chilan Berry","Plain Bitter Seed","Honey","Potion","Poké Ball"]]];
const evolutionHolderLeads=[["Moon Stone",["Clefairy","Clefable","Jigglypuff","Cleffa","Lunatone"]],["Sun Stone",["Sunkern","Solrock"]],["Metal Coat",["Magnemite","Beldum"]],["Everstone",["Geodude","Graveler"]]];
// Only link unique, exact same-region names; sector names and ambiguous matches stay as text.
function farmingAreaReference(routes,region,area){
 if(typeof region!=='string'||!region.trim()||typeof area!=='string'||!area.trim())return null;
 const matches=list(routes).filter(x=>norm(x.region)===norm(region)&&norm(x.name)===norm(area)&&typeof x.id==='string'&&x.id.trim());
 return matches.length===1?matches[0].id:null;
}
function rockSmashStops(routes,itemName,region){
 const ref=communityFarmingReferences(itemName).find(x=>x.region===region&&x.method==='Rock Smash encounter — possible held fossil');
 return ref?ref.areas.map(area=>({area,id:farmingAreaReference(routes,region,area)})):[];
}
function rockSmashItinerary(routes,itemName,region,start,stops,tools){
 const local=list(routes).filter(x=>x.region===region),byId=new Map(local.map(x=>[x.id,x])),allowed=new Set(rockSmashStops(local,itemName,region).map(x=>x.id).filter(Boolean));
 if(!byId.has(start)||!Array.isArray(stops)||!stops.length||stops.length>allowed.size||new Set(stops).size!==stops.length||stops.some(x=>!allowed.has(x)))throw Error('Choose a same-region start and unique listed farming stops');
 let previous=start;const legs=[];
 for(const id of stops){const path=tools.referencePath(local,previous,id);legs.push({from:previous,to:id,status:path.status,steps:path.steps.map(s=>({from:s.from,to:s.to,name:s.name,direction:s.direction,requires:s.requires})),required:path.required,unknownRequirements:path.unknownRequirements,throughWarnings:path.throughWarnings});previous=id;}
 return {region,itemName,start,stops:[...stops],legs,allLinked:legs.every(x=>x.status==='Source-listed chain'),notice:'Area-level reference only; verify Rock Smash use, progression, access and individual rocks. No confirmed walking time, respawn timer or reward rate. A missing chain requires a separately confirmed transfer.'};
}
function communityFarmingReferences(itemName){
 const q=norm(itemName),out=[];
 for(const [item,species] of communityFarmData.shards)if(norm(item)===q)out.push({item,method:'Possible wild held item',species,region:null,areas:[],sources:["https://forums.pokemmo.com/index.php?%2Ftopic%2F111967-pokemmo-item-dex-2nd-edition%2F=&comment=1738707&do=findComment"],status:'Community Item Dex; verify current holder and encounter. Rate unknown.'});
 for(const [region,items,areas] of communityFarmData.regions)for(const item of items)if(norm(item)===q)out.push({item,method:'Rock Smash encounter — possible held fossil',species:null,region,areas:[...areas],sources:["https://forums.pokemmo.com/index.php?%2Ftopic%2F199277-guide-every-region-fossil-guide-kanto-johto-hoenn-sinnoh-unova%2F=&comment=2234084&do=findComment","https://forums.pokemmo.com/index.php?%2Ftopic%2F195578-fossil-farming-rework-proposal-supported-by-75-total-players-as-of-february-9-2026%2F=&comment=2211862&do=findComment"],status:'July 2026 community route and historical regional fossil references; verify access, rock placement and holder. No guarantee per rock or area; rate and cooldown unknown.'});
 const grouped=new Map();
 for(const [region,area,items] of pickupAreaLeads){const item=items.find(x=>norm(x)===q);if(!item)continue;if(!grouped.has(region))grouped.set(region,{item,areas:[]});grouped.get(region).areas.push(area);}
 for(const [region,x] of grouped)out.push({item:x.item,method:'Community Pickup table lead',species:null,region,areas:x.areas,sources:["https://pokemmo.shoutwiki.com/w/index.php?title=Pickup&oldid=70014","https://forums.pokemmo.com/index.php?%2Ftopic%2F199536-changelog-shiny-wars-2026%2F="],status:'Selected community table entries; exact acquisition mechanism (ability or player reward), current availability and rate require in-game verification. July 2026 update rebuilt Johto pools and added Sinnoh pools.'});
 for(const [item,species] of evolutionHolderLeads)if(norm(item)===q)for(const name of species)out.push({item,method:'Historical possible wild held item',species:name,region:null,areas:[],sources:["https://forums.pokemmo.com/index.php?%2Ftopic%2F111967-pokemmo-item-dex-2nd-edition%2F=&comment=1695781&do=findComment","https://forums.pokemmo.com/index.php?%2Ftopic%2F51560-pokemmo-guide-implemented-pokemon-locations-held-items%2F=&comment=1028170&do=findComment"],status:'Historical community holder lead; compare with current imported Pokédex. Rate unknown.'});
 return out;
}
function acquisition(input,idx){const item=Number(input.itemId);if(!id(item)||!idx.it.has(item))throw Error('Unknown item');if(!acquisitionMethods.includes(input.method))throw Error('Choose acquisition method');let location=String(input.location??'').trim(),source=String(input.source??'').trim(),note=String(input.note??'').trim(),region=String(input.region??'').trim();if(!location||!source||location.length>200||source.length>500||note.length>1000||region.length>80)throw Error('Location and source required');return {itemId:item,method:input.method,region,location,source,note,verification:input.confirmed===true?'Player confirmed':'Unverified reference'};}
function acquisitionCoverage(idx,notes=[],routes=[]){
 const nameKey=s=>String(s??'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
 const names=new Map(),records=new Map(),unmatched=[];
 for(const item of idx.it.values()){const key=nameKey(item.name),ids=names.get(key)||[];ids.push(item.id);names.set(key,ids);records.set(item.id,{item,held:[],routes:[],confirmed:[],references:[]})}
 for(const [itemId,holders] of idx.holders){const x=records.get(itemId);if(!x)continue;const by=new Map();for(const h of holders)by.set(h.species.id,h.species);x.held=[...by.values()]}
 for(const r of list(routes))for(const x of list(r.items)){if(x.identityUnknown===true){unmatched.push({route:r.name,name:x.name,reason:'Unresolved source identity'});continue}const ids=names.get(nameKey(x.name))||[];if(ids.length!==1){unmatched.push({route:r.name,name:x.name,reason:ids.length?'Ambiguous item name':'No matching official item'});continue}records.get(ids[0]).routes.push({region:r.region,area:r.name,floor:x.floor,location:x.location,kind:x.kind,source:r.source?.url})}
 for(const note of list(notes)){const r=records.get(note.itemId);if(!r)continue;(note.verification==='Player confirmed'?r.confirmed:r.references).push(note)}
 const counts={total:records.size,withEvidence:0,noEvidence:0,withLocation:0,withConfirmed:0,withHeld:0,withRoute:0,withReference:0};
 for(const r of records.values()){r.hasEvidence=!!(r.held.length||r.routes.length||r.confirmed.length||r.references.length);r.hasLocation=!!(r.routes.length||r.confirmed.length||r.references.length||r.held.some(p=>list(p.locations).length));if(r.hasEvidence)counts.withEvidence++;else counts.noEvidence++;if(r.hasLocation)counts.withLocation++;if(r.confirmed.length)counts.withConfirmed++;if(r.held.length)counts.withHeld++;if(r.routes.length)counts.withRoute++;if(r.references.length)counts.withReference++}
 return {records,counts,unmatched};
}
function acquisitionMatches(r,filter='all',query=''){
 if(!r)return false;
 const method=typeof filter==='string'&&filter.startsWith('method:')?filter.slice(7):null;
 if(method!==null?!acquisitionMethods.includes(method):!['all','noEvidence','noLocation','confirmed','held','route','reference'].includes(filter))throw Error('Invalid acquisition filter');
 if(method!==null){const q=norm(query);return [...r.confirmed,...r.references].some(x=>x.method===method&&(!q||[x.region,x.location,x.method].some(v=>norm(v).includes(q))));}
 if(filter==='noEvidence'&&r.hasEvidence||filter==='noLocation'&&r.hasLocation||filter==='confirmed'&&!r.confirmed.length||filter==='held'&&!r.held.length||filter==='route'&&!r.routes.length||filter==='reference'&&!r.references.length)return false;
 const q=norm(query);if(!q)return true;
 const scoped=['held','route','confirmed','reference'].includes(filter);
 const noteValues=x=>[x.region,x.location,x.method];
 const values=[
  ...(!scoped||filter==='route'?r.routes.flatMap(x=>[x.region,x.area,x.floor,x.location,x.kind]):[]),
  ...(!scoped||filter==='confirmed'?r.confirmed.flatMap(noteValues):[]),
  ...(!scoped||filter==='reference'?r.references.flatMap(noteValues):[]),
  ...(!scoped||filter==='held'?r.held.flatMap(p=>[p.name,...list(p.locations).flatMap(x=>[x.region_name,x.location_name,x.location_name_full])]):[]),
 ];
 return values.some(x=>norm(x).includes(q));
}
function speciesCoverage(idx){
 const records=new Map(),counts={total:idx.sp.size,direct:0,evolution:0,neither:0,obtainable:0,obtainableUnresolved:0,notMarked:0};
 const locations=p=>list(p.locations).filter(l=>String(l.location_name_full||l.location_name||'').trim());
 for(const p of idx.sp.values()){
  const direct=locations(p),ancestors=[],seen=new Set([p.id]),queue=[{id:p.id,steps:[]}];
  for(let i=0;i<queue.length;i++){const node=queue[i];for(const {species,record} of idx.incoming.get(node.id)||[]){if(seen.has(species.id))continue;seen.add(species.id);const steps=[{from:species.id,to:node.id,record},...node.steps];queue.push({id:species.id,steps});const source=locations(species);if(source.length)ancestors.push({species,steps,locations:source})}}
  const obtainable=p.obtainable===true,hasEvidence=!!(direct.length||ancestors.length);
  if(direct.length)counts.direct++;if(ancestors.length)counts.evolution++;if(!hasEvidence)counts.neither++;if(obtainable){counts.obtainable++;if(!hasEvidence)counts.obtainableUnresolved++}else counts.notMarked++;
  records.set(p.id,{species:p,direct,ancestors,obtainable,hasEvidence});
 }
 return {records,counts};
}
function speciesMatches(r,filter='all',query=''){
 if(!r)return false;if(!['all','direct','evolution','evolutionOnly','noEvidence','obtainableUnresolved','notMarked'].includes(filter))throw Error('Invalid Pokémon acquisition filter');
 if(filter==='direct'&&!r.direct.length||filter==='evolution'&&!r.ancestors.length||filter==='evolutionOnly'&&(r.direct.length||!r.ancestors.length)||filter==='noEvidence'&&r.hasEvidence||filter==='obtainableUnresolved'&&(!r.obtainable||r.hasEvidence)||filter==='notMarked'&&r.obtainable)return false;
 const q=norm(query);if(!q)return true;
 const locs=filter==='direct'?r.direct:filter==='evolution'||filter==='evolutionOnly'?r.ancestors.flatMap(x=>x.locations):[...r.direct,...r.ancestors.flatMap(x=>x.locations)];
 return locs.some(l=>[l.region_name,l.location_name,l.location_name_full,l.type,l.season].some(x=>norm(x).includes(q)))||(filter!=='direct'&&r.ancestors.some(a=>norm(a.species.name).includes(q)));
}
// Keep every exported record, including conditions, and never convert rarity labels to rates.
function huntLocations(species){
 const groups=new Map(),unlocated=[];
 for(const record of list(species?.locations)){
  if(!record||typeof record!=='object')continue;
  const area=record.location_name_full||record.location_name,region=record.region_name;
  if(typeof area!=='string'||!area.trim()||typeof region!=='string'||!region.trim()){unlocated.push(record);continue}
  const key=JSON.stringify([region,area]);if(!groups.has(key))groups.set(key,{key,region,area,records:[]});
  groups.get(key).records.push(record);
 }
 return {groups:[...groups.values()].sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area)),unlocated};
}
function huntEncounterText(l){
 const show=v=>v===null||v===undefined||v===''?'Unknown':typeof v==='object'?JSON.stringify(v):String(v);
 return [show(l.type),'Lv '+show(l.min_level)+'–'+show(l.max_level),'Season: '+show(l.season),'Morning / day / night: '+[l.rarity_morning,l.rarity_day,l.rarity_night].map(show).join(' / '),...(l.is_horde_3x===true?['3× horde listed']:[]),...(l.is_horde_5x===true?['5× horde listed']:[]),...Object.entries(l).filter(([k,v])=>/weather|lure|swarm|phenomen|time|require|condition|rate|chance|probability/i.test(k)&&v!==null&&v!==undefined&&v!=='').map(([k,v])=>k+': '+show(v))].join(' · ');
}
// Only a literal percentage with explicit units is sortable. Bare numbers and rarity labels remain unknown.
function huntListedPercent(record,time){
 if(!['morning','day','night'].includes(time))return null;
 const value=record['rarity_'+time];
 if(typeof value!=='string'||!/^\s*(?:\d+(?:\.\d+)?|\.\d+)\s*%\s*$/.test(value))return null;
 const n=Number(value.trim().slice(0,-1).trim());return n>=0&&n<=100?n:null;
}
function huntLocationFilters(species,input={}){
 const q=huntLocations(species),values=q.groups.flatMap(g=>g.records),options={
  regions:[...new Set(q.groups.map(g=>g.region))].sort(),
  methods:[...new Set(values.map(l=>l.type).filter(v=>typeof v==='string'&&v.trim()))].sort(),
  seasons:[...new Set(values.map(l=>l.season).filter(v=>typeof v==='string'&&v.trim()))].sort()
 };
 const filters={region:options.regions.includes(input.region)?input.region:'',method:options.methods.includes(input.method)?input.method:'',season:options.seasons.includes(input.season)?input.season:'',horde:['3','5'].includes(input.horde)?input.horde:'all',time:['morning','day','night'].includes(input.time)?input.time:'',sort:input.sort==='percent'?'percent':'area'};
 const groups=q.groups.filter(g=>!filters.region||g.region===filters.region).map(g=>{
  const records=g.records.filter(l=>(!filters.method||l.type===filters.method)&&(!filters.season||l.season===filters.season)&&(filters.horde==='all'||filters.horde==='3'&&l.is_horde_3x===true||filters.horde==='5'&&l.is_horde_5x===true));
  const listed=records.map(l=>huntListedPercent(l,filters.time)).filter(n=>n!==null);
  return {...g,records,highestListedPercent:listed.length?Math.max(...listed):null};
 }).filter(g=>g.records.length);
 if(filters.sort==='percent'&&filters.time)groups.sort((a,b)=>(b.highestListedPercent??-1)-(a.highestListedPercent??-1)||a.region.localeCompare(b.region)||a.area.localeCompare(b.area));
 return {...q,totalGroups:q.groups.length,groups,options,filters,numericGroups:groups.filter(g=>g.highestListedPercent!==null).length};
}
// Area-first view of imported Safari/Great Marsh records. No inferred rotations or rates.
function safariAreas(idx){
 const areas=new Map();
 for(const p of idx.sp.values())for(const g of huntLocations(p).groups){
  if(!/\b(?:safari zone|(?:johto|kanto|hoenn) safari|great marsh)\b/i.test(g.area))continue;
  if(!areas.has(g.key))areas.set(g.key,{key:g.key,region:g.region,area:g.area,gate:/\bsafari zone gate\b/i.test(g.area),species:[]});
  areas.get(g.key).species.push({id:p.id,name:p.name,obtainable:p.obtainable===true,records:g.records});
 }
 return [...areas.values()].sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area)).map(g=>({...g,species:g.species.sort((a,b)=>a.name.localeCompare(b.name)||a.id-b.id)}));
}
function safariAreaView(area,{method='',time='',query='',sort='name'}={}){
 if(!area)return {rows:[],methods:[],time:'',method:''};
 const methods=[...new Set(area.species.flatMap(p=>p.records.map(l=>l.type).filter(v=>typeof v==='string'&&v.trim())))].sort();
 method=methods.includes(method)?method:'';time=['morning','day','night'].includes(time)?time:'';
 const needle=String(query||'').trim().toLowerCase();
 const rows=area.species.filter(p=>!needle||p.name.toLowerCase().includes(needle)||String(p.id)===needle).map(p=>{
  const records=p.records.filter(l=>!method||l.type===method),rates=records.map(l=>huntListedPercent(l,time)).filter(n=>n!==null);
  return {...p,records,highestListedPercent:rates.length?Math.max(...rates):null};
 }).filter(p=>p.records.length);
 if(sort==='percent'&&time)rows.sort((a,b)=>(b.highestListedPercent??-1)-(a.highestListedPercent??-1)||a.name.localeCompare(b.name)||a.id-b.id);
 return {rows,methods,time,method};
}
function integrityAudit(idx){
 const issues=[],add=(kind,id,reference,reason)=>issues.push({kind,id,reference,reason});
 for(const p of idx.sp.values()){
  for(const e of list(p.evolutions)){if(id(e.id)&&!idx.sp.has(e.id))add('species',p.id,e.id,'Missing evolution target');if(/ITEM/.test(e.type||'')&&id(e.val)&&!idx.it.has(e.val))add('species',p.id,e.val,'Missing evolution item')}
  for(const h of list(p.held_items))if(id(h.id)&&!idx.it.has(h.id))add('species',p.id,h.id,'Missing held item');
  for(const m of list(p.moves))if(id(m.id)&&!idx.mv.has(m.id))add('species',p.id,m.id,'Missing move');
  const forms=new Set();for(const f of list(p.forms)){if(forms.has(f.form_id))add('species',p.id,f.form_id,'Duplicate form ID');forms.add(f.form_id)}
 }
 for(const i of idx.it.values()){const x=itemLinks(idx,i.id);if(x.machineUnresolved)add('item',i.id,i.name,'Missing or ambiguous machine move')}
 return {counts:{species:idx.sp.size,items:idx.it.size,moves:idx.mv.size,issues:issues.length},issues};
}
return {rockSmashStops,rockSmashItinerary,farmingAreaReference,communityFarmingReferences,acquisitionMethods,holderLocations,integrityAudit,index,evolutionText,itemLinks,collectionCount,record,acquisition,acquisitionCoverage,acquisitionMatches,speciesCoverage,speciesMatches,huntLocations,huntEncounterText,huntListedPercent,huntLocationFilters,safariAreas,safariAreaView};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Reference;
