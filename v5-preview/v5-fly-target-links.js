/* Exact area handoffs only; a reference match never confirms access, spawns, acquisition or tile coordinates. */
(function(root){
'use strict';
function makeTargetIndex(routes,key){
 if(!Array.isArray(routes)||typeof key!=='function')throw Error('Invalid target catalog');
 const nodes=new Map();
 function add(region,area){const id=key(region,area);if(!nodes.has(id))nodes.set(id,{id,region,area});}
 for(const r of routes){add(r.region,r.name);for(const c of r.connections||[])if(c.referenceOnly!==true)add(r.region,c.name)}
 function resolve(region,area){if(typeof region!=='string'||typeof area!=='string'||!region.trim()||!area.trim())return null;try{return nodes.get(key(region,area))||null}catch{return null}}
 function grouped(rows){
  const matched=new Map(),unmatched=new Map();
  for(const x of rows){const n=resolve(x.region,x.area),id=n?.id||JSON.stringify([x.region||'',x.area||'']);const map=n?matched:unmatched;
   if(!map.has(id))map.set(id,{target:n,region:n?.region||x.region||'Unknown region',area:n?.area||x.area||'Unknown area',notes:new Set()});
   if(x.note)map.get(id).notes.add(String(x.note));
  }
  const pack=m=>[...m.values()].map(x=>({...x,notes:[...x.notes]})).sort((a,b)=>a.region.localeCompare(b.region)||a.area.localeCompare(b.area));
  return {matched:pack(matched),unmatched:pack(unmatched)};
 }
 function encounters(species){
  return grouped((species?.locations||[]).map(l=>({region:l.region_name,area:l.location_name_full||l.location_name,note:[l.type,l.season,l.min_level!=null&&l.max_level!=null?'Lv '+l.min_level+'–'+l.max_level:'',l.is_horde_5x?'5× horde':l.is_horde_3x?'3× horde':''].filter(Boolean).join(' · ')})));
 }
 const norm=x=>String(x).normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
 function acquisition(names){
  const wanted=new Set(names.filter(x=>typeof x==='string'&&x.trim()).map(norm)),rows=[];
  for(const r of routes)for(const x of r.items||[]){if(x.identityUnknown===true||!wanted.has(norm(x.name)))continue;
   rows.push({region:r.region,area:r.name,note:[x.name,x.kind,x.floor,x.location,Array.isArray(x.requires)&&x.requires.length?'Requires '+x.requires.join(', '):'',x.requires==null||x.requirementsUnknown===true?'Acquisition requirements not fully reviewed':''].filter(Boolean).join(' · ')});
  }return grouped(rows);
 }
 function event(r,now=Date.now()){
  if(!r||!['Alpha','Swarm','Phenomenon','Legendary'].includes(r.kind))return null;
  const observed=r.observedAt??r.seen,expiry=r.expiresAt??r.ends;
  if(!Number.isFinite(observed)||observed>now)return null;
  const target=resolve(r.region,r.area??r.location);
  const status=r.endedAt||r.caught===true?'Ended / caught':Number.isFinite(expiry)&&expiry>0?(expiry<=now?'Past reported expiry':'Within reported window — verify in game'):'Expiry unknown — verify in game';
  return {target,status,label:r.label??r.species??r.kind,region:r.region,area:r.area??r.location,kind:r.kind,observed};
 }
 return {nodes:[...nodes.values()],resolve,grouped,encounters,acquisition,event};
}
// Only for the bundled, read-only route catalog. Custom/editable catalogs can rebuild explicitly.
const sharedCatalogs=new WeakMap();
function sharedTargetIndex(routes,key){
 if(!Array.isArray(routes)||typeof key!=='function')throw Error('Invalid target catalog');
 let keys=sharedCatalogs.get(routes);
 if(!keys){keys=new WeakMap();sharedCatalogs.set(routes,keys);}
 if(keys.has(key))return keys.get(key);
 const index=makeTargetIndex(routes,key);
 for(const node of index.nodes)Object.freeze(node);
 Object.freeze(index.nodes);Object.freeze(index);
 keys.set(key,index);
 return index;
}
const api={makeTargetIndex,sharedTargetIndex};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.V5FlyTargets=api;
})(globalThis);
