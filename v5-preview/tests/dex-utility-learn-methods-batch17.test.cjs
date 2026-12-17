'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('Johto starter breeding cards distinguish Egg moves from Pledge tutors and field TMs',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["chikorita",152,7],["bayleef",153,6],["cyndaquil",155,7],["quilava",156,6],["totodile",158,7],["croconaw",159,6]]){
  const extra=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);a.equal(extra.length,total);
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.ok(extra.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);count+=total;
 }
 a.equal(count,39);
 const m=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 for(const [id,name] of [[152,'Grass Pledge'],[153,'Grass Pledge'],[155,'Fire Pledge'],[156,'Fire Pledge'],[158,'Water Pledge'],[159,'Water Pledge']])a.deepEqual([m(id,name,'TUTOR').power,m(id,name,'TUTOR').accuracy,m(id,name,'TUTOR').pp],[80,100,10]);
 a.equal(m(152,'Heal Pulse','EGG').pp,10);
 a.equal(m(155,'Extrasensory','EGG').pp,20);
 a.equal(m(158,'Flatter','EGG').accuracy,100);
 for(const id of [153,156,159])a.equal(rows(id).filter(r=>r.method==='EGG').length,0);
});
