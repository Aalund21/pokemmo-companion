/* Complete location browsing and independent route checkpoints. */
const V5Locations=(function locations(){
 const norm=x=>String(x??'').trim().toLowerCase();
 function browse(idx,{region='',query=''}={}){const rows=[];for(const [key,entries] of idx.places){const [r,name]=JSON.parse(key);if(region&&r!==region||query&&!norm(name).includes(norm(query)))continue;rows.push({key,region:r,name,count:entries.length,species:new Set(entries.map(x=>x.species.id)).size})}return rows.sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name))}
 function encounters(idx,key,{method='',query='',season='',horde='all'}={}){return (idx.places.get(key)||[]).filter(x=>(!method||x.record.type===method)&&(!query||norm(x.species.name).includes(norm(query)))&&(!season||x.record.season===season)&&(horde==='all'||horde==='3'&&x.record.is_horde_3x===true||horde==='5'&&x.record.is_horde_5x===true));}
 function routeProgress(route,checks){const count=(kind)=>{const a=route[kind]||[];return {total:a.length,done:a.filter(x=>checks[JSON.stringify([route.id,kind,x.id])]===true).length}};return {items:count('items'),trainers:count('trainers')}}
 function checkKey(route,kind,id){if(!['items','trainers'].includes(kind)||!(route[kind]||[]).some(x=>x.id===id))throw Error('Unknown route checkpoint');return JSON.stringify([route.id,kind,id])}
 function areaCollection(route,species,dex={},checks={},tools){
 const clean=v=>String(v??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
 const groups=new Map(),names=new Map(),local=Array.isArray(species)?species:[];
 const group=(id,name,obtainable)=>{const k=id===null?'name:'+clean(name):'id:'+id;if(!groups.has(k))groups.set(k,{id,name,obtainable,seen:id!==null&&(dex[id]?.seen===true||dex[id]?.ot===true),ot:id!==null&&dex[id]?.ot===true,rows:[]});return groups.get(k)};
 for(const p of local){const n=clean(p.name),a=names.get(n)||[];a.push(p);names.set(n,a);
  for(const l of p.locations||[]){if(clean(l.region_name)!==clean(route.region)||![l.location_name,l.location_name_full].some(x=>clean(x)===clean(route.name)))continue;
   group(p.id,p.name,p.obtainable??null).rows.push({source:'Imported Pokédex',location:l.location_name_full||l.location_name,method:l.type??null,levelMin:l.min_level??null,levelMax:l.max_level??null,season:l.season??null,rarity:[l.rarity_morning??null,l.rarity_day??null,l.rarity_night??null],hordes:[...(l.is_horde_3x===true?[3]:[]),...(l.is_horde_5x===true?[5]:[])],conditions:Object.entries(l).filter(([k,v])=>/weather|lure|swarm|phenomen|time|require|condition/i.test(k)&&!['rarity_morning','rarity_day','rarity_night'].includes(k)&&v!==null&&v!==undefined&&v!=='').map(([key,value])=>({key,value}))});
  }
 }
 for(const s of route.encounterSectors||[])for(const l of s.lure||[]){if(!l.species)continue;const hits=names.get(clean(l.species))||[],p=hits.length===1?hits[0]:null;
  group(p?.id??null,p?.name??l.species,p?.obtainable??null).rows.push({source:'Area source — lure reference',location:s.name,method:l.method??null,levelMin:l.level??null,levelMax:l.level??null,season:null,rarity:[null,null,null],hordes:[],conditions:[{key:'lure',value:'Listed lure encounter; exact lure type not established'}]});
 }
 const pokemon=[...groups.values()].sort((a,b)=>Number(a.ot)-Number(b.ot)||a.name.localeCompare(b.name)),items=(route.items||[]).map(item=>({item,...tools.completion(route,'items',item,checks),access:tools.requirementStatus(item)}));
 const objectives=tools.completionSummary([route],checks);
 return {pokemon,items,objectives,imported:Array.isArray(species)&&species.length>0,seen:pokemon.filter(p=>p.seen).length,ot:pokemon.filter(p=>p.ot).length,untracked:pokemon.filter(p=>p.id===null).length,missing:pokemon.filter(p=>p.id!==null&&!p.ot).length,hidden:items.filter(x=>x.item.kind==='hidden').length,hiddenDone:items.filter(x=>x.item.kind==='hidden'&&x.done).length};
}
function filterAreaCollection(q,{dex='all',method='',query='',items='all',itemStatus='all'}={}){
 const norm=v=>String(v??'').toLowerCase().trim();
 return {pokemon:q.pokemon.filter(p=>(dex==='all'||dex==='missing'&&p.id!==null&&!p.ot||dex==='unseen'&&p.id!==null&&!p.seen||dex==='ot'&&p.ot||dex==='unknown'&&p.id===null)&&(!query||norm(p.name).includes(norm(query)))&&(!method||p.rows.some(r=>r.method===method))).map(p=>({...p,rows:p.rows.filter(r=>!method||r.method===method)})),items:q.items.filter(x=>(items==='all'||x.item.kind===items)&&(itemStatus==='all'||itemStatus==='remaining'&&!x.done&&!x.excluded||itemStatus==='done'&&x.done||itemStatus==='repeatable'&&x.repeatable))};
}

 return {browse,encounters,routeProgress,checkKey,areaCollection,filterAreaCollection};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Locations;
