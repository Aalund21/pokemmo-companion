'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('nine catcher, travel and competitive cards expose sourced supplemental methods',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["gallade",475,6],["starmie",121,6],["clefable",36,5],["lucario",448,5],["rotom",479,6],["dragonair",148,5],["togekiss",468,6],["alomomola",594,6],["mienshao",620,5]]){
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
 a.equal(move(475,'False Swipe','MACHINE').pp,40);
 a.equal(move(475,'Hypnosis','TUTOR').accuracy,60);
 a.equal(move(594,'Mirror Coat','EGG').power,null);
 a.equal(move(148,'Dragon Dance','MACHINE').pp,20);
 a.equal(move(468,'Heal Bell','TUTOR').pp,5);
});
