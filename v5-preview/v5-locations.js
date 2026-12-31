/* Complete location browsing and independent route checkpoints. */
const V5Locations=(function locations(){
 const norm=x=>String(x??'').trim().toLowerCase();
 function browse(idx,{region='',query=''}={}){const rows=[];for(const [key,entries] of idx.places){const [r,name]=JSON.parse(key);if(region&&r!==region||query&&!norm(name).includes(norm(query)))continue;rows.push({key,region:r,name,count:entries.length,species:new Set(entries.map(x=>x.species.id)).size})}return rows.sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name))}
 function encounters(idx,key,{method='',query='',season='',horde='all'}={}){return (idx.places.get(key)||[]).filter(x=>(!method||x.record.type===method)&&(!query||norm(x.species.name).includes(norm(query)))&&(!season||x.record.season===season)&&(horde==='all'||horde==='3'&&x.record.is_horde_3x===true||horde==='5'&&x.record.is_horde_5x===true));}
 // Safari shortcut uses exact imported location keys, never parent-area guesses.
 function safariAreaInfo(region,name){
  if(typeof name!=='string'||!name.trim()||!['Kanto','Johto','Hoenn','Sinnoh'].includes(region))return null;
  const gate=/\bgate\b/i.test(name),marsh=/\bgreat marsh\b/i.test(name),safari=/\bsafari zone\b|\b(?:johto|kanto|hoenn) safari\b/i.test(name);
  if(!(region==='Sinnoh'?marsh:safari))return null;
  return {gate,site:gate?null:region==='Sinnoh'?'great-marsh':region==='Johto'?'johto-safari':null};
 }
 function safariAreas(idx){return browse(idx).flatMap(x=>{const info=safariAreaInfo(x.region,x.name);return info?[{...x,...info}]:[]})}
 // Rank individual source rows only, not combined species probabilities.
 function safariEncounterOrder(rows,time,percent){
  if(!['morning','day','night'].includes(time))return rows;
  return rows.map((row,i)=>({row,i,rate:percent(row.record,time)})).sort((a,b)=>(b.rate??-1)-(a.rate??-1)||a.i-b.i).map(x=>x.row);
 }
 function routeProgress(route,checks){const count=(kind)=>{const a=(route[kind]||[]).filter(x=>kind!=='items'||x.reportedUnavailable!==true);return {total:a.length,done:a.filter(x=>checks[JSON.stringify([route.id,kind,x.id])]===true).length}};return {items:count('items'),trainers:count('trainers')}}
 function checkKey(route,kind,id){if(!['items','trainers'].includes(kind)||!(route[kind]||[]).some(x=>x.id===id))throw Error('Unknown route checkpoint');return JSON.stringify([route.id,kind,id])}
