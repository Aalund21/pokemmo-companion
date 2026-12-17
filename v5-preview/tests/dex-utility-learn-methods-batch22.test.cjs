'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six Wish and doubles support cards show independently matched non-level moves',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["togepi",175,7],["togetic",176,6],["skitty",300,7],["delcatty",301,6],["volbeat",313,7],["illumise",314,6]]){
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
 for(const id of [175,176,300,301])a.equal(m(id,'Heal Bell','TUTOR').pp,5);
 a.equal(m(175,'Morning Sun','EGG').pp,5);
 a.equal(m(300,'Wish','EGG').pp,10);
 for(const id of [313,314])a.equal(m(id,'Encore','MACHINE').accuracy,100);
 a.equal(m(313,'Signal Beam','TUTOR').pp,15);
 a.ok(D.selectLearnset(314,null,catalog).rows.some(r=>r.name==='Wish'&&r.level===22));
 a.equal(rows(314).some(r=>r.name==='Wish'),false);
});
