'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('Catching and support Pokémon preserve verified partial utility moves',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["flaaffy",180,6],["ampharos",181,7],["jumpluff",189,7],["quagsire",195,5],["lapras",131,7],["gengar",94,5],["absol",359,7],["scizor",212,6]]){
  const extra=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);a.equal(extra.length,total);
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.ok(extra.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);count+=total;
 }
 a.equal(count,50);
 const move=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 for(const id of [189,359,212]){
  const swipe=move(id,'False Swipe','MACHINE');
  a.deepEqual([swipe.power,swipe.accuracy,swipe.pp],[40,100,40]);
 }
 a.equal(move(359,'Mean Look','EGG').pp,5);
 a.equal(move(181,'Volt Switch','MACHINE').power,70);
 a.equal(move(131,'Aurora Beam','EGG').accuracy,100);
 a.equal(move(94,'Hypnosis','TUTOR').accuracy,60);
});
