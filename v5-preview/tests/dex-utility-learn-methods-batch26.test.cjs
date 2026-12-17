'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('seven early birds have verified Fly and Defog machine references without changing level-up data',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[16,"pidgey",5],[17,"pidgeotto",5],[18,"pidgeot",5],[163,"hoothoot",5],[164,"noctowl",5],[276,"taillow",6],[277,"swellow",6]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
  const fly=m(id,'Fly','MACHINE');a.deepEqual([fly.power,fly.accuracy,fly.pp],[90,95,15]);
  a.equal(m(id,'Defog','MACHINE').pp,15);
 }
 a.equal(count,37);
 for(const id of [163,164])a.equal(m(id,'Defog','level').level,15);
 for(const id of [276,277])a.equal(m(id,'Twister','TUTOR').pp,20);
});
