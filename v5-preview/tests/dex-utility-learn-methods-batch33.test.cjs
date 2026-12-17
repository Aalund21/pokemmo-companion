'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six new Sinnoh cards expose distinct verified field, tutor and breeding methods',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[396,"starly",8],[397,"staravia",7],[398,"staraptor",7],[403,"shinx",6],[404,"luxio",6],[407,"roserade",6]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,40);
 const pursuit=m(396,'Pursuit','EGG');a.deepEqual([pursuit.power,pursuit.accuracy,pursuit.pp],[40,100,20]);a.equal(m(397,'Pursuit','EGG'),undefined);
 for(const id of [396,397,398]){const fly=m(id,'Fly','MACHINE');a.deepEqual([fly.power,fly.accuracy,fly.pp],[90,95,15]);a.equal(m(id,'Defog','MACHINE').pp,15);}
 for(const id of [403,404]){const volt=m(id,'Volt Switch','MACHINE');a.deepEqual([volt.power,volt.accuracy,volt.pp],[70,100,20]);a.equal(m(id,'Magnet Rise','TUTOR').pp,10);}
 a.equal(m(407,'Worry Seed','TUTOR').accuracy,100);
});
