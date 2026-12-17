'use strict';
const test=require('node:test'),a=require('node:assert/strict'),fs=require('node:fs'),D=require('../v5-starter-dex.js');
const ui=fs.readFileSync(require.resolve('../v5-starter-dex-ui.js'),'utf8');
const lead=ui.slice(ui.indexOf('function encounterEvolutionLead('),ui.indexOf('function encounterAreaPanel('));
function render(parentImport=null,locations=[],hints=[],hasEdge=true,useReviewed=true){
 const {id,name}=useReviewed?{id:134,name:'Vaporeon'}:{id:136,name:'Flareon'};
 const parent={id:133,name:'Eevee',imported:parentImport}, x={id,name,locations,hints}, I=new Map([[133,parent],[id,x]]);
 const national=i=>i===133?{next:hasEdge?[id]:[]}:i===id?{previous:133}:null;
 const links=D.resultEvolutionLookup(I,new Map(),national);
 const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;');
 return new Function('D','index','evolutionLinks','evolutionLookup','V5Reference','detailReference','V5DexNationalSummary','esc','L','x',lead+'\nreturn encounterEvolutionLead(x)')(
  D,()=>I,()=>links,()=>new Map(),{evolutionText:()=>''},()=>null,{evolutionLevel:()=>null},esc,(url,label)=>'<a href="'+esc(url)+'">'+label+'</a>',x);
}
test('a no-wild detailed card links a reviewed evolution path without claiming exclusivity',()=>{
 const html=render();
 a.match(html,/data-dex-encounter-evolution/);
 a.match(html,/data-dex-result-evolution-target="133"[^>]*>Eevee/);
 a.match(html,/Use a Water Stone/);a.match(html,/PokeMMO reference/);
 a.doesNotMatch(html,/only|available today/i);
});
test('wild evidence, separate lure hints, and an explicitly empty imported parent evolution list suppress the fallback',()=>{
 a.equal(render(null,[{location_name:'Somewhere'}]),'');
 a.equal(render(null,[],[{area:'Lure'}]),'');
 a.equal(render({evolutions:[]}), '');
 a.equal(render(null,[],[],false),'');
});
