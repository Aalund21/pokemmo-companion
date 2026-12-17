'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('Sinnoh starter breeding cards distinguish Egg moves from Pledge tutors and field TMs',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["turtwig",387,7],["grotle",388,6],["chimchar",390,7],["monferno",391,6],["piplup",393,7],["prinplup",394,6]]){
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
 for(const [id,name] of [[387,'Grass Pledge'],[388,'Grass Pledge'],[390,'Fire Pledge'],[391,'Fire Pledge'],[393,'Water Pledge'],[394,'Water Pledge']])a.deepEqual([m(id,name,'TUTOR').power,m(id,name,'TUTOR').accuracy,m(id,name,'TUTOR').pp],[80,100,10]);
 a.equal(m(387,'Wide Guard','EGG').pp,10);
 a.equal(m(390,'Quick Guard','EGG').pp,15);
 a.equal(m(393,'Yawn','EGG').pp,10);
 for(const id of [388,391,394])a.equal(rows(id).filter(r=>r.method==='EGG').length,0);
});
