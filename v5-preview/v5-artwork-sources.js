/* Artwork provenance and release status. No external image requests or copied assets. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5ArtworkSources=api})(globalThis,function(){
'use strict';
const entries=[
 {id:'interface',name:'Original companion interface symbols',status:'bundled',scope:'Neutral UI symbols only, not game artwork.',url:null},
 {id:'maps',name:'Original recorded map diagrams',status:'bundled-partial',scope:'Striaton Gym and Relic Castle; no copied game textures or complete collision grids.',url:null},
 {id:'local',name:'Player-imported game resource exports',status:'private-only',scope:'Reviewed local artwork; never included in hosted build or shared with other players.',url:'https://pokemmo.com/en/video_policy/'},
 {id:'pokeapi',name:'PokéAPI sprites collection',status:'rights-review',scope:'Potential separate source for Pokémon and item images. Public download availability is not confirmation of rights to redistribute underlying artwork.',url:'https://github.com/PokeAPI/sprites/blob/master/LICENCE.txt'},
 {id:'provider',name:'Community notification route illustrations',status:'reference-only',scope:'Original report link when configured; no image copied or proxied.',url:'https://alpha.pokemmotools.org/'}
];
function catalog(){return entries.map(x=>({...x}))}
function status(id){return entries.find(x=>x.id===id)?.status||'unknown'}
function bundled(id){return ['bundled','bundled-partial'].includes(status(id))}
// Individually verified species-level references; never assume exported form IDs are National Dex IDs.
const galleries={Ariados:'https://pokemondb.net/artwork/ariados',Lucario:'https://pokemondb.net/artwork/lucario'};
function gallery(name){return typeof name==='string'&&Object.hasOwn(galleries,name)?galleries[name]:null}
const credit='Pokémon artwork © The Pokémon Company. Image source: PokéAPI. Unofficial fan companion; not affiliated or endorsed.';
const key=s=>typeof s==='string'?s.normalize('NFC').trim().toLowerCase().replace(/’/g,"'"):'';
function officialReference(name,nationalNames,variant='normal'){
 if(!['normal','shiny','alpha','shiny-alpha'].includes(variant))return null;
 if(!Array.isArray(nationalNames)||nationalNames.length!==649||!key(name))return null;
 const hits=nationalNames.map((n,i)=>({name:n,id:i+1})).filter(n=>key(n.name)===key(name));
 if(hits.length!==1)return null;
 const id=hits[0].id,shiny=variant==='shiny'||variant==='shiny-alpha',alpha=variant==='alpha'||variant==='shiny-alpha';
 return {id,name:hits[0].name,url:'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/'+(shiny?'shiny/':'')+id+'.png',credit,variant,alpha,shiny,appearance:(shiny?'Shiny species reference':'Standard species reference')+(alpha?' · illustrative Alpha aura':'')+'; not a verified in-game form or encounter appearance.'};
}
function markup(ref,size=112,{captions=true}={}){
 if(!ref||!Number.isInteger(ref.id)||ref.id<1||ref.id>649||![42,88,112,160].includes(size))return '';
 const expected='https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/'+(ref.shiny?'shiny/':'')+ref.id+'.png';
 if(ref.url!==expected)return '';
 const e=x=>String(x).replace(/[&<>"']/g,z=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[z]));
 return '<span data-official-art="'+ref.id+'" data-art-variant="'+e(ref.variant)+'" style="display:inline-flex;flex-direction:column;align-items:center;max-width:100%;vertical-align:middle"><img src="'+expected+'" alt="'+e(ref.name+' '+(ref.shiny?'shiny ':'')+'species reference')+'" width="'+size+'" height="'+size+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" style="object-fit:contain;max-width:100%;height:auto;'+(ref.alpha?'filter:drop-shadow(0 0 6px #df3535) drop-shadow(0 0 3px #ed6060);':'')+'">'+(captions?((ref.alpha?'<small>Alpha · illustrative aura</small>':'')+'<small title="'+e(credit)+'">© The Pokémon Company · PokéAPI</small>'):'')+'</span>';
}
const itemBase='https://raw.githubusercontent.com/PokeAPI/sprites/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/items/';
function itemReference(name,registry){
 const id=registry?.identifier(name);
 if(typeof id!=='string'||!/^[a-z0-9-]+$/.test(id))return null;
 return {name,id,url:itemBase+id+'.png'};
}
function itemMarkup(ref,size=42){
 if(!ref||typeof ref.id!=='string'||!/^[a-z0-9-]+$/.test(ref.id)||ref.url!==itemBase+ref.id+'.png'||![32,42,64,88].includes(size))return '';
 const e=x=>String(x).replace(/[&<>"']/g,z=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[z]));
 return '<span data-item-art="'+e(ref.id)+'" style="display:inline-flex;align-items:center;flex-direction:column;max-width:100%;vertical-align:middle"><img src="'+ref.url+'" alt="'+e(ref.name+' item reference')+'" width="'+size+'" height="'+size+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" style="object-fit:contain;image-rendering:pixelated;max-width:100%;height:auto"><small title="'+e(credit)+'">© Pokémon / PokéAPI</small></span>';
}
// Exact 512px Pokémon HOME egg render, remotely referenced; never bundled or proxied.
const eggURL='https://raw.githubusercontent.com/PokeAPI/sprites/d7b009d97244ac1454f6ef44ed808ad5b9f8edab/sprites/pokemon/other/home/0.png';
function eggMarkup(){return '<span data-dex-egg-art aria-hidden="true" title="Pokémon artwork © The Pokémon Company · PokéAPI"><img src="'+eggURL+'" alt="" width="25" height="25" loading="lazy" decoding="async" referrerpolicy="no-referrer"></span>';}
return {catalog,status,bundled,gallery,officialReference,credit,markup,itemReference,itemMarkup,eggMarkup};
});
