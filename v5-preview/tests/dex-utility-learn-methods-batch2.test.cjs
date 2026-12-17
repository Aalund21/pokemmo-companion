'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
const moveOptions={includeSelectedMethods:true};
test('utility expansion has distinct cross-checked methods, no invented levels, and does not replace existing level rows',()=>{
 const catalog=new Map();
 const groups=[["paras",46,8],["parasect",47,5],["psyduck",54,8],["golduck",55,7],["krookodile",553,6],["ducklett",580,6],["swanna",581,5],["pelipper",279,6],["linoone",264,7],["excadrill",530,6]];
 let supplemental=0;
 for(const [slug,id,count] of groups){
  const info=D.selectLearnset(id,null,catalog,moveOptions);
  a.equal(info.kind,'public');a.equal(info.selectedMethods,true);
  a.ok(info.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(info.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  const extra=info.rows.filter(row=>row.method!=='level');supplemental+=extra.length;
  a.equal(extra.length,count);
  a.equal(new Set(extra.map(row=>row.method+'|'+row.name)).size,count);
  a.ok(extra.every(row=>row.level===null&&Number.isInteger(row.pp)&&row.known&&row.publicReference));
  a.deepEqual(info.rows.filter(row=>row.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,moveOptions).rows,[]);
 }
 a.equal(supplemental,64);
 const get=(id,name,method)=>D.selectLearnset(id,null,catalog,moveOptions).rows.find(r=>r.name===name&&r.method===method);
 a.equal(get(54,'Simple Beam','EGG').accuracy,100);
 a.equal(get(46,'Wide Guard','EGG').pp,10);
 a.equal(get(580,'Fly','MACHINE').power,90);
 a.equal(get(553,'Aqua Tail','TUTOR').accuracy,90);
 a.equal(get(530,'Magnet Rise','TUTOR').accuracy,null);
});
