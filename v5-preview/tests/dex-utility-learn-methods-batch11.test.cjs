'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six backup catchers show verified False Swipe access plus selected egg and tutor methods',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["persian",53,9],["scyther",123,6],["ninjask",291,6],["farfetchd",83,10],["bisharp",625,6],["zangoose",335,9]]){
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
 const m=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 for(const id of [53,123,291,83,625,335])a.deepEqual([m(id,'False Swipe','MACHINE').power,m(id,'False Swipe','MACHINE').accuracy,m(id,'False Swipe','MACHINE').pp],[40,100,40]);
 a.equal(m(53,'Hypnosis','TUTOR').accuracy,60);
 a.equal(m(83,'Covet','TUTOR').pp,25);
 a.equal(m(335,'Final Gambit','EGG').pp,5);
});
