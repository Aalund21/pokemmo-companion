'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six Unova progress cards distinguish verified machine, tutor and egg accesses',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[597,"ferroseed",7],[598,"ferrothorn",6],[557,"dwebble",6],[558,"crustle",6],[559,"scraggy",6],[560,"scrafty",7]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,38);
 const seed=m(597,'Leech Seed','EGG');a.deepEqual([seed.power,seed.accuracy,seed.pp],[null,90,10]);
 a.equal(m(598,'Leech Seed','EGG'),undefined);
 const c=m(557,'Counter','MACHINE');a.deepEqual([c.power,c.accuracy,c.pp],[null,100,20]);
 a.equal(m(558,'Block','TUTOR').pp,5);
 for(const id of [559,560])a.equal(m(id,'Fake Out','MACHINE').pp,10);
});
