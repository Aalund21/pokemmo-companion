/* Local artwork candidate and exact item icon mapping. */
const V5Art=(function art(){
 const validId=v=>Number.isSafeInteger(v);
 function itemPath(item){return validId(item?.icon_id)?'sprites/itemicons/'+item.icon_id+'.png':null}
 function speciesPaths(paths,id){if(!validId(id)||id<0)return [];return paths.filter(p=>typeof p==='string'&&new RegExp('^sprites/(?:monstericons|battlesprites)/'+id+'-[a-z0-9-]+\\.png$','i').test(p)).sort()}
 function mapping(species,form,variant,path,keys){if(!species||!validId(species.id)||!validId(form)||!Array.isArray(species.forms)||!species.forms.some(x=>x.form_id===form)||!['normal','shiny'].includes(variant)||!speciesPaths(keys,species.id).includes(path))throw Error('Choose a listed form and existing species artwork');return {speciesId:species.id,form,variant,path,verification:'Manually selected'}}
 function key(id,form,variant){return [id,form,variant].join(':')}
 return {itemPath,speciesPaths,mapping,key};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=V5Art;
