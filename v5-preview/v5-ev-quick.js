/* Compact EV reference: factual location leads, not verified live encounters.
Source: PokeMMO Wiki EV Training, revision 68849 (2 Oct 2026), CC BY 4.0.
https://pokemmo.shoutwiki.com/w/index.php?title=EV_Training&oldid=68849
EXP location leads: PokeMMO Index https://pokemmo.info/ (reviewed 2026-12-04).
No source images or layouts reproduced. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.V5EVQuick=api})(globalThis,function(){
'use strict';
const stats=['HP','Attack','Defense','Sp. Attack','Sp. Defense','Speed'];
const berries=['Pomeg','Kelpsy','Qualot','Hondew','Grepa','Tamato'];
const locations={
 Kanto:[['Nidorina','Route 14','Grass · Cut · morning/day'],['Seaking','Route 25','Surf'],['Slowbro','Cape Brink','Grass · winter'],['Golduck','Cape Brink','Surf'],['Tentacruel','Trainer Tower','Surf'],['Pidgeotto','Five Isle Meadow','Grass'],['Golduck','Cerulean Cave','Surf']],
 Johto:[['Wobbuffet','Dark Cave','North cave'],['Machoke','Cliff Cave','Cave · summer'],['Slowbro','Cliff Edge Gate','Surf · summer/autumn'],['Flaaffy / Girafarig','Route 43','Grass'],['Tentacruel','Route 26','Surf'],['Poliwhirl','Blackthorn City','Surf'],['Poliwhirl','Mt. Silver','Surf']],
 Hoenn:[['Hariyama / Loudred','Victory Road','1F cave'],['Nuzleaf','Route 119','Grass'],['Torkoal','Magma Hideout','Cave'],['Gloom / Roselia','Route 121','Grass · night / morning/day respectively'],['Tentacruel','Battle Frontier','Surf'],['Linoone / Manectric','Route 118','Grass'],['Tentacruel','Battle Frontier','Surf']],
 Sinnoh:[['Sealeo','Route 230','Surf'],['Rhydon / Machoke','Victory Road','1F cave'],['Weezing','Stark Mountain','Outside grass · spring'],['Golduck','Resort Area','Surf'],['Tentacruel','Pokémon League (Sinnoh)','Surf · night'],['Poliwhirl','Route 227','Surf'],['Camerupt','Stark Mountain','Grass']],
 Unova:[['Stunfisk','Icirrus City','Surf · spring/summer/autumn'],['Bouffalant','Route 10','Dark grass · winter'],['Marowak','Route 15','Grass · winter'],['Golduck','Route 11','Grass · summer night or winter morning/day'],['Gothorita','Route 9','Grass · autumn'],['Basculin','Route 1','Surf'],['Piloswine','Giant Chasm','Dark grass']]
};
function rows(region){if(!Object.hasOwn(locations,region))throw Error('Unknown region');return locations[region].map(([species,area,method],i)=>({stat:stats[i]||'EXP',berry:berries[i]||null,species,area,method,size:5,ev:i<6?10:null,reference:i<6?'wiki':'index'}))}
function correction(current,target){
 if(!Array.isArray(current)||!Array.isArray(target)||current.length!==6||target.length!==6||[...current,...target].some(x=>!Number.isSafeInteger(x)||x<0||x>252)||[current,target].some(a=>a.reduce((s,n)=>s+n,0)>510))throw Error('Enter six whole EV values per spread (0–252, total ≤510)');
 return stats.map((stat,i)=>{const excess=Math.max(0,current[i]-target[i]),count=Math.ceil(excess/10),after=Math.max(0,current[i]-count*10);return {stat,berry:berries[i],current:current[i],target:target[i],count,after,retrain:Math.max(0,target[i]-after)}});
}
return {stats,berries,rows,correction,source:'https://pokemmo.shoutwiki.com/w/index.php?title=EV_Training&oldid=68849',expSource:'https://pokemmo.info/'};
});
