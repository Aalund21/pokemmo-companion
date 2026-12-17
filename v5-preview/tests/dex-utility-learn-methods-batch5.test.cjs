'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('Kanto and Johto utility and starter evolutions keep accurate supplemental move rows',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["venusaur",3,7],["charizard",6,4],["blastoise",9,6],["meganium",154,7],["feraligatr",160,5],["dragonite",149,5],["raichu",26,6],["butterfree",12,6]]){
  const extra=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);a.equal(extra.length,total);
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.ok(extra.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);count+=total;
 }
 a.equal(count,46);
 const move=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 a.equal(move(6,'Blast Burn','TUTOR').power,150);
 a.equal(move(160,'Waterfall','MACHINE').accuracy,100);
 a.equal(move(149,'Heal Bell','TUTOR').pp,5);
 a.equal(move(26,'Magnet Rise','TUTOR').accuracy,null);
 a.equal(move(12,'String Shot','TUTOR').pp,40);
});
