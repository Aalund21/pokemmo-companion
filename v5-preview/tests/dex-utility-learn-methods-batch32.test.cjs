'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six new Hoenn progression cards retain distinct selected field, tutor and breeding methods',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[304,"aron",7],[305,"lairon",5],[306,"aggron",8],[322,"numel",6],[323,"camerupt",5],[278,"wingull",8]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,39);
 const dragon=m(304,'Dragon Rush','EGG');a.deepEqual([dragon.power,dragon.accuracy,dragon.pp],[100,75,10]);a.equal(m(306,'Dragon Rush','EGG'),undefined);
 a.equal(m(306,'Magnet Rise','TUTOR').pp,10);a.equal(m(322,'Stockpile','EGG').pp,20);
 const fly=m(278,'Fly','MACHINE');a.deepEqual([fly.power,fly.accuracy,fly.pp],[90,95,15]);
 a.equal(m(278,'Defog','MACHINE').pp,15);a.equal(m(278,'Aqua Ring','EGG').pp,20);
});
