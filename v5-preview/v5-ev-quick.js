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
// Additional documented training entries from the same pinned revision; factual fields only.
// [stat index, species, location, method/conditions, size, EV range or exact EV].
const alternatives={
 Kanto:[
 [0,'Dunsparce','Three Isle Port','Grass',5,5],
 [1,'Kingler / Nidorino / Weepinbell','Route 13','Grass',5,10],
 [2,'Sandslash / Marowak','Victory Road','2F cave',5,10],
 [2,'Magcargo','Mt. Ember','BF4 cave · summer',5,10],
 [2,'Tangela','Route 21','Grass · spring/summer',5,5],
 [2,'Metapod / Kakuna','Pattern Bush','Grass · winter',5,10],
 [2,'Marowak / Onix','Sevault Canyon','Grass · summer',5,'5–10'],
 [3,'Gloom','Bond Bridge','Grass · spring night',5,10],
 [4,'Mantine','Trainer Tower','Surf',5,10],
 [4,'Tentacruel','Route 20','Surf · autumn',5,10],
 [4,'Dewgong','Icefall Cave','Cave',5,10],
 [5,'Persian / Furret / Skiploom','Five Isle Meadow','Grass · check season',5,10],
 [5,'Skiploom','Memorial Pillar','Grass · summer morning/day',5,10],
 [5,'Persian','Water Path','Grass · summer night',5,10]],
 Johto:[
 [0,'Quagsire','Ruins of Alph','Grass · summer night',5,10],
 [0,'Lickitung','Route 44','Grass · autumn · Surf access',5,10],
 [1,'Rhydon / Ursaring','Victory Road','B2F cave',5,10],
 [1,'Kingler','Cliff Cave','Cave · summer',5,10],
 [1,'Arbok','Route 27','Grass · spring morning/day',5,10],
 [2,'Sandslash','Route 26','Grass · winter morning/day',5,10],
 [2,'Sandslash','Route 27','Grass · autumn',5,10],
 [5,'Pidgeotto / Raticate','Route 39','Grass · summer or spring morning/day',5,10],
 [5,'Poliwhirl','Mt. Silver','Surf',5,10],
 [5,'Poliwhirl','Route 44','Surf · winter',5,10]],
 Hoenn:[
 [0,'Sealeo','Shoal Cave','Entrance · winter/spring; BF1 · summer',5,10],
 [0,'Lanturn','Underwater','Route 126 · Dive · winter',5,10],
 [1,'Solrock','Meteor Falls','Surf · morning/day · spring back room; summer entrance; autumn upper; winter lower',5,10],
 [1,'Banette','Sky Pillar','4F cave · winter',5,10],
 [2,'Silcoon / Cascoon','Petalburg Woods','Grass · spring',3,6],
 [3,'Lunatone','Meteor Falls','Surf · night · spring upper; summer entrance; autumn back room; winter lower',5,10],
 [4,'Tentacruel','Seafloor Cavern','Dive · Route 128 · autumn',5,10],
 [4,'Claydol','Sky Pillar','1F cave',5,10],
 [4,'Altaria','Sky Pillar','5F cave · autumn morning/day',5,10],
 [5,'Swellow / Golbat','Route 115','Grass · spring · Swellow day / Golbat night',5,10]],
 Sinnoh:[
 [0,'Gastrodon','Canalave City','Surf',5,10],
 [1,'Swinub / Machoke','Route 211','East grass · winter',5,'6–10'],
 [2,'Graveler','Snowpoint Temple','BF1 Surf · spring · Sturdy',5,10],
 [3,'Golduck','Sendoff Spring','Surf',5,10],
 [4,'Tentacruel / Mantine','Route 223','Surf · winter or night; Mantine summer',5,10],
 [4,'Tentacool','Route 218','Surf · spring',5,10],
 [5,'Poliwhirl','Route 228','Surf',5,10],
 [5,'Golbat','Mt. Coronet','BF1 or 4F south Surf',5,10],
 [5,'Raticate','Route 226','Grass · spring',5,10]],
 Unova:[
 [0,'Marill','Abundant Shrine','Surf · spring',5,10],
 [0,'Amoonguss','Route 10','Dark grass · summer night',5,10],
 [1,'Druddigon','Dragonspiral Tower','1F interior · spring; entry grass · summer',5,10],
 [1,'Mienfoo','Dragonspiral Tower','Outside grass · spring',5,5],
 [1,'Mienfoo / Tranquill','Dragonspiral Tower','Outside grass · autumn; Tranquill morning/day',5,'5–10'],
 [2,'Swadloon','Route 6','Dark grass · spring',5,10],
 [2,'Kakuna / Metapod','Route 12','Dark grass · summer',5,10],
 [2,'Durant','Victory Road','3F spring; 6F autumn; 7F winter · cave',5,10],
 [3,'Litwick','Celestial Tower','2F interior',5,5],
 [3,'Duosion','Route 9','Grass · winter; dark grass · spring morning/day',5,10],
 [3,'Beheeyem','Route 14','Grass · spring night; dark grass · autumn night',5,10],
 [4,'Frillish / Mantine','Undella Bay','Surf · spring; summer morning/day; autumn night',5,'5–10'],
 [5,'Floatzel / Basculin','Route 11','Entryway Surf · Floatzel summer; Basculin winter',5,10],
 [5,'Basculin','Striaton City','Surf · spring/autumn/winter',5,10],
 [5,'Basculin','Dragonspiral Tower','Entryway Surf · spring/summer/autumn',5,10],
 [5,'Rapidash','Route 12','Grass · spring/autumn',5,10],
 [5,'Raticate / Liepard','Dreamyard','Basement dark grass · winter; Liepard night',5,10]]
};
function allRows(region){const base=rows(region),extra=alternatives[region].map(([i,species,area,method,size,ev])=>({stat:stats[i],berry:berries[i],species,area,method,size,ev,reference:'wiki'}));return [...base,...extra].sort((a,b)=>(a.stat==='EXP'?6:stats.indexOf(a.stat))-(b.stat==='EXP'?6:stats.indexOf(b.stat)))}
function correction(current,target){
 if(!Array.isArray(current)||!Array.isArray(target)||current.length!==6||target.length!==6||[...current,...target].some(x=>!Number.isSafeInteger(x)||x<0||x>252)||[current,target].some(a=>a.reduce((s,n)=>s+n,0)>510))throw Error('Enter six whole EV values per spread (0–252, total ≤510)');
 return stats.map((stat,i)=>{const excess=Math.max(0,current[i]-target[i]),count=Math.ceil(excess/10),after=Math.max(0,current[i]-count*10);return {stat,berry:berries[i],current:current[i],target:target[i],count,after,retrain:Math.max(0,target[i]-after)}});
}
return {stats,berries,rows,allRows,correction,source:'https://pokemmo.shoutwiki.com/w/index.php?title=EV_Training&oldid=68849',expSource:'https://pokemmo.info/'};
});
