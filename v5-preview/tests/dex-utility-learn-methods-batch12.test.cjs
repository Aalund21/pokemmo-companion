'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six catching-support cards expose matched field, status and supplemental moves',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["poliwag",60,7],["poliwhirl",61,6],["poliwrath",62,7],["politoed",186,7],["wooper",194,7],["luxray",405,7]]){
  const extra=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);a.equal(extra.length,total);
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.ok(extra.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);count+=total;
 }
 a.equal(count,41);
 const m=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 a.equal(m(60,'Encore','MACHINE').pp,5);
 for(const id of [62,186])a.equal(m(id,'Hypnosis','TUTOR').accuracy,60);
 a.equal(m(194,'Recover','EGG').pp,5);
 a.equal(m(405,'Thunder Wave','MACHINE').accuracy,90);
});