const locationClean=v=>String(v??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
const locationKey=l=>JSON.stringify([locationClean(l.region_name??l.region),locationClean(l.location_name??l.base),locationClean(l.location_name_full??l.full)]);
function reviewedLocationLink(routes,audit,key,routeId,evidence,confirmed){
 const row=audit.rows.find(x=>x.key===key),r=routes.find(x=>x.id===routeId);
 if(confirmed!==true||!row||!r||locationClean(row.region)!==locationClean(r.region)||typeof evidence!=='string'||!evidence.trim()||evidence.length>300)throw Error('Confirm exact same-region area and record evidence');
 return {key,routeId,evidence:evidence.trim(),confirmed:true};
}
function encounterAssignments(routes,species,links=[]){
 const audit=areaEncounterAudit(routes,species),byKey=new Map(),byRoute=new Map(),stale=[];
 const linksByKey=new Map(),routeRegions=new Map(),auditKeys=new Set(audit.rows.map(r=>r.key));
 for(const link of links){const group=linksByKey.get(link.key)||[];group.push(link);linksByKey.set(link.key,group);}
 for(const route of routes){const regions=routeRegions.get(route.id)||new Set();regions.add(locationClean(route.region));routeRegions.set(route.id,regions);}
 for(const row of audit.rows){const matching=linksByKey.get(row.key)||[],valid=matching.filter(x=>x.confirmed===true&&typeof x.evidence==='string'&&x.evidence.trim()&&routeRegions.get(x.routeId)?.has(locationClean(row.region)));
 if(matching.length){if(matching.length===1&&valid.length===1)byKey.set(row.key,valid[0].routeId);else stale.push(row.key);}
 else if(row.candidates.length===1)byKey.set(row.key,row.candidates[0]);}
 for(const link of links)if(!auditKeys.has(link.key))stale.push(link.key);
 for(const p of Array.isArray(species)?species:[])for(const l of p.locations||[]){const id=byKey.get(locationKey(l));if(!id)continue;const a=byRoute.get(id)||new Map(),rows=a.get(p.id)||[];rows.push(l);a.set(p.id,rows);byRoute.set(id,a);}
 return {audit,byKey,byRoute,stale:[...new Set(stale)]};
}

// A fresh index per all-area summary; preserve source order and duplicate IDs/names.
function collectionSpeciesIndex(species){
 const local=Array.isArray(species)?species:[],names=new Map(),byId=new Map();
 for(const [order,p] of local.entries()){
  const n=locationClean(p.name),a=names.get(n)||[];a.push(p);names.set(n,a);
  const b=byId.get(p.id)||[];b.push({p,order});byId.set(p.id,b);
 }
 return {local,names,byId};
}
function areaPokemon(route,species,dex,assignment,index=null){
 const clean=locationClean,groups=new Map(),{local,names,byId}=index||collectionSpeciesIndex(species);
 const candidates=assignment?[...(assignment.byRoute.get(route.id)?.keys()||[])].flatMap(id=>byId.get(id)||[]).sort((a,b)=>a.order-b.order).map(x=>x.p):local;
 const group=(id,name,obtainable)=>{const k=id===null?'name:'+clean(name):'id:'+id;if(!groups.has(k))groups.set(k,{id,name,obtainable,seen:id!==null&&(dex[id]?.seen===true||dex[id]?.ot===true),ot:id!==null&&dex[id]?.ot===true,rows:[]});return groups.get(k)};
 for(const p of candidates){
  for(const l of assignment?assignment.byRoute.get(route.id)?.get(p.id)||[]:p.locations||[]){if(!assignment&&(clean(l.region_name)!==clean(route.region)||![l.location_name,l.location_name_full].some(x=>clean(x)===clean(route.name))))continue;
   group(p.id,p.name,p.obtainable??null).rows.push({source:'Imported Pokédex',location:l.location_name_full||l.location_name,method:l.type??null,levelMin:l.min_level??null,levelMax:l.max_level??null,season:l.season??null,rarity:[l.rarity_morning??null,l.rarity_day??null,l.rarity_night??null],hordes:[...(l.is_horde_3x===true?[3]:[]),...(l.is_horde_5x===true?[5]:[])],conditions:Object.entries(l).filter(([k,v])=>/weather|lure|swarm|phenomen|time|require|condition/i.test(k)&&!['rarity_morning','rarity_day','rarity_night'].includes(k)&&v!==null&&v!==undefined&&v!=='').map(([key,value])=>({key,value}))});
  }
 }
 for(const s of route.encounterSectors||[])for(const l of s.lure||[]){if(!l.species)continue;const hits=names.get(clean(l.species))||[],p=hits.length===1?hits[0]:null;
  group(p?.id??null,p?.name??l.species,p?.obtainable??null).rows.push({source:'Area source — lure reference',location:s.name,method:l.method??null,levelMin:l.level??null,levelMax:l.level??null,season:null,rarity:[null,null,null],hordes:[],conditions:[{key:'lure',value:'Listed lure encounter; exact lure type not established'}]});
 }
 return [...groups.values()].sort((a,b)=>Number(a.ot)-Number(b.ot)||a.name.localeCompare(b.name));
}
function areaCollection(route,species,dex={},checks={},tools,assignment=null,index=null){
 const pokemon=areaPokemon(route,species,dex,assignment,index),items=(route.items||[]).filter(x=>x.reportedUnavailable!==true).map(item=>({item,...tools.completion(route,'items',item,checks),access:tools.requirementStatus(item)}));
 const objectives=tools.completionSummary([route],checks);
 const historicalItems=(route.items||[]).filter(x=>x.reportedUnavailable===true).map(item=>({item,recorded:checks[JSON.stringify([route.id,'items',item.id])]===true}));
 return {pokemon,items,objectives,historicalItems,imported:Array.isArray(species)&&species.length>0,seen:pokemon.filter(p=>p.seen).length,ot:pokemon.filter(p=>p.ot).length,untracked:pokemon.filter(p=>p.id===null).length,missing:pokemon.filter(p=>p.id!==null&&!p.ot).length,hidden:items.filter(x=>x.item.kind==='hidden').length,hiddenDone:items.filter(x=>x.item.kind==='hidden'&&x.done).length};
}
// A synchronous collection batch shares only encounter assignments and species
// indexes; create a new reader after any import, link or character change.
function createAreaCollectionReader(routes,species,links,dex,checks,tools){
 const assignment=encounterAssignments(routes,species,links),index=collectionSpeciesIndex(species);
 return route=>areaCollection(route,species,dex,checks,tools,assignment,index);
}
// Public reference rows are display-only. Never create local species IDs, OT flags,
// or automatic challenge objectives from a dated public encounter snapshot.
const publicAreaAliases=new Map([
 [JSON.stringify(['hoenn','altering cave']),{id:'hoenn:altering-cave-hoenn',name:'Altering Cave (Hoenn)'}], // routes/hoenn-altering-cave-hoenn.json
 [JSON.stringify(['sinnoh','ruin maniac cave']),{id:'sinnoh:maniac-tunnel',name:'Maniac Tunnel'}], // routes/sinnoh-maniac-tunnel.json: originally Ruin Maniac Cave
 [JSON.stringify(['kanto','viapos chamber']),{id:'kanto:viapois-chamber',name:'Viapois Chamber'}] // Exact historical export spelling; see source-linked chamber record.
]);
function publicEncounterAreaAlias(region,name){
 const alias=publicAreaAliases.get(JSON.stringify([locationClean(region),locationClean(name)]));
 return alias?{...alias}:null;
}
// These previously encounter-only identities now have source-linked canonical
// locations. Explicit allowlist: never treat arbitrary reference IDs as canonical.
const promotedEncounterAreas=new Map([
 ['reference:kanto:one-island','kanto:one-island'],
 ...['monean','liptoo','weepth','dilford','scufib','rixy'].map(n=>['reference:kanto:'+n+'-chamber','kanto:'+n+'-chamber']),
 ['reference:kanto:viapos-chamber','kanto:viapois-chamber']
]);
const promotedEncounterTargets=new Set(promotedEncounterAreas.values());
const promotedEncounterAreaId=id=>promotedEncounterAreas.get(id)||id;
const isPromotedEncounterArea=id=>promotedEncounterTargets.has(id);
// Search-only area records from a dated public directory. Never add these to the
// canonical route graph or manufacture map, trainer, item or access information.
function publicReferenceAreas(routes,region,snapshot){
 const names=new Set(routes.filter(r=>locationClean(r.region)===locationClean(region)).map(r=>locationClean(r.name))),ids=new Set(routes.map(r=>r.id)),out=[];
 for(const name of snapshot?.areas||[]){
  if(typeof name!=='string'||!name.trim()||names.has(locationClean(name)))continue;
  const alias=publicEncounterAreaAlias(region,name);
  if(alias&&routes.filter(r=>r.id===alias.id&&locationClean(r.region)===locationClean(region)&&locationClean(r.name)===locationClean(alias.name)).length===1)continue;
  const id='reference:'+locationClean(region)+':'+locationClean(name).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  if(ids.has(id))continue;
  names.add(locationClean(name));ids.add(id);
  out.push({id,region,name,referenceOnly:true,source:{url:snapshot.source,date:snapshot.snapshotDate},items:[],trainers:[],connections:[]});
 }
 return out;
}
function publicAreaEncounterIndex(routes,dexIndex,D){
 const routesById=new Map(routes.map(r=>[r.id,r]));
 const keys=new Map(),byRoute=new Map(),unmatched=new Set(),ambiguous=new Set();
 for(const route of routes){const k=JSON.stringify([locationClean(route.region),locationClean(route.name)]),list=keys.get(k)||[];list.push(route.id);keys.set(k,list);}
 for(const x of dexIndex.values()){
  if(x.locations?.length)continue;
  for(const l of D.displayEncounterRows(x)){
   const sources=D.publicEncounterSources(l);if(!sources.length)continue;
   const candidates=[...new Set([l.location_name,l.location_name_full].filter(Boolean).flatMap(n=>keys.get(JSON.stringify([locationClean(l.region_name),locationClean(n)]))||[]))];
   // Only these documented aliases; preserve original room/season data and reject competing exact routes.
   const alias=publicAreaAliases.get(JSON.stringify([locationClean(l.region_name),locationClean(l.location_name)]));
   if(alias){const target=routesById.get(alias.id);if(target&&locationClean(target.region)===locationClean(l.region_name)&&locationClean(target.name)===locationClean(alias.name)&&!candidates.includes(alias.id))candidates.push(alias.id);}
   const k=locationKey(l);
   if(candidates.length!==1){(candidates.length?ambiguous:unmatched).add(k);continue;}
   const id=candidates[0],group=byRoute.get(id)||new Map(),p=group.get(x.id)||{id:null,nationalId:x.id,name:x.name,obtainable:null,seen:false,ot:false,referenceOnly:true,rows:[]},rec=D.encounterConditionRecord(l);
   p.rows.push({source:l.reference_snapshot_date?'Public encounter snapshot · '+l.reference_snapshot_date:'Public reviewed encounter reference',location:l.location_name_full||l.location_name,method:rec.method,levelMin:l.min_level??null,levelMax:l.max_level??null,season:rec.season,rarity:[rec.rarity.morning,rec.rarity.day,rec.rarity.night],hordes:rec.hordes,conditions:rec.conditions,sources:[...sources]});
   group.set(x.id,p);byRoute.set(id,group);
  }
 }
 return {byRoute,unmatched,ambiguous};
}
function mergePublicAreaReferences(q,route,reference){
 const publicRows=[...(reference.byRoute.get(route.id)?.values()||[])],pokemon=q.pokemon.map(x=>({...x,rows:[...x.rows]}));
 for(const p of publicRows){
  const matches=pokemon.filter(x=>locationClean(x.name)===locationClean(p.name));
  if(matches.length===1&&matches[0].id===null){matches[0].rows.push(...p.rows);matches[0].referenceOnly=true;matches[0].nationalId=p.nationalId;}
  else if(!matches.length)pokemon.push({...p,rows:[...p.rows]});
 }
 pokemon.sort((a,b)=>Number(a.ot)-Number(b.ot)||a.name.localeCompare(b.name));
 return {...q,pokemon,referenceSpecies:pokemon.filter(x=>x.referenceOnly).length};
}
// A National reference identity and the imported game's internal species ID
// are separate namespaces. Only an actual encounter row can activate a link.
function encounterReferenceKey(kind,id,name){
 return ['public','imported'].includes(kind)&&Number.isSafeInteger(id)&&id>0&&typeof name==='string'&&name.trim()&&name.length<=100?JSON.stringify([kind,id,name]):null;
}
function dexEncounterReferenceKey(x){
 if(!x)return null;
 return x.locations?.length?encounterReferenceKey('imported',x.imported?.id,x.imported?.name):encounterReferenceKey('public',x.id,x.name);
}
function areaEncounterReferenceKey(x){
 if(x?.referenceOnly===true&&x.id===null&&Array.isArray(x.rows)&&x.rows.some(e=>/^Public (?:encounter snapshot|reviewed encounter reference)/.test(e?.source)&&Array.isArray(e.sources)&&e.sources.some(url=>typeof url==='string'&&url.startsWith('https://'))))
  return encounterReferenceKey('public',x.nationalId,x.name);
 if(x?.referenceOnly!==true&&Array.isArray(x?.rows)&&x.rows.some(e=>e?.source==='Imported Pokédex'))return encounterReferenceKey('imported',x.id,x.name);
 return null;
}
function resolveEncounterReference(q,key){
 if(typeof key!=='string'||key.length>400||!Array.isArray(q?.pokemon))return null;
 const hits=q.pokemon.filter(x=>areaEncounterReferenceKey(x)===key);
 return hits.length===1?hits[0]:null;
}
function collectionReadiness(route,checks,tools,snapshot=null,hmEntries=[]){
 const available=snapshot===null?null:snapshot.byRegion?.[route.region]||[],groups=new Map(),clean=x=>String(x??'').toLowerCase().replace(/[^a-z0-9]/g,'').replace(/^bicycle$/,'bike');
 const reference=ability=>{const k=clean(ability),actual=snapshot?.status?.find(x=>x.region===route.region&&clean(x.ability)===k),ref=hmEntries.find(x=>x.region===route.region&&clean(x.ability)===k);return {ability,missing:actual?.missing||['No confirmed access rule'],location:ref?.location??null,badge:ref?.badgeName??null,referenceStatus:ref?.status??null}};
 const rows=(route.items||[]).filter(x=>x.reportedUnavailable!==true).map(item=>{const progress=tools.completion(route,'items',item,checks),access=tools.requirementStatus(item,available);
 const status=progress.conflict?'conflict':progress.done?'done':progress.excluded?'excluded':access.status==='Requirements unknown'?'unknown':access.status==='Not evaluated'?'unevaluated':access.status==='Listed field access met'?'met':'missing';
 const row={item,...progress,access,status,missing:access.missing.map(option=>option.map(reference))};
 const key=item.choiceGroup?'choice:'+item.choiceGroup:'item:'+item.id,a=groups.get(key)||[];a.push(row);groups.set(key,a);return row;});
 const priority=['conflict','done','met','unknown','unevaluated','missing','excluded'],objectives=[...groups.values()].map(rows=>({rows,status:priority.find(s=>rows.some(x=>x.status===s))||'unknown'}));
 const counts=Object.fromEntries(priority.map(k=>[k,objectives.filter(x=>x.status===k).length]));
 return {rows,objectives,counts,evaluated:snapshot!==null};
}
function revisitAreas(routes,checks,tools,snapshot=null,hmEntries=[],species=null,dex={},assignment=null){
 const assigned=assignment||encounterAssignments(routes,species),index=collectionSpeciesIndex(species),imported=Array.isArray(species)&&species.length>0;
 return routes.map(route=>{const q=collectionReadiness(route,checks,tools,snapshot,hmEntries),trainers=(route.trainers||[]).filter(t=>checks[JSON.stringify([route.id,'trainers',t.id])]!==true).length,remaining=q.objectives.length-q.counts.done;
 const pokemon=areaPokemon(route,species,dex,assigned,index),catchable=pokemon.filter(p=>p.id!==null&&p.obtainable===true),unknown=pokemon.filter(p=>p.id===null||p.obtainable!==true&&!p.ot).length;
 return {id:route.id,name:route.name,region:route.region,remaining,trainers,pokemonRemaining:catchable.filter(p=>!p.ot).length,pokemonUnseen:catchable.filter(p=>!p.seen).length,pokemonReview:unknown,pokemonListed:pokemon.length,pokemonImported:imported,hidden:q.rows.filter(x=>x.item.kind==='hidden'&&!x.done&&!x.excluded).length,...q.counts};}).filter(x=>x.remaining||x.trainers||x.pokemonRemaining||x.pokemonReview);
}
function areaEncounterAudit(routes,species){
 const clean=v=>String(v??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase(),index=new Map(),locations=new Map();
 for(const r of routes){const k=JSON.stringify([clean(r.region),clean(r.name)]),a=index.get(k)||[];a.push(r.id);index.set(k,a)}
 let invalid=0;
 for(const p of Array.isArray(species)?species:[])for(const l of p.locations||[]){
 const region=String(l.region_name??'').trim(),base=String(l.location_name??'').trim(),full=String(l.location_name_full??'').trim();
 if(!region||!base&&!full){invalid++;continue}
 const k=JSON.stringify([clean(region),clean(base),clean(full)]),x=locations.get(k)||{region,base,full,species:new Set(),rows:0,methods:new Set()};
 x.rows++;x.species.add(p.id);if(l.type)x.methods.add(l.type);locations.set(k,x);
 }
 const rows=[...locations.entries()].map(([key,x])=>{const candidates=[...new Set([x.base,x.full].filter(Boolean).flatMap(n=>index.get(JSON.stringify([clean(x.region),clean(n)]))||[]))];
 // The old Viapos spelling names the same chamber, not its parent or neighboring ruins.
 if(clean(x.region)==='kanto'&&[x.base,x.full].some(n=>clean(n)==='viapos chamber')){
  const targets=index.get(JSON.stringify(['kanto','viapois chamber']))||[];
  if(targets.length===1&&targets[0]==='kanto:viapois-chamber'&&!candidates.includes(targets[0]))candidates.push(targets[0]);
 }
 return {...x,key,species:x.species.size,methods:[...x.methods].sort(),candidates,status:candidates.length===1?'matched':candidates.length?'ambiguous':'unmatched'}});
 const counts={matched:0,ambiguous:0,unmatched:0};for(const x of rows)counts[x.status]++;
 return {imported:Array.isArray(species)&&species.length>0,invalid,counts,rows:rows.sort((a,b)=>a.region.localeCompare(b.region)||(a.full||a.base).localeCompare(b.full||b.base))};
}

function encounterTags(row){
 const tags=new Set(),method=norm(row.method);
 if(method.includes('lure'))tags.add('lure');
 if(row.hordes?.length)tags.add('horde');
 if(row.season&& !['all','any','none','unknown'].includes(norm(row.season)))tags.add('season');
 for(const c of row.conditions||[]){const k=norm(c.key),v=norm(c.value);if(c.value===false||c.value===0||['','false','none','unknown','not specified','no','0'].includes(v))continue;
 if(k.includes('lure'))tags.add('lure');if(k.includes('weather'))tags.add('weather');if(/swarm|phenomen/.test(k))tags.add('special');if(/time/.test(k))tags.add('time');}
 return [...tags];
}

function filterAreaCollection(q,{dex='all',method='',query='',items='all',itemStatus='all',condition='all',season='',horde='all',itemFloor='',itemAccess='all',readiness=null}={}){
 const match=r=>(!method||r.method===method)&&(!season||r.season===season)&&(horde==='all'||(horde==='any'?r.hordes?.length>0:r.hordes?.includes(Number(horde))))&&(condition==='all'||encounterTags(r).includes(condition));
 const norm=v=>String(v??'').toLowerCase().trim(),needle=query?norm(query):'',ready=new Map((readiness?.rows||[]).map(x=>[x.item.id,x.status])),pokemon=[];
 // Evaluate each matching encounter row once, retaining order and returning a fresh row array.
 for(const p of q.pokemon){
  if(!(dex==='all'||dex==='missing'&&p.id!==null&&!p.ot||dex==='unseen'&&p.id!==null&&!p.seen||dex==='ot'&&p.ot||dex==='unknown'&&p.id===null&&!p.referenceOnly||dex==='reference'&&p.referenceOnly===true)||needle&&!norm(p.name).includes(needle))continue;
  const rows=p.rows.filter(match);if(rows.length)pokemon.push({...p,rows});
 }
 return {pokemon,items:q.items.filter(x=>(!itemFloor||itemFloor==='@unknown'&&!x.item.floor||x.item.floor===itemFloor)&&(itemAccess==='all'||(ready.get(x.item.id)||'unevaluated')===itemAccess)&&(items==='all'||x.item.kind===items)&&(itemStatus==='all'||itemStatus==='remaining'&&!x.done&&!x.excluded||itemStatus==='done'&&x.done||itemStatus==='repeatable'&&x.repeatable))};
}

 return {safariEncounterOrder,safariAreas,safariAreaInfo,browse,encounters,routeProgress,checkKey,areaCollection,createAreaCollectionReader,filterAreaCollection,collectionReadiness,revisitAreas,encounterTags,areaEncounterAudit,encounterAssignments,reviewedLocationLink,publicEncounterAreaAlias,promotedEncounterAreaId,isPromotedEncounterArea,publicReferenceAreas,publicAreaEncounterIndex,mergePublicAreaReferences,dexEncounterReferenceKey,areaEncounterReferenceKey,resolveEncounterReference};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Locations;
