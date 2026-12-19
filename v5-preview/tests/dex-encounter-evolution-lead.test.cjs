'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),D=require('../v5-starter-dex.js');
const ui=fs.readFileSync(require.resolve('../v5-starter-dex-ui.js'),'utf8');
const lead=ui.slice(ui.indexOf('function encounterEvolutionLead('),ui.indexOf('function evolutionChain('));
function render(parentImport=null,locations=[],hints=[],hasEdge=true){
 const {id,name}={id:18,name:'Pidgeot'};
 const parent={id:17,name:'Pidgeotto',imported:parentImport}, x={id,name,locations,hints}, I=new Map([[17,parent],[id,x]]);
 const national=i=>i===17?{next:hasEdge?[id]:[]}:i===id?{previous:17}:null;
 const links=D.resultEvolutionLookup(I,new Map(),national);
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;');
 return new Function('D','index','evolutionLinks','evolutionLookup','V5Reference','detailReference','V5DexNationalSummary','esc','L','x',lead+'\nreturn encounterEvolutionLead(x,D.encounterCardSnapshot(x).rows)')(
  D,()=>I,()=>links,()=>new Map(),{evolutionText:()=>''},()=>null,{evolutionLevel:()=>null},esc,(url,label)=>'<a href="'+esc(url)+'">'+label+'</a>',x);
}
test('a no-wild detailed card links a reviewed evolution path without claiming exclusivity',()=>{
 const html=render();
 a.match(html,/data-dex-encounter-evolution/);
 a.match(html,/data-dex-result-evolution-target="17"[^>]*>Pidgeotto/);
 a.match(html,/Level 36/);a.match(html,/PokeMMO reference/);
 a.doesNotMatch(html,/only|available today/i);
});
test('wild evidence, separate lure hints, and an explicitly empty imported parent evolution list suppress the fallback',()=>{
 a.equal(render(null,[{location_name:'Somewhere'}]),'');
 a.equal(render(null,[],[{area:'Lure'}]),'');
 a.equal(render({evolutions:[]}), '');
 a.equal(render(null,[],[],false),'');
});
