'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('Eevee and five evolutions retain distinct matched breeding, tutor and machine moves',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["eevee",133,11],["vaporeon",134,7],["jolteon",135,7],["flareon",136,7],["espeon",196,7],["umbreon",197,7]]){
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
 a.equal(m(133,'Yawn','EGG').pp,10);
 a.deepEqual([m(133,'Synchronoise','EGG').power,m(133,'Synchronoise','EGG').accuracy,m(133,'Synchronoise','EGG').pp],[120,100,10]);
 for(const id of [133,134,135,136,196,197])a.equal(m(id,'Heal Bell','TUTOR').pp,5);
 a.equal(m(134,'Waterfall','MACHINE').pp,15);
 a.equal(rows(197).filter(r=>r.method==='EGG').length,0);
});
