'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('Hoenn starters and utility species retain distinct sourced machine, tutor and egg paths',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [name,id,total] of [["swampert",260,6],["blaziken",257,6],["sceptile",254,5],["gyarados",130,5],["meowth",52,5],["munchlax",446,4],["teddiursa",216,5],["abra",63,4]]){
  const extras=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);
  a.equal(extras.length,total);
  a.ok(extras.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+name));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+name));
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
  count+=total;
 }
 a.equal(count,40);
 const move=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 a.equal(move(260,'Hydro Cannon','TUTOR').accuracy,90);
 a.equal(move(257,'Blast Burn','TUTOR').pp,5);
 a.equal(move(254,'Frenzy Plant','TUTOR').power,150);
 a.equal(move(52,'Thief','MACHINE').pp,25);
 a.equal(move(216,'Belly Drum','EGG').power,null);
});
