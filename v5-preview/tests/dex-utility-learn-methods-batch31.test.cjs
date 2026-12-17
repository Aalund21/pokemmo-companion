'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('seven additional Unova team species show verified selected field, pivot and breeding choices',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const full=id=>D.selectLearnset(id,null,catalog,opt),m=(id,name,method)=>full(id).rows.find(r=>r.name===name&&r.method===method);
 let count=0;
 for(const [id,slug,total] of [[619,"mienfoo",6],[554,"darumaka",6],[555,"darmanitan",6],[522,"blitzle",5],[523,"zebstrika",7],[572,"minccino",6],[573,"cinccino",6]]){
  const ref=full(id),extra=ref.rows.filter(r=>r.method!=='level');count+=extra.length;a.equal(extra.length,total);
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);
 }
 a.equal(count,42);
 const hammer=m(554,'Hammer Arm','EGG');a.deepEqual([hammer.power,hammer.accuracy,hammer.pp],[100,90,10]);a.equal(m(555,'Hammer Arm','EGG'),undefined);
 for(const id of [522,523]){a.equal(m(id,'Volt Switch','MACHINE').power,70);a.equal(m(id,'Thunder Wave','MACHINE').accuracy,90);}
 a.equal(m(573,'Covet','TUTOR').pp,25);
 a.equal(m(619,'Ally Switch','MACHINE').pp,15);
});
