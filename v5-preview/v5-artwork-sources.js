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
return {catalog,status,bundled,gallery};
});
