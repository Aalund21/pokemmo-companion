'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six added Ice and field cards expose verified non-level choices',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[361,"snorunt",7],[362,"glalie",6],[478,"froslass",5],[215,"sneasel",6],[461,"weavile",5],[207,"gligar",6]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,35);
 const disable=m(361,'Disable','EGG');a.deepEqual([disable.power,disable.accuracy,disable.pp],[null,100,20]);
 a.equal(m(362,'Block','TUTOR').pp,5);
 const fake=m(215,'Fake Out','MACHINE');a.deepEqual([fake.power,fake.accuracy,fake.pp],[40,100,10]);
 a.equal(m(207,'Rock Climb','MACHINE').pp,20);a.equal(m(207,'Tailwind','MACHINE').pp,15);
});
