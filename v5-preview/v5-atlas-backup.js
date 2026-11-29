/* Private atlas bundle; validates geometry and remaps map identities on restore. */
const V5AtlasBackup=(function(){
'use strict';
const text=(v,max,required=false)=>{if(typeof v!=='string'||v.length>max||required&&!v.trim())throw Error('Invalid atlas text');return v};
const id=v=>text(v,160,true),types=['image/png','image/jpeg','image/webp'];
function validate(bundle,T,A){
 if(!bundle||bundle.format!=='pokemmo-v5-atlas'||bundle.version!==1||!Number.isFinite(Date.parse(bundle.createdAt))||!Array.isArray(bundle.maps)||!bundle.maps.length||bundle.maps.length>100||!Array.isArray(bundle.links)||bundle.links.length>1000)throw Error('Invalid atlas bundle');
 const seen=new Set();let encoded=0,tiles=0;for(const m of bundle.maps){id(m.id);if(seen.has(m.id))throw Error('Duplicate map identity');seen.add(m.id);text(m.title,120,true);if(!['Kanto','Johto','Hoenn','Sinnoh','Unova'].includes(m.region))throw Error('Invalid map region');text(m.floor,120);text(m.source,500);if(!Number.isInteger(m.width)||!Number.isInteger(m.height)||m.width<1||m.height<1||m.width*m.height>40000000||!types.includes(m.mime)||typeof m.image!=='string'||!m.image.length||m.image.length%4||!/^[A-Za-z0-9+/]*={0,2}$/.test(m.image))throw Error('Invalid map image metadata');encoded+=m.image.length;if(encoded>14*1024*1024)throw Error('Atlas images exceed bundle limit');
 if(!Array.isArray(m.markers)||m.markers.length>1000||!Array.isArray(m.path)||m.path.length>500)throw Error('Invalid annotations');for(const x of m.markers){A.marker(x,x.kind,x.label);if(x.sightingId!==undefined)id(x.sightingId);for(const k of ['collected','required'])if(x[k]!==undefined&&typeof x[k]!=='boolean')throw Error('Invalid marker flags')}A.path(m.path);
 if(m.tileGrid){T.validate(m.tileGrid);tiles+=m.tileGrid.cells.length;if(tiles>200000)throw Error('Atlas exceeds 200,000 tiles')}
 for(const [key,limit] of [['encounterZones',1000],['plotLinks',1000]]){const rows=m[key]||[];if(!Array.isArray(rows)||rows.length>limit||rows.length&&!m.tileGrid)throw Error('Invalid '+key);for(const z of rows){const g=m.tileGrid,inside=(c,r)=>Number.isInteger(c)&&Number.isInteger(r)&&c>=0&&r>=0&&c<g.cols&&r<g.rows;if(!inside(z.accessCol,z.accessRow))throw Error('Invalid interaction tile');if(z.revision!==null&&z.revision!==undefined)id(z.revision);if(key==='plotLinks'){id(z.plotId);if(!inside(z.col,z.row)||Math.abs(z.col-z.accessCol)+Math.abs(z.row-z.accessRow)!==1)throw Error('Invalid plot geometry')}else{ text(z.key,500,true);text(z.label,100,true);if(!inside(z.left,z.top)||!inside(z.right,z.bottom)||z.left>z.right||z.top>z.bottom)throw Error('Invalid encounter zone')}}}
 }
 for(const l of bundle.links){for(const x of [l.from,l.to]){id(x.mapId);if(!Number.isInteger(x.col)||!Number.isInteger(x.row))throw Error('Invalid portal coordinate');text(x.kind,40,true);text(x.label,120,true);if(x.revision!=null)id(x.revision)}if(!Array.isArray(l.requires)||l.requires.length>20||l.requires.some(x=>typeof x!=='string'||!x.trim()||x.length>80))throw Error('Invalid connection requirements');if(l.kind)T.specialLink(l.from,l.to,l.kind,l.requires,l.note,l.encounter)}
 if(!Array.isArray(bundle.flyMaps)||bundle.flyMaps.length>1000||bundle.flyMaps.some(x=>typeof x!=='string'))throw Error('Invalid Fly records');return bundle;
}
function remap(bundle,owner,makeId,T,A){
 validate(bundle,T,A);const ids=new Map(bundle.maps.map(m=>[m.id,id(makeId())]));if(new Set(ids.values()).size!==ids.size)throw Error('Duplicate generated map ID');
 const by=new Map(bundle.maps.map(m=>[m.id,m])),links=[];let skipped=0;for(const l of bundle.links){let valid=true;for(const x of [l.from,l.to]){const m=by.get(x.mapId);try{const p=T.portalRef(m,x);if(p.revision!==x.revision||p.kind!==x.kind||p.label!==x.label)valid=false}catch{valid=false}}if(!valid){skipped++;continue}links.push({...l,from:{...l.from,mapId:ids.get(l.from.mapId)},to:{...l.to,mapId:ids.get(l.to.mapId)}})}
 return {maps:bundle.maps.map(m=>({...m,id:ids.get(m.id),owner})),links,flyMaps:bundle.flyMaps.filter(x=>ids.has(x)).map(x=>ids.get(x)),skipped};
}
return {validate,remap};
})();if(typeof module!=='undefined'&&module.exports)module.exports=V5AtlasBackup;
