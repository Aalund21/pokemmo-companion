'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('five Unova Ghost cards expose selected field, utility, tutor and breeding moves',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[607,"litwick",8],[608,"lampent",7],[562,"yamask",8],[563,"cofagrigus",7],[592,"frillish",8]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,38);
 const smog=m(607,'Clear Smog','EGG');a.deepEqual([smog.power,smog.accuracy,smog.pp],[50,null,15]);
 a.equal(m(608,'Clear Smog','EGG'),undefined);
 a.equal(m(562,'Memento','EGG').pp,10);a.equal(m(563,'Memento','EGG'),undefined);
 a.equal(m(592,'Acid Armor','EGG').pp,20);a.equal(m(592,'Surf','MACHINE').pp,15);
});
