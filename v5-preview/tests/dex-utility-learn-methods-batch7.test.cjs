'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('competitive and story utility species have separately sourced tutor and machine moves',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["pikachu",25,7],["arcanine",59,6],["alakazam",65,8],["tyranitar",248,7],["metagross",376,7],["salamence",373,7],["gardevoir",282,8]]){
  const extra=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);a.equal(extra.length,total);
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.ok(extra.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);count+=total;
 }
 a.equal(count,50);
 const move=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 a.equal(move(25,'Volt Switch','MACHINE').power,70);
 a.equal(move(65,'Trick Room','MACHINE').pp,5);
 a.equal(move(248,'Aqua Tail','TUTOR').accuracy,90);
 a.equal(move(376,'Magnet Rise','TUTOR').accuracy,null);
 a.equal(move(373,'Tailwind','MACHINE').pp,15);
 a.equal(move(282,'Heal Bell','TUTOR').pp,5);
});
