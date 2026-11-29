/* Complete location browsing and independent route checkpoints. */
const V5Locations=(function locations(){
 const norm=x=>String(x??'').trim().toLowerCase();
 function browse(idx,{region='',query=''}={}){const rows=[];for(const [key,entries] of idx.places){const [r,name]=JSON.parse(key);if(region&&r!==region||query&&!norm(name).includes(norm(query)))continue;rows.push({key,region:r,name,count:entries.length,species:new Set(entries.map(x=>x.species.id)).size})}return rows.sort((a,b)=>a.region.localeCompare(b.region)||a.name.localeCompare(b.name))}
 function encounters(idx,key,{method='',query='',season='',horde='all'}={}){return (idx.places.get(key)||[]).filter(x=>(!method||x.record.type===method)&&(!query||norm(x.species.name).includes(norm(query)))&&(!season||x.record.season===season)&&(horde==='all'||horde==='3'&&x.record.is_horde_3x===true||horde==='5'&&x.record.is_horde_5x===true));}
 function routeProgress(route,checks){const count=(kind)=>{const a=route[kind]||[];return {total:a.length,done:a.filter(x=>checks[JSON.stringify([route.id,kind,x.id])]===true).length}};return {items:count('items'),trainers:count('trainers')}}
 function checkKey(route,kind,id){if(!['items','trainers'].includes(kind)||!(route[kind]||[]).some(x=>x.id===id))throw Error('Unknown route checkpoint');return JSON.stringify([route.id,kind,id])}
 return {browse,encounters,routeProgress,checkKey};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Locations;
