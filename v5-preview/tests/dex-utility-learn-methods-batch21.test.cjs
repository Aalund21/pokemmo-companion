'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six cleric and pivot cards show independently matched breed, tutor and machine options',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["happiny",440,8],["chansey",113,8],["blissey",242,6],["audino",531,7],["chinchou",170,6],["lanturn",171,6]]){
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
 for(const id of [440,113,242,531,170,171])a.equal(m(id,'Heal Bell','TUTOR').pp,5);
 a.equal(m(113,'Teleport','MACHINE').pp,20);
 a.equal(m(531,'Healing Wish','EGG').pp,10);
 for(const id of [170,171])a.deepEqual([m(id,'Volt Switch','MACHINE').power,m(id,'Volt Switch','MACHINE').accuracy,m(id,'Volt Switch','MACHINE').pp],[70,100,20]);
 a.equal(rows(242).some(r=>r.name==='Wish'&&r.method==='EGG'),false);
});
