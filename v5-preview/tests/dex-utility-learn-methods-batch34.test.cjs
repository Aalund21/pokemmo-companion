'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six added Hoenn and Sinnoh cards expose verified field, catching, breeding and tutor methods',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[328,"trapinch",6],[329,"vibrava",6],[330,"flygon",7],[418,"buizel",6],[419,"floatzel",5],[402,"kricketune",7]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,37);
 a.equal(m(328,'Quick Attack','EGG').pp,30);a.equal(m(329,'Quick Attack','EGG'),undefined);
 for(const id of [329,330]){const fly=m(id,'Fly','MACHINE');a.deepEqual([fly.power,fly.accuracy,fly.pp],[90,95,15]);}
 a.equal(m(330,'Defog','MACHINE').pp,15);a.equal(m(418,'Aqua Tail','TUTOR').accuracy,90);
 const swipe=m(402,'False Swipe','MACHINE');a.deepEqual([swipe.power,swipe.accuracy,swipe.pp],[40,100,40]);a.equal(m(402,'Heal Bell','TUTOR').pp,5);
});
