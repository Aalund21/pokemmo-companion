'use strict';
const test=require('node:test'),a=require('node:assert/strict'),D=require('../v5-dex-detail.js');
test('six accessible field partners gain verified traversal, pickup and utility moves',()=>{
 const catalog=new Map(),opt={includeSelectedMethods:true};
 const reviewed=id=>D.selectLearnset(id,null,catalog,opt);
 const rows=id=>reviewed(id).rows.filter(r=>r.method!=='level');
 let count=0;
 for(const [slug,id,total] of [["bidoof",399,6],["bibarel",400,8],["zigzagoon",263,7],["patrat",504,8],["watchog",505,8],["furret",162,6]]){
  const extra=rows(id),ref=reviewed(id);
  a.equal(ref.selectedMethods,true);a.equal(extra.length,total);
  a.equal(new Set(extra.map(r=>r.method+'|'+r.name)).size,total);
  a.ok(extra.every(r=>r.known&&r.publicReference&&r.level===null&&r.pp>0));
  a.ok(ref.sourceURLs.includes('https://pikammo.fr/Pokemmo/en/pokedex/'+slug));
  a.ok(ref.sourceURLs.includes('https://mmobreeder.com/pokemon/'+slug));
  a.deepEqual(ref.rows.filter(r=>r.method==='level'),D.selectLearnset(id,null,catalog).rows);
  a.deepEqual(D.selectLearnset(id,[],catalog,opt).rows,[]);count+=total;
 }
 a.equal(count,43);
 const m=(id,name,method)=>rows(id).find(r=>r.name===name&&r.method===method);
 for(const id of [399,400,263,504,505,162])a.equal(m(id,'Cut','MACHINE').accuracy,95);
 for(const name of ['Dive','Surf','Waterfall','Rock Climb','Rock Smash','Strength'])a.ok(m(400,name,'MACHINE'));
 a.equal(m(263,'Covet','TUTOR').pp,25);
 a.equal(m(504,'Hypnosis','TUTOR').accuracy,60);
});
