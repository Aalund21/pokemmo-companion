/* Local artwork candidate and exact item icon mapping. */
const V5Art=(function art(){
 const validId=v=>Number.isSafeInteger(v);
 function itemPath(item){return validId(item?.icon_id)?'sprites/itemicons/'+item.icon_id+'.png':null}
 function speciesPaths(paths,id){if(!validId(id)||id<0)return [];return paths.filter(p=>typeof p==='string'&&new RegExp('^sprites/(?:monstericons|battlesprites)/'+id+'-[a-z0-9-]+\\.png$','i').test(p)).sort()}
 function index(paths){const bySpecies=new Map();for(const path of paths){if(typeof path!=='string')continue;const m=/^sprites\/(monstericons|battlesprites)\/(\d+)(?:-[a-z0-9-]+)?\.png$/i.exec(path);if(!m)continue;const id=Number(m[2]);if(!validId(id))continue;let row=bySpecies.get(id);if(!row)bySpecies.set(id,row=[]);row.push(path)}for(const row of bySpecies.values())row.sort();return bySpecies}
 function coverage(species,items,paths){const idx=index(paths),keys=new Set(paths);return {species:species.map(p=>({id:p.id,name:p.name,candidates:(idx.get(p.id)||[]).length})),items:items.map(p=>({id:p.id,name:p.name,available:keys.has(itemPath(p))}))}}
 function mapping(species,form,variant,path,keys){if(!species||!validId(species.id)||!validId(form)||!Array.isArray(species.forms)||!species.forms.some(x=>x.form_id===form)||!['normal','shiny'].includes(variant)||!(index(keys).get(species.id)||[]).includes(path))throw Error('Choose a listed form and existing species artwork');return {speciesId:species.id,form,variant,path,verification:'Manually selected'}}
 function key(id,form,variant){return [id,form,variant].join(':')}
 function npcSpritePaths(paths,kind='all'){
 if(!['all','trainer','overworld'].includes(kind))throw Error('Invalid sprite class');
 return paths.filter(p=>typeof p==='string'&&/^sprites\/(?:trainersprites|overworldsprites)\/(?:-?\d+\/)?-?\d+(?:-[a-z0-9]+)*\.png$/i.test(p)&&(kind==='all'||p.startsWith('sprites/'+(kind==='trainer'?'trainersprites':'overworldsprites')+'/'))).sort();
}
function npcSpriteLink(route,trainer,path,paths,evidence,confirmed){
 if(!route?.id||!trainer?.id||!route.trainers?.some(t=>t.id===trainer.id)||confirmed!==true||typeof evidence!=='string'||!evidence.trim()||evidence.length>300||!npcSpritePaths(paths).includes(path))throw Error('Confirm the observed NPC appearance and an imported sprite path');
 return {routeId:route.id,trainerId:trainer.id,path,evidence:evidence.trim(),verification:'Manually selected appearance only'};
}
function itemMatch(item,reference){
 if(item?.identityUnknown===true)return null;
 const clean=x=>String(x??'').normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase(),n=clean(item?.name),hits=reference.filter(x=>n&&clean(x.name)===n);
 return hits.length===1&&itemPath(hits[0])?hits[0]:null;
}

 return {itemPath,speciesPaths,mapping,key,index,coverage,npcSpritePaths,npcSpriteLink,itemMatch};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Art;
